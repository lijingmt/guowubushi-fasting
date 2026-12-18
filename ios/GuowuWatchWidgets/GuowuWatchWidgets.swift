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
    let safeIdx = min(11, max(0, idx))
    let compL10n = WatchComplicationLocalizedCopy.current()
    let localizedCue = safeIdx < compL10n.fireCues.count ? compL10n.fireCues[safeIdx] : item.6

    return GuowuWatchTimelineEntry(
      date: date,
      shichenZh: item.0,
      shichenChar: item.1,
      shichenEn: item.2,
      hexagramZh: item.3,
      hexagramSymbol: item.4,
      fireCueZh: item.5,
      fireCueEn: localizedCue,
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
  let galleryTitle: String
  let galleryDesc: String
  let fireCues: [String]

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
        remainingWord: "残り",
        galleryTitle: "NoonFast · 火候時計",
        galleryDesc: "12時辰のリズムと断食の進捗を手首で確認し、タップで静坐へ。",
        fireCues: ["一陽の萌し", "深い安息", "夜明けの息", "朝の静けさ", "昇陽の滋養", "正午の食事", "過午の境界", "火を鎮める", "静坐の佳時", "夕の安らぎ", "心を鎮める", "深い眠り"]
      )
    case "ko":
      return WatchComplicationLocalizedCopy(
        sitShort: "명상",
        fasting: "단식",
        eating: "식사",
        fastingLower: "단식",
        eatingWindow: "식사 시간",
        remainingWord: "남음",
        galleryTitle: "NoonFast · 화후 시계",
        galleryDesc: "12시진 리듬과 단식 진행을 확인하고 탭하여 명상을 시작하세요.",
        fireCues: ["일양의 시동", "깊은 안식", "새벽 호흡", "아침 평온", "상승과 자양", "정오 식사", "과오 경계", "기운 가라앉힘", "명상 최적기", "저녁 고요", "마음 안주", "깊은 숙면"]
      )
    case "es":
      return WatchComplicationLocalizedCopy(
        sitShort: "Meditar",
        fasting: "Ayuno",
        eating: "Comiendo",
        fastingLower: "ayuno",
        eatingWindow: "ventana",
        remainingWord: "restantes",
        galleryTitle: "NoonFast · Reloj del Fuego",
        galleryDesc: "Consulta el ritmo de 12 horas y el ayuno; toca para meditar.",
        fireCues: ["Primer Yang", "Reposo Profundo", "Aliento del Alba", "Calma Matinal", "Nutrir y Elevar", "Comida del Día", "Límite Meridiano", "Asentar el Qi", "Hora de Meditar", "Calma Vespertina", "Mente Quieta", "Sueño Profundo"]
      )
    case "fr":
      return WatchComplicationLocalizedCopy(
        sitShort: "Zen",
        fasting: "Jeûne",
        eating: "Repas",
        fastingLower: "jeûne",
        eatingWindow: "fenêtre",
        remainingWord: "restant",
        galleryTitle: "NoonFast · Horloge du Feu",
        galleryDesc: "Consultez le rythme des 12 heures et le jeûne ; touchez pour méditer.",
        fireCues: ["Premier Yang", "Repos Profond", "Souffle d’Aube", "Calme Matinal", "Nourrir l’Élan", "Repas de Midi", "Seuil de Midi", "Apaiser le Feu", "Heure de Méditer", "Soir Serein", "Esprit Calme", "Sommeil Profond"]
      )
    case "de":
      return WatchComplicationLocalizedCopy(
        sitShort: "Zen",
        fasting: "Fasten",
        eating: "Essen",
        fastingLower: "Fasten",
        eatingWindow: "Essfenster",
        remainingWord: "übrig",
        galleryTitle: "NoonFast · Feueruhr",
        galleryDesc: "Sieh den 12-Stunden-Rhythmus und Fastenfortschritt; tippe zum Sitzen.",
        fireCues: ["Erstes Yang", "Tiefe Ruhe", "Morgenatem", "Frühe Stille", "Nähren & Heben", "Mittagsmahl", "Mittagsgrenze", "Qi sammeln", "Beste Sitzzeit", "Abendruhe", "Stiller Geist", "Tiefer Schlaf"]
      )
    case "pt":
      return WatchComplicationLocalizedCopy(
        sitShort: "Zen",
        fasting: "Jejum",
        eating: "Comer",
        fastingLower: "jejum",
        eatingWindow: "janela",
        remainingWord: "restantes",
        galleryTitle: "NoonFast · Relógio do Fogo",
        galleryDesc: "Veja o ritmo de 12 horas e o jejum; toque para meditar.",
        fireCues: ["Primeiro Yang", "Repouso Fundo", "Sopro da Alva", "Calma da Manhã", "Nutrir e Elevar", "Refeição Plena", "Corte do Meio-Dia", "Assentar o Qi", "Hora de Sentar", "Calma da Tarde", "Mente Serena", "Sono Profundo"]
      )
    case "it":
      return WatchComplicationLocalizedCopy(
        sitShort: "Zen",
        fasting: "Digiuno",
        eating: "Pasto",
        fastingLower: "digiuno",
        eatingWindow: "finestra",
        remainingWord: "rimasti",
        galleryTitle: "NoonFast · Orologio del Fuoco",
        galleryDesc: "Osserva il ritmo di 12 ore e il digiuno; tocca per meditare.",
        fireCues: ["Primo Yang", "Riposo Profondo", "Respiro d’Alba", "Calma Mattutina", "Nutri e Sali", "Pasto di Mezzo", "Soglia Meridiana", "Placare il Qi", "Ora di Meditare", "Quiete Serale", "Mente Calma", "Sonno Profondo"]
      )
    case "ru":
      return WatchComplicationLocalizedCopy(
        sitShort: "Дзэн",
        fasting: "Пост",
        eating: "Еда",
        fastingLower: "пост",
        eatingWindow: "окно еды",
        remainingWord: "осталось",
        galleryTitle: "NoonFast · Часы Огня",
        galleryDesc: "Следите за 12-часовым ритмом и прогрессом поста; коснитесь для сидения.",
        fireCues: ["Первый Ян", "Глубокий покой", "Утренний вдох", "Тишина утра", "Питание Ци", "Полдень · еда", "Порог полудня", "Усмирение Ци", "Лучший час дзэн", "Вечерний покой", "Тихий ум", "Глубокий сон"]
      )
    case "ar":
      return WatchComplicationLocalizedCopy(
        sitShort: "تأمل",
        fasting: "صيام",
        eating: "أكل",
        fastingLower: "صيام",
        eatingWindow: "نافذة الأكل",
        remainingWord: "متبقي",
        galleryTitle: "NoonFast · ساعة النار",
        galleryDesc: "تصفح الإيقاع اليومي وتقدم الصيام؛ انقر للتأمل.",
        fireCues: ["بداية اليانغ", "راحة عميقة", "نَفَس الفجر", "هدوء الصباح", "تغذية وارتقاء", "وجبة الظهيرة", "حدّ الظهيرة", "تهدئة الطاقة", "وقت التأمل المثالي", "سكينة المساء", "ذهن هادئ", "نوم عميق"]
      )
    case "hi":
      return WatchComplicationLocalizedCopy(
        sitShort: "ध्यान",
        fasting: "उपवास",
        eating: "भोजन",
        fastingLower: "उपवास",
        eatingWindow: "भोजन समय",
        remainingWord: "शेष",
        galleryTitle: "NoonFast · अग्नि चक्र",
        galleryDesc: "12-होरा लय और उपवास प्रगति देखें; ध्यान हेतु टैप करें।",
        fireCues: ["प्रथम यांग", "गहन विश्राम", "भोर की श्वास", "प्रातः शांति", "पोषण व उत्थान", "मध्याह्न भोजन", "दोपहर सीमा", "प्राण संतुलन", "उत्तम ध्यान बेला", "संध्या शांति", "स्थिर मन", "गहरी निद्रा"]
      )
    case "th":
      return WatchComplicationLocalizedCopy(
        sitShort: "สมาธิ",
        fasting: "อดอาหาร",
        eating: "รับประทาน",
        fastingLower: "อดอาหาร",
        eatingWindow: "ช่วงทาน",
        remainingWord: "เหลือ",
        galleryTitle: "NoonFast · นาฬิกาธาตุไฟ",
        galleryDesc: "ดูจังหวะ 12 ชั่วยามและความคืบหน้าการอดอาหาร แตะเพื่อนั่งสมาธิ",
        fireCues: ["หยางแรกเริ่ม", "พักลึกบำรุงหยิน", "ลมหายใจรุ่งสาง", "สงบยามเช้า", "อุ่นบำรุงชี่", "มื้อเที่ยงบริบูรณ์", "ขอบเขตหลังเที่ยง", "สงบไฟรวมจิต", "ยามเอกแห่งสมาธิ", "ปล่อยวางยามเย็น", "จิตนิ่งสงบ", "หลับลึกคืนหยิน"]
      )
    case "vi":
      return WatchComplicationLocalizedCopy(
        sitShort: "Thiền",
        fasting: "Nhịn ăn",
        eating: "Ăn uống",
        fastingLower: "nhịn ăn",
        eatingWindow: "khung ăn",
        remainingWord: "còn",
        galleryTitle: "NoonFast · Hỏa Hậu",
        galleryDesc: "Xem nhịp 12 giờ và tiến trình nhịn ăn; chạm để tĩnh tọa.",
        fireCues: ["Nhất Dương Khởi", "Ngủ Sâu Dưỡng Âm", "Thở Sáng Sớm", "Tĩnh Tâm Sáng", "Ôn Dưỡng Thăng Thanh", "Bữa Chính Ngọ", "Giới Hạn Quá Ngọ", "Hạ Hỏa Thu Thần", "Giờ Vàng Tĩnh Tọa", "Thả Lỏng Chiều", "An Thần Nhập Tĩnh", "Giấc Ngủ Sâu"]
      )
    case "id", "in":
      return WatchComplicationLocalizedCopy(
        sitShort: "Zen",
        fasting: "Puasa",
        eating: "Makan",
        fastingLower: "puasa",
        eatingWindow: "jendela makan",
        remainingWord: "tersisa",
        galleryTitle: "NoonFast · Jam Api",
        galleryDesc: "Lihat ritme sirkadian 12 jam dan progres puasa; ketuk untuk duduk.",
        fireCues: ["Yang Pertama", "Istirahat Dalam", "Napas Fajar", "Tenang Pagi", "Pulih & Nutrisi", "Makan Siang", "Batas Tengah Hari", "Tenangkan Qi", "Waktu Duduk Prima", "Tenang Senja", "Batin Hening", "Tidur Lelap"]
      )
    default:
      return WatchComplicationLocalizedCopy(
        sitShort: "Sit",
        fasting: "Fasting",
        eating: "Eating",
        fastingLower: "fasting",
        eatingWindow: "eating window",
        remainingWord: "remaining",
        galleryTitle: "NoonFast · Fire Clock",
        galleryDesc: "Glance at the 12-hour circadian rhythm and fasting progress; tap to meditate.",
        fireCues: ["First Yang", "Deep Rest", "Dawn Breath", "Morning Calm", "Rise & Nourish", "Noon Meal", "Noon Cutoff", "Settle Qi", "Prime Zen Sit", "Evening Calm", "Quiet Mind", "Deep Sleep"]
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
    let galleryL10n = WatchComplicationLocalizedCopy.current()
    return StaticConfiguration(kind: kind, provider: GuowuWatchProvider()) { entry in
      GuowuWatchWidgetEntryView(entry: entry)
    }
    .configurationDisplayName(isTraditionalChineseLocale() ? "過午時辰 · 參同契" : (isChineseLocale() ? "过午时辰 · 参同契" : galleryL10n.galleryTitle))
    .description(isTraditionalChineseLocale() ? "抬腕直看十二時辰火候與過午斷食進度，輕點起坐。" : (isChineseLocale() ? "抬腕直看十二时辰火候与过午断食进度，轻点起坐。" : galleryL10n.galleryDesc))
    .supportedFamilies([
      .accessoryCircular,
      .accessoryRectangular,
      .accessoryInline,
      .accessoryCorner,
    ])
  }
}
