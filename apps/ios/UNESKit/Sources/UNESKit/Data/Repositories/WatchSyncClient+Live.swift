import ComposableArchitecture
import Foundation
#if os(iOS) && canImport(WatchConnectivity)
import WatchConnectivity
#endif

private let log = Log.scoped("WatchSyncClient")

#if os(iOS) && canImport(WatchConnectivity)

extension WatchSyncClient: DependencyKey {
    static let liveValue = WatchSyncClient(
        run: {
            guard WCSession.isSupported() else {
                log.debug("run skipped: WCSession unsupported")
                return
            }
            @Dependency(\.database) var database
            @Dependency(\.date) var date
            @Dependency(\.messagesRepository) var wrappedMessagesRepository
            @Dependency(\.sessionStore) var wrappedSessionStore
            @Dependency(\.authRepository) var wrappedAuthRepository
            let messagesRepository = wrappedMessagesRepository
            let sessionStore = wrappedSessionStore
            let authRepository = wrappedAuthRepository
            let now = { @Sendable in date.now }
            let mirror = MirrorStore(writer: database)

            // Outer nil: nothing emitted yet. Inner nil: no snapshot → clear.
            let latest = LockIsolated<Data??>(nil)
            let push: @Sendable () -> Void = {
                guard let payload = latest.value else { return }
                let session = WCSession.default
                guard session.activationState == .activated else { return }
                // Most phones have no watch; sessionWatchStateDidChange re-pushes
                // if one is paired later.
                guard session.isPaired, session.isWatchAppInstalled else {
                    log.debug("push skipped: no paired watch app")
                    return
                }
                // Sign-out clears the Keychain before the wipe pushes, so no userId tells the watch to drop its session.
                var context: [String: Any] = [:]
                if let userId = sessionStore.current()?.user.id {
                    context["userId"] = userId
                } else {
                    cancelSessionTransfers(session)
                }
                if let payload {
                    context["snapshot"] = payload
                }
                do {
                    try session.updateApplicationContext(context)
                    log.debug("push ok hasSnapshot=\(payload != nil) signedIn=\(context["userId"] != nil)")
                } catch {
                    // Heals on the next mirror emission or (re)activation.
                    log.warn("push failed", error: error)
                }
            }

            // The watch's request arrives live and queued alike; one mint answers both.
            let minting = LockIsolated(false)
            let mintWatchSession: @Sendable (String?) -> Void = { machineId in
                let alreadyMinting = minting.withValue { isMinting in
                    let wasMinting = isMinting
                    isMinting = true
                    return wasMinting
                }
                guard !alreadyMinting else { return }
                Task {
                    defer { minting.setValue(false) }
                    do {
                        guard let minted = try await authRepository.companionSession(machineId: machineId) else { return }
                        let session = WCSession.default
                        guard session.activationState == .activated, session.isWatchAppInstalled else {
                            log.warn("watch session dropped: watch app unreachable")
                            return
                        }
                        let data = try JSONEncoder().encode(minted)
                        cancelSessionTransfers(session)
                        // Queued, so it lands even if the watch app has gone to sleep by now.
                        session.transferUserInfo(["session": data])
                        log.info("watch session minted userId=\(minted.user.id)")
                    } catch {
                        log.warn("watch session mint failed", error: error)
                    }
                }
            }

            // Read receipts from the watch land in the same markRead flow the
            // inbox uses (mirror overlay + server ack); the mirror write then
            // re-emits the watch payload, confirming the flip back to it.
            let bridge = WatchSessionBridge(
                onSessionReady: push,
                onReadReceipts: { ids in
                    log.info("read receipts received count=\(ids.count)")
                    Task {
                        for id in ids {
                            do {
                                try await messagesRepository.markRead(id, now())
                            } catch {
                                log.warn("read receipt markRead failed id=\(id)", error: error)
                            }
                        }
                    }
                },
                onSecretIconUnlocks: { raws in
                    let icons = raws.compactMap(AppIcon.init(rawValue:)).filter(\.isSecret)
                    guard !icons.isEmpty else { return }
                    log.info("secret icons unlocked from watch \(icons.map(\.rawValue))")
                    @Shared(.unlockedSecretIcons) var unlockedSecretIcons
                    $unlockedSecretIcons.withLock { $0.formUnion(icons) }
                },
                onSnapshotRequest: {
                    // A tapped message push mirrored to the watch while this
                    // phone was locked — the sendMessage wake is our chance
                    // to catch the mirror up; the write re-pushes the context.
                    log.info("snapshot request received from watch")
                    Task {
                        do {
                            try await messagesRepository.refresh(now())
                        } catch {
                            log.warn("snapshot request refresh failed", error: error)
                        }
                    }
                },
                onSessionRequest: { machineId in
                    log.info("session request received from watch")
                    mintWatchSession(machineId)
                }
            )
            WCSession.default.delegate = bridge
            WCSession.default.activate()
            log.debug("run subscribed")

            do {
                for try await snapshot in mirror.watchSnapshotUpdates(now: { date.now }) {
                    // Wiped, not yet synced, or an encode failure: clear the watch.
                    latest.setValue(.some(snapshot.flatMap { try? JSONEncoder().encode($0) }))
                    push()
                }
            } catch {
                log.error("run failed", error: error)
            }
            withExtendedLifetime(bridge) {}
        }
    )
}

