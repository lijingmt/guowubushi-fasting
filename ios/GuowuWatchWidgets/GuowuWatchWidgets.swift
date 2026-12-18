import SwiftUI
import WidgetKit

private func isChineseLocale() -> Bool {
  let lang = (Locale.preferredLanguages.first ?? "")
    .trimmingCharacters(in: .whitespacesAndNewlines)
    .lowercased()
    .replacingOccurrences(of: "_", with: "-")
  return lang == "zh" || lang.hasPrefix("zh-")
}

private func isTraditionalChineseLocale() -> Bool {
  let lang = (Locale.preferredLanguages.first ?? "")
    .trimmingCharacters(in: .whitespacesAndNewlines)
    .lowercased()
    .replacingOccurrences(of: "_", with: "-")
  guard lang == "zh" || lang.hasPrefix("zh-") else { return false }
  let parts = lang.split(separator: "-")
  if parts.contains("hans") { return false }
  return parts.contains("hant")
    || parts.contains("tw")
    || parts.contains("hk")
    || parts.contains("mo")
}

struct GuowuWatchTimelineEntry: TimelineEntry {
  let date: Date
  let shichenZh: String
  let shichenChar: String
  let shichenEn: String
  let hexagramZh: String
  let hexagramSymbol: String
  let fireCueZh: String
  let fireCueEn: String
  let isFasting: Bool
  let progress: Double
  let remainingText: String
}

struct GuowuWatchProvider: TimelineProvider {
  func placeholder(in context: Context) -> GuowuWatchTimelineEntry {
    makeEntry(for: Date())
  }

