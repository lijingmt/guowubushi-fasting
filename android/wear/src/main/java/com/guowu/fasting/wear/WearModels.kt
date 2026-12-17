package com.guowu.fasting.wear

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar
import java.util.GregorianCalendar
import java.util.Locale

data class CantongqiWearHour(
  val hour: Int,
  val timeRange: String,
  val shichenZh: String,
  val shichenEn: String,
  val hexagramZh: String,
  val hexagramEn: String,
  val hexagramSymbol: String,
  val suitability: String,
  val recommendedMin: Int,
  val postureZh: String,
  val postureEn: String,
  val breathZh: String,
  val breathEn: String,
  val mindZh: String,
  val mindEn: String,
  val tabooZh: String,
  val tabooEn: String,
  val stepsZh: List<String>,
  val stepsEn: List<String>,
  val keLabelZh: String = "",
  val keLabelEn: String = "",
  val heartFireZh: String = "",
  val heartFireEn: String = "",
  val kidneyWaterZh: String = "",
  val kidneyWaterEn: String = "",
  val hourlyActionZh: String = "",
  val hourlyActionEn: String = "",
  val classicQuoteZh: String = "",
  val classicQuoteEn: String = "",
  val practiceSummaryZh: String = "",
  val practiceSummaryEn: String = "",
  val modernBridgeZh: String = "",
  val modernBridgeEn: String = ""
) {
  fun shichenName(zh: Boolean, hant: Boolean = false): String =
    if (zh) (if (hant) WearChineseTime.shichenZh(hour, true) else shichenZh) else shichenEn
  fun hexagramName(zh: Boolean): String = if (zh) hexagramZh else hexagramEn
  fun postureText(zh: Boolean): String = if (zh) postureZh else postureEn
  fun breathText(zh: Boolean): String = if (zh) breathZh else breathEn
  fun mindText(zh: Boolean): String = if (zh) mindZh else mindEn
  fun tabooText(zh: Boolean): String = if (zh) tabooZh else tabooEn
  fun steps(zh: Boolean): List<String> = if (zh) stepsZh else stepsEn
  fun keText(zh: Boolean): String = (if (zh) keLabelZh else keLabelEn).ifBlank { shichenName(zh) }

  fun scrollingLines(zh: Boolean, hant: Boolean = false): List<Pair<String, String>> {
    val lines = mutableListOf<Pair<String, String>>()
    lines.add((if (zh) "${shichenName(true, hant)} · ${keText(true)}" else "${shichenName(false)} · ${keText(false)}") to "$hexagramSymbol ${hexagramName(zh)}")
    val quote = if (zh) classicQuoteZh else classicQuoteEn
    if (quote.isNotBlank()) lines.add((if (hant) "【丹經綱要】" else if (zh) "【丹经纲要】" else "CANTONGQI VERSE") to quote)
    val hf = if (zh) heartFireZh else heartFireEn
    if (hf.isNotBlank()) lines.add((if (hant) "【心火調候】" else if (zh) "【心火调候】" else "HEART STILLNESS") to hf)
    val kw = if (zh) kidneyWaterZh else kidneyWaterEn
    if (kw.isNotBlank()) lines.add((if (hant) "【腎水滋養】" else if (zh) "【肾水滋养】" else "VITAL ROOT") to kw)
    val act = if (zh) hourlyActionZh else hourlyActionEn
    if (act.isNotBlank()) lines.add((if (hant) "【此時行持】" else if (zh) "【此时行持】" else "HOURLY GUIDANCE") to act)
    lines.add((if (hant) "【坐姿調身】" else if (zh) "【坐姿调身】" else "POSTURE") to postureText(zh))
    lines.add((if (hant) "【綿柔呼吸】" else if (zh) "【绵柔呼吸】" else "BREATH") to breathText(zh))
    lines.add((if (hant) "【止觀心法】" else if (zh) "【止观心法】" else "MIND METHOD") to mindText(zh))
    val summary = if (zh) practiceSummaryZh else practiceSummaryEn
    if (summary.isNotBlank()) lines.add((if (hant) "【火候總論】" else if (zh) "【火候总论】" else "FIRE TIMING") to summary)
    val bridge = if (zh) modernBridgeZh else modernBridgeEn
    if (bridge.isNotBlank()) lines.add((if (hant) "【現代身心】" else if (zh) "【现代身心】" else "MODERN VIEW") to bridge)
    steps(zh).forEachIndexed { idx, s ->
      lines.add((if (zh) "【第${idx + 1}步】" else "STEP ${idx + 1}") to s)
    }
    lines.add((if (hant) "【宜忌護持】" else if (zh) "【宜忌护持】" else "CAUTION") to tabooText(zh))
    return lines
  }

  fun suitabilityLabel(zh: Boolean, hant: Boolean = false): String = when (suitability) {
    "recommended" -> if (hant) "黃金佳時" else if (zh) "黄金佳时" else "Optimal Sit"
    "sleep_priority" -> if (hant) "安眠養元" else if (zh) "安眠养元" else "Sleep First"
    else -> if (hant) "順勢輕調" else if (zh) "顺势轻调" else "Light Sit"
  }

  fun suitabilityColorArgb(): Int = when (suitability) {
    "recommended" -> 0xFF45B68C.toInt()
    "sleep_priority" -> 0xFF8FA3F5.toInt()
    else -> 0xFFE8B84B.toInt()
  }
}

