import Foundation
import React
import WatchConnectivity

final class GuowuWatchSessionManager: NSObject, WCSessionDelegate {
  static let shared = GuowuWatchSessionManager()

  private let pendingActionsKey = "guowu_watch_pending_actions_v1"
  private let cachedStateKey = "guowu_watch_last_state_json_v1"
  private let maxStateBytes = 65_536
  private let queueLock = NSLock()

  private weak var bridge: GuowuWatchBridge?
  private var hasListeners: Bool = false

  private override init() {
    super.init()
  }

  func setBridge(_ bridge: GuowuWatchBridge?) {
    queueLock.lock()
    self.bridge = bridge
    queueLock.unlock()
  }

  func clearBridge(_ bridge: GuowuWatchBridge) {
    queueLock.lock()
    if self.bridge === bridge {
      self.bridge = nil
      self.hasListeners = false
    }
    queueLock.unlock()
  }

  func setHasListeners(_ listening: Bool) {
    queueLock.lock()
    self.hasListeners = listening
    queueLock.unlock()
  }

  func activate() {
    guard WCSession.isSupported() else { return }
    let session = WCSession.default
    if session.delegate !== self {
      session.delegate = self
    }
    if session.activationState != .activated {
      session.activate()
    }
  }

  func pushState(_ jsonString: String) {
    let trimmed = jsonString.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !trimmed.isEmpty, trimmed.utf8.count <= maxStateBytes else { return }
    UserDefaults.standard.set(trimmed, forKey: cachedStateKey)
    guard WCSession.isSupported() else { return }
    activate()
    let session = WCSession.default
    guard session.activationState == .activated, session.isPaired, session.isWatchAppInstalled else { return }

    let context: [String: Any] = [
      "stateJson": trimmed,
      "updatedAt": Date().timeIntervalSince1970 * 1000,
    ]
    try? session.updateApplicationContext(context)
    if session.isReachable {
      session.sendMessage(["type": "state", "stateJson": trimmed], replyHandler: nil, errorHandler: nil)
    }
  }

  func getStatus() -> [String: Any] {
    guard WCSession.isSupported() else {
      return [
        "isSupported": false,
        "isPaired": false,
        "isWatchAppInstalled": false,
        "isReachable": false,
      ]
    }
    activate()
    let session = WCSession.default
    let activated = session.activationState == .activated
    return [
      "isSupported": true,
      "isPaired": activated && session.isPaired,
      "isWatchAppInstalled": activated && session.isWatchAppInstalled,
      "isReachable": activated && session.isReachable,
    ]
  }

  func drainPendingActions() -> [String] {
    queueLock.lock()
    defer { queueLock.unlock() }
    let existing = UserDefaults.standard.stringArray(forKey: pendingActionsKey) ?? []
    UserDefaults.standard.removeObject(forKey: pendingActionsKey)
    return existing
  }

  private func enqueuePendingActionLocked(_ jsonString: String, isSyncRequest: Bool) {
    var pending = UserDefaults.standard.stringArray(forKey: pendingActionsKey) ?? []
    if isSyncRequest && pending.contains(where: { $0.contains("\"sync_request\"") }) {
      return
    }
    pending.append(jsonString)
    if pending.count > 60 {
      pending = Array(pending.suffix(60))
    }
    UserDefaults.standard.set(pending, forKey: pendingActionsKey)
  }

