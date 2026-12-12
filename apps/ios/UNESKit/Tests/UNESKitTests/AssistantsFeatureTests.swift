import ComposableArchitecture
import Foundation
import Testing

@testable import UNESKit

@MainActor
struct AssistantsFeatureTests {
    static nonisolated let now = Date(timeIntervalSince1970: 1_790_946_000)
    static nonisolated let apps = ConnectedApp.previews(now: now)
    static nonisolated let chatGPT = apps[1]

    private static func loaded() -> AssistantsFeature.State {
        var state = AssistantsFeature.State()
        state.apps = IdentifiedArray(uniqueElements: apps)
        state.phase = .loaded
        state.loadedAt = now
        return state
    }

    // MARK: Loading

    @Test
    func taskLoadsTheConnectedAssistants() async {
        let store = TestStore(initialState: AssistantsFeature.State()) {
            AssistantsFeature()
        } withDependencies: {
            $0.date = .constant(Self.now)
            $0.connectedAppsRepository.list = { Self.apps }
        }

        await store.send(.task)
        await store.receive(.appsLoaded(Self.apps)) {
            $0.apps = IdentifiedArray(uniqueElements: Self.apps)
            $0.phase = .loaded
            $0.loadedAt = Self.now
        }
    }

    @Test
    func anAccountWithNothingConnectedLoadsEmpty() async {
        let store = TestStore(initialState: AssistantsFeature.State()) {
            AssistantsFeature()
        } withDependencies: {
            $0.date = .constant(Self.now)
            $0.connectedAppsRepository.list = { [] }
        }

        await store.send(.task)
        await store.receive(.appsLoaded([])) {
            $0.phase = .loaded
            $0.loadedAt = Self.now
        }
        #expect(store.state.apps.isEmpty)
    }

    @Test
    func aFailedLoadOffersRetryAndRecovers() async {
        let isOnline = LockIsolated(false)
        let store = TestStore(initialState: AssistantsFeature.State()) {
            AssistantsFeature()
        } withDependencies: {
            $0.date = .constant(Self.now)
            $0.connectedAppsRepository.list = {
                guard isOnline.value else { throw URLError(.notConnectedToInternet) }
                return Self.apps
            }
        }

        await store.send(.task)
        await store.receive(.appsFailed) {
            $0.phase = .failed
        }

        isOnline.setValue(true)
        await store.send(.retryTapped) {
            $0.phase = .loading
        }
        await store.receive(.appsLoaded(Self.apps)) {
            $0.apps = IdentifiedArray(uniqueElements: Self.apps)
            $0.phase = .loaded
            $0.loadedAt = Self.now
        }
    }

    @Test
    func aFailedRefreshKeepsTheListOnScreen() async {
        let store = TestStore(initialState: Self.loaded()) {
            AssistantsFeature()
        } withDependencies: {
            $0.connectedAppsRepository.list = { throw URLError(.notConnectedToInternet) }
        }

        await store.send(.refreshRequested)
        await store.receive(.appsFailed)
    }

    @Test
    func aRefreshPicksUpAnAssistantConnectedElsewhere() async {
        let later = Self.now.addingTimeInterval(300)
        var initialState = Self.loaded()
        initialState.apps.remove(id: Self.chatGPT.id)

        let store = TestStore(initialState: initialState) {
            AssistantsFeature()
        } withDependencies: {
            $0.date = .constant(later)
            $0.connectedAppsRepository.list = { Self.apps }
        }

        await store.send(.refreshRequested)
        await store.receive(.appsLoaded(Self.apps)) {
            $0.apps = IdentifiedArray(uniqueElements: Self.apps)
            $0.loadedAt = later
        }
    }

    // MARK: Disconnecting

