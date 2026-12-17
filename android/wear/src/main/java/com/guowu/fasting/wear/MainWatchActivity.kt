package com.guowu.fasting.wear

import android.Manifest
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.TextUtils
import android.util.TypedValue
import android.view.Gravity
import android.view.InputDevice
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import androidx.recyclerview.widget.RecyclerView
import androidx.viewpager2.widget.ViewPager2
import java.util.Calendar
import java.util.Locale

class MainWatchActivity : FragmentActivity() {

  private lateinit var pager: ViewPager2
  private lateinit var dotsContainer: LinearLayout
  private var pagerAdapter: WatchPagerAdapter? = null
  private val handler = Handler(Looper.getMainLooper())
  private var selectedDurationIdx = 2 // 15 min
  private var selectedMode = WearMeditationMode.CANTONGQI
  private var intervalChimeMinutes = 30
  private var selectedSound = WearAmbientSound.RAIN
  private var cantongqiSelectedHour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
  private var activeDialog: AlertDialog? = null

  private val stateListener: (WearWatchState) -> Unit = {
    if (!isFinishing && !isDestroyed) {
      pagerAdapter?.refreshAll()
    }
  }

  private val clockRunnable = object : Runnable {
    override fun run() {
      pagerAdapter?.refreshCountdownOnly()
      handler.postDelayed(this, 1000L)
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    selectedSound = WearAudioManager.getSavedSound(this)
    requestNotificationPermissionIfNeeded()

    val root = FrameLayout(this).apply {
      setBackgroundColor(Color.BLACK)
    }

    pager = ViewPager2(this).apply {
      orientation = ViewPager2.ORIENTATION_HORIZONTAL
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
    }
    pagerAdapter = WatchPagerAdapter()
    pager.adapter = pagerAdapter
    pager.offscreenPageLimit = 2

    dotsContainer = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.WRAP_CONTENT,
        ViewGroup.LayoutParams.WRAP_CONTENT,
        Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
      ).apply {
        bottomMargin = dp(6)
      }
    }
    updateDots(0)
    pager.registerOnPageChangeCallback(object : ViewPager2.OnPageChangeCallback() {
      override fun onPageSelected(position: Int) {
        updateDots(position)
      }
    })

    // Support Samsung Galaxy Watch Rotating Bezel / Crown scroll when on Meditation Setup (Page 1)
    root.setOnGenericMotionListener { _, event ->
      if (event.action == MotionEvent.ACTION_SCROLL && event.isFromSource(InputDevice.SOURCE_ROTARY_ENCODER)) {
        val delta = -event.getAxisValue(MotionEvent.AXIS_SCROLL)
        if (pager.currentItem == 1 && kotlin.math.abs(delta) > 0.1f) {
          val step = if (delta > 0f) 1 else -1
          val next = (selectedDurationIdx + step).coerceIn(0, WearMeditationMode.SUPPORTED_DURATIONS_MIN.lastIndex)
          if (next != selectedDurationIdx) {
            selectedDurationIdx = next
            WearHaptics.tapTick(this)
            pagerAdapter?.refreshMeditationSetup()
          }
          return@setOnGenericMotionListener true
        }
      }
      false
    }

    root.addView(pager)
    root.addView(dotsContainer)
    setContentView(root)

