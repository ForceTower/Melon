import CoreSpotlight
import SwiftUI
import UNESKit

@main
struct UNESApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate

    var body: some Scene {
        WindowGroup {
            RootView()
                .onContinueUserActivity(CSSearchableItemActionType) { activity in
                    guard let identifier =
                        activity.userInfo?[CSSearchableItemActivityIdentifier] as? String
                    else { return }
                    IntentSupport.openEntity(identifier: identifier)
                }
                // The Camera hands over a scanned link as a user activity, which onOpenURL never sees.
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    guard let url = activity.webpageURL else { return }
                    Deeplinks.open(url)
                }
                .onOpenURL { url in
                    Deeplinks.open(url)
                }
        }
    }
}
