import Foundation
import SwiftUI

struct CantongqiWatchHour: Codable, Identifiable, Equatable {
  let hour: Int
  let timeRange: String
  let shichenZh: String
  let shichenEn: String
  let hexagramZh: String
  let hexagramEn: String
  let hexagramSymbol: String
  let suitability: String
  let recommendedMin: Int
  let postureZh: String
  let postureEn: String
  let breathZh: String
  let breathEn: String
  let mindZh: String
  let mindEn: String
  let tabooZh: String
  let tabooEn: String
  let stepsZh: [String]
  let stepsEn: [String]
  let keLabelZh: String?
  let keLabelEn: String?
  let heartFireZh: String?
  let heartFireEn: String?
  let kidneyWaterZh: String?
  let kidneyWaterEn: String?
  let hourlyActionZh: String?
  let hourlyActionEn: String?
  let classicQuoteZh: String?
  let classicQuoteEn: String?
  let practiceSummaryZh: String?
  let practiceSummaryEn: String?
  let modernBridgeZh: String?
  let modernBridgeEn: String?

  var id: Int { hour }

  func isZh(_ zh: Bool) -> Bool { zh }

  func shichenName(_ zh: Bool, isHant: Bool = false) -> String {
    zh ? (isHant ? ChineseTimeHelper.shichenZh(forHour: hour, isHant: true) : shichenZh) : shichenEn
  }
  func hexagramName(_ zh: Bool) -> String { zh ? hexagramZh : hexagramEn }
  func postureText(_ zh: Bool) -> String { zh ? postureZh : postureEn }
  func breathText(_ zh: Bool) -> String { zh ? breathZh : breathEn }
  func mindText(_ zh: Bool) -> String { zh ? mindZh : mindEn }
  func tabooText(_ zh: Bool) -> String { zh ? tabooZh : tabooEn }
  func steps(_ zh: Bool) -> [String] { zh ? stepsZh : stepsEn }
  func keText(_ zh: Bool) -> String { (zh ? keLabelZh : keLabelEn) ?? shichenName(zh) }
  func heartFireText(_ zh: Bool) -> String { (zh ? heartFireZh : heartFireEn) ?? mindText(zh) }
  func kidneyWaterText(_ zh: Bool) -> String { (zh ? kidneyWaterZh : kidneyWaterEn) ?? breathText(zh) }
  func hourlyActionText(_ zh: Bool) -> String { (zh ? hourlyActionZh : hourlyActionEn) ?? "" }
  func classicQuoteText(_ zh: Bool) -> String { (zh ? classicQuoteZh : classicQuoteEn) ?? "" }
  func practiceSummaryText(_ zh: Bool) -> String { (zh ? practiceSummaryZh : practiceSummaryEn) ?? "" }
  func modernBridgeText(_ zh: Bool) -> String { (zh ? modernBridgeZh : modernBridgeEn) ?? "" }

  func scrollingLines(_ zh: Bool, isHant: Bool = false) -> [(tag: String, body: String)] {
    var lines: [(String, String)] = []
    lines.append((
      zh ? "\(shichenName(true, isHant: isHant)) · \(keText(true))" : "\(shichenName(false)) · \(keText(false))",
      "\(hexagramSymbol) \(hexagramName(zh))"
    ))
    let quote = classicQuoteText(zh)
    if !quote.isEmpty {
      lines.append((isHant ? "【丹經綱要】" : (zh ? "【丹经纲要】" : "CANTONGQI VERSE"), quote))
    }
    let hf = heartFireText(zh)
    if !hf.isEmpty {
      lines.append((isHant ? "【心火調候】" : (zh ? "【心火调候】" : "HEART STILLNESS"), hf))
    }
    let kw = kidneyWaterText(zh)
    if !kw.isEmpty {
      lines.append((isHant ? "【腎水滋養】" : (zh ? "【肾水滋养】" : "VITAL ROOT"), kw))
    }
    let act = hourlyActionText(zh)
    if !act.isEmpty {
      lines.append((isHant ? "【此時行持】" : (zh ? "【此时行持】" : "HOURLY GUIDANCE"), act))
    }
    lines.append((isHant ? "【坐姿調身】" : (zh ? "【坐姿调身】" : "POSTURE"), postureText(zh)))
    lines.append((isHant ? "【綿柔呼吸】" : (zh ? "【绵柔呼吸】" : "BREATH"), breathText(zh)))
    lines.append((isHant ? "【止觀心法】" : (zh ? "【止观心法】" : "MIND METHOD"), mindText(zh)))
    let summary = practiceSummaryText(zh)
    if !summary.isEmpty {
      lines.append((isHant ? "【火候總論】" : (zh ? "【火候总论】" : "FIRE TIMING"), summary))
    }
    let bridge = modernBridgeText(zh)
    if !bridge.isEmpty {
      lines.append((isHant ? "【現代身心】" : (zh ? "【现代身心】" : "MODERN VIEW"), bridge))
    }
    for (i, st) in steps(zh).enumerated() {
      lines.append((zh ? "【第\(i + 1)步】" : "STEP \(i + 1)", st))
    }
    lines.append((isHant ? "【宜忌護持】" : (zh ? "【宜忌护持】" : "CAUTION"), tabooText(zh)))
    return lines
  }

