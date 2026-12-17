import WidgetKit
import SwiftUI
#if canImport(AppIntents)
import AppIntents
#endif

private func widgetPreferredLangNormalized() -> String {
  (Locale.preferredLanguages.first ?? Locale.current.identifier)
    .trimmingCharacters(in: .whitespacesAndNewlines)
    .lowercased()
    .replacingOccurrences(of: "_", with: "-")
}

private func isWidgetZhLocale() -> Bool {
  let l = widgetPreferredLangNormalized()
  return l == "zh" || l.hasPrefix("zh-")
}

private func isWidgetHantLocale() -> Bool {
  let l = widgetPreferredLangNormalized()
  guard l == "zh" || l.hasPrefix("zh-") else { return false }
  let parts = l.split(separator: "-")
  if parts.contains("hans") { return false }
  return parts.contains("hant") || parts.contains("tw") || parts.contains("hk") || parts.contains("mo")
}

#if canImport(AppIntents)
@available(iOSApplicationExtension 17.0, *)
private enum GuowuWidgetPendingQueue {
  private static let lock = NSLock()

  static func enqueue(_ actionPrefix: String) {
    lock.lock()
    let defaults = UserDefaults(suiteName: "group.com.guowu.fasting")
    var pending = defaults?.stringArray(forKey: "guowu_widget_pending_actions") ?? []
    pending.append("\(actionPrefix)|\(Int64(Date().timeIntervalSince1970 * 1000))")
    if pending.count > 60 {
      pending = Array(pending.suffix(60))
    }
    defaults?.set(pending, forKey: "guowu_widget_pending_actions")
    defaults?.synchronize()
    lock.unlock()
    WidgetCenter.shared.reloadAllTimelines()
  }
}

@available(iOSApplicationExtension 17.0, *)
struct GuowuQuickWaterIntent: AppIntent {
  static var title: LocalizedStringResource = "Log 250ml Warm Water"
  static var description = IntentDescription("Record a 250ml hydration drink cleanly in NoonFast.")

  func perform() async throws -> some IntentResult {
    GuowuWidgetPendingQueue.enqueue("water_250")
    return .result()
  }
}

@available(iOSApplicationExtension 17.0, *)
struct GuowuToggleFastIntent: AppIntent {
  static var title: LocalizedStringResource = "Toggle NoonFast Session"
  static var description = IntentDescription("Start or wrap up your active fasting window.")

  func perform() async throws -> some IntentResult {
    GuowuWidgetPendingQueue.enqueue("toggle_fast")
    return .result()
  }
}

@available(iOSApplicationExtension 17.0, *)
struct GuowuAppShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: GuowuQuickWaterIntent(),
      phrases: [
        "Log water in \(.applicationName)",
        "在 \(.applicationName) 记一杯水"
      ],
      shortTitle: "Log 250ml Water",
      systemImageName: "drop.fill"
    )
    AppShortcut(
      intent: GuowuToggleFastIntent(),
      phrases: [
        "Toggle fasting in \(.applicationName)",
        "在 \(.applicationName) 启停断食"
      ],
      shortTitle: "Toggle Fasting",
      systemImageName: "timer"
    )
  }
}
#endif

struct GuowuWidgetSnapshot: Codable {
  let updatedAt: Double?
  let tier: String?
  let mode: String?
  let cutoffHour: Int?
  let countdownMinutes: Int?
  let fastingElapsedMinutes: Int?
  let stageId: String?
  let stageTitleZh: String?
  let stageTitleEn: String?
  let shichenZh: String?
  let shichenEn: String?
  let solarTermZh: String?
  let solarTermEn: String?
  let solarTermSeal: String?
  let solarTermQuoteZh: String?
  let solarTermQuoteEn: String?
  let fastStartEpochMs: Double?
  let fastEndEpochMs: Double?
  let targetDurationHours: Double?
  let currentStreak: Int?
  let hasCheckedToday: Bool?
  let language: String?
  let themeSkin: String?
}

struct GuowuTimelineEntry: TimelineEntry {
  let date: Date
  let snapshot: GuowuWidgetSnapshot
}

