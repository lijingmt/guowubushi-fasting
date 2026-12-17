package com.guowu.fasting.wear

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import java.util.concurrent.CopyOnWriteArraySet

data class WearMeditationSnapshot(
  val isActive: Boolean,
  val isPaused: Boolean,
  val mode: WearMeditationMode,
  val hour: Int,
  val targetDurationSec: Int,
  val elapsedSec: Int,
  val stageIndex: Int,
  val sound: WearAmbientSound,
  val completedSummary: CompletedWearMeditation?
) {
  val remainingSec: Int get() = maxOf(0, targetDurationSec - elapsedSec)
  val progress: Float get() = if (targetDurationSec > 0) (elapsedSec.toFloat() / targetDurationSec.toFloat()).coerceIn(0f, 1f) else 0f
}

data class CompletedWearMeditation(
  val mode: WearMeditationMode,
  val actualMinutes: Int,
  val completedFully: Boolean
)

class MeditationAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    if (MeditationForegroundService.isCurrentlyRunning()) {
      MeditationForegroundService.triggerCheckNow(context)
    } else {
      WearHaptics.tapMeditationComplete(context)
      WearAudioManager.completeSessionAudio(context, playBell = true)
    }
  }
}

class MeditationForegroundService : Service() {
  companion object {
    const val CHANNEL_ID = "guowu_wear_meditation"
    const val COMPLETE_CHANNEL_ID = "guowu_wear_meditation_done"
    const val NOTIF_ID = 7001
    const val COMPLETE_NOTIF_ID = 7002
    const val ALARM_REQ_CODE = 7010

    const val ACTION_START = "com.guowu.fasting.wear.START"
    const val ACTION_TOGGLE_PAUSE = "com.guowu.fasting.wear.TOGGLE_PAUSE"
    const val ACTION_TOGGLE_MUTE = "com.guowu.fasting.wear.TOGGLE_MUTE"
    const val ACTION_STOP_EARLY = "com.guowu.fasting.wear.STOP_EARLY"
    const val ACTION_DISMISS_SUMMARY = "com.guowu.fasting.wear.DISMISS_SUMMARY"
    const val ACTION_ALARM_CHECK = "com.guowu.fasting.wear.ALARM_CHECK"

    const val EXTRA_MODE = "mode"
    const val EXTRA_MINUTES = "minutes"
    const val EXTRA_HOUR = "hour"
    const val EXTRA_INTERVAL = "interval"
    const val EXTRA_SOUND = "sound"

    private val listeners = CopyOnWriteArraySet<(WearMeditationSnapshot) -> Unit>()

    @Volatile
    var snapshot = WearMeditationSnapshot(
      isActive = false,
      isPaused = false,
      mode = WearMeditationMode.CANTONGQI,
      hour = 0,
      targetDurationSec = 900,
      elapsedSec = 0,
      stageIndex = 0,
      sound = WearAmbientSound.RAIN,
      completedSummary = null
    )
      private set

    @Volatile
    private var runningInstance: MeditationForegroundService? = null

    fun isCurrentlyRunning(): Boolean = runningInstance != null && snapshot.isActive

    fun addListener(listener: (WearMeditationSnapshot) -> Unit) {
      listeners.add(listener)
      listener(snapshot)
    }

    fun removeListener(listener: (WearMeditationSnapshot) -> Unit) {
      listeners.remove(listener)
    }

    fun startSession(
      context: Context,
      mode: WearMeditationMode,
      durationMinutes: Int,
      hour: Int,
      intervalMinutes: Int,
      sound: WearAmbientSound = WearAudioManager.getSavedSound(context)
    ) {
      val i = Intent(context, MeditationForegroundService::class.java).apply {
        action = ACTION_START
        putExtra(EXTRA_MODE, mode.raw)
        putExtra(EXTRA_MINUTES, durationMinutes)
        putExtra(EXTRA_HOUR, hour)
        putExtra(EXTRA_INTERVAL, intervalMinutes)
        putExtra(EXTRA_SOUND, sound.raw)
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(i)
      } else {
        context.startService(i)
      }
    }

    fun togglePause(context: Context) {
      val i = Intent(context, MeditationForegroundService::class.java).apply { action = ACTION_TOGGLE_PAUSE }
      try { context.startService(i) } catch (_: Throwable) {}
    }

    fun toggleMute(context: Context) {
      val i = Intent(context, MeditationForegroundService::class.java).apply { action = ACTION_TOGGLE_MUTE }
      try { context.startService(i) } catch (_: Throwable) {}
    }

    fun stopEarly(context: Context) {
      val i = Intent(context, MeditationForegroundService::class.java).apply { action = ACTION_STOP_EARLY }
      try { context.startService(i) } catch (_: Throwable) {}
    }

    fun dismissSummary(context: Context) {
      snapshot = snapshot.copy(completedSummary = null)
      notifyListeners()
    }

    fun triggerCheckNow(context: Context) {
      val i = Intent(context, MeditationForegroundService::class.java).apply { action = ACTION_ALARM_CHECK }
      try { context.startService(i) } catch (_: Throwable) {}
    }

    private fun notifyListeners() {
      val cur = snapshot
      for (l in listeners) l(cur)
    }
  }

