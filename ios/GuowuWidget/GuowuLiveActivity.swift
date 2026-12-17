import ActivityKit
import SwiftUI
import WidgetKit

@available(iOS 16.2, *)
struct GuowuFastingLiveActivity: Widget {
  private func safeDate(ms: Double) -> Date {
    guard ms.isFinite, ms > 946_684_800_000, ms < 4_102_444_800_000 else { return Date() }
    return Date(timeIntervalSince1970: ms / 1000.0)
  }

  private func hasValidInterval(startMs: Double, endMs: Double) -> Bool {
    startMs.isFinite &&
      endMs.isFinite &&
      startMs > 946_684_800_000 &&
      endMs < 4_102_444_800_000 &&
      endMs > startMs &&
      (endMs - startMs) <= 7 * 86_400_000
  }

  private func safeTargetHoursInt(_ hours: Double) -> Int {
    guard hours.isFinite else { return 16 }
    return max(1, min(72, Int(hours.rounded())))
  }

  private func isChineseLang(_ raw: String) -> Bool {
    let norm = raw.trimmingCharacters(in: .whitespacesAndNewlines).lowercased().replacingOccurrences(of: "_", with: "-")
    return norm == "zh" || norm.hasPrefix("zh-")
  }

  private func isTraditionalChineseLang(_ raw: String) -> Bool {
    let norm = raw.trimmingCharacters(in: .whitespacesAndNewlines).lowercased().replacingOccurrences(of: "_", with: "-")
    if norm.hasPrefix("zh-hans") { return false }
    return norm == "zh-hant"
      || norm.hasPrefix("zh-hant-")
      || norm == "zh-tw"
      || norm.hasPrefix("zh-tw-")
      || norm == "zh-hk"
      || norm.hasPrefix("zh-hk-")
      || norm == "zh-mo"
      || norm.hasPrefix("zh-mo-")
  }

