package dev.forcetower.melon.umbrella

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.analytics.Analytics
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.common.ApplicationContext
import dev.forcetower.melon.core.common.ForegroundSignal
import dev.forcetower.melon.core.logging.CrashReporter
import dev.forcetower.melon.core.logging.LoggingConfig
import dev.forcetower.melon.core.logging.NoopCrashReporter
import dev.forcetower.melon.core.network.BaseUrl
import dev.forcetower.melon.core.network.MachineIdSource
import dev.forcetower.melon.core.network.TlsInterceptionMonitor
import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.feature.auth.domain.usecase.BeginPasskeyLoginUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.BeginRestoreKeyLoginUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.CompletePasskeyLoginUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.CompleteRestoreKeyLoginUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.DeactivateRestoreKeyUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.DeletePasskeyUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.GetPasskeyRegistrationOptionsUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.GetRestoreKeyRegistrationOptionsUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.ListPasskeysUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.LoginUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.RegisterPasskeyUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.RegisterRestoreKeyUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.RenamePasskeyUseCase
import dev.forcetower.melon.feature.calendar.domain.usecase.DeletePersonalEventUseCase
import dev.forcetower.melon.feature.calendar.domain.usecase.ObserveActiveSemesterCodeUseCase
import dev.forcetower.melon.feature.calendar.domain.usecase.ObserveCalendarEventsUseCase
import dev.forcetower.melon.feature.calendar.domain.usecase.ObserveDisciplinePersonalEventsUseCase
import dev.forcetower.melon.feature.calendar.domain.usecase.ObservePersonalEventsUseCase
import dev.forcetower.melon.feature.calendar.domain.usecase.ReadPersonalEventsUseCase
import dev.forcetower.melon.feature.calendar.domain.usecase.SavePersonalEventUseCase
import dev.forcetower.melon.feature.calendar.domain.usecase.SetPersonalEventCompletedUseCase
import dev.forcetower.melon.feature.campusevent.domain.usecase.ClearCampusEventUseCase
import dev.forcetower.melon.feature.campusevent.domain.usecase.ObserveCampusEventUseCase
import dev.forcetower.melon.feature.campusevent.domain.usecase.RefreshCampusEventUseCase
import dev.forcetower.melon.feature.courseprogress.domain.usecase.ObserveCourseProgressUseCase
import dev.forcetower.melon.feature.courseprogress.domain.usecase.RefreshCourseProgressUseCase
import dev.forcetower.melon.feature.courseprogress.domain.usecase.ResetCurriculumVersionUseCase
import dev.forcetower.melon.feature.courseprogress.domain.usecase.SelectCurriculumVersionUseCase
import dev.forcetower.melon.feature.courseprogress.domain.usecase.SetManualCompletionUseCase
import dev.forcetower.melon.feature.dashboard.domain.usecase.GetReadyOverviewUseCase
import dev.forcetower.melon.feature.disciplines.domain.usecase.CalculateOverallScoreUseCase
import dev.forcetower.melon.feature.disciplines.domain.usecase.ObserveDisciplineDetailUseCase
import dev.forcetower.melon.feature.disciplines.domain.usecase.ObserveDisciplinesListUseCase
import dev.forcetower.melon.feature.enrollment.domain.usecase.GetEnrollmentOffersUseCase
import dev.forcetower.melon.feature.enrollment.domain.usecase.GetEnrollmentWindowUseCase
import dev.forcetower.melon.feature.enrollment.domain.usecase.SubmitEnrollmentUseCase
import dev.forcetower.melon.feature.library.domain.usecase.CheckLibraryAvailabilityUseCase
import dev.forcetower.melon.feature.library.domain.usecase.ClearLibraryRecentsUseCase
import dev.forcetower.melon.feature.library.domain.usecase.GetLibraryOverviewUseCase
import dev.forcetower.melon.feature.library.domain.usecase.SearchLibraryUseCase
import dev.forcetower.melon.feature.materials.domain.usecase.GetMaterialUseCase
import dev.forcetower.melon.feature.materials.domain.usecase.GetMaterialsDisciplineUseCase
import dev.forcetower.melon.feature.materials.domain.usecase.GetMaterialsOverviewUseCase
import dev.forcetower.melon.feature.materials.domain.usecase.GetSavedMaterialsUseCase
import dev.forcetower.melon.feature.materials.domain.usecase.GetUploadSemestersUseCase
import dev.forcetower.melon.feature.materials.domain.usecase.OpenMaterialUseCase
import dev.forcetower.melon.feature.materials.domain.usecase.ReportMaterialUseCase
import dev.forcetower.melon.feature.materials.domain.usecase.SetMaterialSavedUseCase
import dev.forcetower.melon.feature.materials.domain.usecase.SetMaterialUsefulUseCase
import dev.forcetower.melon.feature.materials.domain.usecase.SubmitMaterialUseCase
import dev.forcetower.melon.feature.me.domain.usecase.FetchAcademicDocumentUseCase
import dev.forcetower.melon.feature.me.domain.usecase.ObserveCurrentCredentialsUseCase
import dev.forcetower.melon.feature.me.domain.usecase.ObserveMeProfileUseCase
import dev.forcetower.melon.feature.me.domain.usecase.ReauthenticateUpstreamUseCase
import dev.forcetower.melon.feature.me.domain.usecase.RefreshCredentialStatusUseCase
import dev.forcetower.melon.feature.me.domain.usecase.UpdateProfileUseCase
import dev.forcetower.melon.feature.messages.domain.usecase.MarkAllMessagesAsReadUseCase
import dev.forcetower.melon.feature.messages.domain.usecase.MarkMessageAsReadUseCase
import dev.forcetower.melon.feature.messages.domain.usecase.ObserveMessageDetailUseCase
import dev.forcetower.melon.feature.messages.domain.usecase.ObserveMessagesInboxUseCase
import dev.forcetower.melon.feature.messages.domain.usecase.ToggleMessageStarUseCase
import dev.forcetower.melon.feature.notifications.domain.usecase.RegisterNotificationTokenUseCase
import dev.forcetower.melon.feature.notifications.domain.usecase.UnregisterNotificationTokenUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveAttendanceTileUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveDisciplinesUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveEvaluationRemindersUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveGradeTileUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveLastSyncUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveNextTestTileUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveNowClassUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveOverviewHeaderUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveTodayTimelineUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveTomorrowPreviewUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveUnreadMessagesTileUseCase
import dev.forcetower.melon.feature.paradoxo.domain.usecase.GetParadoxoDisciplineUseCase
import dev.forcetower.melon.feature.paradoxo.domain.usecase.GetParadoxoIndexUseCase
import dev.forcetower.melon.feature.paradoxo.domain.usecase.GetParadoxoOverviewUseCase
import dev.forcetower.melon.feature.paradoxo.domain.usecase.GetParadoxoTeacherUseCase
import dev.forcetower.melon.feature.schedule.domain.usecase.ObserveNextClassDayUseCase
import dev.forcetower.melon.feature.schedule.domain.usecase.ObserveScheduleWeekUseCase
import dev.forcetower.melon.feature.settings.domain.usecase.ObserveSettingsUseCase
import dev.forcetower.melon.feature.settings.domain.usecase.UpdateSettingsUseCase
import dev.forcetower.melon.feature.sync.domain.usecase.BackfillMirrorUseCase
import dev.forcetower.melon.feature.sync.domain.usecase.FetchOnboardingStatusUseCase
import dev.forcetower.melon.feature.sync.domain.usecase.PingActivityUseCase
import dev.forcetower.melon.feature.sync.domain.usecase.RefreshSessionUseCase
import dev.forcetower.melon.feature.sync.domain.usecase.SyncMessagesUseCase
import dev.forcetower.melon.feature.sync.domain.usecase.SyncProfileUseCase
import dev.forcetower.melon.feature.sync.domain.usecase.SyncSemesterListUseCase
import dev.forcetower.melon.feature.sync.domain.usecase.SyncSemesterUseCase
import dev.forcetower.melon.feature.transit.domain.usecase.ClearCommutePlanUseCase
import dev.forcetower.melon.feature.transit.domain.usecase.DecodeTransitLiveUpdateUseCase
import dev.forcetower.melon.feature.transit.domain.usecase.FollowTransitArrivalUseCase
import dev.forcetower.melon.feature.transit.domain.usecase.GetStopArrivalsUseCase
import dev.forcetower.melon.feature.transit.domain.usecase.GetTransitNetworkUseCase
import dev.forcetower.melon.feature.transit.domain.usecase.ObserveCommutePlanUseCase
import dev.forcetower.melon.feature.transit.domain.usecase.RefreshCommutePlanUseCase
import dev.forcetower.melon.feature.transit.domain.usecase.RegisterTransitLiveUpdateUseCase
import dev.forcetower.melon.feature.transit.domain.usecase.RemoveCommutePlanUseCase
import dev.forcetower.melon.feature.transit.domain.usecase.SaveCommutePlanUseCase
import dev.forcetower.melon.feature.transit.domain.usecase.UnregisterTransitLiveUpdateUseCase
import dev.zacsweers.metro.AppScope
import dev.zacsweers.metro.DependencyGraph
import dev.zacsweers.metro.Provides
import dev.zacsweers.metro.createGraphFactory
import kotlinx.serialization.json.Json

