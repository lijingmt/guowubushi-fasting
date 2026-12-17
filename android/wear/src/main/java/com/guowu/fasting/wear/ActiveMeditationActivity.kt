package com.guowu.fasting.wear

import android.app.Activity
import android.app.AlertDialog
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

class ActiveMeditationActivity : Activity() {

  private lateinit var backdropScroll: ScrollView
  private lateinit var backdropText: TextView
  private lateinit var progressRing: CircularRingView
  private lateinit var headerText: TextView
  private lateinit var timeText: TextView
  private lateinit var stageCueText: TextView
  private lateinit var muteBtn: Button
  private lateinit var pauseBtn: Button
  private lateinit var stopBtn: Button
  private lateinit var controlsRow: LinearLayout

  private lateinit var summaryCard: LinearLayout
  private lateinit var summaryTitle: TextView
  private lateinit var summaryDetail: TextView
  private lateinit var summaryDoneBtn: Button

  private val scrollHandler = Handler(Looper.getMainLooper())
  private var isPausedForScroll: Boolean = false
  private var isCantongqiBackdropActive: Boolean = false
  private var lastBackdropKey: String = ""
  private var endDialog: AlertDialog? = null

  private val scrollTick = object : Runnable {
    override fun run() {
      if (isCantongqiBackdropActive && !isPausedForScroll && backdropScroll.visibility == View.VISIBLE) {
        val childHeight = backdropText.height
        val viewH = backdropScroll.height
        if (childHeight > viewH + dp(20)) {
          val half = childHeight / 2
          var nextY = backdropScroll.scrollY + dp(1)
          if (half > 0 && nextY >= half) nextY -= half
          backdropScroll.scrollTo(0, nextY)
        }
      }
      if (isCantongqiBackdropActive) {
        scrollHandler.postDelayed(this, 75L)
      }
    }
  }

  private val listener: (WearMeditationSnapshot) -> Unit = { snap ->
    runOnUiThread {
      if (isFinishing || isDestroyed) return@runOnUiThread
      renderSnapshot(snap)
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)

    val root = FrameLayout(this).apply {
      setBackgroundColor(Color.BLACK)
      layoutParams = ViewGroup.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
    }

    backdropScroll = ScrollView(this).apply {
      isVerticalScrollBarEnabled = false
      isClickable = false
      isFocusable = false
      alpha = 0.28f
      visibility = View.GONE
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
    }
    backdropText = TextView(this).apply {
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 10.5f)
      setTextColor(0xFFEED38B.toInt())
      gravity = Gravity.CENTER_HORIZONTAL
      setLineSpacing(dp(2).toFloat(), 1.15f)
      setPadding(dp(26), dp(24), dp(26), dp(24))
    }
    backdropScroll.addView(backdropText)
    root.addView(backdropScroll)

    progressRing = CircularRingView(this).apply {
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
    }
    root.addView(progressRing)