  var body: some WidgetConfiguration {
    ActivityConfiguration(for: GuowuFastingAttributes.self) { context in
      let startDate = safeDate(ms: context.state.startTimeMs)
      let endDate = safeDate(ms: context.state.endTimeMs)
      let validRange = hasValidInterval(startMs: context.state.startTimeMs, endMs: context.state.endTimeMs)
      let safeHours = safeTargetHoursInt(context.state.targetHours)
      let isZh = isChineseLang(context.state.language)
      let isHant = isTraditionalChineseLang(context.state.language)
      let isMeditation = context.state.mode == "meditation"
      let isListening = context.state.mode == "listening"
      let playingNow = context.state.isPlaying != false

      let surfaceTint = Color(red: 0.08, green: 0.13, blue: 0.12).opacity(0.96)
      let inkPrimary = Color(red: 0.98, green: 0.96, blue: 0.92)
      let inkSecondary = Color(red: 0.78, green: 0.85, blue: 0.81)
      let goldBright = Color(red: 0.96, green: 0.81, blue: 0.46)
      let jadeBright = Color(red: 0.45, green: 0.86, blue: 0.69)
      let badgeFill = isListening
        ? Color(red: 0.18, green: 0.42, blue: 0.34)
        : (isMeditation ? Color(red: 0.46, green: 0.33, blue: 0.14) : Color(red: 0.15, green: 0.35, blue: 0.28))

      VStack(spacing: 8) {
        if isListening {
          HStack(spacing: 8) {
            Text(isZh ? (isHant ? "經" : "经") : "♪")
              .font(.system(size: 11, weight: .bold))
              .foregroundColor(inkPrimary)
              .frame(width: 20, height: 20)
              .background(badgeFill)
              .clipShape(Circle())
            Text(isZh ? context.state.shichenZh : context.state.shichenEn)
              .font(.caption.bold())
              .foregroundColor(goldBright)
              .lineLimit(1)
              .minimumScaleFactor(0.75)
            Spacer()
            if playingNow, validRange {
              Text(timerInterval: startDate...endDate, countsDown: true)
                .font(.caption.bold().monospacedDigit())
                .foregroundColor(jadeBright)
            } else {
              Text(isZh ? (isHant ? "已暫停" : "已暂停") : "Paused")
                .font(.caption.bold())
                .foregroundColor(inkSecondary)
            }
          }

          HStack(alignment: .top, spacing: 8) {
            Capsule()
              .fill(goldBright)
              .frame(width: 3)
            VStack(alignment: .leading, spacing: 3) {
              Text(isZh ? context.state.stageTitleZh : context.state.stageTitleEn)
                .font(.system(size: 15, weight: .semibold))
                .foregroundColor(inkPrimary)
                .lineLimit(2)
                .fixedSize(horizontal: false, vertical: true)
              if let next = context.state.nextLine, !next.isEmpty {
                Text(next)
                  .font(.system(size: 12, weight: .regular))
                  .foregroundColor(inkSecondary)
                  .lineLimit(1)
                  .minimumScaleFactor(0.75)
              }
            }
          }
          .padding(.horizontal, 10)
          .padding(.vertical, 8)
          .frame(maxWidth: .infinity, alignment: .leading)
          .background(Color.white.opacity(0.08))
          .clipShape(RoundedRectangle(cornerRadius: 10))

          if playingNow, validRange {
            ProgressView(timerInterval: startDate...endDate, countsDown: false) {
              EmptyView()
            }
            .tint(jadeBright)
          }
        } else {
          HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
              HStack(spacing: 6) {
                Text(isZh ? (isMeditation ? (isHant ? "禪" : "禅") : "日") : (isMeditation ? "Z" : "F"))
                  .font(.system(size: 11, weight: .bold))
                  .foregroundColor(inkPrimary)
                  .frame(width: 18, height: 18)
                  .background(badgeFill)
                  .clipShape(Circle())
                Text(context.attributes.sessionLabel)
                  .font(.caption.bold())
                  .foregroundColor(goldBright)
                Text("· \(isZh ? context.state.shichenZh : context.state.shichenEn)")
                  .font(.caption)
                  .foregroundColor(inkSecondary)
                  .lineLimit(1)
                  .minimumScaleFactor(0.75)
              }
              Text(isZh ? context.state.stageTitleZh : context.state.stageTitleEn)
                .font(.headline.bold())
                .foregroundColor(inkPrimary)
                .lineLimit(1)
                .minimumScaleFactor(0.75)
            }
            Spacer()
            VStack(alignment: .trailing, spacing: 2) {
              if isMeditation, validRange {
                Text(timerInterval: startDate...endDate, countsDown: true)
                  .font(.system(size: 22, weight: .heavy, design: .rounded))
                  .monospacedDigit()
                  .foregroundColor(goldBright)
                Text(isZh ? (isHant ? "打坐倒計時" : "打坐倒计时") : "Zen Timer")
                  .font(.caption2)
                  .foregroundColor(inkSecondary)
              } else {
                Text(startDate, style: .timer)
                  .font(.system(size: 22, weight: .heavy, design: .rounded))
                  .monospacedDigit()
                  .foregroundColor(jadeBright)
                Text(isZh ? (isHant ? "目標 \(safeHours)h" : "目标 \(safeHours)h") : "Goal \(safeHours)h")
                  .font(.caption2)
                  .foregroundColor(inkSecondary)
              }
            }
          }
          if validRange {
            ProgressView(timerInterval: startDate...endDate, countsDown: isMeditation) {
              EmptyView()
            }
            .tint(isMeditation ? goldBright : jadeBright)
          }
        }
      }
      .padding(14)
      .accessibilityElement(children: .combine)
      .accessibilityLabel(
        isListening
          ? (isZh ? (isHant ? "聽經：\(context.state.stageTitleZh)" : "听经：\(context.state.stageTitleZh)") : "Listening: \(context.state.stageTitleEn)")
          : (isZh
              ? "\(context.attributes.sessionLabel)，\(context.state.stageTitleZh)"
              : "\(context.attributes.sessionLabel), \(context.state.stageTitleEn)")
      )
      .activityBackgroundTint(surfaceTint)
      .activitySystemActionForegroundColor(inkPrimary)
    } dynamicIsland: { context in
      let startDate = safeDate(ms: context.state.startTimeMs)
      let endDate = safeDate(ms: context.state.endTimeMs)
      let validRange = hasValidInterval(startMs: context.state.startTimeMs, endMs: context.state.endTimeMs)
      let safeHours = safeTargetHoursInt(context.state.targetHours)
      let isZh = isChineseLang(context.state.language)
      let isHant = isTraditionalChineseLang(context.state.language)
      let isMeditation = context.state.mode == "meditation"
      let isListening = context.state.mode == "listening"
      let playingNow = context.state.isPlaying != false
      let jadeTint = Color(red: 0.45, green: 0.86, blue: 0.69)
      let goldTint = Color(red: 0.96, green: 0.81, blue: 0.46)
      let inkPrimary = Color(red: 0.98, green: 0.96, blue: 0.92)
      let inkSecondary = Color(red: 0.78, green: 0.85, blue: 0.81)

      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          if isListening {
            HStack(spacing: 4) {
              Text("♪")
                .font(.caption.bold())
                .foregroundColor(goldTint)
              Text(isZh ? context.state.shichenZh : context.state.shichenEn)
                .font(.caption.bold())
                .foregroundColor(goldTint)
                .lineLimit(1)
                .minimumScaleFactor(0.75)
            }
          } else {
            HStack(spacing: 4) {
              Text(isHant && isMeditation ? "禪修" : (isZh ? (isMeditation ? "禅修" : "午") : (isMeditation ? "Zen" : "Fast")))
                .font(.caption.bold())
                .foregroundColor(isMeditation ? goldTint : jadeTint)
              Text(isZh ? context.state.shichenZh : context.state.shichenEn)
                .font(.caption.bold())
                .lineLimit(1)
                .minimumScaleFactor(0.75)
            }
          }
        }
        DynamicIslandExpandedRegion(.trailing) {
          if isListening {
            if playingNow, validRange {
              Text(timerInterval: startDate...endDate, countsDown: true)
                .font(.headline.monospacedDigit())
                .foregroundColor(jadeTint)
            } else {
              Text("⏸")
                .font(.headline)
                .foregroundColor(inkSecondary)
            }
          } else if isMeditation, validRange {
            Text(timerInterval: startDate...endDate, countsDown: true)
              .font(.headline.monospacedDigit())
              .foregroundColor(goldTint)
          } else {
            Text(startDate, style: .timer)
              .font(.headline.monospacedDigit())
              .foregroundColor(jadeTint)
          }
        }
        DynamicIslandExpandedRegion(.bottom) {
          if isListening {
            VStack(alignment: .leading, spacing: 5) {
              Text(isZh ? context.state.stageTitleZh : context.state.stageTitleEn)
                .font(.subheadline.bold())
                .foregroundColor(inkPrimary)
                .lineLimit(2)
              if let next = context.state.nextLine, !next.isEmpty {
                Text(next)
                  .font(.caption)
                  .foregroundColor(inkSecondary)
                  .lineLimit(1)
                  .minimumScaleFactor(0.75)
              }
              if playingNow, validRange {
                ProgressView(timerInterval: startDate...endDate, countsDown: false) {
                  EmptyView()
                }
                .tint(jadeTint)
              }
            }
          } else {
            VStack(spacing: 6) {
              HStack {
                Text(isZh ? context.state.stageTitleZh : context.state.stageTitleEn)
                  .font(.subheadline.bold())
                  .lineLimit(1)
                  .minimumScaleFactor(0.75)
                Spacer()
                Text(
                  isMeditation
                    ? (isZh ? (isHant ? "觀息入定" : "观息入定") : "Zen Sit")
                    : (isZh ? (isHant ? "過午修心 · \(safeHours)h" : "过午修心 · \(safeHours)h") : "NoonFast · \(safeHours)h")
                )
                .font(.caption)
                .foregroundColor(.secondary)
              }
              if validRange {
                ProgressView(timerInterval: startDate...endDate, countsDown: isMeditation) {
                  EmptyView()
                }
                .tint(isMeditation ? goldTint : jadeTint)
              }
            }
          }
        }
      } compactLeading: {
        Group {
          if isListening {
            Text("♪")
              .font(.caption2.bold())
              .foregroundColor(goldTint)
          } else {
            Text(isZh ? (isMeditation ? (isHant ? "禪" : "禅") : "午") : (isMeditation ? "Z" : "F"))
              .font(.caption2.bold())
              .foregroundColor(isMeditation ? goldTint : jadeTint)
          }
        }
        .accessibilityLabel(
          isListening
            ? (isZh ? (isHant ? "聽經播放中" : "听经播放中") : "Listening")
            : (isMeditation ? (isZh ? (isHant ? "打坐靜修中" : "打坐静修中") : "Zen sitting") : (isZh ? (isHant ? "過午修整中" : "过午修整中") : "Fasting"))
        )
      } compactTrailing: {
        if isListening {
          if playingNow, validRange {
            Text(timerInterval: startDate...endDate, countsDown: true)
              .font(.caption2.monospacedDigit())
              .foregroundColor(jadeTint)
              .frame(maxWidth: 46)
          } else {
            Text("⏸")
              .font(.caption2)
              .foregroundColor(inkSecondary)
          }
        } else if isMeditation, validRange {
          Text(timerInterval: startDate...endDate, countsDown: true)
            .font(.caption2.monospacedDigit())
            .foregroundColor(goldTint)
            .frame(maxWidth: 46)
        } else {
          Text(startDate, style: .timer)
            .font(.caption2.monospacedDigit())
            .foregroundColor(jadeTint)
            .frame(maxWidth: 46)
        }
      } minimal: {
        Group {
          if isListening {
            Text("♪")
              .font(.caption2.bold())
              .foregroundColor(goldTint)
          } else {
            Text(isZh ? (isMeditation ? (isHant ? "禪" : "禅") : "午") : (isMeditation ? "Z" : "F"))
              .font(.caption2.bold())
              .foregroundColor(isMeditation ? goldTint : jadeTint)
          }
        }
        .accessibilityLabel(
          isListening
            ? (isZh ? (isHant ? "聽經播放中" : "听经播放中") : "Listening")
            : (isMeditation ? (isZh ? (isHant ? "打坐靜修" : "打坐静修") : "Zen sit") : (isZh ? (isHant ? "過午斷食" : "过午断食") : "NoonFast"))
        )
      }
    }
  }
}