  func suitabilityLabel(_ zh: Bool, isHant: Bool = false) -> String {
    switch suitability {
    case "recommended":
      return isHant ? "黃金佳時" : (zh ? "黄金佳时" : "Optimal Sit")
    case "sleep_priority":
      return isHant ? "安眠養元" : (zh ? "安眠养元" : "Sleep First")
    default:
      return isHant ? "順勢輕調" : (zh ? "顺势轻调" : "Light Sit")
    }
  }

  var suitabilityColor: Color {
    switch suitability {
    case "recommended":
      return Color(red: 0.27, green: 0.78, blue: 0.57)
    case "sleep_priority":
      return Color(red: 0.56, green: 0.64, blue: 0.96)
    default:
      return Color(red: 0.91, green: 0.72, blue: 0.29)
    }
  }
}

enum CantongqiWatchCatalog {
  static let allHours: [CantongqiWatchHour] = {
    if let url = Bundle.main.url(forResource: "cantongqi_24h", withExtension: "json"),
       let data = try? Data(contentsOf: url),
       let decoded = try? JSONDecoder().decode([CantongqiWatchHour].self, from: data),
       decoded.count == 24 {
      return decoded.sorted { $0.hour < $1.hour }
    }
    return (0..<24).map { h in
      CantongqiWatchHour(
        hour: h,
        timeRange: String(format: "%02d:00–%02d:59", h, h),
        shichenZh: ChineseTimeHelper.shichenZh(forHour: h),
        shichenEn: ChineseTimeHelper.shichenEn(forHour: h),
        hexagramZh: "周易火候",
        hexagramEn: "Fire Cycle",
        hexagramSymbol: "☰",
        suitability: (h >= 23 || h <= 4) ? "sleep_priority" : "recommended",
        recommendedMin: (h >= 23 || h <= 4) ? 5 : 15,
        postureZh: "端身松肩，含胸拔背，自然安坐。",
        postureEn: "Sit upright with relaxed shoulders and an unforced spine.",
        breathZh: "鼻吸鼻呼，绵柔细长，不憋气。",
        breathEn: "Soft, unstrained nasal breathing without holding.",
        mindZh: "心火下行，肾水上温，安住当下呼吸。",
        mindEn: "Calm attention descends softly like cool stillness meeting warmth.",
        tabooZh: "不熬夜硬坐，勿急躁憋气。",
        tabooEn: "Never sacrifice sleep or force breath holds.",
        stepsZh: ["安坐调身", "匀细鼻息", "心息相依", "温和收功"],
        stepsEn: ["Settle posture", "Soften breath", "Rest awareness", "Gentle close"],
        keLabelZh: nil,
        keLabelEn: nil,
        heartFireZh: nil,
        heartFireEn: nil,
        kidneyWaterZh: nil,
        kidneyWaterEn: nil,
        hourlyActionZh: nil,
        hourlyActionEn: nil,
        classicQuoteZh: nil,
        classicQuoteEn: nil,
        practiceSummaryZh: nil,
        practiceSummaryEn: nil,
        modernBridgeZh: nil,
        modernBridgeEn: nil
      )
    }
  }()

  static func outline(forHour hour: Int) -> CantongqiWatchHour {
    let normalized = ((hour % 24) + 24) % 24
    return allHours.first(where: { $0.hour == normalized }) ?? allHours[0]
  }
}

