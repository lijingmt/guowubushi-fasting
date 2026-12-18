import Foundation
import HealthKit
import UserNotifications
import WatchKit

struct CompletedMeditationSummary: Equatable {
  let mode: WatchMeditationMode
  let plannedMinutes: Int
  let actualMinutes: Int
  let savedToHealth: Bool
  let completedFully: Bool
  let startHeartRate: Int?
  let endHeartRate: Int?
}

final class MeditationWorkoutManager: NSObject, ObservableObject, HKWorkoutSessionDelegate, HKLiveWorkoutBuilderDelegate {
  static let shared = MeditationWorkoutManager()

  private let healthStore = HKHealthStore()
  private let notificationId = "guowu_watch_meditation_complete"

  @Published var isActive: Bool = false
  @Published var isPaused: Bool = false
  @Published var activeMode: WatchMeditationMode = .cantongqi
  @Published var activeHour: Int = Calendar.current.component(.hour, from: Date())
  @Published var targetDurationSec: Int = 900
  @Published var elapsedSec: Int = 0
  @Published var intervalChimeMinutes: Int = 0 // 0, 15, 30
  @Published var activeSound: WatchAmbientSound = WatchAudioManager.savedSound
  @Published var currentHeartRate: Int? = nil
  @Published var startHeartRate: Int? = nil
  @Published var currentStageIndex: Int = 0
  @Published var completionSummary: CompletedMeditationSummary? = nil

  private var sessionStartDate: Date?
  private var pauseStartedAt: Date?
  private var accumulatedPauseSec: TimeInterval = 0
  private var lastChimeStep: Int = 0
  private var lastNotifiedStageIndex: Int = 0
  private var ticker: Timer?

  private var workoutSession: HKWorkoutSession?
  private var workoutBuilder: HKLiveWorkoutBuilder?
  private var healthWriteGranted: Bool = false
  private var sessionGeneration: UInt64 = 0

  deinit {
    ticker?.invalidate()
    ticker = nil
  }

  var remainingSec: Int {
    max(0, targetDurationSec - elapsedSec)
  }

  var progress: Double {
    guard targetDurationSec > 0 else { return 0 }
    return min(1.0, max(0.0, Double(elapsedSec) / Double(targetDurationSec)))
  }

  func requestPermissionsIfNeeded(completion: @escaping () -> Void = {}) {
    UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in }