    @Test
    func confirmedDisconnectRemovesTheRow() async {
        let clock = TestClock()
        let disconnected = LockIsolated<[String]>([])
        let store = TestStore(initialState: Self.loaded()) {
            AssistantsFeature()
        } withDependencies: {
            $0.connectedAppsRepository.disconnect = { id in
                try await clock.sleep(for: .seconds(1))
                disconnected.withValue { $0.append(id) }
            }
        }

        await store.send(.disconnectTapped(Self.chatGPT.id)) {
            $0.confirmDisconnect = .disconnect(Self.chatGPT)
        }
        await store.send(.confirmDisconnect(.presented(.confirmed(Self.chatGPT.id)))) {
            $0.confirmDisconnect = nil
            $0.disconnecting = [Self.chatGPT.id]
        }

        // In flight, the row answers no second tap.
        await store.send(.disconnectTapped(Self.chatGPT.id))

        await clock.advance(by: .seconds(1))
        await store.receive(.disconnected(Self.chatGPT.id)) {
            $0.disconnecting = []
            $0.apps.remove(id: Self.chatGPT.id)
        }
        #expect(disconnected.value == [Self.chatGPT.id])
        #expect(store.state.apps.map(\.name) == ["Claude", "Google"])
    }

    @Test
    func cancellingTheConfirmationDisconnectsNothing() async {
        let store = TestStore(initialState: Self.loaded()) {
            AssistantsFeature()
        }

        await store.send(.disconnectTapped(Self.chatGPT.id)) {
            $0.confirmDisconnect = .disconnect(Self.chatGPT)
        }
        await store.send(.confirmDisconnect(.dismiss)) {
            $0.confirmDisconnect = nil
        }
    }

    @Test
    func aConnectionAlreadyGoneCountsAsDisconnected() async {
        let store = TestStore(initialState: Self.loaded()) {
            AssistantsFeature()
        } withDependencies: {
            $0.connectedAppsRepository.disconnect = { _ in
                throw APIError.server(status: 404, message: nil)
            }
        }

        await store.send(.disconnectTapped(Self.chatGPT.id)) {
            $0.confirmDisconnect = .disconnect(Self.chatGPT)
        }
        await store.send(.confirmDisconnect(.presented(.confirmed(Self.chatGPT.id)))) {
            $0.confirmDisconnect = nil
            $0.disconnecting = [Self.chatGPT.id]
        }
        await store.receive(.disconnected(Self.chatGPT.id)) {
            $0.disconnecting = []
            $0.apps.remove(id: Self.chatGPT.id)
        }
    }

    @Test
    func aFailedDisconnectKeepsTheRowAndSaysSo() async {
        let store = TestStore(initialState: Self.loaded()) {
            AssistantsFeature()
        } withDependencies: {
            $0.connectedAppsRepository.disconnect = { _ in
                throw APIError.server(status: 500, message: nil)
            }
        }

        await store.send(.disconnectTapped(Self.chatGPT.id)) {
            $0.confirmDisconnect = .disconnect(Self.chatGPT)
        }
        await store.send(.confirmDisconnect(.presented(.confirmed(Self.chatGPT.id)))) {
            $0.confirmDisconnect = nil
            $0.disconnecting = [Self.chatGPT.id]
        }
        await store.receive(.disconnectFailed(Self.chatGPT.id)) {
            $0.disconnecting = []
            $0.alert = AlertState {
                TextState(String.localized(.assistantsDisconnectError))
            }
        }
        #expect(store.state.apps.ids.contains(Self.chatGPT.id))

        // The row is live again: the student can retry.
        await store.send(.alert(.dismiss)) {
            $0.alert = nil
        }
        await store.send(.disconnectTapped(Self.chatGPT.id)) {
            $0.confirmDisconnect = .disconnect(Self.chatGPT)
        }
    }

    @Test
    func theConfirmationNamesTheAssistant() {
        let dialog = ConfirmationDialogState<AssistantsFeature.Action.ConfirmDisconnect>.disconnect(Self.chatGPT)
        #expect(dialog.title == TextState(String.localized(.assistantsDisconnectTitle("ChatGPT"))))
        #expect(dialog.titleVisibility == .visible)
        #expect(dialog.buttons.map(\.role) == [.destructive, .cancel])
    }

    // MARK: Guide and address