enum ChineseTimeHelper {
  static let shichensZh = ["子时", "丑时", "寅时", "卯时", "辰时", "巳时", "午时", "未时", "申时", "酉时", "戌时", "亥时"]
  static let shichensZhHant = ["子時", "丑時", "寅時", "卯時", "辰時", "巳時", "午時", "未時", "申時", "酉時", "戌時", "亥時"]
  static let shichensEn = ["Zi", "Chou", "Yin", "Mao", "Chen", "Si", "Wu", "Wei", "Shen", "You", "Xu", "Hai"]

  static func shichenIndex(forHour hour: Int) -> Int {
    let h = ((hour % 24) + 24) % 24
    if h == 23 || h == 0 { return 0 }
    return (h + 1) / 2
  }

  static func shichenZh(forHour hour: Int, isHant: Bool = false) -> String {
    let idx = shichenIndex(forHour: hour)
    return isHant ? shichensZhHant[idx] : shichensZh[idx]
  }

  static func shichenEn(forHour hour: Int) -> String {
    shichensEn[shichenIndex(forHour: hour)]
  }
}

enum WatchMeditationMode: String, CaseIterable, Identifiable {
  case cantongqi = "cantongqi_alchemy"
  case vitality = "vitality_seated"
  case earOrgan = "ear_organ"
  case stillness = "stillness"

  var id: String { rawValue }

  func title(_ zh: Bool, isHant: Bool = false) -> String {
    switch self {
    case .cantongqi: return isHant ? "參同契·按時" : (zh ? "参同契·按时" : "Cantongqi")
    case .vitality: return isHant ? "煉精化氣" : (zh ? "炼精化气" : "Vitality Sit")
    case .earOrgan: return isHant ? "耳根圓通" : (zh ? "耳根圆通" : "Ear-Organ")
    case .stillness: return isHant ? "靜坐調息" : (zh ? "静坐调息" : "Stillness")
    }
  }

  func subtitle(_ zh: Bool, isHant: Bool = false) -> String {
    switch self {
    case .cantongqi: return isHant ? "心火腎水 · 24h綱要" : (zh ? "心火肾水 · 24h纲要" : "24h Fire Clock Outline")
    case .vitality: return isHant ? "收攝培元 · 最長3h" : (zh ? "收摄培元 · 最长3h" : "Nourish · Up to 3h")
    case .earOrgan: return isHant ? "返聞自性 · 最長3h" : (zh ? "返闻自性 · 最长3h" : "Listen · Up to 3h")
    case .stillness: return isHant ? "止觀安神 · 輕盈" : (zh ? "止观安神 · 轻盈" : "Calm Breath Focus")
    }
  }

  var iconName: String {
    switch self {
    case .cantongqi: return "flame.fill"
    case .vitality: return "sparkles"
    case .earOrgan: return "ear.fill"
    case .stillness: return "leaf.fill"
    }
  }

  var accentColor: Color {
    switch self {
    case .cantongqi: return Color(red: 0.92, green: 0.71, blue: 0.28)
    case .vitality: return Color(red: 0.26, green: 0.78, blue: 0.58)
    case .earOrgan: return Color(red: 0.42, green: 0.72, blue: 0.96)
    case .stillness: return Color(red: 0.56, green: 0.84, blue: 0.68)
    }
  }

  static let supportedDurationsMin: [Int] = [5, 10, 15, 20, 30, 45, 60, 90, 120, 150, 180]
}

struct WatchState: Codable, Equatable {
  var updatedAt: Double
  var mode: String // "eating" or "fasting"
  var cutoffHour: Int
  var fastStartEpochMs: Double?
  var fastEndEpochMs: Double?
  var targetDurationHours: Double
  var stageTitleZh: String
  var stageTitleEn: String
  var shichenZh: String
  var shichenEn: String
  var currentStreak: Int
  var hasCheckedToday: Bool
  var todayWaterMl: Int
  var dailyWaterGoalMl: Int
  var todayMeditationMinutes: Int
  var todayCravingSurvivedCount: Int
  var language: String
  var subscriptionTier: String
  var lastDayString: String

  enum CodingKeys: String, CodingKey {
    case updatedAt, mode, cutoffHour, fastStartEpochMs, fastEndEpochMs, targetDurationHours
    case stageTitleZh, stageTitleEn, shichenZh, shichenEn
    case currentStreak, hasCheckedToday, todayWaterMl, dailyWaterGoalMl
    case todayMeditationMinutes, todayCravingSurvivedCount, language, subscriptionTier, lastDayString
  }

