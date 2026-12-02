import SwiftUI

struct ActiveMeditationView: View {
  @EnvironmentObject var workoutManager: MeditationWorkoutManager
  @EnvironmentObject var sessionManager: WatchSessionManager
  @Environment(\.isLuminanceReduced) private var isLuminanceReduced

  @State private var showEndDialog = false

  var body: some View {
    let zh = sessionManager.state.isZh

    if let summary = workoutManager.completionSummary {
      completionView(summary: summary, zh: zh)
    } else {
      sittingView(zh: zh)
    }
  }

  @ViewBuilder
  private func sittingView(zh: Bool) -> some View {
    let mode = workoutManager.activeMode
    let accent = isLuminanceReduced ? mode.accentColor.opacity(0.55) : mode.accentColor
    let outline = CantongqiWatchCatalog.outline(forHour: workoutManager.activeHour)
    let stages = outline.steps(zh)
    let stageIdx = min(stages.count - 1, max(0, workoutManager.currentStageIndex))

    ZStack {
      Color.black.ignoresSafeArea()

      // Outer progress ring hugging the watch perimeter
      Circle()
        .stroke(accent.opacity(0.14), lineWidth: isLuminanceReduced ? 4 : 6)
        .padding(4)

      Circle()
        .trim(from: 0, to: CGFloat(workoutManager.progress))
        .stroke(accent, style: StrokeStyle(lineWidth: isLuminanceReduced ? 4 : 6, lineCap: .round))
        .rotationEffect(.degrees(-90))
        .padding(4)
        .animation(.linear(duration: 0.4), value: workoutManager.progress)

      VStack(spacing: 6) {
        // Top stage indicator
        Text(mode == .cantongqi
          ? "\(stageIdx + 1)/4 · \(outline.shichenName(zh))"
          : mode.title(zh))
          .font(.system(size: 11, weight: .semibold))
          .foregroundColor(accent)

        // Clock: Always-On hides volatile seconds to save OLED & keep calm
        if isLuminanceReduced {
          Text(WatchTimeFormatter.hmShort(workoutManager.remainingSec, zh: zh))
            .font(.system(size: 28, weight: .semibold, design: .rounded))
            .foregroundColor(.white.opacity(0.75))
        } else {
          Text(WatchTimeFormatter.hms(workoutManager.remainingSec))
            .font(.system(size: 32, weight: .bold, design: .rounded))
            .monospacedDigit()
            .minimumScaleFactor(0.7)
            .foregroundColor(.white)
        }

        // Live stage cue (hidden controls in AOD dim mode)
        if mode == .cantongqi, !stages.isEmpty {
          Text(stages[stageIdx])
            .font(.system(size: 11))
            .foregroundColor(isLuminanceReduced ? .secondary.opacity(0.6) : .secondary)
            .multilineTextAlignment(.center)
            .lineLimit(2)
            .padding(.horizontal, 14)
        } else {
          Text(workoutManager.isPaused ? (zh ? "已暂停" : "Paused") : mode.subtitle(zh))
            .font(.system(size: 11))
            .foregroundColor(.secondary)
            .lineLimit(1)
        }

        if let bpm = workoutManager.currentHeartRate, !isLuminanceReduced {
          HStack(spacing: 3) {
            Image(systemName: "heart.fill")
              .font(.system(size: 9))
              .foregroundColor(.pink.opacity(0.85))
            Text("\(bpm)")
              .font(.system(size: 11, weight: .medium))
              .monospacedDigit()
              .foregroundColor(.secondary)
          }
        }

        if !isLuminanceReduced {
          HStack(spacing: 12) {
            Button {
              workoutManager.togglePause(isZh: zh)
            } label: {
              Image(systemName: workoutManager.isPaused ? "play.fill" : "pause.fill")
                .font(.footnote.weight(.bold))
                .frame(width: 44, height: 34)
            }
            .buttonStyle(.bordered)
            .tint(accent)

            Button {
              showEndDialog = true
            } label: {
              Image(systemName: "xmark")
                .font(.footnote.weight(.bold))
                .frame(width: 44, height: 34)
            }
            .buttonStyle(.bordered)
            .tint(.red)
          }
          .padding(.top, 2)
        }
      }
      .padding(10)
    }
    .confirmationDialog(
      zh ? "提前收功还是继续安坐？" : "End session early?",
      isPresented: $showEndDialog,
      titleVisibility: .visible
    ) {
      Button(zh ? "结束并保存已坐时长" : "End & Save", role: .destructive) {
        workoutManager.finishEarlyOrCancel()
      }
      Button(zh ? "继续打坐" : "Keep Sitting", role: .cancel) {}
    }
  }

  @ViewBuilder
  private func completionView(summary: CompletedMeditationSummary, zh: Bool) -> some View {
    ScrollView {
      VStack(spacing: 8) {
        Image(systemName: summary.completedFully ? "checkmark.seal.fill" : "leaf.circle.fill")
          .font(.system(size: 36))
          .foregroundColor(summary.mode.accentColor)

        Text(summary.completedFully ? (zh ? "功德圆满 · 收功" : "Session Complete") : (zh ? "收功保存" : "Saved"))
          .font(.headline)

        Text(zh
          ? "\(summary.mode.title(true)) · \(summary.actualMinutes) 分钟"
          : "\(summary.mode.title(false)) · \(summary.actualMinutes) min")
          .font(.footnote)
          .foregroundColor(summary.mode.accentColor)

        if summary.savedToHealth {
          Label(zh ? "已写入 Apple 健康正念" : "Saved to Apple Health", systemImage: "heart.fill")
            .font(.system(size: 11))
            .foregroundColor(.pink)
        }

        Label(zh ? "已排队同步回手机" : "Synced to iPhone", systemImage: "iphone.and.arrow.forward")
          .font(.system(size: 11))
          .foregroundColor(.secondary)

        Button {
          workoutManager.dismissCompletion()
        } label: {
          Text(zh ? "缓慢睁眼 · 完成" : "Done")
            .font(.footnote.weight(.bold))
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.borderedProminent)
        .tint(summary.mode.accentColor)
        .foregroundColor(.black)
        .padding(.top, 4)
      }
      .padding(.horizontal, 6)
    }
    .background(Color.black)
  }
}