@DependencyGraph(AppScope::class)
interface UmbrellaGraph {
    val loginUseCase: LoginUseCase
    val beginPasskeyLoginUseCase: BeginPasskeyLoginUseCase
    val completePasskeyLoginUseCase: CompletePasskeyLoginUseCase

    // Passkey management (Configurações → Chaves de acesso). Registration is
    // two-legged (options → verify) around the platform CredentialManager;
    // list/rename/delete back the management screen.
    val getPasskeyRegistrationOptionsUseCase: GetPasskeyRegistrationOptionsUseCase
    val registerPasskeyUseCase: RegisterPasskeyUseCase
    val listPasskeysUseCase: ListPasskeysUseCase
    val renamePasskeyUseCase: RenamePasskeyUseCase
    val deletePasskeyUseCase: DeletePasskeyUseCase

    // Restore keys: Android Block Store credentials that sign a new device back in.
    val getRestoreKeyRegistrationOptionsUseCase: GetRestoreKeyRegistrationOptionsUseCase
    val registerRestoreKeyUseCase: RegisterRestoreKeyUseCase
    val deactivateRestoreKeyUseCase: DeactivateRestoreKeyUseCase
    val beginRestoreKeyLoginUseCase: BeginRestoreKeyLoginUseCase
    val completeRestoreKeyLoginUseCase: CompleteRestoreKeyLoginUseCase
    val refreshSessionUseCase: RefreshSessionUseCase
    val backfillMirrorUseCase: BackfillMirrorUseCase
    val registerNotificationTokenUseCase: RegisterNotificationTokenUseCase
    val unregisterNotificationTokenUseCase: UnregisterNotificationTokenUseCase
    val sessionStore: SessionStore
    val json: Json
    val logger: Logger
    val analytics: Analytics
    val machineIdSource: MachineIdSource
    val tlsInterceptionMonitor: TlsInterceptionMonitor

