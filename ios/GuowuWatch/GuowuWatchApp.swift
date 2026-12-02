import SwiftUI

@main
struct GuowuWatchApp: App {
  @StateObject private var sessionManager = WatchSessionManager.shared
  @StateObject private var workoutManager = MeditationWorkoutManager.shared
  @State private var selectedTab: Int = 0

  var body: some Scene {
    WindowGroup {
      ContentView(selectedTab: $selectedTab)
        .environmentObject(sessionManager)
        .environmentObject(workoutManager)
        .onAppear {
          sessionManager.activate()
          sessionManager.requestFreshSync()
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
