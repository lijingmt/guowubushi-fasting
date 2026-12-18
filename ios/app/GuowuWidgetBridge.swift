import Foundation
#if canImport(WidgetKit)
import WidgetKit
#endif
#if canImport(ActivityKit)
import ActivityKit
#endif

@objc(GuowuWidgetBridge)
final class GuowuWidgetBridge: NSObject {
  private let appGroupId = "group.com.guowu.fasting"
  private let snapshotKey = "guowu_widget_snapshot"
  private let pendingActionsKey = "guowu_widget_pending_actions"
  private let pendingLock = NSLock()
  private var lastLiveActivityTask: Task<Void, Never>?
  private var lastListeningTask: Task<Void, Never>?

  deinit {
    pendingLock.lock()
    let liveTask = lastLiveActivityTask
    let listenTask = lastListeningTask
    lastLiveActivityTask = nil
    lastListeningTask = nil
    pendingLock.unlock()
    liveTask?.cancel()
    listenTask?.cancel()
  }

  private func sanitizeTimeRange(startMs: Double, endMs: Double) -> (Double, Double) {
    let nowMs = Date().timeIntervalSince1970 * 1000.0
    let safeStart = (startMs.isFinite && startMs > 0) ? startMs : nowMs
    let safeEnd = (endMs.isFinite && endMs >= safeStart) ? endMs : safeStart
    return (safeStart, safeEnd)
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

  private func localizedSessionLabel(mode: String, language: String) -> String {
    let isZh = isChineseLang(language)
    let isHant = isTraditionalChineseLang(language)
    if isZh {
      if mode == "listening" { return isHant ? "聽經藏經閣" : "听经藏经阁" }
      if mode == "meditation" { return isHant ? "禪修打坐" : "禅修打坐" }
      return isHant ? "過午輕斷食" : "过午轻断食"
    }
    let norm = language.trimmingCharacters(in: .whitespacesAndNewlines).lowercased().replacingOccurrences(of: "_", with: "-")
    let base = norm.split(separator: "-").first.map(String.init) ?? norm
    if mode == "meditation" {
      switch base {
      case "ja": return "静坐瞑想"
      case "ko": return "명상 수행"
      case "es": return "Meditación Zen"
      case "fr": return "Méditation Zen"
      case "de": return "Zen-Meditation"
      case "pt": return "Meditação Zen"
      case "it": return "Meditazione Zen"
      case "ru": return "Дзэн-медитация"
      case "ar": return "تأمل هادئ"
      case "hi": return "ध्यान साधना"
      case "th": return "นั่งสมาธิ"
      case "vi": return "Thiền Định"
      case "id", "in": return "Meditasi Zen"
      default: return "Zen Meditation"
      }
    }
    if mode == "listening" {
      switch base {
      case "ja": return "NoonFast 音声"
      case "ko": return "NoonFast 오디오"
      case "es": return "Audio NoonFast"
      case "fr": return "Audio NoonFast"
      case "de": return "NoonFast Audio"
      case "pt": return "Áudio NoonFast"
      case "it": return "Audio NoonFast"
      case "ru": return "Аудио NoonFast"
      case "ar": return "صوتيات NoonFast"
      case "hi": return "NoonFast ऑडियो"
      case "th": return "เสียง NoonFast"
      case "vi": return "Âm thanh NoonFast"
      case "id", "in": return "Audio NoonFast"
      default: return "NoonFast Audio"
      }
    }
    return "NoonFast"
  }

  @objc static func requiresMainQueueSetup() -> Bool {
    false
  }

  @objc(updateSnapshot:resolver:rejecter:)
  func updateSnapshot(
    _ jsonString: String,
    resolver resolve: RCTPromiseResolveBlock,
    rejecter reject: RCTPromiseRejectBlock
  ) {
    let trimmed = jsonString.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !trimmed.isEmpty,
          trimmed.utf8.count <= 65_536,
          let data = trimmed.data(using: .utf8),
          (try? JSONSerialization.jsonObject(with: data)) is [String: Any] else {
      resolve(false)
      return
    }
    let defaults = UserDefaults(suiteName: appGroupId)
    defaults?.set(trimmed, forKey: snapshotKey)
    defaults?.synchronize()
    #if canImport(WidgetKit)
    if #available(iOS 14.0, *) {
      WidgetCenter.shared.reloadAllTimelines()
    }
    #endif
    resolve(true)
  }

  @objc(drainPendingWidgetActions:rejecter:)
  func drainPendingWidgetActions(
    _ resolve: RCTPromiseResolveBlock,
    rejecter reject: RCTPromiseRejectBlock
  ) {
    pendingLock.lock()
    defer { pendingLock.unlock() }
    let defaults = UserDefaults(suiteName: appGroupId)
    let items = defaults?.stringArray(forKey: pendingActionsKey) ?? []
    if !items.isEmpty {
      defaults?.removeObject(forKey: pendingActionsKey)
      defaults?.synchronize()
    }
    resolve(items)
  }

