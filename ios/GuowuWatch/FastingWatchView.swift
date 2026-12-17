import SwiftUI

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
    let liveHour = Calendar.current.component(.hour, from: date)
    let liveShichen = zh ? ChineseTimeHelper.shichenZh(forHour: liveHour, isHant: isHant) : ChineseTimeHelper.shichenEn(forHour: liveHour)
    let ringColor = phase.isFasting
      ? Color(red: 0.27, green: 0.78, blue: 0.58)
      : Color(red: 0.92, green: 0.72, blue: 0.29)
    let phaseTitle: String = phase.isFasting
      ? (isHant ? "過午修行中" : (zh ? "过午修行中" : "Fasting"))
      : (isHant ? "進食視窗" : (zh ? "进食窗口" : "Eating"))
    let cravingCountSuffix = st.todayCravingSurvivedCount > 0 ? "(\(st.todayCravingSurvivedCount))" : ""
    let cravingTitle: String = isHant
      ? "護戒\(cravingCountSuffix)"
      : (zh ? "护戒\(cravingCountSuffix)" : "Calm")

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
              Text("\(st.currentStreak)\(zh ? "天" : "d")")
                .font(.caption2.weight(.bold))
                .monospacedDigit()
            }
            .accessibilityElement(children: .combine)
            .accessibilityLabel(isHant ? "連續過午 \(st.currentStreak) 天" : (zh ? "连续过午 \(st.currentStreak) 天" : "Fasting streak \(st.currentStreak) days"))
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
                Text(WatchTimeFormatter.hmShort(phase.remainingSec, zh: zh, isHant: isHant))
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
              Label(isHant ? "結束今日過午" : (zh ? "结束今日过午" : "Complete Fast"), systemImage: "checkmark.circle.fill")
                .font(.footnote.weight(.semibold))
                .minimumScaleFactor(0.75)
                .lineLimit(1)
                .frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .tint(ringColor)
            .confirmationDialog(
              isHant ? "確認結束本次斷食？" : (zh ? "确认结束本次断食？" : "Finish this fast?"),
              isPresented: $showEndConfirm,
              titleVisibility: .visible
            ) {
              Button(isHant ? "完成並打卡" : (zh ? "完成并打卡" : "Complete & Check In")) {
                sessionManager.completeFasting()
              }
              Button(isHant ? "取消本次計時" : (zh ? "取消本次计时" : "Cancel Session"), role: .destructive) {
                sessionManager.cancelFasting()
              }
            }
          } else {
            let startHours = st.targetDurationHours.isFinite ? Double(max(12, min(48, Int(st.targetDurationHours.rounded())))) : 16.0
            let startHoursDisplay = Int(startHours)
            Button {
              sessionManager.startFasting(durationHours: startHours)
            } label: {
              Label(isHant ? "開啟 \(startHoursDisplay)h 過午" : (zh ? "开启 \(startHoursDisplay)h 过午" : "Start \(startHoursDisplay)h Fast"), systemImage: "play.fill")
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
            .accessibilityLabel(isHant ? "喝水加 250 毫升，今日已喝 \(st.todayWaterMl) 毫升" : (zh ? "喝水加 250 毫升，今日已喝 \(st.todayWaterMl) 毫升" : "Add 250ml water, today \(st.todayWaterMl)ml"))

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
            .accessibilityLabel(isHant ? "記錄渡過一次饞意，今日 \(st.todayCravingSurvivedCount) 次" : (zh ? "记录渡过一次馋意，今日 \(st.todayCravingSurvivedCount) 次" : "Log craving survived, \(st.todayCravingSurvivedCount) today"))

            Button {
              sessionManager.recordDailyCheckIn()
            } label: {
              VStack(spacing: 1) {
                Image(systemName: st.hasCheckedToday ? "checkmark.seal.fill" : "seal")
                  .font(.caption)
                Text(zh ? (st.hasCheckedToday ? "已打卡" : "打卡") : (st.hasCheckedToday ? "Done" : "Check"))
                  .font(.system(size: 10, weight: .semibold))
                  .minimumScaleFactor(0.75)
                  .lineLimit(1)
              }
              .frame(maxWidth: .infinity, minHeight: 38)
            }
            .buttonStyle(.bordered)
            .tint(st.hasCheckedToday ? .green : .gray)
            .accessibilityLabel(isHant ? (st.hasCheckedToday ? "今日已打卡" : "今日過午打卡") : (zh ? (st.hasCheckedToday ? "今日已打卡" : "今日过午打卡") : (st.hasCheckedToday ? "Checked in today" : "Log daily check-in")))
          }

          // Quick Shortcut to Meditation Tab
          Button {
            onOpenMeditate()
          } label: {
            HStack {
              Image(systemName: "figure.mind.and.body")
              Text(zh ? "打坐 · 今日 \(st.todayMeditationMinutes) 分" : "Sit · \(st.todayMeditationMinutes)m")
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
