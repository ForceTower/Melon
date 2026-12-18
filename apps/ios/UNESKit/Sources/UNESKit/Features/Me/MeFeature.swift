import ComposableArchitecture
import Foundation

enum MeShortcut: String, Equatable, Sendable, Identifiable, CaseIterable {
    case assistants, commute, enrollment, calendar, countdown, courseProgress, certificate, history, paradoxo,
         materials, library, retrospective

    var id: String { rawValue }
}

enum MeSettingsRow: String, Equatable, Sendable, CaseIterable {
    case settings, about, feedback, licenses
}

@Reducer
struct MeFeature {
    @ObservableState
    struct State: Equatable {
        /// Session name shown until the profile fetch lands.
        var userName: String?
        var profile: Profile?
        var overview: MeOverview?
        var aboutInfo: AppInfo?
        var isAboutCopied = false
        /// A confirmed logout stays in `.tearingDown` until the root swaps in the farewell.
        var logout: LogoutPhase?
        var path = StackState<Path.State>()
        @Presents var document: MeDocumentFeature.State?
        @Presents var editProfile: ProfileEditFeature.State?
        /// Bumped on every profile-customization save — the view's success
        /// haptic triggers off it.
        var profileSaveCount = 0
        @Shared(.appStorage("theme")) var theme: AppTheme = .system
        @Shared(.appStorage(FeatureFlags.enrollmentEnabledKey)) var isEnrollmentEnabled = false
        @Shared(.appStorage(FeatureFlags.certificateEnabledKey)) var isCertificateEnabled = false
        @Shared(.appStorage(FeatureFlags.historyEnabledKey)) var isHistoryEnabled = false
        @Shared(.appStorage(FeatureFlags.paradoxoEnabledKey)) var isParadoxoEnabled = false
        @Shared(.appStorage(FeatureFlags.materialsEnabledKey)) var isMaterialsEnabled = false
        @Shared(.appStorage(FeatureFlags.libraryEnabledKey)) var isLibraryEnabled = false
        @Shared(.appStorage(FeatureFlags.retrospectiveEnabledKey)) var isRetrospectiveEnabled = false
        @Shared(.appStorage(FeatureFlags.courseProgressEnabledKey)) var isCourseProgressEnabled = false
        @Shared(.appStorage(FeatureFlags.commuteEnabledKey)) var isCommuteEnabled = false
        var retrospectiveSemester: String?
        /// Nil follows the program the student is currently in; tapping the
        /// stat pins an index and walks from there.
        var scoreProgramIndex: Int?

        var displayName: String? { profile?.displayName ?? userName }

        var isLogoutPromptPresented: Bool { logout == .confirming }
        var isLoggingOut: Bool { logout == .tearingDown }

        var coefficientPrograms: [ProgramCoefficient] { overview?.coefficientPrograms ?? [] }

        var shownProgram: ProgramCoefficient? {
            guard let scoreProgramIndex, coefficientPrograms.indices.contains(scoreProgramIndex)
            else { return coefficientPrograms.first }
            return coefficientPrograms[scoreProgramIndex]
        }

        /// Nil unless the student has more than one program — everyone else
        /// keeps the plain "Score" label and an untappable stat.
        var shownProgramLabel: String? {
            guard coefficientPrograms.count > 1 else { return nil }
            return shownProgram?.track ?? String.localized(.programUndergrad)
        }

        /// Always applies the filter, independent of build config (`shortcuts`
        /// is what the grid actually renders).
        var gatedShortcuts: [MeShortcut] {
            MeShortcut.allCases.filter { shortcut in
                switch shortcut {
                case .enrollment: isEnrollmentEnabled
                case .certificate: isCertificateEnabled
                case .history: isHistoryEnabled
                case .paradoxo: isParadoxoEnabled
                case .materials: isMaterialsEnabled
                case .library: isLibraryEnabled
                case .retrospective: isRetrospectiveEnabled && retrospectiveSemester != nil
                case .courseProgress: isCourseProgressEnabled
                case .commute: isCommuteEnabled
                case .assistants, .calendar, .countdown: true
                }
            }
        }

        /// Debug builds skip the gating so every flow stays reachable.
        var shortcuts: [MeShortcut] {
            #if DEBUG
            MeShortcut.allCases
            #else
            gatedShortcuts
            #endif
        }
    }

    enum LogoutPhase: Equatable {
        case confirming
        case tearingDown
    }

