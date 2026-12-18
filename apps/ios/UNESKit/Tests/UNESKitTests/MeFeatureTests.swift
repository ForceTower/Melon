import ComposableArchitecture
import Foundation
import Testing

@testable import UNESKit

@MainActor
struct MeFeatureTests {
    static nonisolated let referenceDate = Date(timeIntervalSince1970: 1_776_000_000)

    @Test
    func taskHydratesFromTheMirror() async {
        let cached = CachedMeOverview(overview: .preview, syncedAt: Self.referenceDate)
        let (updates, mirror) = AsyncStream.makeStream(of: CachedMeOverview.self)
        mirror.yield(cached)
        mirror.finish()

        let store = TestStore(initialState: MeFeature.State()) {
            MeFeature()
        } withDependencies: {
            $0.date = .constant(Self.referenceDate)
            $0.sessionStore = .inMemory(initial: .preview)
            $0.meRepository.observe = { updates }
            $0.profileRepository.current = { throw APIError.emptyEnvelope }
        }

        await store.send(.task) {
            $0.userName = "Mariana Souza"
        }
        await store.receive(.overviewUpdated(cached)) {
            $0.overview = .preview
        }
    }

    @Test
    func profileFeedsTheIdentityLines() async {
        let store = TestStore(initialState: MeFeature.State()) {
            MeFeature()
        } withDependencies: {
            $0.date = .constant(Self.referenceDate)
            $0.sessionStore = .inMemory(initial: .preview)
            $0.meRepository.observe = { .finished }
            $0.profileRepository.current = { .preview }
        }

        await store.send(.task) {
            $0.userName = "Mariana Souza"
        }
        await store.receive(.profileLoaded(.preview)) {
            $0.profile = .preview
        }
    }

    /// Issue #55: a student in a mestrado on top of their graduação has two
    /// coefficients, and the hero walks between them instead of averaging.
    @Test
    func tappingTheScoreWalksThroughThePrograms() async {
        var overview = MeOverview.preview
        overview.coefficientPrograms = [
            ProgramCoefficient(track: "RUE", summary: CoefficientSummary(value: 9.1, spark: [9.1], delta: nil)),
            ProgramCoefficient(track: nil, summary: CoefficientSummary(value: 7.0, spark: [8.0, 7.0], delta: -1.0)),
        ]
        let store = TestStore(initialState: MeFeature.State(overview: overview)) {
            MeFeature()
        }

        #expect(store.state.shownProgram?.track == "RUE")
        #expect(store.state.shownProgramLabel == "RUE")

        await store.send(.scoreProgramTapped) {
            $0.scoreProgramIndex = 1
        }
        #expect(store.state.shownProgram?.summary.value == 7.0)
        #expect(store.state.shownProgramLabel == String.localized(.programUndergrad))

        // Wraps back around to the program they are in.
        await store.send(.scoreProgramTapped) {
            $0.scoreProgramIndex = 0
        }
        #expect(store.state.shownProgram?.track == "RUE")
    }

    @Test
    func oneProgramLeavesTheScoreStatAlone() async {
        var overview = MeOverview.preview
        overview.coefficientPrograms = [
            ProgramCoefficient(track: nil, summary: CoefficientSummary(value: 7.0, spark: [7.0], delta: nil)),
        ]
        let store = TestStore(initialState: MeFeature.State(overview: overview)) {
            MeFeature()
        }

        #expect(store.state.shownProgramLabel == nil)
        await store.send(.scoreProgramTapped)
    }

    @Test
    func calendarShortcutPushesTheCalendar() async {
        let store = TestStore(initialState: MeFeature.State()) {
            MeFeature()
        }

        await store.send(.shortcutTapped(.calendar)) {
            $0.path.append(.calendar(CalendarFeature.State()))
        }
    }

    @Test
    func assistantsShortcutLeadsTheGridAndPushesTheScreen() async {
        #expect(MeShortcut.allCases.first == .assistants)
        #expect(MeShortcut.assistants.tag == .new)

        let store = TestStore(initialState: MeFeature.State()) {
            MeFeature()
        }

        await store.send(.shortcutTapped(.assistants)) {
            $0.path.append(.assistants(AssistantsFeature.State()))
        }
    }

    @Test
    func assistantsDeeplinkLandsOnTheScreenWhateverWasOpen() async {
        var initialState = MeFeature.State()
        initialState.path.append(.calendar(CalendarFeature.State()))

        let store = TestStore(initialState: initialState) {
            MeFeature()
        }

        await store.send(.deeplinkOpened(.assistants)) {
            $0.path = StackState([.assistants(AssistantsFeature.State())])
        }
    }

