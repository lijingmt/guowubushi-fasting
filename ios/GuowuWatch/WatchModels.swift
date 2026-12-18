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

struct WatchPracticeLocalizedCopy {
  let startSit: String
  let decreaseDuration: String
  let increaseDuration: String
  let liteLockHint: String
  let crownHint: String
  let tapsEndOnly: String
  let tapEveryPrefix: String
  let tapEverySuffix: String
  let unlockViaPhone: String
  let beginSit: String
  let syncedWithPlan: String
  let syncing: String
  let syncPurchases: String
  let useFree: String

  let paused: String
  let endEarlyConfirm: String
  let endAndSave: String
  let keepSitting: String
  let sessionComplete: String
  let savedShort: String
  let minUnit: String
  let savedToAppleHealth: String
  let syncedToIphone: String
  let done: String
  let hideBackdrop: String
  let showBackdrop: String
  let unmuteSound: String
  let muteSound: String
  let resumeMeditation: String
  let pauseMeditation: String
  let endMeditation: String

  let prevHour: String
  let nextHour: String
  let currentHour: String
  let jumpToCurrentHour: String
  let sitNowPrefix: String
  let sitNowSuffix: String
  let posture: String
  let breath: String
  let mind: String
  let caution: String
  let fourStepOutline: String
  let freeWellnessFooter: String