struct GuowuProvider: TimelineProvider {
  private let appGroupId = "group.com.guowu.fasting"
  private let snapshotKey = "guowu_widget_snapshot"

  func placeholder(in context: Context) -> GuowuTimelineEntry {
    GuowuTimelineEntry(date: Date(), snapshot: defaultSnapshot())
  }

  func getSnapshot(in context: Context, completion: @escaping (GuowuTimelineEntry) -> Void) {
    completion(GuowuTimelineEntry(date: Date(), snapshot: loadSnapshot()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<GuowuTimelineEntry>) -> Void) {
    let now = Date()
    let snapshot = loadSnapshot()
    var entries: [GuowuTimelineEntry] = []
    for offset in 0..<8 {
      if let entryDate = Calendar.current.date(byAdding: .minute, value: offset * 15, to: now) {
        entries.append(GuowuTimelineEntry(date: entryDate, snapshot: snapshot))
      }
    }
    if entries.isEmpty {
      entries.append(GuowuTimelineEntry(date: now, snapshot: snapshot))
    }
    let nextRefresh = Calendar.current.date(byAdding: .hour, value: 2, to: now) ?? now.addingTimeInterval(7200)
    completion(Timeline(entries: entries, policy: .after(nextRefresh)))
  }

  private func loadSnapshot() -> GuowuWidgetSnapshot {
    guard let defaults = UserDefaults(suiteName: appGroupId),
          let raw = defaults.string(forKey: snapshotKey),
          raw.utf8.count <= 65_536,
          let data = raw.data(using: .utf8),
          let parsed = try? JSONDecoder().decode(GuowuWidgetSnapshot.self, from: data) else {
      return defaultSnapshot()
    }
    return parsed
  }

  private func defaultSnapshot() -> GuowuWidgetSnapshot {
    let isZh = isWidgetZhLocale()
    let isHant = isWidgetHantLocale()
    return GuowuWidgetSnapshot(
      updatedAt: nil,
      tier: "classic",
      mode: "fasting",
      cutoffHour: 13,
      countdownMinutes: 180,
      fastingElapsedMinutes: 600,
      stageId: "steady_glucose",
      stageTitleZh: isHant ? "糖原穩態期" : "糖原稳态期",
      stageTitleEn: "Steady Glucose",
      shichenZh: isHant ? "戌時" : "戌时",
      shichenEn: "Xu Hour",
      solarTermZh: isHant ? "節律清明" : "节律清明",
      solarTermEn: "Seasonal Rhythm",
      solarTermSeal: isHant ? "過午守心" : "过午守心",
      solarTermQuoteZh: isHant ? "心定神安，輕斷自明。" : "心定神安，轻断自明。",
      solarTermQuoteEn: "Quiet rhythm clears the mind.",
      fastStartEpochMs: nil,
      fastEndEpochMs: nil,
      targetDurationHours: 16,
      currentStreak: 0,
      hasCheckedToday: false,
      language: isHant ? "zh-Hant" : (isZh ? "zh" : "en"),
      themeSkin: "bamboo"
    )
  }
}

struct GuowuFastingWidgetView: View {
  @Environment(\.widgetFamily) var family
  @Environment(\.colorScheme) var colorScheme
  var entry: GuowuProvider.Entry

  private var isDark: Bool {
    colorScheme == .dark
  }

  private var normalizedLanguage: String {
    (entry.snapshot.language ?? "")
      .trimmingCharacters(in: .whitespacesAndNewlines)
      .lowercased()
      .replacingOccurrences(of: "_", with: "-")
  }

  private var isZh: Bool {
    normalizedLanguage == "zh" || normalizedLanguage.hasPrefix("zh-")
  }

  private var isHant: Bool {
    if normalizedLanguage.hasPrefix("zh-hans") { return false }
    return normalizedLanguage == "zh-hant"
      || normalizedLanguage.hasPrefix("zh-hant-")
      || normalizedLanguage == "zh-tw"
      || normalizedLanguage.hasPrefix("zh-tw-")
      || normalizedLanguage == "zh-hk"
      || normalizedLanguage.hasPrefix("zh-hk-")
      || normalizedLanguage == "zh-mo"
      || normalizedLanguage.hasPrefix("zh-mo-")
  }

