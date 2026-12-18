package dev.forcetower.unes.ui.feature.connected

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation3.runtime.NavEntryDecorator
import androidx.navigation3.runtime.NavKey
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.runtime.rememberDecoratedNavEntries
import androidx.navigation3.runtime.rememberSaveableStateHolderNavEntryDecorator
import androidx.navigation3.ui.NavDisplay
import dev.forcetower.melon.feature.paradoxo.domain.model.ParadoxoExploreKind
import dev.forcetower.melon.feature.transit.domain.model.TransitDirection
import dev.forcetower.unes.designsystem.foundation.RevealWindowHost
import dev.forcetower.unes.designsystem.theme.MelonMotion
import dev.forcetower.unes.designsystem.theme.MelonTheme
import dev.forcetower.unes.designsystem.theme.melon
import dev.forcetower.unes.ui.feature.assistants.AssistantsScreen
import dev.forcetower.unes.ui.feature.assistants.connect.ConnectRequestScreen
import dev.forcetower.unes.ui.feature.calendar.CalendarScreen
import dev.forcetower.unes.ui.feature.campusevent.CampusEventActivityScreen
import dev.forcetower.unes.ui.feature.campusevent.CampusEventOrganizationsScreen
import dev.forcetower.unes.ui.feature.campusevent.CampusEventScreen
import dev.forcetower.unes.ui.feature.campusevent.CampusEventSpeakersScreen
import dev.forcetower.unes.ui.feature.campusevent.CampusEventVenuesScreen
import dev.forcetower.unes.ui.feature.campusevent.CampusEventViewModel
import dev.forcetower.unes.ui.feature.campusevent.CampusEventWorkshopsScreen
import dev.forcetower.unes.ui.feature.commute.CommuteBoardIntent
import dev.forcetower.unes.ui.feature.commute.CommuteBoardScreen
import dev.forcetower.unes.ui.feature.commute.CommuteBoardViewModel
import dev.forcetower.unes.ui.feature.commute.CommuteDirectionScreen
import dev.forcetower.unes.ui.feature.commute.CommuteFollowIntent
import dev.forcetower.unes.ui.feature.commute.CommuteFollowScreen
import dev.forcetower.unes.ui.feature.commute.CommuteFollowSeed
import dev.forcetower.unes.ui.feature.commute.CommuteFollowViewModel
import dev.forcetower.unes.ui.feature.commute.CommuteLinesScreen
import dev.forcetower.unes.ui.feature.commute.CommuteSetupIntent
import dev.forcetower.unes.ui.feature.commute.CommuteSetupViewModel
import dev.forcetower.unes.ui.feature.commute.CommuteStopPickerScreen
import dev.forcetower.unes.ui.feature.courseprogress.CourseProgressScreen
import dev.forcetower.unes.ui.feature.courseprogress.CurriculumFlowScreen
import dev.forcetower.unes.ui.feature.disciplinedetail.DisciplineDetailRoute
import dev.forcetower.unes.ui.feature.disciplines.Discipline
import dev.forcetower.unes.ui.feature.disciplines.DisciplinesIntent
import dev.forcetower.unes.ui.feature.disciplines.DisciplinesListViewModel
import dev.forcetower.unes.ui.feature.disciplines.DisciplinesScreen
import dev.forcetower.unes.ui.feature.enrollment.EnrollmentDisciplineScreen
import dev.forcetower.unes.ui.feature.enrollment.EnrollmentOffersScreen
import dev.forcetower.unes.ui.feature.enrollment.EnrollmentReviewScreen
import dev.forcetower.unes.ui.feature.enrollment.EnrollmentScreen
import dev.forcetower.unes.ui.feature.enrollment.EnrollmentSuccessScreen
import dev.forcetower.unes.ui.feature.enrollment.EnrollmentTimetableScreen
import dev.forcetower.unes.ui.feature.finalcountdown.FinalCountdownScreen
import dev.forcetower.unes.ui.feature.library.results.LibraryResultsScreen
import dev.forcetower.unes.ui.feature.library.search.LibraryScreen
import dev.forcetower.unes.ui.feature.library.work.LibraryWorkScreen
import dev.forcetower.unes.ui.feature.licenses.LicensesScreen
import dev.forcetower.unes.ui.feature.materials.MaterialsDetailIntent
import dev.forcetower.unes.ui.feature.materials.MaterialsDetailScreen
import dev.forcetower.unes.ui.feature.materials.MaterialsDetailViewModel
import dev.forcetower.unes.ui.feature.materials.MaterialsHubScreen
import dev.forcetower.unes.ui.feature.materials.MaterialsListScreen
import dev.forcetower.unes.ui.feature.materials.MaterialsSavedScreen
import dev.forcetower.unes.ui.feature.me.MeScreen
import dev.forcetower.unes.ui.feature.messages.MessageDetailRoute
import dev.forcetower.unes.ui.feature.messages.MessagesIntent
import dev.forcetower.unes.ui.feature.messages.MessagesScreen
import dev.forcetower.unes.ui.feature.messages.MessagesViewModel
import dev.forcetower.unes.ui.feature.onboarding.components.SystemBarIconsEffect
import dev.forcetower.unes.ui.feature.overview.ColorFor
import dev.forcetower.unes.ui.feature.overview.OverviewScreen
import dev.forcetower.unes.ui.feature.paradoxo.ParadoxoDisciplineScreen
import dev.forcetower.unes.ui.feature.paradoxo.ParadoxoExploreScreen
import dev.forcetower.unes.ui.feature.paradoxo.ParadoxoScreen
import dev.forcetower.unes.ui.feature.paradoxo.ParadoxoTeacherScreen
import dev.forcetower.unes.ui.feature.schedule.ScheduleRoute
import dev.forcetower.unes.ui.feature.settings.SettingsScreen
import dev.forcetower.unes.ui.feature.settings.appicon.AppIconUnlockIntent
import dev.forcetower.unes.ui.feature.settings.appicon.AppIconUnlockSheet
import dev.forcetower.unes.ui.feature.settings.appicon.AppIconUnlockViewModel
import dev.forcetower.unes.ui.feature.settings.passkeys.PasskeysScreen

