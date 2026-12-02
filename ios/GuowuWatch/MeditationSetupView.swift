import SwiftUI
import WatchKit

struct MeditationSetupView: View {
  @EnvironmentObject var sessionManager: WatchSessionManager
  @EnvironmentObject var workoutManager: MeditationWorkoutManager

  @State private var selectedMode: WatchMeditationMode = .cantongqi
  @State private var durationIndex: Double = 2 // 15 min default
  @State private var intervalChimeMinutes: Int = 30

  private let durations = WatchMeditationMode.supportedDurationsMin

  private var selectedDuration: Int {
    let idx = min(durations.count - 1, max(0, Int(durationIndex.rounded())))
    return durations[idx]
  }

  var body: some View {
    let zh = sessionManager.state.isZh
    let currentHour = Calendar.current.component(.hour, from: Date())
    let hourOutline = CantongqiWatchCatalog.outline(forHour: currentHour)

    ScrollView {
      VStack(spacing: 8) {
        Text(zh ? "起坐禅修" : "Start Sit")
          .font(.headline)
          .foregroundColor(selectedMode.accentColor)

        // 2x2 Mode Grid tuned for watch screen tap targets
        LazyVGrid(columns: [GridItem(.flexible(), spacing: 6), GridItem(.flexible(), spacing: 6)], spacing: 6) {
          ForEach(WatchMeditationMode.allCases) { mode in
            let selected = selectedMode == mode
            Button {
              selectedMode = mode
              WKInterfaceDevice.current().play(.click)
              if mode == .cantongqi,
                 let recIdx = durations.firstIndex(of: hourOutline.recommendedMin) {
                durationIndex = Double(recIdx)
              }
            } label: {
              VStack(spacing: 3) {
                Image(systemName: mode.iconName)
                  .font(.caption)
                  .foregroundColor(selected ? .black : mode.accentColor)
                Text(mode.title(zh))
                  .font(.system(size: 11, weight: .semibold))
                  .lineLimit(1)
                  .minimumScaleFactor(0.75)
              }
              .frame(maxWidth: .infinity, minHeight: 42)
              .background(selected ? mode.accentColor : Color.white.opacity(0.08))
              .foregroundColor(selected ? .black : .primary)
              .cornerRadius(10)
            }
            .buttonStyle(.plain)
          }
        }

        // Digital Crown Duration Selector (5 min to 3 hours)
        VStack(spacing: 4) {
          HStack {
            Button {
              if durationIndex >= 1 {
                durationIndex -= 1
                WKInterfaceDevice.current().play(.click)
              }
            } label: {
              Image(systemName: "minus.circle.fill")
                .font(.title3)
                .foregroundColor(.secondary)
            }
            .buttonStyle(.plain)

            Spacer()

            VStack(spacing: 1) {
              Text(WatchTimeFormatter.durationChip(selectedDuration, zh: zh))
                .font(.system(size: 20, weight: .bold, design: .rounded))
                .foregroundColor(selectedMode.accentColor)
              Text(zh ? "旋表冠调时长 (5分–3时)" : "Crown: 5m–3h")
                .font(.system(size: 9))
                .foregroundColor(.secondary)
            }

            Spacer()

            Button {
              if Int(durationIndex.rounded()) < durations.count - 1 {
                durationIndex += 1
                WKInterfaceDevice.current().play(.click)
              }
            } label: {
              Image(systemName: "plus.circle.fill")
                .font(.title3)
                .foregroundColor(.secondary)
            }
            .buttonStyle(.plain)
          }
          .padding(.horizontal, 8)
          .padding(.vertical, 6)
          .background(Color.white.opacity(0.07))
          .cornerRadius(10)
          .focusable(true)
          .digitalCrownRotation(
            $durationIndex,
            from: 0,
            through: Double(durations.count - 1),
            by: 1,
            sensitivity: .medium,
            isContinuous: false,
            isHapticFeedbackEnabled: true
          )
        }

        // Gentle interval chime selector
        Button {
          switch intervalChimeMinutes {
          case 0: intervalChimeMinutes = 15
          case 15: intervalChimeMinutes = 30
          default: intervalChimeMinutes = 0
          }
          WKInterfaceDevice.current().play(.click)
        } label: {
          HStack {
            Image(systemName: "waveform")
              .font(.caption2)
            Text(
              intervalChimeMinutes == 0
                ? (zh ? "途中震动: 仅结束" : "Taps: End Only")
                : (zh ? "途中轻震: 每\(intervalChimeMinutes)分" : "Tap: Every \(intervalChimeMinutes)m")
            )
            .font(.system(size: 11, weight: .medium))
            Spacer()
          }
          .padding(.horizontal, 10)
          .padding(.vertical, 6)
          .background(Color.white.opacity(0.07))
          .cornerRadius(8)
        }
        .buttonStyle(.plain)

        // Start CTA
        Button {
          workoutManager.startMeditation(
            mode: selectedMode,
            durationMinutes: selectedDuration,
            hour: currentHour,
            intervalMinutes: intervalChimeMinutes,
            isZh: zh
          )
        } label: {
          Label(zh ? "起坐 · 息屏保活" : "Begin Sit", systemImage: "play.fill")
            .font(.footnote.weight(.bold))
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.borderedProminent)
        .tint(selectedMode.accentColor)
        .foregroundColor(.black)

        if selectedMode == .cantongqi {
          Text("\(hourOutline.shichenName(zh)) · \(hourOutline.hexagramName(zh))")
            .font(.system(size: 10))
            .foregroundColor(.secondary)
            .lineLimit(1)
        }
      }
      .padding(.horizontal, 4)
    }
    .background(Color.black)
  }
}