    @Test
    func aConnectLinkOpensTheApprovalOverAssistants() async {
        var initialState = MeFeature.State()
        initialState.path.append(.calendar(CalendarFeature.State()))

        let store = TestStore(initialState: initialState) {
            MeFeature()
        }

        await store.send(.deeplinkOpened(.connect(code: "synthetic-connect-code-not-for-real-use-001"))) {
            $0.path = StackState([
                .assistants(AssistantsFeature.State()),
                .connectRequest(ConnectRequestFeature.State(code: "synthetic-connect-code-not-for-real-use-001")),
            ])
        }
    }

    @Test
    func aScannedCodePushesTheApprovalAndFinishingPopsIt() async {
        var initialState = MeFeature.State()
        initialState.path.append(.assistants(AssistantsFeature.State()))

        let store = TestStore(initialState: initialState) {
            MeFeature()
        }

        await store.send(.path(.element(id: 0, action: .assistants(.delegate(.openConnect(code: "synthetic-connect-code-not-for-real-use-001")))))) {
            $0.path.append(.connectRequest(ConnectRequestFeature.State(code: "synthetic-connect-code-not-for-real-use-001")))
        }
        await store.send(.path(.element(id: 1, action: .connectRequest(.delegate(.finished))))) {
            $0.path.removeLast()
        }
    }

    @Test
    func anApprovalRereadsTheAssistantsListUnderneath() async {
        let apps = ConnectedApp.previews(now: Self.referenceDate)
        var initialState = MeFeature.State()
        initialState.path.append(.assistants(AssistantsFeature.State()))
        initialState.path.append(.connectRequest(ConnectRequestFeature.State(code: "synthetic-connect-code-not-for-real-use-001")))

        let store = TestStore(initialState: initialState) {
            MeFeature()
        } withDependencies: {
            $0.date = .constant(Self.referenceDate)
            $0.connectedAppsRepository.list = { apps }
        }

        await store.send(.path(.element(id: 1, action: .connectRequest(.delegate(.approved)))))
        await store.receive(.path(.element(id: 0, action: .assistants(.refreshRequested))))
        await store.receive(.path(.element(id: 0, action: .assistants(.appsLoaded(apps))))) {
            $0.path[id: 0, case: \.assistants]?.apps = IdentifiedArray(uniqueElements: apps)
            $0.path[id: 0, case: \.assistants]?.phase = .loaded
            $0.path[id: 0, case: \.assistants]?.loadedAt = Self.referenceDate
        }
    }

    /// Connecting happens in the assistant's own app, so coming back has to
    /// show the new connection without leaving the screen.
    @Test
    func resumeRereadsAPushedAssistantsList() async {
        let apps = ConnectedApp.previews(now: Self.referenceDate)
        var initialState = MeFeature.State(userName: "Mariana Souza")
        initialState.overview = .preview
        initialState.path.append(.assistants(AssistantsFeature.State()))

        let store = TestStore(initialState: initialState) {
            MeFeature()
        } withDependencies: {
            $0.date = .constant(Self.referenceDate)
            $0.sessionStore = .inMemory(initial: .preview)
            $0.meRepository.observe = { .finished }
            $0.connectedAppsRepository.list = { apps }
        }

        await store.send(.task)
        await store.receive(.path(.element(id: 0, action: .assistants(.refreshRequested))))
        await store.receive(.path(.element(id: 0, action: .assistants(.appsLoaded(apps))))) {
            $0.path[id: 0, case: \.assistants]?.apps = IdentifiedArray(uniqueElements: apps)
            $0.path[id: 0, case: \.assistants]?.phase = .loaded
            $0.path[id: 0, case: \.assistants]?.loadedAt = Self.referenceDate
        }
    }

    @Test
    func deeplinkRewritesThePathToTheOrganicStack() async {
        // Existing depth on the tab — the deeplink must land predictably
        // anyway, replacing the stack rather than piling on top of it.
        var initialState = MeFeature.State()
        initialState.path.append(.calendar(CalendarFeature.State()))
        let material = Material.preview()[0]

        let store = TestStore(initialState: initialState) {
            MeFeature()
        }

        await store.send(.deeplinkOpened(.material(material))) {
            var path = StackState<MeFeature.Path.State>()
            path.append(.materials(MaterialsFeature.State()))
            path.append(.materialsDetail(MaterialsDetailFeature.State(material: material)))
            $0.path = path
        }
    }

