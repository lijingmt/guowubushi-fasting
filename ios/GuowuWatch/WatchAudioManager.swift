import AVFoundation
import Foundation
import WatchKit

enum WatchAmbientSound: String, CaseIterable, Identifiable {
  case rain = "rain"
  case ocean = "ocean"
  case insects = "insects"
  case birds = "birds"
  case amitabhaChant = "amitabha_chant"
  case bellOnly = "bell_only"
  case silent = "silent"

  var id: String { rawValue }

  var resourceName: String? {
    switch self {
    case .rain: return "watch_rain"
    case .ocean: return "watch_ocean"
    case .insects: return "watch_insects"
    case .birds: return "watch_birds"
    case .amitabhaChant, .bellOnly, .silent: return nil
    }
  }

  var remoteCacheFileName: String? {
    self == .amitabhaChant ? "amitabha_chant.mp3" : nil
  }

  var remoteURLString: String? {
    self == .amitabhaChant ? "https://guowubushi.net/audio/scriptures/amitabha_chant.mp3" : nil
  }

  var hasBell: Bool {
    self != .silent
  }

  var requiresLite: Bool {
    self == .ocean || self == .insects || self == .birds
  }

  var iconName: String {
    switch self {
    case .rain: return "cloud.rain.fill"
    case .ocean: return "water.waves"
    case .insects: return "moon.stars.fill"
    case .birds: return "bird.fill"
    case .amitabhaChant: return "music.note.list"
    case .bellOnly: return "bell.fill"
    case .silent: return "speaker.slash.fill"
    }
  }

  func title(_ zh: Bool, isHant: Bool = false, language: String? = nil) -> String {
    if zh {
      switch self {
      case .rain: return isHant ? "微雨輕音" : "微雨轻音"
      case .ocean: return isHant ? "松濤海潮" : "松涛海潮"
      case .insects: return isHant ? "夜靜蟲鳴" : "夜静虫鸣"
      case .birds: return isHant ? "晨林鳥語" : "晨林鸟语"
      case .amitabhaChant: return isHant ? "南無阿彌陀佛" : "南无阿弥陀佛"
      case .bellOnly: return isHant ? "僅起止禪鐘" : "仅起止禅钟"
      case .silent: return isHant ? "靜音僅震動" : "静音仅震动"
      }
    }
    if let lang = language {
      let l10n = WatchCatalogLocalizedCopy.forLanguage(lang)
      switch self {
      case .rain: return l10n.soundRain
      case .ocean: return l10n.soundOcean
      case .insects: return l10n.soundInsects
      case .birds: return l10n.soundBirds
      case .amitabhaChant: return l10n.soundAmitabha
      case .bellOnly: return l10n.soundBellOnly
      case .silent: return l10n.soundSilent
      }
    }
    switch self {
    case .rain: return "Gentle Rain"
    case .ocean: return "Soft Ocean"
    case .insects: return "Night Crickets"
    case .birds: return "Morning Birds"
    case .amitabhaChant: return "Amitabha Chant"
    case .bellOnly: return "Bell Only"
    case .silent: return "Silent (Haptic)"
    }
  }

  func buttonLabel(_ zh: Bool, isHant: Bool = false, language: String? = nil) -> String {
    let prefix: String
    if zh {
      prefix = isHant ? "音聲" : "音声"
    } else if let lang = language {
      prefix = WatchCatalogLocalizedCopy.forLanguage(lang).audioPrefix
    } else {
      prefix = "Audio"
    }
    return "\(prefix): \(title(zh, isHant: isHant, language: language))"
  }
}

final class WatchAudioManager: NSObject, ObservableObject {
  static let shared = WatchAudioManager()
  static let savedSoundDefaultsKey = "guowu_watch_sound"

  static var savedSound: WatchAmbientSound {
    if let raw = UserDefaults.standard.string(forKey: savedSoundDefaultsKey),
       let sound = WatchAmbientSound(rawValue: raw) {
      return sound
    }
    return .rain
  }

  @Published var isMuted: Bool = false
  @Published var currentSound: WatchAmbientSound = .rain
  @Published var ambientVolume: Float = 0.28 // Soft background level suited for wrist speaker