  func getSnapshot(in context: Context, completion: @escaping (GuowuWatchTimelineEntry) -> Void) {
    completion(makeEntry(for: Date()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<GuowuWatchTimelineEntry>) -> Void) {
    let now = Date()
    var entries: [GuowuWatchTimelineEntry] = []
    for offset in 0..<8 {
      if let d = Calendar.current.date(byAdding: .minute, value: offset * 15, to: now) {
        entries.append(makeEntry(for: d))
      }
    }
    if entries.isEmpty {
      entries.append(makeEntry(for: now))
    }
    let nextUpdate = Calendar.current.date(byAdding: .hour, value: 2, to: now) ?? now.addingTimeInterval(7200)
    completion(Timeline(entries: entries, policy: .after(nextUpdate)))
  }

  private func makeEntry(for date: Date) -> GuowuWatchTimelineEntry {
    let cal = Calendar.current
    let hour = cal.component(.hour, from: date)
    let shichens = [
      ("子时", "子", "Zi", "复卦", "䷗", "一阳初动", "First Yang"),
      ("丑时", "丑", "Chou", "临卦", "䷒", "深睡养阴", "Deep Rest"),
      ("寅时", "寅", "Yin", "泰卦", "䷊", "卯前舒气", "Dawn Breath"),
      ("卯时", "卯", "Mao", "大壮", "䷡", "沐浴调息", "Morning Calm"),
      ("辰时", "辰", "Chen", "夬卦", "䷪", "温养升清", "Rise & Nourish"),
      ("巳时", "巳", "Si", "乾卦", "䷀", "纯阳正餐", "Noon Meal"),
      ("午时", "午", "Wu", "姤卦", "䷫", "过午界限", "Noon Cutoff"),
      ("未时", "未", "Wei", "遁卦", "䷠", "降火敛神", "Settle Qi"),
      ("申时", "申", "Shen", "否卦", "䷋", "静坐良时", "Prime Zen Sit"),
      ("酉时", "酉", "You", "观卦", "䷓", "晚浴放空", "Evening Calm"),
      ("戌时", "戌", "Xu", "剥卦", "䷖", "安神入静", "Quiet Mind"),
      ("亥时", "亥", "Hai", "坤卦", "䷁", "归坤深眠", "Deep Sleep"),
    ]
    let shichensHant = [
      ("子時", "子", "Zi", "復卦", "䷗", "一陽初動", "First Yang"),
      ("丑時", "丑", "Chou", "臨卦", "䷒", "深睡養陰", "Deep Rest"),
      ("寅時", "寅", "Yin", "泰卦", "䷊", "卯前舒氣", "Dawn Breath"),
      ("卯時", "卯", "Mao", "大壯", "䷡", "沐浴調息", "Morning Calm"),
      ("辰時", "辰", "Chen", "夬卦", "䷪", "溫養升清", "Rise & Nourish"),
      ("巳時", "巳", "Si", "乾卦", "䷀", "純陽正餐", "Noon Meal"),
      ("午時", "午", "Wu", "姤卦", "䷫", "過午界限", "Noon Cutoff"),
      ("未時", "未", "Wei", "遁卦", "䷠", "降火斂神", "Settle Qi"),
      ("申時", "申", "Shen", "否卦", "䷋", "靜坐良時", "Prime Zen Sit"),
      ("酉時", "酉", "You", "觀卦", "䷓", "晚浴放空", "Evening Calm"),
      ("戌時", "戌", "Xu", "剝卦", "䷖", "安神入靜", "Quiet Mind"),
      ("亥時", "亥", "Hai", "坤卦", "䷁", "歸坤深眠", "Deep Sleep"),
    ]
    let isHant = isTraditionalChineseLocale()
    let table = isHant ? shichensHant : shichens
    let idx = (hour == 23 || hour == 0) ? 0 : (hour + 1) / 2
    let item = table[min(11, max(0, idx))]

    let cutoff = 13
    let eatStart = 5
    let isFasting = hour >= cutoff || hour < eatStart
    let progress: Double
    let remHours: Int
    let remMins: Int
    if isFasting {
      let startToday = cal.date(bySettingHour: cutoff, minute: 0, second: 0, of: date) ?? date
      let start = hour >= cutoff ? startToday : (cal.date(byAdding: .day, value: -1, to: startToday) ?? date)
      let end = cal.date(byAdding: .hour, value: 16, to: start) ?? date
      let total = max(1.0, end.timeIntervalSince(start))
      let elapsed = max(0.0, date.timeIntervalSince(start))
      let rawRem = max(0.0, end.timeIntervalSince(date))
      let rem = rawRem.isFinite ? Int(min(rawRem, 86400.0 * 7)) : 0
      let rawProgress = elapsed / total
      progress = rawProgress.isFinite ? min(1.0, max(0.0, rawProgress)) : 0.0
      remHours = rem / 3600
      remMins = (rem % 3600) / 60
    } else {
      let start = cal.date(bySettingHour: eatStart, minute: 0, second: 0, of: date) ?? date
      let end = cal.date(bySettingHour: cutoff, minute: 0, second: 0, of: date) ?? date
      let total = max(1.0, end.timeIntervalSince(start))
      let elapsed = max(0.0, date.timeIntervalSince(start))
      let rawRem = max(0.0, end.timeIntervalSince(date))
      let rem = rawRem.isFinite ? Int(min(rawRem, 86400.0 * 7)) : 0
      let rawProgress = elapsed / total
      progress = rawProgress.isFinite ? min(1.0, max(0.0, rawProgress)) : 0.0
      remHours = rem / 3600
      remMins = (rem % 3600) / 60
    }

    let isZh = isChineseLocale()
    let remText = isZh
      ? String(format: "%dh%02dm", remHours, remMins)
      : String(format: "%dh %02dm", remHours, remMins)

    return GuowuWatchTimelineEntry(
      date: date,
      shichenZh: item.0,
      shichenChar: item.1,
      shichenEn: item.2,
      hexagramZh: item.3,
      hexagramSymbol: item.4,
      fireCueZh: item.5,
      fireCueEn: item.6,
      isFasting: isFasting,
      progress: progress,
      remainingText: remText
    )
  }
}

private struct WatchComplicationLocalizedCopy {
  let sitShort: String
  let fasting: String
  let eating: String
  let fastingLower: String
  let eatingWindow: String
  let remainingWord: String

