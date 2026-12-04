import Foundation
import MediaPlayer
import React

@objc(GuowuNowPlaying)
final class GuowuNowPlaying: RCTEventEmitter {
  private var hasListeners = false
  private var commandsConfigured = false

  override init() {
    super.init()
  }

  @objc override static func requiresMainQueueSetup() -> Bool {
    false
  }

  override func supportedEvents() -> [String]! {
    ["GuowuNowPlayingCommand"]
  }

  override func startObserving() {
    hasListeners = true
  }

  override func stopObserving() {
    hasListeners = false
  }

  private func emitCommand(_ command: String) {
    guard hasListeners else { return }
    sendEvent(withName: "GuowuNowPlayingCommand", body: ["command": command])
  }

  private func ensureRemoteCommandsConfigured() {
    guard !commandsConfigured else { return }
    commandsConfigured = true
    let center = MPRemoteCommandCenter.shared()

    center.playCommand.isEnabled = true
    center.playCommand.addTarget { [weak self] _ in
      self?.emitCommand("play")
      return .success
    }

    center.pauseCommand.isEnabled = true
    center.pauseCommand.addTarget { [weak self] _ in
      self?.emitCommand("pause")
      return .success
    }

    center.togglePlayPauseCommand.isEnabled = true
    center.togglePlayPauseCommand.addTarget { [weak self] _ in
      self?.emitCommand("toggle")
      return .success
    }
  }

  @objc(updateNowPlaying:artist:durationSec:elapsedSec:isPlaying:resolver:rejecter:)
  func updateNowPlaying(
    _ title: String,
    artist: String,
    durationSec: Double,
    elapsedSec: Double,
    isPlaying: Bool,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    DispatchQueue.main.async { [weak self] in
      guard let self = self else {
        resolve(false)
        return
      }
      self.ensureRemoteCommandsConfigured()
      var info: [String: Any] = [
        MPMediaItemPropertyTitle: title,
        MPMediaItemPropertyArtist: artist,
        MPNowPlayingInfoPropertyElapsedPlaybackTime: max(0, elapsedSec),
        MPNowPlayingInfoPropertyPlaybackRate: isPlaying ? 1.0 : 0.0,
      ]
      if durationSec > 0 {
        info[MPMediaItemPropertyPlaybackDuration] = durationSec
      }
      MPNowPlayingInfoCenter.default().nowPlayingInfo = info
      resolve(true)
    }
  }

  @objc(clearNowPlaying:rejecter:)
  func clearNowPlaying(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    DispatchQueue.main.async {
      MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
      let center = MPRemoteCommandCenter.shared()
      center.playCommand.isEnabled = false
      center.pauseCommand.isEnabled = false
      center.togglePlayPauseCommand.isEnabled = false
      resolve(true)
    }
  }
}