  init(
    updatedAt: Double,
    mode: String,
    cutoffHour: Int,
    fastStartEpochMs: Double?,
    fastEndEpochMs: Double?,
    targetDurationHours: Double,
    stageTitleZh: String,
    stageTitleEn: String,
    shichenZh: String,
    shichenEn: String,
    currentStreak: Int,
    hasCheckedToday: Bool,
    todayWaterMl: Int,
    dailyWaterGoalMl: Int,
    todayMeditationMinutes: Int,
    todayCravingSurvivedCount: Int,
    language: String,
    subscriptionTier: String = "free",
    lastDayString: String
  ) {
    self.updatedAt = updatedAt
    self.mode = mode
    self.cutoffHour = cutoffHour
    self.fastStartEpochMs = fastStartEpochMs
    self.fastEndEpochMs = fastEndEpochMs
    self.targetDurationHours = targetDurationHours
    self.stageTitleZh = stageTitleZh
    self.stageTitleEn = stageTitleEn
    self.shichenZh = shichenZh
    self.shichenEn = shichenEn
    self.currentStreak = currentStreak
    self.hasCheckedToday = hasCheckedToday
    self.todayWaterMl = todayWaterMl
    self.dailyWaterGoalMl = dailyWaterGoalMl
    self.todayMeditationMinutes = todayMeditationMinutes
    self.todayCravingSurvivedCount = todayCravingSurvivedCount
    self.language = language
    self.subscriptionTier = subscriptionTier
    self.lastDayString = lastDayString
  }

  init(from decoder: Decoder) throws {
    let c = try decoder.container(keyedBy: CodingKeys.self)
    let fallback = WatchState.defaultState
    updatedAt = try c.decodeIfPresent(Double.self, forKey: .updatedAt) ?? fallback.updatedAt
    mode = try c.decodeIfPresent(String.self, forKey: .mode) ?? fallback.mode
    cutoffHour = try c.decodeIfPresent(Int.self, forKey: .cutoffHour) ?? fallback.cutoffHour
    fastStartEpochMs = try c.decodeIfPresent(Double.self, forKey: .fastStartEpochMs)
    fastEndEpochMs = try c.decodeIfPresent(Double.self, forKey: .fastEndEpochMs)
    targetDurationHours = try c.decodeIfPresent(Double.self, forKey: .targetDurationHours) ?? fallback.targetDurationHours
    stageTitleZh = try c.decodeIfPresent(String.self, forKey: .stageTitleZh) ?? fallback.stageTitleZh
    stageTitleEn = try c.decodeIfPresent(String.self, forKey: .stageTitleEn) ?? fallback.stageTitleEn
    shichenZh = try c.decodeIfPresent(String.self, forKey: .shichenZh) ?? fallback.shichenZh
    shichenEn = try c.decodeIfPresent(String.self, forKey: .shichenEn) ?? fallback.shichenEn
    currentStreak = try c.decodeIfPresent(Int.self, forKey: .currentStreak) ?? 0
    hasCheckedToday = try c.decodeIfPresent(Bool.self, forKey: .hasCheckedToday) ?? false
    todayWaterMl = try c.decodeIfPresent(Int.self, forKey: .todayWaterMl) ?? 0
    dailyWaterGoalMl = try c.decodeIfPresent(Int.self, forKey: .dailyWaterGoalMl) ?? 1800
    todayMeditationMinutes = try c.decodeIfPresent(Int.self, forKey: .todayMeditationMinutes) ?? 0
    todayCravingSurvivedCount = try c.decodeIfPresent(Int.self, forKey: .todayCravingSurvivedCount) ?? 0
    language = try c.decodeIfPresent(String.self, forKey: .language) ?? fallback.language
    subscriptionTier = try c.decodeIfPresent(String.self, forKey: .subscriptionTier) ?? "free"
    lastDayString = try c.decodeIfPresent(String.self, forKey: .lastDayString) ?? fallback.lastDayString
  }