    // App-lifecycle foreground pulse. The native shell calls pulse() on resume;
    // time-derived flows (today/now class, schedule week, next class, next test)
    // merge it into their ticker so they recompute the current day/time instantly
    // instead of showing the day the app was backgrounded.
    val foregroundSignal: ForegroundSignal

    // SyncView orchestration surface (iOS). Each step calls one of these.
    val syncProfileUseCase: SyncProfileUseCase
    val syncSemesterListUseCase: SyncSemesterListUseCase
    val syncSemesterUseCase: SyncSemesterUseCase
    val syncMessagesUseCase: SyncMessagesUseCase
    val fetchOnboardingStatusUseCase: FetchOnboardingStatusUseCase
    val pingActivityUseCase: PingActivityUseCase

    // Dashboard read-side: end-of-onboarding snapshot.
    val getReadyOverviewUseCase: GetReadyOverviewUseCase

    // Overview (Hoje) reactive surfaces — one flow per UI section.
    val observeOverviewHeaderUseCase: ObserveOverviewHeaderUseCase
    val observeNowClassUseCase: ObserveNowClassUseCase
    val observeTodayTimelineUseCase: ObserveTodayTimelineUseCase
    val observeTomorrowPreviewUseCase: ObserveTomorrowPreviewUseCase
    val observeDisciplinesUseCase: ObserveDisciplinesUseCase
    val observeUnreadMessagesTileUseCase: ObserveUnreadMessagesTileUseCase
    val observeNextTestTileUseCase: ObserveNextTestTileUseCase
    val observeEvaluationRemindersUseCase: ObserveEvaluationRemindersUseCase
    val observeAttendanceTileUseCase: ObserveAttendanceTileUseCase
    val observeGradeTileUseCase: ObserveGradeTileUseCase
    val observeLastSyncUseCase: ObserveLastSyncUseCase

    // Schedule (Horário) reactive surface — one flow emitting the whole
    // Mon–Sun week of the active semester.
    val observeScheduleWeekUseCase: ObserveScheduleWeekUseCase

    // First future day with at least one scheduled class. Scans past the
    // current week so the iOS widget's "no class today" copy can name the
    // real next weekday even when there are no weekend classes.
    val observeNextClassDayUseCase: ObserveNextClassDayUseCase

    // Disciplinas (Boletim) reactive surface — one flow emitting the
    // current-semester cards, downloaded past semesters, and placeholders
    // for semesters whose payload hasn't been pulled yet.
    val observeDisciplinesListUseCase: ObserveDisciplinesListUseCase