  private var ambientPlayer: AVAudioPlayer?
  private var bellPlayer: AVAudioPlayer?
  private var isSessionPlaying: Bool = false
  private var isPaused: Bool = false
  private var sessionGeneration: UInt64 = 0
  private var activeDownloadTask: URLSessionDownloadTask? = nil
  private var deactivationWorkItem: DispatchWorkItem? = nil

  private override init() {
    super.init()
  }

  deinit {
    deactivationWorkItem?.cancel()
    activeDownloadTask?.cancel()
    stopPlayersOnly()
  }

  func configureSession(active: Bool) {
    let session = AVAudioSession.sharedInstance()
    do {
      if active {
        try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
        try session.setActive(true)
      } else {
        try session.setActive(false, options: .notifyOthersOnDeactivation)
      }
    } catch {
      // Best effort: Watch simulator or strict lock modes still allow haptic fallback
    }
  }

  func startSessionAudio(sound: WatchAmbientSound) {
    deactivationWorkItem?.cancel()
    deactivationWorkItem = nil
    stopPlayersOnly()
    activeDownloadTask?.cancel()
    activeDownloadTask = nil
    sessionGeneration &+= 1
    let expectedGeneration = sessionGeneration
    isPaused = false
    isSessionPlaying = (sound != .silent)
    currentSound = sound
    isMuted = (sound == .silent)

    guard sound != .silent else {
      configureSession(active: false)
      return
    }

    configureSession(active: true)

    if sound.hasBell {
      playBell(volume: 0.40)
    }

    if let resource = sound.resourceName,
       let url = audioURL(named: resource),
       let player = try? AVAudioPlayer(contentsOf: url) {
      player.numberOfLoops = -1
      player.volume = 0.0
      player.prepareToPlay()
      player.play()
      player.setVolume(ambientVolume, fadeDuration: 1.6)
      ambientPlayer = player
    } else if sound == .amitabhaChant {
      playRemoteCachedScripture(sound, expectedGeneration: expectedGeneration)
    }
  }

  private func playRemoteCachedScripture(
    _ sound: WatchAmbientSound,
    expectedGeneration: UInt64,
    allowCorruptRetry: Bool = true
  ) {
    guard let cacheName = sound.remoteCacheFileName,
          let urlStr = sound.remoteURLString,
          let remoteURL = URL(string: urlStr),
          let cacheDir = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first else {
      return
    }
    let localURL = cacheDir.appendingPathComponent(cacheName)
    var startRemoteDownload: (() -> Void)?

    let startLocalPlayer: (URL, Bool) -> Void = { [weak self] fileURL, retryOnFailure in
      DispatchQueue.main.async {
        defer { startRemoteDownload = nil }
        guard let self,
              self.isSessionPlaying,
              self.sessionGeneration == expectedGeneration,
              self.currentSound == .amitabhaChant,
              !self.isMuted else {
          return
        }
        if let player = try? AVAudioPlayer(contentsOf: fileURL) {
          player.numberOfLoops = -1
          player.volume = 0.0
          player.prepareToPlay()
          if !self.isPaused {
            player.play()
            player.setVolume(self.ambientVolume, fadeDuration: 1.6)
          }
          self.ambientPlayer = player
        } else {
          try? FileManager.default.removeItem(at: fileURL)
          if retryOnFailure {
            startRemoteDownload?()
          }
        }
      }
    }

    startRemoteDownload = { [weak self] in
      guard let self,
            self.isSessionPlaying,
            self.sessionGeneration == expectedGeneration,
            self.currentSound == .amitabhaChant,
            !self.isMuted else {
        return
      }
      self.activeDownloadTask?.cancel()
      let request = URLRequest(
        url: remoteURL,
        cachePolicy: .reloadIgnoringLocalCacheData,
        timeoutInterval: 25
      )
      let task = URLSession.shared.downloadTask(with: request) { [weak self] tmpURL, response, error in
        DispatchQueue.main.async {
          if let self, self.sessionGeneration == expectedGeneration {
            self.activeDownloadTask = nil
          }
        }
        guard error == nil,
              let http = response as? HTTPURLResponse,
              (200...299).contains(http.statusCode) else {
          return
        }
        let contentType = (http.value(forHTTPHeaderField: "Content-Type") ?? "").lowercased()
        let forbiddenTypes = ["text/html", "text/plain", "application/json", "application/xml", "text/xml"]
        guard !forbiddenTypes.contains(where: { contentType.hasPrefix($0) }),
              let tmpURL,
              let attrs = try? FileManager.default.attributesOfItem(atPath: tmpURL.path),
              let size = attrs[.size] as? NSNumber,
              size.intValue >= 16384 else {
          return
        }
        try? FileManager.default.removeItem(at: localURL)
        do {
          try FileManager.default.moveItem(at: tmpURL, to: localURL)
          startLocalPlayer(localURL, false)
        } catch {}
      }
      self.activeDownloadTask = task
      task.resume()
    }

    if FileManager.default.fileExists(atPath: localURL.path) {
      startLocalPlayer(localURL, allowCorruptRetry)
      return
    }
    startRemoteDownload?()
    startRemoteDownload = nil
  }