  private var isFasting: Bool {
    (entry.snapshot.mode ?? "fasting") == "fasting"
  }

  private var primaryInk: Color {
    isDark ? Color(red: 0.96, green: 0.95, blue: 0.91) : Color(red: 0.12, green: 0.16, blue: 0.14)
  }

  private var secondaryInk: Color {
    isDark ? Color(red: 0.72, green: 0.80, blue: 0.76) : Color(red: 0.35, green: 0.41, blue: 0.38)
  }

  private var accentColor: Color {
    switch entry.snapshot.themeSkin {
    case "celadon": return isDark ? Color(red: 0.36, green: 0.78, blue: 0.82) : Color(red: 0.18, green: 0.42, blue: 0.45)
    case "dunhuang": return isDark ? Color(red: 0.95, green: 0.79, blue: 0.42) : Color(red: 0.61, green: 0.40, blue: 0.14)
    case "ink": return isDark ? Color(red: 0.65, green: 0.76, blue: 0.83) : Color(red: 0.20, green: 0.25, blue: 0.29)
    default: return isDark ? Color(red: 0.45, green: 0.86, blue: 0.69) : Color(red: 0.15, green: 0.35, blue: 0.28)
    }
  }

  private var safeStreak: Int {
    max(0, entry.snapshot.currentStreak ?? 0)
  }

  private var fastStartDate: Date? {
    guard let ms = entry.snapshot.fastStartEpochMs,
          ms.isFinite,
          ms > 946_684_800_000,
          ms < 4_102_444_800_000 else { return nil }
    return Date(timeIntervalSince1970: ms / 1000.0)
  }

  private var snapshotUpdatedDate: Date? {
    guard let ms = entry.snapshot.updatedAt,
          ms.isFinite,
          ms > 946_684_800_000,
          ms < 4_102_444_800_000 else { return nil }
    return Date(timeIntervalSince1970: ms / 1000.0)
  }

  private var liveTimerStartDate: Date? {
    guard isFasting,
          let start = fastStartDate,
          start <= entry.date,
          entry.date.timeIntervalSince(start) <= 7.0 * 86400.0 else { return nil }
    return start
  }

  private var liveElapsedMinutes: Int {
    let base = max(0, entry.snapshot.fastingElapsedMinutes ?? 0)
    guard isFasting else { return base }
    if let start = fastStartDate {
      let rawElapsedSec = max(0.0, entry.date.timeIntervalSince(start))
      guard rawElapsedSec.isFinite else { return base }
      return max(base, Int(min(rawElapsedSec, 7.0 * 86400.0) / 60.0))
    }
    if let updated = snapshotUpdatedDate {
      let rawDeltaSec = max(0.0, entry.date.timeIntervalSince(updated))
      guard rawDeltaSec.isFinite else { return base }
      let deltaMin = Int(min(rawDeltaSec, 86400.0) / 60.0)
      return min(7 * 24 * 60, base + deltaMin)
    }
    return base
  }

  private var progressRatio: Double {
    if !isFasting { return 0.25 }
    let elapsedMin = Double(liveElapsedMinutes)
    let rawTargetHours = entry.snapshot.targetDurationHours ?? 16.0
    let safeTargetHours = (rawTargetHours.isFinite && rawTargetHours > 0) ? rawTargetHours : 16.0
    let targetMin = max(60.0, safeTargetHours * 60.0)
    let ratio = elapsedMin / targetMin
    guard ratio.isFinite else { return 0.05 }
    return min(1.0, max(0.05, ratio))
  }

  private var elapsedFormatted: String {
    let mins = liveElapsedMinutes
    return String(format: "%dh %02dm", mins / 60, mins % 60)
  }

  private var liveCountdownMinutes: Int {
    let base = max(0, entry.snapshot.countdownMinutes ?? 0)
    guard let updated = snapshotUpdatedDate else { return base }
    let rawElapsedSec = max(0.0, entry.date.timeIntervalSince(updated))
    guard rawElapsedSec.isFinite else { return base }
    let elapsedMin = Int(min(rawElapsedSec, 86400.0) / 60.0)
    return max(0, base - elapsedMin)
  }