    @Test
    func resumeWakesAPushedCalendar() async {
        let calendar = Calendar.current
        let today = calendar.startOfDay(for: Self.referenceDate)

        var initialState = MeFeature.State(userName: "Mariana Souza")
        initialState.overview = .preview
        initialState.path.append(.calendar(CalendarFeature.State()))

        let store = TestStore(initialState: initialState) {
            MeFeature()
        } withDependencies: {
            $0.calendar = calendar
            $0.date = .constant(Self.referenceDate)
            $0.sessionStore = .inMemory(initial: .preview)
            $0.meRepository.observe = { .finished }
            $0.eventsRepository.calendar = { _ in [] }
            $0.disciplinesRepository.cached = { _ in nil }
            $0.personalEventsRepository.observe = { .finished }
            $0.personalEventsRepository.reconcileReminders = {}
        }

        // The woken screen fans out over concurrent effects, so assert where
        // they land rather than the order they land in.
        store.exhaustivity = .off(showSkippedAssertions: false)
        await store.send(.task)
        await store.receive(.path(.element(id: 0, action: .calendar(.task))))
        await store.receive(.path(.element(id: 0, action: .calendar(.eventsLoaded([])))))
        await store.finish()
        await store.skipReceivedActions(strict: false)

        // Field-wise rather than whole-state: `CalendarFeature.State` carries
        // the `@Shared` view mode, which other suites write in parallel.
        guard case let .calendar(woken)? = store.state.path[id: 0] else {
            Issue.record("the calendar should still be pushed")
            return
        }
        #expect(woken.today == today)
        #expect(woken.selectedDay == today)
        #expect(woken.feed == .loaded(fetchedAt: Self.referenceDate))
    }

    @Test
    func countdownShortcutPushesTheCalculator() async {
        let store = TestStore(initialState: MeFeature.State()) {
            MeFeature()
        }

        await store.send(.shortcutTapped(.countdown)) {
            $0.path.append(.countdown(FinalCountdownFeature.State()))
        }
    }

    @Test
    func settingsRowPushesTheSettingsScreen() async {
        let store = TestStore(initialState: MeFeature.State(userName: "Mariana Souza")) {
            MeFeature()
        }

        await store.send(.settingsRowTapped(.settings)) {
            $0.path[id: 0] = .settings(SettingsFeature.State(userName: "Mariana Souza"))
        }
    }

    @Test
    func aboutRowPresentsTheSheetAndRefinesTheChannel() async {
        let resolved = AppInfo(
            version: AppInfo.preview.version,
            build: AppInfo.preview.build,
            machineId: AppInfo.preview.machineId,
            deviceModel: AppInfo.preview.deviceModel,
            osVersion: AppInfo.preview.osVersion,
            channel: "TestFlight",
            installSource: "TestFlight"
        )

        let store = TestStore(initialState: MeFeature.State()) {
            MeFeature()
        } withDependencies: {
            $0.appInfo.current = { .preview }
            $0.appInfo.resolved = { resolved }
        }

        await store.send(.settingsRowTapped(.about)) {
            $0.aboutInfo = .preview
        }
        await store.receive(.aboutInfoResolved(resolved)) {
            $0.aboutInfo = resolved
        }
        await store.send(.aboutDismissed) {
            $0.aboutInfo = nil
        }
    }

    @Test
    func aboutCopyPutsTheDebugBlockOnThePasteboard() async {
        let clock = TestClock()
        let copied = LockIsolated<String?>(nil)

        let store = TestStore(initialState: MeFeature.State()) {
            MeFeature()
        } withDependencies: {
            $0.appInfo.current = { .preview }
            $0.appInfo.resolved = { .preview }
            $0.pasteboard.copy = { copied.setValue($0) }
            $0.continuousClock = clock
        }

        await store.send(.settingsRowTapped(.about)) {
            $0.aboutInfo = .preview
        }
        await store.receive(.aboutInfoResolved(.preview))

        await store.send(.aboutCopyTapped) {
            $0.isAboutCopied = true
        }
        await clock.advance(by: .milliseconds(1800))
        await store.receive(.aboutCopyFeedbackExpired) {
            $0.isAboutCopied = false
        }
        #expect(copied.value == AppInfo.preview.debugText)

        await store.send(.aboutDismissed) {
            $0.aboutInfo = nil
        }
    }

