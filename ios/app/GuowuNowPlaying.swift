import Foundation
import MediaPlayer
import React
import UIKit

@objc(GuowuNowPlaying)
final class GuowuNowPlaying: RCTEventEmitter {
  private var hasListeners = false
  private let listenersLock = NSLock()
  private var commandsConfigured = false
  private var playTarget: Any?
  private var pauseTarget: Any?
  private var toggleTarget: Any?
  private var nextTarget: Any?
  private var prevTarget: Any?
  private var cachedArtworkKey: String?
  private var cachedArtwork: MPMediaItemArtwork?

  override init() {
    super.init()
  }

  deinit {
    let tPlay = playTarget
    let tPause = pauseTarget
    let tToggle = toggleTarget
    let tNext = nextTarget
    let tPrev = prevTarget
    DispatchQueue.main.async {
      let center = MPRemoteCommandCenter.shared()
      if let tPlay { center.playCommand.removeTarget(tPlay) }
      if let tPause { center.pauseCommand.removeTarget(tPause) }
      if let tToggle { center.togglePlayPauseCommand.removeTarget(tToggle) }
      if let tNext { center.nextTrackCommand.removeTarget(tNext) }
      if let tPrev { center.previousTrackCommand.removeTarget(tPrev) }
    }
  }

  @objc override static func requiresMainQueueSetup() -> Bool {
    false
  }

  override func supportedEvents() -> [String]! {
    ["GuowuNowPlayingCommand"]
  }

  override func startObserving() {
    listenersLock.lock()
    hasListeners = true
    listenersLock.unlock()
  }

  override func stopObserving() {
    listenersLock.lock()
    hasListeners = false
    listenersLock.unlock()
  }

  private func emitCommand(_ command: String) {
    listenersLock.lock()
    let listening = hasListeners
    listenersLock.unlock()
    guard listening else { return }
    sendEvent(withName: "GuowuNowPlayingCommand", body: ["command": command])
  }

  private func ensureRemoteCommandsConfigured() {
    let center = MPRemoteCommandCenter.shared()
    if !commandsConfigured {
      commandsConfigured = true

      playTarget = center.playCommand.addTarget { [weak self] _ in
        self?.emitCommand("play")
        return .success
      }

      pauseTarget = center.pauseCommand.addTarget { [weak self] _ in
        self?.emitCommand("pause")
        return .success
      }

      toggleTarget = center.togglePlayPauseCommand.addTarget { [weak self] _ in
        self?.emitCommand("toggle")
        return .success
      }

      nextTarget = center.nextTrackCommand.addTarget { [weak self] _ in
        self?.emitCommand("next")
        return .success
      }

      prevTarget = center.previousTrackCommand.addTarget { [weak self] _ in
        self?.emitCommand("previous")
        return .success
      }
    }

    center.playCommand.isEnabled = true
    center.pauseCommand.isEnabled = true
    center.togglePlayPauseCommand.isEnabled = true
    center.nextTrackCommand.isEnabled = true
    center.previousTrackCommand.isEnabled = true
  }

  private func isTraditionalChineseTrack(title: String, artist: String) -> Bool {
    let markers = [
      "經", "禪", "經典", "過午不食", "金剛", "清靜", "圓通", "無量", "聽經",
      "參", "應", "門", "莊", "靜", "覺", "觀", "寶", "師", "藥", "蓮", "華",
      "壇", "陰", "黃", "嚴", "楞",
    ]
    return markers.contains { title.contains($0) || artist.contains($0) }
  }

  private func localizedNowPlayingSubtitle(hasHan: Bool, isHant: Bool) -> (subtitle: String, localeKey: String) {
    if hasHan {
      return (isHant ? "過午不食 · 聽經藏經閣" : "过午不食 · 听经藏经阁", isHant ? "zh-hant" : "zh-hans")
    }
    let norm = (Locale.preferredLanguages.first ?? "en")
      .trimmingCharacters(in: .whitespacesAndNewlines)
      .lowercased()
      .replacingOccurrences(of: "_", with: "-")
    let base = norm.split(separator: "-").first.map(String.init) ?? norm
    switch base {
    case "ja": return ("NoonFast · 東洋の智慧", "ja")
    case "ko": return ("NoonFast · 동양 지혜", "ko")
    case "es": return ("NoonFast · Sabiduría Oriental", "es")
    case "fr": return ("NoonFast · Sagesse Orientale", "fr")
    case "de": return ("NoonFast · Östliche Weisheit", "de")
    case "pt": return ("NoonFast · Sabedoria Oriental", "pt")
    case "it": return ("NoonFast · Saggezza Orientale", "it")
    case "ru": return ("NoonFast · Восточная мудрость", "ru")
    case "ar": return ("NoonFast · حكمة الشرق", "ar")
    case "hi": return ("NoonFast · प्राच्य ज्ञान", "hi")
    case "th": return ("NoonFast · ปัญญาตะวันออก", "th")
    case "vi": return ("NoonFast · Trí Tuệ Phương Đông", "vi")
    case "id", "in": return ("NoonFast · Kearifan Timur", "id")
    default: return ("NoonFast · Eastern Wisdom", "en")
    }
  }

