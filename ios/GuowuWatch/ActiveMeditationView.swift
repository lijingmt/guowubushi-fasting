import SwiftUI

struct ActiveMeditationView: View {
  @EnvironmentObject var workoutManager: MeditationWorkoutManager
  @EnvironmentObject var sessionManager: WatchSessionManager
  @ObservedObject private var audioManager = WatchAudioManager.shared
  @Environment(\.isLuminanceReduced) private var isLuminanceReduced

  @State private var showEndDialog = false
  @State private var showScriptureScroll = true

  var body: some View {
    let zh = sessionManager.state.isZh
    let isHant = sessionManager.state.isHant

    if let summary = workoutManager.completionSummary {
      completionView(summary: summary, zh: zh, isHant: isHant)
    } else {
      sittingView(zh: zh, isHant: isHant)
    }
  }

  @ViewBuilder
  private func sittingView(zh: Bool, isHant: Bool) -> some View {
    let l10n = WatchPracticeLocalizedCopy.forLanguage(sessionManager.state.language)
    let mode = workoutManager.activeMode
    let accent = isLuminanceReduced ? mode.accentColor.opacity(0.55) : mode.accentColor
    let outline = CantongqiWatchCatalog.outline(forHour: workoutManager.activeHour)
    let stages = outline.steps(zh)
    let stageIdx = stages.isEmpty ? 0 : min(stages.count - 1, max(0, workoutManager.currentStageIndex))
    let safeProgress = workoutManager.progress.isFinite ? min(1.0, max(0.0, workoutManager.progress)) : 0.0

    ZStack {
      Color.black.ignoresSafeArea()

      if mode == .cantongqi && !isLuminanceReduced && showScriptureScroll {
        CantongqiScrollingBackdrop(
          outline: outline,
          zh: zh,
          isHant: isHant,
          language: sessionManager.state.language,
          accent: accent,
          isPaused: workoutManager.isPaused
        )
        .ignoresSafeArea()

        // Gentle center radial vignette keeps countdown numerals crisp over scrolling text
        RadialGradient(
          gradient: Gradient(colors: [Color.black.opacity(0.76), Color.black.opacity(0.32), Color.clear]),
          center: .center,
          startRadius: 12,
          endRadius: 96
        )
        .ignoresSafeArea()
        .allowsHitTesting(false)
      }

      // Outer progress ring hugging the watch perimeter
      Circle()
        .stroke(accent.opacity(0.14), lineWidth: isLuminanceReduced ? 4 : 6)
        .padding(4)

      Circle()
        .trim(from: 0, to: CGFloat(safeProgress))
        .stroke(accent, style: StrokeStyle(lineWidth: isLuminanceReduced ? 4 : 6, lineCap: .round))
        .rotationEffect(.degrees(-90))
        .padding(4)
        .animation(.linear(duration: 0.4), value: safeProgress)

      VStack(spacing: 5) {
        // Top stage indicator (tap in Cantongqi mode to toggle scripture backdrop)
        Button {
          if mode == .cantongqi {
            showScriptureScroll.toggle()
            WKInterfaceDevice.current().play(.click)
          }
        } label: {
          HStack(spacing: 4) {
            Text(mode == .cantongqi
              ? "\(stageIdx + 1)/4 · \(outline.shichenName(zh, isHant: isHant)) \(outline.hexagramSymbol)"
              : mode.title(zh, isHant: isHant, language: sessionManager.state.language))
              .font(.system(size: 11, weight: .semibold))
              .foregroundColor(accent)
            if mode == .cantongqi && !isLuminanceReduced {
              Image(systemName: showScriptureScroll ? "text.aligncenter" : "eye.slash")
                .font(.system(size: 9))
                .foregroundColor(accent.opacity(0.75))
            }
          }
        }
        .buttonStyle(.plain)
        .accessibilityLabel(
          mode == .cantongqi
            ? (isHant ? (showScriptureScroll ? "隱藏滾動經文背景" : "顯示滾動經文背景") : (zh ? (showScriptureScroll ? "隐藏滚动经文背景" : "显示滚动经文背景") : (showScriptureScroll ? l10n.hideBackdrop : l10n.showBackdrop)))
            : mode.title(zh, isHant: isHant, language: sessionManager.state.language)
        )

        // Clock: Always-On hides volatile seconds to save OLED & keep calm
        if isLuminanceReduced {
          Text(WatchTimeFormatter.hmShort(workoutManager.remainingSec, zh: zh, isHant: isHant, language: sessionManager.state.language))
            .font(.system(size: 28, weight: .semibold, design: .rounded))
            .monospacedDigit()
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
          Text(workoutManager.isPaused ? (isHant ? "已暫停" : (zh ? "已暂停" : l10n.paused)) : mode.subtitle(zh, isHant: isHant, language: sessionManager.state.language))
            .font(.system(size: 11))
            .foregroundColor(.secondary)
            .lineLimit(1)
            .minimumScaleFactor(0.75)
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
          .accessibilityElement(children: .combine)
          .accessibilityLabel(zh ? "心率 \(bpm) 次每分" : "\(l10n.heartRateWord) \(bpm) bpm")
        }

        if !isLuminanceReduced {
          HStack(spacing: 8) {
            if workoutManager.activeSound != .silent {
              Button {
                audioManager.toggleMute()
              } label: {
                Image(systemName: audioManager.isMuted ? "speaker.slash.fill" : "speaker.wave.2.fill")
                  .font(.footnote.weight(.bold))
                  .frame(width: 38, height: 32)
              }
              .buttonStyle(.bordered)
              .tint(audioManager.isMuted ? .gray : accent)
              .accessibilityLabel(isHant ? (audioManager.isMuted ? "取消靜音" : "靜音背景音") : (zh ? (audioManager.isMuted ? "取消静音" : "静音背景音") : (audioManager.isMuted ? l10n.unmuteSound : l10n.muteSound)))
            }

            Button {
              workoutManager.togglePause(isZh: zh)
            } label: {
              Image(systemName: workoutManager.isPaused ? "play.fill" : "pause.fill")
                .font(.footnote.weight(.bold))
                .frame(width: 40, height: 32)
            }
            .buttonStyle(.bordered)
            .tint(accent)
            .accessibilityLabel(isHant ? (workoutManager.isPaused ? "繼續打坐" : "暫停打坐") : (zh ? (workoutManager.isPaused ? "继续打坐" : "暂停打坐") : (workoutManager.isPaused ? l10n.resumeMeditation : l10n.pauseMeditation)))

            Button {
              showEndDialog = true
            } label: {
              Image(systemName: "xmark")
                .font(.footnote.weight(.bold))
                .frame(width: 40, height: 32)
            }
            .buttonStyle(.bordered)
            .tint(.red)
            .accessibilityLabel(isHant ? "結束打坐" : (zh ? "结束打坐" : l10n.endMeditation))
          }
          .padding(.top, 2)
        }
      }
      .padding(10)
    }
    .confirmationDialog(
      isHant ? "提前收功還是繼續安坐？" : (zh ? "提前收功还是继续安坐？" : l10n.endEarlyConfirm),
      isPresented: $showEndDialog,
      titleVisibility: .visible
    ) {
      Button(isHant ? "結束並保存已坐時長" : (zh ? "结束并保存已坐时长" : l10n.endAndSave), role: .destructive) {
        workoutManager.finishEarlyOrCancel()
      }
      Button(isHant ? "繼續打坐" : (zh ? "继续打坐" : l10n.keepSitting), role: .cancel) {}
    }
  }