  private func handleInboundDictionary(_ payload: [String: Any]) {
    let isSyncRequest = (payload["type"] as? String) == "sync_request"
    if isSyncRequest {
      if let cached = UserDefaults.standard.string(forKey: cachedStateKey) {
        pushState(cached)
      }
    }

    guard JSONSerialization.isValidJSONObject(payload),
          let jsonData = try? JSONSerialization.data(withJSONObject: payload, options: []),
          let jsonString = String(data: jsonData, encoding: .utf8) else {
      return
    }

    queueLock.lock()
    let activeBridge = bridge
    let listening = hasListeners
    if let activeBridge, listening {
      queueLock.unlock()
      DispatchQueue.main.async { [weak self] in
        guard let self = self else { return }
        self.queueLock.lock()
        let stillReady = (self.bridge === activeBridge && self.hasListeners)
        if !stillReady {
          self.enqueuePendingActionLocked(jsonString, isSyncRequest: isSyncRequest)
          self.queueLock.unlock()
          return
        }
        self.queueLock.unlock()
        activeBridge.emitActionJson(jsonString)
      }
      return
    }

    enqueuePendingActionLocked(jsonString, isSyncRequest: isSyncRequest)
    queueLock.unlock()
  }

  // MARK: - WCSessionDelegate
  func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
    if activationState == .activated,
       session.isPaired,
       session.isWatchAppInstalled,
       let cached = UserDefaults.standard.string(forKey: cachedStateKey) {
      try? session.updateApplicationContext([
        "stateJson": cached,
        "updatedAt": Date().timeIntervalSince1970 * 1000,
      ])
    }
  }

  func sessionDidBecomeInactive(_ session: WCSession) {}

  func sessionDidDeactivate(_ session: WCSession) {
    WCSession.default.activate()
  }

  func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
    handleInboundDictionary(message)
  }

  func session(_ session: WCSession, didReceiveMessage message: [String: Any], replyHandler: @escaping ([String: Any]) -> Void) {
    handleInboundDictionary(message)
    if let type = message["type"] as? String, type == "sync_request",
       let cached = UserDefaults.standard.string(forKey: cachedStateKey) {
      replyHandler(["ok": true, "stateJson": cached])
    } else {
      replyHandler(["ok": true])
    }
  }

  func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any] = [:]) {
    handleInboundDictionary(userInfo)
  }

  func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
    if applicationContext["type"] != nil {
      handleInboundDictionary(applicationContext)
    }
  }
}

@objc(GuowuWatchBridge)
final class GuowuWatchBridge: RCTEventEmitter {
  override init() {
    super.init()
    GuowuWatchSessionManager.shared.setBridge(self)
    GuowuWatchSessionManager.shared.activate()
  }

  override static func requiresMainQueueSetup() -> Bool {
    false
  }

  override func supportedEvents() -> [String]! {
    ["GuowuWatchAction"]
  }

  override func startObserving() {
    GuowuWatchSessionManager.shared.setHasListeners(true)
  }

  override func stopObserving() {
    GuowuWatchSessionManager.shared.setHasListeners(false)
  }

  override func invalidate() {
    GuowuWatchSessionManager.shared.clearBridge(self)
    super.invalidate()
  }

  deinit {
    GuowuWatchSessionManager.shared.clearBridge(self)
  }

  func emitActionJson(_ jsonString: String) {
    sendEvent(withName: "GuowuWatchAction", body: ["json": jsonString])
  }

  @objc(pushWatchState:resolver:rejecter:)
  func pushWatchState(
    _ jsonString: String,
    resolver resolve: RCTPromiseResolveBlock,
    rejecter reject: RCTPromiseRejectBlock
  ) {
    let trimmed = jsonString.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !trimmed.isEmpty, trimmed.utf8.count <= 65_536 else {
      resolve(false)
      return
    }
    GuowuWatchSessionManager.shared.pushState(trimmed)
    resolve(true)
  }

  @objc(drainPendingWatchActions:rejecter:)
  func drainPendingWatchActions(
    _ resolve: RCTPromiseResolveBlock,
    rejecter reject: RCTPromiseRejectBlock
  ) {
    let items = GuowuWatchSessionManager.shared.drainPendingActions()
    resolve(items)
  }

  @objc(getWatchStatus:rejecter:)
  func getWatchStatus(
    _ resolve: RCTPromiseResolveBlock,
    rejecter reject: RCTPromiseRejectBlock
  ) {
    resolve(GuowuWatchSessionManager.shared.getStatus())
  }
}