@Composable
internal fun ConnectedScreen(
    onLoggedOut: () -> Unit,
    modifier: Modifier = Modifier,
    onOpenFolioRunner: () -> Unit = {},
    onOpenRetrospective: (semesterCode: String) -> Unit = {},
) {
    val vm: ConnectedViewModel = hiltViewModel()
    // Fires on initial mount AND on every background → foreground transition.
    // Concurrent calls are deduped by a Mutex inside `ConnectedViewModel`.
    LifecycleEventEffect(Lifecycle.Event.ON_START) { vm.onAppeared() }

    val navigator = rememberConnectedNavigator(initial = ConnectedTab.Overview)
    // Central screen_view pipeline for every route inside the shell: fires
    // on the initial route, every tab switch (each tab root is its own
    // screen), every push, and every pop — the ViewModel dedupes consecutive
    // repeats so recompositions don't double-fire.
    LaunchedEffect(navigator) {
        snapshotFlow { navigator.activeStack.lastOrNull() }
            .collect { route -> route?.let { vm.onRouteShown(it) } }
    }
    // Live unread count piggybacks on `MessagesViewModel`. Without nav3
    // viewmodel-decoration, `hiltViewModel()` resolves to the activity
    // store, so this instance is shared with the one inside the Messages
    // tab — the second `collectAsStateWithLifecycle` is essentially free.
    val messagesVm: MessagesViewModel = hiltViewModel()
    val messagesState by messagesVm.state.collectAsStateWithLifecycle()
    // Same shared-VM trick as messages: the disciplines list VM holds the
    // tap seed, so the detail route can read it without an extra navigation
    // payload (which Nav3 would have to serialize).
    val disciplinesVm: DisciplinesListViewModel = hiltViewModel()
    // Materiais is online-only with no per-material fetch endpoint, so the
    // detail seed rides the same shared-VM channel.
    val materialsDetailVm: MaterialsDetailViewModel = hiltViewModel()
    // Shared with the campus-event hub (activity store): while its fullscreen
    // welcome reveal owns the screen, the bottom bar hides and the status-bar
    // icons flip light.
    val campusEventVm: CampusEventViewModel = hiltViewModel()
    val campusEventState by campusEventVm.state.collectAsStateWithLifecycle()
    // Meu trajeto hand-offs: the board seeds the follow screen with the
    // arrival it showed, and the board / Hoje seed the setup session with the
    // plan being edited, so neither push serializes a payload.
    val commuteBoardVm: CommuteBoardViewModel = hiltViewModel()
    val commuteFollowVm: CommuteFollowViewModel = hiltViewModel()
    val commuteSetupVm: CommuteSetupViewModel = hiltViewModel()
    // Hosted by the shell so a secret icon found on the watch is announced on any screen.
    val appIconUnlockVm: AppIconUnlockViewModel = hiltViewModel()
    val appIconUnlockState by appIconUnlockVm.state.collectAsStateWithLifecycle()
    if (appIconUnlockState.celebrating.isNotEmpty()) {
        AppIconUnlockSheet(
            icons = appIconUnlockState.celebrating,
            onUse = { appIconUnlockVm.onIntent(AppIconUnlockIntent.UseTapped(it)) },
            onDismiss = { appIconUnlockVm.onIntent(AppIconUnlockIntent.Dismissed) },
        )
    }

    fun seedCommuteFollow(seed: CommuteFollowSeed) {
        commuteFollowVm.onIntent(CommuteFollowIntent.Seed(seed.arrival, seed.direction, seed.stopId, seed.receivedAt))
    }

    // Applies buffered deeplink targets (notification taps, VIEW intents) —
    // including one that arrived before this shell existed (cold start,
    // mid-onboarding): the handler's conflated channel holds it until here.
    // The followed-bus notification seeds its follow screen like the board does.
    LaunchedEffect(navigator) {
        vm.deepLinks.collect { target ->
            (target as? DeepLinkTarget.CommuteFollow)?.bus?.let(::seedCommuteFollow)
            navigator.open(target)
        }
    }

    // Saving replaces the setup steps with the board, and removing the plan
    // returns to where the flow opened.
    fun closeCommuteFlow() {
        commuteBoardVm.onIntent(CommuteBoardIntent.Closed)
        navigator.activeStack.removeAll { it.isCommuteRoute }
    }

    // A later setup step restored without its session (the process was
    // recreated under it) gives way to the first, which starts over.
    fun restartCommuteSetup() {
        navigator.activeStack.removeAll {
            it is ConnectedRoute.CommuteSetupStop || it is ConnectedRoute.CommuteSetupLines
        }
    }

    // The board forgets its entry once its route has left every stack,
    // however it left (toolbar or system back, a deep link), so the next
    // push opens on the direction it asks for, not on the last pick.
    val boardOnStack = navigator.stacks.values.any { stack -> stack.any { it is ConnectedRoute.Commute } }
    LaunchedEffect(boardOnStack) {
        if (!boardOnStack) commuteBoardVm.onIntent(CommuteBoardIntent.Closed)
    }
    val updateDownloaded by vm.updateDownloaded.collectAsStateWithLifecycle()
    val unreadBadges = mapOf(
        ConnectedTab.Messages to messagesState.rawItems.count { it.isUnread },
    ).filterValues { it > 0 }

    // Captured in composition so tap callbacks (which run outside it) can
    // resolve the stable per-discipline tint for detail seeds.
    val palette = MaterialTheme.melon.palette

    // Content sits above the opaque bar, so screens need no scroll space
    // reserved for floating chrome.
    val bottomInset = 0.dp

    // Lifted above the per-tab decorated entries below so saveable state
    // (lazy scroll positions, expanded/collapsed flags) survives tab
    // switches even though inactive tabs leave composition.
    val saveableDecorator = rememberSaveableStateHolderNavEntryDecorator<NavKey>()
    // Scopes the design-system on-appear reveal to each destination: the
    // staggered entrance plays whenever a screen (re)appears, and the first
    // user scroll closes the window so lazy rows composed by scrolling —
    // in either direction — render in place instead of replaying it.
    val revealDecorator = remember {
        NavEntryDecorator<NavKey> { entry -> RevealWindowHost { entry.Content() } }
    }

    val entriesByTab = navigator.stacks.mapValues { (_, stack) ->
        rememberDecoratedNavEntries(
            backStack = stack,
            entryDecorators = listOf(saveableDecorator, revealDecorator),
            entryProvider = entryProvider {
                entry<ConnectedRoute.Overview>(metadata = TabRootMetadata) {
                    OverviewScreen(
                        bottomInset = bottomInset,
                        onOpenDiscipline = { d ->
                            val offerId = d.offerId ?: return@OverviewScreen
                            disciplinesVm.onIntent(
                                DisciplinesIntent.OpenDiscipline(
                                    seedDiscipline(
                                        code = d.code,
                                        title = d.title,
                                        prof = "",
                                        color = ColorFor.discipline(palette, d.code),
                                        offerId = offerId,
                                    ),
                                ),
                            )
                            navigator.navigate(ConnectedRoute.DisciplineDetail(offerId))
                        },
                        onOpenMessages = { navigator.selectTab(ConnectedTab.Messages) },
                        onOpenSchedule = { navigator.selectTab(ConnectedTab.Schedule) },
                        onOpenProfile = { navigator.selectTab(ConnectedTab.Me) },
                        onOpenCampusEvent = { navigator.navigate(ConnectedRoute.CampusEvent) },
                        onOpenRetrospective = onOpenRetrospective,
                        onOpenCommute = { direction ->
                            navigator.navigate(ConnectedRoute.Commute(direction.wire))
                        },
                        onOpenCommuteSetup = {
                            commuteSetupVm.onIntent(CommuteSetupIntent.Enter)
                            navigator.navigate(ConnectedRoute.CommuteSetupDirection)
                        },
                    )
                }
                entry<ConnectedRoute.Schedule>(metadata = TabRootMetadata) {
                    ScheduleRoute(
                        bottomInset = bottomInset,
                        onOpenDiscipline = { c ->
                            val offerId = c.offerId ?: return@ScheduleRoute
                            disciplinesVm.onIntent(
                                DisciplinesIntent.OpenDiscipline(
                                    seedDiscipline(
                                        code = c.code,
                                        title = c.title,
                                        prof = c.prof,
                                        color = c.color,
                                        offerId = offerId,
                                    ),
                                ),
                            )
                            navigator.navigate(ConnectedRoute.DisciplineDetail(offerId))
                        },
                        onOpenMaterials = { c ->
                            val disciplineId = c.disciplineId ?: return@ScheduleRoute
                            navigator.navigate(
                                ConnectedRoute.MaterialsDiscipline(
                                    disciplineId = disciplineId,
                                    code = c.code,
                                    name = c.title,
                                ),
                            )
                        },
                        onOpenFolioRunner = onOpenFolioRunner,
                    )
                }
                entry<ConnectedRoute.Classes>(metadata = TabRootMetadata) {
                    DisciplinesScreen(
                        bottomInset = bottomInset,
                        onOpenDiscipline = { d ->
                            val offerId = d.offerId ?: return@DisciplinesScreen
                            disciplinesVm.onIntent(DisciplinesIntent.OpenDiscipline(d))
                            navigator.navigate(ConnectedRoute.DisciplineDetail(offerId))
                        },
                    )
                }
                entry<ConnectedRoute.DisciplineDetail> { route ->
                    DisciplineDetailRoute(
                        offerId = route.offerId,
                        listVm = disciplinesVm,
                        onBack = { navigator.goBack() },
                        onOpenMaterials = { disciplineId, code, name ->
                            navigator.navigate(
                                ConnectedRoute.MaterialsDiscipline(
                                    disciplineId = disciplineId,
                                    code = code,
                                    name = name,
                                ),
                            )
                        },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.MessagesList>(metadata = TabRootMetadata) {
                    MessagesScreen(
                        bottomInset = bottomInset,
                        onOpen = { id, seed ->
                            messagesVm.onIntent(MessagesIntent.OpenMessage(id, seed))
                            navigator.navigate(ConnectedRoute.MessageDetail(id))
                        },
                    )
                }
                entry<ConnectedRoute.MessageDetail> { route ->
                    MessageDetailRoute(
                        id = route.id,
                        vm = messagesVm,
                        onBack = { navigator.goBack() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.Me>(metadata = TabRootMetadata) {
                    MeScreen(
                        onLoggedOut = onLoggedOut,
                        onOpenRetrospective = onOpenRetrospective,
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.Settings> {
                    SettingsScreen(
                        onBack = { navigator.goBack() },
                        onOpenPasskeys = { navigator.navigate(ConnectedRoute.Passkeys) },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.Passkeys> {
                    PasskeysScreen(
                        onBack = { navigator.goBack() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.Calendar> {
                    CalendarScreen(
                        onBack = { navigator.goBack() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.FinalCountdown> { route ->
                    FinalCountdownScreen(
                        onBack = { navigator.goBack() },
                        offerId = route.offerId,
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.Licenses> {
                    LicensesScreen(
                        onBack = { navigator.goBack() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.Assistants> {
                    AssistantsScreen(
                        onBack = { navigator.goBack() },
                        onOpenConnectRequest = { code -> navigator.navigate(ConnectedRoute.ConnectRequest(code)) },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.ConnectRequest> { route ->
                    ConnectRequestScreen(
                        code = route.code,
                        onBack = { navigator.goBack() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.Paradoxo> {
                    ParadoxoScreen(
                        onBack = { navigator.goBack() },
                        onOpenDiscipline = { id, name ->
                            navigator.navigate(
                                ConnectedRoute.ParadoxoDiscipline(id, name.ifBlank { null }),
                            )
                        },
                        onOpenTeacher = { id, name ->
                            navigator.navigate(
                                ConnectedRoute.ParadoxoTeacher(id, name.ifBlank { null }),
                            )
                        },
                        onOpenExplore = { kind ->
                            navigator.navigate(ConnectedRoute.ParadoxoExplore(kind.name))
                        },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.ParadoxoDiscipline> { route ->
                    ParadoxoDisciplineScreen(
                        id = route.id,
                        seedName = route.name,
                        onBack = { navigator.goBack() },
                        onOpenTeacher = { id, name ->
                            navigator.navigate(ConnectedRoute.ParadoxoTeacher(id, name))
                        },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.ParadoxoTeacher> { route ->
                    ParadoxoTeacherScreen(
                        id = route.id,
                        seedName = route.name,
                        onBack = { navigator.goBack() },
                        onOpenDiscipline = { id, name ->
                            navigator.navigate(ConnectedRoute.ParadoxoDiscipline(id, name))
                        },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.Library> {
                    LibraryScreen(
                        onBack = { navigator.goBack() },
                        onOpenResults = { query, scope, sessionId ->
                            navigator.navigate(
                                ConnectedRoute.LibraryResults(query, scope, sessionId),
                            )
                        },
                        onOpenWork = { workId, title ->
                            navigator.navigate(ConnectedRoute.LibraryWork(workId, title))
                        },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.LibraryResults> { route ->
                    LibraryResultsScreen(
                        query = route.query,
                        scopeWire = route.scope,
                        sessionId = route.sessionId,
                        onBack = { navigator.goBack() },
                        onOpenWork = { workId, title ->
                            navigator.navigate(ConnectedRoute.LibraryWork(workId, title))
                        },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.LibraryWork> { route ->
                    LibraryWorkScreen(
                        workId = route.workId,
                        seedTitle = route.title,
                        onBack = { navigator.goBack() },
                        onOpenResults = { query, scope, sessionId ->
                            navigator.navigate(
                                ConnectedRoute.LibraryResults(query, scope, sessionId),
                            )
                        },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.Enrollment> {
                    EnrollmentScreen(
                        onBack = { navigator.goBack() },
                        onOpenOffers = { navigator.navigate(ConnectedRoute.EnrollmentOffers) },
                        onOpenDiscipline = { id ->
                            navigator.navigate(ConnectedRoute.EnrollmentDiscipline(id))
                        },
                        onOpenReview = { navigator.navigate(ConnectedRoute.EnrollmentReview) },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.EnrollmentOffers> {
                    EnrollmentOffersScreen(
                        onBack = { navigator.goBack() },
                        onOpenDiscipline = { id ->
                            navigator.navigate(ConnectedRoute.EnrollmentDiscipline(id))
                        },
                        onOpenTimetable = { navigator.navigate(ConnectedRoute.EnrollmentTimetable) },
                        onOpenReview = { navigator.navigate(ConnectedRoute.EnrollmentReview) },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.EnrollmentDiscipline> { route ->
                    EnrollmentDisciplineScreen(
                        disciplineId = route.id,
                        onBack = { navigator.goBack() },
                        onOpenTimetable = { navigator.navigate(ConnectedRoute.EnrollmentTimetable) },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.EnrollmentTimetable> {
                    EnrollmentTimetableScreen(
                        onBack = { navigator.goBack() },
                        onOpenReview = { navigator.navigate(ConnectedRoute.EnrollmentReview) },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.EnrollmentReview> {
                    EnrollmentReviewScreen(
                        onBack = { navigator.goBack() },
                        // Strip the intermediate steps so Success sits directly
                        // above the (now read-only) status hub.
                        onSubmitted = {
                            navigator.activeStack.removeAll { key ->
                                key is ConnectedRoute.EnrollmentOffers ||
                                    key is ConnectedRoute.EnrollmentDiscipline ||
                                    key is ConnectedRoute.EnrollmentTimetable ||
                                    key is ConnectedRoute.EnrollmentReview
                            }
                            navigator.navigate(ConnectedRoute.EnrollmentSuccess)
                        },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.EnrollmentSuccess> {
                    EnrollmentSuccessScreen(onDone = { navigator.goBack() })
                }
                entry<ConnectedRoute.CampusEvent> {
                    CampusEventScreen(
                        onBack = { navigator.goBack() },
                        onOpenActivity = { id ->
                            navigator.navigate(ConnectedRoute.CampusEventActivity(id))
                        },
                        onOpenSpeakers = { navigator.navigate(ConnectedRoute.CampusEventSpeakers) },
                        onOpenWorkshops = { navigator.navigate(ConnectedRoute.CampusEventWorkshops) },
                        onOpenVenues = { navigator.navigate(ConnectedRoute.CampusEventVenues) },
                        onOpenOrganizations = {
                            navigator.navigate(ConnectedRoute.CampusEventOrganizations)
                        },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.CampusEventActivity> { route ->
                    CampusEventActivityScreen(
                        activityId = route.id,
                        onBack = { navigator.goBack() },
                        onOpenVenues = { navigator.navigate(ConnectedRoute.CampusEventVenues) },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.CampusEventSpeakers> {
                    CampusEventSpeakersScreen(
                        onBack = { navigator.goBack() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.CampusEventWorkshops> {
                    CampusEventWorkshopsScreen(
                        onBack = { navigator.goBack() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.CampusEventVenues> {
                    CampusEventVenuesScreen(
                        onBack = { navigator.goBack() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.CampusEventOrganizations> {
                    CampusEventOrganizationsScreen(
                        onBack = { navigator.goBack() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.Commute> { route ->
                    CommuteBoardScreen(
                        direction = route.direction?.let(TransitDirection::fromWire),
                        onBack = { navigator.goBack() },
                        onFollow = { seed ->
                            seedCommuteFollow(seed)
                            navigator.navigate(seed.route())
                        },
                        onEditPlan = { plan ->
                            commuteSetupVm.onIntent(CommuteSetupIntent.Begin(plan))
                            navigator.navigate(ConnectedRoute.CommuteSetupDirection)
                        },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.CommuteFollow> { route ->
                    CommuteFollowScreen(
                        route = route,
                        onBack = { navigator.goBack() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.CommuteSetupDirection> {
                    CommuteDirectionScreen(
                        onBack = { navigator.goBack() },
                        onGoToStop = { navigator.navigate(ConnectedRoute.CommuteSetupStop) },
                        onGoToLines = { direction ->
                            navigator.navigate(ConnectedRoute.CommuteSetupLines(direction.wire))
                        },
                        onRemoved = { closeCommuteFlow() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.CommuteSetupStop> {
                    CommuteStopPickerScreen(
                        onBack = { navigator.goBack() },
                        onGoToLines = { direction ->
                            navigator.navigate(ConnectedRoute.CommuteSetupLines(direction.wire))
                        },
                        onExpired = { restartCommuteSetup() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.CommuteSetupLines> { route ->
                    CommuteLinesScreen(
                        direction = TransitDirection.fromWire(route.direction) ?: TransitDirection.ToCampus,
                        onBack = { navigator.goBack() },
                        onGoToLines = { direction ->
                            navigator.navigate(ConnectedRoute.CommuteSetupLines(direction.wire))
                        },
                        onFinished = { _, direction ->
                            closeCommuteFlow()
                            navigator.navigate(ConnectedRoute.Commute(direction.wire))
                        },
                        onExpired = { restartCommuteSetup() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.ParadoxoExplore> { route ->
                    ParadoxoExploreScreen(
                        kind = runCatching { ParadoxoExploreKind.valueOf(route.kind) }
                            .getOrDefault(ParadoxoExploreKind.Brutal),
                        onBack = { navigator.goBack() },
                        onOpenDiscipline = { id, name ->
                            navigator.navigate(ConnectedRoute.ParadoxoDiscipline(id, name))
                        },
                        onOpenTeacher = { id, name ->
                            navigator.navigate(ConnectedRoute.ParadoxoTeacher(id, name))
                        },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.CourseProgress> {
                    CourseProgressScreen(
                        onBack = { navigator.goBack() },
                        onOpenFlowchart = { navigator.navigate(ConnectedRoute.CurriculumFlow) },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.CurriculumFlow> {
                    CurriculumFlowScreen(
                        onBack = { navigator.goBack() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.Materials> {
                    MaterialsHubScreen(
                        onBack = { navigator.goBack() },
                        onOpenDiscipline = { discipline ->
                            navigator.navigate(
                                ConnectedRoute.MaterialsDiscipline(
                                    disciplineId = discipline.id,
                                    code = discipline.code,
                                    name = discipline.name,
                                ),
                            )
                        },
                        onOpenSaved = { navigator.navigate(ConnectedRoute.MaterialsSaved) },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.MaterialsDiscipline> { route ->
                    MaterialsListScreen(
                        disciplineId = route.disciplineId,
                        seedCode = route.code,
                        seedName = route.name,
                        onBack = { navigator.goBack() },
                        onOpenMaterial = { material ->
                            materialsDetailVm.onIntent(MaterialsDetailIntent.Seed(material))
                            navigator.navigate(ConnectedRoute.MaterialsDetail(material.id))
                        },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.MaterialsDetail> { route ->
                    MaterialsDetailScreen(
                        materialId = route.materialId,
                        onBack = { navigator.goBack() },
                        bottomInset = bottomInset,
                    )
                }
                entry<ConnectedRoute.MaterialsSaved> {
                    MaterialsSavedScreen(
                        onBack = { navigator.goBack() },
                        onOpenMaterial = { material ->
                            materialsDetailVm.onIntent(MaterialsDetailIntent.Seed(material))
                            navigator.navigate(ConnectedRoute.MaterialsDetail(material.id))
                        },
                        bottomInset = bottomInset,
                    )
                }
            },
        )
    }

    val welcomeOwnsScreen = campusEventState.isShowingWelcome &&
        navigator.activeStack.lastOrNull() is ConnectedRoute.CampusEvent
    SystemBarIconsEffect(darkChrome = welcomeOwnsScreen)

    CompositionLocalProvider(LocalConnectedNavigator provides navigator) {
        Column(
            modifier = modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.surface),
        ) {
            Box(modifier = Modifier.weight(1f)) {
                NavDisplay(
                    entries = entriesByTab.getValue(navigator.activeTab),
                    onBack = { navigator.goBack() },
                    transitionSpec = connectedPushTransition,
                    popTransitionSpec = connectedPopTransition,
                    predictivePopTransitionSpec = connectedPredictivePopTransition,
                )
            }
            AnimatedVisibility(
                visible = updateDownloaded && !welcomeOwnsScreen,
                enter = expandVertically(animationSpec = tween(280, easing = MelonMotion.EmphasizedEasing)) +
                    fadeIn(animationSpec = tween(280, easing = MelonMotion.EmphasizedEasing)),
                exit = shrinkVertically(animationSpec = tween(220, easing = MelonMotion.EmphasizedEasing)) +
                    fadeOut(animationSpec = tween(220, easing = MelonMotion.EmphasizedEasing)),
            ) {
                UpdateReadyBanner(
                    onRestart = { vm.completeUpdate() },
                    onDismiss = { vm.dismissUpdateBanner() },
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
                )
            }
            AnimatedVisibility(visible = !welcomeOwnsScreen) {
                ConnectedNavigationBar(
                    active = navigator.activeTab,
                    onChange = { navigator.selectTab(it) },
                    badges = unreadBadges,
                )
            }
        }
    }
}

// The detail VM hydrates the full payload from the disciplines module via
// `offerId`; the seed only powers the first frame so the screen has something
// to render before the flow emits.
private fun seedDiscipline(
    code: String,
    title: String,
    prof: String,
    color: Color,
    offerId: String,
): Discipline =
    Discipline(
        code = code,
        fullCode = code,
        title = title,
        dept = "",
        prof = prof,
        color = color,
        hours = 0,
        absences = 0,
        allowedAbsences = 0,
        sections = emptyList(),
        offerId = offerId,
    )

@Preview
@Composable
private fun ConnectedScreenPreview() {
    MelonTheme { ConnectedScreen(onLoggedOut = {}) }
}