  private var countdownFormatted: String {
    let mins = liveCountdownMinutes
    return String(format: "%dh %02dm", mins / 60, mins % 60)
  }

  var body: some View {
    switch family {
    case .accessoryCircular:
      ZStack {
        AccessoryWidgetBackground()
        Gauge(value: progressRatio) {
          Text(isFasting ? (isZh ? (isHant ? "斷" : "断") : "F") : (isZh ? "食" : "E"))
        } currentValueLabel: {
          Text(
            isFasting
              ? "\(max(liveElapsedMinutes / 60, max(0, entry.snapshot.fastingElapsedMinutes ?? 0) / 60))h"
              : "\(liveCountdownMinutes / 60)h"
          )
          .font(.system(size: 12, weight: .bold))
          .monospacedDigit()
        }
        .gaugeStyle(.accessoryCircular)
      }
      .accessibilityElement(children: .combine)
      .accessibilityLabel(
        isZh
          ? "\(isFasting ? (isHant ? "過午修整中" : "过午修整中") : (isHant ? "進食窗" : "进食窗"))，\(isFasting ? elapsedFormatted : countdownFormatted)，\(isHant ? "進度" : "进度") \(Int(progressRatio * 100))%"
          : "\(isFasting ? "Fasting" : "Eating window"), \(isFasting ? elapsedFormatted : countdownFormatted), \(Int(progressRatio * 100)) percent"
      )
      .widgetContainerBackground(isDark: isDark, isAccessory: true)

    case .accessoryRectangular:
      VStack(alignment: .leading, spacing: 2) {
        HStack {
          Text(isZh ? (isFasting ? (isHant ? "過午修整中" : "过午修整中") : (isHant ? "早午進食窗" : "早午进食窗")) : (isFasting ? "NoonFast Active" : "Nourish Window"))
            .font(.headline)
            .lineLimit(1)
            .minimumScaleFactor(0.75)
          Spacer()
          Text("🔥\(safeStreak)")
            .font(.caption2.bold())
            .monospacedDigit()
        }
        Text(isZh ? (entry.snapshot.stageTitleZh ?? (isHant ? "輕斷食節律" : "轻断食节律")) : (entry.snapshot.stageTitleEn ?? "Circadian Rhythm"))
          .font(.caption)
          .lineLimit(1)
          .minimumScaleFactor(0.75)
        if let start = liveTimerStartDate {
          Text(start, style: .timer)
            .font(.caption2.monospacedDigit())
        } else {
          Text(isFasting ? elapsedFormatted : countdownFormatted)
            .font(.caption2.monospacedDigit())
        }
      }
      .accessibilityElement(children: .combine)
      .accessibilityLabel(
        isZh
          ? "\(isFasting ? (isHant ? "過午修整中" : "过午修整中") : (isHant ? "早午進食窗" : "早午进食窗"))，\(entry.snapshot.stageTitleZh ?? (isHant ? "輕斷食節律" : "轻断食节律"))，\(isHant ? "連勝" : "连胜") \(safeStreak) 天"
          : "\(isFasting ? "NoonFast Active" : "Nourish Window"), \(entry.snapshot.stageTitleEn ?? "Circadian Rhythm"), streak \(safeStreak)"
      )
      .widgetContainerBackground(isDark: isDark, isAccessory: true)

    case .accessoryInline:
      Text(
        isZh
          ? "\(isFasting ? (isHant ? "過午修整" : "过午修整") : (isHant ? "進食窗" : "进食窗")) \(isFasting ? elapsedFormatted : countdownFormatted) · 🔥\(safeStreak)"
          : "\(isFasting ? "Fast" : "Eat") \(isFasting ? elapsedFormatted : countdownFormatted) · 🔥\(safeStreak)"
      )
      .monospacedDigit()

    case .systemMedium:
      HStack(spacing: 14) {
        ZStack {
          Circle()
            .stroke(accentColor.opacity(isDark ? 0.24 : 0.18), lineWidth: 9)
          Circle()
            .trim(from: 0, to: progressRatio)
            .stroke(accentColor, style: StrokeStyle(lineWidth: 9, lineCap: .round))
            .rotationEffect(.degrees(-90))
          VStack(spacing: 2) {
            Text(isZh ? (isFasting ? (isHant ? "斷食已過" : "断食已过") : "距止食") : (isFasting ? "Fasted" : "Window"))
              .font(.system(size: 10, weight: .semibold))
              .foregroundColor(secondaryInk)
            if let start = liveTimerStartDate {
              Text(start, style: .timer)
                .font(.system(size: 15, weight: .bold, design: .rounded))
                .monospacedDigit()
                .multilineTextAlignment(.center)
                .foregroundColor(accentColor)
            } else {
              Text(isFasting ? elapsedFormatted : countdownFormatted)
                .font(.system(size: 15, weight: .bold, design: .rounded))
                .monospacedDigit()
                .foregroundColor(accentColor)
            }
          }
        }
        .frame(width: 96, height: 96)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(
          isZh
            ? "\(isFasting ? (isHant ? "斷食已過" : "断食已过") : "距止食") \(isFasting ? elapsedFormatted : countdownFormatted)，\(isHant ? "進度" : "进度") \(Int(progressRatio * 100))%"
            : "\(isFasting ? "Fasted" : "Eating window") \(isFasting ? elapsedFormatted : countdownFormatted), \(Int(progressRatio * 100)) percent"
        )

        VStack(alignment: .leading, spacing: 5) {
          HStack {
            Text(isZh ? (entry.snapshot.stageTitleZh ?? (isHant ? "糖原穩態期" : "糖原稳态期")) : (entry.snapshot.stageTitleEn ?? "Steady Glucose"))
              .font(.system(size: 15, weight: .bold))
              .foregroundColor(accentColor)
              .lineLimit(1)
              .minimumScaleFactor(0.75)
            Spacer()
            Text("🔥 \(safeStreak)")
              .font(.system(size: 12, weight: .bold))
              .foregroundColor(primaryInk)
              .monospacedDigit()
          }
          Text(isZh
               ? "\(entry.snapshot.shichenZh ?? (isHant ? "戌時" : "戌时")) · \(entry.snapshot.solarTermZh ?? (isHant ? "節氣" : "节气"))"
               : "\(entry.snapshot.shichenEn ?? "Circadian") · \(entry.snapshot.solarTermEn ?? "Season")")
            .font(.system(size: 12, weight: .medium))
            .foregroundColor(secondaryInk)
            .lineLimit(1)
            .minimumScaleFactor(0.75)
          Text(isZh
               ? (entry.snapshot.solarTermQuoteZh ?? (isHant ? "心靜身輕，順時而養。" : "心静身轻，顺时而养。"))
               : (entry.snapshot.solarTermQuoteEn ?? "Light digestion, calm spirit."))
            .font(.system(size: 11))
            .foregroundColor(secondaryInk)
            .lineLimit(1)
            .minimumScaleFactor(0.75)

          #if canImport(AppIntents)
          if #available(iOSApplicationExtension 17.0, *) {
            HStack(spacing: 6) {
              Button(intent: GuowuQuickWaterIntent()) {
                Label(isZh ? (isHant ? "+250ml 溫水" : "+250ml 温水") : "+250ml", systemImage: "drop.fill")
                  .font(.system(size: 10.5, weight: .bold))
                  .padding(.horizontal, 8)
                  .padding(.vertical, 4)
                  .background(accentColor.opacity(isDark ? 0.22 : 0.14))
                  .foregroundColor(accentColor)
                  .clipShape(Capsule())
              }
              .buttonStyle(.plain)
              .accessibilityLabel(isZh ? (isHant ? "記錄 250 毫升溫水" : "记录 250 毫升温水") : "Log 250ml warm water")

              Button(intent: GuowuToggleFastIntent()) {
                Label(isZh ? (isFasting ? "收窗" : (isHant ? "起斷" : "起断")) : (isFasting ? "End" : "Start"), systemImage: isFasting ? "checkmark.circle.fill" : "play.circle.fill")
                  .font(.system(size: 10.5, weight: .bold))
                  .padding(.horizontal, 8)
                  .padding(.vertical, 4)
                  .background(accentColor)
                  .foregroundColor(isDark ? Color(red: 0.06, green: 0.10, blue: 0.09) : .white)
                  .clipShape(Capsule())
              }
              .buttonStyle(.plain)
              .accessibilityLabel(isZh ? (isFasting ? (isHant ? "結束本次斷食" : "结束本次断食") : (isHant ? "開始過午斷食" : "开始过午断食")) : (isFasting ? "End fasting session" : "Start fasting session"))
            }
          }
          #endif
        }
      }
      .padding(4)
      .widgetContainerBackground(isDark: isDark, isAccessory: false)

    default:
      VStack(alignment: .leading, spacing: 8) {
        HStack {
          Text(isZh ? (isHant ? "過午日晷" : "过午日晷") : "NoonFast")
            .font(.system(size: 12, weight: .bold))
            .foregroundColor(accentColor)
          Spacer()
          Text("🔥 \(safeStreak)")
            .font(.system(size: 11, weight: .bold))
            .foregroundColor(primaryInk)
            .monospacedDigit()
        }
        Spacer()
        if let start = liveTimerStartDate {
          Text(start, style: .timer)
            .font(.system(size: 22, weight: .heavy, design: .rounded))
            .monospacedDigit()
            .foregroundColor(accentColor)
        } else {
          Text(isFasting ? elapsedFormatted : countdownFormatted)
            .font(.system(size: 22, weight: .heavy, design: .rounded))
            .monospacedDigit()
            .foregroundColor(accentColor)
        }
        Text(isZh ? (entry.snapshot.stageTitleZh ?? (isHant ? "輕斷食" : "轻断食")) : (entry.snapshot.stageTitleEn ?? "Circadian"))
          .font(.system(size: 12, weight: .semibold))
          .foregroundColor(primaryInk)
          .lineLimit(1)
          .minimumScaleFactor(0.75)
        Text(isZh ? (entry.snapshot.solarTermSeal ?? (isHant ? "清靜自持" : "清静自持")) : (entry.snapshot.solarTermEn ?? "Mindful"))
          .font(.system(size: 10))
          .foregroundColor(secondaryInk)
          .lineLimit(1)
          .minimumScaleFactor(0.75)
      }
      .padding(2)
      .accessibilityElement(children: .combine)
      .accessibilityLabel(
        isZh
          ? "\(isHant ? "過午日晷" : "过午日晷")，\(isFasting ? elapsedFormatted : countdownFormatted)，\(entry.snapshot.stageTitleZh ?? (isHant ? "輕斷食" : "轻断食"))，\(isHant ? "連勝" : "连胜") \(safeStreak) 天"
          : "NoonFast, \(isFasting ? elapsedFormatted : countdownFormatted), \(entry.snapshot.stageTitleEn ?? "Circadian"), streak \(safeStreak)"
      )
      .widgetContainerBackground(isDark: isDark, isAccessory: false)
    }
  }
}