  static func forLanguage(_ raw: String) -> WatchPracticeLocalizedCopy {
    let norm = raw.trimmingCharacters(in: .whitespacesAndNewlines).lowercased().replacingOccurrences(of: "_", with: "-")
    let base = norm.split(separator: "-").first.map(String.init) ?? norm
    switch base {
    case "ja":
      return WatchPracticeLocalizedCopy(
        startSit: "静坐開始",
        decreaseDuration: "時間を短くする",
        increaseDuration: "時間を長くする",
        liteLockHint: "Lite/Proで 45m–3h",
        crownHint: "クラウン: 5m–3h",
        tapsEndOnly: "合図: 終了時のみ",
        tapEveryPrefix: "合図: ",
        tapEverySuffix: "分ごと",
        unlockViaPhone: "iPhoneで解除",
        beginSit: "静坐を始める",
        syncedWithPlan: "iPhoneプランと同期",
        syncing: "同期中...",
        syncPurchases: "購入を同期",
        useFree: "無料版を使う (30分 · 雨音)",
        paused: "一時停止中",
        endEarlyConfirm: "早めに終了しますか？",
        endAndSave: "終了して保存",
        keepSitting: "続ける",
        sessionComplete: "静坐完了",
        savedShort: "保存済み",
        minUnit: "分",
        savedToAppleHealth: "Apple ヘルスケアに保存",
        syncedToIphone: "iPhoneへ同期済み",
        done: "完了",
        hideBackdrop: "経文背景を隠す",
        showBackdrop: "経文背景を表示",
        unmuteSound: "音声のミュート解除",
        muteSound: "背景音をミュート",
        resumeMeditation: "静坐を再開",
        pauseMeditation: "静坐を一時停止",
        endMeditation: "静坐を終了",
        prevHour: "前の時刻",
        nextHour: "次の時刻",
        currentHour: "現在時刻",
        jumpToCurrentHour: "現在時刻へ戻る",
        sitNowPrefix: "今すぐ静坐 (",
        sitNowSuffix: "分)",
        posture: "姿勢",
        breath: "呼吸",
        mind: "心法",
        caution: "注意",
        fourStepOutline: "4段階ガイド",
        freeWellnessFooter: "100%無料の健康参考情報・睡眠不足厳禁"
      )
    case "ko":
      return WatchPracticeLocalizedCopy(
        startSit: "명상 시작",
        decreaseDuration: "시간 줄이기",
        increaseDuration: "시간 늘리기",
        liteLockHint: "Lite/Pro로 45m–3h",
        crownHint: "용두: 5m–3h",
        tapsEndOnly: "알림: 종료 시만",
        tapEveryPrefix: "알림: ",
        tapEverySuffix: "분마다",
        unlockViaPhone: "iPhone에서 잠금 해제",
        beginSit: "명상 시작하기",
        syncedWithPlan: "iPhone 플랜과 동기화",
        syncing: "동기화 중...",
        syncPurchases: "구매 내역 동기화",
        useFree: "무료 버전 (30분 · 빗소리)",
        paused: "일시 정지",
        endEarlyConfirm: "세션을 일찍 마칠까요?",
        endAndSave: "마치고 저장",
        keepSitting: "계속 명상",
        sessionComplete: "명상 완료",
        savedShort: "저장됨",
        minUnit: "분",
        savedToAppleHealth: "Apple 건강에 저장됨",
        syncedToIphone: "iPhone에 동기화됨",
        done: "완료",
        hideBackdrop: "경전 배경 숨기기",
        showBackdrop: "경전 배경 보기",
        unmuteSound: "음소거 해제",
        muteSound: "배경음 음소거",
        resumeMeditation: "명상 재개",
        pauseMeditation: "명상 일시 정지",
        endMeditation: "명상 종료",
        prevHour: "이전 시간",
        nextHour: "다음 시간",
        currentHour: "현재 시간",
        jumpToCurrentHour: "현재 시간으로 이동",
        sitNowPrefix: "지금 명상 (",
        sitNowSuffix: "분)",
        posture: "자세",
        breath: "호흡",
        mind: "마음법",
        caution: "주의",
        fourStepOutline: "4단계 요약",
        freeWellnessFooter: "100% 무료 웰니스 참고 · 수면 부족 금지"
      )
    case "es":
      return WatchPracticeLocalizedCopy(
        startSit: "Iniciar",
        decreaseDuration: "Reducir duración",
        increaseDuration: "Aumentar duración",
        liteLockHint: "Lite/Pro para 45m–3h",
        crownHint: "Corona: 5m–3h",
        tapsEndOnly: "Avisos: Solo al final",
        tapEveryPrefix: "Aviso: Cada ",
        tapEverySuffix: "m",
        unlockViaPhone: "Desbloquear en iPhone",
        beginSit: "Comenzar",
        syncedWithPlan: "Sincronizado con iPhone",
        syncing: "Sincronizando...",
        syncPurchases: "Sincronizar Compras",
        useFree: "Usar Gratis (30m · Lluvia)",
        paused: "En pausa",
        endEarlyConfirm: "¿Terminar antes?",
        endAndSave: "Terminar y Guardar",
        keepSitting: "Seguir",
        sessionComplete: "Sesión Completa",
        savedShort: "Guardado",
        minUnit: "min",
        savedToAppleHealth: "Guardado en Salud",
        syncedToIphone: "Sincronizado con iPhone",
        done: "Listo",
        hideBackdrop: "Ocultar fondo de texto",
        showBackdrop: "Mostrar fondo de texto",
        unmuteSound: "Activar sonido",
        muteSound: "Silenciar fondo",
        resumeMeditation: "Reanudar meditación",
        pauseMeditation: "Pausar meditación",
        endMeditation: "Finalizar meditación",
        prevHour: "Hora anterior",
        nextHour: "Hora siguiente",
        currentHour: "Hora Actual",
        jumpToCurrentHour: "Ir a la hora actual",
        sitNowPrefix: "Meditar (",
        sitNowSuffix: "m)",
        posture: "Postura",
        breath: "Respiración",
        mind: "Mente",
        caution: "Precaución",
        fourStepOutline: "Guía en 4 pasos",
        freeWellnessFooter: "Referencia 100% gratis · Cuida tu sueño"
      )
    case "fr":
      return WatchPracticeLocalizedCopy(
        startSit: "Démarrer",
        decreaseDuration: "Réduire la durée",
        increaseDuration: "Augmenter la durée",
        liteLockHint: "Lite/Pro pour 45m–3h",
        crownHint: "Couronne : 5m–3h",
        tapsEndOnly: "Signal : Fin seule",
        tapEveryPrefix: "Signal : ",
        tapEverySuffix: "m",
        unlockViaPhone: "Débloquer sur iPhone",
        beginSit: "Commencer",
        syncedWithPlan: "Synchronisé iPhone",
        syncing: "Synchronisation...",
        syncPurchases: "Restaurer achats",
        useFree: "Gratuit (30m · Pluie)",
        paused: "En pause",
        endEarlyConfirm: "Terminer maintenant ?",
        endAndSave: "Terminer & Sauver",
        keepSitting: "Continuer",
        sessionComplete: "Séance Terminée",
        savedShort: "Enregistré",
        minUnit: "min",
        savedToAppleHealth: "Enregistré dans Santé",
        syncedToIphone: "Synchronisé sur iPhone",
        done: "Terminé",
        hideBackdrop: "Masquer les versets",
        showBackdrop: "Afficher les versets",
        unmuteSound: "Rétablir le son",
        muteSound: "Couper le son",
        resumeMeditation: "Reprendre la séance",
        pauseMeditation: "Mettre en pause",
        endMeditation: "Terminer la séance",
        prevHour: "Heure précédente",
        nextHour: "Heure suivante",
        currentHour: "Heure Actuelle",
        jumpToCurrentHour: "Revenir à l’heure actuelle",
        sitNowPrefix: "Méditer (",
        sitNowSuffix: "m)",
        posture: "Posture",
        breath: "Souffle",
        mind: "Esprit",
        caution: "Prudence",
        fourStepOutline: "Guide en 4 étapes",
        freeWellnessFooter: "Référence 100% gratuite · Préservez le sommeil"
      )
    case "de":
      return WatchPracticeLocalizedCopy(
        startSit: "Starten",
        decreaseDuration: "Dauer verkürzen",
        increaseDuration: "Dauer verlängern",
        liteLockHint: "Lite/Pro für 45m–3h",
        crownHint: "Krone: 5m–3h",
        tapsEndOnly: "Signal: Nur am Ende",
        tapEveryPrefix: "Signal: Alle ",
        tapEverySuffix: "m",
        unlockViaPhone: "Per iPhone freischalten",
        beginSit: "Beginnen",
        syncedWithPlan: "Mit iPhone-Abo synchron",
        syncing: "Synchronisiere...",
        syncPurchases: "Käufe abgleichen",
        useFree: "Gratis (30m · Regen)",
        paused: "Pausiert",
        endEarlyConfirm: "Vorzeitig beenden?",
        endAndSave: "Beenden & Sichern",
        keepSitting: "Weitersitzen",
        sessionComplete: "Sitzung beendet",
        savedShort: "Gesichert",
        minUnit: "Min",
        savedToAppleHealth: "In Apple Health gesichert",
        syncedToIphone: "Ans iPhone gesendet",
        done: "Fertig",
        hideBackdrop: "Text-Hintergrund ausblenden",
        showBackdrop: "Text-Hintergrund zeigen",
        unmuteSound: "Ton einschalten",
        muteSound: "Ton stumm",
        resumeMeditation: "Sitzung fortsetzen",
        pauseMeditation: "Sitzung pausieren",
        endMeditation: "Sitzung beenden",
        prevHour: "Vorherige Stunde",
        nextHour: "Nächste Stunde",
        currentHour: "Aktuelle Stunde",
        jumpToCurrentHour: "Zur aktuellen Stunde",
        sitNowPrefix: "Jetzt sitzen (",
        sitNowSuffix: "m)",
        posture: "Haltung",
        breath: "Atem",
        mind: "Geist",
        caution: "Hinweis",
        fourStepOutline: "4-Schritte-Leitfaden",
        freeWellnessFooter: "100% kostenlos · Schlaf nicht opfern"
      )
    case "pt":
      return WatchPracticeLocalizedCopy(
        startSit: "Iniciar",
        decreaseDuration: "Reduzir duração",
        increaseDuration: "Aumentar duração",
        liteLockHint: "Lite/Pro para 45m–3h",
        crownHint: "Coroa: 5m–3h",
        tapsEndOnly: "Toque: Só no Fim",
        tapEveryPrefix: "Toque: A cada ",
        tapEverySuffix: "m",
        unlockViaPhone: "Desbloquear no iPhone",
        beginSit: "Começar",
        syncedWithPlan: "Sincronizado c/ iPhone",
        syncing: "Sincronizando...",
        syncPurchases: "Sincronizar Compras",
        useFree: "Usar Grátis (30m · Chuva)",
        paused: "Pausado",
        endEarlyConfirm: "Encerrar mais cedo?",
        endAndSave: "Encerrar & Salvar",
        keepSitting: "Continuar",
        sessionComplete: "Sessão Concluída",
        savedShort: "Salvo",
        minUnit: "min",
        savedToAppleHealth: "Salvo no Saúde Apple",
        syncedToIphone: "Sincronizado ao iPhone",
        done: "Concluir",
        hideBackdrop: "Ocultar texto de fundo",
        showBackdrop: "Mostrar texto de fundo",
        unmuteSound: "Ativar som",
        muteSound: "Silenciar som",
        resumeMeditation: "Retomar meditação",
        pauseMeditation: "Pausar meditação",
        endMeditation: "Encerrar meditação",
        prevHour: "Hora anterior",
        nextHour: "Próxima hora",
        currentHour: "Hora Atual",
        jumpToCurrentHour: "Ir para hora atual",
        sitNowPrefix: "Sentar (",
        sitNowSuffix: "m)",
        posture: "Postura",
        breath: "Respiração",
        mind: "Mente",
        caution: "Cuidado",
        fourStepOutline: "Roteiro em 4 passos",
        freeWellnessFooter: "100% gratuito · Nunca sacrifique o sono"
      )
    case "it":
      return WatchPracticeLocalizedCopy(
        startSit: "Avvia",
        decreaseDuration: "Riduci durata",
        increaseDuration: "Aumenta durata",
        liteLockHint: "Lite/Pro per 45m–3h",
        crownHint: "Corona: 5m–3h",
        tapsEndOnly: "Avvisi: Solo a fine",
        tapEveryPrefix: "Avviso: Ogni ",
        tapEverySuffix: "m",
        unlockViaPhone: "Sblocca su iPhone",
        beginSit: "Inizia",
        syncedWithPlan: "Sincronizzato con iPhone",
        syncing: "Sincronizzo...",
        syncPurchases: "Sincronizza Acquisti",
        useFree: "Gratis (30m · Pioggia)",
        paused: "In pausa",
        endEarlyConfirm: "Terminare prima?",
        endAndSave: "Termina e Salva",
        keepSitting: "Continua",
        sessionComplete: "Sessione Completa",
        savedShort: "Salvato",
        minUnit: "min",
        savedToAppleHealth: "Salvato su Salute",
        syncedToIphone: "Inviato ad iPhone",
        done: "Fine",
        hideBackdrop: "Nascondi sfondo testo",
        showBackdrop: "Mostra sfondo testo",
        unmuteSound: "Riattiva audio",
        muteSound: "Disattiva audio",
        resumeMeditation: "Riprendi seduta",
        pauseMeditation: "Metti in pausa",
        endMeditation: "Termina seduta",
        prevHour: "Ora precedente",
        nextHour: "Ora successiva",
        currentHour: "Ora Attuale",
        jumpToCurrentHour: "Vai all’ora attuale",
        sitNowPrefix: "Siediti (",
        sitNowSuffix: "m)",
        posture: "Postura",
        breath: "Respiro",
        mind: "Mente",
        caution: "Cautela",
        fourStepOutline: "Guida in 4 fasi",
        freeWellnessFooter: "100% gratuito · Non saltare il sonno"
      )
    case "ru":
      return WatchPracticeLocalizedCopy(
        startSit: "Старт",
        decreaseDuration: "Меньше времени",
        increaseDuration: "Больше времени",
        liteLockHint: "Lite/Pro: 45м–3ч",
        crownHint: "Колёсико: 5м–3ч",
        tapsEndOnly: "Сигнал: В конце",
        tapEveryPrefix: "Сигнал: ",
        tapEverySuffix: "м",
        unlockViaPhone: "Открыть в iPhone",
        beginSit: "Начать",
        syncedWithPlan: "Синхр. с iPhone",
        syncing: "Синхронизация...",
        syncPurchases: "Обновить покупки",
        useFree: "Бесплатно (30м · Дождь)",
        paused: "Пауза",
        endEarlyConfirm: "Завершить раньше?",
        endAndSave: "Завершить",
        keepSitting: "Продолжить",
        sessionComplete: "Готово",
        savedShort: "Сохранено",
        minUnit: "мин",
        savedToAppleHealth: "Сохранено в Здоровье",
        syncedToIphone: "Синхр. с iPhone",
        done: "Готово",
        hideBackdrop: "Скрыть текст на фоне",
        showBackdrop: "Показать текст на фоне",
        unmuteSound: "Включить звук",
        muteSound: "Выключить звук",
        resumeMeditation: "Продолжить практику",
        pauseMeditation: "Пауза практики",
        endMeditation: "Завершить практику",
        prevHour: "Предыдущий час",
        nextHour: "Следующий час",
        currentHour: "Текущий час",
        jumpToCurrentHour: "К текущему часу",
        sitNowPrefix: "Сесть (",
        sitNowSuffix: "м)",
        posture: "Поза",
        breath: "Дыхание",
        mind: "Ум",
        caution: "Важно",
        fourStepOutline: "4 шага",
        freeWellnessFooter: "100% бесплатно · Берегите сон"
      )
    case "ar":
      return WatchPracticeLocalizedCopy(
        startSit: "بدء الجلسة",
        decreaseDuration: "تقليل المدة",
        increaseDuration: "زيادة المدة",
        liteLockHint: "Lite/Pro لـ 45د–3س",
        crownHint: "التاج: 5د–3س",
        tapsEndOnly: "التنبيه: عند النهاية",
        tapEveryPrefix: "تنبيه: كل ",
        tapEverySuffix: "د",
        unlockViaPhone: "افتح عبر iPhone",
        beginSit: "ابدأ",
        syncedWithPlan: "متزامن مع iPhone",
        syncing: "جاري المزامنة...",
        syncPurchases: "مزامنة المشتريات",
        useFree: "المجاني (30د · مطر)",
        paused: "متوقف مؤقتاً",
        endEarlyConfirm: "إنهاء الجلسة مبكراً؟",
        endAndSave: "إنهاء وحفظ",
        keepSitting: "استمرار",
        sessionComplete: "اكتملت الجلسة",
        savedShort: "تم الحفظ",
        minUnit: "د",
        savedToAppleHealth: "حُفظ في صحة Apple",
        syncedToIphone: "تزامن مع iPhone",
        done: "تم",
        hideBackdrop: "إخفاء خلفية النص",
        showBackdrop: "إظهار خلفية النص",
        unmuteSound: "إلغاء كتم الصوت",
        muteSound: "كتم الصوت",
        resumeMeditation: "استئناف التأمل",
        pauseMeditation: "إيقاف التأمل مؤقتاً",
        endMeditation: "إنهاء التأمل",
        prevHour: "الساعة السابقة",
        nextHour: "الساعة التالية",
        currentHour: "الساعة الحالية",
        jumpToCurrentHour: "الانتقال للساعة الحالية",
        sitNowPrefix: "تأمل (",
        sitNowSuffix: "د)",
        posture: "الوضعية",
        breath: "التنفس",
        mind: "الذهن",
        caution: "تنبيه",
        fourStepOutline: "خطوات الممارسة",
        freeWellnessFooter: "مرجع مجاني 100٪ · لا تهمل النوم"
      )
    case "hi":
      return WatchPracticeLocalizedCopy(
        startSit: "ध्यान शुरू",
        decreaseDuration: "समय घटाएँ",
        increaseDuration: "समय बढ़ाएँ",
        liteLockHint: "45मि–3घं हेतु Lite/Pro",
        crownHint: "क्राउन: 5मि–3घं",
        tapsEndOnly: "संकेत: केवल अंत",
        tapEveryPrefix: "संकेत: हर ",
        tapEverySuffix: "मि",
        unlockViaPhone: "iPhone से अनलॉक करें",
        beginSit: "प्रारंभ करें",
        syncedWithPlan: "iPhone योजना से समकालिक",
        syncing: "सिंक हो रहा...",
        syncPurchases: "खरीद सिंक करें",
        useFree: "निःशुल्क (30मि · वर्षा)",
        paused: "विराम",
        endEarlyConfirm: "सत्र जल्दी समाप्त करें?",
        endAndSave: "रोकें व सहेजें",
        keepSitting: "जारी रखें",
        sessionComplete: "सत्र पूर्ण",
        savedShort: "सहेजा गया",
        minUnit: "मि",
        savedToAppleHealth: "Apple Health में सहेजा",
        syncedToIphone: "iPhone पर सिंक हुआ",
        done: "पूर्ण",
        hideBackdrop: "पृष्ठभूमि पाठ छिपाएँ",
        showBackdrop: "पृष्ठभूमि पाठ दिखाएँ",
        unmuteSound: "ध्वनि चालू करें",
        muteSound: "ध्वनि बंद करें",
        resumeMeditation: "ध्यान फिर शुरू करें",
        pauseMeditation: "ध्यान रोकें",
        endMeditation: "ध्यान समाप्त करें",
        prevHour: "पिछला घंटा",
        nextHour: "अगला घंटा",
        currentHour: "वर्तमान समय",
        jumpToCurrentHour: "वर्तमान समय पर जाएँ",
        sitNowPrefix: "ध्यान (",
        sitNowSuffix: "मि)",
        posture: "मुद्रा",
        breath: "श्वास",
        mind: "मन",
        caution: "सावधानी",
        fourStepOutline: "4-चरण रूपरेखा",
        freeWellnessFooter: "100% निःशुल्क संदर्भ · नींद न छोड़ें"
      )
    case "th":
      return WatchPracticeLocalizedCopy(
        startSit: "เริ่มสมาธิ",
        decreaseDuration: "ลดเวลา",
        increaseDuration: "เพิ่มเวลา",
        liteLockHint: "Lite/Pro เพื่อ 45น–3ชม",
        crownHint: "เม็ดมะยม: 5น–3ชม",
        tapsEndOnly: "เตือน: เฉพาะจบ",
        tapEveryPrefix: "เตือน: ทุก ",
        tapEverySuffix: "น.",
        unlockViaPhone: "ปลดล็อกผ่าน iPhone",
        beginSit: "เริ่มนั่ง",
        syncedWithPlan: "ซิงก์กับแผน iPhone",
        syncing: "กำลังซิงก์...",
        syncPurchases: "ซิงก์การซื้อ",
        useFree: "ใช้ฟรี (30น. · ฝน)",
        paused: "หยุดชั่วคราว",
        endEarlyConfirm: "จบรอบก่อนกำหนดหรือไม่?",
        endAndSave: "จบและบันทึก",
        keepSitting: "นั่งต่อ",
        sessionComplete: "ครบกำหนด",
        savedShort: "บันทึกแล้ว",
        minUnit: "น.",
        savedToAppleHealth: "บันทึกลง Apple Health",
        syncedToIphone: "ส่งไปยัง iPhone แล้ว",
        done: "เสร็จสิ้น",
        hideBackdrop: "ซ่อนพื้นหลังพระสูตร",
        showBackdrop: "แสดงพื้นหลังพระสูตร",
        unmuteSound: "เปิดเสียงพื้นหลัง",
        muteSound: "ปิดเสียงพื้นหลัง",
        resumeMeditation: "นั่งสมาธิต่อ",
        pauseMeditation: "พักสมาธิชั่วคราว",
        endMeditation: "สิ้นสุดสมาธิ",
        prevHour: "ชั่วโมงก่อนหน้า",
        nextHour: "ชั่วโมงถัดไป",
        currentHour: "ชั่วโมงปัจจุบัน",
        jumpToCurrentHour: "กลับไปยังเวลาปัจจุบัน",
        sitNowPrefix: "นั่งสมาธิ (",
        sitNowSuffix: "น.)",
        posture: "ท่านั่ง",
        breath: "ลมหายใจ",
        mind: "จิต",
        caution: "ข้อควรระวัง",
        fourStepOutline: "แนวทาง 4 ขั้น",
        freeWellnessFooter: "อ้างอิงเพื่อสุขภาพฟรี 100% · ห้ามอดนอน"
      )
    case "vi":
      return WatchPracticeLocalizedCopy(
        startSit: "Tĩnh Tọa",
        decreaseDuration: "Giảm thời lượng",
        increaseDuration: "Tăng thời lượng",
        liteLockHint: "Lite/Pro để 45p–3g",
        crownHint: "Núm xoay: 5p–3g",
        tapsEndOnly: "Báo: Khi kết thúc",
        tapEveryPrefix: "Báo: Mỗi ",
        tapEverySuffix: "p",
        unlockViaPhone: "Mở qua iPhone",
        beginSit: "Bắt đầu",
        syncedWithPlan: "Đồng bộ gói iPhone",
        syncing: "Đang đồng bộ...",
        syncPurchases: "Đồng bộ mua hàng",
        useFree: "Miễn phí (30p · Mưa)",
        paused: "Tạm dừng",
        endEarlyConfirm: "Kết thúc sớm?",
        endAndSave: "Dừng & Lưu",
        keepSitting: "Ngồi tiếp",
        sessionComplete: "Hoàn thành",
        savedShort: "Đã lưu",
        minUnit: "phút",
        savedToAppleHealth: "Đã lưu Apple Health",
        syncedToIphone: "Đã đồng bộ iPhone",
        done: "Xong",
        hideBackdrop: "Ẩn chữ nền",
        showBackdrop: "Hiện chữ nền",
        unmuteSound: "Bật âm nền",
        muteSound: "Tắt âm nền",
        resumeMeditation: "Tiếp tục thiền",
        pauseMeditation: "Tạm dừng thiền",
        endMeditation: "Kết thúc thiền",
        prevHour: "Giờ trước",
        nextHour: "Giờ sau",
        currentHour: "Giờ Hiện Tại",
        jumpToCurrentHour: "Về giờ hiện tại",
        sitNowPrefix: "Ngồi ngay (",
        sitNowSuffix: "p)",
        posture: "Tư thế",
        breath: "Hơi thở",
        mind: "Tâm pháp",
        caution: "Lưu ý",
        fourStepOutline: "Hướng dẫn 4 bước",
        freeWellnessFooter: "Miễn phí 100% · Không thức khuya"
      )
    case "id", "in":
      return WatchPracticeLocalizedCopy(
        startSit: "Mulai Duduk",
        decreaseDuration: "Kurangi durasi",
        increaseDuration: "Tambah durasi",
        liteLockHint: "Lite/Pro utk 45m–3j",
        crownHint: "Crown: 5m–3j",
        tapsEndOnly: "Ketuk: Akhir Saja",
        tapEveryPrefix: "Ketuk: Tiap ",
        tapEverySuffix: "m",
        unlockViaPhone: "Buka di iPhone",
        beginSit: "Mulai",
        syncedWithPlan: "Sinkron Paket iPhone",
        syncing: "Menyinkronkan...",
        syncPurchases: "Sinkron Pembelian",
        useFree: "Gratis (30m · Hujan)",
        paused: "Dijeda",
        endEarlyConfirm: "Akhiri lebih awal?",
        endAndSave: "Akhiri & Simpan",
        keepSitting: "Lanjut Duduk",
        sessionComplete: "Sesi Selesai",
        savedShort: "Tersimpan",
        minUnit: "mnt",
        savedToAppleHealth: "Tersimpan di Kesehatan",
        syncedToIphone: "Tersinkron ke iPhone",
        done: "Selesai",
        hideBackdrop: "Sembunyikan latar teks",
        showBackdrop: "Tampilkan latar teks",
        unmuteSound: "Aktifkan suara",
        muteSound: "Bisukan suara",
        resumeMeditation: "Lanjutkan meditasi",
        pauseMeditation: "Jeda meditasi",
        endMeditation: "Akhiri meditasi",
        prevHour: "Jam sebelumnya",
        nextHour: "Jam berikutnya",
        currentHour: "Jam Sekarang",
        jumpToCurrentHour: "Ke jam sekarang",
        sitNowPrefix: "Duduk (",
        sitNowSuffix: "m)",
        posture: "Postur",
        breath: "Napas",
        mind: "Batin",
        caution: "Perhatian",
        fourStepOutline: "Panduan 4 Langkah",
        freeWellnessFooter: "100% gratis · Jangan kurangi tidur"
      )
    default:
      return WatchPracticeLocalizedCopy(
        startSit: "Start Sit",
        decreaseDuration: "Decrease duration",
        increaseDuration: "Increase duration",
        liteLockHint: "Lite/Pro for 45m–3h",
        crownHint: "Crown: 5m–3h",
        tapsEndOnly: "Taps: End Only",
        tapEveryPrefix: "Tap: Every ",
        tapEverySuffix: "m",
        unlockViaPhone: "Unlock via iPhone",
        beginSit: "Begin Sit",
        syncedWithPlan: "Synced with iPhone Plan",
        syncing: "Syncing...",
        syncPurchases: "Sync Purchases",
        useFree: "Use Free (30m · Rain)",
        paused: "Paused",
        endEarlyConfirm: "End session early?",
        endAndSave: "End & Save",
        keepSitting: "Keep Sitting",
        sessionComplete: "Session Complete",
        savedShort: "Saved",
        minUnit: "min",
        savedToAppleHealth: "Saved to Apple Health",
        syncedToIphone: "Synced to iPhone",
        done: "Done",
        hideBackdrop: "Hide scripture backdrop",
        showBackdrop: "Show scripture backdrop",
        unmuteSound: "Unmute sound",
        muteSound: "Mute sound",
        resumeMeditation: "Resume meditation",
        pauseMeditation: "Pause meditation",
        endMeditation: "End meditation",
        prevHour: "Previous hour",
        nextHour: "Next hour",
        currentHour: "Current Hour",
        jumpToCurrentHour: "Jump to current hour",
        sitNowPrefix: "Sit Now (",
        sitNowSuffix: "m)",
        posture: "Posture",
        breath: "Breath",
        mind: "Mind",
        caution: "Caution",
        fourStepOutline: "4-Step Outline",
        freeWellnessFooter: "100% free wellness reference · Never skip sleep"
      )
    }
  }
}
