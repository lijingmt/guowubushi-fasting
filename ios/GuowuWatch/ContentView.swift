import SwiftUI

struct ContentView: View {
  @EnvironmentObject var sessionManager: WatchSessionManager
  @EnvironmentObject var workoutManager: MeditationWorkoutManager
  @Binding var selectedTab: Int

  private var isPresentingMeditation: Binding<Bool> {
    Binding(
      get: { workoutManager.isActive || workoutManager.completionSummary != nil },
      set: { presented in
        if !presented && !workoutManager.isActive {
          workoutManager.dismissCompletion()
        }
      }
    )
  }

  var body: some View {
    TabView(selection: $selectedTab) {
      FastingWatchView(onOpenMeditate: { selectedTab = 1 })
        .tag(0)

      MeditationSetupView()
        .tag(1)

      CantongqiWatchView()
        .tag(2)
    }
    .tabViewStyle(.page)
    .fullScreenCover(isPresented: isPresentingMeditation) {
      ActiveMeditationView()
        .environmentObject(workoutManager)
        .environmentObject(sessionManager)
    }
  }
}
