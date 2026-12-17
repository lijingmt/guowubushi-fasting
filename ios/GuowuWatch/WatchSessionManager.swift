import Foundation
import StoreKit
import WatchConnectivity
import WatchKit

final class WatchSessionManager: NSObject, ObservableObject, WCSessionDelegate {
  static let shared = WatchSessionManager()

  private static let proProductIds: Set<String> = [
    "com.guowu.fasting.pro.yearly",
    "com.guowu.fasting.pro.monthly",
  ]
  private static let liteProductIds: Set<String> = [
    "com.guowu.fasting.lite.yearly",
    "com.guowu.fasting.lite.monthly",
  ]

  private let storageKey = "guowu_watch_local_state_v1"
  private static let maxIncomingPayloadBytes = 65_536

  @Published var state: WatchState
  @Published var isPhoneReachable: Bool = false
  @Published var lastSyncAt: Date? = nil
  @Published var isRefreshingEntitlements: Bool = false

  private var phoneSyncedTier: String = "free"
  private var storeKitTier: String = "free"
  private var transactionListenerTask: Task<Void, Never>? = nil
  private let outboundLock = NSLock()
  private var pendingOutboundActions: [[String: Any]] = []

  private override init() {
    if let data = UserDefaults.standard.data(forKey: storageKey),
       var decoded = try? JSONDecoder().decode(WatchState.self, from: data) {
      let today = WatchState.todayString()
      if decoded.lastDayString != today {
        decoded.todayWaterMl = 0
        decoded.todayMeditationMinutes = 0
        decoded.todayCravingSurvivedCount = 0
        decoded.hasCheckedToday = false
        decoded.lastDayString = today
      }
      self.state = decoded
    } else {
      self.state = WatchState.defaultState
    }
    super.init()
  }

  deinit {
    transactionListenerTask?.cancel()
  }

  func activate() {
    refreshStoreKitEntitlements(syncAppleID: false)
    if transactionListenerTask == nil {
      transactionListenerTask = Task { [weak self] in
        for await update in Transaction.updates {
          if case .verified(let tx) = update {
            await tx.finish()
          }
          self?.refreshStoreKitEntitlements(syncAppleID: false)
        }
      }
    }
    guard WCSession.isSupported() else { return }
    let session = WCSession.default
    session.delegate = self
    session.activate()
    DispatchQueue.main.async { [weak self] in
      self?.isPhoneReachable = session.isReachable
    }
    if session.activationState == .activated,
       let jsonString = session.receivedApplicationContext["stateJson"] as? String {
      applyIncomingStateJson(jsonString)
    }
  }

  func requestFreshSync() {
    guard WCSession.isSupported() else { return }
    let session = WCSession.default
    if session.activationState == .activated && session.isReachable {
      session.sendMessage(
        ["type": "sync_request", "actionId": UUID().uuidString, "timestamp": Date().timeIntervalSince1970 * 1000],
        replyHandler: nil,
        errorHandler: nil
      )
    }
  }

  func startFasting(durationHours: Double = 16) {
    ensureTodayBucket()
    let safeHours = (durationHours.isFinite && durationHours > 0) ? min(72, max(1, durationHours)) : 16
    let nowMs = Date().timeIntervalSince1970 * 1000
    state.mode = "fasting"
    state.fastStartEpochMs = nowMs
    state.fastEndEpochMs = nowMs + safeHours * 3600_000
    state.targetDurationHours = safeHours
    persistState()
    WKInterfaceDevice.current().play(.start)
    dispatchAction(type: "start_fasting", payload: ["durationHours": safeHours])
  }

  func completeFasting() {
    ensureTodayBucket()
    state.mode = "eating"
    state.fastStartEpochMs = nil
    state.fastEndEpochMs = nil
    state.hasCheckedToday = true
    persistState()
    WKInterfaceDevice.current().play(.success)
    dispatchAction(type: "complete_fasting", payload: [:])
  }

  func cancelFasting() {
    ensureTodayBucket()
    state.mode = "eating"
    state.fastStartEpochMs = nil
    state.fastEndEpochMs = nil
    persistState()
    WKInterfaceDevice.current().play(.stop)
    dispatchAction(type: "cancel_fasting", payload: [:])
  }

  func addWater(amountMl: Int = 250) {
    guard amountMl > 0 else { return }
    let safeAmount = min(2000, amountMl)
    ensureTodayBucket()
    state.todayWaterMl += safeAmount
    persistState()
    WKInterfaceDevice.current().play(.click)
    dispatchAction(type: "add_water", payload: ["amountMl": safeAmount, "drinkType": "water"])
  }

  func recordDailyCheckIn() {
    ensureTodayBucket()
    if !state.hasCheckedToday {
      state.currentStreak += 1
    }
    state.hasCheckedToday = true
    persistState()
    WKInterfaceDevice.current().play(.success)
    dispatchAction(type: "daily_checkin", payload: ["completed": true])
  }

