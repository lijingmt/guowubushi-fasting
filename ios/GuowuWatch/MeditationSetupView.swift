import SwiftUI
import WatchKit

struct MeditationSetupView: View {
  @EnvironmentObject var sessionManager: WatchSessionManager
  @EnvironmentObject var workoutManager: MeditationWorkoutManager

  @State private var selectedMode: WatchMeditationMode = .cantongqi
  @State private var durationIndex: Double = 2 // 15 min default
  @State private var intervalChimeMinutes: Int = 0
  @State private var showLiteSheet: Bool = false
  @AppStorage(WatchAudioManager.savedSoundDefaultsKey) private var savedSoundRaw: String = WatchAmbientSound.rain.rawValue

  private var selectedSound: WatchAmbientSound {
    WatchAmbientSound(rawValue: savedSoundRaw) ?? .rain
  }

  private let durations = WatchMeditationMode.supportedDurationsMin

  private var selectedDuration: Int {
    let rawIdx = durationIndex.isFinite ? Int(durationIndex.rounded()) : 2
    let idx = min(durations.count - 1, max(0, rawIdx))
    return durations[idx]
  }

  var body: some View {
    let zh = sessionManager.state.isZh
    let isHant = sessionManager.state.isHant
    let l10n = WatchPracticeLocalizedCopy.forLanguage(sessionManager.state.language)
    let unlocked = sessionManager.state.isLiteUnlocked
    let durationLocked = selectedDuration > 30 && !unlocked
    let intervalLocked = intervalChimeMinutes > 0 && !unlocked
    let soundLocked = selectedSound.requiresLite && !unlocked
    let anySelectionLocked = durationLocked || intervalLocked || soundLocked
    let currentHour = Calendar.current.component(.hour, from: Date())
    let hourOutline = CantongqiWatchCatalog.outline(forHour: currentHour)

    ScrollView {
      VStack(spacing: 8) {
        HStack(spacing: 4) {
          Text(isHant ? "起坐禪修" : (zh ? "起坐禅修" : l10n.startSit))
            .font(.headline)
            .foregroundColor(selectedMode.accentColor)
          if sessionManager.state.isProUnlocked {
            Text("PRO")
              .font(.system(size: 8, weight: .bold))
              .padding(.horizontal, 4)
              .padding(.vertical, 1)
              .background(Color.yellow.opacity(0.25))
              .foregroundColor(.yellow)
              .clipShape(Capsule())
          } else if unlocked {
            Text("LITE")
              .font(.system(size: 8, weight: .bold))
              .padding(.horizontal, 4)
              .padding(.vertical, 1)
              .background(Color.green.opacity(0.25))
              .foregroundColor(.green)
              .clipShape(Capsule())
          }
        }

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
                Text(mode.title(zh, isHant: isHant, language: sessionManager.state.language))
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
            .accessibilityAddTraits(selected ? .isSelected : [])
          }
        }

        // Digital Crown Duration Selector (5 min to 3 hours)
        VStack(spacing: 4) {
          HStack {
            let safeIdx = durationIndex.isFinite ? Int(durationIndex.rounded()) : 2
            Button {
              if durationIndex.isFinite, safeIdx >= 1 {
                durationIndex = Double(safeIdx - 1)
                WKInterfaceDevice.current().play(.click)
              } else if !durationIndex.isFinite {
                durationIndex = 2
              }
            } label: {
              Image(systemName: "minus.circle.fill")
                .font(.title3)
                .foregroundColor(.secondary)
            }
            .buttonStyle(.plain)
            .disabled(!durationIndex.isFinite || safeIdx < 1)
            .accessibilityLabel(isHant ? "減少打坐時長" : (zh ? "减少打坐时长" : l10n.decreaseDuration))

            Spacer()

            VStack(spacing: 1) {
              HStack(spacing: 3) {
                Text(WatchTimeFormatter.durationChip(selectedDuration, zh: zh, isHant: isHant, language: sessionManager.state.language))
                  .font(.system(size: 20, weight: .bold, design: .rounded))
                  .monospacedDigit()
                  .foregroundColor(selectedMode.accentColor)
                if durationLocked {
                  Image(systemName: "lock.fill")
                    .font(.system(size: 10))
                    .foregroundColor(.yellow)
                }
              }
              Text(durationLocked
                ? (isHant ? "Lite/Pro 解鎖 45m–3h" : (zh ? "Lite/Pro 解锁 45m–3h" : l10n.liteLockHint))
                : (isHant ? "旋錶冠調時長 (5分–3時)" : (zh ? "旋表冠调时长 (5分–3时)" : l10n.crownHint)))
                .font(.system(size: 9))
                .foregroundColor(durationLocked ? .yellow : .secondary)
            }

            Spacer()

            Button {
              if durationIndex.isFinite, safeIdx < durations.count - 1 {
                durationIndex = Double(safeIdx + 1)
                WKInterfaceDevice.current().play(.click)
              } else if !durationIndex.isFinite {
                durationIndex = 2
              }
            } label: {
              Image(systemName: "plus.circle.fill")
                .font(.title3)
                .foregroundColor(.secondary)
            }
            .buttonStyle(.plain)
            .disabled(!durationIndex.isFinite || safeIdx >= durations.count - 1)
            .accessibilityLabel(isHant ? "增加打坐時長" : (zh ? "增加打坐时长" : l10n.increaseDuration))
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
                ? (isHant ? "途中震動: 僅結束" : (zh ? "途中震动: 仅结束" : l10n.tapsEndOnly))
                : (isHant ? "途中輕震: 每\(intervalChimeMinutes)分" : (zh ? "途中轻震: 每\(intervalChimeMinutes)分" : "\(l10n.tapEveryPrefix)\(intervalChimeMinutes)\(l10n.tapEverySuffix)"))
            )
            .font(.system(size: 11, weight: .medium))
            .monospacedDigit()
            Spacer()
            if intervalLocked {
              Image(systemName: "lock.fill")
                .font(.system(size: 9))
                .foregroundColor(.yellow)
            }
          }
          .padding(.horizontal, 10)
          .padding(.vertical, 6)
          .background(Color.white.opacity(0.07))
          .cornerRadius(8)
        }
        .buttonStyle(.plain)

