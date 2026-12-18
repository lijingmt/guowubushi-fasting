import SwiftUI

private struct WatchFastingLocalizedCopy {
  let fasting: String
  let eating: String
  let calmShort: String
  let completeFast: String
  let finishConfirm: String
  let completeAndCheckIn: String
  let cancelSession: String
  let startFastPrefix: String
  let startFastSuffix: String
  let doneShort: String
  let checkShort: String
  let sitShort: String
  let dayUnit: String
  let minUnit: String
  let streakA11y: (Int) -> String
  let waterA11y: (Int) -> String
  let cravingA11y: (Int) -> String
  let checkedInA11y: String
  let logCheckInA11y: String

  static func forLanguage(_ raw: String) -> WatchFastingLocalizedCopy {
    let norm = raw.trimmingCharacters(in: .whitespacesAndNewlines).lowercased().replacingOccurrences(of: "_", with: "-")
    let base = norm.split(separator: "-").first.map(String.init) ?? norm
    switch base {
    case "ja":
      return WatchFastingLocalizedCopy(
        fasting: "断食中",
        eating: "食事",
        calmShort: "落ち着き",
        completeFast: "断食完了",
        finishConfirm: "今回の断食を完了しますか？",
        completeAndCheckIn: "完了して記録",
        cancelSession: "タイマー中止",
        startFastPrefix: "",
        startFastSuffix: "h 断食開始",
        doneShort: "済",
        checkShort: "記録",
        sitShort: "静坐",
        dayUnit: "日",
        minUnit: "分",
        streakA11y: { "連続 \($0) 日" },
        waterA11y: { "白湯250ml追加、今日 \($0) ml" },
        cravingA11y: { "渇望を乗り越え記録、今日 \($0) 回" },
        checkedInA11y: "本日記録済み",
        logCheckInA11y: "本日のチェックインを記録"
      )
    case "ko":
      return WatchFastingLocalizedCopy(
        fasting: "단식 중",
        eating: "식사",
        calmShort: "평온",
        completeFast: "단식 완료",
        finishConfirm: "이번 단식을 마칠까요?",
        completeAndCheckIn: "완료 및 체크인",
        cancelSession: "세션 취소",
        startFastPrefix: "",
        startFastSuffix: "h 단식 시작",
        doneShort: "완료",
        checkShort: "체크",
        sitShort: "명상",
        dayUnit: "일",
        minUnit: "분",
        streakA11y: { "연속 단식 \($0)일" },
        waterA11y: { "물 250ml 추가, 오늘 \($0)ml" },
        cravingA11y: { "갈망 극복 기록, 오늘 \($0)회" },
        checkedInA11y: "오늘 체크인 완료",
        logCheckInA11y: "일일 체크인 기록"
      )
    case "es":
      return WatchFastingLocalizedCopy(
        fasting: "Ayuno",
        eating: "Comer",
        calmShort: "Calma",
        completeFast: "Terminar Ayuno",
        finishConfirm: "¿Terminar este ayuno?",
        completeAndCheckIn: "Completar y Registrar",
        cancelSession: "Cancelar Sesión",
        startFastPrefix: "Iniciar ",
        startFastSuffix: "h",
        doneShort: "Listo",
        checkShort: "Marcar",
        sitShort: "Meditar",
        dayUnit: "d",
        minUnit: "m",
        streakA11y: { "Racha de ayuno \($0) días" },
        waterA11y: { "Sumar 250ml de agua, hoy \($0)ml" },
        cravingA11y: { "Registrar antojo superado, \($0) hoy" },
        checkedInA11y: "Registrado hoy",
        logCheckInA11y: "Registrar chequeo diario"
      )
    case "fr":
      return WatchFastingLocalizedCopy(
        fasting: "Jeûne",
        eating: "Repas",
        calmShort: "Calme",
        completeFast: "Terminer",
        finishConfirm: "Terminer ce jeûne ?",
        completeAndCheckIn: "Terminer & Valider",
        cancelSession: "Annuler la session",
        startFastPrefix: "Jeûne ",
        startFastSuffix: "h",
        doneShort: "Fait",
        checkShort: "Valider",
        sitShort: "Zen",
        dayUnit: "j",
        minUnit: "m",
        streakA11y: { "Série de jeûne \($0) jours" },
        waterA11y: { "Ajouter 250ml d’eau, \($0)ml aujourd’hui" },
        cravingA11y: { "Enregistrer envie surmontée, \($0) aujourd’hui" },
        checkedInA11y: "Validé aujourd’hui",
        logCheckInA11y: "Valider la journée"
      )
    case "de":
      return WatchFastingLocalizedCopy(
        fasting: "Fasten",
        eating: "Essen",
        calmShort: "Ruhe",
        completeFast: "Beenden",
        finishConfirm: "Fasten jetzt beenden?",
        completeAndCheckIn: "Beenden & Check-in",
        cancelSession: "Abbrechen",
        startFastPrefix: "Start ",
        startFastSuffix: "h Fasten",
        doneShort: "Fertig",
        checkShort: "Check",
        sitShort: "Zen",
        dayUnit: "T",
        minUnit: "m",
        streakA11y: { "Fastenserie \($0) Tage" },
        waterA11y: { "250ml Wasser hinzufügen, heute \($0)ml" },
        cravingA11y: { "Verlangen gemeistert, heute \($0)" },
        checkedInA11y: "Heute eingecheckt",
        logCheckInA11y: "Tages-Check-in speichern"
      )
    case "pt":
      return WatchFastingLocalizedCopy(
        fasting: "Jejum",
        eating: "Comer",
        calmShort: "Calma",
        completeFast: "Concluir",
        finishConfirm: "Encerrar este jejum?",
        completeAndCheckIn: "Concluir & Marcar",
        cancelSession: "Cancelar Sessão",
        startFastPrefix: "Iniciar ",
        startFastSuffix: "h",
        doneShort: "Feito",
        checkShort: "Marcar",
        sitShort: "Zen",
        dayUnit: "d",
        minUnit: "m",
        streakA11y: { "Sequência de jejum \($0) dias" },
        waterA11y: { "Somar 250ml de água, hoje \($0)ml" },
        cravingA11y: { "Vontade superada, \($0) hoje" },
        checkedInA11y: "Marcado hoje",
        logCheckInA11y: "Registrar check-in diário"
      )
    case "it":
      return WatchFastingLocalizedCopy(
        fasting: "Digiuno",
        eating: "Pasto",
        calmShort: "Calma",
        completeFast: "Completa",
        finishConfirm: "Concludere questo digiuno?",
        completeAndCheckIn: "Completa e Registra",
        cancelSession: "Annulla Sessione",
        startFastPrefix: "Avvia ",
        startFastSuffix: "h",
        doneShort: "Fatto",
        checkShort: "Check",
        sitShort: "Zen",
        dayUnit: "g",
        minUnit: "m",
        streakA11y: { "Serie digiuno \($0) giorni" },
        waterA11y: { "Aggiungi 250ml acqua, oggi \($0)ml" },
        cravingA11y: { "Desiderio superato, \($0) oggi" },
        checkedInA11y: "Registrato oggi",
        logCheckInA11y: "Registra check-in di oggi"
      )
    case "ru":
      return WatchFastingLocalizedCopy(
        fasting: "Пост",
        eating: "Еда",
        calmShort: "Покой",
        completeFast: "Завершить",
        finishConfirm: "Завершить этот пост?",
        completeAndCheckIn: "Завершить и отметить",
        cancelSession: "Отменить сессию",
        startFastPrefix: "Старт ",
        startFastSuffix: "ч",
        doneShort: "Готово",
        checkShort: "Отметить",
        sitShort: "Дзэн",
        dayUnit: "д",
        minUnit: "м",
        streakA11y: { "Серия поста \($0) дн." },
        waterA11y: { "Добавить 250 мл воды, сегодня \($0) мл" },
        cravingA11y: { "Запись преодоления тяги, сегодня \($0)" },
        checkedInA11y: "Отмечено сегодня",
        logCheckInA11y: "Записать ежедневный отчёт"
      )
    case "ar":
      return WatchFastingLocalizedCopy(
        fasting: "صيام",
        eating: "أكل",
        calmShort: "هدوء",
        completeFast: "إنهاء الصيام",
        finishConfirm: "إنهاء جلسة الصيام؟",
        completeAndCheckIn: "إتمام وتسجيل",
        cancelSession: "إلغاء الجلسة",
        startFastPrefix: "بدء ",
        startFastSuffix: " س",
        doneShort: "تم",
        checkShort: "تسجيل",
        sitShort: "تأمل",
        dayUnit: "ي",
        minUnit: "د",
        streakA11y: { "سلسلة الصيام \($0) أيام" },
        waterA11y: { "إضافة 250 مل ماء، اليوم \($0) مل" },
        cravingA11y: { "تسجيل تجاوز الرغبة، \($0) اليوم" },
        checkedInA11y: "تم التسجيل اليوم",
        logCheckInA11y: "تسجيل الحضور اليومي"
      )
    case "hi":
      return WatchFastingLocalizedCopy(
        fasting: "उपवास",
        eating: "भोजन",
        calmShort: "शांत",
        completeFast: "उपवास पूर्ण",
        finishConfirm: "क्या यह उपवास पूरा करें?",
        completeAndCheckIn: "पूर्ण और चेक-इन",
        cancelSession: "सत्र रद्द करें",
        startFastPrefix: "शुरू ",
        startFastSuffix: "घं",
        doneShort: "पूर्ण",
        checkShort: "चेक",
        sitShort: "ध्यान",
        dayUnit: "दि",
        minUnit: "मि",
        streakA11y: { "उपवास क्रम \($0) दिन" },
        waterA11y: { "250ml पानी जोड़ें, आज \($0)ml" },
        cravingA11y: { "लालसा पार रिकॉर्ड, आज \($0)" },
        checkedInA11y: "आज चेक-इन पूर्ण",
        logCheckInA11y: "दैनिक चेक-इन दर्ज करें"
      )
    case "th":
      return WatchFastingLocalizedCopy(
        fasting: "อดอาหาร",
        eating: "ทาน",
        calmShort: "สงบ",
        completeFast: "จบการอด",
        finishConfirm: "ต้องการจบช่วงอดนี้หรือไม่?",
        completeAndCheckIn: "จบและบันทึก",
        cancelSession: "ยกเลิกรอบนี้",
        startFastPrefix: "เริ่ม ",
        startFastSuffix: "ชม.",
        doneShort: "แล้ว",
        checkShort: "บันทึก",
        sitShort: "สมาธิ",
        dayUnit: "ว",
        minUnit: "น.",
        streakA11y: { "อดอาหารต่อเนื่อง \($0) วัน" },
        waterA11y: { "เพิ่มน้ำ 250 มล. วันนี้ \($0) มล." },
        cravingA11y: { "บันทึกผ่านความอยาก วันนี้ \($0) ครั้ง" },
        checkedInA11y: "เช็กอินวันนี้แล้ว",
        logCheckInA11y: "บันทึกเช็กอินประจำวัน"
      )
    case "vi":
      return WatchFastingLocalizedCopy(
        fasting: "Nhịn ăn",
        eating: "Ăn uống",
        calmShort: "Tĩnh",
        completeFast: "Hoàn thành",
        finishConfirm: "Hoàn thành phiên nhịn này?",
        completeAndCheckIn: "Xong & Điểm danh",
        cancelSession: "Hủy phiên",
        startFastPrefix: "Nhịn ",
        startFastSuffix: "g",
        doneShort: "Xong",
        checkShort: "Ghi",
        sitShort: "Thiền",
        dayUnit: "n",
        minUnit: "p",
        streakA11y: { "Chuỗi nhịn ăn \($0) ngày" },
        waterA11y: { "Thêm 250ml nước, hôm nay \($0)ml" },
        cravingA11y: { "Ghi nhận vượt cơn thèm, \($0) hôm nay" },
        checkedInA11y: "Đã điểm danh hôm nay",
        logCheckInA11y: "Ghi nhận điểm danh ngày"
      )
    case "id", "in":
      return WatchFastingLocalizedCopy(
        fasting: "Puasa",
        eating: "Makan",
        calmShort: "Tenang",
        completeFast: "Selesai Puasa",
        finishConfirm: "Selesaikan puasa ini?",
        completeAndCheckIn: "Selesai & Catat",
        cancelSession: "Batalkan Sesi",
        startFastPrefix: "Mulai ",
        startFastSuffix: "j",
        doneShort: "Sudah",
        checkShort: "Catat",
        sitShort: "Zen",
        dayUnit: "h",
        minUnit: "m",
        streakA11y: { "Runtunan puasa \($0) hari" },
        waterA11y: { "Tambah 250ml air, hari ini \($0)ml" },
        cravingA11y: { "Catat tahan keinginan, \($0) hari ini" },
        checkedInA11y: "Sudah dicatat hari ini",
        logCheckInA11y: "Catat check-in harian"
      )
    default:
      return WatchFastingLocalizedCopy(
        fasting: "Fasting",
        eating: "Eating",
        calmShort: "Calm",
        completeFast: "Complete Fast",
        finishConfirm: "Finish this fast?",
        completeAndCheckIn: "Complete & Check In",
        cancelSession: "Cancel Session",
        startFastPrefix: "Start ",
        startFastSuffix: "h Fast",
        doneShort: "Done",
        checkShort: "Check",
        sitShort: "Sit",
        dayUnit: "d",
        minUnit: "m",
        streakA11y: { "Fasting streak \($0) days" },
        waterA11y: { "Add 250ml water, today \($0)ml" },
        cravingA11y: { "Log craving survived, \($0) today" },
        checkedInA11y: "Checked in today",
        logCheckInA11y: "Log daily check-in"
      )
    }
  }
}

