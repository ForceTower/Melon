import ComposableArchitecture
import Foundation

private let log = Log.scoped("WatchSync")

/// Everything the watch stores belongs to the account the phone is signed into. The phone's pushes and
/// the watch's own fetches both write it, so callers run these one at a time.
enum WatchSync {
    /// The account behind the stored snapshot and mirror: the `userId` of the last phone context applied.
    static let accountKey = "watch_account_user_id"

    static let staleAfter: TimeInterval = 15 * 60

    static func isStale(_ snapshot: WatchSnapshot?, now: Date) -> Bool {
        guard let snapshot else { return true }
        return now.timeIntervalSince(snapshot.syncedAt) >= staleAfter
    }

    /// `snapshot` is nil when the phone signed out, or hasn't synced since signing in.
    static func receive(phoneUserId: String?, snapshot: WatchSnapshot?) async {
        @Dependency(\.defaultAppStorage) var defaults
        @Dependency(\.watchStore) var store
        @Dependency(\.database) var database

        // The phone clears its session before its mirror, so a signed-out context can still carry a snapshot.
        let snapshot = phoneUserId == nil ? nil : snapshot
        do {
            guard phoneUserId == defaults.string(forKey: accountKey) else {
                try await MirrorStore(writer: database).wipe()
                try await store.apply(snapshot)
                // Last, so the next context retries a reset that failed halfway.
                defaults.set(phoneUserId, forKey: accountKey)
                log.info("account changed signedIn=\(phoneUserId != nil)")
                return
            }
            if let snapshot {
                try await store.merge(snapshot)
            } else {
                try await store.apply(nil)
            }
        } catch {
            log.error("receive failed", error: error)
        }
    }

    /// False when the watch has no live session for the phone's account, or the fetch failed.
    static func refresh() async -> Bool {
        @Dependency(\.sessionStore) var sessionStore
        @Dependency(\.defaultAppStorage) var defaults
        @Dependency(\.homeRepository) var homeRepository
        @Dependency(\.database) var database
        @Dependency(\.watchStore) var store
        @Dependency(\.date) var date

        // Another account's session stays in the Keychain until the phone's replaces it.
        guard let session = sessionStore.current(),
              session.user.id == defaults.string(forKey: accountKey),
              !defaults.bool(forKey: SessionInvalidation.storageKey)
        else {
            log.debug("refresh skipped: no live session for the phone's account")
            return false
        }
        do {
            let now = date.now
            try await homeRepository.refresh(now: now)
            guard let snapshot = try await MirrorStore(writer: database).watchSnapshot(now: now) else { return false }
            try await store.merge(snapshot)
            log.info("refresh ok")
            return true
        } catch {
            log.warn("refresh failed", error: error)
            return false
        }
    }
}