    @Reducer
    enum Path {
        case settings(SettingsFeature)
        case passkeys(PasskeysFeature)
        case assistants(AssistantsFeature)
        case connectRequest(ConnectRequestFeature)
        case calendar(CalendarFeature)
        case countdown(FinalCountdownFeature)
        case licenses(LicensesFeature)
        case enrollment(EnrollmentFeature)
        case enrollmentOffers(EnrollmentOffersFeature)
        case enrollmentDiscipline(EnrollmentDisciplineFeature)
        case enrollmentTimetable(EnrollmentTimetableFeature)
        case enrollmentReview(EnrollmentReviewFeature)
        case enrollmentSuccess(EnrollmentSuccessFeature)
        case paradoxo(ParadoxoFeature)
        case retrospective(RetrospectiveFeature)
        case paradoxoExplore(ParadoxoExploreFeature)
        case paradoxoDiscipline(ParadoxoDisciplineFeature)
        case paradoxoTeacher(ParadoxoTeacherFeature)
        case materials(MaterialsFeature)
        case materialsList(MaterialsListFeature)
        case materialsDetail(MaterialsDetailFeature)
        case materialsSaved(MaterialsSavedFeature)
        case library(LibraryFeature)
        case libraryResults(LibraryResultsFeature)
        case libraryWork(LibraryWorkDetailFeature)
        case courseProgress(CourseProgressFeature)
        case curriculumFlow(CurriculumFlowFeature)
        // A reducer enum nests through its `body`; it has no initializer.
        case commute(CommutePath.Body = CommutePath.body)
    }

    enum Action: Equatable {
        case task
        case retrospectiveWindowChecked(String?)
        case overviewUpdated(CachedMeOverview)
        case profileLoaded(Profile)
        case shortcutTapped(MeShortcut)
        case commutePlanResolved(CommutePlan)
        case editProfileTapped
        case scoreProgramTapped
        case editProfile(PresentationAction<ProfileEditFeature.Action>)
        case deeplinkOpened(Deeplink)
        case settingsRowTapped(MeSettingsRow)
        case aboutInfoResolved(AppInfo)
        case aboutCopyTapped
        case aboutCopyFeedbackExpired
        case aboutDismissed
        case logoutTapped
        case logoutPromptDismissed
        case logoutConfirmed
        case logoutFailed
        case document(PresentationAction<MeDocumentFeature.Action>)
        case path(StackActionOf<Path>)
        case delegate(Delegate)

        enum Delegate: Equatable {
            case loggedOut(firstName: String?)
        }

        /// The hub is the fallback floor when the target can't be fetched.
        enum Deeplink: Equatable {
            case assistants
            case connect(code: String)
            case calendar
            case materialsHub
            case material(Material)
            case materialsDiscipline(MaterialsDiscipline)
            case commute(CommutePlan, direction: TransitDirection, follow: CommuteFollowFeature.State?)
        }
    }

    @Dependency(\.meRepository) var meRepository
    @Dependency(\.localDocuments) var localDocuments
    @Dependency(\.profileRepository) var profileRepository
    @Dependency(\.sessionStore) var sessionStore
    @Dependency(\.push) var push
    @Dependency(\.commuteActivity) var commuteActivity
    @Dependency(\.appInfo) var appInfo
    @Dependency(\.pasteboard) var pasteboard
    @Dependency(\.openURL) var openURL
    @Dependency(\.locale) var locale
    @Dependency(\.continuousClock) var clock
    @Dependency(\.mirrorStore) var mirrorStore
    @Dependency(\.date) var date
    @Dependency(\.analytics) var analytics
    @Dependency(\.commutePlanRepository) var commutePlanRepository

    private let log = Log.scoped("MeFeature")

    private enum CancelID { case observation, aboutResolve, aboutCopyFeedback }