object WearChineseTime {
  private val shichensZh = listOf("子时", "丑时", "寅时", "卯时", "辰时", "巳时", "午时", "未时", "申时", "酉时", "戌时", "亥时")
  private val shichensZhHant = listOf("子時", "丑時", "寅時", "卯時", "辰時", "巳時", "午時", "未時", "申時", "酉時", "戌時", "亥時")
  private val shichensEn = listOf("Zi", "Chou", "Yin", "Mao", "Chen", "Si", "Wu", "Wei", "Shen", "You", "Xu", "Hai")
  private val charsZh = listOf("子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥")
  private val hexZh = listOf("复卦", "临卦", "泰卦", "大壮", "夬卦", "乾卦", "姤卦", "遁卦", "否卦", "观卦", "剥卦", "坤卦")
  private val hexZhHant = listOf("復卦", "臨卦", "泰卦", "大壯", "夬卦", "乾卦", "姤卦", "遁卦", "否卦", "觀卦", "剝卦", "坤卦")
  private val hexSymbols = listOf("䷗", "䷒", "䷊", "䷡", "䷪", "䷀", "䷫", "䷠", "䷋", "䷓", "䷖", "䷁")

  fun shichenIndex(hour: Int): Int {
    val h = ((hour % 24) + 24) % 24
    return if (h == 23 || h == 0) 0 else (h + 1) / 2
  }

  fun shichenZh(hour: Int, hant: Boolean = false): String {
    val idx = shichenIndex(hour)
    return if (hant) shichensZhHant[idx] else shichensZh[idx]
  }
  fun shichenEn(hour: Int): String = shichensEn[shichenIndex(hour)]
  fun shichenChar(hour: Int): String = charsZh[shichenIndex(hour)]
  fun hexagramShort(hour: Int, hant: Boolean = false): String {
    val idx = shichenIndex(hour)
    return if (hant) hexZhHant[idx] else hexZh[idx]
  }
  fun hexagramSymbol(hour: Int): String = hexSymbols[shichenIndex(hour)]
}

object CantongqiWearCatalog {
  @Volatile
  private var cached: List<CantongqiWearHour>? = null