  private val handler = Handler(Looper.getMainLooper())
  private var wakeLock: PowerManager.WakeLock? = null
  private var sessionStartMs: Long = 0L
  private var pauseStartMs: Long = 0L
  private var totalPausedMs: Long = 0L
  private var intervalChimeMinutes: Int = 30
  private var lastStageNotified: Int = 0
  private var lastChimeStep: Int = 0
  private var isFinishingWithBell: Boolean = false

  private val tickRunnable = object : Runnable {
    override fun run() {
      if (snapshot.isActive && !snapshot.isPaused) {
        tick()
      }
      if (snapshot.isActive) {
        handler.postDelayed(this, 1000L)
      }
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    runningInstance = this
    ensureChannels()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val safeIntent = intent ?: run {
      if (!snapshot.isActive) stopSelf()
      return START_NOT_STICKY
    }
    val action = safeIntent.action
    if (action != ACTION_START && !snapshot.isActive) {
      stopSelf()
      return START_NOT_STICKY
    }
    when (action) {
      ACTION_START -> {
        val mode = WearMeditationMode.fromRaw(safeIntent.getStringExtra(EXTRA_MODE))
        val minutes = safeIntent.getIntExtra(EXTRA_MINUTES, 15).coerceIn(1, 360)
        val hour = ((safeIntent.getIntExtra(EXTRA_HOUR, 0) % 24) + 24) % 24
        intervalChimeMinutes = safeIntent.getIntExtra(EXTRA_INTERVAL, 30).coerceAtLeast(0)
        val soundRaw = safeIntent.getStringExtra(EXTRA_SOUND)
        val sound = if (soundRaw != null) WearAmbientSound.fromRaw(soundRaw) else WearAudioManager.getSavedSound(this)
        beginSession(mode, minutes, hour, sound)
      }
      ACTION_TOGGLE_PAUSE -> handleTogglePause()
      ACTION_TOGGLE_MUTE -> {
        WearAudioManager.toggleMute()
        WearHaptics.tapTick(this)
        notifyListeners()
      }
      ACTION_STOP_EARLY -> handleStopEarly()
      ACTION_ALARM_CHECK -> if (snapshot.isActive && !snapshot.isPaused) tick()
    }
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    handler.removeCallbacks(tickRunnable)
    cancelAlarm()
    releaseWakeLock()
    if (isFinishingWithBell) {
      WearAudioManager.stopAmbientOnly()
    } else {
      WearAudioManager.stopAll()
    }
    if (snapshot.isActive) {
      snapshot = snapshot.copy(isActive = false, isPaused = false)
      notifyListeners()
    }
    if (runningInstance === this) runningInstance = null
    super.onDestroy()
  }

  private fun beginSession(mode: WearMeditationMode, durationMinutes: Int, hour: Int, sound: WearAmbientSound) {
    handler.removeCallbacks(tickRunnable)
    isFinishingWithBell = false
    val totalSec = durationMinutes * 60
    sessionStartMs = System.currentTimeMillis()
    pauseStartMs = 0L
    totalPausedMs = 0L
    lastStageNotified = 0
    lastChimeStep = 0

    snapshot = WearMeditationSnapshot(
      isActive = true,
      isPaused = false,
      mode = mode,
      hour = hour,
      targetDurationSec = totalSec,
      elapsedSec = 0,
      stageIndex = 0,
      sound = sound,
      completedSummary = null
    )
    notifyListeners()

    val notif = buildOngoingNotification()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    } else {
      startForeground(NOTIF_ID, notif)
    }

    acquireWakeLock((totalSec + 120) * 1000L)
    scheduleAlarm(totalSec * 1000L)
    WearHaptics.tapStart(this)
    WearAudioManager.startSessionAudio(this, sound)
    handler.postDelayed(tickRunnable, 1000L)
  }

