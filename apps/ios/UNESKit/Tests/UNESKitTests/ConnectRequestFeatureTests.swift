import ComposableArchitecture
import Foundation
import Testing

@testable import UNESKit

@MainActor
struct ConnectRequestFeatureTests {
    static nonisolated let code = "synthetic-connect-code-not-for-real-use-001"
    static nonisolated let now = Date(timeIntervalSince1970: 1_790_946_000)
    static nonisolated let request = ConnectRequest.preview(now: now)

    private static func ready() -> ConnectRequestFeature.State {
        var state = ConnectRequestFeature.State(code: code)
        state.phase = .ready(request)
        return state
    }

    // MARK: Claim

    @Test
    func appearingClaimsTheCodeOnce() async {
        let claimed = LockIsolated<[String]>([])
        let store = TestStore(initialState: ConnectRequestFeature.State(code: Self.code)) {
            ConnectRequestFeature()
        } withDependencies: {
            $0.connectRequestsRepository.claim = { code in
                claimed.withValue { $0.append(code) }
                return Self.request
            }
        }

        await store.send(.task)
        await store.receive(.claimed(Self.request)) {
            $0.phase = .ready(Self.request)
        }
        // Coming back from the background must not claim again.
        await store.send(.task)
        #expect(claimed.value == [Self.code])
    }

    @Test(arguments: [
        (ConnectRequestError.expired, ConnectRequestFeature.Phase.expired),
        (.claimedByAnother, .claimedByAnother),
        (.rateLimited, .rateLimited),
        (.connection, .failed),
    ])
    func aFailedClaimSaysWhy(error: ConnectRequestError, phase: ConnectRequestFeature.Phase) async {
        let store = TestStore(initialState: ConnectRequestFeature.State(code: Self.code)) {
            ConnectRequestFeature()
        } withDependencies: {
            $0.connectRequestsRepository.claim = { _ in throw error }
        }

        await store.send(.task)
        await store.receive(.claimFailed(error)) {
            $0.phase = phase
        }
    }

    @Test
    func retryingAFailedClaimRecovers() async {
        let isOnline = LockIsolated(false)
        let store = TestStore(initialState: ConnectRequestFeature.State(code: Self.code)) {
            ConnectRequestFeature()
        } withDependencies: {
            $0.connectRequestsRepository.claim = { _ in
                guard isOnline.value else { throw ConnectRequestError.connection }
                return Self.request
            }
        }

        await store.send(.task)
        await store.receive(.claimFailed(.connection)) {
            $0.phase = .failed
        }
        isOnline.setValue(true)
        await store.send(.retryTapped) {
            $0.phase = .loading
        }
        await store.receive(.claimed(Self.request)) {
            $0.phase = .ready(Self.request)
        }
    }

    // MARK: Approve

    @Test
    func approvingSendsTheReadScopeAndOnlyWhatWasTurnedOn() async {
        let approved = LockIsolated<[[String]]>([])
        let store = TestStore(initialState: Self.ready()) {
            ConnectRequestFeature()
        } withDependencies: {
            $0.connectRequestsRepository.approve = { id, scopes in
                #expect(id == Self.request.id)
                approved.withValue { $0.append(scopes) }
            }
        }

        await store.send(.scopeToggled(.personal, isOn: true)) {
            $0.granted = [.personal]
        }
        await store.send(.scopeToggled(.materials, isOn: true)) {
            $0.granted = [.personal, .materials]
        }
        await store.send(.scopeToggled(.materials, isOn: false)) {
            $0.granted = [.personal]
        }
        await store.send(.approveTapped) {
            $0.submission = .approving
        }
        await store.receive(.approved) {
            $0.submission = nil
            $0.phase = .approved(Self.request)
        }
        await store.receive(.delegate(.approved))

        #expect(approved.value == [["student:read", "personal:write"]])
    }

    @Test
    func approvingWithNothingTurnedOnGrantsOnlyReading() async {
        let approved = LockIsolated<[[String]]>([])
        let store = TestStore(initialState: Self.ready()) {
            ConnectRequestFeature()
        } withDependencies: {
            $0.connectRequestsRepository.approve = { _, scopes in approved.withValue { $0.append(scopes) } }
        }

        await store.send(.approveTapped) {
            $0.submission = .approving
        }
        await store.receive(.approved) {
            $0.submission = nil
            $0.phase = .approved(Self.request)
        }
        await store.receive(.delegate(.approved))
        #expect(approved.value == [["student:read"]])
    }

