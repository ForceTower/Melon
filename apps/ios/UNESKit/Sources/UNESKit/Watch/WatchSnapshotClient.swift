import ComposableArchitecture
import Foundation

private let log = Log.scoped("WatchRepository")

/// The WatchConnectivity receiver is the only writer; screens and widget
/// timelines are the readers.
extension WatchStore: DependencyKey {
    static let liveValue: WatchStore = {
        do {
            return try WatchStore.onDisk()
        } catch {
            log.error("store open failed, falling back to memory", error: error)
            return try! WatchStore.inMemory()
        }
    }()

    static var testValue: WatchStore { try! .inMemory() }
    static var previewValue: WatchStore { try! .inMemory() }
}

extension DependencyValues {
    var watchStore: WatchStore {
        get { self[WatchStore.self] }
        set { self[WatchStore.self] = newValue }
    }
}

#if os(watchOS)
import WatchConnectivity
#if canImport(WidgetKit)
import WidgetKit
#endif

@DependencyClient
struct WatchRepository: Sendable {
    var activate: @Sendable () -> Void
    var observe: @Sendable () -> AsyncStream<WatchSnapshot?> = { .finished }
    var markMessageRead: @Sendable (_ id: String) async -> Void
    /// Entering Space Impact is the NowShip icon's discovery path — reported
    /// to the phone once, which unlocks it in the phone's Settings.
    var reportSpaceImpactOpened: @Sendable () -> Void
    /// Wakes the phone to refresh the messages mirror and re-push the
    /// snapshot — a tapped message push always outruns a locked phone.
    var requestSnapshot: @Sendable () -> Void
}

extension WatchRepository: DependencyKey {
    static let liveValue = WatchRepository(
        activate: {
            WatchSessionReceiver.shared.activate()
        },
        observe: {
            @Dependency(\.watchStore) var wrappedStore
            let store = wrappedStore
            log.debug("observe subscribed")
            return AsyncStream { continuation in
                let task = Task {
                    // Observation only fails if the database itself is gone;
                    // ending the stream is all there is to do.
                    do {
                        for try await snapshot in store.updates() {
                            continuation.yield(snapshot)
                        }
                    } catch {
                        log.error("observe failed", error: error)
                    }
                    continuation.finish()
                }
                continuation.onTermination = { _ in task.cancel() }
            }
        },
        markMessageRead: { id in
            @Dependency(\.watchStore) var store
            @Dependency(\.date) var date
            do {
                try await store.markMessageRead(id: id, now: date.now)
            } catch {
                log.error("markMessageRead failed id=\(id)", error: error)
                return
            }
            log.info("markMessageRead ok id=\(id)")
            WatchSessionReceiver.shared.reportRead(ids: [id])
        },
        reportSpaceImpactOpened: {
            WatchSessionReceiver.shared.reportSpaceImpactOpened()
        },
        requestSnapshot: {
            WatchSessionReceiver.shared.requestSnapshot()
        }
    )

    static let testValue = WatchRepository()

    static let previewValue = WatchRepository(
        activate: {},
        observe: { AsyncStream { $0.yield(.preview()) } },
        markMessageRead: { _ in },
        reportSpaceImpactOpened: {},
        requestSnapshot: {}
    )
}

extension DependencyValues {
    var watchRepository: WatchRepository {
        get { self[WatchRepository.self] }
        set { self[WatchRepository.self] = newValue }
    }
}

private final class WatchSessionReceiver: NSObject, WCSessionDelegate, Sendable {
    static let shared = WatchSessionReceiver()

    /// Minting is a server round trip, and context pushes arrive in bursts.
    private static let sessionRequestCooldown: TimeInterval = 5 * 60
    private let lastSessionRequest = LockIsolated<Date?>(nil)

    func activate() {
        let session = WCSession.default
        guard session.delegate !== self else { return }
        session.delegate = self
        session.activate()
    }

    /// Best-effort read receipt: `sendMessage` delivers live while the phone
    /// is reachable, `transferUserInfo` queues across unreachability, and the
    /// local overlay already flipped the row, so a skipped send only leaves
    /// the phone behind until it's read there.
    func reportRead(ids: [String]) {
        let session = WCSession.default
        guard session.activationState == .activated else {
            log.warn("reportRead skipped reason=inactive count=\(ids.count)")
            return
        }
        let payload: [String: Any] = ["readMessageIds": ids]
        guard session.isReachable else {
            session.transferUserInfo(payload)
            log.debug("reportRead queued count=\(ids.count)")
            return
        }
        session.sendMessage(payload, replyHandler: nil) { error in
            log.warn("reportRead send failed, queueing count=\(ids.count)", error: error)
            session.transferUserInfo(payload)
        }
        log.debug("reportRead sent count=\(ids.count)")
    }

    /// Live-first like `reportRead`; delivering `sendMessage` from the active
    /// watch app launches the iOS counterpart in the background — the wake the
    /// phone needs to refresh a mirror its locked screen never updated.
    func requestSnapshot() {
        let session = WCSession.default
        guard session.activationState == .activated else {
            log.warn("requestSnapshot skipped reason=inactive")
            return
        }
        let payload: [String: Any] = ["requestSnapshot": true]
        guard session.isReachable else {
            session.transferUserInfo(payload)
            log.debug("requestSnapshot queued")
            return
        }
        session.sendMessage(payload, replyHandler: nil) { error in
            log.warn("requestSnapshot send failed, queueing", error: error)
            session.transferUserInfo(payload)
        }
        log.debug("requestSnapshot sent")
    }