  private fun handleTogglePause() {
    if (!snapshot.isActive) return
    if (snapshot.isPaused) {
      if (pauseStartMs > 0L) {
        totalPausedMs += maxOf(0L, System.currentTimeMillis() - pauseStartMs)
      }
      pauseStartMs = 0L
      snapshot = snapshot.copy(isPaused = false)
      acquireWakeLock((snapshot.remainingSec + 120) * 1000L)
      scheduleAlarm(snapshot.remainingSec * 1000L)
      WearHaptics.tapStart(this)
      WearAudioManager.resumeAmbient()
    } else {
      pauseStartMs = System.currentTimeMillis()
      snapshot = snapshot.copy(isPaused = true)
      cancelAlarm()
      releaseWakeLock()
      WearHaptics.tapTick(this)
      WearAudioManager.pauseAmbient()
    }
    notifyListeners()
  }

  private fun handleStopEarly() {
    if (!snapshot.isActive) return
    val elapsed = computeElapsedSec()
    val actualMinutes = if (elapsed >= 45) maxOf(1, (elapsed + 30) / 60) else 0
    finalizeSession(completedFully = false, actualMinutes = actualMinutes)
  }

  private fun computeElapsedSec(): Int {
    if (sessionStartMs <= 0L) return 0
    val now = if (snapshot.isPaused && pauseStartMs > 0L) pauseStartMs else System.currentTimeMillis()
    val ms = maxOf(0L, now - sessionStartMs - totalPausedMs)
    return minOf(snapshot.targetDurationSec, (ms / 1000L).toInt())
  }

  private fun tick() {
    val elapsed = computeElapsedSec()
    val total = maxOf(1, snapshot.targetDurationSec)
    val ratio = elapsed.toDouble() / total.toDouble()
    val stage = when {
      ratio < 0.25 -> 0
      ratio < 0.60 -> 1
      ratio < 0.95 -> 2
      else -> 3
    }

    if (stage > lastStageNotified) {
      lastStageNotified = stage
      WearHaptics.tapTick(this)
    }

    if (intervalChimeMinutes > 0 && elapsed > 0 && elapsed < total - 10) {
      val step = elapsed / (intervalChimeMinutes * 60)
      if (step > lastChimeStep) {
        lastChimeStep = step
        WearHaptics.tapTick(this)
        WearAudioManager.playIntervalChime(this)
      }
    }

    snapshot = snapshot.copy(elapsedSec = elapsed, stageIndex = stage)
    notifyListeners()

    if (elapsed >= total) {
      finalizeSession(completedFully = true, actualMinutes = maxOf(1, total / 60))
    }
  }