    @Test
    func aScopeTheRequestDidNotOfferCannotBeTurnedOn() async {
        let request = ConnectRequest(
            id: Self.request.id,
            clientName: Self.request.clientName,
            redirectHost: Self.request.redirectHost,
            scopes: ["student:read", "personal:write"],
            browser: nil,
            os: nil,
            city: nil,
            expiresAt: Self.request.expiresAt
        )
        var state = ConnectRequestFeature.State(code: Self.code)
        state.phase = .ready(request)
        let store = TestStore(initialState: state) {
            ConnectRequestFeature()
        }

        await store.send(.scopeToggled(.materials, isOn: true))
        #expect(request.offeredScopes == [.personal])
    }

    @Test
    func anApprovalOnAnExpiredRequestEndsTheScreen() async {
        let store = TestStore(initialState: Self.ready()) {
            ConnectRequestFeature()
        } withDependencies: {
            $0.connectRequestsRepository.approve = { _, _ in throw ConnectRequestError.expired }
        }

        await store.send(.approveTapped) {
            $0.submission = .approving
        }
        await store.receive(.approveFailed(.expired)) {
            $0.submission = nil
            $0.phase = .expired
        }
    }

    @Test
    func anApprovalThatNeverArrivedStaysReadyToTryAgain() async {
        let store = TestStore(initialState: Self.ready()) {
            ConnectRequestFeature()
        } withDependencies: {
            $0.connectRequestsRepository.approve = { _, _ in throw ConnectRequestError.connection }
        }

        await store.send(.scopeToggled(.profile, isOn: true)) {
            $0.granted = [.profile]
        }
        await store.send(.approveTapped) {
            $0.submission = .approving
        }
        await store.receive(.approveFailed(.connection)) {
            $0.submission = nil
            $0.alert = AlertState { TextState(String.localized(.connectRequestApproveError)) }
        }
        #expect(store.state.phase == .ready(Self.request))
        #expect(store.state.granted == [.profile])
    }

    @Test
    func aSecondTapWhileApprovingIsIgnored() async {
        let store = TestStore(initialState: Self.ready()) {
            ConnectRequestFeature()
        } withDependencies: {
            $0.connectRequestsRepository.approve = { _, _ in try await Task.never() }
        }

        let approving = await store.send(.approveTapped) {
            $0.submission = .approving
        }
        await store.send(.approveTapped)
        await store.send(.denyTapped)
        await store.send(.scopeToggled(.personal, isOn: true))
        await approving.cancel()
    }

    // MARK: Deny and finish

    @Test
    func denyingEndsWithNothingShared() async {
        let denied = LockIsolated<[String]>([])
        let store = TestStore(initialState: Self.ready()) {
            ConnectRequestFeature()
        } withDependencies: {
            $0.connectRequestsRepository.deny = { id in denied.withValue { $0.append(id) } }
        }

        await store.send(.denyTapped) {
            $0.submission = .denying
        }
        await store.receive(.denied) {
            $0.submission = nil
            $0.phase = .denied
        }
        #expect(denied.value == [Self.request.id])

        await store.send(.doneTapped)
        await store.receive(.delegate(.finished))
    }

    @Test
    func aDenialOnAnExpiredRequestEndsTheScreen() async {
        let store = TestStore(initialState: Self.ready()) {
            ConnectRequestFeature()
        } withDependencies: {
            $0.connectRequestsRepository.deny = { _ in throw ConnectRequestError.expired }
        }

        await store.send(.denyTapped) {
            $0.submission = .denying
        }
        await store.receive(.denyFailed(.expired)) {
            $0.submission = nil
            $0.phase = .expired
        }
    }

    // MARK: Scanner on Assistentes de IA

    @Test
    func aScannedSignInCodeClosesTheScannerAndOpensTheApproval() async {
        let store = TestStore(initialState: AssistantsFeature.State()) {
            AssistantsFeature()
        }

        await store.send(.scanTapped) {
            $0.isScannerPresented = true
        }
        await store.send(.scanned("https://example.invalid/not-ours")) {
            $0.isScanRejected = true
        }
        await store.send(.scanned("https://unes.forcetower.dev/oauth/connect/\(Self.code)")) {
            $0.isScannerPresented = false
            $0.isScanRejected = false
        }
        await store.receive(.delegate(.openConnect(code: Self.code)))

        // A late frame from the closing camera opens nothing more.
        await store.send(.scanned("https://unes.forcetower.dev/oauth/connect/\(Self.code)"))
    }

    @Test
    func anotherUNESLinkIsNotASignInCode() async {
        var state = AssistantsFeature.State()
        state.isScannerPresented = true
        let store = TestStore(initialState: state) {
            AssistantsFeature()
        }

        await store.send(.scanned("unes://assistants")) {
            $0.isScanRejected = true
        }
        await store.send(.scannerPresentationChanged(false)) {
            $0.isScannerPresented = false
        }
        await store.send(.scanTapped) {
            $0.isScannerPresented = true
            $0.isScanRejected = false
        }
    }
}