    var body: some ReducerOf<Self> {
        Reduce { state, action in
            switch action {
            case .task:
                if state.userName == nil {
                    state.userName = sessionStore.current()?.user.name
                }
                // The observation replays the mirror on subscription, so
                // every appearance rehydrates; the one-shot fetch only runs
                // on the first one. A pushed calendar sits outside the tab's
                // own task, so the resume wake-up is forwarded — it re-anchors
                // "hoje" and refreshes the feed. Assistentes rereads its list
                // the same way: connecting happens in the assistant's own app.
                let effects = [observeMirror(), checkRetrospectiveWindow(state)]
                    + (state.overview == nil ? [loadProfile()] : [])
                    + wakePushedScreens(in: state)
                return .merge(effects)

            case let .retrospectiveWindowChecked(semester):
                state.retrospectiveSemester = semester
                return .none

            case let .overviewUpdated(cached):
                state.overview = cached.overview
                return .none

            case let .profileLoaded(profile):
                state.profile = profile
                return .none

            case let .shortcutTapped(shortcut):
                analytics.selectContent(contentType: ContentTypes.shortcut, itemId: shortcut.analyticsItemId)
                switch shortcut {
                case .assistants:
                    state.path.open(.assistants(AssistantsFeature.State()))
                case .commute:
                    // The mirror answers on subscription, so the flow opens
                    // on the saved stop (or the intro) without flashing the other.
                    return .run { send in
                        for await plan in commutePlanRepository.observe() {
                            await send(.commutePlanResolved(plan))
                            return
                        }
                    }
                case .enrollment:
                    state.path.open(.enrollment(EnrollmentFeature.State(profile: state.profile)))
                case .calendar:
                    state.path.open(.calendar(CalendarFeature.State()))
                case .countdown:
                    state.path.open(.countdown(FinalCountdownFeature.State()))
                case .courseProgress:
                    state.path.open(.courseProgress(CourseProgressFeature.State(course: state.profile?.course)))
                case .certificate:
                    state.document = documentState(.enrollmentCertificate, from: state)
                case .history:
                    state.document = documentState(.academicHistory, from: state)
                case .paradoxo:
                    state.path.open(.paradoxo(ParadoxoFeature.State()))
                case .materials:
                    state.path.open(.materials(MaterialsFeature.State()))
                case .library:
                    state.path.open(.library(LibraryFeature.State()))
                case .retrospective:
                    // DEBUG builds surface the shortcut even outside the
                    // window; fall back to the newest mirrored semester code.
                    #if DEBUG
                    let semesterCode = state.retrospectiveSemester ?? "20261"
                    #else
                    guard let semesterCode = state.retrospectiveSemester else { return .none }
                    #endif
                    state.path.open(.retrospective(RetrospectiveFeature.State(
                        semesterCode: semesterCode
                    )))
                }
                return .none

            case let .commutePlanResolved(plan):
                let direction = CommuteDaySchedule().direction(for: plan, at: date.now) ?? .toCampus
                state.path.open(.commute(.board(CommuteBoardFeature.State(direction: direction, plan: plan))))
                return .none

            case .editProfileTapped:
                // The sheet needs the fetched profile — the portal name and
                // server customizations seed it.
                guard let profile = state.profile else { return .none }
                analytics.selectContent(contentType: ContentTypes.setting, itemId: "edit_profile")
                state.editProfile = ProfileEditFeature.State(profile: profile)
                return .none

            case .scoreProgramTapped:
                let programs = state.coefficientPrograms
                guard programs.count > 1 else { return .none }
                let shown = state.shownProgram.flatMap { programs.firstIndex(of: $0) } ?? 0
                state.scoreProgramIndex = (shown + 1) % programs.count
                return .none

            case .editProfile(.presented(.delegate(.saved))):
                analytics.selectContent(contentType: ContentTypes.setting, itemId: "edit_profile", properties: ["action": "save"])
                state.profileSaveCount += 1
                // Re-pull the profile so state picks up what the server
                // actually stored (it normalizes a re-typed portal name to
                // null, and mints a fresh picture URL).
                return loadProfile()

            case .editProfile:
                return .none

            case let .deeplinkOpened(deeplink):
                // Rewrite the stack to the path the user would have walked
                // organically, so back behaves as if they had — and a
                // notification tap lands in a predictable place even when
                // the tab already had depth.
                var path = StackState<Path.State>()
                switch deeplink {
                case .assistants:
                    path.append(.assistants(AssistantsFeature.State()))
                case let .connect(code):
                    path.append(.assistants(AssistantsFeature.State()))
                    path.append(.connectRequest(ConnectRequestFeature.State(code: code)))
                case .calendar:
                    path.append(.calendar(CalendarFeature.State()))
                case .materialsHub:
                    path.append(.materials(MaterialsFeature.State()))
                case let .material(material):
                    path.append(.materials(MaterialsFeature.State()))
                    path.append(.materialsDetail(MaterialsDetailFeature.State(material: material)))
                case let .materialsDiscipline(discipline):
                    path.append(.materials(MaterialsFeature.State()))
                    path.append(.materialsList(MaterialsListFeature.State(discipline: discipline)))
                case let .commute(plan, direction, follow):
                    path.append(.commute(.board(CommuteBoardFeature.State(direction: direction, plan: plan))))
                    if let follow {
                        path.append(.commute(.follow(follow)))
                    }
                }
                state.path = path
                return .none

            case let .settingsRowTapped(row):
                switch row {
                case .settings:
                    analytics.selectContent(contentType: ContentTypes.shortcut, itemId: "settings")
                    state.path.open(.settings(SettingsFeature.State(
                        profile: state.profile,
                        userName: state.userName
                    )))
                case .licenses:
                    state.path.open(.licenses(LicensesFeature.State()))
                case .about:
                    // The sheet opens with the synchronous snapshot; StoreKit
                    // refines the channel label right behind it.
                    state.aboutInfo = appInfo.current()
                    return .run { send in
                        await send(.aboutInfoResolved(appInfo.resolved()))
                    }
                    .cancellable(id: CancelID.aboutResolve, cancelInFlight: true)
                case .feedback:
                    let url = feedbackSMSURL(for: appInfo.current())
                    return .run { _ in
                        guard let url else { return }
                        await openURL(url)
                    }
                }
                return .none

            case let .aboutInfoResolved(info):
                state.aboutInfo = info
                return .none

            case .aboutCopyTapped:
                guard let info = state.aboutInfo else { return .none }
                state.isAboutCopied = true
                return .run { send in
                    await pasteboard.copy(info.debugText)
                    try await clock.sleep(for: .milliseconds(1800))
                    await send(.aboutCopyFeedbackExpired)
                }
                .cancellable(id: CancelID.aboutCopyFeedback, cancelInFlight: true)

            case .aboutCopyFeedbackExpired:
                state.isAboutCopied = false
                return .none

            case .aboutDismissed:
                state.aboutInfo = nil
                state.isAboutCopied = false
                return .merge(
                    .cancel(id: CancelID.aboutResolve),
                    .cancel(id: CancelID.aboutCopyFeedback)
                )

            case .logoutTapped:
                guard state.logout == nil else { return .none }
                log.info("begin logout")
                state.logout = .confirming
                return .none

            case .logoutPromptDismissed:
                guard state.logout == .confirming else { return .none }
                state.logout = nil
                return .none

            case .logoutConfirmed:
                guard state.logout == .confirming else { return .none }
                log.info("confirm logout")
                analytics.selectContent(contentType: ContentTypes.setting, itemId: "logout", properties: ["action": "logout"])
                state.logout = .tearingDown
                state.$theme.withLock { $0 = .system }
                let firstName = firstName(of: state.displayName)
                return .run { [log] send in
                    // Before the session clears — the DELETEs need the bearer.
                    await commuteActivity.stopAll()
                    await push.unregister()
                    do {
                        try sessionStore.clear()
                        log.info("session logout ok")
                    } catch {
                        // The Keychain still holds the session, so the next
                        // launch would land back in the shell.
                        log.error("session logout failed; staying signed in", error: error)
                        await send(.logoutFailed)
                        return
                    }
                    // The root wipes the mirror once this shell's effects are
                    // cancelled, so none of them can write the account back.
                    await send(.delegate(.loggedOut(firstName: firstName)))
                }

            case .logoutFailed:
                state.logout = nil
                return .none

            case let .path(.element(id: _, action: pathAction)):
                return .merge(
                    routeSettings(pathAction, state: &state),
                    routeAssistants(pathAction, state: &state),
                    routeEnrollment(pathAction, state: &state),
                    routeParadoxo(pathAction, state: &state),
                    routeMaterials(pathAction, state: &state),
                    routeLibrary(pathAction, state: &state),
                    routeCourseProgress(pathAction, state: &state),
                    routeCommute(pathAction, state: &state)
                )

            case .document, .path, .delegate:
                return .none
            }
        }
        .ifLet(\.$document, action: \.document) {
            MeDocumentFeature()
        }
        .ifLet(\.$editProfile, action: \.editProfile) {
            ProfileEditFeature()
        }
        .forEach(\.path, action: \.path)
    }

