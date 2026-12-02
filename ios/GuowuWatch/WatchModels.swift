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

  var id: Int { hour }

  func isZh(_ zh: Bool) -> Bool { zh }

  func shichenName(_ zh: Bool) -> String { zh ? shichenZh : shichenEn }
  func hexagramName(_ zh: Bool) -> String { zh ? hexagramZh : hexagramEn }
  func postureText(_ zh: Bool) -> String { zh ? postureZh : postureEn }
  func breathText(_ zh: Bool) -> String { zh ? breathZh : breathEn }
  func mindText(_ zh: Bool) -> String { zh ? mindZh : mindEn }
  func tabooText(_ zh: Bool) -> String { zh ? tabooZh : tabooEn }
  func steps(_ zh: Bool) -> [String] { zh ? stepsZh : stepsEn }

  func suitabilityLabel(_ zh: Bool) -> String {
    switch suitability {
    case "recommended":
      return zh ? "黄金佳时" : "Optimal Sit"
    case "sleep_priority":
      return zh ? "安眠养元" : "Sleep First"
    default:
      return zh ? "顺势轻调" : "Light Sit"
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
        stepsEn: ["Settle posture", "Soften breath", "Rest awareness", "Gentle close"]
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
  static let shichensEn = ["Zi", "Chou", "Yin", "Mao", "Chen", "Si", "Wu", "Wei", "Shen", "You", "Xu", "Hai"]

  static func shichenIndex(forHour hour: Int) -> Int {
    let h = ((hour % 24) + 24) % 24
    if h == 23 || h == 0 { return 0 }
    return (h + 1) / 2
  }

  static func shichenZh(forHour hour: Int) -> String {
    shichensZh[shichenIndex(forHour: hour)]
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

  func title(_ zh: Bool) -> String {
    switch self {
    case .cantongqi: return zh ? "参同契·按时" : "Cantongqi"
    case .vitality: return zh ? "炼精化气" : "Vitality Sit"
    case .earOrgan: return zh ? "耳根圆通" : "Ear-Organ"
    case .stillness: return zh ? "静坐调息" : "Stillness"
    }
  }

  func subtitle(_ zh: Bool) -> String {
    switch self {
    case .cantongqi: return zh ? "心火肾水 · 24h纲要" : "24h Fire Clock Outline"
    case .vitality: return zh ? "收摄培元 · 最长3h" : "Nourish · Up to 3h"
    case .earOrgan: return zh ? "返闻自性 · 最长3h" : "Listen · Up to 3h"
    case .stillness: return zh ? "止观安神 · 轻盈" : "Calm Breath Focus"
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
  var lastDayString: String

  static let defaultState: WatchState = {
    let now = Date()
    let hour = Calendar.current.component(.hour, from: now)
    let localeZh = Locale.preferredLanguages.first?.lowercased().hasPrefix("zh") ?? true
    return WatchState(
      updatedAt: now.timeIntervalSince1970 * 1000,
      mode: hour >= 13 || hour < 5 ? "fasting" : "eating",
      cutoffHour: 13,
      fastStartEpochMs: nil,
      fastEndEpochMs: nil,
      targetDurationHours: 16,
      stageTitleZh: "安稳护持",
      stageTitleEn: "Steady Rhythm",
      shichenZh: ChineseTimeHelper.shichenZh(forHour: hour),
      shichenEn: ChineseTimeHelper.shichenEn(forHour: hour),
      currentStreak: 0,
      hasCheckedToday: false,
      todayWaterMl: 0,
      dailyWaterGoalMl: 1800,
      todayMeditationMinutes: 0,
      todayCravingSurvivedCount: 0,
      language: localeZh ? "zh" : "en",
      lastDayString: WatchState.todayString(from: now)
    )
  }()

  static func todayString(from date: Date = Date()) -> String {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.dateFormat = "yyyy-MM-dd"
    return f.string(from: date)
  }

  var isZh: Bool {
    let l = language.lowercased()
    return l == "zh" || l == "zh-hans" || l == "zh-hant"
  }

  var isManualFastActive: Bool {
    fastStartEpochMs != nil && fastEndEpochMs != nil && mode == "fasting"
  }

  func currentPhaseProgressAndRemaining(now: Date = Date()) -> (isFasting: Bool, progress: Double, remainingSec: Int, elapsedSec: Int, stageZh: String, stageEn: String) {
    if let startMs = fastStartEpochMs, let endMs = fastEndEpochMs, endMs > startMs, mode == "fasting" {
      let nowMs = now.timeIntervalSince1970 * 1000
      let totalSec = max(1, (endMs - startMs) / 1000)
      let elapsed = max(0, (nowMs - startMs) / 1000)
      let remaining = max(0, (endMs - nowMs) / 1000)
      let progress = min(1.0, max(0.0, elapsed / totalSec))
      let stage = physiologicalStage(fastingHours: elapsed / 3600.0)
      return (true, progress, Int(remaining), Int(elapsed), stage.0, stage.1)
    }

    // Fallback to daily noon cutoff rhythm when no manual timer is running
    let cal = Calendar.current
    let hour = cal.component(.hour, from: now)
    let cutoff = min(max(cutoffHour, 11), 20)
    let eatStartHour = 5

    let isFasting = hour >= cutoff || hour < eatStartHour
    if isFasting {
      let startToday = cal.date(bySettingHour: cutoff, minute: 0, second: 0, of: now) ?? now
      let start = hour >= cutoff ? startToday : (cal.date(byAdding: .day, value: -1, to: startToday) ?? now)
      let end = cal.date(byAdding: .hour, value: 16, to: start) ?? now
      let total = max(1.0, end.timeIntervalSince(start))
      let elapsed = max(0.0, now.timeIntervalSince(start))
      let remaining = max(0.0, end.timeIntervalSince(now))
      let stage = physiologicalStage(fastingHours: elapsed / 3600.0)
      return (true, min(1.0, elapsed / total), Int(remaining), Int(elapsed), stage.0, stage.1)
    } else {
      let start = cal.date(bySettingHour: eatStartHour, minute: 0, second: 0, of: now) ?? now
      let end = cal.date(bySettingHour: cutoff, minute: 0, second: 0, of: now) ?? now
      let total = max(1.0, end.timeIntervalSince(start))
      let elapsed = max(0.0, now.timeIntervalSince(start))
      let remaining = max(0.0, end.timeIntervalSince(now))
      return (false, min(1.0, elapsed / total), Int(remaining), Int(elapsed), "进食窗口", "Eating Window")
    }
  }

  private func physiologicalStage(fastingHours: Double) -> (String, String) {
    if fastingHours < 4 { return ("消化平息期", "Digestive Rest") }
    if fastingHours < 10 { return ("糖原转化期", "Glycogen Shift") }
    if fastingHours < 14 { return ("燃脂启动期", "Fat Burn Active") }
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

  static func hmShort(_ totalSeconds: Int, zh: Bool) -> String {
    let mTotal = max(1, (totalSeconds + 59) / 60)
    let h = mTotal / 60
    let m = mTotal % 60
    if h > 0 && m > 0 { return zh ? "\(h)时\(m)分" : "\(h)h \(m)m" }
    if h > 0 { return zh ? "\(h)小时" : "\(h)h" }
    return zh ? "\(m)分钟" : "\(m)m"
  }

  static func durationChip(_ minutes: Int, zh: Bool) -> String {
    if minutes >= 60 {
      let h = minutes / 60
      let rem = minutes % 60
      if rem == 0 { return zh ? "\(h) 小时" : "\(h) hr" }
      return zh ? "\(h)h \(rem)m" : "\(h)h \(rem)m"
    }
    return zh ? "\(minutes) 分钟" : "\(minutes) min"
  }
}