    // Disciplinas detail — one flow emitting the full payload for a single
    // DisciplineOffer (groups, grade sections, classes timeline, attachments,
    // ementa). The native detail screen subscribes with the offerId it
    // received on navigation.
    val observeDisciplineDetailUseCase: ObserveDisciplineDetailUseCase

    // Lifetime CR — weighted mean across every completed discipline. Powers
    // both the Overview grade tile and the Me hero card so the value stays
    // consistent across the app.
    val calculateOverallScoreUseCase: CalculateOverallScoreUseCase

    // Mensagens (Recados) reactive surfaces — one flow for the grouped
    // inbox, one per-message detail flow for the reader, and suspend
    // mutations that persist readAt/starred to MessageState.
    val observeMessagesInboxUseCase: ObserveMessagesInboxUseCase
    val observeMessageDetailUseCase: ObserveMessageDetailUseCase
    val markMessageAsReadUseCase: MarkMessageAsReadUseCase
    val markAllMessagesAsReadUseCase: MarkAllMessagesAsReadUseCase
    val toggleMessageStarUseCase: ToggleMessageStarUseCase

    // Calendário (academic-calendar) reactive surfaces — events feed for the
    // agenda, plus the active-semester code that powers the eyebrow label.
    val observeCalendarEventsUseCase: ObserveCalendarEventsUseCase
    val observeActiveSemesterCodeUseCase: ObserveActiveSemesterCodeUseCase

    // The student's own entries, which share that timeline. Android-only
    // today: iOS keeps its copy in GRDB.
    val observePersonalEventsUseCase: ObservePersonalEventsUseCase
    val observeDisciplinePersonalEventsUseCase: ObserveDisciplinePersonalEventsUseCase
    val readPersonalEventsUseCase: ReadPersonalEventsUseCase
    val savePersonalEventUseCase: SavePersonalEventUseCase
    val deletePersonalEventUseCase: DeletePersonalEventUseCase
    val setPersonalEventCompletedUseCase: SetPersonalEventCompletedUseCase

    // Eu (Me) reactive surface — emits the hero identity, semester strip data,
    // CR/hours rollup, and the closest upcoming evaluation as one snapshot.
    val observeMeProfileUseCase: ObserveMeProfileUseCase
    val refreshCredentialStatusUseCase: RefreshCredentialStatusUseCase
    val reauthenticateUpstreamUseCase: ReauthenticateUpstreamUseCase

    // Eu (Me) profile customization — display name + picture pushed to the
    // API; callers follow up with `syncProfileUseCase` so the mirrored row
    // (and every reactive screen reading it) refreshes.
    val updateProfileUseCase: UpdateProfileUseCase

    // Eu (Me) document requests — Comprovante/Histórico PDFs pulled through
    // the backend, optionally carrying a solved reCAPTCHA token.
    val fetchAcademicDocumentUseCase: FetchAcademicDocumentUseCase

    // Paradoxo — grade-statistics explorer, all live/uncached (the aggregates
    // change once a semester). Overview + index power the home/search screen;
    // discipline/teacher back the detail pushes.
    val getParadoxoOverviewUseCase: GetParadoxoOverviewUseCase
    val getParadoxoIndexUseCase: GetParadoxoIndexUseCase
    val getParadoxoDisciplineUseCase: GetParadoxoDisciplineUseCase
    val getParadoxoTeacherUseCase: GetParadoxoTeacherUseCase

    // Biblioteca — the Pergamum catalogue, all live/uncached. Two-phase by
    // design: search answers fast from the catalogue mirror; the per-work
    // circulation consultation is slower, runs lazily as rows become visible,
    // and degrades to a narrated state instead of failing.
    val getLibraryOverviewUseCase: GetLibraryOverviewUseCase
    val searchLibraryUseCase: SearchLibraryUseCase
    val checkLibraryAvailabilityUseCase: CheckLibraryAvailabilityUseCase
    val clearLibraryRecentsUseCase: ClearLibraryRecentsUseCase