  private fun finalizeSession(completedFully: Boolean, actualMinutes: Int) {
    handler.removeCallbacks(tickRunnable)
    cancelAlarm()
    releaseWakeLock()

    val mode = snapshot.mode
    val hour = snapshot.hour
    val summary = if (actualMinutes > 0) {
      CompletedWearMeditation(mode, actualMinutes, completedFully)
    } else null

    snapshot = snapshot.copy(
      isActive = false,
      isPaused = false,
      completedSummary = summary
    )
    notifyListeners()

    if (completedFully) {
      WearHaptics.tapMeditationComplete(this)
      WearAudioManager.completeSessionAudio(this, playBell = true)
      postCompletionNotification(mode, actualMinutes)
    } else if (actualMinutes > 0) {
      WearHaptics.tapSuccess(this)
      WearAudioManager.completeSessionAudio(this, playBell = true)
    } else {
      WearHaptics.tapTick(this)
      WearAudioManager.stopAll()
    }

    isFinishingWithBell = completedFully || actualMinutes > 0

    if (actualMinutes > 0) {
      WearSyncManager.recordCompletedMeditation(this, actualMinutes, mode.raw, hour)
    }

    stopForeground(STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  private fun acquireWakeLock(timeoutMs: Long) {
    releaseWakeLock()
    try {
      val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
      wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "GuowuWear::MeditationLock").apply {
        setReferenceCounted(false)
        acquire(timeoutMs.coerceAtMost(4 * 3600_000L))
      }
    } catch (_: Throwable) {
    }
  }

  private fun releaseWakeLock() {
    try {
      wakeLock?.let { if (it.isHeld) it.release() }
    } catch (_: Throwable) {
    }
    wakeLock = null
  }

  private fun scheduleAlarm(delayMs: Long) {
    if (delayMs <= 2000L) return
    val am = getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val triggerAt = System.currentTimeMillis() + delayMs
    val pi = PendingIntent.getBroadcast(
      this,
      ALARM_REQ_CODE,
      Intent(this, MeditationAlarmReceiver::class.java),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) {
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
      } else {
        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
      }
    } catch (_: Throwable) {
      try {
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
      } catch (_: Throwable) {
      }
    }
  }

  private fun cancelAlarm() {
    try {
      val am = getSystemService(Context.ALARM_SERVICE) as AlarmManager
      val pi = PendingIntent.getBroadcast(
        this,
        ALARM_REQ_CODE,
        Intent(this, MeditationAlarmReceiver::class.java),
        PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
      )
      if (pi != null) am.cancel(pi)
    } catch (_: Throwable) {
    }
  }

  private fun ensureChannels() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val st = WearSyncManager.getState(this)
      val zh = st.isZh
      val hant = st.isHant
      val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      nm.createNotificationChannel(
        NotificationChannel(
          CHANNEL_ID,
          if (hant) "禪修進行中" else if (zh) "禅修进行中" else "Meditation in Progress",
          NotificationManager.IMPORTANCE_LOW
        ).apply {
          setShowBadge(false)
        }
      )
      nm.createNotificationChannel(
        NotificationChannel(
          COMPLETE_CHANNEL_ID,
          if (hant) "禪修圓滿震動提醒" else if (zh) "禅修圆满震动提醒" else "Meditation Completion Alert",
          NotificationManager.IMPORTANCE_HIGH
        ).apply {
          enableVibration(true)
          vibrationPattern = longArrayOf(0, 120, 200, 180, 240, 280)
        }
      )
    }
  }

  private fun buildOngoingNotification(): Notification {
    val st = WearSyncManager.getState(this)
    val zh = st.isZh
    val hant = st.isHant
    val openIntent = PendingIntent.getActivity(
      this,
      1,
      Intent(this, ActiveMeditationActivity::class.java),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(if (hant) "過午 · 禪修保活中" else if (zh) "过午 · 禅修保活中" else "NoonFast · Meditation Active")
      .setContentText(snapshot.mode.title(zh, hant))
      .setOngoing(true)
      .setContentIntent(openIntent)
      .build()
  }

  private fun postCompletionNotification(mode: WearMeditationMode, minutes: Int) {
    val st = WearSyncManager.getState(this)
    val zh = st.isZh
    val hant = st.isHant
    val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val openIntent = PendingIntent.getActivity(
      this,
      2,
      Intent(this, ActiveMeditationActivity::class.java),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    val notif = NotificationCompat.Builder(this, COMPLETE_CHANNEL_ID)
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(if (hant) "禪修圓滿 · 收功" else if (zh) "禅修圆满 · 收功" else "Meditation Complete")
      .setContentText(
        if (hant) "${mode.title(true, true)} ${minutes}分鐘已完成，緩緩睜眼收功。"
        else if (zh) "${mode.title(true)} ${minutes}分钟已完成，缓缓睁眼收功。"
        else "${mode.title(false)} ${minutes}m complete."
      )
      .setAutoCancel(true)
      .setContentIntent(openIntent)
      .build()
    try {
      nm.notify(COMPLETE_NOTIF_ID, notif)
    } catch (_: Throwable) {
    }
  }
}
