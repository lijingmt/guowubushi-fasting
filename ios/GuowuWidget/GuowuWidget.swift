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

private func resolvedWidgetDeviceLocale() -> String {
  if isWidgetHantLocale() { return "zh-Hant" }
  if isWidgetZhLocale() { return "zh" }
  let norm = widgetPreferredLangNormalized()
  let base = norm.split(separator: "-").first.map(String.init) ?? "en"
  if base == "in" { return "id" }
  if ["ja", "ko", "es", "fr", "de", "pt", "it", "ru", "ar", "hi", "th", "vi", "id"].contains(base) {
    return base
  }
  return "en"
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
      language: resolvedWidgetDeviceLocale(),
      themeSkin: "bamboo"
    )
  }
}

private struct WidgetLocalizedCopy {
  let fastingActive: String
  let nourishWindow: String
  let fastShort: String
  let eatShort: String
  let fastedRing: String
  let windowRing: String
  let endBtn: String
  let startBtn: String
  let waterA11y: String
  let endFastA11y: String
  let startFastA11y: String
  let streakWord: String
  let galleryTitle: String
  let galleryDesc: String

  static func forLanguage(_ normalizedLang: String) -> WidgetLocalizedCopy {
    let base = normalizedLang.split(separator: "-").first.map(String.init) ?? normalizedLang
    switch base {
    case "ja":
      return WidgetLocalizedCopy(
        fastingActive: "断食中",
        nourishWindow: "食事タイム",
        fastShort: "断食",
        eatShort: "食事",
        fastedRing: "経過",
        windowRing: "残り",
        endBtn: "終了",
        startBtn: "開始",
        waterA11y: "白湯 250ml を記録",
        endFastA11y: "今回の断食を終了",
        startFastA11y: "断食セッションを開始",
        streakWord: "連続",
        galleryTitle: "NoonFast · 日時計リズム",
        galleryDesc: "断食時間・代謝ステージ・時辰節気・連続日数をチェック。"
      )
    case "ko":
      return WidgetLocalizedCopy(
        fastingActive: "단식 진행 중",
        nourishWindow: "식사 시간",
        fastShort: "단식",
        eatShort: "식사",
        fastedRing: "경과",
        windowRing: "남음",
        endBtn: "종료",
        startBtn: "시작",
        waterA11y: "물 250ml 기록",
        endFastA11y: "단식 세션 종료",
        startFastA11y: "단식 세션 시작",
        streakWord: "연속",
        galleryTitle: "NoonFast · 일구 리듬",
        galleryDesc: "단식 시간, 대사 단계, 시진·절기 및 연속 기록을 확인하세요."
      )
    case "es":
      return WidgetLocalizedCopy(
        fastingActive: "Ayuno activo",
        nourishWindow: "Ventana",
        fastShort: "Ayuno",
        eatShort: "Comer",
        fastedRing: "Ayunado",
        windowRing: "Ventana",
        endBtn: "Fin",
        startBtn: "Iniciar",
        waterA11y: "Registrar 250 ml de agua tibia",
        endFastA11y: "Finalizar sesión de ayuno",
        startFastA11y: "Iniciar sesión de ayuno",
        streakWord: "racha",
        galleryTitle: "NoonFast · Reloj Solar",
        galleryDesc: "Sigue tu duración de ayuno, fase metabólica, ritmo estacional y racha."
      )
    case "fr":
      return WidgetLocalizedCopy(
        fastingActive: "Jeûne actif",
        nourishWindow: "Fenêtre",
        fastShort: "Jeûne",
        eatShort: "Repas",
        fastedRing: "Écoulé",
        windowRing: "Fenêtre",
        endBtn: "Fin",
        startBtn: "Début",
        waterA11y: "Noter 250 ml d’eau tiède",
        endFastA11y: "Terminer le jeûne",
        startFastA11y: "Démarrer le jeûne",
        streakWord: "série",
        galleryTitle: "NoonFast · Cadran Solaire",
        galleryDesc: "Suivez la durée du jeûne, la phase métabolique, le rythme saisonnier et votre série."
      )
    case "de":
      return WidgetLocalizedCopy(
        fastingActive: "Fasten aktiv",
        nourishWindow: "Essfenster",
        fastShort: "Fasten",
        eatShort: "Essen",
        fastedRing: "Vergangen",
        windowRing: "Fenster",
        endBtn: "Ende",
        startBtn: "Start",
        waterA11y: "250 ml warmes Wasser erfassen",
        endFastA11y: "Fasten beenden",
        startFastA11y: "Fasten starten",
        streakWord: "Serie",
        galleryTitle: "NoonFast · Sonnen-Rhythmus",
        galleryDesc: "Verfolge Fastenzeit, Stoffwechselphase, Saisonrhythmus und Serie."
      )
    case "pt":
      return WidgetLocalizedCopy(
        fastingActive: "Jejum ativo",
        nourishWindow: "Janela",
        fastShort: "Jejum",
        eatShort: "Comer",
        fastedRing: "Jejum",
        windowRing: "Janela",
        endBtn: "Fim",
        startBtn: "Iniciar",
        waterA11y: "Registrar 250 ml de água morna",
        endFastA11y: "Encerrar jejum",
        startFastA11y: "Iniciar jejum",
        streakWord: "sequência",
        galleryTitle: "NoonFast · Relógio Solar",
        galleryDesc: "Acompanhe duração do jejum, fase metabólica, ritmo sazonal e sequência."
      )
    case "it":
      return WidgetLocalizedCopy(
        fastingActive: "Digiuno attivo",
        nourishWindow: "Finestra",
        fastShort: "Digiuno",
        eatShort: "Pasto",
        fastedRing: "Digiuno",
        windowRing: "Finestra",
        endBtn: "Fine",
        startBtn: "Avvia",
        waterA11y: "Registra 250 ml di acqua tiepida",
        endFastA11y: "Termina il digiuno",
        startFastA11y: "Avvia il digiuno",
        streakWord: "serie",
        galleryTitle: "NoonFast · Meridiana",
        galleryDesc: "Monitora durata del digiuno, fase metabolica, ritmo stagionale e serie."
      )
    case "ru":
      return WidgetLocalizedCopy(
        fastingActive: "Пост активен",
        nourishWindow: "Окно еды",
        fastShort: "Пост",
        eatShort: "Еда",
        fastedRing: "Прошло",
        windowRing: "Окно",
        endBtn: "Стоп",
        startBtn: "Старт",
        waterA11y: "Записать 250 мл тёплой воды",
        endFastA11y: "Завершить пост",
        startFastA11y: "Начать пост",
        streakWord: "серия",
        galleryTitle: "NoonFast · Солнечные часы",
        galleryDesc: "Отслеживайте время поста, фазу метаболизма, сезонный ритм и серию."
      )
    case "ar":
      return WidgetLocalizedCopy(
        fastingActive: "الصيام نشط",
        nourishWindow: "نافذة الأكل",
        fastShort: "صيام",
        eatShort: "أكل",
        fastedRing: "مضى",
        windowRing: "النافذة",
        endBtn: "إنهاء",
        startBtn: "بدء",
        waterA11y: "تسجيل 250 مل من الماء الدافئ",
        endFastA11y: "إنهاء جلسة الصيام",
        startFastA11y: "بدء جلسة الصيام",
        streakWord: "سلسلة",
        galleryTitle: "NoonFast · الساعة الشمسية",
        galleryDesc: "تابع مدة الصيام والمرحلة الأيضية والإيقاع الموسمي وسلسلتك."
      )
    case "hi":
      return WidgetLocalizedCopy(
        fastingActive: "उपवास सक्रिय",
        nourishWindow: "भोजन समय",
        fastShort: "उपवास",
        eatShort: "भोजन",
        fastedRing: "बीता",
        windowRing: "समय",
        endBtn: "पूर्ण",
        startBtn: "शुरू",
        waterA11y: "250 मि.ली. गुनगुना पानी दर्ज करें",
        endFastA11y: "उपवास सत्र समाप्त करें",
        startFastA11y: "उपवास सत्र शुरू करें",
        streakWord: "क्रम",
        galleryTitle: "NoonFast · सूर्य घड़ी",
        galleryDesc: "उपवास अवधि, चयापचय चरण, मौसमी लय और क्रम ट्रैक करें।"
      )
    case "th":
      return WidgetLocalizedCopy(
        fastingActive: "กำลังอดอาหาร",
        nourishWindow: "ช่วงรับประทาน",
        fastShort: "อด",
        eatShort: "ทาน",
        fastedRing: "ผ่านมา",
        windowRing: "ช่วงทาน",
        endBtn: "จบ",
        startBtn: "เริ่ม",
        waterA11y: "บันทึกน้ำอุ่น 250 มล.",
        endFastA11y: "สิ้นสุดช่วงอดอาหาร",
        startFastA11y: "เริ่มช่วงอดอาหาร",
        streakWord: "ต่อเนื่อง",
        galleryTitle: "NoonFast · นาฬิกาแดด",
        galleryDesc: "ติดตามเวลาอดอาหาร ระยะเผาผลาญ จังหวะฤดูกาล และสถิติต่อเนื่อง"
      )
    case "vi":
      return WidgetLocalizedCopy(
        fastingActive: "Đang nhịn ăn",
        nourishWindow: "Khung ăn",
        fastShort: "Nhịn",
        eatShort: "Ăn",
        fastedRing: "Đã nhịn",
        windowRing: "Khung",
        endBtn: "Xong",
        startBtn: "Bắt đầu",
        waterA11y: "Ghi 250 ml nước ấm",
        endFastA11y: "Kết thúc phiên nhịn ăn",
        startFastA11y: "Bắt đầu phiên nhịn ăn",
        streakWord: "chuỗi",
        galleryTitle: "NoonFast · Đồng Hồ Mặt Trời",
        galleryDesc: "Theo dõi thời gian nhịn ăn, giai đoạn chuyển hóa, nhịp mùa và chuỗi ngày."
      )
    case "id", "in":
      return WidgetLocalizedCopy(
        fastingActive: "Puasa Aktif",
        nourishWindow: "Jendela Makan",
        fastShort: "Puasa",
        eatShort: "Makan",
        fastedRing: "Berpuasa",
        windowRing: "Jendela",
        endBtn: "Selesai",
        startBtn: "Mulai",
        waterA11y: "Catat 250 ml air hangat",
        endFastA11y: "Akhiri sesi puasa",
        startFastA11y: "Mulai sesi puasa",
        streakWord: "beruntun",
        galleryTitle: "NoonFast · Jam Surya",
        galleryDesc: "Pantau durasi puasa, fase metabolik, ritme musiman, dan beruntun."
      )
    default:
      return WidgetLocalizedCopy(
        fastingActive: "NoonFast Active",
        nourishWindow: "Nourish Window",
        fastShort: "Fast",
        eatShort: "Eat",
        fastedRing: "Fasted",
        windowRing: "Window",
        endBtn: "End",
        startBtn: "Start",
        waterA11y: "Log 250ml warm water",
        endFastA11y: "End fasting session",
        startFastA11y: "Start fasting session",
        streakWord: "streak",
        galleryTitle: "NoonFast · Circadian Sundial",
        galleryDesc: "Track live fasting duration, metabolic stage, seasonal rhythm, and streak."
      )
    }
  }
}

