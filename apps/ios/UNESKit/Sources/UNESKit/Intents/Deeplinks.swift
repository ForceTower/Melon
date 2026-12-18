import ComposableArchitecture
import Foundation

private let log = Log.scoped("Deeplinks")

/// The backend puts the URL in the FCM `data.url` key. A URL resolves to an
/// `IntentRoute` and rides the same buffered `IntentRouter` path App Intents
/// use, which already solves cold-launch ordering (routes wait until the
/// connected shell subscribes).
public enum Deeplinks {
    /// The Live Activity's tap: the app composes it, never the backend.
    static let commuteFollowURL = URL(string: "unes://commute/follow")!

    public static func open(_ url: URL) {
        post(url.absoluteString)
    }

    /// The watch tap entry (`WatchNotifications.tapped`) deliberately bypasses
    /// this: the keychain-backed `sessionStore` is always nil on the watch, so
    /// the signed-out gate below would drop every route. Watch gating happens
    /// at route consumption instead — don't "de-duplicate" the two paths.
    static func post(_ url: String) {
        @Dependency(\.sessionStore) var sessionStore
        @Dependency(\.intentRouter) var intentRouter

        guard let route = parse(url) else {
            log.info("deeplink unparseable -> plain open")
            return
        }
        // Signed out, nothing subscribes — a buffered route would replay
        // after a later login, so don't post at all. The app still opens
        // onto onboarding, which is correct.
        guard sessionStore.current() != nil else {
            log.info("deeplink ignored signed-out")
            return
        }
        intentRouter.open(route)
        log.info("deeplink route posted kind=\(route.kindLabel)")
    }

    /// Unknown or malformed URLs resolve to nil and the link is dropped —
    /// the worst case is a plain open, never an error. Same grammar as the
    /// Android parser: scheme and host are case-insensitive, ids are not,
    /// query and fragment are ignored.
    static func parse(_ url: String) -> IntentRoute? {
        guard let schemeEnd = url.range(of: "://") else { return nil }
        let scheme = url[..<schemeEnd.lowerBound].lowercased()
        var path = url[schemeEnd.upperBound...]
        if let fragment = path.firstIndex(of: "#") { path = path[..<fragment] }
        if let query = path.firstIndex(of: "?") { path = path[..<query] }
        let segments = path.split(separator: "/").map(String.init)

        switch scheme {
        case "unes": return appRoute(segments)
        case "https": return connectRoute(segments)
        default: return nil
        }
    }

    /// The sign-in page's QR code, `https://unes.forcetower.dev/oauth/connect/{code}`:
    /// the one web link the app claims.
    private static func connectRoute(_ segments: [String]) -> IntentRoute? {
        guard segments.count == 4,
              segments[0].lowercased() == "unes.forcetower.dev",
              segments[1].lowercased() == "oauth",
              segments[2].lowercased() == "connect",
              isConnectCode(segments[3])
        else { return nil }
        return .connect(code: segments[3])
    }

    private static func isConnectCode(_ code: String) -> Bool {
        (16...128).contains(code.count) && code.allSatisfy { character in
            character.isASCII && (character.isLetter || character.isNumber || character == "-" || character == "_")
        }
    }

    private static func appRoute(_ segments: [String]) -> IntentRoute? {
        guard let host = segments.first?.lowercased() else { return nil }
        let rest = Array(segments.dropFirst())
        switch (host, rest.count) {
        case (_, 0):
            return tabRoute(host)
        case ("messages", 1):
            return .message(id: rest[0])
        case ("materials", 2) where rest[0].lowercased() == "discipline":
            return .materialsDiscipline(disciplineId: rest[1])
        case ("materials", 1):
            return .material(id: rest[0])
        case ("commute", 1) where rest[0] == "follow":
            return .commuteFollow
        default:
            return nil
        }
    }

    private static func tabRoute(_ host: String) -> IntentRoute? {
        switch host {
        case "home": .tab(.home)
        case "schedule": .tab(.schedule)
        case "classes": .tab(.classes)
        case "messages": .tab(.messages)
        case "me": .tab(.me)
        case "reauth": .reauth
        case "calendar": .calendar
        case "assistants": .assistants
        default: nil
        }
    }
}