    // Materiais — collaborative study-materials shelf, all live/uncached
    // (online-only by design; "Salvar" is a server bookmark). Reads feed the
    // hub/list/saved screens; mutations back optimistic UI on the detail
    // screen; submit runs the presigned-slot upload transaction.
    val getMaterialsOverviewUseCase: GetMaterialsOverviewUseCase
    val getMaterialsDisciplineUseCase: GetMaterialsDisciplineUseCase
    val getMaterialUseCase: GetMaterialUseCase
    val getSavedMaterialsUseCase: GetSavedMaterialsUseCase
    val getUploadSemestersUseCase: GetUploadSemestersUseCase
    val setMaterialUsefulUseCase: SetMaterialUsefulUseCase
    val setMaterialSavedUseCase: SetMaterialSavedUseCase
    val reportMaterialUseCase: ReportMaterialUseCase
    val openMaterialUseCase: OpenMaterialUseCase
    val submitMaterialUseCase: SubmitMaterialUseCase

    // Matrícula (enrollment) — all live/uncached. `window` is the cheap hub-gate
    // + entry-screen check, `offers` is the full disciplines tree, and `submit`
    // runs the open → publish → close transaction server-side.
    val getEnrollmentWindowUseCase: GetEnrollmentWindowUseCase
    val getEnrollmentOffersUseCase: GetEnrollmentOffersUseCase
    val submitEnrollmentUseCase: SubmitEnrollmentUseCase

    // Campus event (SIECOMP-style weeks) — the featured-event snapshot the
    // Home entrance card and the event hub observe, plus the silent refresh
    // whose result lands back through the observe stream.
    val observeCampusEventUseCase: ObserveCampusEventUseCase
    val refreshCampusEventUseCase: RefreshCampusEventUseCase
    val clearCampusEventUseCase: ClearCampusEventUseCase

    // Progresso do curso + fluxograma — the mirrored `api/curriculum` payload.
    // `observe` replays the mirror so both screens work offline; `refresh` is
    // fired on every entry and lands back through the same stream.
    val observeCourseProgressUseCase: ObserveCourseProgressUseCase
    val refreshCourseProgressUseCase: RefreshCourseProgressUseCase

    // The curriculum picker: bind to one version by hand, or back to automatic.
    val selectCurriculumVersionUseCase: SelectCurriculumVersionUseCase
    val resetCurriculumVersionUseCase: ResetCurriculumVersionUseCase
    val setManualCompletionUseCase: SetManualCompletionUseCase

    // Configurações reactive surface — emits the active session's typed
    // upstream credentials so the Settings vault card can render them.
    val observeCurrentCredentialsUseCase: ObserveCurrentCredentialsUseCase

    // Configurações settings flow — emits the user's notification toggles
    // and grade-spoiler preference, hydrated from the profile mirror and
    // mutated via `updateSettingsUseCase`.
    val observeSettingsUseCase: ObserveSettingsUseCase
    val updateSettingsUseCase: UpdateSettingsUseCase

    // Meu trajeto — the saved plan mirror (observe / refresh / save / remove /
    // logout clear) and the bus reads it feeds (network, a stop's arrivals,
    // following one departure, also as an ongoing notification the backend
    // keeps current).
    val observeCommutePlanUseCase: ObserveCommutePlanUseCase
    val refreshCommutePlanUseCase: RefreshCommutePlanUseCase
    val saveCommutePlanUseCase: SaveCommutePlanUseCase
    val removeCommutePlanUseCase: RemoveCommutePlanUseCase
    val clearCommutePlanUseCase: ClearCommutePlanUseCase
    val getTransitNetworkUseCase: GetTransitNetworkUseCase
    val getStopArrivalsUseCase: GetStopArrivalsUseCase
    val followTransitArrivalUseCase: FollowTransitArrivalUseCase
    val registerTransitLiveUpdateUseCase: RegisterTransitLiveUpdateUseCase
    val unregisterTransitLiveUpdateUseCase: UnregisterTransitLiveUpdateUseCase
    val decodeTransitLiveUpdateUseCase: DecodeTransitLiveUpdateUseCase

    @DependencyGraph.Factory
    fun interface Factory {
        fun create(
            @Provides baseUrl: BaseUrl,
            @Provides loggingConfig: LoggingConfig,
            @Provides crashReporter: CrashReporter,
            @Provides appContext: ApplicationContext,
            @Provides analytics: Analytics,
            @Provides clock: AppClock,
        ): UmbrellaGraph
    }
}

fun UmbrellaGraph(config: UmbrellaConfig): UmbrellaGraph {
    // Thread the API base URL into the logging config so ApiLogWriter knows
    // where to POST — the caller only has to set it once on UmbrellaConfig.
    val logging = config.logging.copy(apiBaseUrl = config.baseUrl)
    return createGraphFactory<UmbrellaGraph.Factory>()
        .create(
            BaseUrl(config.baseUrl),
            logging,
            config.crashReporter ?: NoopCrashReporter,
            config.appContext,
            config.analytics,
            config.clock,
        )
}