  private func artworkForTrack(title: String, artist: String) -> MPMediaItemArtwork {
    let daoistKeywords = ["道", "参同契", "參同契", "庄子", "莊子", "黄庭", "黃庭", "阴符", "陰符", "太上", "清静", "清靜"]
    let isDaoist = daoistKeywords.contains { artist.contains($0) || title.contains($0) }
      || artist.localizedCaseInsensitiveContains("Dao")
      || title.localizedCaseInsensitiveContains("Tao")
      || title.localizedCaseInsensitiveContains("Dao")
    let isBuddhist = artist.contains("佛") || artist.localizedCaseInsensitiveContains("Buddhist") || title.contains("经") || title.contains("經") || title.localizedCaseInsensitiveContains("Sutra")
    let hasHan = title.range(of: "\\p{Han}", options: .regularExpression) != nil
    let isHant = isTraditionalChineseTrack(title: title, artist: artist)
    let traditionTag = isDaoist ? "d" : (isBuddhist ? "b" : "z")
    let subInfo = localizedNowPlayingSubtitle(hasHan: hasHan, isHant: isHant)
    let cacheKey = "\(title)|\(traditionTag)|\(hasHan ? "c" : "l")|\(isHant ? "t" : "s")|\(subInfo.localeKey)"
    if cacheKey == cachedArtworkKey, let cached = cachedArtwork {
      return cached
    }

    let size = CGSize(width: 512, height: 512)
    let zenHanSeal = isHant ? "禪" : "禅"
    let sealText = hasHan ? (isDaoist ? "道" : (isBuddhist ? "佛" : zenHanSeal)) : (isDaoist ? "DAO" : "ZEN")
    let sealFontSize: CGFloat = hasHan ? 44 : 26
    let sealYOffset: CGFloat = hasHan ? 14 : 26
    let artworkSub = subInfo.subtitle

    let image = UIGraphicsImageRenderer(size: size).image { ctx in
      let cgCtx = ctx.cgContext
      let colorSpace = CGColorSpaceCreateDeviceRGB()
      let bgColors: [CGColor] = isDaoist
        ? [
            UIColor(red: 0.11, green: 0.18, blue: 0.22, alpha: 1.0).cgColor,
            UIColor(red: 0.06, green: 0.10, blue: 0.13, alpha: 1.0).cgColor,
          ]
        : [
            UIColor(red: 0.12, green: 0.27, blue: 0.21, alpha: 1.0).cgColor,
            UIColor(red: 0.06, green: 0.14, blue: 0.11, alpha: 1.0).cgColor,
          ]
      if let gradient = CGGradient(colorsSpace: colorSpace, colors: bgColors as CFArray, locations: [0.0, 1.0]) {
        cgCtx.drawLinearGradient(
          gradient,
          start: CGPoint(x: 0, y: 0),
          end: CGPoint(x: size.width, y: size.height),
          options: []
        )
      }

      let goldColor = UIColor(red: 0.85, green: 0.72, blue: 0.45, alpha: 0.72)
      cgCtx.setStrokeColor(goldColor.cgColor)
      cgCtx.setLineWidth(3)
      cgCtx.stroke(CGRect(x: 24, y: 24, width: size.width - 48, height: size.height - 48))
      cgCtx.setLineWidth(1)
      cgCtx.stroke(CGRect(x: 34, y: 34, width: size.width - 68, height: size.height - 68))

      // Cinnabar seal badge
      let sealRect = CGRect(x: size.width / 2 - 42, y: 88, width: 84, height: 84)
      let sealBg = UIColor(red: 0.68, green: 0.19, blue: 0.16, alpha: 0.94)
      cgCtx.setFillColor(sealBg.cgColor)
      UIBezierPath(roundedRect: sealRect, cornerRadius: 16).fill()
      cgCtx.setStrokeColor(UIColor(red: 0.94, green: 0.85, blue: 0.67, alpha: 0.8).cgColor)
      cgCtx.setLineWidth(2)
      UIBezierPath(roundedRect: sealRect.insetBy(dx: 5, dy: 5), cornerRadius: 12).stroke()

      let sealPara = NSMutableParagraphStyle()
      sealPara.alignment = .center
      let sealAttrs: [NSAttributedString.Key: Any] = [
        .font: UIFont.systemFont(ofSize: sealFontSize, weight: .bold),
        .foregroundColor: UIColor(red: 0.98, green: 0.94, blue: 0.87, alpha: 1.0),
        .paragraphStyle: sealPara,
      ]
      NSString(string: sealText).draw(in: CGRect(x: sealRect.minX, y: sealRect.minY + sealYOffset, width: sealRect.width, height: 56), withAttributes: sealAttrs)

      let titlePara = NSMutableParagraphStyle()
      titlePara.alignment = .center
      titlePara.lineBreakMode = .byTruncatingTail
      let titleAttrs: [NSAttributedString.Key: Any] = [
        .font: UIFont.systemFont(ofSize: 38, weight: .bold),
        .foregroundColor: UIColor(red: 0.97, green: 0.95, blue: 0.90, alpha: 1.0),
        .paragraphStyle: titlePara,
      ]
      NSString(string: title).draw(in: CGRect(x: 48, y: 224, width: size.width - 96, height: 112), withAttributes: titleAttrs)

      let subAttrs: [NSAttributedString.Key: Any] = [
        .font: UIFont.systemFont(ofSize: 22, weight: .medium),
        .foregroundColor: UIColor(red: 0.85, green: 0.78, blue: 0.62, alpha: 0.92),
        .paragraphStyle: titlePara,
      ]
      NSString(string: artworkSub).draw(in: CGRect(x: 48, y: 368, width: size.width - 96, height: 48), withAttributes: subAttrs)
    }

    let artwork = MPMediaItemArtwork(boundsSize: size) { _ in image }
    cachedArtworkKey = cacheKey
    cachedArtwork = artwork
    return artwork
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
      let safeDuration = (durationSec.isFinite && durationSec > 0) ? durationSec : 0.0
      let rawElapsed = (elapsedSec.isFinite && elapsedSec >= 0) ? elapsedSec : 0.0
      let safeElapsed = safeDuration > 0 ? min(rawElapsed, safeDuration) : rawElapsed
      let safeTitle = String(title.prefix(200))
      let safeArtist = String(artist.prefix(160))
      let hasHan = safeTitle.range(of: "\\p{Han}", options: .regularExpression) != nil
      let isHant = isTraditionalChineseTrack(title: safeTitle, artist: safeArtist)
      let albumTitle = self.localizedNowPlayingSubtitle(hasHan: hasHan, isHant: isHant).subtitle
      var info: [String: Any] = [
        MPMediaItemPropertyTitle: safeTitle,
        MPMediaItemPropertyArtist: safeArtist,
        MPMediaItemPropertyAlbumTitle: albumTitle,
        MPNowPlayingInfoPropertyElapsedPlaybackTime: safeElapsed,
        MPNowPlayingInfoPropertyPlaybackRate: isPlaying ? 1.0 : 0.0,
        MPMediaItemPropertyArtwork: self.artworkForTrack(title: safeTitle, artist: safeArtist),
      ]
      if safeDuration > 0 {
        info[MPMediaItemPropertyPlaybackDuration] = safeDuration
      }
      MPNowPlayingInfoCenter.default().nowPlayingInfo = info
      MPNowPlayingInfoCenter.default().playbackState = isPlaying ? .playing : .paused
      resolve(true)
    }
  }

  @objc(clearNowPlaying:rejecter:)
  func clearNowPlaying(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    DispatchQueue.main.async { [weak self] in
      self?.cachedArtworkKey = nil
      self?.cachedArtwork = nil
      MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
      MPNowPlayingInfoCenter.default().playbackState = .stopped
      let center = MPRemoteCommandCenter.shared()
      center.playCommand.isEnabled = false
      center.pauseCommand.isEnabled = false
      center.togglePlayPauseCommand.isEnabled = false
      center.nextTrackCommand.isEnabled = false
      center.previousTrackCommand.isEnabled = false
      resolve(true)
    }
  }
}