struct GuowuFastingWidgetView: View {
  @Environment(\.widgetFamily) var family
  @Environment(\.colorScheme) var colorScheme
  var entry: GuowuProvider.Entry

  private var l10n: WidgetLocalizedCopy {
    WidgetLocalizedCopy.forLanguage(normalizedLanguage)
  }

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
          : "\(isFasting ? l10n.fastingActive : l10n.nourishWindow), \(isFasting ? elapsedFormatted : countdownFormatted), \(Int(progressRatio * 100))%"
      )
      .widgetContainerBackground(isDark: isDark, isAccessory: true)

    case .accessoryRectangular:
      VStack(alignment: .leading, spacing: 2) {
        HStack {
          Text(isZh ? (isFasting ? (isHant ? "過午修整中" : "过午修整中") : (isHant ? "早午進食窗" : "早午进食窗")) : (isFasting ? l10n.fastingActive : l10n.nourishWindow))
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
          : "\(isFasting ? l10n.fastingActive : l10n.nourishWindow), \(entry.snapshot.stageTitleEn ?? "Circadian Rhythm"), \(l10n.streakWord) \(safeStreak)"
      )
      .widgetContainerBackground(isDark: isDark, isAccessory: true)

    case .accessoryInline:
      Text(
        isZh
          ? "\(isFasting ? (isHant ? "過午修整" : "过午修整") : (isHant ? "進食窗" : "进食窗")) \(isFasting ? elapsedFormatted : countdownFormatted) · 🔥\(safeStreak)"
          : "\(isFasting ? l10n.fastShort : l10n.eatShort) \(isFasting ? elapsedFormatted : countdownFormatted) · 🔥\(safeStreak)"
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
            Text(isZh ? (isFasting ? (isHant ? "斷食已過" : "断食已过") : "距止食") : (isFasting ? l10n.fastedRing : l10n.windowRing))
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
            : "\(isFasting ? l10n.fastedRing : l10n.nourishWindow) \(isFasting ? elapsedFormatted : countdownFormatted), \(Int(progressRatio * 100))%"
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
              .accessibilityLabel(isZh ? (isHant ? "記錄 250 毫升溫水" : "记录 250 毫升温水") : l10n.waterA11y)

              Button(intent: GuowuToggleFastIntent()) {
                Label(isZh ? (isFasting ? "收窗" : (isHant ? "起斷" : "起断")) : (isFasting ? l10n.endBtn : l10n.startBtn), systemImage: isFasting ? "checkmark.circle.fill" : "play.circle.fill")
                  .font(.system(size: 10.5, weight: .bold))
                  .padding(.horizontal, 8)
                  .padding(.vertical, 4)
                  .background(accentColor)
                  .foregroundColor(isDark ? Color(red: 0.06, green: 0.10, blue: 0.09) : .white)
                  .clipShape(Capsule())
              }
              .buttonStyle(.plain)
              .accessibilityLabel(isZh ? (isFasting ? (isHant ? "結束本次斷食" : "结束本次断食") : (isHant ? "開始過午斷食" : "开始过午断食")) : (isFasting ? l10n.endFastA11y : l10n.startFastA11y))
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
          : "NoonFast, \(isFasting ? elapsedFormatted : countdownFormatted), \(entry.snapshot.stageTitleEn ?? "Circadian"), \(l10n.streakWord) \(safeStreak)"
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
    let galleryL10n = WidgetLocalizedCopy.forLanguage(resolvedWidgetDeviceLocale())
    return StaticConfiguration(kind: kind, provider: GuowuProvider()) { entry in
      GuowuFastingWidgetView(entry: entry)
    }
    .configurationDisplayName(isWidgetHantLocale() ? "過午不食 · 日晷節律" : (isWidgetZhLocale() ? "过午不食 · 日晷节律" : galleryL10n.galleryTitle))
    .description(isWidgetHantLocale() ? "查看當前斷食時長、代謝階段、時辰節氣與連勝。" : (isWidgetZhLocale() ? "查看当前断食时长、代谢阶段、时辰节气与连胜。" : galleryL10n.galleryDesc))
    .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
  }
}
