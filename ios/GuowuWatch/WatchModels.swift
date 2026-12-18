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

  func scrollingLines(_ zh: Bool, isHant: Bool = false, language: String) -> [(tag: String, body: String)] {
    if zh { return scrollingLines(true, isHant: isHant) }
    let l10n = WatchStageAndBackdropLocalizedCopy.forLanguage(language)
    var lines: [(String, String)] = []
    lines.append((
      "\(shichenName(false)) · \(keText(false))",
      "\(hexagramSymbol) \(hexagramName(false))"
    ))
    let quote = classicQuoteText(false)
    if !quote.isEmpty {
      lines.append((l10n.tagVerse, quote))
    }
    let hf = heartFireText(false)
    if !hf.isEmpty {
      lines.append((l10n.tagHeart, hf))
    }
    let kw = kidneyWaterText(false)
    if !kw.isEmpty {
      lines.append((l10n.tagVital, kw))
    }
    let act = hourlyActionText(false)
    if !act.isEmpty {
      lines.append((l10n.tagHourly, act))
    }
    lines.append((l10n.tagPosture, postureText(false)))
    lines.append((l10n.tagBreath, breathText(false)))
    lines.append((l10n.tagMind, mindText(false)))
    let summary = practiceSummaryText(false)
    if !summary.isEmpty {
      lines.append((l10n.tagFire, summary))
    }
    let bridge = modernBridgeText(false)
    if !bridge.isEmpty {
      lines.append((l10n.tagModern, bridge))
    }
    for (i, st) in steps(false).enumerated() {
      lines.append(("\(l10n.tagStepPrefix) \(i + 1)", st))
    }
    lines.append((l10n.tagCaution, tabooText(false)))
    return lines
  }

  func suitabilityLabel(_ zh: Bool, isHant: Bool = false, language: String? = nil) -> String {
    if zh {
      switch suitability {
      case "recommended":
        return isHant ? "黃金佳時" : "黄金佳时"
      case "sleep_priority":
        return isHant ? "安眠養元" : "安眠养元"
      default:
        return isHant ? "順勢輕調" : "顺势轻调"
      }
    }
    if let lang = language {
      let l10n = WatchCatalogLocalizedCopy.forLanguage(lang)
      switch suitability {
      case "recommended": return l10n.optimalSit
      case "sleep_priority": return l10n.sleepFirst
      default: return l10n.lightSit
      }
    }
    switch suitability {
    case "recommended":
      return "Optimal Sit"
    case "sleep_priority":
      return "Sleep First"
    default:
      return "Light Sit"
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

  func title(_ zh: Bool, isHant: Bool = false, language: String? = nil) -> String {
    if zh {
      switch self {
      case .cantongqi: return isHant ? "參同契·按時" : "参同契·按时"
      case .vitality: return isHant ? "煉精化氣" : "炼精化气"
      case .earOrgan: return isHant ? "耳根圓通" : "耳根圆通"
      case .stillness: return isHant ? "靜坐調息" : "静坐调息"
      }
    }
    if let lang = language {
      let l10n = WatchCatalogLocalizedCopy.forLanguage(lang)
      switch self {
      case .cantongqi: return l10n.modeCantongqiTitle
      case .vitality: return l10n.modeVitalityTitle
      case .earOrgan: return l10n.modeEarOrganTitle
      case .stillness: return l10n.modeStillnessTitle
      }
    }
    switch self {
    case .cantongqi: return "Cantongqi"
    case .vitality: return "Vitality Sit"
    case .earOrgan: return "Ear-Organ"
    case .stillness: return "Stillness"
    }
  }

  func subtitle(_ zh: Bool, isHant: Bool = false, language: String? = nil) -> String {
    if zh {
      switch self {
      case .cantongqi: return isHant ? "心火腎水 · 24h綱要" : "心火肾水 · 24h纲要"
      case .vitality: return isHant ? "收攝培元 · 最長3h" : "收摄培元 · 最长3h"
      case .earOrgan: return isHant ? "返聞自性 · 最長3h" : "返闻自性 · 最长3h"
      case .stillness: return isHant ? "止觀安神 · 輕盈" : "止观安神 · 轻盈"
      }
    }
    if let lang = language {
      let l10n = WatchCatalogLocalizedCopy.forLanguage(lang)
      switch self {
      case .cantongqi: return l10n.modeCantongqiSubtitle
      case .vitality: return l10n.modeVitalitySubtitle
      case .earOrgan: return l10n.modeEarOrganSubtitle
      case .stillness: return l10n.modeStillnessSubtitle
      }
    }
    switch self {
    case .cantongqi: return "24h Fire Clock Outline"
    case .vitality: return "Nourish · Up to 3h"
    case .earOrgan: return "Listen · Up to 3h"
    case .stillness: return "Calm Breath Focus"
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
    let rawBase = parts.first.map(String.init) ?? "en"
    let resolvedLang: String
    if localeHant {
      resolvedLang = "zh-Hant"
    } else if localeZh {
      resolvedLang = "zh"
    } else if rawBase == "in" {
      resolvedLang = "id"
    } else if ["ja", "ko", "es", "fr", "de", "pt", "it", "ru", "ar", "hi", "th", "vi", "id"].contains(rawBase) {
      resolvedLang = rawBase
    } else {
      resolvedLang = "en"
    }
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
      language: resolvedLang,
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
      return (false, progress, Int(safeRemaining), Int(safeElapsed), isHant ? "進食視窗" : "进食窗口", WatchStageAndBackdropLocalizedCopy.forLanguage(self.language).eatingWindow)
    }
  }

  private func physiologicalStage(fastingHours: Double) -> (String, String) {
    let l10n = WatchStageAndBackdropLocalizedCopy.forLanguage(self.language)
    if fastingHours < 4 { return ("消化平息期", l10n.digestiveRest) }
    if fastingHours < 10 { return (isHant ? "糖原轉化期" : "糖原转化期", l10n.glycogenShift) }
    if fastingHours < 14 { return (isHant ? "燃脂啟動期" : "燃脂启动期", l10n.fatBurnActive) }
    return ("深度自噬期", l10n.deepRenewal)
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

  static func hmShort(_ totalSeconds: Int, zh: Bool, isHant: Bool = false, language: String) -> String {
    if zh { return hmShort(totalSeconds, zh: true, isHant: isHant) }
    let l10n = WatchStageAndBackdropLocalizedCopy.forLanguage(language)
    let safeSec = max(0, totalSeconds)
    let mTotal = max(1, (safeSec + 59) / 60)
    let h = mTotal / 60
    let m = mTotal % 60
    if h > 0 && m > 0 { return "\(h)\(l10n.hShort) \(m)\(l10n.mShort)" }
    if h > 0 { return "\(h)\(l10n.hShort)" }
    return "\(m)\(l10n.mShort)"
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

  static func durationChip(_ minutes: Int, zh: Bool, isHant: Bool = false, language: String) -> String {
    if zh { return durationChip(minutes, zh: true, isHant: isHant) }
    let l10n = WatchStageAndBackdropLocalizedCopy.forLanguage(language)
    if minutes >= 60 {
      let h = minutes / 60
      let rem = minutes % 60
      if rem == 0 { return "\(h) \(l10n.hrWord)" }
      return "\(h)\(l10n.hShort) \(rem)\(l10n.mShort)"
    }
    return "\(minutes) \(l10n.minWord)"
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
  let hrShort: String
  let heartRateWord: String
  let syncedWithPlanBody: String
  let notifCompleteTitle: String
  let notifCompleteBody: String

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
        freeWellnessFooter: "100%無料の健康参考情報・睡眠不足厳禁",
        hrShort: "心拍",
        heartRateWord: "心拍数",
        syncedWithPlanBody: "45分〜3時間の静坐、途中合図、追加の自然音はiPhoneでLite/Proに登録すると自動で同期解除されます。",
        notifCompleteTitle: "静坐完了",
        notifCompleteBody: "静かな意識のまま休止し、ゆっくりと目を開けましょう。"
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
        freeWellnessFooter: "100% 무료 웰니스 참고 · 수면 부족 금지",
        hrShort: "심박",
        heartRateWord: "심박수",
        syncedWithPlanBody: "iPhone에서 Lite/Pro를 구독하면 45분–3시간 명상, 구간 알림 및 추가 자연음이 자동 동기화됩니다.",
        notifCompleteTitle: "명상 완료",
        notifCompleteBody: "고요한 알아차림 속에 머물다 천천히 눈을 뜨세요."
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
        freeWellnessFooter: "Referencia 100% gratis · Cuida tu sueño",
        hrShort: "FC",
        heartRateWord: "Frecuencia cardíaca",
        syncedWithPlanBody: "Las sesiones de 45m–3h, avisos y sonidos extra se desbloquean al suscribirte a Lite/Pro en tu iPhone.",
        notifCompleteTitle: "Meditación Completa",
        notifCompleteBody: "Reposa en calma consciente y abre los ojos suavemente."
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
        freeWellnessFooter: "Référence 100% gratuite · Préservez le sommeil",
        hrShort: "FC",
        heartRateWord: "Fréquence cardiaque",
        syncedWithPlanBody: "Séances 45m–3h, signaux et sons additionnels sont synchronisés automatiquement avec votre abonnement iPhone Lite/Pro.",
        notifCompleteTitle: "Méditation Terminée",
        notifCompleteBody: "Demeurez dans le calme et ouvrez doucement les yeux."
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
        freeWellnessFooter: "100% kostenlos · Schlaf nicht opfern",
        hrShort: "HF",
        heartRateWord: "Herzfrequenz",
        syncedWithPlanBody: "45m–3h Sitzungen, Intervallsignale & Naturklänge werden mit deinem iPhone Lite/Pro-Abo automatisch synchronisiert.",
        notifCompleteTitle: "Meditation Beendet",
        notifCompleteBody: "Verweile in stiller Achtsamkeit und öffne langsam die Augen."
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
        freeWellnessFooter: "100% gratuito · Nunca sacrifique o sono",
        hrShort: "FC",
        heartRateWord: "Frequência cardíaca",
        syncedWithPlanBody: "Sessões de 45m–3h, avisos e sons extras desbloqueiam automaticamente com sua assinatura Lite/Pro no iPhone.",
        notifCompleteTitle: "Meditação Concluída",
        notifCompleteBody: "Descanse em atenção serena e abra os olhos devagar."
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
        freeWellnessFooter: "100% gratuito · Non saltare il sonno",
        hrShort: "FC",
        heartRateWord: "Frequenza cardiaca",
        syncedWithPlanBody: "Sedute da 45m–3h, rintocchi e suoni extra si sbloccano automaticamente con il piano Lite/Pro su iPhone.",
        notifCompleteTitle: "Meditazione Completa",
        notifCompleteBody: "Riposa nella quiete consapevole e riapri gli occhi lentamente."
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
        freeWellnessFooter: "100% бесплатно · Берегите сон",
        hrShort: "ЧСС",
        heartRateWord: "Пульс",
        syncedWithPlanBody: "Сеансы 45м–3ч, интервальные сигналы и доп. звуки открываются автоматически при подписке Lite/Pro на iPhone.",
        notifCompleteTitle: "Медитация завершена",
        notifCompleteBody: "Пребудьте в спокойной осознанности и медленно откройте глаза."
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
        freeWellnessFooter: "مرجع مجاني 100٪ · لا تهمل النوم",
        hrShort: "النبض",
        heartRateWord: "معدل النبض",
        syncedWithPlanBody: "جلسات 45د–3س والتنبيهات والأصوات الإضافية تُفتح تلقائياً عند الاشتراك في Lite/Pro على iPhone.",
        notifCompleteTitle: "اكتمل التأمل",
        notifCompleteBody: "ابقَ في سكون وافتح عينيك ببطء وهدوء."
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
        freeWellnessFooter: "100% निःशुल्क संदर्भ · नींद न छोड़ें",
        hrShort: "हृदय दर",
        heartRateWord: "हृदय गति",
        syncedWithPlanBody: "iPhone पर Lite/Pro सदस्यता लेने पर 45मि–3घं ध्यान, अंतराल संकेत और अतिरिक्त ध्वनियाँ स्वतः सिंक होती हैं।",
        notifCompleteTitle: "ध्यान पूर्ण",
        notifCompleteBody: "शांत सजगता में विश्राम करें और धीरे-धीरे आँखें खोलें।"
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
        freeWellnessFooter: "อ้างอิงเพื่อสุขภาพฟรี 100% · ห้ามอดนอน",
        hrShort: "ชีพจร",
        heartRateWord: "อัตราการเต้นหัวใจ",
        syncedWithPlanBody: "นั่งสมาธิ 45น.–3ชม. เสียงเตือนช่วงเวลา และเสียงธรรมชาติเสริมจะปลดล็อกอัตโนมัติเมื่อสมัคร Lite/Pro บน iPhone",
        notifCompleteTitle: "ครบกำหนดสมาธิ",
        notifCompleteBody: "พักในความสงบรู้ตัวและค่อยๆ ลืมตาอย่างนุ่มนวล"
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
        freeWellnessFooter: "Miễn phí 100% · Không thức khuya",
        hrShort: "Nhịp tim",
        heartRateWord: "Nhịp tim",
        syncedWithPlanBody: "Thời lượng 45p–3g, chuông nhắc quãng và âm thanh mở rộng tự đồng bộ khi bạn đăng ký Lite/Pro trên iPhone.",
        notifCompleteTitle: "Hoàn Thành Thiền",
        notifCompleteBody: "An trú trong tĩnh lặng và từ từ mở mắt ra."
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
        freeWellnessFooter: "100% gratis · Jangan kurangi tidur",
        hrShort: "DJ",
        heartRateWord: "Detak jantung",
        syncedWithPlanBody: "Sesi 45m–3j, pengingat berkala & suara tambahan terbuka otomatis saat Anda berlangganan Lite/Pro di iPhone.",
        notifCompleteTitle: "Meditasi Selesai",
        notifCompleteBody: "Beristirahatlah dalam kesadaran tenang dan buka mata perlahan."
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
        freeWellnessFooter: "100% free wellness reference · Never skip sleep",
        hrShort: "HR",
        heartRateWord: "Heart rate",
        syncedWithPlanBody: "45m–3h sits, interval chimes & extra soundscapes unlock automatically when you subscribe to Lite/Pro on iPhone — no double purchase.",
        notifCompleteTitle: "Meditation Complete",
        notifCompleteBody: "Rest in calm awareness and open your eyes slowly."
      )
    }
  }
}

struct WatchCatalogLocalizedCopy {
  let optimalSit: String
  let sleepFirst: String
  let lightSit: String
  let modeCantongqiTitle: String
  let modeCantongqiSubtitle: String
  let modeVitalityTitle: String
  let modeVitalitySubtitle: String
  let modeEarOrganTitle: String
  let modeEarOrganSubtitle: String
  let modeStillnessTitle: String
  let modeStillnessSubtitle: String
  let audioPrefix: String
  let soundRain: String
  let soundOcean: String
  let soundInsects: String
  let soundBirds: String
  let soundAmitabha: String
  let soundBellOnly: String
  let soundSilent: String

  static func forLanguage(_ raw: String) -> WatchCatalogLocalizedCopy {
    let norm = raw.trimmingCharacters(in: .whitespacesAndNewlines).lowercased().replacingOccurrences(of: "_", with: "-")
    let base = norm.split(separator: "-").first.map(String.init) ?? norm
    switch base {
    case "ja":
      return WatchCatalogLocalizedCopy(
        optimalSit: "好適な時",
        sleepFirst: "睡眠優先",
        lightSit: "穏やかに",
        modeCantongqiTitle: "参同契・時刻",
        modeCantongqiSubtitle: "24時間 火候の指針",
        modeVitalityTitle: "養気静坐",
        modeVitalitySubtitle: "養生・最大3時間",
        modeEarOrganTitle: "耳根観照",
        modeEarOrganSubtitle: "聴息・最大3時間",
        modeStillnessTitle: "静寂呼吸",
        modeStillnessSubtitle: "穏やかな呼吸法",
        audioPrefix: "音声",
        soundRain: "静かな雨音",
        soundOcean: "穏やかな波",
        soundInsects: "夜の虫の声",
        soundBirds: "朝の鳥の声",
        soundAmitabha: "阿弥陀仏 念仏",
        soundBellOnly: "鐘の音のみ",
        soundSilent: "無音・振動"
      )
    case "ko":
      return WatchCatalogLocalizedCopy(
        optimalSit: "최적 시간",
        sleepFirst: "수면 우선",
        lightSit: "가벼운 정좌",
        modeCantongqiTitle: "참동계",
        modeCantongqiSubtitle: "24시간 화후 안내",
        modeVitalityTitle: "활력 정좌",
        modeVitalitySubtitle: "원기 회복 · 최대 3시간",
        modeEarOrganTitle: "이근 원통",
        modeEarOrganSubtitle: "청음 명상 · 최대 3시간",
        modeStillnessTitle: "고요한 쉼",
        modeStillnessSubtitle: "차분한 호흡 집중",
        audioPrefix: "소리",
        soundRain: "잔잔한 빗소리",
        soundOcean: "부드러운 파도",
        soundInsects: "밤 풀벌레 소리",
        soundBirds: "아침 새소리",
        soundAmitabha: "아미타불 염불",
        soundBellOnly: "종소리만",
        soundSilent: "무음(진동)"
      )
    case "es":
      return WatchCatalogLocalizedCopy(
        optimalSit: "Hora Óptima",
        sleepFirst: "Dormir Primero",
        lightSit: "Práctica Suave",
        modeCantongqiTitle: "Cantongqi",
        modeCantongqiSubtitle: "Ciclo de Fuego 24h",
        modeVitalityTitle: "Vitalidad",
        modeVitalitySubtitle: "Nutrir · Hasta 3h",
        modeEarOrganTitle: "Escucha",
        modeEarOrganSubtitle: "Oído Interior · Hasta 3h",
        modeStillnessTitle: "Quietud",
        modeStillnessSubtitle: "Enfoque de Respiración",
        audioPrefix: "Audio",
        soundRain: "Lluvia Suave",
        soundOcean: "Océano Calmo",
        soundInsects: "Grillos Nocturnos",
        soundBirds: "Aves del Alba",
        soundAmitabha: "Canto Amitabha",
        soundBellOnly: "Solo Campana",
        soundSilent: "Silencio (Háptico)"
      )
    case "fr":
      return WatchCatalogLocalizedCopy(
        optimalSit: "Heure Idéale",
        sleepFirst: "Sommeil d'abord",
        lightSit: "Assise Douce",
        modeCantongqiTitle: "Cantongqi",
        modeCantongqiSubtitle: "Cycle du Feu 24h",
        modeVitalityTitle: "Vitalité",
        modeVitalitySubtitle: "Ressourcer · Jusqu'à 3h",
        modeEarOrganTitle: "Écoute Fine",
        modeEarOrganSubtitle: "Attention · Jusqu'à 3h",
        modeStillnessTitle: "Calme",
        modeStillnessSubtitle: "Souffle Apaisé",
        audioPrefix: "Son",
        soundRain: "Pluie Douce",
        soundOcean: "Océan Calme",
        soundInsects: "Grillons de Nuit",
        soundBirds: "Oiseaux du Matin",
        soundAmitabha: "Chant Amitabha",
        soundBellOnly: "Cloche Seule",
        soundSilent: "Silence (Vibr.)"
      )
    case "de":
      return WatchCatalogLocalizedCopy(
        optimalSit: "Beste Zeit",
        sleepFirst: "Schlaf Zuerst",
        lightSit: "Sanft Sitzen",
        modeCantongqiTitle: "Cantongqi",
        modeCantongqiSubtitle: "24h Feuer-Zyklus",
        modeVitalityTitle: "Vitalität",
        modeVitalitySubtitle: "Stärken · Bis 3 Std.",
        modeEarOrganTitle: "Klangfokus",
        modeEarOrganSubtitle: "Lauschen · Bis 3 Std.",
        modeStillnessTitle: "Stille",
        modeStillnessSubtitle: "Ruhiger Atemfokus",
        audioPrefix: "Ton",
        soundRain: "Sanfter Regen",
        soundOcean: "Ruhiges Meer",
        soundInsects: "Nachtgrillen",
        soundBirds: "Morgenvögel",
        soundAmitabha: "Amitabha-Gesang",
        soundBellOnly: "Nur Glocke",
        soundSilent: "Lautlos (Haptik)"
      )
    case "pt":
      return WatchCatalogLocalizedCopy(
        optimalSit: "Hora Ideal",
        sleepFirst: "Priorizar Sono",
        lightSit: "Prática Leve",
        modeCantongqiTitle: "Cantongqi",
        modeCantongqiSubtitle: "Ciclo do Fogo 24h",
        modeVitalityTitle: "Vitalidade",
        modeVitalitySubtitle: "Nutrir · Até 3h",
        modeEarOrganTitle: "Escuta Plena",
        modeEarOrganSubtitle: "Ouvir · Até 3h",
        modeStillnessTitle: "Quietude",
        modeStillnessSubtitle: "Foco na Respiração",
        audioPrefix: "Áudio",
        soundRain: "Chuva Suave",
        soundOcean: "Mar Sereno",
        soundInsects: "Grilos Noturnos",
        soundBirds: "Pássaros da Manhã",
        soundAmitabha: "Canto Amitabha",
        soundBellOnly: "Apenas Sino",
        soundSilent: "Silêncio (Tátil)"
      )
    case "it":
      return WatchCatalogLocalizedCopy(
        optimalSit: "Ora Ottimale",
        sleepFirst: "Prima il Sonno",
        lightSit: "Pratica Lieve",
        modeCantongqiTitle: "Cantongqi",
        modeCantongqiSubtitle: "Ciclo del Fuoco 24h",
        modeVitalityTitle: "Vitalità",
        modeVitalitySubtitle: "Nutrire · Fino a 3h",
        modeEarOrganTitle: "Ascolto",
        modeEarOrganSubtitle: "Udito · Fino a 3h",
        modeStillnessTitle: "Quiete",
        modeStillnessSubtitle: "Respiro Calmo",
        audioPrefix: "Audio",
        soundRain: "Pioggia Lieve",
        soundOcean: "Mare Calmo",
        soundInsects: "Grilli Notturni",
        soundBirds: "Uccelli del Mattino",
        soundAmitabha: "Canto Amitabha",
        soundBellOnly: "Solo Campana",
        soundSilent: "Silenzio (Aptico)"
      )
    case "ru":
      return WatchCatalogLocalizedCopy(
        optimalSit: "Лучшее время",
        sleepFirst: "Сначала сон",
        lightSit: "Мягкая практика",
        modeCantongqiTitle: "Цаньтунци",
        modeCantongqiSubtitle: "24ч цикл огня",
        modeVitalityTitle: "Сила ци",
        modeVitalitySubtitle: "Питание · до 3ч",
        modeEarOrganTitle: "Чуткий слух",
        modeEarOrganSubtitle: "Внимание · до 3ч",
        modeStillnessTitle: "Тишина",
        modeStillnessSubtitle: "Спокойное дыхание",
        audioPrefix: "Звук",
        soundRain: "Тихий дождь",
        soundOcean: "Спокойный океан",
        soundInsects: "Ночные сверчки",
        soundBirds: "Утренние птицы",
        soundAmitabha: "Пение Амитабхи",
        soundBellOnly: "Только колокол",
        soundSilent: "Без звука (вибро)"
      )
    case "ar":
      return WatchCatalogLocalizedCopy(
        optimalSit: "وقت مثالي",
        sleepFirst: "النوم أولاً",
        lightSit: "جلوس لطيف",
        modeCantongqiTitle: "تسانتونغتشي",
        modeCantongqiSubtitle: "دورة النار 24 ساعة",
        modeVitalityTitle: "جلسة الحيوية",
        modeVitalitySubtitle: "تغذية · حتى 3 س",
        modeEarOrganTitle: "صفاء السمع",
        modeEarOrganSubtitle: "إصغاء · حتى 3 س",
        modeStillnessTitle: "السكون",
        modeStillnessSubtitle: "تركيز التنفس الهادئ",
        audioPrefix: "الصوت",
        soundRain: "مطر هادئ",
        soundOcean: "أمواج لطيفة",
        soundInsects: "صراصير الليل",
        soundBirds: "طيور الصباح",
        soundAmitabha: "ترتيل أميتابها",
        soundBellOnly: "الجرس فقط",
        soundSilent: "صامت (اهتزاز)"
      )
    case "hi":
      return WatchCatalogLocalizedCopy(
        optimalSit: "उत्तम समय",
        sleepFirst: "नींद पहले",
        lightSit: "सहज ध्यान",
        modeCantongqiTitle: "त्सांतोंगची",
        modeCantongqiSubtitle: "24घं अग्नि चक्र",
        modeVitalityTitle: "प्राण ध्यान",
        modeVitalitySubtitle: "पोषण · अधिकतम 3घं",
        modeEarOrganTitle: "श्रवण ध्यान",
        modeEarOrganSubtitle: "नाद श्रवण · 3घं तक",
        modeStillnessTitle: "स्थिरता",
        modeStillnessSubtitle: "शांत श्वास एकाग्रता",
        audioPrefix: "ध्वनि",
        soundRain: "धीमी वर्षा",
        soundOcean: "शांत सागर",
        soundInsects: "रात्रि झींगुर",
        soundBirds: "प्रातः पक्षी",
        soundAmitabha: "अमिताभ जप",
        soundBellOnly: "केवल घंटी",
        soundSilent: "मौन (कंपन)"
      )
    case "th":
      return WatchCatalogLocalizedCopy(
        optimalSit: "เวลาเหมาะสม",
        sleepFirst: "พักผ่อนก่อน",
        lightSit: "นั่งเบาๆ",
        modeCantongqiTitle: "ชานถงชี่",
        modeCantongqiSubtitle: "วัฏจักรไฟ 24 ชม.",
        modeVitalityTitle: "เติมพลัง",
        modeVitalitySubtitle: "บำรุง · สูงสุด 3 ชม.",
        modeEarOrganTitle: "สดับเสียง",
        modeEarOrganSubtitle: "ฟังอย่างสงบ · 3 ชม.",
        modeStillnessTitle: "ความสงบ",
        modeStillnessSubtitle: "กำหนดลมหายใจสงบ",
        audioPrefix: "เสียง",
        soundRain: "เสียงฝนแผ่ว",
        soundOcean: "คลื่นทะเลสงบ",
        soundInsects: "เสียงหรีดยามค่ำ",
        soundBirds: "เสียงนกยามเช้า",
        soundAmitabha: "สวดอมิตาภะ",
        soundBellOnly: "เฉพาะเสียงระฆัง",
        soundSilent: "เงียบ (สั่นเตือน)"
      )
    case "vi":
      return WatchCatalogLocalizedCopy(
        optimalSit: "Giờ Tốt Nhất",
        sleepFirst: "Ưu Tiên Ngủ",
        lightSit: "Ngồi Nhẹ Nhàng",
        modeCantongqiTitle: "Tham Đồng Khế",
        modeCantongqiSubtitle: "Chu kỳ Hỏa hậu 24g",
        modeVitalityTitle: "Dưỡng Khí",
        modeVitalitySubtitle: "Bồi bổ · Tối đa 3g",
        modeEarOrganTitle: "Nhĩ Căn",
        modeEarOrganSubtitle: "Lắng nghe · Tối đa 3g",
        modeStillnessTitle: "Tĩnh Tâm",
        modeStillnessSubtitle: "An trú hơi thở",
        audioPrefix: "Âm thanh",
        soundRain: "Mưa Nhẹ",
        soundOcean: "Sóng Biển Êm",
        soundInsects: "Tiếng Dế Đêm",
        soundBirds: "Chim Hót Sáng",
        soundAmitabha: "Niệm A Di Đà",
        soundBellOnly: "Chỉ Tiếng Chuông",
        soundSilent: "Im Lặng (Rung)"
      )
    case "id", "in":
      return WatchCatalogLocalizedCopy(
        optimalSit: "Waktu Ideal",
        sleepFirst: "Utamakan Tidur",
        lightSit: "Duduk Ringan",
        modeCantongqiTitle: "Cantongqi",
        modeCantongqiSubtitle: "Siklus Api 24 Jam",
        modeVitalityTitle: "Duduk Vitalitas",
        modeVitalitySubtitle: "Pulihkan Energi · 3j",
        modeEarOrganTitle: "Fokus Dengar",
        modeEarOrganSubtitle: "Simak Suara · 3j",
        modeStillnessTitle: "Ketenangan",
        modeStillnessSubtitle: "Fokus Napas Tenang",
        audioPrefix: "Audio",
        soundRain: "Hujan Lembut",
        soundOcean: "Ombak Tenang",
        soundInsects: "Jangkrik Malam",
        soundBirds: "Kicau Pagi",
        soundAmitabha: "Chant Amitabha",
        soundBellOnly: "Lonceng Saja",
        soundSilent: "Hening (Getar)"
      )
    default:
      return WatchCatalogLocalizedCopy(
        optimalSit: "Optimal Sit",
        sleepFirst: "Sleep First",
        lightSit: "Light Sit",
        modeCantongqiTitle: "Cantongqi",
        modeCantongqiSubtitle: "24h Fire Clock Outline",
        modeVitalityTitle: "Vitality Sit",
        modeVitalitySubtitle: "Nourish · Up to 3h",
        modeEarOrganTitle: "Ear-Organ",
        modeEarOrganSubtitle: "Listen · Up to 3h",
        modeStillnessTitle: "Stillness",
        modeStillnessSubtitle: "Calm Breath Focus",
        audioPrefix: "Audio",
        soundRain: "Gentle Rain",
        soundOcean: "Soft Ocean",
        soundInsects: "Night Crickets",
        soundBirds: "Morning Birds",
        soundAmitabha: "Amitabha Chant",
        soundBellOnly: "Bell Only",
        soundSilent: "Silent (Haptic)"
      )
    }
  }
}

struct WatchStageAndBackdropLocalizedCopy {
  let eatingWindow: String
  let digestiveRest: String
  let glycogenShift: String
  let fatBurnActive: String
  let deepRenewal: String
  let tagVerse: String
  let tagHeart: String
  let tagVital: String
  let tagHourly: String
  let tagPosture: String
  let tagBreath: String
  let tagMind: String
  let tagFire: String
  let tagModern: String
  let tagStepPrefix: String
  let tagCaution: String
  let hShort: String
  let mShort: String
  let hrWord: String
  let minWord: String

  static func forLanguage(_ raw: String) -> WatchStageAndBackdropLocalizedCopy {
    let norm = raw.trimmingCharacters(in: .whitespacesAndNewlines).lowercased().replacingOccurrences(of: "_", with: "-")
    let base = norm.split(separator: "-").first.map(String.init) ?? norm
    switch base {
    case "ja":
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "食事の時間",
        digestiveRest: "消化休息タイム",
        glycogenShift: "糖原からの切替",
        fatBurnActive: "脂肪燃焼スタート",
        deepRenewal: "深い再生タイム",
        tagVerse: "参同契の経文",
        tagHeart: "心火の調候",
        tagVital: "腎水の養い",
        tagHourly: "この時の修行",
        tagPosture: "姿勢を整える",
        tagBreath: "穏やかな呼吸",
        tagMind: "静観の心法",
        tagFire: "火候の総論",
        tagModern: "現代の身心",
        tagStepPrefix: "ステップ",
        tagCaution: "禁忌と心得",
        hShort: "時間",
        mShort: "分",
        hrWord: "時間",
        minWord: "分"
      )
    case "ko":
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "식사 시간",
        digestiveRest: "소화 휴식기",
        glycogenShift: "글리코겐 전환기",
        fatBurnActive: "지방 연소 활성",
        deepRenewal: "깊은 자가포식",
        tagVerse: "참동계 원문",
        tagHeart: "심화 조절",
        tagVital: "신수 자양",
        tagHourly: "이 시간 수행",
        tagPosture: "자세 바르게",
        tagBreath: "부드러운 호흡",
        tagMind: "고요한 마음",
        tagFire: "화후 총론",
        tagModern: "현대 심신관",
        tagStepPrefix: "단계",
        tagCaution: "주의 사항",
        hShort: "시간",
        mShort: "분",
        hrWord: "시간",
        minWord: "분"
      )
    case "es":
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "Ventana de Comida",
        digestiveRest: "Reposo Digestivo",
        glycogenShift: "Cambio de Glucógeno",
        fatBurnActive: "Quema de Grasa",
        deepRenewal: "Renovación Profunda",
        tagVerse: "VERSO CANTONGQI",
        tagHeart: "CALMA DEL CORAZÓN",
        tagVital: "RAÍZ VITAL",
        tagHourly: "GUÍA HORARIA",
        tagPosture: "POSTURA",
        tagBreath: "RESPIRACIÓN",
        tagMind: "MÉTODO MENTAL",
        tagFire: "RITMO DEL FUEGO",
        tagModern: "VISIÓN MODERNA",
        tagStepPrefix: "PASO",
        tagCaution: "PRECAUCIÓN",
        hShort: "h",
        mShort: "min",
        hrWord: "h",
        minWord: "min"
      )
    case "fr":
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "Fenêtre de Repas",
        digestiveRest: "Repos Digestif",
        glycogenShift: "Bascul. Glycogène",
        fatBurnActive: "Combustion Active",
        deepRenewal: "Renouveau Profond",
        tagVerse: "VERSET CANTONGQI",
        tagHeart: "CALME DU CŒUR",
        tagVital: "RACINE VITALE",
        tagHourly: "CONSEIL HORAIRE",
        tagPosture: "POSTURE",
        tagBreath: "RESPIRATION",
        tagMind: "MÉTHODE MENTALE",
        tagFire: "TEMPO DU FEU",
        tagModern: "VUE MODERNE",
        tagStepPrefix: "ÉTAPE",
        tagCaution: "PRUDENCE",
        hShort: "h",
        mShort: "min",
        hrWord: "h",
        minWord: "min"
      )
    case "de":
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "Essensfenster",
        digestiveRest: "Verdauungsruhe",
        glycogenShift: "Glykogen-Wechsel",
        fatBurnActive: "Fettverbrennung",
        deepRenewal: "Tiefe Erneuerung",
        tagVerse: "CANTONGQI-VERS",
        tagHeart: "HERZ-STILLE",
        tagVital: "LEBENSWURZEL",
        tagHourly: "STUNDEN-IMPULS",
        tagPosture: "HALTUNG",
        tagBreath: "ATMUNG",
        tagMind: "GEISTESRUHE",
        tagFire: "FEUER-TIMING",
        tagModern: "MODERNE SICHT",
        tagStepPrefix: "SCHRITT",
        tagCaution: "ACHTUNG",
        hShort: "Std",
        mShort: "Min",
        hrWord: "Std",
        minWord: "Min"
      )
    case "pt":
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "Janela Alimentar",
        digestiveRest: "Repouso Digestivo",
        glycogenShift: "Troca de Glicogênio",
        fatBurnActive: "Queima de Gordura",
        deepRenewal: "Renovação Profunda",
        tagVerse: "VERSO CANTONGQI",
        tagHeart: "SERENIDADE",
        tagVital: "RAIZ VITAL",
        tagHourly: "GUIA DA HORA",
        tagPosture: "POSTURA",
        tagBreath: "RESPIRAÇÃO",
        tagMind: "MÉTODO MENTAL",
        tagFire: "CICLO DO FOGO",
        tagModern: "VISÃO MODERNA",
        tagStepPrefix: "PASSO",
        tagCaution: "CUIDADO",
        hShort: "h",
        mShort: "min",
        hrWord: "h",
        minWord: "min"
      )
    case "it":
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "Finestra Pasti",
        digestiveRest: "Riposo Digestivo",
        glycogenShift: "Cambio Glicogeno",
        fatBurnActive: "Combustione Grassi",
        deepRenewal: "Rinnovo Profondo",
        tagVerse: "VERSO CANTONGQI",
        tagHeart: "QUIETE DEL CUORE",
        tagVital: "RADICE VITALE",
        tagHourly: "GUIDA ORARIA",
        tagPosture: "POSTURA",
        tagBreath: "RESPIRO",
        tagMind: "METODO MENTALE",
        tagFire: "RITMO DEL FUOCO",
        tagModern: "VISTA MODERNA",
        tagStepPrefix: "PASSO",
        tagCaution: "CAUTELA",
        hShort: "h",
        mShort: "min",
        hrWord: "h",
        minWord: "min"
      )
    case "ru":
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "Окно питания",
        digestiveRest: "Покой пищеварения",
        glycogenShift: "Сдвиг гликогена",
        fatBurnActive: "Сжигание жира",
        deepRenewal: "Глубокое обновление",
        tagVerse: "СТИХ ЦАНЬТУНЦИ",
        tagHeart: "ПОКОЙ СЕРДЦА",
        tagVital: "ЖИЗНЕННЫЙ КОРЕНЬ",
        tagHourly: "СОВЕТ ЧАСА",
        tagPosture: "ОСАНКА",
        tagBreath: "ДЫХАНИЕ",
        tagMind: "МЕТОД УМА",
        tagFire: "РИТМ ОГНЯ",
        tagModern: "СОВРЕМЕННЫЙ ВЗГЛЯД",
        tagStepPrefix: "ШАГ",
        tagCaution: "ОСТОРОЖНОСТЬ",
        hShort: "ч",
        mShort: "м",
        hrWord: "ч",
        minWord: "мин"
      )
    case "ar":
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "نافذة الطعام",
        digestiveRest: "راحة الهضم",
        glycogenShift: "تحوّل الجلايكوجين",
        fatBurnActive: "حرق الدهون النشط",
        deepRenewal: "تجديد عميق",
        tagVerse: "بيت تسانتونغتشي",
        tagHeart: "سكون القلب",
        tagVital: "جذر الحيوية",
        tagHourly: "إرشاد الساعة",
        tagPosture: "الجلسة",
        tagBreath: "التنفس",
        tagMind: "منهج الذهن",
        tagFire: "إيقاع النار",
        tagModern: "نظرة حديثة",
        tagStepPrefix: "خطوة",
        tagCaution: "تنبيه",
        hShort: "س",
        mShort: "د",
        hrWord: "ساعة",
        minWord: "دقيقة"
      )
    case "hi":
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "भोजन अवधि",
        digestiveRest: "पाचन विश्राम",
        glycogenShift: "ग्लाइकोजन बदलाव",
        fatBurnActive: "वसा दहन सक्रिय",
        deepRenewal: "गहन नवसृजन",
        tagVerse: "त्सांतोंगची श्लोक",
        tagHeart: "हृदय शांति",
        tagVital: "प्राण मूल",
        tagHourly: "होरा मार्गदर्शन",
        tagPosture: "आसन",
        tagBreath: "प्राणायाम",
        tagMind: "मन साधना",
        tagFire: "अग्नि चक्र",
        tagModern: "आधुनिक दृष्टि",
        tagStepPrefix: "चरण",
        tagCaution: "सावधानी",
        hShort: "घं",
        mShort: "मि",
        hrWord: "घं",
        minWord: "मिनट"
      )
    case "th":
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "ช่วงเวลาทานอาหาร",
        digestiveRest: "พักการย่อยอาหาร",
        glycogenShift: "เปลี่ยนผ่านไกลโคเจน",
        fatBurnActive: "เผาผลาญไขมัน",
        deepRenewal: "ฟื้นฟูระดับลึก",
        tagVerse: "โศลกชานถงชี่",
        tagHeart: "ความสงบแห่งใจ",
        tagVital: "รากฐานพลังชีวิต",
        tagHourly: "แนวทางประจำชั่วยาม",
        tagPosture: "ท่านั่ง",
        tagBreath: "ลมหายใจ",
        tagMind: "อุบายฝึกจิต",
        tagFire: "จังหวะธาตุไฟ",
        tagModern: "มุมมองยุคใหม่",
        tagStepPrefix: "ขั้นที่",
        tagCaution: "ข้อควรระวัง",
        hShort: "ชม.",
        mShort: "น.",
        hrWord: "ชม.",
        minWord: "นาที"
      )
    case "vi":
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "Khung Giờ Ăn",
        digestiveRest: "Nghỉ Tiêu Hóa",
        glycogenShift: "Chuyển Glycogen",
        fatBurnActive: "Đốt Mỡ Tích Cực",
        deepRenewal: "Tái Tạo Sâu",
        tagVerse: "KINH VĂN THAM ĐỒNG KHẾ",
        tagHeart: "ĐIỀU HÒA TÂM HỎA",
        tagVital: "DƯỠNG THẬN THỦY",
        tagHourly: "HÀNH TRÌ GIỜ NÀY",
        tagPosture: "TƯ THẾ",
        tagBreath: "HƠI THỞ",
        tagMind: "TÂM PHÁP",
        tagFire: "HỎA HẬU",
        tagModern: "GÓC NHÌN HIỆN ĐẠI",
        tagStepPrefix: "BƯỚC",
        tagCaution: "LƯU Ý",
        hShort: "g",
        mShort: "p",
        hrWord: "giờ",
        minWord: "phút"
      )
    case "id", "in":
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "Jendela Makan",
        digestiveRest: "Istirahat Cerna",
        glycogenShift: "Peralihan Glikogen",
        fatBurnActive: "Bakar Lemak Aktif",
        deepRenewal: "Pembaruan Dalam",
        tagVerse: "BAIT CANTONGQI",
        tagHeart: "TENANG HATI",
        tagVital: "AKAR VITAL",
        tagHourly: "PANDUAN JAM",
        tagPosture: "POSTUR",
        tagBreath: "NAPAS",
        tagMind: "METODE BATIN",
        tagFire: "RITME API",
        tagModern: "TINJAUAN MODERN",
        tagStepPrefix: "LANGKAH",
        tagCaution: "PERHATIAN",
        hShort: "j",
        mShort: "m",
        hrWord: "jam",
        minWord: "mnt"
      )
    default:
      return WatchStageAndBackdropLocalizedCopy(
        eatingWindow: "Eating Window",
        digestiveRest: "Digestive Rest",
        glycogenShift: "Glycogen Shift",
        fatBurnActive: "Fat Burn Active",
        deepRenewal: "Deep Renewal",
        tagVerse: "CANTONGQI VERSE",
        tagHeart: "HEART STILLNESS",
        tagVital: "VITAL ROOT",
        tagHourly: "HOURLY GUIDANCE",
        tagPosture: "POSTURE",
        tagBreath: "BREATH",
        tagMind: "MIND METHOD",
        tagFire: "FIRE TIMING",
        tagModern: "MODERN VIEW",
        tagStepPrefix: "STEP",
        tagCaution: "CAUTION",
        hShort: "h",
        mShort: "m",
        hrWord: "hr",
        minWord: "min"
      )
    }
  }
}