    private func documentState(_ document: AcademicDocument, from state: State) -> MeDocumentFeature.State {
        MeDocumentFeature.State(
            document: document,
            // The registry name, never the display customization — documents
            // are university-issued.
            studentName: state.profile?.name ?? state.userName,
            course: state.profile?.course,
            score: state.overview?.coefficient?.value,
            stored: localDocuments.load(document)
        )
    }

    private func routeSettings(_ action: Path.Action, state: inout State) -> Effect<Action> {
        if case .settings(.delegate(.openPasskeys)) = action {
            state.path.append(.passkeys(PasskeysFeature.State(
                accountName: state.displayName,
                accountImageUrl: state.profile?.imageUrl
            )))
        }
        return .none
    }

    private func routeAssistants(_ action: Path.Action, state: inout State) -> Effect<Action> {
        switch action {
        case let .assistants(.delegate(.openConnect(code))):
            state.path.append(.connectRequest(ConnectRequestFeature.State(code: code)))

        case .connectRequest(.delegate(.approved)):
            // The new connection waits on the list underneath.
            return .merge(state.path.ids.compactMap { id in
                guard case .assistants = state.path[id: id] else { return nil }
                return .send(.path(.element(id: id, action: .assistants(.refreshRequested))))
            })

        case .connectRequest(.delegate(.finished)):
            if case .connectRequest = state.path.last {
                state.path.removeLast()
            }

        default:
            break
        }
        return .none
    }