  @ViewBuilder
  private func completionView(summary: CompletedMeditationSummary, zh: Bool, isHant: Bool) -> some View {
    let l10n = WatchPracticeLocalizedCopy.forLanguage(sessionManager.state.language)
    ScrollView {
      VStack(spacing: 8) {
        Image(systemName: summary.completedFully ? "checkmark.seal.fill" : "leaf.circle.fill")
          .font(.system(size: 36))
          .foregroundColor(summary.mode.accentColor)

        Text(summary.completedFully ? (isHant ? "功德圓滿 · 收功" : (zh ? "功德圆满 · 收功" : l10n.sessionComplete)) : (zh ? "收功保存" : l10n.savedShort))
          .font(.headline)

        Text(isHant
          ? "\(summary.mode.title(true, isHant: true)) · \(summary.actualMinutes) 分鐘"
          : (zh
            ? "\(summary.mode.title(true)) · \(summary.actualMinutes) 分钟"
            : "\(summary.mode.title(false, language: sessionManager.state.language)) · \(summary.actualMinutes) \(l10n.minUnit)"))
          .font(.footnote)
          .foregroundColor(summary.mode.accentColor)

        if let startHr = summary.startHeartRate, let endHr = summary.endHeartRate {
          let delta = startHr - endHr
          Text(isHant
            ? "心率變化：\(startHr) → \(endHr) bpm" + (delta > 0 ? "（↓\(delta)）" : "")
            : (zh
              ? "心率变化：\(startHr) → \(endHr) bpm" + (delta > 0 ? "（↓\(delta)）" : "")
              : "\(l10n.hrShort): \(startHr) → \(endHr) bpm" + (delta > 0 ? " (−\(delta))" : "")))
            .font(.system(size: 11, weight: .semibold))
            .monospacedDigit()
            .foregroundColor(.pink)
        }

        if summary.savedToHealth {
          Label(isHant ? "已寫入 Apple 健康正念" : (zh ? "已写入 Apple 健康正念" : l10n.savedToAppleHealth), systemImage: "heart.fill")
            .font(.system(size: 11))
            .foregroundColor(.pink)
        }

        Label(isHant ? "已排隊同步回手機" : (zh ? "已排队同步回手机" : l10n.syncedToIphone), systemImage: "iphone.and.arrow.forward")
          .font(.system(size: 11))
          .foregroundColor(.secondary)

        Button {
          workoutManager.dismissCompletion()
        } label: {
          Text(isHant ? "緩緩睜眼 · 完成" : (zh ? "缓慢睁眼 · 完成" : l10n.done))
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

private struct BackdropHeightPreferenceKey: PreferenceKey {
  static var defaultValue: CGFloat = 0
  static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) {
    let next = nextValue()
    if next > 0 { value = next }
  }
}

struct CantongqiScrollingBackdrop: View {
  let outline: CantongqiWatchHour
  let zh: Bool
  let isHant: Bool
  let language: String
  let accent: Color
  let isPaused: Bool

  @State private var blockHeight: CGFloat = 380
  @State private var anchorDate = Date()
  @State private var pausedAt: Date? = nil
  @State private var accumulatedPause: TimeInterval = 0

  private var lines: [(tag: String, body: String)] {
    outline.scrollingLines(zh, isHant: isHant, language: language)
  }

  var body: some View {
    GeometryReader { geo in
      TimelineView(.animation(minimumInterval: 1.0 / 20.0, paused: isPaused)) { timeline in
        let livePauseDelta = pausedAt.map { max(0, timeline.date.timeIntervalSince($0)) } ?? 0
        let elapsed = max(0, timeline.date.timeIntervalSince(anchorDate) - accumulatedPause - livePauseDelta)
        let cycle = max(140, blockHeight + 18)
        let rawOffset = (elapsed * 14.0).truncatingRemainder(dividingBy: Double(cycle))
        let offsetY = rawOffset.isFinite ? -CGFloat(rawOffset) : 0

        VStack(alignment: .center, spacing: 18) {
          scriptureBlock
            .background(
              GeometryReader { inner in
                Color.clear.preference(key: BackdropHeightPreferenceKey.self, value: inner.size.height)
              }
            )
          scriptureBlock
        }
        .frame(width: max(40, geo.size.width - 28), alignment: .center)
        .padding(.horizontal, 14)
        .offset(y: offsetY)
      }
      .onAppear { if isPaused && pausedAt == nil { pausedAt = Date() } }
      .onChange(of: isPaused) { paused in
        let now = Date()
        if paused {
          if pausedAt == nil {
            pausedAt = now
          }
        } else if let startedPause = pausedAt {
          accumulatedPause += max(0, now.timeIntervalSince(startedPause))
          pausedAt = nil
        }
      }
      .frame(width: geo.size.width, height: geo.size.height, alignment: .top)
      .clipped()
      .mask(
        LinearGradient(
          gradient: Gradient(stops: [
            .init(color: .clear, location: 0.0),
            .init(color: .white, location: 0.14),
            .init(color: .white, location: 0.84),
            .init(color: .clear, location: 1.0),
          ]),
          startPoint: .top,
          endPoint: .bottom
        )
      )
      .onPreferenceChange(BackdropHeightPreferenceKey.self) { h in
        if h > 40 {
          blockHeight = h
        }
      }
    }
    .allowsHitTesting(false)
  }

  private var scriptureBlock: some View {
    VStack(spacing: 8) {
      ForEach(Array(lines.enumerated()), id: \.offset) { _, item in
        VStack(spacing: 1) {
          Text(item.tag)
            .font(.system(size: 9.5, weight: .bold))
            .foregroundColor(accent.opacity(0.42))
          Text(item.body)
            .font(.system(size: 10.5, weight: .regular))
            .foregroundColor(Color.white.opacity(0.32))
            .multilineTextAlignment(.center)
            .lineSpacing(1.5)
        }
      }
    }
  }
}