  @objc(syncLiveActivity:mode:startTimeMs:endTimeMs:targetHours:stageTitleZh:stageTitleEn:shichenZh:shichenEn:language:resolver:rejecter:)
  func syncLiveActivity(
    _ active: Bool,
    mode: String,
    startTimeMs: Double,
    endTimeMs: Double,
    targetHours: Double,
    stageTitleZh: String,
    stageTitleEn: String,
    shichenZh: String,
    shichenEn: String,
    language: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    #if canImport(ActivityKit)
    if #available(iOS 16.2, *) {
      pendingLock.lock()
      let prevTask = lastLiveActivityTask
      let task = Task { [weak self] in
        await prevTask?.value
        guard let self = self else {
          resolve(false)
          return
        }
        let currentActivities = Activity<GuowuFastingAttributes>.activities
        let nonListening = currentActivities.filter { $0.content.state.mode != "listening" }
        if !active {
          for activity in nonListening {
            await activity.end(nil, dismissalPolicy: .immediate)
          }
          resolve(true)
          return
        }

        let (safeStartMs, safeEndMs) = self.sanitizeTimeRange(startMs: startTimeMs, endMs: endTimeMs)
        let safeTargetHours = targetHours.isFinite ? max(1.0, min(72.0, targetHours)) : 16.0
        let state = GuowuFastingAttributes.ContentState(
          mode: mode,
          startTimeMs: safeStartMs,
          endTimeMs: safeEndMs,
          targetHours: safeTargetHours,
          stageTitleZh: stageTitleZh,
          stageTitleEn: stageTitleEn,
          shichenZh: shichenZh,
          shichenEn: shichenEn,
          language: language
        )
        let content = ActivityContent(state: state, staleDate: Date().addingTimeInterval(3600))

        for extra in nonListening.dropFirst() {
          await extra.end(nil, dismissalPolicy: .immediate)
        }

        let expectedLabel = self.localizedSessionLabel(mode: mode, language: language)

        if let existing = nonListening.first {
          if existing.content.state.mode == mode && existing.attributes.sessionLabel == expectedLabel {
            await existing.update(content)
            resolve(true)
            return
          } else {
            await existing.end(nil, dismissalPolicy: .immediate)
          }
        }

        guard ActivityAuthorizationInfo().areActivitiesEnabled else {
          resolve(false)
          return
        }

        do {
          _ = try Activity.request(
            attributes: GuowuFastingAttributes(sessionLabel: expectedLabel),
            content: content,
            pushType: nil
          )
          resolve(true)
        } catch {
          resolve(false)
        }
      }
      lastLiveActivityTask = task
      pendingLock.unlock()
      return
    }
    #endif
    resolve(false)
  }

  @objc(syncListeningLiveActivity:trackTitle:currentLine:nextLine:startTimeMs:endTimeMs:isPlaying:language:resolver:rejecter:)
  func syncListeningLiveActivity(
    _ active: Bool,
    trackTitle: String,
    currentLine: String,
    nextLine: String,
    startTimeMs: Double,
    endTimeMs: Double,
    isPlaying: Bool,
    language: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    #if canImport(ActivityKit)
    if #available(iOS 16.2, *) {
      pendingLock.lock()
      let prevTask = lastListeningTask
      let task = Task { [weak self] in
        await prevTask?.value
        guard let self = self else {
          resolve(false)
          return
        }
        let listeningActivities = Activity<GuowuFastingAttributes>.activities.filter {
          $0.content.state.mode == "listening"
        }
        if !active {
          for activity in listeningActivities {
            await activity.end(nil, dismissalPolicy: .immediate)
          }
          resolve(true)
          return
        }

        let (safeStartMs, safeEndMs) = self.sanitizeTimeRange(startMs: startTimeMs, endMs: endTimeMs)
        let state = GuowuFastingAttributes.ContentState(
          mode: "listening",
          startTimeMs: safeStartMs,
          endTimeMs: safeEndMs,
          targetHours: 0,
          stageTitleZh: currentLine,
          stageTitleEn: currentLine,
          shichenZh: trackTitle,
          shichenEn: trackTitle,
          language: language,
          nextLine: nextLine.isEmpty ? nil : nextLine,
          isPlaying: isPlaying
        )
        let content = ActivityContent(state: state, staleDate: Date().addingTimeInterval(1800))

        for extra in listeningActivities.dropFirst() {
          await extra.end(nil, dismissalPolicy: .immediate)
        }

        let expectedLabel = self.localizedSessionLabel(mode: "listening", language: language)

        if let existing = listeningActivities.first {
          if existing.attributes.sessionLabel == expectedLabel {
            await existing.update(content)
            resolve(true)
            return
          } else {
            await existing.end(nil, dismissalPolicy: .immediate)
          }
        }

        guard ActivityAuthorizationInfo().areActivitiesEnabled else {
          resolve(false)
          return
        }

        do {
          _ = try Activity.request(
            attributes: GuowuFastingAttributes(sessionLabel: expectedLabel),
            content: content,
            pushType: nil
          )
          resolve(true)
        } catch {
          resolve(false)
        }
      }
      lastListeningTask = task
      pendingLock.unlock()
      return
    }
    #endif
    resolve(false)
  }
}