    private func routeEnrollment(_ action: Path.Action, state: inout State) -> Effect<Action> {
        switch action {
        case .enrollment(.delegate(.openOffers)):
            state.path.append(.enrollmentOffers(EnrollmentOffersFeature.State()))

        case let .enrollment(.delegate(.openDiscipline(id))),
             let .enrollmentOffers(.delegate(.openDiscipline(id))):
            state.path.append(.enrollmentDiscipline(EnrollmentDisciplineFeature.State(disciplineId: id)))

        case .enrollment(.delegate(.openReview)),
             .enrollmentOffers(.delegate(.openReview)),
             .enrollmentTimetable(.delegate(.openReview)):
            state.path.append(.enrollmentReview(EnrollmentReviewFeature.State()))

        case .enrollmentOffers(.delegate(.openTimetable)),
             .enrollmentDiscipline(.delegate(.openTimetable)),
             .enrollmentReview(.delegate(.openTimetable)):
            state.path.append(.enrollmentTimetable(EnrollmentTimetableFeature.State()))

        case .enrollmentReview(.delegate(.submitted)):
            // Collapse the flow to its entry screen underneath the
            // confirmation, so back navigation can't reenter the review.
            // Bounded to enrollment steps so it can never strip screens
            // beneath the flow.
            while let last = state.path.last, last.isEnrollmentStep {
                state.path.removeLast()
            }
            state.path.append(.enrollmentSuccess(EnrollmentSuccessFeature.State()))

        case .enrollmentSuccess(.delegate(.finished)):
            // Guarded so a duplicate delivery can't pop the entry screen too.
            if case .enrollmentSuccess = state.path.last {
                state.path.removeLast()
            }

        default:
            break
        }
        return .none
    }

    private func routeParadoxo(_ action: Path.Action, state: inout State) -> Effect<Action> {
        switch action {
        case let .paradoxo(.delegate(.openDiscipline(id, name))),
             let .paradoxoTeacher(.delegate(.openDiscipline(id, name))):
            state.path.append(.paradoxoDiscipline(ParadoxoDisciplineFeature.State(disciplineId: id, name: name)))

        case let .paradoxo(.delegate(.openTeacher(id, name))),
             let .paradoxoDiscipline(.delegate(.openTeacher(id, name))):
            state.path.append(.paradoxoTeacher(ParadoxoTeacherFeature.State(teacherId: id, name: name)))

        case let .paradoxo(.delegate(.openExplore(ranking))):
            state.path.append(.paradoxoExplore(ParadoxoExploreFeature.State(ranking: ranking)))

        case let .paradoxoExplore(.delegate(.open(ref, name))):
            switch ref.kind {
            case .discipline:
                state.path.append(.paradoxoDiscipline(ParadoxoDisciplineFeature.State(disciplineId: ref.id, name: name)))
            case .teacher:
                state.path.append(.paradoxoTeacher(ParadoxoTeacherFeature.State(teacherId: ref.id, name: name)))
            }

        default:
            break
        }
        return .none
    }

    private func routeMaterials(_ action: Path.Action, state: inout State) -> Effect<Action> {
        switch action {
        case let .materials(.delegate(.openDiscipline(discipline))):
            state.path.append(.materialsList(MaterialsListFeature.State(discipline: discipline)))

        case .materials(.delegate(.openSaved)):
            state.path.append(.materialsSaved(MaterialsSavedFeature.State()))

        case let .materialsList(.delegate(.openMaterial(material, _))),
             let .materialsSaved(.delegate(.openMaterial(material))):
            state.path.append(.materialsDetail(MaterialsDetailFeature.State(material: material)))

        default:
            break
        }
        return .none
    }