struct FastingWatchView: View {
  @EnvironmentObject var sessionManager: WatchSessionManager
  @Environment(\.isLuminanceReduced) private var isLuminanceReduced
  let onOpenMeditate: () -> Void

  @State private var showEndConfirm = false

  var body: some View {
    let st = sessionManager.state
    let zh = st.isZh
    let isHant = st.isHant

    TimelineView(.periodic(from: .now, by: isLuminanceReduced ? 60.0 : 1.0)) { context in
      timelineContent(for: context.date, st: st, zh: zh, isHant: isHant)
    }
  }

  private func timelineContent(for date: Date, st: WatchState, zh: Bool, isHant: Bool) -> some View {
    let phase = st.currentPhaseProgressAndRemaining(now: date)
    let l10n = WatchFastingLocalizedCopy.forLanguage(st.language)
    let liveHour = Calendar.current.component(.hour, from: date)
    let liveShichen = zh ? ChineseTimeHelper.shichenZh(forHour: liveHour, isHant: isHant) : ChineseTimeHelper.shichenEn(forHour: liveHour)
    let ringColor = phase.isFasting
      ? Color(red: 0.27, green: 0.78, blue: 0.58)
      : Color(red: 0.92, green: 0.72, blue: 0.29)
    let phaseTitle: String = phase.isFasting
      ? (isHant ? "過午修行中" : (zh ? "过午修行中" : l10n.fasting))
      : (isHant ? "進食視窗" : (zh ? "进食窗口" : l10n.eating))
    let cravingCountSuffix = st.todayCravingSurvivedCount > 0 ? "(\(st.todayCravingSurvivedCount))" : ""
    let cravingTitle: String = isHant
      ? "護戒\(cravingCountSuffix)"
      : (zh ? "护戒\(cravingCountSuffix)" : "\(l10n.calmShort)\(cravingCountSuffix)")

    return ScrollView {
      VStack(spacing: 8) {
          // Top Header: Shichen & Streak
          HStack(spacing: 6) {
            Text(liveShichen)
              .font(.caption2.weight(.semibold))
              .padding(.horizontal, 6)
              .padding(.vertical, 2)
              .background(ringColor.opacity(0.22))
              .foregroundColor(ringColor)
              .clipShape(Capsule())

            Spacer()

            HStack(spacing: 3) {
              Image(systemName: "flame.fill")
                .font(.caption2)
                .foregroundColor(.orange)
              Text("\(st.currentStreak)\(zh ? "天" : l10n.dayUnit)")
                .font(.caption2.weight(.bold))
                .monospacedDigit()
            }
            .accessibilityElement(children: .combine)
            .accessibilityLabel(isHant ? "連續過午 \(st.currentStreak) 天" : (zh ? "连续过午 \(st.currentStreak) 天" : l10n.streakA11y(st.currentStreak)))
          }

          // Hero Circular Progress Ring
          ZStack {
            Circle()
              .stroke(ringColor.opacity(0.18), lineWidth: 8)

            Circle()
              .trim(from: 0, to: CGFloat(phase.progress))
              .stroke(ringColor, style: StrokeStyle(lineWidth: 8, lineCap: .round))
              .rotationEffect(.degrees(-90))
              .animation(.easeOut(duration: 0.4), value: phase.progress)

            VStack(spacing: 2) {
              Text(phaseTitle)
                .font(.system(size: 11, weight: .semibold))
                .foregroundColor(ringColor)
                .minimumScaleFactor(0.75)
                .lineLimit(1)

              if isLuminanceReduced {
                Text(WatchTimeFormatter.hmShort(phase.remainingSec, zh: zh, isHant: isHant, language: st.language))
                  .font(.system(size: 20, weight: .bold, design: .rounded))
                  .monospacedDigit()
                  .minimumScaleFactor(0.75)
              } else {
                Text(WatchTimeFormatter.hms(phase.remainingSec))
                  .font(.system(size: 22, weight: .bold, design: .rounded))
                  .monospacedDigit()
                  .minimumScaleFactor(0.75)
              }

              Text(zh ? phase.stageZh : phase.stageEn)
                .font(.system(size: 10))
                .foregroundColor(.secondary)
                .lineLimit(1)
                .minimumScaleFactor(0.75)
            }
            .padding(.horizontal, 10)
            .accessibilityElement(children: .combine)
          }
          .frame(width: 122, height: 122)
          .padding(.vertical, 2)

          // Primary Fasting Action
          if st.isManualFastActive {
            Button {
              showEndConfirm = true
            } label: {
              Label(isHant ? "結束今日過午" : (zh ? "结束今日过午" : l10n.completeFast), systemImage: "checkmark.circle.fill")
                .font(.footnote.weight(.semibold))
                .minimumScaleFactor(0.75)
                .lineLimit(1)
                .frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .tint(ringColor)
            .confirmationDialog(
              isHant ? "確認結束本次斷食？" : (zh ? "确认结束本次断食？" : l10n.finishConfirm),
              isPresented: $showEndConfirm,
              titleVisibility: .visible
            ) {
              Button(isHant ? "完成並打卡" : (zh ? "完成并打卡" : l10n.completeAndCheckIn)) {
                sessionManager.completeFasting()
              }
              Button(isHant ? "取消本次計時" : (zh ? "取消本次计时" : l10n.cancelSession), role: .destructive) {
                sessionManager.cancelFasting()
              }
            }
          } else {
            let startHours = st.targetDurationHours.isFinite ? Double(max(12, min(48, Int(st.targetDurationHours.rounded())))) : 16.0
            let startHoursDisplay = Int(startHours)
            Button {
              sessionManager.startFasting(durationHours: startHours)
            } label: {
              Label(isHant ? "開啟 \(startHoursDisplay)h 過午" : (zh ? "开启 \(startHoursDisplay)h 过午" : "\(l10n.startFastPrefix)\(startHoursDisplay)\(l10n.startFastSuffix)"), systemImage: "play.fill")
                .font(.footnote.weight(.semibold))
                .minimumScaleFactor(0.75)
                .lineLimit(1)
                .frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .tint(ringColor)
          }

          // Quick One-Tap Habits (Water / Craving Rescue / Check-in)
          HStack(spacing: 6) {
            Button {
              sessionManager.addWater(amountMl: 250)
            } label: {
              VStack(spacing: 1) {
                Text("💧")
                  .font(.caption)
                Text("\(st.todayWaterMl)")
                  .font(.system(size: 10, weight: .semibold))
                  .monospacedDigit()
                  .minimumScaleFactor(0.75)
                  .lineLimit(1)
              }
              .frame(maxWidth: .infinity, minHeight: 38)
            }
            .buttonStyle(.bordered)
            .tint(.cyan)
            .accessibilityLabel(isHant ? "喝水加 250 毫升，今日已喝 \(st.todayWaterMl) 毫升" : (zh ? "喝水加 250 毫升，今日已喝 \(st.todayWaterMl) 毫升" : l10n.waterA11y(st.todayWaterMl)))

            Button {
              sessionManager.recordCravingSurvived()
            } label: {
              VStack(spacing: 1) {
                Text("🛡️")
                  .font(.caption)
                Text(cravingTitle)
                  .font(.system(size: 10, weight: .semibold))
                  .minimumScaleFactor(0.75)
                  .lineLimit(1)
              }
              .frame(maxWidth: .infinity, minHeight: 38)
            }
            .buttonStyle(.bordered)
            .tint(.orange)
            .accessibilityLabel(isHant ? "記錄渡過一次饞意，今日 \(st.todayCravingSurvivedCount) 次" : (zh ? "记录渡过一次馋意，今日 \(st.todayCravingSurvivedCount) 次" : l10n.cravingA11y(st.todayCravingSurvivedCount)))

            Button {
              sessionManager.recordDailyCheckIn()
            } label: {
              VStack(spacing: 1) {
                Image(systemName: st.hasCheckedToday ? "checkmark.seal.fill" : "seal")
                  .font(.caption)
                Text(zh ? (st.hasCheckedToday ? "已打卡" : "打卡") : (st.hasCheckedToday ? l10n.doneShort : l10n.checkShort))
                  .font(.system(size: 10, weight: .semibold))
                  .minimumScaleFactor(0.75)
                  .lineLimit(1)
              }
              .frame(maxWidth: .infinity, minHeight: 38)
            }
            .buttonStyle(.bordered)
            .tint(st.hasCheckedToday ? .green : .gray)
            .accessibilityLabel(isHant ? (st.hasCheckedToday ? "今日已打卡" : "今日過午打卡") : (zh ? (st.hasCheckedToday ? "今日已打卡" : "今日过午打卡") : (st.hasCheckedToday ? l10n.checkedInA11y : l10n.logCheckInA11y)))
          }

          // Quick Shortcut to Meditation Tab
          Button {
            onOpenMeditate()
          } label: {
            HStack {
              Image(systemName: "figure.mind.and.body")
              Text(zh ? "打坐 · 今日 \(st.todayMeditationMinutes) 分" : "\(l10n.sitShort) · \(st.todayMeditationMinutes)\(l10n.minUnit)")
                .font(.caption2.weight(.medium))
                .monospacedDigit()
            }
            .frame(maxWidth: .infinity)
          }
          .buttonStyle(.plain)
          .foregroundColor(.secondary)
          .padding(.top, 2)
      }
      .padding(.horizontal, 4)
    }
    .background(Color.black)
  }
}
