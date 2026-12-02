import SwiftUI

@main
struct GuowuWatchApp: App {
  @StateObject private var sessionManager = WatchSessionManager.shared
  @StateObject private var workoutManager = MeditationWorkoutManager.shared
  @State private var selectedTab: Int = 0
  private let launchActiveSit: Bool

  init() {
    let args = ProcessInfo.processInfo.arguments
    var initialTab = 0
    if let idx = args.firstIndex(of: "-launchTab"), idx + 1 < args.count {
      switch args[idx + 1] {
      case "meditate": initialTab = 1
      case "cantongqi": initialTab = 2
      default: initialTab = 0
      }
    }
    _selectedTab = State(initialValue: initialTab)
    launchActiveSit = args.contains("-launchActiveSit")
  }

  var body: some Scene {
    WindowGroup {
      ContentView(selectedTab: $selectedTab)
        .environmentObject(sessionManager)
        .environmentObject(workoutManager)
        .onAppear {
          let args = ProcessInfo.processInfo.arguments
          if let langIdx = args.firstIndex(of: "-launchLang"), langIdx + 1 < args.count {
            let lang = args[langIdx + 1]
            if lang == "en" || lang == "zh" {
              sessionManager.state.language = lang
            }
          }
          if args.contains("-launchUnlocked") {
            sessionManager.state.subscriptionTier = "pro"
          }
          sessionManager.activate()
          sessionManager.requestFreshSync()
          if launchActiveSit && !workoutManager.isActive {
            workoutManager.startMeditation(
              mode: .cantongqi,
              durationMinutes: 15,
              hour: Calendar.current.component(.hour, from: Date()),
              intervalMinutes: 0,
              sound: WatchAudioManager.savedSound,
              isZh: sessionManager.state.isZh,
              initialElapsedSec: 260,
              skipPermissionPrompt: true
            )
          }
        }
        .onOpenURL { url in
          guard url.scheme == "guowuwatch" else { return }
          switch url.host {
          case "meditate":
            selectedTab = 1
          case "cantongqi":
            selectedTab = 2
          default:
            selectedTab = 0
          }
        }
    }
  }
}