    val activeCol = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setPadding(dp(22), dp(22), dp(22), dp(22))
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
    }

    headerText = TextView(this).apply {
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
      setTypeface(null, Typeface.BOLD)
      gravity = Gravity.CENTER
    }
    timeText = TextView(this).apply {
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 28f)
      setTypeface(Typeface.MONOSPACE, Typeface.BOLD)
      setTextColor(Color.WHITE)
      gravity = Gravity.CENTER
      setPadding(0, dp(4), 0, dp(4))
    }
    stageCueText = TextView(this).apply {
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
      setTextColor(0xFFCCCCCC.toInt())
      gravity = Gravity.CENTER
      maxLines = 2
    }

    controlsRow = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER
      layoutParams = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.WRAP_CONTENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      ).apply { topMargin = dp(8) }
    }

    muteBtn = Button(this).apply {
      isAllCaps = false
      setTextColor(Color.WHITE)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
      background = roundedBg(0x28FFFFFF, 16)
      layoutParams = LinearLayout.LayoutParams(dp(40), dp(34)).apply { marginEnd = dp(6) }
      setOnClickListener { MeditationForegroundService.toggleMute(this@ActiveMeditationActivity) }
    }
    pauseBtn = Button(this).apply {
      isAllCaps = false
      setTextColor(Color.WHITE)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
      background = roundedBg(0x28FFFFFF, 16)
      layoutParams = LinearLayout.LayoutParams(dp(40), dp(34)).apply { marginEnd = dp(6) }
      setOnClickListener { MeditationForegroundService.togglePause(this@ActiveMeditationActivity) }
    }
    stopBtn = Button(this).apply {
      text = "✕"
      isAllCaps = false
      setTextColor(0xFFFF8A80.toInt())
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
      background = roundedBg(0x33FF5252, 16)
      layoutParams = LinearLayout.LayoutParams(dp(40), dp(34))
      setOnClickListener {
        val st = WearSyncManager.getState(this@ActiveMeditationActivity)
        val zh = st.isZh
        val hant = st.isHant
        endDialog?.dismiss()
        endDialog = AlertDialog.Builder(this@ActiveMeditationActivity)
          .setTitle(if (hant) "提前收功還是繼續？" else if (zh) "提前收功还是继续？" else "End session early?")
          .setPositiveButton(if (hant) "結束保存" else if (zh) "结束保存" else "End & Save") { _, _ ->
            MeditationForegroundService.stopEarly(this@ActiveMeditationActivity)
          }
          .setNegativeButton(if (hant) "繼續安坐" else if (zh) "继续安坐" else "Keep Sitting", null)
          .show()
      }
    }
    controlsRow.addView(muteBtn)
    controlsRow.addView(pauseBtn)
    controlsRow.addView(stopBtn)

    activeCol.addView(headerText)
    activeCol.addView(timeText)
    activeCol.addView(stageCueText)
    activeCol.addView(controlsRow)
    root.addView(activeCol)

    summaryCard = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setBackgroundColor(Color.BLACK)
      setPadding(dp(20), dp(20), dp(20), dp(20))
      visibility = View.GONE
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
    }
    summaryTitle = TextView(this).apply {
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
      setTypeface(null, Typeface.BOLD)
      setTextColor(0xFF45B68C.toInt())
      gravity = Gravity.CENTER
    }
    summaryDetail = TextView(this).apply {
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
      setTextColor(Color.WHITE)
      gravity = Gravity.CENTER
      setPadding(0, dp(6), 0, dp(10))
    }
    summaryDoneBtn = Button(this).apply {
      isAllCaps = false
      setTextColor(Color.BLACK)
      setTypeface(null, Typeface.BOLD)
      background = roundedBg(0xFF45B68C.toInt(), 18)
      layoutParams = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT
      )
      setOnClickListener {
        MeditationForegroundService.dismissSummary(this@ActiveMeditationActivity)
        finish()
      }
    }
    summaryCard.addView(summaryTitle)
    summaryCard.addView(summaryDetail)
    summaryCard.addView(summaryDoneBtn)
    root.addView(summaryCard)

    setContentView(root)
  }

  override fun onStart() {
    super.onStart()
    MeditationForegroundService.addListener(listener)
  }

  override fun onStop() {
    isCantongqiBackdropActive = false
    scrollHandler.removeCallbacks(scrollTick)
    MeditationForegroundService.removeListener(listener)
    endDialog?.dismiss()
    endDialog = null
    super.onStop()
  }

  private fun renderSnapshot(snap: WearMeditationSnapshot) {
    if (isFinishing || isDestroyed) return
    val st = WearSyncManager.getState(this)
    val zh = st.isZh
    val hant = st.isHant
    val summary = snap.completedSummary

    if (summary != null && !snap.isActive) {
      isCantongqiBackdropActive = false
      scrollHandler.removeCallbacks(scrollTick)
      backdropScroll.visibility = View.GONE
      summaryCard.visibility = View.VISIBLE
      progressRing.visibility = View.GONE
      summaryTitle.setTextColor(summary.mode.accentArgb)
      summaryTitle.text = if (summary.completedFully) {
        if (hant) "功德圓滿 · 收功" else if (zh) "功德圆满 · 收功" else "Session Complete"
      } else {
        if (zh) "收功保存" else "Saved"
      }
      summaryDetail.text = if (hant) {
        "${summary.mode.title(true, true)} · ${summary.actualMinutes} 分鐘\n已同步回手機記錄"
      } else if (zh) {
        "${summary.mode.title(true)} · ${summary.actualMinutes} 分钟\n已同步回手机记录"
      } else {
        "${summary.mode.title(false)} · ${summary.actualMinutes} min\nSynced to Phone"
      }
      summaryDoneBtn.text = if (hant) "緩緩睜眼 · 完成" else if (zh) "缓慢睁眼 · 完成" else "Done"
      summaryDoneBtn.background = roundedBg(summary.mode.accentArgb, 18)
      return
    }

    if (!snap.isActive) {
      finish()
      return
    }

    summaryCard.visibility = View.GONE
    progressRing.visibility = View.VISIBLE
    val accent = snap.mode.accentArgb
    progressRing.configure(snap.progress, accent, 5f)

    val outline = CantongqiWearCatalog.outline(this, snap.hour)
    val steps = outline.steps(zh)
    val stageIdx = snap.stageIndex.coerceIn(0, maxOf(0, steps.lastIndex))

    isPausedForScroll = snap.isPaused
    if (snap.mode == WearMeditationMode.CANTONGQI) {
      val key = "${snap.hour}_${zh}_${hant}"
      if (key != lastBackdropKey) {
        lastBackdropKey = key
        val joined = outline.scrollingLines(zh, hant).joinToString("\n\n") { "${it.first}\n${it.second}" }
        backdropText.text = "$joined\n\n$joined"
      }
      backdropScroll.visibility = View.VISIBLE
      if (!isCantongqiBackdropActive) {
        isCantongqiBackdropActive = true
        scrollHandler.removeCallbacks(scrollTick)
        scrollHandler.postDelayed(scrollTick, 75L)
      }
    } else {
      isCantongqiBackdropActive = false
      scrollHandler.removeCallbacks(scrollTick)
      backdropScroll.visibility = View.GONE
    }

    headerText.setTextColor(accent)
    headerText.text = if (snap.mode == WearMeditationMode.CANTONGQI) {
      "${stageIdx + 1}/4 · ${outline.shichenName(zh, hant)}"
    } else {
      snap.mode.title(zh, hant)
    }
    timeText.text = WearTimeFormatter.hms(snap.remainingSec)
    stageCueText.text = when {
      snap.isPaused -> if (hant) "已暫停" else if (zh) "已暂停" else "Paused"
      snap.mode == WearMeditationMode.CANTONGQI && steps.isNotEmpty() -> steps[stageIdx]
      else -> snap.mode.subtitle(zh, hant)
    }
    muteBtn.visibility = if (snap.sound == WearAmbientSound.SILENT) View.GONE else View.VISIBLE
    muteBtn.text = if (WearAudioManager.isMuted) "🔇" else "🔊"
    pauseBtn.text = if (snap.isPaused) "▶" else "❚❚"
  }

  private fun roundedBg(argb: Int, radiusDp: Int): GradientDrawable = GradientDrawable().apply {
    shape = GradientDrawable.RECTANGLE
    cornerRadius = dp(radiusDp).toFloat()
    setColor(argb)
  }

  private fun dp(value: Int): Int =
    TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value.toFloat(), resources.displayMetrics).toInt()
}