private extension View {
  @ViewBuilder
  func widgetContainerBackground(isDark: Bool, isAccessory: Bool = false) -> some View {
    if isAccessory {
      if #available(iOSApplicationExtension 17.0, *) {
        self.containerBackground(.clear, for: .widget)
      } else {
        self
      }
    } else {
      let bg = isDark ? Color(red: 0.08, green: 0.13, blue: 0.12) : Color(red: 0.97, green: 0.95, blue: 0.91)
      if #available(iOSApplicationExtension 17.0, *) {
        self.containerBackground(bg, for: .widget)
      } else {
        self.padding(10).background(bg)
      }
    }
  }
}

struct GuowuFastingWidget: Widget {
  let kind: String = "GuowuFastingWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: GuowuProvider()) { entry in
      GuowuFastingWidgetView(entry: entry)
    }
    .configurationDisplayName(isWidgetHantLocale() ? "過午不食 · 日晷節律" : (isWidgetZhLocale() ? "过午不食 · 日晷节律" : "NoonFast · Circadian Sundial"))
    .description(isWidgetHantLocale() ? "查看當前斷食時長、代謝階段、時辰節氣與連勝。" : (isWidgetZhLocale() ? "查看当前断食时长、代谢阶段、时辰节气与连胜。" : "Track live fasting duration, metabolic stage, seasonal rhythm, and streak."))
    .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
  }
}