  func recordCravingSurvived() {
    ensureTodayBucket()
    state.todayCravingSurvivedCount += 1
    persistState()
    WKInterfaceDevice.current().play(.success)
    dispatchAction(type: "record_craving", payload: ["survived": true, "durationSec": 60])
  }

  func recordCompletedMeditation(minutes: Int, modeRaw: String, hour: Int, savedToHealthOnWatch: Bool) {
    ensureTodayBucket()
    state.todayMeditationMinutes += max(1, minutes)
    persistState()
    dispatchAction(
      type: "complete_meditation",
      payload: [
        "durationMinutes": max(1, minutes),
        "mode": modeRaw,
        "hour": hour,
        "savedToHealthOnWatch": savedToHealthOnWatch,
      ]
    )
  }

  private func ensureTodayBucket() {
    let today = WatchState.todayString()
    if state.lastDayString != today {
      state.todayWaterMl = 0
      state.todayMeditationMinutes = 0
      state.todayCravingSurvivedCount = 0
      state.hasCheckedToday = false
      state.lastDayString = today
    }
  }

  private func persistState() {
    state.updatedAt = Date().timeIntervalSince1970 * 1000
    if let encoded = try? JSONEncoder().encode(state) {
      UserDefaults.standard.set(encoded, forKey: storageKey)
    }
  }

  private func deliverOutboundMessage(_ message: [String: Any], via session: WCSession) {
    if session.isReachable {
      session.sendMessage(message, replyHandler: nil) { _ in
        // Fallback to guaranteed background delivery if live channel drops
        session.transferUserInfo(message)
      }
    } else {
      session.transferUserInfo(message)
    }
  }

  private func dispatchAction(type: String, payload: [String: Any]) {
    guard WCSession.isSupported() else { return }
    let session = WCSession.default
    var message: [String: Any] = [
      "actionId": UUID().uuidString,
      "type": type,
      "timestamp": Date().timeIntervalSince1970 * 1000,
    ]
    for (k, v) in payload {
      message[k] = v
    }

    if session.activationState == .activated {
      deliverOutboundMessage(message, via: session)
    } else {
      outboundLock.lock()
      pendingOutboundActions.append(message)
      if pendingOutboundActions.count > 50 {
        pendingOutboundActions = Array(pendingOutboundActions.suffix(50))
      }
      outboundLock.unlock()
      if session.activationState == .notActivated {
        if session.delegate !== self {
          session.delegate = self
        }
        session.activate()
      }
    }
  }

  private static func tierRank(_ tier: String) -> Int {
    switch tier {
    case "pro": return 2
    case "lite": return 1
    default: return 0
    }
  }

  private static func higherTier(_ a: String, _ b: String) -> String {
    tierRank(a) >= tierRank(b) ? a : b
  }

  func refreshStoreKitEntitlements(syncAppleID: Bool = false) {
    Task { @MainActor [weak self] in
      guard let self = self else { return }
      if syncAppleID && self.isRefreshingEntitlements { return }
      if syncAppleID {
        self.isRefreshingEntitlements = true
      }
      defer {
        if syncAppleID {
          self.isRefreshingEntitlements = false
        }
      }
      if syncAppleID {
        try? await AppStore.sync()
      }
      var resolved = "free"
      for await result in Transaction.currentEntitlements {
        if case .verified(let tx) = result {
          let active = tx.revocationDate == nil && (tx.expirationDate.map { $0 > Date() } ?? true)
          guard active else { continue }
          if Self.proProductIds.contains(tx.productID) {
            resolved = Self.higherTier(resolved, "pro")
          } else if Self.liteProductIds.contains(tx.productID) {
            resolved = Self.higherTier(resolved, "lite")
          }
        }
      }
      self.storeKitTier = resolved
      let merged = Self.higherTier(self.phoneSyncedTier, resolved)
      if self.state.subscriptionTier != merged {
        self.state.subscriptionTier = merged
        self.persistState()
      }
    }
  }

  func refreshEntitlementsFromUserTap() {
    WKInterfaceDevice.current().play(.click)
    requestFreshSync()
    refreshStoreKitEntitlements(syncAppleID: true)
  }