  static let defaultState: WatchState = {
    let now = Date()
    let hour = Calendar.current.component(.hour, from: now)
    let preferred = (Locale.preferredLanguages.first ?? "en")
      .trimmingCharacters(in: .whitespacesAndNewlines)
      .lowercased()
      .replacingOccurrences(of: "_", with: "-")
    let localeZh = preferred == "zh" || preferred.hasPrefix("zh-")
    let parts = preferred.split(separator: "-")
    let localeHant = localeZh && !parts.contains("hans") && (
      parts.contains("hant") || parts.contains("tw") || parts.contains("hk") || parts.contains("mo")
    )
    return WatchState(
      updatedAt: now.timeIntervalSince1970 * 1000,
      mode: hour >= 13 || hour < 5 ? "fasting" : "eating",
      cutoffHour: 13,
      fastStartEpochMs: nil,
      fastEndEpochMs: nil,
      targetDurationHours: 16,
      stageTitleZh: localeHant ? "安穩護持" : "安稳护持",
      stageTitleEn: "Steady Rhythm",
      shichenZh: ChineseTimeHelper.shichenZh(forHour: hour, isHant: localeHant),
      shichenEn: ChineseTimeHelper.shichenEn(forHour: hour),
      currentStreak: 0,
      hasCheckedToday: false,
      todayWaterMl: 0,
      dailyWaterGoalMl: 1800,
      todayMeditationMinutes: 0,
      todayCravingSurvivedCount: 0,
      language: localeHant ? "zh-Hant" : (localeZh ? "zh" : "en"),
      subscriptionTier: "free",
      lastDayString: WatchState.todayString(from: now)
    )
  }()

  static func todayString(from date: Date = Date()) -> String {
    let comps = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", comps.year ?? 1970, comps.month ?? 1, comps.day ?? 1)
  }

  var isZh: Bool {
    let l = language.trimmingCharacters(in: .whitespacesAndNewlines).lowercased().replacingOccurrences(of: "_", with: "-")
    return l == "zh" || l.hasPrefix("zh-")
  }

  var isHant: Bool {
    let l = language.trimmingCharacters(in: .whitespacesAndNewlines).lowercased().replacingOccurrences(of: "_", with: "-")
    if l.hasPrefix("zh-hans") { return false }
    return l == "zh-hant"
      || l.hasPrefix("zh-hant-")
      || l == "zh-tw"
      || l.hasPrefix("zh-tw-")
      || l == "zh-hk"
      || l.hasPrefix("zh-hk-")
      || l == "zh-mo"
      || l.hasPrefix("zh-mo-")
  }

  var isLiteUnlocked: Bool {
    subscriptionTier == "lite" || subscriptionTier == "pro"
  }

  var isProUnlocked: Bool {
    subscriptionTier == "pro"
  }

  var isManualFastActive: Bool {
    fastStartEpochMs != nil && fastEndEpochMs != nil && mode == "fasting"
  }