    @Test
    func licensesRowPushesTheLicensesScreen() async {
        let store = TestStore(initialState: MeFeature.State()) {
            MeFeature()
        }

        await store.send(.settingsRowTapped(.licenses)) {
            $0.path[id: 0] = .licenses(LicensesFeature.State())
        }
    }

    @Test
    func logoutResetsTheThemeAndClearsTheSession() async {
        let sessionStore = SessionStore.inMemory(initial: .preview)
        let unregistered = LockIsolated(false)
        let stoppedFollowing = LockIsolated(false)

        let initialState = MeFeature.State(userName: "Mariana Souza")
        initialState.$theme.withLock { $0 = .dark }

        let store = TestStore(initialState: initialState) {
            MeFeature()
        } withDependencies: {
            $0.sessionStore = sessionStore
            $0.push.unregister = { unregistered.setValue(true) }
            $0.commuteActivity.stopAll = { stoppedFollowing.setValue(true) }
        }

        await store.send(.logoutTapped) {
            $0.logout = .confirming
        }
        await store.send(.logoutConfirmed) {
            $0.logout = .tearingDown
            $0.$theme.withLock { $0 = .system }
        }
        // The mirror wipe belongs to the root, after this shell is gone.
        await store.receive(.delegate(.loggedOut(firstName: "Mariana")))

        #expect(sessionStore.current() == nil)
        #expect(unregistered.value == true)
        #expect(stoppedFollowing.value == true)
    }

    @Test
    func dismissingThePromptKeepsTheSession() async {
        let store = TestStore(initialState: MeFeature.State(userName: "Mariana Souza")) {
            MeFeature()
        }

        await store.send(.logoutTapped) {
            $0.logout = .confirming
        }
        await store.send(.logoutPromptDismissed) {
            $0.logout = nil
        }
        // A late confirm from the dismissing sheet must not log out.
        await store.send(.logoutConfirmed)
    }

    @Test
    func confirmingAgainWhileLoggingOutTearsDownOnce() async {
        let clock = TestClock()
        let unregistered = LockIsolated(0)
        let logoutEvents = LockIsolated(0)

        let store = TestStore(initialState: MeFeature.State(userName: "Mariana Souza")) {
            MeFeature()
        } withDependencies: {
            $0.sessionStore = .inMemory(initial: .preview)
            $0.commuteActivity.stopAll = {}
            $0.push.unregister = {
                unregistered.withValue { $0 += 1 }
                try? await clock.sleep(for: .seconds(1))
            }
            $0.analytics.selectContent = { _, itemId, _ in
                if itemId == "logout" { logoutEvents.withValue { $0 += 1 } }
            }
        }
        store.exhaustivity = .off

        await store.send(.logoutTapped)
        await store.send(.logoutConfirmed)
        // A slow DELETE leaves the screen up, so the button gets tapped again.
        await store.send(.logoutTapped)
        #expect(store.state.isLogoutPromptPresented == false)
        await store.send(.logoutConfirmed)
        await clock.advance(by: .seconds(1))
        await store.receive(.delegate(.loggedOut(firstName: "Mariana")))
        await store.finish()

        #expect(unregistered.value == 1)
        #expect(logoutEvents.value == 1)
    }

    @Test
    func shortcutGridFollowsTheFeatureFlags() {
        withDependencies {
            // Isolate app storage so this neither reads flag pollution from
            // other suites nor writes into UserDefaults.standard.
            $0.defaultAppStorage = UserDefaults(suiteName: "shortcutGridFollowsTheFeatureFlags")!
        } operation: {
            var state = MeFeature.State()

            state.$isEnrollmentEnabled.withLock { $0 = false }
            state.$isCertificateEnabled.withLock { $0 = false }
            state.$isHistoryEnabled.withLock { $0 = false }
            state.$isParadoxoEnabled.withLock { $0 = false }
            state.$isMaterialsEnabled.withLock { $0 = false }
            state.$isLibraryEnabled.withLock { $0 = false }
            state.$isRetrospectiveEnabled.withLock { $0 = false }
            state.$isCourseProgressEnabled.withLock { $0 = false }
            state.$isCommuteEnabled.withLock { $0 = false }
            // `shortcuts` returns allCases in DEBUG, so assert the gating on
            // `gatedShortcuts`, which always applies the flag filter.
            #expect(state.gatedShortcuts == [.assistants, .calendar, .countdown])

            state.$isEnrollmentEnabled.withLock { $0 = true }
            state.$isCertificateEnabled.withLock { $0 = true }
            state.$isHistoryEnabled.withLock { $0 = true }
            state.$isParadoxoEnabled.withLock { $0 = true }
            state.$isMaterialsEnabled.withLock { $0 = true }
            state.$isLibraryEnabled.withLock { $0 = true }
            state.$isRetrospectiveEnabled.withLock { $0 = true }
            state.$isCourseProgressEnabled.withLock { $0 = true }
            state.$isCommuteEnabled.withLock { $0 = true }
            // Retrospectiva also needs an open window, not just the flag.
            #expect(!state.gatedShortcuts.contains(.retrospective))

            state.retrospectiveSemester = "20261"
            #expect(state.gatedShortcuts == MeShortcut.allCases)
        }
    }

