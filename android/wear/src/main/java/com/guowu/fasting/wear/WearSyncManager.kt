package com.guowu.fasting.wear

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import org.json.JSONObject
import java.nio.charset.StandardCharsets
import java.util.UUID
import java.util.concurrent.CopyOnWriteArraySet

object WearSyncManager {
  private const val PREFS_NAME = "guowu_wear_watch_state"
  private const val KEY_STATE = "watch_state_v1"

  private val mainHandler = Handler(Looper.getMainLooper())
  private val listeners = CopyOnWriteArraySet<(WearWatchState) -> Unit>()
  private val stateLock = Any()

  @Volatile
  private var cachedState: WearWatchState? = null

  fun getState(context: Context): WearWatchState {
    synchronized(stateLock) {
      val existing = cachedState ?: run {
        val raw = context.applicationContext
          .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
          .getString(KEY_STATE, null)
        val restored = WearWatchState.fromJsonString(raw) ?: WearWatchState.defaultState()
        cachedState = restored
        restored
      }
      existing.ensureTodayBucket()
      return existing.copy()
    }
  }

  private fun getMutableStateLocked(context: Context): WearWatchState {
    val existing = cachedState ?: run {
      val raw = context.applicationContext
        .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .getString(KEY_STATE, null)
      val restored = WearWatchState.fromJsonString(raw) ?: WearWatchState.defaultState()
      cachedState = restored
      restored
    }
    existing.ensureTodayBucket()
    return existing
  }

  fun addListener(listener: (WearWatchState) -> Unit) {
    listeners.add(listener)
  }

  fun removeListener(listener: (WearWatchState) -> Unit) {
    listeners.remove(listener)
  }

  fun applyIncomingStateJson(context: Context, rawJson: String) {
    val incoming = WearWatchState.fromJsonString(rawJson) ?: return
    synchronized(stateLock) {
      val current = getMutableStateLocked(context)
      val isStaleSnapshot = incoming.updatedAt > 0L && current.updatedAt > 0L && incoming.updatedAt < current.updatedAt - 2000L

      if (!isStaleSnapshot) {
        current.updatedAt = maxOf(current.updatedAt, incoming.updatedAt)
        if (incoming.mode == "fasting" || incoming.mode == "eating") {
          current.mode = incoming.mode
        }
        current.fastStartEpochMs = incoming.fastStartEpochMs
        current.fastEndEpochMs = incoming.fastEndEpochMs
        if (incoming.targetDurationHours.isFinite() && incoming.targetDurationHours > 0.0) {
          current.targetDurationHours = incoming.targetDurationHours.coerceIn(1.0, 72.0)
        }
        current.stageTitleZh = incoming.stageTitleZh
        current.stageTitleEn = incoming.stageTitleEn
        current.currentStreak = maxOf(0, incoming.currentStreak)
      }
      current.cutoffHour = incoming.cutoffHour.coerceIn(0, 23)
      current.shichenZh = incoming.shichenZh
      current.shichenEn = incoming.shichenEn
      current.hasCheckedToday = incoming.hasCheckedToday || current.hasCheckedToday
      current.todayWaterMl = maxOf(maxOf(0, incoming.todayWaterMl), current.todayWaterMl)
      current.dailyWaterGoalMl = maxOf(500, incoming.dailyWaterGoalMl)
      current.todayMeditationMinutes = maxOf(maxOf(0, incoming.todayMeditationMinutes), current.todayMeditationMinutes)
      current.todayCravingSurvivedCount = maxOf(maxOf(0, incoming.todayCravingSurvivedCount), current.todayCravingSurvivedCount)
      current.language = incoming.language
      if (incoming.subscriptionTier in setOf("free", "lite", "pro")) {
        current.subscriptionTier = incoming.subscriptionTier
      }

      saveAndNotifyLocked(context, current, stampNow = false)
    }
  }

  fun requestSyncFromPhone(context: Context) {
    sendActionToPhone(context, "sync_request", JSONObject())
  }

  fun startFasting(context: Context, durationHours: Double = 16.0) {
    val safeHours = if (durationHours.isFinite() && durationHours > 0.0) durationHours.coerceIn(1.0, 72.0) else 16.0
    synchronized(stateLock) {
      val st = getMutableStateLocked(context)
      val nowMs = System.currentTimeMillis()
      st.mode = "fasting"
      st.fastStartEpochMs = nowMs
      st.fastEndEpochMs = nowMs + (safeHours * 3600_000.0).toLong()
      st.targetDurationHours = safeHours
      saveAndNotifyLocked(context, st)
    }
    WearHaptics.tapStart(context)
    sendActionToPhone(context, "start_fasting", JSONObject().apply {
      put("durationHours", safeHours)
    })
  }