        // Gentle ambient sound + temple bell selector
        Button {
          let all = WatchAmbientSound.allCases
          if let idx = all.firstIndex(of: selectedSound) {
            savedSoundRaw = all[(idx + 1) % all.count].rawValue
          } else {
            savedSoundRaw = WatchAmbientSound.rain.rawValue
          }
          WKInterfaceDevice.current().play(.click)
        } label: {
          HStack {
            Image(systemName: selectedSound.iconName)
              .font(.caption2)
              .foregroundColor(selectedMode.accentColor)
            Text(selectedSound.buttonLabel(zh, isHant: isHant, language: sessionManager.state.language))
              .font(.system(size: 11, weight: .medium))
              .lineLimit(1)
              .minimumScaleFactor(0.75)
            Spacer()
            if soundLocked {
              Image(systemName: "lock.fill")
                .font(.system(size: 9))
                .foregroundColor(.yellow)
            }
          }
          .padding(.horizontal, 10)
          .padding(.vertical, 6)
          .background(Color.white.opacity(0.07))
          .cornerRadius(8)
        }
        .buttonStyle(.plain)

        // Start CTA
        Button {
          if anySelectionLocked {
            WKInterfaceDevice.current().play(.notification)
            showLiteSheet = true
            return
          }
          let startHour = Calendar.current.component(.hour, from: Date())
          workoutManager.startMeditation(
            mode: selectedMode,
            durationMinutes: selectedDuration,
            hour: startHour,
            intervalMinutes: intervalChimeMinutes,
            sound: selectedSound,
            isZh: zh
          )
        } label: {
          Label(
            anySelectionLocked
              ? (isHant ? "同步 iPhone 會員解鎖" : (zh ? "同步 iPhone 会员解锁" : l10n.unlockViaPhone))
              : (isHant ? "起坐 · 息屏保活" : (zh ? "起坐 · 息屏保活" : l10n.beginSit)),
            systemImage: anySelectionLocked ? "crown.fill" : "play.fill"
          )
            .font(.footnote.weight(.bold))
            .minimumScaleFactor(0.75)
            .lineLimit(1)
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.borderedProminent)
        .tint(anySelectionLocked ? .yellow : selectedMode.accentColor)
        .foregroundColor(.black)

        if selectedMode == .cantongqi {
          Text("\(hourOutline.shichenName(zh, isHant: isHant)) · \(hourOutline.hexagramName(zh))")
            .font(.system(size: 10))
            .foregroundColor(.secondary)
            .lineLimit(1)
            .minimumScaleFactor(0.75)
        }
      }
      .padding(.horizontal, 4)
    }
    .background(Color.black)
    .sheet(isPresented: $showLiteSheet) {
      ScrollView {
        VStack(spacing: 8) {
          Image(systemName: "sparkles")
            .font(.title3)
            .foregroundColor(.yellow)
          Text(isHant ? "清修權益隨手機同步" : (zh ? "清修权益随手机同步" : l10n.syncedWithPlan))
            .font(.footnote.weight(.bold))
          Text(isHant
            ? "45分–3小時長坐、途中提醒與海潮/蟲鳴/鳥語音聲為雅致 Lite / Pro 權益；在 iPhone 端《過午不食》訂閱後手錶自動同步解鎖，無需重複付費。"
            : (zh
              ? "45分–3小时长坐、途中提醒与海潮/虫鸣/鸟语音声为雅致 Lite / Pro 权益；在 iPhone 端《过午不食》订阅后手表自动同步解锁，无需重复付费。"
              : "45m–3h sits, interval chimes & extra soundscapes unlock automatically when you subscribe to Lite/Pro on iPhone — no double purchase."))
            .font(.system(size: 11))
            .foregroundColor(.secondary)
            .multilineTextAlignment(.center)
          Button {
            sessionManager.refreshEntitlementsFromUserTap()
          } label: {
            Text(sessionManager.isRefreshingEntitlements
              ? (zh ? "正在同步..." : l10n.syncing)
              : (isHant ? "刷新同步權益" : (zh ? "刷新同步权益" : l10n.syncPurchases)))
              .font(.system(size: 12, weight: .bold))
              .frame(maxWidth: .infinity)
          }
          .buttonStyle(.borderedProminent)
          .tint(.yellow)
          .foregroundColor(.black)
          .disabled(sessionManager.isRefreshingEntitlements)

          Button {
            if selectedDuration > 30, let idx30 = durations.firstIndex(of: 30) {
              durationIndex = Double(idx30)
            }
            if selectedSound.requiresLite {
              savedSoundRaw = WatchAmbientSound.rain.rawValue
            }
            intervalChimeMinutes = 0
            showLiteSheet = false
          } label: {
            Text(isHant ? "切回免費版 (30分 · 微雨)" : (zh ? "切回免费版 (30分 · 微雨)" : l10n.useFree))
              .font(.system(size: 11, weight: .medium))
              .frame(maxWidth: .infinity)
          }
          .buttonStyle(.bordered)
        }
        .padding(8)
      }
    }
  }
}