  static func current() -> WatchComplicationLocalizedCopy {
    let raw = (Locale.preferredLanguages.first ?? "")
      .trimmingCharacters(in: .whitespacesAndNewlines)
      .lowercased()
      .replacingOccurrences(of: "_", with: "-")
    let base = raw.split(separator: "-").first.map(String.init) ?? raw
    switch base {
    case "ja":
      return WatchComplicationLocalizedCopy(
        sitShort: "静坐",
        fasting: "断食",
        eating: "食事",
        fastingLower: "断食",
        eatingWindow: "食事時間",
        remainingWord: "残り"
      )
    case "ko":
      return WatchComplicationLocalizedCopy(
        sitShort: "명상",
        fasting: "단식",
        eating: "식사",
        fastingLower: "단식",
        eatingWindow: "식사 시간",
        remainingWord: "남음"
      )
    case "es":
      return WatchComplicationLocalizedCopy(
        sitShort: "Meditar",
        fasting: "Ayuno",
        eating: "Comiendo",
        fastingLower: "ayuno",
        eatingWindow: "ventana",
        remainingWord: "restantes"
      )
    case "fr":
      return WatchComplicationLocalizedCopy(
        sitShort: "Zen",
        fasting: "Jeûne",
        eating: "Repas",
        fastingLower: "jeûne",
        eatingWindow: "fenêtre",
        remainingWord: "restant"
      )
    case "de":
      return WatchComplicationLocalizedCopy(
        sitShort: "Zen",
        fasting: "Fasten",
        eating: "Essen",
        fastingLower: "Fasten",
        eatingWindow: "Essfenster",
        remainingWord: "übrig"
      )
    case "pt":
      return WatchComplicationLocalizedCopy(
        sitShort: "Zen",
        fasting: "Jejum",
        eating: "Comer",
        fastingLower: "jejum",
        eatingWindow: "janela",
        remainingWord: "restantes"
      )
    case "it":
      return WatchComplicationLocalizedCopy(
        sitShort: "Zen",
        fasting: "Digiuno",
        eating: "Pasto",
        fastingLower: "digiuno",
        eatingWindow: "finestra",
        remainingWord: "rimasti"
      )
    case "ru":
      return WatchComplicationLocalizedCopy(
        sitShort: "Дзэн",
        fasting: "Пост",
        eating: "Еда",
        fastingLower: "пост",
        eatingWindow: "окно еды",
        remainingWord: "осталось"
      )
    case "ar":
      return WatchComplicationLocalizedCopy(
        sitShort: "تأمل",
        fasting: "صيام",
        eating: "أكل",
        fastingLower: "صيام",
        eatingWindow: "نافذة الأكل",
        remainingWord: "متبقي"
      )
    case "hi":
      return WatchComplicationLocalizedCopy(
        sitShort: "ध्यान",
        fasting: "उपवास",
        eating: "भोजन",
        fastingLower: "उपवास",
        eatingWindow: "भोजन समय",
        remainingWord: "शेष"
      )
    case "th":
      return WatchComplicationLocalizedCopy(
        sitShort: "สมาธิ",
        fasting: "อดอาหาร",
        eating: "รับประทาน",
        fastingLower: "อดอาหาร",
        eatingWindow: "ช่วงทาน",
        remainingWord: "เหลือ"
      )
    case "vi":
      return WatchComplicationLocalizedCopy(
        sitShort: "Thiền",
        fasting: "Nhịn ăn",
        eating: "Ăn uống",
        fastingLower: "nhịn ăn",
        eatingWindow: "khung ăn",
        remainingWord: "còn"
      )
    case "id", "in":
      return WatchComplicationLocalizedCopy(
        sitShort: "Zen",
        fasting: "Puasa",
        eating: "Makan",
        fastingLower: "puasa",
        eatingWindow: "jendela makan",
        remainingWord: "tersisa"
      )
    default:
      return WatchComplicationLocalizedCopy(
        sitShort: "Sit",
        fasting: "Fasting",
        eating: "Eating",
        fastingLower: "fasting",
        eatingWindow: "eating window",
        remainingWord: "remaining"
      )
    }
  }
}

struct GuowuWatchWidgetEntryView: View {
  @Environment(\.widgetFamily) var family
  let entry: GuowuWatchTimelineEntry

  private var l10n: WatchComplicationLocalizedCopy {
    WatchComplicationLocalizedCopy.current()
  }

  private var isZh: Bool {
    isChineseLocale()
  }

  private var isHant: Bool {
    isTraditionalChineseLocale()
  }

  private var accent: Color {
    entry.isFasting
      ? Color(red: 0.27, green: 0.78, blue: 0.58)
      : Color(red: 0.92, green: 0.72, blue: 0.29)
  }