    if (MeditationForegroundService.isCurrentlyRunning() ||
      MeditationForegroundService.snapshot.completedSummary != null) {
      startActivity(Intent(this, ActiveMeditationActivity::class.java))
    }
  }

  override fun onStart() {
    super.onStart()
    cantongqiSelectedHour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
    WearSyncManager.addListener(stateListener)
    WearSyncManager.requestSyncFromPhone(this)
    pagerAdapter?.refreshAll()
    handler.removeCallbacks(clockRunnable)
    handler.post(clockRunnable)
  }

  override fun onStop() {
    handler.removeCallbacks(clockRunnable)
    WearSyncManager.removeListener(stateListener)
    activeDialog?.dismiss()
    activeDialog = null
    super.onStop()
  }

  private fun requestNotificationPermissionIfNeeded() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
        != PackageManager.PERMISSION_GRANTED) {
        ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 101)
      }
    }
  }

  private fun updateDots(activePos: Int) {
    dotsContainer.removeAllViews()
    for (i in 0 until 3) {
      val dot = View(this).apply {
        val size = dp(if (i == activePos) 6 else 4)
        layoutParams = LinearLayout.LayoutParams(size, size).apply {
          marginStart = dp(3)
          marginEnd = dp(3)
        }
        background = GradientDrawable().apply {
          shape = GradientDrawable.OVAL
          setColor(if (i == activePos) 0xFF45B68C.toInt() else 0x55FFFFFF)
        }
      }
      dotsContainer.addView(dot)
    }
  }

  private fun launchMeditation(mode: WearMeditationMode, minutes: Int, hour: Int, intervalMin: Int) {
    MeditationForegroundService.startSession(this, mode, minutes, hour, intervalMin, selectedSound)
    startActivity(Intent(this, ActiveMeditationActivity::class.java))
  }

  private inner class WatchPagerAdapter : RecyclerView.Adapter<WatchPagerAdapter.PageVH>() {
    private var shichenChip: TextView? = null
    private var streakText: TextView? = null
    private var fastingRing: CircularRingView? = null
    private var modeLabel: TextView? = null
    private var countdownText: TextView? = null
    private var stageText: TextView? = null
    private var primaryFastBtn: Button? = null
    private var waterBtn: Button? = null
    private var cravingBtn: Button? = null
    private var checkInBtn: Button? = null
    private var meditateShortcutBtn: TextView? = null

    private var medTitle: TextView? = null
    private var medDurationText: TextView? = null
    private var medSubtitle: TextView? = null
    private var medIntervalBtn: Button? = null
    private var medSoundBtn: Button? = null
    private var medStartBtn: Button? = null
    private val modeButtons = mutableMapOf<WearMeditationMode, Button>()

    private var cqHeaderText: TextView? = null
    private var cqSubHeaderText: TextView? = null
    private var cqHexText: TextView? = null
    private var cqSuitChip: TextView? = null
    private var cqStartBtn: Button? = null
    private var cqBodyText: TextView? = null

    inner class PageVH(val container: FrameLayout) : RecyclerView.ViewHolder(container)

    override fun getItemCount(): Int = 3
    override fun getItemViewType(position: Int): Int = position

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): PageVH {
      val wrapper = FrameLayout(parent.context).apply {
        layoutParams = ViewGroup.LayoutParams(
          ViewGroup.LayoutParams.MATCH_PARENT,
          ViewGroup.LayoutParams.MATCH_PARENT
        )
        setBackgroundColor(Color.BLACK)
      }
      val page = when (viewType) {
        0 -> buildFastingPage()
        1 -> buildMeditationPage()
        else -> buildCantongqiPage()
      }
      wrapper.addView(page)
      return PageVH(wrapper)
    }

    override fun onBindViewHolder(holder: PageVH, position: Int) {
      when (position) {
        0 -> refreshFastingPage()
        1 -> refreshMeditationSetup()
        2 -> refreshCantongqiPage()
      }
    }

    fun refreshAll() {
      refreshFastingPage()
      refreshMeditationSetup()
      refreshCantongqiPage()
    }

    fun refreshCountdownOnly() {
      refreshFastingPage()
    }

    private fun buildFastingPage(): View {
      val scroll = createWatchScroll()
      val col = createWatchColumn()

      val topRow = LinearLayout(this@MainWatchActivity).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
      }
      shichenChip = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
        setTypeface(null, Typeface.BOLD)
        setPadding(dp(7), dp(2), dp(7), dp(2))
      }
      streakText = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
        setTypeface(null, Typeface.BOLD)
        setTextColor(0xFFFFA726.toInt())
        gravity = Gravity.END
        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
      }
      topRow.addView(shichenChip)
      topRow.addView(streakText)
      col.addView(topRow)

      // Circular Hero Gauge + Center Info
      val ringBox = FrameLayout(this@MainWatchActivity).apply {
        val sz = dp(116)
        layoutParams = LinearLayout.LayoutParams(sz, sz).apply {
          gravity = Gravity.CENTER_HORIZONTAL
          topMargin = dp(4)
          bottomMargin = dp(4)
        }
      }
      fastingRing = CircularRingView(this@MainWatchActivity).apply {
        layoutParams = FrameLayout.LayoutParams(
          ViewGroup.LayoutParams.MATCH_PARENT,
          ViewGroup.LayoutParams.MATCH_PARENT
        )
      }
      val ringCenter = LinearLayout(this@MainWatchActivity).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER
        layoutParams = FrameLayout.LayoutParams(
          ViewGroup.LayoutParams.MATCH_PARENT,
          ViewGroup.LayoutParams.MATCH_PARENT
        )
        setPadding(dp(10), dp(10), dp(10), dp(10))
      }
      modeLabel = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
        setTypeface(null, Typeface.BOLD)
        gravity = Gravity.CENTER
      }
      countdownText = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 20f)
        setTypeface(Typeface.MONOSPACE, Typeface.BOLD)
        setTextColor(Color.WHITE)
        gravity = Gravity.CENTER
      }
      stageText = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
        setTextColor(0xFFAAAAAA.toInt())
        maxLines = 1
        ellipsize = TextUtils.TruncateAt.END
        gravity = Gravity.CENTER
      }
      ringCenter.addView(modeLabel)
      ringCenter.addView(countdownText)
      ringCenter.addView(stageText)
      ringBox.addView(fastingRing)
      ringBox.addView(ringCenter)
      col.addView(ringBox)

      primaryFastBtn = makePillButton(0xFF45B68C.toInt(), Color.BLACK).apply {
        setOnClickListener {
          val st = WearSyncManager.getState(this@MainWatchActivity)
          if (st.isManualFastActive) {
            val zh = st.isZh
            val hant = st.isHant
            activeDialog?.dismiss()
            activeDialog = AlertDialog.Builder(this@MainWatchActivity)
              .setTitle(if (hant) "結束今日過午？" else if (zh) "结束今日过午？" else "Complete Fast?")
              .setPositiveButton(if (zh) "完成打卡" else "Complete") { _, _ ->
                WearSyncManager.completeFasting(this@MainWatchActivity)
              }
              .setNegativeButton(if (hant) "取消計時" else if (zh) "取消计时" else "Cancel") { _, _ ->
                WearSyncManager.cancelFasting(this@MainWatchActivity)
              }
              .setNeutralButton(if (hant) "繼續" else if (zh) "继续" else "Keep", null)
              .show()
          } else {
            val startHours = resolveStartFastHours(st)
            WearSyncManager.startFasting(this@MainWatchActivity, startHours.toDouble())
          }
        }
      }
      col.addView(primaryFastBtn)

      val quickRow = LinearLayout(this@MainWatchActivity).apply {
        orientation = LinearLayout.HORIZONTAL
        layoutParams = LinearLayout.LayoutParams(
          ViewGroup.LayoutParams.MATCH_PARENT,
          ViewGroup.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(6) }
      }
      waterBtn = makeSmallActionButton(0x2845C4F5.toInt(), 0xFF7AD7FF.toInt()).apply {
        setOnClickListener { WearSyncManager.addWater(this@MainWatchActivity, 250) }
      }
      cravingBtn = makeSmallActionButton(0x28FF9800.toInt(), 0xFFFFB74D.toInt()).apply {
        setOnClickListener { WearSyncManager.recordCravingSurvived(this@MainWatchActivity) }
      }
      checkInBtn = makeSmallActionButton(0x2845B68C.toInt(), 0xFF81C784.toInt()).apply {
        setOnClickListener { WearSyncManager.recordDailyCheckIn(this@MainWatchActivity) }
      }
      quickRow.addView(waterBtn)
      quickRow.addView(cravingBtn)
      quickRow.addView(checkInBtn)
      col.addView(quickRow)

      meditateShortcutBtn = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
        setTextColor(0xFFBBBBBB.toInt())
        gravity = Gravity.CENTER
        setPadding(0, dp(6), 0, dp(10))
        setOnClickListener { pager.setCurrentItem(1, true) }
      }
      col.addView(meditateShortcutBtn)

      scroll.addView(col)
      return scroll
    }

    private fun refreshFastingPage() {
      val st = WearSyncManager.getState(this@MainWatchActivity)
      val zh = st.isZh
      val hant = st.isHant
      val phase = st.currentPhase()
      val curHour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
      val liveShichen = if (hant) WearChineseTime.shichenZh(curHour, true) else if (zh) WearChineseTime.shichenZh(curHour) else WearChineseTime.shichenEn(curHour)
      val ringArgb = if (phase.isFasting) 0xFF45B68C.toInt() else 0xFFE8B84B.toInt()

      shichenChip?.apply {
        text = liveShichen
        setTextColor(ringArgb)
        background = roundedBg((ringArgb and 0x00FFFFFF) or 0x33000000, 12)
      }
      streakText?.text = "🔥 ${st.currentStreak}${if (zh) "天" else "d"}"
      fastingRing?.configure(phase.progress, ringArgb, 7f)
      modeLabel?.apply {
        text = if (phase.isFasting) (if (hant) "過午修行中" else if (zh) "过午修行中" else "Fasting") else (if (hant) "進食視窗" else if (zh) "进食窗口" else "Eating")
        setTextColor(ringArgb)
      }
      countdownText?.text = WearTimeFormatter.hms(phase.remainingSec)
      stageText?.text = if (zh) phase.stageZh else phase.stageEn

      val startHours = resolveStartFastHours(st)
      primaryFastBtn?.apply {
        text = if (st.isManualFastActive) {
          if (hant) "結束今日過午" else if (zh) "结束今日过午" else "Complete Fast"
        } else {
          if (hant) "開啟 ${startHours}h 過午" else if (zh) "开启 ${startHours}h 过午" else "Start ${startHours}h Fast"
        }
        background = roundedBg(ringArgb, 18)
      }
      waterBtn?.text = "💧\n${st.todayWaterMl}"
      cravingBtn?.text = "🛡️\n${if (hant) "護戒" else if (zh) "护戒" else "Calm"}${if (st.todayCravingSurvivedCount > 0) "(${st.todayCravingSurvivedCount})" else ""}"
      checkInBtn?.text = "✓\n${if (st.hasCheckedToday) (if (zh) "已打卡" else "Done") else (if (zh) "打卡" else "Check")}"
      meditateShortcutBtn?.text = if (zh) "🧘 打坐 · 今日 ${st.todayMeditationMinutes} 分 ›" else "🧘 Sit · ${st.todayMeditationMinutes}m ›"
    }

    private fun buildMeditationPage(): View {
      val scroll = createWatchScroll()
      val col = createWatchColumn()

      medTitle = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
        setTypeface(null, Typeface.BOLD)
        gravity = Gravity.CENTER
      }
      col.addView(medTitle)

      // 2x2 Mode grid
      val modes = WearMeditationMode.values()
      for (rowIdx in 0 until 2) {
        val row = LinearLayout(this@MainWatchActivity).apply {
          orientation = LinearLayout.HORIZONTAL
          layoutParams = LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
          ).apply { topMargin = dp(4) }
        }
        for (colIdx in 0 until 2) {
          val mode = modes[rowIdx * 2 + colIdx]
          val btn = makeSmallActionButton(0x19FFFFFF, Color.WHITE).apply {
            setOnClickListener {
              selectedMode = mode
              WearHaptics.tapTick(this@MainWatchActivity)
              if (mode == WearMeditationMode.CANTONGQI) {
                val curHour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
                val outline = CantongqiWearCatalog.outline(this@MainWatchActivity, curHour)
                val recIdx = WearMeditationMode.SUPPORTED_DURATIONS_MIN.indexOf(outline.recommendedMin)
                if (recIdx >= 0) selectedDurationIdx = recIdx
              }
              refreshMeditationSetup()
            }
          }
          modeButtons[mode] = btn
          row.addView(btn)
        }
        col.addView(row)
      }

      // Duration control supporting Rotating Bezel + -/+ taps
      val durBox = LinearLayout(this@MainWatchActivity).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        background = roundedBg(0x16FFFFFF, 14)
        setPadding(dp(8), dp(6), dp(8), dp(6))
        layoutParams = LinearLayout.LayoutParams(
          ViewGroup.LayoutParams.MATCH_PARENT,
          ViewGroup.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(6) }
      }
      val minusBtn = makeStepperButton("−") {
        if (selectedDurationIdx > 0) {
          selectedDurationIdx -= 1
          WearHaptics.tapTick(this@MainWatchActivity)
          refreshMeditationSetup()
        }
      }
      val centerDurCol = LinearLayout(this@MainWatchActivity).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER
        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
      }
      medDurationText = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 17f)
        setTypeface(null, Typeface.BOLD)
        gravity = Gravity.CENTER
      }
      medSubtitle = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 9f)
        setTextColor(0xFFAAAAAA.toInt())
        gravity = Gravity.CENTER
      }
      centerDurCol.addView(medDurationText)
      centerDurCol.addView(medSubtitle)

      val plusBtn = makeStepperButton("+") {
        if (selectedDurationIdx < WearMeditationMode.SUPPORTED_DURATIONS_MIN.lastIndex) {
          selectedDurationIdx += 1
          WearHaptics.tapTick(this@MainWatchActivity)
          refreshMeditationSetup()
        }
      }
      durBox.addView(minusBtn)
      durBox.addView(centerDurCol)
      durBox.addView(plusBtn)
      col.addView(durBox)

      medIntervalBtn = makePillButton(0x1AFFFFFF, Color.WHITE).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
        (layoutParams as LinearLayout.LayoutParams).topMargin = dp(6)
        setOnClickListener {
          intervalChimeMinutes = when (intervalChimeMinutes) {
            0 -> 15
            15 -> 30
            else -> 0
          }
          WearHaptics.tapTick(this@MainWatchActivity)
          refreshMeditationSetup()
        }
      }
      col.addView(medIntervalBtn)

      medSoundBtn = makePillButton(0x1AFFFFFF, Color.WHITE).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
        (layoutParams as LinearLayout.LayoutParams).topMargin = dp(6)
        setOnClickListener {
          selectedSound = selectedSound.next()
          WearAudioManager.saveSound(this@MainWatchActivity, selectedSound)
          WearHaptics.tapTick(this@MainWatchActivity)
          refreshMeditationSetup()
        }
      }
      col.addView(medSoundBtn)

      medStartBtn = makePillButton(selectedMode.accentArgb, Color.BLACK).apply {
        (layoutParams as LinearLayout.LayoutParams).topMargin = dp(6)
        setOnClickListener {
          val st = WearSyncManager.getState(this@MainWatchActivity)
          val zh = st.isZh
          val hant = st.isHant
          val safeIdx = selectedDurationIdx.coerceIn(0, WearMeditationMode.SUPPORTED_DURATIONS_MIN.lastIndex)
          val min = WearMeditationMode.SUPPORTED_DURATIONS_MIN[safeIdx]
          val locked = !st.isLiteUnlocked && (min > 30 || intervalChimeMinutes > 0 || selectedSound.requiresLite)
          if (locked) {
            showLiteSyncDialog(zh, hant)
            return@setOnClickListener
          }
          val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
          launchMeditation(selectedMode, min, hour, intervalChimeMinutes)
        }
      }
      col.addView(medStartBtn)

      scroll.addView(col)
      return scroll
    }

    fun refreshMeditationSetup() {
      val st = WearSyncManager.getState(this@MainWatchActivity)
      val zh = st.isZh
      val hant = st.isHant
      val unlocked = st.isLiteUnlocked
      val accent = selectedMode.accentArgb
      val safeIdx = selectedDurationIdx.coerceIn(0, WearMeditationMode.SUPPORTED_DURATIONS_MIN.lastIndex)
      val min = WearMeditationMode.SUPPORTED_DURATIONS_MIN[safeIdx]
      val durLocked = min > 30 && !unlocked
      val intLocked = intervalChimeMinutes > 0 && !unlocked
      val soundLocked = selectedSound.requiresLite && !unlocked
      val anyLocked = durLocked || intLocked || soundLocked

      medTitle?.apply {
        val badge = when {
          st.isProUnlocked -> " · PRO"
          unlocked -> " · LITE"
          else -> ""
        }
        text = (if (hant) "起坐禪修" else if (zh) "起坐禅修" else "Start Sit") + badge
        setTextColor(accent)
      }
      for ((mode, btn) in modeButtons) {
        val selected = mode == selectedMode
        btn.text = mode.title(zh, hant)
        btn.setTextColor(if (selected) Color.BLACK else Color.WHITE)
        btn.background = roundedBg(if (selected) mode.accentArgb else 0x18FFFFFF, 12)
      }
      medDurationText?.apply {
        text = WearTimeFormatter.durationChip(min, zh, hant) + if (durLocked) " 🔒" else ""
        setTextColor(if (durLocked) 0xFFFFD54F.toInt() else accent)
      }
      medSubtitle?.text = if (durLocked) {
        if (hant) "手機開通 Lite/Pro 解鎖 45m–3h" else if (zh) "手机开通 Lite/Pro 解锁 45m–3h" else "Lite/Pro on phone unlocks 45m–3h"
      } else {
        if (hant) "旋錶圈 / 點± 調 5分–3時" else if (zh) "旋表圈 / 点± 调 5分–3时" else "Bezel / ± : 5m–3h"
      }
      medIntervalBtn?.text = when (intervalChimeMinutes) {
        0 -> if (hant) "途中震動: 僅結束" else if (zh) "途中震动: 仅结束" else "Pulse: End Only"
        else -> (if (hant) "途中輕震: 每${intervalChimeMinutes}分" else if (zh) "途中轻震: 每${intervalChimeMinutes}分" else "Pulse: Every ${intervalChimeMinutes}m") + if (intLocked) " 🔒" else ""
      }
      medSoundBtn?.text = selectedSound.buttonLabel(zh, hant) + if (soundLocked) " 🔒" else ""
      medStartBtn?.apply {
        text = if (anyLocked) {
          if (hant) "👑 手機訂閱同步解鎖" else if (zh) "👑 手机订阅同步解锁" else "👑 Unlock via Phone"
        } else {
          if (hant) "▶ 起坐 · 息屏震動" else if (zh) "▶ 起坐 · 息屏震动" else "▶ Begin Sit"
        }
        background = roundedBg(if (anyLocked) 0xFFFFD54F.toInt() else accent, 18)
      }
    }

    private fun buildCantongqiPage(): View {
      val scroll = createWatchScroll()
      val col = createWatchColumn()

      val navRow = LinearLayout(this@MainWatchActivity).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
      }
      val prevBtn = makeStepperButton("‹") {
        cantongqiSelectedHour = (cantongqiSelectedHour + 23) % 24
        WearHaptics.tapTick(this@MainWatchActivity)
        refreshCantongqiPage()
      }
      val midTitleCol = LinearLayout(this@MainWatchActivity).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER
        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
      }
      cqHeaderText = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
        setTypeface(null, Typeface.BOLD)
        setTextColor(Color.WHITE)
        gravity = Gravity.CENTER
      }
      cqSubHeaderText = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
        setTextColor(0xFFAAAAAA.toInt())
        gravity = Gravity.CENTER
      }
      midTitleCol.addView(cqHeaderText)
      midTitleCol.addView(cqSubHeaderText)

      val nextBtn = makeStepperButton("›") {
        cantongqiSelectedHour = (cantongqiSelectedHour + 1) % 24
        WearHaptics.tapTick(this@MainWatchActivity)
        refreshCantongqiPage()
      }
      navRow.addView(prevBtn)
      navRow.addView(midTitleCol)
      navRow.addView(nextBtn)
      col.addView(navRow)

      val cardRow = LinearLayout(this@MainWatchActivity).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        background = roundedBg(0x18FFFFFF, 12)
        setPadding(dp(8), dp(6), dp(8), dp(6))
        layoutParams = LinearLayout.LayoutParams(
          ViewGroup.LayoutParams.MATCH_PARENT,
          ViewGroup.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(4) }
      }
      cqHexText = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
        setTypeface(null, Typeface.BOLD)
        setTextColor(Color.WHITE)
        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
      }
      cqSuitChip = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
        setTypeface(null, Typeface.BOLD)
        setPadding(dp(6), dp(2), dp(6), dp(2))
      }
      cardRow.addView(cqHexText)
      cardRow.addView(cqSuitChip)
      col.addView(cardRow)

      cqStartBtn = makePillButton(0xFF45B68C.toInt(), Color.BLACK).apply {
        (layoutParams as LinearLayout.LayoutParams).topMargin = dp(5)
        setOnClickListener {
          val st = WearSyncManager.getState(this@MainWatchActivity)
          val outline = CantongqiWearCatalog.outline(this@MainWatchActivity, cantongqiSelectedHour)
          val resolvedSound = if (!selectedSound.requiresLite || st.isLiteUnlocked) selectedSound else WearAmbientSound.RAIN
          MeditationForegroundService.startSession(
            this@MainWatchActivity,
            WearMeditationMode.CANTONGQI,
            outline.recommendedMin,
            outline.hour,
            if (outline.recommendedMin >= 30 && st.isLiteUnlocked) 15 else 0,
            resolvedSound
          )
          startActivity(Intent(this@MainWatchActivity, ActiveMeditationActivity::class.java))
        }
      }
      col.addView(cqStartBtn)

      cqBodyText = TextView(this@MainWatchActivity).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
        setTextColor(0xFFDDDDDD.toInt())
        setLineSpacing(dp(2).toFloat(), 1f)
        setPadding(dp(4), dp(6), dp(4), dp(14))
      }
      col.addView(cqBodyText)

      scroll.addView(col)
      return scroll
    }

    fun refreshCantongqiPage() {
      val st = WearSyncManager.getState(this@MainWatchActivity)
      val zh = st.isZh
      val hant = st.isHant
      val nowHour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
      val entry = CantongqiWearCatalog.outline(this@MainWatchActivity, cantongqiSelectedHour)
      val accent = entry.suitabilityColorArgb()

      cqHeaderText?.text = String.format(Locale.US, "%02d:00 · %s", entry.hour, entry.shichenName(zh, hant))
      cqSubHeaderText?.text = if (entry.hour == nowHour) (if (hant) "此時火候" else if (zh) "此时火候" else "Current Hour") else entry.timeRange
      cqHexText?.text = "${entry.hexagramSymbol} ${entry.hexagramName(zh)}"
      cqSuitChip?.apply {
        text = entry.suitabilityLabel(zh, hant)
        setTextColor(accent)
        background = roundedBg((accent and 0x00FFFFFF) or 0x33000000, 10)
      }
      cqStartBtn?.apply {
        text = if (hant) "▶ 此時起坐 (${entry.recommendedMin}分)" else if (zh) "▶ 此时起坐 (${entry.recommendedMin}分)" else "▶ Sit Now (${entry.recommendedMin}m)"
        background = roundedBg(accent, 18)
      }

      val stepsFormatted = entry.steps(zh).mapIndexed { i, s -> "${i + 1}. $s" }.joinToString("\n")
      cqBodyText?.text = if (hant) {
        "【坐姿】${entry.postureText(true)}\n\n" +
          "【呼吸】${entry.breathText(true)}\n\n" +
          "【心法】${entry.mindText(true)}\n\n" +
          "⚠️ 【禁忌】${entry.tabooText(true)}\n\n" +
          "【四段行持綱要】\n$stepsFormatted\n\n" +
          "100% 免費傳統養生參考 · 禁熬夜憋氣"
      } else if (zh) {
        "【坐姿】${entry.postureText(true)}\n\n" +
          "【呼吸】${entry.breathText(true)}\n\n" +
          "【心法】${entry.mindText(true)}\n\n" +
          "⚠️ 【禁忌】${entry.tabooText(true)}\n\n" +
          "【四段行持纲要】\n$stepsFormatted\n\n" +
          "100% 免费传统养生参考 · 禁熬夜憋气"
      } else {
        "Posture: ${entry.postureText(false)}\n\n" +
          "Breath: ${entry.breathText(false)}\n\n" +
          "Mind: ${entry.mindText(false)}\n\n" +
          "Caution: ${entry.tabooText(false)}\n\n" +
          "4-Step Outline:\n$stepsFormatted\n\n" +
          "100% free wellness guide · Never skip sleep"
      }
    }
  }

  private fun showLiteSyncDialog(zh: Boolean, hant: Boolean = false) {
    activeDialog?.dismiss()
    activeDialog = AlertDialog.Builder(this)
      .setTitle(if (hant) "隨手機訂閱同步解鎖" else if (zh) "随手机订阅同步解锁" else "Synced with Phone Plan")
      .setMessage(
        if (hant) "45分–3小時長坐、途中震鈴與海潮/蟲鳴/鳥語音聲為雅致 Lite/Pro 權益；在手機端訂閱後手錶自動同步解鎖，無需重複付費。"
        else if (zh) "45分–3小时长坐、途中震铃与海潮/虫鸣/鸟语音声为雅致 Lite/Pro 权益；在手机端订阅后手表自动同步解锁，无需重复付费。"
        else "45m–3h sits, interval alerts and extra soundscapes sync automatically from your phone's Lite/Pro plan."
      )
      .setPositiveButton(if (zh) "刷新同步" else "Sync Now") { _, _ ->
        WearSyncManager.requestSyncFromPhone(this)
      }
      .setNegativeButton(if (hant) "切回免費" else if (zh) "切回免费" else "Use Free") { _, _ ->
        val safeIdx = selectedDurationIdx.coerceIn(0, WearMeditationMode.SUPPORTED_DURATIONS_MIN.lastIndex)
        if (WearMeditationMode.SUPPORTED_DURATIONS_MIN[safeIdx] > 30) {
          val idx30 = WearMeditationMode.SUPPORTED_DURATIONS_MIN.indexOf(30)
          if (idx30 >= 0) selectedDurationIdx = idx30
        }
        if (selectedSound.requiresLite) {
          selectedSound = WearAmbientSound.RAIN
          WearAudioManager.saveSound(this, selectedSound)
        }
        intervalChimeMinutes = 0
        pagerAdapter?.refreshMeditationSetup()
      }
      .show()
  }

  private fun createWatchScroll(): ScrollView = ScrollView(this).apply {
    layoutParams = ViewGroup.LayoutParams(
      ViewGroup.LayoutParams.MATCH_PARENT,
      ViewGroup.LayoutParams.MATCH_PARENT
    )
    setBackgroundColor(Color.BLACK)
  }

  private fun createWatchColumn(): LinearLayout = LinearLayout(this).apply {
    orientation = LinearLayout.VERTICAL
    val hPad = dp(18)
    val vPad = dp(20)
    setPadding(hPad, vPad, hPad, vPad)
  }

  private fun makePillButton(bgArgb: Int, textArgb: Int): Button = Button(this).apply {
    isAllCaps = false
    setTextColor(textArgb)
    setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
    setTypeface(null, Typeface.BOLD)
    background = roundedBg(bgArgb, 18)
    minimumHeight = dp(34)
    setPadding(dp(10), dp(4), dp(10), dp(4))
    layoutParams = LinearLayout.LayoutParams(
      ViewGroup.LayoutParams.MATCH_PARENT,
      ViewGroup.LayoutParams.WRAP_CONTENT
    )
  }

  private fun makeSmallActionButton(bgArgb: Int, textArgb: Int): Button = Button(this).apply {
    isAllCaps = false
    setTextColor(textArgb)
    setTextSize(TypedValue.COMPLEX_UNIT_SP, 10f)
    setTypeface(null, Typeface.BOLD)
    maxLines = 2
    ellipsize = TextUtils.TruncateAt.END
    background = roundedBg(bgArgb, 12)
    minimumHeight = dp(36)
    setPadding(dp(2), dp(4), dp(2), dp(4))
    layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
      marginStart = dp(2)
      marginEnd = dp(2)
    }
  }

  private fun makeStepperButton(label: String, onClick: () -> Unit): Button = Button(this).apply {
    text = label
    isAllCaps = false
    setTextColor(Color.WHITE)
    setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
    setTypeface(null, Typeface.BOLD)
    background = roundedBg(0x28FFFFFF, 14)
    val sz = dp(30)
    layoutParams = LinearLayout.LayoutParams(sz, sz)
    setPadding(0, 0, 0, 0)
    setOnClickListener { onClick() }
  }

  private fun roundedBg(argb: Int, radiusDp: Int): GradientDrawable = GradientDrawable().apply {
    shape = GradientDrawable.RECTANGLE
    cornerRadius = dp(radiusDp).toFloat()
    setColor(argb)
  }

  private fun resolveStartFastHours(state: WearWatchState): Int =
    if (state.targetDurationHours.isFinite() && state.targetDurationHours > 0.0) {
      Math.round(state.targetDurationHours).toInt().coerceIn(12, 48)
    } else {
      16
    }

  private fun dp(value: Int): Int =
    TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value.toFloat(), resources.displayMetrics).toInt()
}
