import Foundation

/// The watch's own session, minted through the phone: a rotating refresh token can't be shared.
enum WatchSessionHandoff {
    enum Step: Equatable {
        case keep
        case clear
        case request
    }

    /// `phoneUserId` is nil once the phone signs out; `invalidated` is the dead-refresh latch.
    static func step(phoneUserId: String?, stored: Session?, invalidated: Bool) -> Step {
        guard let phoneUserId else { return stored == nil ? .keep : .clear }
        guard let stored, stored.user.id == phoneUserId, !invalidated else { return .request }
        return .keep
    }
}