    guard HKHealthStore.isHealthDataAvailable() else {
      completion()
      return
    }
    var shareTypes: Set<HKSampleType> = [HKObjectType.workoutType()]
    if let mindfulType = HKObjectType.categoryType(forIdentifier: .mindfulSession) {
      shareTypes.insert(mindfulType)
    }
    var readTypes: Set<HKObjectType> = []
    if let hrType = HKObjectType.quantityType(forIdentifier: .heartRate) {
      readTypes.insert(hrType)
    }
    healthStore.requestAuthorization(toShare: shareTypes, read: readTypes) { [weak self] success, _ in
      DispatchQueue.main.async {
        guard let self else { return }
        self.healthWriteGranted = success
        completion()
      }
    }
  }

  func startMeditation(
    mode: WatchMeditationMode,
    durationMinutes: Int,
    hour: Int,
    intervalMinutes: Int,
    sound: WatchAmbientSound = WatchAudioManager.savedSound,
    isZh: Bool,
    initialElapsedSec: Int = 0,
    skipPermissionPrompt: Bool = false
  ) {
    stopAllInternal(resetSummary: false, stopAudio: false, discardWorkout: elapsedSec < 45)
    sessionGeneration &+= 1
    let expectedGeneration = sessionGeneration

    let safeDurationMin = min(240, max(1, durationMinutes))
    let totalSec = max(60, safeDurationMin * 60)
    let now = Date()
    let seedElapsed = min(totalSec - 5, max(0, initialElapsedSec))

    let safeInterval = max(0, intervalMinutes)

    activeMode = mode
    activeHour = ((hour % 24) + 24) % 24
    targetDurationSec = totalSec
    intervalChimeMinutes = safeInterval
    activeSound = sound
    elapsedSec = seedElapsed
    currentStageIndex = Self.stageIndex(elapsed: seedElapsed, total: totalSec)
    lastNotifiedStageIndex = currentStageIndex
    lastChimeStep = safeInterval > 0 ? (seedElapsed / (safeInterval * 60)) : 0
    currentHeartRate = skipPermissionPrompt ? 64 : nil
    startHeartRate = skipPermissionPrompt ? 72 : nil
    completionSummary = nil
    sessionStartDate = now.addingTimeInterval(-TimeInterval(seedElapsed))
    pauseStartedAt = nil
    accumulatedPauseSec = 0
    isPaused = false
    isActive = true

    WKInterfaceDevice.current().play(.start)
    if !skipPermissionPrompt {
      WatchAudioManager.shared.startSessionAudio(sound: sound)
      requestPermissionsIfNeeded { [weak self] in
        guard let self, self.isActive, self.sessionGeneration == expectedGeneration else { return }
        self.startWorkoutKeepAlive(startDate: now)
        if self.isPaused {
          self.workoutSession?.pause()
        } else {
          self.scheduleCompletionNotification(afterSeconds: TimeInterval(max(1, self.remainingSec)), isZh: isZh)
        }
      }
    }

    ticker?.invalidate()
    ticker = Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { [weak self] _ in
      self?.tick()
    }
  }

  func togglePause(isZh: Bool) {
    guard isActive else { return }
    if isPaused {
      if let pausedAt = pauseStartedAt {
        accumulatedPauseSec += max(0, Date().timeIntervalSince(pausedAt))
      }
      pauseStartedAt = nil
      isPaused = false
      workoutSession?.resume()
      WatchAudioManager.shared.resumeAmbient()
      scheduleCompletionNotification(afterSeconds: TimeInterval(max(0, remainingSec)), isZh: isZh)
      WKInterfaceDevice.current().play(.start)
    } else {
      pauseStartedAt = Date()
      isPaused = true
      workoutSession?.pause()
      WatchAudioManager.shared.pauseAmbient()
      UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [notificationId])
      WKInterfaceDevice.current().play(.stop)
    }
  }

  func finishEarlyOrCancel() {
    guard isActive else { return }
    tick()
    guard isActive else { return }
    let actualMinutes = elapsedSec >= 45 ? max(1, (elapsedSec + 30) / 60) : 0
    finalizeSession(completedFully: false, actualMinutes: actualMinutes)
  }

  func dismissCompletion() {
    completionSummary = nil
  }

  private static func stageIndex(elapsed: Int, total: Int) -> Int {
    let ratio = Double(max(0, elapsed)) / Double(max(1, total))
    if ratio < 0.25 { return 0 }
    if ratio < 0.60 { return 1 }
    if ratio < 0.95 { return 2 }
    return 3
  }

  private func tick() {
    guard isActive, !isPaused, let start = sessionStartDate else { return }
    let elapsed = max(0, Int(Date().timeIntervalSince(start) - accumulatedPauseSec))
    elapsedSec = min(targetDurationSec, elapsed)

    // Update 4-step stage progression (closing stage fixed at proportional final 5%)
    let stage = Self.stageIndex(elapsed: elapsedSec, total: targetDurationSec)
    if stage != currentStageIndex {
      currentStageIndex = stage
      if stage > lastNotifiedStageIndex {
        lastNotifiedStageIndex = stage
        WKInterfaceDevice.current().play(.click)
      }
    }

    // Optional soft interval tap (every 15 or 30 min)
    if intervalChimeMinutes > 0 && elapsedSec > 0 && elapsedSec < targetDurationSec - 10 {
      let step = elapsedSec / (intervalChimeMinutes * 60)
      if step > lastChimeStep {
        lastChimeStep = step
        WKInterfaceDevice.current().play(.click)
        WatchAudioManager.shared.playIntervalChime()
      }
    }

    if elapsedSec >= targetDurationSec {
      let plannedMin = max(1, targetDurationSec / 60)
      finalizeSession(completedFully: true, actualMinutes: plannedMin)
    }
  }

  private func finalizeSession(completedFully: Bool, actualMinutes: Int) {
    let end = Date()
    let activeDurationSec = TimeInterval(max(0, elapsedSec))
    let mindfulStart = end.addingTimeInterval(-activeDurationSec)
    let mode = activeMode
    let plannedMin = max(1, targetDurationSec / 60)
    let hour = activeHour
    let capturedStartHr = startHeartRate
    let capturedEndHr = currentHeartRate
    let shouldPlayEndBell = activeSound.hasBell && (completedFully || actualMinutes > 0)

    stopAllInternal(resetSummary: false, stopAudio: !shouldPlayEndBell, discardWorkout: actualMinutes <= 0)
    let finalizedGeneration = sessionGeneration
    if shouldPlayEndBell {
      WatchAudioManager.shared.completeSessionAudio(playBell: true)
    }

    if completedFully {
      WKInterfaceDevice.current().play(.notification)
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.85) { [weak self] in
        guard let self, self.sessionGeneration == finalizedGeneration else { return }
        WKInterfaceDevice.current().play(.success)
      }
    } else if actualMinutes > 0 {
      WKInterfaceDevice.current().play(.success)
    } else {
      WKInterfaceDevice.current().play(.stop)
    }

    guard actualMinutes > 0 else {
      completionSummary = nil
      return
    }

    saveMindfulSample(start: mindfulStart, end: end) { [weak self] savedHealth in
      DispatchQueue.main.async {
        WatchSessionManager.shared.recordCompletedMeditation(
          minutes: actualMinutes,
          modeRaw: mode.rawValue,
          hour: hour,
          savedToHealthOnWatch: savedHealth
        )
        guard let self, self.sessionGeneration == finalizedGeneration, !self.isActive else { return }
        self.completionSummary = CompletedMeditationSummary(
          mode: mode,
          plannedMinutes: plannedMin,
          actualMinutes: actualMinutes,
          savedToHealth: savedHealth,
          completedFully: completedFully,
          startHeartRate: capturedStartHr,
          endHeartRate: capturedEndHr
        )
      }
    }
  }

  private func stopAllInternal(resetSummary: Bool, stopAudio: Bool = true, discardWorkout: Bool = false) {
    sessionGeneration &+= 1
    ticker?.invalidate()
    ticker = nil
    isActive = false
    isPaused = false
    pauseStartedAt = nil
    accumulatedPauseSec = 0
    sessionStartDate = nil
    if stopAudio {
      WatchAudioManager.shared.stopAll()
    }
    UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [notificationId])
    if resetSummary {
      completionSummary = nil
    }
    if let session = workoutSession {
      session.delegate = nil
      session.end()
    }
    if let builder = workoutBuilder {
      builder.delegate = nil
      if discardWorkout {
        builder.discardWorkout()
      } else {
        builder.endCollection(withEnd: Date()) { _, _ in
          builder.finishWorkout { _, _ in }
        }
      }
    }
    workoutSession = nil
    workoutBuilder = nil
  }

  private func startWorkoutKeepAlive(startDate: Date) {
    guard HKHealthStore.isHealthDataAvailable() else { return }
    let config = HKWorkoutConfiguration()
    config.activityType = .mindAndBody
    config.locationType = .indoor
    do {
      let session = try HKWorkoutSession(healthStore: healthStore, configuration: config)
      let builder = session.associatedWorkoutBuilder()
      builder.dataSource = HKLiveWorkoutDataSource(healthStore: healthStore, workoutConfiguration: config)
      session.delegate = self
      builder.delegate = self
      workoutSession = session
      workoutBuilder = builder
      session.startActivity(with: startDate)
      builder.beginCollection(withStart: startDate) { _, _ in }
    } catch {
      // Fallback relies on Date-based elapsed calc + scheduled UNUserNotification
    }
  }

  private func saveMindfulSample(start: Date, end: Date, completion: @escaping (Bool) -> Void) {
    guard HKHealthStore.isHealthDataAvailable(),
          let mindfulType = HKObjectType.categoryType(forIdentifier: .mindfulSession),
          end.timeIntervalSince(start) >= 30 else {
      completion(false)
      return
    }
    let sample = HKCategorySample(type: mindfulType, value: HKCategoryValue.notApplicable.rawValue, start: start, end: end)
    healthStore.save(sample) { success, _ in
      completion(success)
    }
  }

  private func scheduleCompletionNotification(afterSeconds: TimeInterval, isZh: Bool) {
    UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [notificationId])
    guard afterSeconds.isFinite, afterSeconds > 5 else { return }
    let isHant = WatchSessionManager.shared.state.isHant
    let l10n = WatchPracticeLocalizedCopy.forLanguage(WatchSessionManager.shared.state.language)
    let content = UNMutableNotificationContent()
    content.title = isZh ? (isHant ? "禪修圓滿 · 收功" : "禅修圆满 · 收功") : l10n.notifCompleteTitle
    content.body = isZh ? (isHant ? "功德圓滿，緩緩睜眼、掌心捂面微搓收功。" : "功德圆满，缓缓睁眼、掌心捂面微搓收功。") : l10n.notifCompleteBody
    content.sound = .default
    let trigger = UNTimeIntervalNotificationTrigger(timeInterval: afterSeconds, repeats: false)
    let req = UNNotificationRequest(identifier: notificationId, content: content, trigger: trigger)
    UNUserNotificationCenter.current().add(req, withCompletionHandler: nil)
  }

  // MARK: - HKWorkoutSessionDelegate
  func workoutSession(_ workoutSession: HKWorkoutSession, didChangeTo toState: HKWorkoutSessionState, from fromState: HKWorkoutSessionState, date: Date) {}
  func workoutSession(_ workoutSession: HKWorkoutSession, didFailWithError error: Error) {}

  // MARK: - HKLiveWorkoutBuilderDelegate
  func workoutBuilderDidCollectEvent(_ workoutBuilder: HKLiveWorkoutBuilder) {}
  func workoutBuilder(_ workoutBuilder: HKLiveWorkoutBuilder, didCollectDataOf collectedTypes: Set<HKSampleType>) {
    guard let hrType = HKObjectType.quantityType(forIdentifier: .heartRate),
          collectedTypes.contains(hrType),
          let stats = workoutBuilder.statistics(for: hrType),
          let qty = stats.mostRecentQuantity() else { return }
    let rawBpm = qty.doubleValue(for: HKUnit(from: "count/min"))
    guard rawBpm.isFinite, rawBpm > 20, rawBpm < 260 else { return }
    let bpm = Int(rawBpm.rounded())
    DispatchQueue.main.async { [weak self] in
      guard let self, self.isActive, self.workoutBuilder === workoutBuilder else { return }
      if self.startHeartRate == nil {
        self.startHeartRate = bpm
      }
      self.currentHeartRate = bpm
    }
  }
}