  fun allHours(context: Context): List<CantongqiWearHour> {
    cached?.let { return it }
    val loaded = mutableListOf<CantongqiWearHour>()
    try {
      val jsonText = context.assets.open("cantongqi_24h.json").bufferedReader().use { it.readText() }
      val arr = JSONArray(jsonText)
      for (i in 0 until arr.length()) {
        val obj = arr.getJSONObject(i)
        loaded.add(
          CantongqiWearHour(
            hour = obj.getInt("hour"),
            timeRange = obj.getString("timeRange"),
            shichenZh = obj.getString("shichenZh"),
            shichenEn = obj.getString("shichenEn"),
            hexagramZh = obj.getString("hexagramZh"),
            hexagramEn = obj.getString("hexagramEn"),
            hexagramSymbol = obj.getString("hexagramSymbol"),
            suitability = obj.getString("suitability"),
            recommendedMin = obj.getInt("recommendedMin"),
            postureZh = obj.getString("postureZh"),
            postureEn = obj.getString("postureEn"),
            breathZh = obj.getString("breathZh"),
            breathEn = obj.getString("breathEn"),
            mindZh = obj.getString("mindZh"),
            mindEn = obj.getString("mindEn"),
            tabooZh = obj.getString("tabooZh"),
            tabooEn = obj.getString("tabooEn"),
            stepsZh = jsonArrayToList(obj.getJSONArray("stepsZh")),
            stepsEn = jsonArrayToList(obj.getJSONArray("stepsEn")),
            keLabelZh = obj.optString("keLabelZh", ""),
            keLabelEn = obj.optString("keLabelEn", ""),
            heartFireZh = obj.optString("heartFireZh", ""),
            heartFireEn = obj.optString("heartFireEn", ""),
            kidneyWaterZh = obj.optString("kidneyWaterZh", ""),
            kidneyWaterEn = obj.optString("kidneyWaterEn", ""),
            hourlyActionZh = obj.optString("hourlyActionZh", ""),
            hourlyActionEn = obj.optString("hourlyActionEn", ""),
            classicQuoteZh = obj.optString("classicQuoteZh", ""),
            classicQuoteEn = obj.optString("classicQuoteEn", ""),
            practiceSummaryZh = obj.optString("practiceSummaryZh", ""),
            practiceSummaryEn = obj.optString("practiceSummaryEn", ""),
            modernBridgeZh = obj.optString("modernBridgeZh", ""),
            modernBridgeEn = obj.optString("modernBridgeEn", "")
          )
        )
      }
    } catch (_: Throwable) {
    }

    val result = if (loaded.size == 24) {
      loaded.sortedBy { it.hour }
    } else {
      (0 until 24).map { h ->
        CantongqiWearHour(
          hour = h,
          timeRange = String.format(Locale.US, "%02d:00–%02d:59", h, h),
          shichenZh = WearChineseTime.shichenZh(h),
          shichenEn = WearChineseTime.shichenEn(h),
          hexagramZh = WearChineseTime.hexagramShort(h),
          hexagramEn = "Fire Cycle",
          hexagramSymbol = WearChineseTime.hexagramSymbol(h),
          suitability = if (h >= 23 || h <= 4) "sleep_priority" else "recommended",
          recommendedMin = if (h >= 23 || h <= 4) 5 else 15,
          postureZh = "端身松肩，含胸拔背，自然安坐。",
          postureEn = "Sit upright with relaxed shoulders.",
          breathZh = "鼻吸鼻呼，绵柔细长，不憋气。",
          breathEn = "Smooth nasal breathing with zero holds.",
          mindZh = "心火下行，肾水上温，安住呼吸。",
          mindEn = "Calm attention settles smoothly.",
          tabooZh = "不熬夜硬坐，勿急躁憋气。",
          tabooEn = "Never sacrifice sleep or force holds.",
          stepsZh = listOf("安坐调身", "匀细鼻息", "心息相依", "温和收功"),
          stepsEn = listOf("Settle posture", "Soften breath", "Rest awareness", "Gentle close")
        )
      }
    }
    cached = result
    return result
  }

  fun outline(context: Context, hour: Int): CantongqiWearHour {
    val list = allHours(context)
    val norm = ((hour % 24) + 24) % 24
    return list.firstOrNull { it.hour == norm } ?: list.first()
  }

  private fun jsonArrayToList(arr: JSONArray): List<String> {
    val out = ArrayList<String>(arr.length())
    for (i in 0 until arr.length()) {
      out.add(arr.optString(i, ""))
    }
    return out
  }
}

enum class WearMeditationMode(val raw: String, val accentArgb: Int) {
  CANTONGQI("cantongqi_alchemy", 0xFFE8B84B.toInt()),
  VITALITY("vitality_seated", 0xFF45B68C.toInt()),
  EAR_ORGAN("ear_organ", 0xFF6AB8F5.toInt()),
  STILLNESS("stillness", 0xFF8FD6AD.toInt());

  fun title(zh: Boolean, hant: Boolean = false): String = when (this) {
    CANTONGQI -> if (hant) "參同契" else if (zh) "参同契" else "Cantongqi"
    VITALITY -> if (hant) "煉精化氣" else if (zh) "炼精化气" else "Vitality"
    EAR_ORGAN -> if (hant) "耳根圓通" else if (zh) "耳根圆通" else "Ear-Organ"
    STILLNESS -> if (hant) "靜坐調息" else if (zh) "静坐调息" else "Stillness"
  }

