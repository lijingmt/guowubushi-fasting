import SwiftUI
import WatchKit

struct CantongqiWatchView: View {
  @EnvironmentObject var sessionManager: WatchSessionManager
  @EnvironmentObject var workoutManager: MeditationWorkoutManager

  @State private var selectedHour: Int = Calendar.current.component(.hour, from: Date())
  @AppStorage(WatchAudioManager.savedSoundDefaultsKey) private var savedSoundRaw: String = WatchAmbientSound.rain.rawValue

  var body: some View {
    let zh = sessionManager.state.isZh
    let isHant = sessionManager.state.isHant
    let l10n = WatchPracticeLocalizedCopy.forLanguage(sessionManager.state.language)
    let entry = CantongqiWatchCatalog.outline(forHour: selectedHour)
    let nowHour = Calendar.current.component(.hour, from: Date())
    let accent = entry.suitabilityColor

    ScrollView {
      VStack(alignment: .leading, spacing: 8) {
        // Hour Navigator
        HStack {
          Button {
            selectedHour = (selectedHour + 23) % 24
            WKInterfaceDevice.current().play(.click)
          } label: {
            Image(systemName: "chevron.left")
              .font(.caption.weight(.bold))
              .frame(width: 24, height: 24)
          }
          .buttonStyle(.bordered)
          .accessibilityLabel(isHant ? "上一個小時" : (zh ? "上一个小时" : l10n.prevHour))

          Spacer()

          Button {
            if selectedHour != nowHour {
              selectedHour = nowHour
              WKInterfaceDevice.current().play(.click)
            }
          } label: {
            VStack(spacing: 1) {
              Text(String(format: "%02d:00 · %@", entry.hour, entry.shichenName(zh, isHant: isHant)))
                .font(.system(size: 13, weight: .bold))
                .monospacedDigit()
              Text(selectedHour == nowHour ? (isHant ? "此時火候" : (zh ? "此时火候" : l10n.currentHour)) : entry.timeRange)
                .font(.system(size: 9))
                .monospacedDigit()
                .foregroundColor(selectedHour == nowHour ? .secondary : accent)
            }
          }
          .buttonStyle(.plain)
          .accessibilityLabel(selectedHour != nowHour ? (isHant ? "返回當前時辰" : (zh ? "返回当前时辰" : l10n.jumpToCurrentHour)) : entry.timeRange)

          Spacer()

          Button {
            selectedHour = (selectedHour + 1) % 24
            WKInterfaceDevice.current().play(.click)
          } label: {
            Image(systemName: "chevron.right")
              .font(.caption.weight(.bold))
              .frame(width: 24, height: 24)
          }
          .buttonStyle(.bordered)
          .accessibilityLabel(isHant ? "下一個小時" : (zh ? "下一个小时" : l10n.nextHour))
        }

        // Hexagram + Suitability Card
        HStack {
          Text(entry.hexagramSymbol)
            .font(.title3)
          Text(entry.hexagramName(zh))
            .font(.caption2.weight(.semibold))
            .lineLimit(1)
            .minimumScaleFactor(0.75)
          Spacer()
          Text(entry.suitabilityLabel(zh, isHant: isHant, language: sessionManager.state.language))
            .font(.system(size: 10, weight: .bold))
            .padding(.horizontal, 6)
            .padding(.vertical, 2)
            .background(accent.opacity(0.22))
            .foregroundColor(accent)
            .clipShape(Capsule())
        }
        .padding(8)
        .background(Color.white.opacity(0.07))
        .cornerRadius(10)

        // Direct Start CTA matching this hour's outline (always 100% free)
        Button {
          let saved = WatchAmbientSound(rawValue: savedSoundRaw) ?? .rain
          let resolvedSound = (!saved.requiresLite || sessionManager.state.isLiteUnlocked) ? saved : .rain
          workoutManager.startMeditation(
            mode: .cantongqi,
            durationMinutes: entry.recommendedMin,
            hour: entry.hour,
            intervalMinutes: (entry.recommendedMin >= 30 && sessionManager.state.isLiteUnlocked) ? 15 : 0,
            sound: resolvedSound,
            isZh: zh
          )
        } label: {
          Label(
            isHant ? "此時起坐 (\(entry.recommendedMin)分)" : (zh ? "此时起坐 (\(entry.recommendedMin)分)" : "\(l10n.sitNowPrefix)\(entry.recommendedMin)\(l10n.sitNowSuffix)"),
            systemImage: "play.fill"
          )
          .font(.footnote.weight(.bold))
          .frame(maxWidth: .infinity)
        }
        .buttonStyle(.borderedProminent)
        .tint(accent)
        .foregroundColor(.black)

        // Posture, Breath, Mind Method
        outlineRow(icon: "figure.seated.side", title: zh ? "坐姿" : l10n.posture, text: entry.postureText(zh), color: .mint)
        outlineRow(icon: "wind", title: zh ? "呼吸" : l10n.breath, text: entry.breathText(zh), color: .cyan)
        outlineRow(icon: "flame", title: zh ? "心法" : l10n.mind, text: entry.mindText(zh), color: accent)
        outlineRow(icon: "exclamationmark.triangle.fill", title: zh ? "禁忌" : l10n.caution, text: entry.tabooText(zh), color: .red)

        // 4-Step Practice Outline
        VStack(alignment: .leading, spacing: 4) {
          Text(isHant ? "四段行持綱要" : (zh ? "四段行持纲要" : l10n.fourStepOutline))
            .font(.caption2.weight(.bold))
            .foregroundColor(accent)
          ForEach(Array(entry.steps(zh).enumerated()), id: \.offset) { idx, step in
            HStack(alignment: .top, spacing: 5) {
              Text("\(idx + 1).")
                .font(.system(size: 10, weight: .bold))
                .foregroundColor(accent)
              Text(step)
                .font(.system(size: 11))
                .foregroundColor(.primary)
            }
          }
        }
        .padding(8)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.white.opacity(0.06))
        .cornerRadius(10)

        Text(isHant ? "100% 免費傳統養生參考 · 禁熬夜憋氣" : (zh ? "100% 免费传统养生参考 · 禁熬夜憋气" : l10n.freeWellnessFooter))
          .font(.system(size: 9))
          .foregroundColor(.secondary)
          .padding(.top, 2)
      }
      .padding(.horizontal, 4)
    }
    .background(Color.black)
    .onAppear {
      selectedHour = Calendar.current.component(.hour, from: Date())
    }
  }

  @ViewBuilder
  private func outlineRow(icon: String, title: String, text: String, color: Color) -> some View {
    VStack(alignment: .leading, spacing: 2) {
      HStack(spacing: 4) {
        Image(systemName: icon)
          .font(.system(size: 10))
          .foregroundColor(color)
        Text(title)
          .font(.system(size: 10, weight: .bold))
          .foregroundColor(color)
      }
      Text(text)
        .font(.system(size: 11))
        .foregroundColor(.primary)
        .fixedSize(horizontal: false, vertical: true)
    }
    .padding(7)
    .frame(maxWidth: .infinity, alignment: .leading)
    .background(Color.white.opacity(0.06))
    .cornerRadius(9)
  }
}