    @Test
    func documentShortcutsOpenTheRequestSheet() async {
        let initialState = MeFeature.State(userName: "Mariana Souza")
        initialState.$isCertificateEnabled.withLock { $0 = true }

        let store = TestStore(initialState: initialState) {
            MeFeature()
        } withDependencies: {
            $0.localDocuments.load = { _ in nil }
        }

        await store.send(.shortcutTapped(.certificate)) {
            $0.document = MeDocumentFeature.State(
                document: .enrollmentCertificate,
                studentName: "Mariana Souza"
            )
        }
    }

    @Test
    func profileEditSavePushesTheNameAndRefetchesTheProfile() async {
        let savedName = LockIsolated<String??>(nil)
        var updated = Profile.preview
        updated.alternateName = "Mari"

        var initialState = MeFeature.State()
        initialState.profile = .preview

        let store = TestStore(initialState: initialState) {
            MeFeature()
        } withDependencies: { [updated] in
            $0.profileRepository.current = { updated }
            $0.profileRepository.updateName = { savedName.setValue($0) }
        }

        await store.send(.editProfileTapped) {
            $0.editProfile = ProfileEditFeature.State(profile: .preview)
        }
        await store.send(.editProfile(.presented(.binding(.set(\.draftName, "Mari"))))) {
            $0.editProfile?.draftName = "Mari"
        }
        await store.send(.editProfile(.presented(.saveTapped))) {
            $0.editProfile?.isSaving = true
        }
        await store.receive(.editProfile(.presented(.saveCompleted(true)))) {
            $0.editProfile?.isSaving = false
        }
        await store.receive(.editProfile(.presented(.delegate(.saved)))) {
            $0.profileSaveCount = 1
        }
        await store.receive(.editProfile(.dismiss)) {
            $0.editProfile = nil
        }
        // The re-pull lands the server-normalized profile back in state, so
        // the hero re-renders the new name reactively.
        await store.receive(.profileLoaded(updated)) {
            $0.profile = updated
        }
        #expect(savedName.value == "Mari")
    }

    @Test
    func profileEditFailedSaveKeepsTheSheetWithTheErrorCopy() async {
        var initialState = MeFeature.State()
        initialState.profile = .preview

        let store = TestStore(initialState: initialState) {
            MeFeature()
        } withDependencies: {
            $0.profileRepository.updateName = { _ in throw APIError.emptyEnvelope }
        }

        await store.send(.editProfileTapped) {
            $0.editProfile = ProfileEditFeature.State(profile: .preview)
        }
        await store.send(.editProfile(.presented(.binding(.set(\.draftName, "Mari"))))) {
            $0.editProfile?.draftName = "Mari"
        }
        await store.send(.editProfile(.presented(.saveTapped))) {
            $0.editProfile?.isSaving = true
        }
        await store.receive(.editProfile(.presented(.saveCompleted(false)))) {
            $0.editProfile?.isSaving = false
            $0.editProfile?.saveFailed = true
        }
    }

    @Test
    func profileEditNoOpSaveJustDismisses() async {
        var initialState = MeFeature.State()
        initialState.profile = .preview

        let store = TestStore(initialState: initialState) {
            MeFeature()
        }

        await store.send(.editProfileTapped) {
            $0.editProfile = ProfileEditFeature.State(profile: .preview)
        }
        // Nothing changed — no network call, no refetch, just the dismissal.
        await store.send(.editProfile(.presented(.saveTapped)))
        await store.receive(.editProfile(.dismiss)) {
            $0.editProfile = nil
        }
    }
}