  fun completeFasting(context: Context) {
    synchronized(stateLock) {
      val st = getMutableStateLocked(context)
      st.mode = "eating"
      st.fastStartEpochMs = null
      st.fastEndEpochMs = null
      st.hasCheckedToday = true
      saveAndNotifyLocked(context, st)
    }
    WearHaptics.tapSuccess(context)
    sendActionToPhone(context, "complete_fasting", JSONObject())
  }

  fun cancelFasting(context: Context) {
    synchronized(stateLock) {
      val st = getMutableStateLocked(context)
      st.mode = "eating"
      st.fastStartEpochMs = null
      st.fastEndEpochMs = null
      saveAndNotifyLocked(context, st)
    }
    WearHaptics.tapTick(context)
    sendActionToPhone(context, "cancel_fasting", JSONObject())
  }

  fun addWater(context: Context, amountMl: Int = 250) {
    if (amountMl <= 0) return
    val safeAmount = amountMl.coerceAtMost(2000)
    synchronized(stateLock) {
      val st = getMutableStateLocked(context)
      st.todayWaterMl += safeAmount
      saveAndNotifyLocked(context, st)
    }
    WearHaptics.tapTick(context)
    sendActionToPhone(context, "add_water", JSONObject().apply {
      put("amountMl", safeAmount)
      put("drinkType", "water")
    })
  }

  fun recordDailyCheckIn(context: Context) {
    synchronized(stateLock) {
      val st = getMutableStateLocked(context)
      if (!st.hasCheckedToday) {
        st.currentStreak += 1
      }
      st.hasCheckedToday = true
      saveAndNotifyLocked(context, st)
    }
    WearHaptics.tapSuccess(context)
    sendActionToPhone(context, "daily_checkin", JSONObject().apply {
      put("completed", true)
    })
  }

  fun recordCravingSurvived(context: Context) {
    synchronized(stateLock) {
      val st = getMutableStateLocked(context)
      st.todayCravingSurvivedCount += 1
      saveAndNotifyLocked(context, st)
    }
    WearHaptics.tapSuccess(context)
    sendActionToPhone(context, "record_craving", JSONObject().apply {
      put("survived", true)
      put("durationSec", 60)
    })
  }

  fun recordCompletedMeditation(context: Context, minutes: Int, modeRaw: String, hour: Int) {
    val safeMinutes = maxOf(1, minutes)
    synchronized(stateLock) {
      val st = getMutableStateLocked(context)
      st.todayMeditationMinutes += safeMinutes
      saveAndNotifyLocked(context, st)
    }
    sendActionToPhone(context, "complete_meditation", JSONObject().apply {
      put("durationMinutes", safeMinutes)
      put("mode", modeRaw)
      put("hour", hour)
      put("savedToHealthOnWatch", false)
    })
  }

  private fun saveAndNotifyLocked(context: Context, state: WearWatchState, stampNow: Boolean = true) {
    if (stampNow || state.updatedAt <= 0L) {
      state.updatedAt = System.currentTimeMillis()
    }
    val snapshotCopy = state.copy()
    cachedState = snapshotCopy
    context.applicationContext
      .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY_STATE, snapshotCopy.toJson().toString())
      .apply()

    mainHandler.post {
      for (listener in listeners) {
        listener(snapshotCopy)
      }
    }
  }

  private fun sendActionToPhone(context: Context, type: String, payload: JSONObject) {
    val appCtx = context.applicationContext
    val actionId = UUID.randomUUID().toString()
    payload.put("actionId", actionId)
    payload.put("type", type)
    payload.put("timestamp", System.currentTimeMillis())
    val jsonString = payload.toString()
    val bytes = jsonString.toByteArray(StandardCharsets.UTF_8)

    try {
      Wearable.getNodeClient(appCtx).connectedNodes
        .addOnSuccessListener { nodes ->
          if (nodes.isNotEmpty()) {
            val msgClient = Wearable.getMessageClient(appCtx)
            for (node in nodes) {
              msgClient.sendMessage(node.id, "/guowu/action", bytes)
                .addOnFailureListener {
                  putActionDataFallback(appCtx, actionId, jsonString)
                }
            }
          } else {
            putActionDataFallback(appCtx, actionId, jsonString)
          }
        }
        .addOnFailureListener {
          putActionDataFallback(appCtx, actionId, jsonString)
        }
    } catch (_: Throwable) {
      // Offline standalone Watch operation continues cleanly
    }
  }

  private fun putActionDataFallback(context: Context, actionId: String, jsonString: String) {
    try {
      val req = PutDataMapRequest.create("/guowu/action/$actionId").apply {
        dataMap.putString("json", jsonString)
        setUrgent()
      }.asPutDataRequest()
      Wearable.getDataClient(context).putDataItem(req)
    } catch (_: Throwable) {
    }
  }
}