  func currentPhaseProgressAndRemaining(now: Date = Date()) -> (isFasting: Bool, progress: Double, remainingSec: Int, elapsedSec: Int, stageZh: String, stageEn: String) {
    if let startMs = fastStartEpochMs, let endMs = fastEndEpochMs,
       startMs.isFinite, endMs.isFinite, startMs > 0, endMs > startMs, mode == "fasting" {
      let nowMs = now.timeIntervalSince1970 * 1000
      let totalSec = max(1, (endMs - startMs) / 1000)
      let elapsed = max(0, (nowMs - startMs) / 1000)
      let remaining = max(0, (endMs - nowMs) / 1000)
      let rawProgress = elapsed / totalSec
      let progress = rawProgress.isFinite ? min(1.0, max(0.0, rawProgress)) : 0.0
      let safeElapsed = elapsed.isFinite ? min(elapsed, 365 * 86400.0) : 0.0
      let safeRemaining = remaining.isFinite ? min(remaining, 365 * 86400.0) : 0.0
      let stage = physiologicalStage(fastingHours: safeElapsed / 3600.0)
      return (true, progress, Int(safeRemaining), Int(safeElapsed), stage.0, stage.1)
    }

    // Fallback to daily noon cutoff rhythm when no manual timer is running
    let cal = Calendar.current
    let hour = cal.component(.hour, from: now)
    let cutoff = min(max(cutoffHour, 11), 20)
    let fastHours = (targetDurationHours.isFinite && targetDurationHours > 0)
      ? min(23, max(10, Int(targetDurationHours.rounded())))
      : 16
    let eatStartHour = (cutoff + fastHours) % 24
    let eatHours = 24 - fastHours

    let isFasting = eatStartHour < cutoff
      ? (hour >= cutoff || hour < eatStartHour)
      : (hour >= cutoff && hour < eatStartHour)
    if isFasting {
      let startToday = cal.date(bySettingHour: cutoff, minute: 0, second: 0, of: now) ?? now
      let start = (eatStartHour < cutoff && hour < eatStartHour)
        ? (cal.date(byAdding: .day, value: -1, to: startToday) ?? now)
        : startToday
      let end = cal.date(byAdding: .hour, value: fastHours, to: start) ?? now
      let total = max(1.0, end.timeIntervalSince(start))
      let elapsed = max(0.0, now.timeIntervalSince(start))
      let remaining = max(0.0, end.timeIntervalSince(now))
      let rawProgress = elapsed / total
      let progress = rawProgress.isFinite ? min(1.0, max(0.0, rawProgress)) : 0.0
      let safeElapsed = elapsed.isFinite ? min(elapsed, 365 * 86400.0) : 0.0
      let safeRemaining = remaining.isFinite ? min(remaining, 365 * 86400.0) : 0.0
      let stage = physiologicalStage(fastingHours: safeElapsed / 3600.0)
      return (true, progress, Int(safeRemaining), Int(safeElapsed), stage.0, stage.1)
    } else {
      let startToday = cal.date(bySettingHour: eatStartHour, minute: 0, second: 0, of: now) ?? now
      let start = (eatStartHour > cutoff && hour < cutoff)
        ? (cal.date(byAdding: .day, value: -1, to: startToday) ?? now)
        : startToday
      let end = cal.date(byAdding: .hour, value: eatHours, to: start) ?? now
      let total = max(1.0, end.timeIntervalSince(start))
      let elapsed = max(0.0, now.timeIntervalSince(start))
      let remaining = max(0.0, end.timeIntervalSince(now))
      let rawProgress = elapsed / total
      let progress = rawProgress.isFinite ? min(1.0, max(0.0, rawProgress)) : 0.0
      let safeElapsed = elapsed.isFinite ? min(elapsed, 365 * 86400.0) : 0.0
      let safeRemaining = remaining.isFinite ? min(remaining, 365 * 86400.0) : 0.0
      return (false, progress, Int(safeRemaining), Int(safeElapsed), isHant ? "進食視窗" : "进食窗口", "Eating Window")
    }
  }

  private func physiologicalStage(fastingHours: Double) -> (String, String) {
    if fastingHours < 4 { return ("消化平息期", "Digestive Rest") }
    if fastingHours < 10 { return (isHant ? "糖原轉化期" : "糖原转化期", "Glycogen Shift") }
    if fastingHours < 14 { return (isHant ? "燃脂啟動期" : "燃脂启动期", "Fat Burn Active") }
    return ("深度自噬期", "Deep Renewal")
  }
}

enum WatchTimeFormatter {
  static func hms(_ totalSeconds: Int) -> String {
    let s = max(0, totalSeconds)
    let h = s / 3600
    let m = (s % 3600) / 60
    let sec = s % 60
    if h > 0 {
      return String(format: "%d:%02d:%02d", h, m, sec)
    }
    return String(format: "%02d:%02d", m, sec)
  }

  static func hmShort(_ totalSeconds: Int, zh: Bool, isHant: Bool = false) -> String {
    let safeSec = max(0, totalSeconds)
    let mTotal = max(1, (safeSec + 59) / 60)
    let h = mTotal / 60
    let m = mTotal % 60
    if h > 0 && m > 0 { return isHant ? "\(h)時\(m)分" : (zh ? "\(h)时\(m)分" : "\(h)h \(m)m") }
    if h > 0 { return isHant ? "\(h)小時" : (zh ? "\(h)小时" : "\(h)h") }
    return isHant ? "\(m)分鐘" : (zh ? "\(m)分钟" : "\(m)m")
  }

  static func durationChip(_ minutes: Int, zh: Bool, isHant: Bool = false) -> String {
    if minutes >= 60 {
      let h = minutes / 60
      let rem = minutes % 60
      if rem == 0 { return isHant ? "\(h) 小時" : (zh ? "\(h) 小时" : "\(h) hr") }
      return zh ? "\(h)h \(rem)m" : "\(h)h \(rem)m"
    }
    return isHant ? "\(minutes) 分鐘" : (zh ? "\(minutes) 分钟" : "\(minutes) min")
  }
}
