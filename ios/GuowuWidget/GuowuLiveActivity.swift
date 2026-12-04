import ActivityKit
import SwiftUI
import WidgetKit

@available(iOS 16.2, *)
struct GuowuFastingLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: GuowuFastingAttributes.self) { context in
      let startDate = Date(timeIntervalSince1970: context.state.startTimeMs / 1000.0)
      let endDate = Date(timeIntervalSince1970: context.state.endTimeMs / 1000.0)
      let isZh = context.state.language.hasPrefix("zh")
      let isMeditation = context.state.mode == "meditation"
      let accentColor = isMeditation
        ? Color(red: 0.52, green: 0.38, blue: 0.16)
        : Color(red: 0.78, green: 0.55, blue: 0.20)
      let primaryJade = Color(red: 0.15, green: 0.35, blue: 0.28)

      VStack(spacing: 8) {
        HStack(spacing: 12) {
          VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 6) {
              Text(isMeditation ? "禅" : "日")
                .font(.system(size: 11, weight: .bold))
                .foregroundColor(.white)
                .frame(width: 18, height: 18)
                .background(primaryJade)
                .clipShape(Circle())
              Text(context.attributes.sessionLabel)
                .font(.caption.bold())
                .foregroundColor(accentColor)
              Text("· \(isZh ? context.state.shichenZh : context.state.shichenEn)")
                .font(.caption)
                .foregroundColor(.secondary)
                .lineLimit(1)
            }
            Text(isZh ? context.state.stageTitleZh : context.state.stageTitleEn)
              .font(.headline.bold())
              .foregroundColor(.primary)
              .lineLimit(1)
          }
          Spacer()
          VStack(alignment: .trailing, spacing: 2) {
            if isMeditation, endDate > startDate {
              Text(timerInterval: startDate...endDate, countsDown: true)
                .font(.system(size: 22, weight: .heavy, design: .rounded))
                .monospacedDigit()
                .foregroundColor(primaryJade)
              Text(isZh ? "打坐倒计时" : "Zen Timer")
                .font(.caption2)
                .foregroundColor(.secondary)
            } else {
              Text(startDate, style: .timer)
                .font(.system(size: 22, weight: .heavy, design: .rounded))
                .monospacedDigit()
                .foregroundColor(primaryJade)
              Text(isZh ? "目标 \(Int(context.state.targetHours))h" : "Goal \(Int(context.state.targetHours))h")
                .font(.caption2)
                .foregroundColor(.secondary)
            }
          }
        }
        if endDate > startDate {
          ProgressView(timerInterval: startDate...endDate, countsDown: isMeditation) {
            EmptyView()
          }
          .tint(isMeditation ? accentColor : primaryJade)
        }
      }
      .padding(14)
      .activityBackgroundTint(Color(red: 0.97, green: 0.95, blue: 0.91))
      .activitySystemActionForegroundColor(primaryJade)
    } dynamicIsland: { context in
      let startDate = Date(timeIntervalSince1970: context.state.startTimeMs / 1000.0)
      let endDate = Date(timeIntervalSince1970: context.state.endTimeMs / 1000.0)
      let isZh = context.state.language.hasPrefix("zh")
      let isMeditation = context.state.mode == "meditation"
      let jadeTint = Color(red: 0.45, green: 0.74, blue: 0.62)
      let goldTint = Color(red: 0.85, green: 0.68, blue: 0.35)

      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          HStack(spacing: 4) {
            Text(isMeditation ? "禅修" : "午")
              .font(.caption.bold())
              .foregroundColor(isMeditation ? goldTint : jadeTint)
            Text(isZh ? context.state.shichenZh : context.state.shichenEn)
              .font(.caption.bold())
              .lineLimit(1)
          }
        }
        DynamicIslandExpandedRegion(.trailing) {
          if isMeditation, endDate > startDate {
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
          VStack(spacing: 6) {
            HStack {
              Text(isZh ? context.state.stageTitleZh : context.state.stageTitleEn)
                .font(.subheadline.bold())
                .lineLimit(1)
              Spacer()
              Text(
                isMeditation
                  ? (isZh ? "观息入定" : "Zen Sit")
                  : (isZh ? "过午修心 · \(Int(context.state.targetHours))h" : "NoonFast · \(Int(context.state.targetHours))h")
              )
              .font(.caption)
              .foregroundColor(.secondary)
            }
            if endDate > startDate {
              ProgressView(timerInterval: startDate...endDate, countsDown: isMeditation) {
                EmptyView()
              }
              .tint(isMeditation ? goldTint : jadeTint)
            }
          }
        }
      } compactLeading: {
        Text(isMeditation ? "禅" : "午")
          .font(.caption2.bold())
          .foregroundColor(isMeditation ? goldTint : jadeTint)
      } compactTrailing: {
        if isMeditation, endDate > startDate {
          Text(timerInterval: startDate...endDate, countsDown: true)
            .font(.caption2.monospacedDigit())
            .frame(maxWidth: 46)
        } else {
          Text(startDate, style: .timer)
            .font(.caption2.monospacedDigit())
            .frame(maxWidth: 46)
        }
      } minimal: {
        Text(isMeditation ? "禅" : "午")
          .font(.caption2.bold())
      }
    }
  }
}