  func pauseAmbient() {
    isPaused = true
    ambientPlayer?.pause()
  }

  func resumeAmbient() {
    isPaused = false
    guard isSessionPlaying, !isMuted, (currentSound.resourceName != nil || currentSound == .amitabhaChant) else { return }
    deactivationWorkItem?.cancel()
    deactivationWorkItem = nil
    configureSession(active: true)
    if ambientPlayer == nil && currentSound == .amitabhaChant && activeDownloadTask == nil {
      playRemoteCachedScripture(currentSound, expectedGeneration: sessionGeneration)
      return
    }
    ambientPlayer?.volume = ambientVolume
    ambientPlayer?.play()
  }

  func toggleMute() {
    isMuted.toggle()
    if !isMuted && ambientPlayer == nil && isSessionPlaying && !isPaused && currentSound == .amitabhaChant && activeDownloadTask == nil {
      configureSession(active: true)
      playRemoteCachedScripture(currentSound, expectedGeneration: sessionGeneration)
      WKInterfaceDevice.current().play(.click)
      return
    }
    if let player = ambientPlayer {
      if isMuted {
        player.setVolume(0.0, fadeDuration: 0.25)
      } else {
        configureSession(active: true)
        if isSessionPlaying && !isPaused && !player.isPlaying {
          player.play()
        }
        player.setVolume(ambientVolume, fadeDuration: 0.35)
      }
    }
    WKInterfaceDevice.current().play(.click)
  }

  func playIntervalChime() {
    guard !isMuted, currentSound.hasBell else { return }
    configureSession(active: true)
    playBell(volume: 0.22)
  }

  func completeSessionAudio(playBell shouldPlayBell: Bool) {
    isSessionPlaying = false
    isPaused = false
    sessionGeneration &+= 1
    let expectedGen = sessionGeneration
    deactivationWorkItem?.cancel()
    deactivationWorkItem = nil
    activeDownloadTask?.cancel()
    activeDownloadTask = nil
    ambientPlayer?.stop()
    ambientPlayer = nil
    if shouldPlayBell && !isMuted && currentSound.hasBell {
      configureSession(active: true)
      playBell(volume: 0.42)
      let delay = max(1.5, (bellPlayer?.duration ?? 3.0) + 0.5)
      let workItem = DispatchWorkItem { [weak self] in
        guard let self, !self.isSessionPlaying, self.sessionGeneration == expectedGen else { return }
        self.configureSession(active: false)
        self.deactivationWorkItem = nil
      }
      deactivationWorkItem = workItem
      DispatchQueue.main.asyncAfter(deadline: .now() + delay, execute: workItem)
    } else {
      configureSession(active: false)
    }
  }

  func stopAll() {
    isSessionPlaying = false
    isPaused = false
    sessionGeneration &+= 1
    deactivationWorkItem?.cancel()
    deactivationWorkItem = nil
    activeDownloadTask?.cancel()
    activeDownloadTask = nil
    stopPlayersOnly()
    configureSession(active: false)
  }

  private func stopPlayersOnly() {
    ambientPlayer?.stop()
    ambientPlayer = nil
    bellPlayer?.stop()
    bellPlayer = nil
  }

  private func playBell(volume: Float) {
    guard let url = audioURL(named: "watch_bell"),
          let player = try? AVAudioPlayer(contentsOf: url) else {
      return
    }
    player.numberOfLoops = 0
    player.volume = volume
    player.prepareToPlay()
    player.play()
    bellPlayer = player
  }

  private func audioURL(named name: String) -> URL? {
    Bundle.main.url(forResource: name, withExtension: "m4a", subdirectory: "Sounds")
      ?? Bundle.main.url(forResource: name, withExtension: "m4a")
  }
}