/// A queued token is superseded by a newer mint and must not outlive a sign-out.
private func cancelSessionTransfers(_ session: WCSession) {
    for transfer in session.outstandingUserInfoTransfers where transfer.userInfo["session"] != nil {
        transfer.cancel()
    }
}

/// The session needs a delegate for its whole lifetime; pushes are retried
/// from `onSessionReady` whenever the session becomes usable again.
private final class WatchSessionBridge: NSObject, WCSessionDelegate, Sendable {
    private let onSessionReady: @Sendable () -> Void
    private let onReadReceipts: @Sendable ([String]) -> Void
    private let onSecretIconUnlocks: @Sendable ([String]) -> Void
    private let onSnapshotRequest: @Sendable () -> Void
    private let onSessionRequest: @Sendable (_ machineId: String?) -> Void

    init(
        onSessionReady: @escaping @Sendable () -> Void,
        onReadReceipts: @escaping @Sendable ([String]) -> Void,
        onSecretIconUnlocks: @escaping @Sendable ([String]) -> Void,
        onSnapshotRequest: @escaping @Sendable () -> Void,
        onSessionRequest: @escaping @Sendable (_ machineId: String?) -> Void
    ) {
        self.onSessionReady = onSessionReady
        self.onReadReceipts = onReadReceipts
        self.onSecretIconUnlocks = onSecretIconUnlocks
        self.onSnapshotRequest = onSnapshotRequest
        self.onSessionRequest = onSessionRequest
    }

    func session(
        _ session: WCSession,
        activationDidCompleteWith activationState: WCSessionActivationState,
        error: (any Error)?
    ) {
        if let error {
            log.warn("activation failed", error: error)
            return
        }
        log.info("activated state=\(activationState.rawValue) paired=\(session.isPaired) installed=\(session.isWatchAppInstalled)")
        onSessionReady()
    }

    func sessionDidBecomeInactive(_ session: WCSession) {}

    /// A new watch was paired — reactivate so it gets the payload too.
    func sessionDidDeactivate(_ session: WCSession) {
        session.activate()
    }

    func sessionWatchStateDidChange(_ session: WCSession) {
        guard session.isPaired, session.isWatchAppInstalled else { return }
        onSessionReady()
    }

    /// Live path — the watch prefers `sendMessage` while the phone is reachable.
    func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        deliver(payload: message)
    }

    /// Queued path — the watch falls back to `transferUserInfo` when unreachable.
    func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any] = [:]) {
        deliver(payload: userInfo)
    }

    private func deliver(payload: [String: Any]) {
        if let ids = payload["readMessageIds"] as? [String], !ids.isEmpty {
            onReadReceipts(ids)
        }
        if let raws = payload["unlockedAppIcons"] as? [String], !raws.isEmpty {
            onSecretIconUnlocks(raws)
        }
        if payload["requestSnapshot"] as? Bool == true {
            onSnapshotRequest()
        }
        if payload["requestSession"] as? Bool == true {
            onSessionRequest(payload["machineId"] as? String)
        }
    }
}

#else

extension WatchSyncClient: DependencyKey {
    static let liveValue = WatchSyncClient(run: {})
}

#endif