    /// Live-first like `requestSnapshot`; the phone answers via `transferUserInfo`, which survives this app sleeping.
    private func requestSession() {
        @Dependency(\.date) var date
        let now = date.now
        let session = WCSession.default
        guard session.activationState == .activated else {
            log.warn("requestSession skipped reason=inactive")
            return
        }
        let throttled = lastSessionRequest.withValue { last in
            if let last, now.timeIntervalSince(last) < Self.sessionRequestCooldown { return true }
            last = now
            return false
        }
        guard !throttled else { return }
        let payload: [String: Any] = ["requestSession": true, "machineId": MachineIdentity.id]
        guard session.isReachable else {
            session.transferUserInfo(payload)
            log.debug("requestSession queued")
            return
        }
        session.sendMessage(payload, replyHandler: nil) { error in
            log.warn("requestSession send failed, queueing", error: error)
            session.transferUserInfo(payload)
        }
        log.debug("requestSession sent")
    }

    private func reconcileSession(phoneUserId: String?) {
        @Dependency(\.sessionStore) var sessionStore
        @Dependency(\.sessionInvalidation) var sessionInvalidation
        @Dependency(\.defaultAppStorage) var defaults
        let step = WatchSessionHandoff.step(
            phoneUserId: phoneUserId,
            stored: sessionStore.current(),
            invalidated: defaults.bool(forKey: SessionInvalidation.storageKey)
        )
        switch step {
        case .keep:
            break
        case .clear:
            do {
                try sessionStore.clear()
            } catch {
                log.error("session clear failed", error: error)
                return
            }
            sessionInvalidation.clear()
            log.info("session cleared: phone signed out")
        case .request:
            requestSession()
        }
    }

    private static let spaceImpactReportedKey = "spaceImpactDiscoveryReported"

    /// One-shot, live-first like `reportRead`: `sendMessage` while the phone
    /// is reachable (the only path simulators deliver), `transferUserInfo`
    /// queued otherwise. If the session isn't up yet the flag stays unset and
    /// the next game entry retries.
    func reportSpaceImpactOpened() {
        let defaults = UserDefaults.standard
        guard !defaults.bool(forKey: Self.spaceImpactReportedKey) else { return }
        let session = WCSession.default
        guard session.activationState == .activated else {
            log.warn("reportSpaceImpactOpened skipped reason=inactive")
            return
        }
        let payload: [String: Any] = ["unlockedAppIcons": [AppIcon.nowShip.rawValue]]
        if session.isReachable {
            session.sendMessage(payload, replyHandler: nil) { error in
                log.warn("space impact report send failed, queueing", error: error)
                session.transferUserInfo(payload)
            }
        } else {
            session.transferUserInfo(payload)
        }
        defaults.set(true, forKey: Self.spaceImpactReportedKey)
        log.info("space impact discovery reported reachable=\(session.isReachable)")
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
        log.info("activated state=\(activationState.rawValue)")
        // A payload pushed while the app wasn't running is delivered here.
        let context = session.receivedApplicationContext
        guard !context.isEmpty else {
            reconcileSession(phoneUserId: nil)
            return
        }
        apply(context: context)
    }

    func session(_ session: WCSession, didReceiveApplicationContext context: [String: Any]) {
        apply(context: context)
    }

    func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any] = [:]) {
        guard let data = userInfo["session"] as? Data else { return }
        guard let minted = try? JSONDecoder().decode(Session.self, from: data) else {
            log.warn("session receive failed reason=decode")
            return
        }
        // Minted for an account the phone has since signed out of.
        guard minted.user.id == session.receivedApplicationContext["userId"] as? String else {
            log.warn("session dropped: phone account changed")
            return
        }
        @Dependency(\.sessionStore) var sessionStore
        @Dependency(\.sessionInvalidation) var sessionInvalidation
        do {
            try sessionStore.save(minted)
        } catch {
            log.error("session save failed", error: error)
            return
        }
        sessionInvalidation.clear()
        lastSessionRequest.setValue(nil)
        log.info("session received userId=\(minted.user.id)")
    }

    private func apply(context: [String: Any]) {
        reconcileSession(phoneUserId: context["userId"] as? String)

        let snapshot: WatchSnapshot?
        if let data = context["snapshot"] as? Data {
            guard let decoded = try? JSONDecoder().decode(WatchSnapshot.self, from: data) else {
                log.warn("apply failed reason=decode")
                return
            }
            snapshot = decoded
        } else {
            // The phone signed out, or hasn't synced since signing in.
            snapshot = nil
        }

        Task {
            @Dependency(\.watchStore) var store
            do {
                try await store.apply(snapshot)
            } catch {
                log.error("apply failed reason=store", error: error)
                return
            }
            #if canImport(WidgetKit)
            WidgetCenter.shared.reloadAllTimelines()
            #endif
        }
    }
}
#endif