  var body: some View {
    Group {
      switch family {
      case .accessoryCircular:
        Gauge(value: entry.progress) {
          Text(isZh ? entry.shichenChar : entry.shichenEn)
            .lineLimit(1)
            .minimumScaleFactor(0.6)
        } currentValueLabel: {
          Text(isZh ? entry.shichenChar : entry.shichenEn)
            .font(.system(size: 16, weight: .bold))
            .foregroundColor(accent)
            .lineLimit(1)
            .minimumScaleFactor(0.6)
        }
        .gaugeStyle(.accessoryCircularCapacity)
        .tint(accent)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(
          isZh
            ? "\(entry.shichenZh)，\(entry.hexagramZh)，\(entry.isFasting ? (isHant ? "過午修行中，餘" : "过午修行中，余") + " \(entry.remainingText)" : (isHant ? "進食期" : "进食期") + "，\(entry.remainingText)")"
            : "\(entry.shichenEn), \(entry.fireCueEn), \(entry.isFasting ? "\(l10n.fastingLower) \(entry.remainingText) \(l10n.remainingWord)" : "\(l10n.eatingWindow) \(entry.remainingText)")"
        )

      case .accessoryRectangular:
        VStack(alignment: .leading, spacing: 2) {
          HStack(spacing: 4) {
            Text(entry.hexagramSymbol)
            Text(isZh ? "\(entry.shichenZh)·\(entry.hexagramZh)" : "\(entry.shichenEn) · \(l10n.sitShort)")
              .font(.caption.weight(.bold))
              .foregroundColor(accent)
          }
          Text(isZh ? entry.fireCueZh : entry.fireCueEn)
            .font(.caption2)
            .foregroundColor(.secondary)
          Text(isZh
            ? (entry.isFasting ? "\(isHant ? "過午修行中" : "过午修行中") · \(isHant ? "餘" : "余") \(entry.remainingText)" : "\(isHant ? "進食期" : "进食期") · \(entry.remainingText)")
            : (entry.isFasting ? "\(l10n.fasting) · \(entry.remainingText)" : "\(l10n.eating) · \(entry.remainingText)"))
            .font(.caption2.monospacedDigit())
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel(
          isZh
            ? "\(entry.shichenZh)，\(entry.hexagramZh)，\(entry.fireCueZh)，\(entry.isFasting ? (isHant ? "過午修行中，餘" : "过午修行中，余") + " \(entry.remainingText)" : (isHant ? "進食期" : "进食期") + "，\(entry.remainingText)")"
            : "\(entry.shichenEn), \(entry.fireCueEn), \(entry.isFasting ? "\(l10n.fasting) \(entry.remainingText)" : "\(l10n.eating) \(entry.remainingText)")"
        )

      case .accessoryInline:
        Text(isZh
          ? "\(entry.shichenZh)·\(entry.hexagramZh) \(entry.isFasting ? (isHant ? "斷食中" : "断食中") : (isHant ? "進食" : "进食"))"
          : "\(entry.shichenEn) · \(entry.isFasting ? l10n.fasting : l10n.eating) \(entry.remainingText)")
          .monospacedDigit()
          .accessibilityLabel(
            isZh
              ? "\(entry.shichenZh)，\(entry.hexagramZh)，\(entry.isFasting ? (isHant ? "過午斷食中" : "过午断食中") : (isHant ? "進食期" : "进食期"))"
              : "\(entry.shichenEn), \(entry.isFasting ? l10n.fasting : l10n.eating) \(entry.remainingText)"
          )

      case .accessoryCorner:
        Text(isZh ? entry.shichenChar : entry.shichenEn)
          .font(.system(size: 20, weight: .bold))
          .foregroundColor(accent)
          .lineLimit(1)
          .minimumScaleFactor(0.6)
          .widgetLabel {
            Text(isZh ? "\(entry.hexagramZh) \(entry.remainingText)" : entry.remainingText)
              .monospacedDigit()
          }
          .accessibilityElement(children: .combine)
          .accessibilityLabel(
            isZh
              ? "\(entry.shichenZh)，\(entry.hexagramZh)，\(entry.isFasting ? (isHant ? "餘" : "余") : "") \(entry.remainingText)"
              : "\(entry.shichenEn), \(entry.isFasting ? l10n.fastingLower : l10n.eating.lowercased()) \(entry.remainingText)"
          )

      default:
        Text(isZh ? entry.shichenZh : entry.shichenEn)
      }
    }
    .containerBackground(.black, for: .widget)
    .widgetURL(URL(string: "guowuwatch://meditate"))
  }
}

@main
struct GuowuWatchWidget: Widget {
  let kind: String = "GuowuWatchComplication"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: GuowuWatchProvider()) { entry in
      GuowuWatchWidgetEntryView(entry: entry)
    }
    .configurationDisplayName(isTraditionalChineseLocale() ? "過午時辰 · 參同契" : (isChineseLocale() ? "过午时辰 · 参同契" : "NoonFast · Fire Clock"))
    .description(isTraditionalChineseLocale() ? "抬腕直看十二時辰火候與過午斷食進度，輕點起坐。" : (isChineseLocale() ? "抬腕直看十二时辰火候与过午断食进度，轻点起坐。" : "Glance at the 12-hour circadian rhythm and fasting progress; tap to meditate."))
    .supportedFamilies([
      .accessoryCircular,
      .accessoryRectangular,
      .accessoryInline,
      .accessoryCorner,
    ])
  }
}