    @Test
    func selectingAnotherAssistantShowsItsGuide() async {
        let store = TestStore(initialState: AssistantsFeature.State()) {
            AssistantsFeature()
        }
        #expect(store.state.guide == .claude)

        await store.send(.guideSelected(.chatGPT)) {
            $0.guide = .chatGPT
        }
        #expect(store.state.guide.steps.first?.title == .assistantsStepsChatgptOpenTitle)
    }

    @Test
    func everyGuideHasFourStepsEndingOnTheQuestion() {
        for guide in AssistantGuide.allCases {
            #expect(guide.steps.count == 4)
            #expect(guide.steps.last?.title == .assistantsStepsAskTitle)
        }
    }

    @Test
    func copyingPutsTheConnectorAddressOnThePasteboard() async {
        let clock = TestClock()
        let copied = LockIsolated<String?>(nil)
        let store = TestStore(initialState: AssistantsFeature.State()) {
            AssistantsFeature()
        } withDependencies: {
            $0.pasteboard.copy = { copied.setValue($0) }
            $0.continuousClock = clock
        }

        await store.send(.copyAddressTapped) {
            $0.isAddressCopied = true
        }
        await clock.advance(by: .seconds(2))
        await store.receive(.copyFeedbackExpired) {
            $0.isAddressCopied = false
        }
        #expect(copied.value == "https://mcp.unes.forcetower.dev/mcp")
    }

    // MARK: Row copy

    @Test
    func permissionsCountEveryScopeBeyondReading() {
        func app(_ scopes: [String]) -> ConnectedApp {
            ConnectedApp(id: "a", name: "A", connectedAt: Self.now, lastRefreshedAt: nil, scopes: scopes)
        }

        #expect(AssistantsFormat.permissions(of: app([])) == String.localized(.assistantsPermissionsReadOnly))
        #expect(AssistantsFormat.permissions(of: app(["student:read"])) == String.localized(.assistantsPermissionsReadOnly))
        #expect(
            AssistantsFormat.permissions(of: app(["student:read", "materials:write"]))
                == String.localized(.assistantsPermissionsCount(1))
        )
        #expect(
            AssistantsFormat.permissions(of: app(["student:read", "materials:write", "future:scope"]))
                == String.localized(.assistantsPermissionsCount(2))
        )
        #expect(String.localized(.assistantsPermissionsCount(1)) != String.localized(.assistantsPermissionsCount(2)))
    }

    @Test
    func lastUseNeverCountsSeconds() {
        let aMinuteAgo = AssistantsFormat.lastUse(Self.now.addingTimeInterval(-60), now: Self.now)
        #expect(AssistantsFormat.lastUse(Self.now.addingTimeInterval(-5), now: Self.now) == aMinuteAgo)
        #expect(AssistantsFormat.lastUse(Self.now.addingTimeInterval(30), now: Self.now) == aMinuteAgo)
        #expect(AssistantsFormat.lastUse(Self.now.addingTimeInterval(-2 * 3600), now: Self.now) != aMinuteAgo)
    }

    @Test
    func theDetailLineOnlyMentionsUseOnceThereWasOne() {
        let unused = Self.apps[2]
        let since = String.localized(
            .assistantsSince(AssistantsFormat.connectedDate(unused.connectedAt, now: Self.now))
        )
        #expect(AssistantsFormat.detail(of: unused, now: Self.now) == since)

        let used = Self.chatGPT
        let detail = AssistantsFormat.detail(of: used, now: Self.now)
        #expect(detail.hasSuffix(
            String.localized(.assistantsLastUsed(AssistantsFormat.lastUse(used.lastRefreshedAt!, now: Self.now)))
        ))
        #expect(detail.contains(" · "))
    }

    @Test
    func theConnectionYearShowsOnceItIsNotThisOne() {
        let lastYear = Self.now.addingTimeInterval(-400 * 86400)
        let withYear = AssistantsFormat.connectedDate(lastYear, now: Self.now)
        let withoutYear = AssistantsFormat.connectedDate(lastYear, now: lastYear)
        #expect(withYear != withoutYear)
        #expect(withYear.contains("2025"))
    }
}