    private func routeLibrary(_ action: Path.Action, state: inout State) -> Effect<Action> {
        switch action {
        case let .library(.delegate(.openResults(terms, facets))):
            state.path.append(.libraryResults(LibraryResultsFeature.State(terms: terms, facets: facets)))

        case let .library(.delegate(.openWork(work))),
             let .libraryResults(.delegate(.openWork(work))):
            state.path.append(.libraryWork(LibraryWorkDetailFeature.State(work: work)))

        case let .libraryWork(.delegate(.search(query, scope))):
            state.path.append(.libraryResults(LibraryResultsFeature.State(query: query, scope: scope)))

        default:
            break
        }
        return .none
    }

    /// Carries the mirrored payload so the fluxograma renders offline.
    private func routeCourseProgress(_ action: Path.Action, state: inout State) -> Effect<Action> {
        if case let .courseProgress(.delegate(.openFlowchart(progress))) = action {
            state.path.append(.curriculumFlow(CurriculumFlowFeature.State(progress: progress)))
        }
        return .none
    }

    /// Home's hero picks the change up from the mirror.
    private func routeCommute(_ action: Path.Action, state: inout State) -> Effect<Action> {
        guard case let .commute(action) = action, let route = CommutePath.route(action) else { return .none }
        switch route {
        case let .push(screen):
            state.path.append(.commute(screen))
        case let .saved(_, board):
            state.path.open(.commute(board))
        case .removed:
            state.path = StackState()
        }
        return .none
    }

    private func wakePushedScreens(in state: State) -> [Effect<Action>] {
        state.path.ids.compactMap { id in
            switch state.path[id: id] {
            case .calendar: .send(.path(.element(id: id, action: .calendar(.task))))
            case .assistants: .send(.path(.element(id: id, action: .assistants(.refreshRequested))))
            default: nil
            }
        }
    }

    private func checkRetrospectiveWindow(_ state: State) -> Effect<Action> {
        guard state.isRetrospectiveEnabled else { return .none }
        return .run { send in
            await send(.retrospectiveWindowChecked(try? await mirrorStore.retrospectiveWindowCode(now: date.now)))
        }
    }

    private func observeMirror() -> Effect<Action> {
        .run { send in
            for await cached in meRepository.observe() {
                await send(.overviewUpdated(cached))
            }
        }
        .cancellable(id: CancelID.observation, cancelInFlight: true)
    }

    private func loadProfile() -> Effect<Action> {
        .run { [log] send in
            // Only feeds the course line — ignore failures.
            do {
                let profile = try await profileRepository.current()
                await send(.profileLoaded(profile))
            } catch {
                log.debug("me profile load failed")
            }
        }
    }

    private func firstName(of name: String?) -> String? {
        name?.split(separator: " ").first.map(String.init)
    }

    private func feedbackSMSURL(for info: AppInfo) -> URL? {
        let body = """
        UNES \(info.version)(\(info.build)) - \(info.deviceModel) \(locale.identifier)
        id: \(info.machineId)
        \(String.localized(.meFeedbackSmsFooter))
        """
        guard let encoded = body.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) else {
            return nil
        }
        return URL(string: "sms:joaopaulo761@gmail.com?&body=\(encoded)")
    }
}

/// Mirrors Android's `trackShortcutOpen`/`shortcutItemId` literals verbatim.
extension MeShortcut {
    var analyticsItemId: String {
        switch self {
        case .assistants: "assistants"
        case .commute: "commute"
        case .enrollment: "enrollment"
        case .calendar: "calendar"
        case .countdown: "final_countdown"
        case .courseProgress: "course_progress"
        case .certificate: "certificate"
        case .history: "academic_history"
        case .paradoxo: "paradoxo"
        case .materials: "materials"
        case .library: "library"
        case .retrospective: "retrospective"
        }
    }
}

extension MeFeature.Path.State: Equatable {}
extension MeFeature.Path.Action: Equatable {}

extension MeFeature.Path.State {
    fileprivate var isEnrollmentStep: Bool {
        switch self {
        case .enrollmentOffers, .enrollmentDiscipline, .enrollmentTimetable, .enrollmentReview:
            true
        default:
            false
        }
    }
}