  fun subtitle(zh: Boolean, hant: Boolean = false): String = when (this) {
    CANTONGQI -> if (hant) "心火腎水 · 24h綱要" else if (zh) "心火肾水 · 24h纲要" else "24h Fire Clock Outline"
    VITALITY -> if (hant) "收攝培元 · 最長3h" else if (zh) "收摄培元 · 最长3h" else "Nourish · Up to 3h"
    EAR_ORGAN -> if (hant) "返聞自性 · 最長3h" else if (zh) "返闻自性 · 最长3h" else "Listen · Up to 3h"
    STILLNESS -> if (hant) "止觀安神 · 輕盈" else if (zh) "止观安神 · 轻盈" else "Calm Breath Focus"
  }

  companion object {
    val SUPPORTED_DURATIONS_MIN = listOf(5, 10, 15, 20, 30, 45, 60, 90, 120, 150, 180)
    fun fromRaw(raw: String?): WearMeditationMode =
      values().firstOrNull { it.raw == raw } ?: CANTONGQI
  }
}

data class FastingPhaseResult(
  val isFasting: Boolean,
  val progress: Float,
  val remainingSec: Int,
  val elapsedSec: Int,
  val stageZh: String,
  val stageEn: String
)

data class WearWatchState(
  var updatedAt: Long,
  var mode: String,
  var cutoffHour: Int,
  var fastStartEpochMs: Long?,
  var fastEndEpochMs: Long?,
  var targetDurationHours: Double,
  var stageTitleZh: String,
  var stageTitleEn: String,
  var shichenZh: String,
  var shichenEn: String,
  var currentStreak: Int,
  var hasCheckedToday: Boolean,
  var todayWaterMl: Int,
  var dailyWaterGoalMl: Int,
  var todayMeditationMinutes: Int,
  var todayCravingSurvivedCount: Int,
  var language: String,
  var subscriptionTier: String = "free",
  var lastDayString: String
) {
  val isZh: Boolean
    get() {
      val l = language.trim().lowercase(Locale.US).replace('_', '-')
      return l == "zh" || l.startsWith("zh-")
    }

  val isHant: Boolean
    get() {
      val l = language.trim().lowercase(Locale.US).replace('_', '-')
      if (l.startsWith("zh-hans")) return false
      return l == "zh-hant" || l.startsWith("zh-hant-") ||
        l == "zh-tw" || l.startsWith("zh-tw-") ||
        l == "zh-hk" || l.startsWith("zh-hk-") ||
        l == "zh-mo" || l.startsWith("zh-mo-")
    }

  val isLiteUnlocked: Boolean
    get() = subscriptionTier == "lite" || subscriptionTier == "pro"

  val isProUnlocked: Boolean
    get() = subscriptionTier == "pro"

  val isManualFastActive: Boolean
    get() = fastStartEpochMs != null && fastEndEpochMs != null && mode == "fasting"

  fun ensureTodayBucket() {
    val today = todayString()
    if (lastDayString != today) {
      todayWaterMl = 0
      todayMeditationMinutes = 0
      todayCravingSurvivedCount = 0
      hasCheckedToday = false
      lastDayString = today
    }
  }

  fun currentPhase(nowMs: Long = System.currentTimeMillis()): FastingPhaseResult {
    val startMs = fastStartEpochMs
    val endMs = fastEndEpochMs
    if (startMs != null && endMs != null && startMs > 0L && endMs > startMs && mode == "fasting") {
      val totalSec = maxOf(1L, (endMs - startMs) / 1000L)
      val elapsed = maxOf(0L, (nowMs - startMs) / 1000L).coerceAtMost(365L * 86400L)
      val remaining = maxOf(0L, (endMs - nowMs) / 1000L).coerceAtMost(365L * 86400L)
      val progress = (elapsed.toFloat() / totalSec.toFloat()).coerceIn(0f, 1f)
      val stage = physiologicalStage(elapsed / 3600.0)
      return FastingPhaseResult(true, progress, remaining.toInt(), elapsed.toInt(), stage.first, stage.second)
    }

    val cal = Calendar.getInstance().apply { timeInMillis = nowMs }
    val hour = cal.get(Calendar.HOUR_OF_DAY)
    val cutoff = cutoffHour.coerceIn(11, 20)
    val fastHours = if (targetDurationHours.isFinite() && targetDurationHours > 0.0) {
      Math.round(targetDurationHours).toInt().coerceIn(10, 23)
    } else {
      16
    }
    val eatStart = (cutoff + fastHours) % 24
    val eatHours = 24 - fastHours
    val isFasting = if (eatStart < cutoff) {
      hour >= cutoff || hour < eatStart
    } else {
      hour >= cutoff && hour < eatStart
    }

    if (isFasting) {
      val startCal = (cal.clone() as Calendar).apply {
        set(Calendar.HOUR_OF_DAY, cutoff)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
        if (eatStart < cutoff && hour < eatStart) add(Calendar.DAY_OF_YEAR, -1)
      }
      val endCal = (startCal.clone() as Calendar).apply { add(Calendar.HOUR_OF_DAY, fastHours) }
      val totalSec = maxOf(1L, (endCal.timeInMillis - startCal.timeInMillis) / 1000L)
      val elapsed = maxOf(0L, (nowMs - startCal.timeInMillis) / 1000L).coerceAtMost(365L * 86400L)
      val remaining = maxOf(0L, (endCal.timeInMillis - nowMs) / 1000L).coerceAtMost(365L * 86400L)
      val stage = physiologicalStage(elapsed / 3600.0)
      return FastingPhaseResult(true, (elapsed.toFloat() / totalSec.toFloat()).coerceIn(0f, 1f), remaining.toInt(), elapsed.toInt(), stage.first, stage.second)
    } else {
      val startCal = (cal.clone() as Calendar).apply {
        set(Calendar.HOUR_OF_DAY, eatStart)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
        if (eatStart > cutoff && hour < cutoff) add(Calendar.DAY_OF_YEAR, -1)
      }
      val endCal = (startCal.clone() as Calendar).apply { add(Calendar.HOUR_OF_DAY, eatHours) }
      val totalSec = maxOf(1L, (endCal.timeInMillis - startCal.timeInMillis) / 1000L)
      val elapsed = maxOf(0L, (nowMs - startCal.timeInMillis) / 1000L).coerceAtMost(365L * 86400L)
      val remaining = maxOf(0L, (endCal.timeInMillis - nowMs) / 1000L).coerceAtMost(365L * 86400L)
      return FastingPhaseResult(
        false,
        (elapsed.toFloat() / totalSec.toFloat()).coerceIn(0f, 1f),
        remaining.toInt(),
        elapsed.toInt(),
        if (isHant) "進食視窗" else "进食窗口",
        "Eating Window"
      )
    }
  }

  private fun physiologicalStage(fastingHours: Double): Pair<String, String> = when {
    fastingHours < 4 -> "消化平息期" to "Digestive Rest"
    fastingHours < 10 -> (if (isHant) "糖原轉化期" else "糖原转化期") to "Glycogen Shift"
    fastingHours < 14 -> (if (isHant) "燃脂啟動期" else "燃脂启动期") to "Fat Burn Active"
    else -> "深度自噬期" to "Deep Renewal"
  }

  fun toJson(): JSONObject = JSONObject().apply {
    put("updatedAt", updatedAt)
    put("mode", mode)
    put("cutoffHour", cutoffHour)
    if (fastStartEpochMs != null) put("fastStartEpochMs", fastStartEpochMs) else put("fastStartEpochMs", JSONObject.NULL)
    if (fastEndEpochMs != null) put("fastEndEpochMs", fastEndEpochMs) else put("fastEndEpochMs", JSONObject.NULL)
    put("targetDurationHours", targetDurationHours)
    put("stageTitleZh", stageTitleZh)
    put("stageTitleEn", stageTitleEn)
    put("shichenZh", shichenZh)
    put("shichenEn", shichenEn)
    put("currentStreak", currentStreak)
    put("hasCheckedToday", hasCheckedToday)
    put("todayWaterMl", todayWaterMl)
    put("dailyWaterGoalMl", dailyWaterGoalMl)
    put("todayMeditationMinutes", todayMeditationMinutes)
    put("todayCravingSurvivedCount", todayCravingSurvivedCount)
    put("language", language)
    put("subscriptionTier", subscriptionTier)
    put("lastDayString", lastDayString)
  }

  companion object {
    fun todayString(): String {
      val cal = GregorianCalendar()
      return String.format(
        Locale.US,
        "%04d-%02d-%02d",
        cal.get(Calendar.YEAR),
        cal.get(Calendar.MONTH) + 1,
        cal.get(Calendar.DAY_OF_MONTH)
      )
    }

    fun defaultState(): WearWatchState {
      val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
      val defaultTag = Locale.getDefault().toLanguageTag()
      val normTag = defaultTag.trim().lowercase(Locale.US).replace('_', '-')
      val langZh = normTag == "zh" || normTag.startsWith("zh-")
      val parts = normTag.split('-').filter { it.isNotEmpty() }
      val langHant = langZh && !parts.contains("hans") && (
        parts.contains("hant") || parts.contains("tw") || parts.contains("hk") || parts.contains("mo")
      )
      return WearWatchState(
        updatedAt = System.currentTimeMillis(),
        mode = if (hour >= 13 || hour < 5) "fasting" else "eating",
        cutoffHour = 13,
        fastStartEpochMs = null,
        fastEndEpochMs = null,
        targetDurationHours = 16.0,
        stageTitleZh = if (langHant) "安穩護持" else "安稳护持",
        stageTitleEn = "Steady Rhythm",
        shichenZh = WearChineseTime.shichenZh(hour, langHant),
        shichenEn = WearChineseTime.shichenEn(hour),
        currentStreak = 0,
        hasCheckedToday = false,
        todayWaterMl = 0,
        dailyWaterGoalMl = 1800,
        todayMeditationMinutes = 0,
        todayCravingSurvivedCount = 0,
        language = if (langZh && defaultTag.isNotBlank()) defaultTag else if (langZh) "zh" else "en",
        subscriptionTier = "free",
        lastDayString = todayString()
      )
    }

    fun fromJsonString(raw: String?): WearWatchState? {
      if (raw.isNullOrBlank()) return null
      return try {
        val obj = JSONObject(raw)
        val base = defaultState()
        WearWatchState(
          updatedAt = obj.optLong("updatedAt", base.updatedAt),
          mode = obj.optString("mode", base.mode),
          cutoffHour = obj.optInt("cutoffHour", base.cutoffHour).coerceIn(0, 23),
          fastStartEpochMs = if (obj.isNull("fastStartEpochMs")) null else obj.optLong("fastStartEpochMs").takeIf { it > 0L },
          fastEndEpochMs = if (obj.isNull("fastEndEpochMs")) null else obj.optLong("fastEndEpochMs").takeIf { it > 0L },
          targetDurationHours = obj.optDouble("targetDurationHours", base.targetDurationHours).takeIf { it.isFinite() && it > 0.0 } ?: base.targetDurationHours,
          stageTitleZh = obj.optString("stageTitleZh", base.stageTitleZh),
          stageTitleEn = obj.optString("stageTitleEn", base.stageTitleEn),
          shichenZh = obj.optString("shichenZh", base.shichenZh),
          shichenEn = obj.optString("shichenEn", base.shichenEn),
          currentStreak = obj.optInt("currentStreak", 0).coerceAtLeast(0),
          hasCheckedToday = obj.optBoolean("hasCheckedToday", false),
          todayWaterMl = obj.optInt("todayWaterMl", 0).coerceAtLeast(0),
          dailyWaterGoalMl = obj.optInt("dailyWaterGoalMl", 1800).coerceIn(250, 10000),
          todayMeditationMinutes = obj.optInt("todayMeditationMinutes", 0).coerceAtLeast(0),
          todayCravingSurvivedCount = obj.optInt("todayCravingSurvivedCount", 0).coerceAtLeast(0),
          language = obj.optString("language", base.language),
          subscriptionTier = obj.optString("subscriptionTier", "free"),
          lastDayString = obj.optString("lastDayString", todayString())
        )
      } catch (_: Throwable) {
        null
      }
    }
  }
}

object WearTimeFormatter {
  fun hms(totalSeconds: Int): String {
    val s = maxOf(0, totalSeconds)
    val h = s / 3600
    val m = (s % 3600) / 60
    val sec = s % 60
    return if (h > 0) {
      String.format(Locale.US, "%d:%02d:%02d", h, m, sec)
    } else {
      String.format(Locale.US, "%02d:%02d", m, sec)
    }
  }

  fun durationChip(minutes: Int, zh: Boolean, hant: Boolean = false): String {
    if (minutes >= 60) {
      val h = minutes / 60
      val rem = minutes % 60
      if (rem == 0) return if (hant) "${h} 小時" else if (zh) "${h} 小时" else "${h} hr"
      return "${h}h ${rem}m"
    }
    return if (hant) "${minutes} 分鐘" else if (zh) "${minutes} 分钟" else "${minutes} min"
  }
}