  private func applyIncomingStateJson(_ jsonString: String) {
    guard jsonString.utf8.count <= Self.maxIncomingPayloadBytes,
          let data = jsonString.data(using: .utf8),
          let dict = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
      return
    }
    DispatchQueue.main.async { [weak self] in
      guard let self = self else { return }
      var next = self.state
      let today = WatchState.todayString()
      if next.lastDayString != today {
        next.todayWaterMl = 0
        next.todayMeditationMinutes = 0
        next.todayCravingSurvivedCount = 0
        next.hasCheckedToday = false
        next.lastDayString = today
      }

      let incomingUpdatedAt = (dict["updatedAt"] as? Double).flatMap { $0.isFinite ? $0 : nil }
      let isStaleSnapshot = incomingUpdatedAt.map { ($0 + 1500) < next.updatedAt } ?? false

      if !isStaleSnapshot {
        if let updatedAt = incomingUpdatedAt { next.updatedAt = updatedAt }
        if let mode = dict["mode"] as? String, (mode == "fasting" || mode == "eating") { next.mode = mode }
        if let targetHours = dict["targetDurationHours"] as? Double, targetHours.isFinite, targetHours > 0 {
          next.targetDurationHours = min(72, max(1, targetHours))
        }
      }
      if let cutoff = dict["cutoffHour"] as? Int { next.cutoffHour = min(23, max(0, cutoff)) }

      if !isStaleSnapshot {
        if dict["fastStartEpochMs"] is NSNull {
          next.fastStartEpochMs = nil
        } else if let startMs = dict["fastStartEpochMs"] as? Double, startMs.isFinite, startMs > 0 {
          next.fastStartEpochMs = startMs
        }

        if dict["fastEndEpochMs"] is NSNull {
          next.fastEndEpochMs = nil
        } else if let endMs = dict["fastEndEpochMs"] as? Double, endMs.isFinite, endMs > 0 {
          next.fastEndEpochMs = endMs
        }
      }

      if let stZh = dict["stageTitleZh"] as? String { next.stageTitleZh = String(stZh.prefix(80)) }
      if let stEn = dict["stageTitleEn"] as? String { next.stageTitleEn = String(stEn.prefix(80)) }
      if let scZh = dict["shichenZh"] as? String { next.shichenZh = String(scZh.prefix(40)) }
      if let scEn = dict["shichenEn"] as? String { next.shichenEn = String(scEn.prefix(40)) }
      if !isStaleSnapshot {
        if let streak = dict["currentStreak"] as? Int { next.currentStreak = min(10_000, max(0, streak)) }
        if let checked = dict["hasCheckedToday"] as? Bool { next.hasCheckedToday = checked }
      }
      if let water = dict["todayWaterMl"] as? Int { next.todayWaterMl = min(20_000, max(max(0, water), next.todayWaterMl)) }
      if let waterGoal = dict["dailyWaterGoalMl"] as? Int { next.dailyWaterGoalMl = min(10_000, max(500, waterGoal)) }
      if let medMin = dict["todayMeditationMinutes"] as? Int { next.todayMeditationMinutes = min(1_440, max(max(0, medMin), next.todayMeditationMinutes)) }
      if let craving = dict["todayCravingSurvivedCount"] as? Int { next.todayCravingSurvivedCount = min(500, max(max(0, craving), next.todayCravingSurvivedCount)) }
      if let lang = dict["language"] as? String { next.language = String(lang.prefix(16)) }
      if let tier = dict["subscriptionTier"] as? String,
         tier == "free" || tier == "lite" || tier == "pro" {
        self.phoneSyncedTier = tier
        next.subscriptionTier = Self.higherTier(tier, self.storeKitTier)
      } else {
        next.subscriptionTier = Self.higherTier(self.phoneSyncedTier, self.storeKitTier)
      }

      self.state = next
      self.lastSyncAt = Date()
      if let encoded = try? JSONEncoder().encode(next) {
        UserDefaults.standard.set(encoded, forKey: self.storageKey)
      }
    }
  }

  // MARK: - WCSessionDelegate
  func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
    DispatchQueue.main.async { [weak self] in
      self?.isPhoneReachable = session.isReachable
    }
    if activationState == .activated {
      outboundLock.lock()
      let queued = pendingOutboundActions
      pendingOutboundActions.removeAll()
      outboundLock.unlock()
      for msg in queued {
        deliverOutboundMessage(msg, via: session)
      }
      if let jsonString = session.receivedApplicationContext["stateJson"] as? String {
        applyIncomingStateJson(jsonString)
      }
    }
  }

  func sessionReachabilityDidChange(_ session: WCSession) {
    DispatchQueue.main.async { [weak self] in
      self?.isPhoneReachable = session.isReachable
    }
  }

  func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
    if let jsonString = applicationContext["stateJson"] as? String {
      applyIncomingStateJson(jsonString)
    }
  }

  func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any] = [:]) {
    if let jsonString = userInfo["stateJson"] as? String {
      applyIncomingStateJson(jsonString)
    }
  }

  func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
    if let jsonString = message["stateJson"] as? String {
      applyIncomingStateJson(jsonString)
    }
  }

  func session(_ session: WCSession, didReceiveMessage message: [String: Any], replyHandler: @escaping ([String: Any]) -> Void) {
    if let jsonString = message["stateJson"] as? String {
      applyIncomingStateJson(jsonString)
    }
    replyHandler(["ok": true])
  }
}
