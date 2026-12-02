package dev.forcetower.unes.di

import android.content.Context
import co.touchlab.kermit.Logger
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext as HiltApplicationContext
import dagger.hilt.components.SingletonComponent
import dev.forcetower.melon.core.analytics.Analytics
import dev.forcetower.melon.core.analytics.NoOpAnalytics
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.common.ApplicationContext
import dev.forcetower.melon.core.common.ForegroundSignal
import dev.forcetower.melon.core.logging.LoggingConfig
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
import dev.forcetower.melon.umbrella.UmbrellaConfig
import dev.forcetower.melon.umbrella.UmbrellaGraph
import dev.forcetower.unes.BuildConfig
import dev.forcetower.unes.analytics.PostHogAnalytics
import dev.forcetower.unes.firebase.FirebaseCrashReporter
import javax.inject.Singleton
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.datetime.TimeZone
import kotlinx.serialization.json.Json

// Bridges the Metro `UmbrellaGraph` from `:packages:shared-kmp:umbrella` into
// Hilt's SingletonComponent. The graph is created once at app startup; each
// use case is exposed as its own Hilt binding so screens can `@Inject` the
// specific dependency they need without ever seeing UmbrellaGraph.
//
// Pattern for adding a new use case: declare a one-line `@Provides` that
// returns `graph.<accessor>`. As features land in :app, append them here
// (or split into a per-feature bridge module if this file gets large).
@Module
@InstallIn(SingletonComponent::class)
internal object UmbrellaBridgeModule {

    @Provides
    @Singleton
    fun provideUmbrellaGraph(
        @HiltApplicationContext context: Context,
        clock: AppClock,
    ): UmbrellaGraph =
        UmbrellaGraph(
            UmbrellaConfig(
                // Prod origin by default; debug builds can point at a local
                // API with `-Pmelon.apiBaseUrl=…` (see app/build.gradle.kts).
                baseUrl = BuildConfig.API_BASE_URL,
                appContext = ApplicationContext(context),
                // Routes KMP logger non-fatals + breadcrumbs into Crashlytics.
                // iOS wires its equivalent in AppDelegate.swift.
                crashReporter = if (BuildConfig.SCENARIO) null else FirebaseCrashReporter(),
                // PostHog product analytics. The SDK is initialized in MelonApp;
                // this wrapper forwards typed events through the shared graph.
                analytics = if (BuildConfig.SCENARIO) NoOpAnalytics else PostHogAnalytics(),
                logging = LoggingConfig(
                    enableRemote = !BuildConfig.SCENARIO,
                    enableCrashReporting = !BuildConfig.SCENARIO,
                ),
                clock = clock,
            ),
        )

    @Provides
    @Singleton
    fun provideClock(): AppClock =
        if (BuildConfig.SCENARIO) {
            AppClock(
                object : Clock {
                    override fun now(): Instant = Instant.parse("2026-10-02T13:00:00Z")
                },
                TimeZone.of("America/Bahia"),
            )
        } else {
            AppClock()
        }

    @Provides
    fun provideSessionStore(graph: UmbrellaGraph): SessionStore = graph.sessionStore
    @Provides
    fun provideJson(graph: UmbrellaGraph): Json = graph.json
    @Provides
    fun provideLogger(graph: UmbrellaGraph): Logger = graph.logger
    @Provides
    fun provideAnalytics(graph: UmbrellaGraph): Analytics = graph.analytics
    @Provides
    fun provideMachineIdSource(graph: UmbrellaGraph): MachineIdSource = graph.machineIdSource
    @Provides
    fun provideTlsInterceptionMonitor(graph: UmbrellaGraph): TlsInterceptionMonitor = graph.tlsInterceptionMonitor
    @Provides
    fun provideForegroundSignal(graph: UmbrellaGraph): ForegroundSignal = graph.foregroundSignal

    // Auth
    @Provides
    fun provideLoginUseCase(graph: UmbrellaGraph): LoginUseCase = graph.loginUseCase
    @Provides
    fun provideBeginPasskeyLoginUseCase(graph: UmbrellaGraph): BeginPasskeyLoginUseCase = graph.beginPasskeyLoginUseCase
    @Provides
    fun provideCompletePasskeyLoginUseCase(graph: UmbrellaGraph): CompletePasskeyLoginUseCase =
        graph.completePasskeyLoginUseCase

    // Passkey management — Configurações → Chaves de acesso.
    @Provides
    fun provideGetPasskeyRegistrationOptionsUseCase(graph: UmbrellaGraph): GetPasskeyRegistrationOptionsUseCase =
        graph.getPasskeyRegistrationOptionsUseCase
    @Provides
    fun provideRegisterPasskeyUseCase(graph: UmbrellaGraph): RegisterPasskeyUseCase = graph.registerPasskeyUseCase
    @Provides
    fun provideListPasskeysUseCase(graph: UmbrellaGraph): ListPasskeysUseCase = graph.listPasskeysUseCase
    @Provides
    fun provideRenamePasskeyUseCase(graph: UmbrellaGraph): RenamePasskeyUseCase = graph.renamePasskeyUseCase
    @Provides
    fun provideDeletePasskeyUseCase(graph: UmbrellaGraph): DeletePasskeyUseCase = graph.deletePasskeyUseCase

    // Restore keys — `RestoreKeyManager`.
    @Provides
    fun provideGetRestoreKeyRegistrationOptionsUseCase(graph: UmbrellaGraph): GetRestoreKeyRegistrationOptionsUseCase =
        graph.getRestoreKeyRegistrationOptionsUseCase
    @Provides
    fun provideRegisterRestoreKeyUseCase(graph: UmbrellaGraph): RegisterRestoreKeyUseCase =
        graph.registerRestoreKeyUseCase
    @Provides
    fun provideDeactivateRestoreKeyUseCase(graph: UmbrellaGraph): DeactivateRestoreKeyUseCase =
        graph.deactivateRestoreKeyUseCase
    @Provides
    fun provideBeginRestoreKeyLoginUseCase(graph: UmbrellaGraph): BeginRestoreKeyLoginUseCase =
        graph.beginRestoreKeyLoginUseCase
    @Provides
    fun provideCompleteRestoreKeyLoginUseCase(graph: UmbrellaGraph): CompleteRestoreKeyLoginUseCase =
        graph.completeRestoreKeyLoginUseCase

    // Overview — nine flows that drive the "Hoje" tab.
    @Provides
    fun provideObserveOverviewHeaderUseCase(graph: UmbrellaGraph): ObserveOverviewHeaderUseCase =
        graph.observeOverviewHeaderUseCase
    @Provides
    fun provideObserveNowClassUseCase(graph: UmbrellaGraph): ObserveNowClassUseCase = graph.observeNowClassUseCase
    @Provides
    fun provideObserveTodayTimelineUseCase(graph: UmbrellaGraph): ObserveTodayTimelineUseCase =
        graph.observeTodayTimelineUseCase
    @Provides
    fun provideObserveTomorrowPreviewUseCase(graph: UmbrellaGraph): ObserveTomorrowPreviewUseCase =
        graph.observeTomorrowPreviewUseCase
    @Provides
    fun provideObserveDisciplinesUseCase(graph: UmbrellaGraph): ObserveDisciplinesUseCase =
        graph.observeDisciplinesUseCase
    @Provides
    fun provideObserveUnreadMessagesTileUseCase(graph: UmbrellaGraph): ObserveUnreadMessagesTileUseCase =
        graph.observeUnreadMessagesTileUseCase
    @Provides
    fun provideObserveNextTestTileUseCase(graph: UmbrellaGraph): ObserveNextTestTileUseCase =
        graph.observeNextTestTileUseCase
    @Provides
    fun provideObserveEvaluationRemindersUseCase(graph: UmbrellaGraph): ObserveEvaluationRemindersUseCase =
        graph.observeEvaluationRemindersUseCase
    @Provides
    fun provideObserveAttendanceTileUseCase(graph: UmbrellaGraph): ObserveAttendanceTileUseCase =
        graph.observeAttendanceTileUseCase
    @Provides
    fun provideObserveGradeTileUseCase(graph: UmbrellaGraph): ObserveGradeTileUseCase = graph.observeGradeTileUseCase
    @Provides
    fun provideObserveLastSyncUseCase(graph: UmbrellaGraph): ObserveLastSyncUseCase = graph.observeLastSyncUseCase

    // Sync orchestration — six steps run by SyncViewModel during onboarding.
    // PingActivity is also fired by ConnectedViewModel on every authenticated
    // shell entry / foreground so the worker keeps the student on the hourly
    // cadence tier (see utils/cadence.ts on the API).
    @Provides
    fun providePingActivityUseCase(graph: UmbrellaGraph): PingActivityUseCase = graph.pingActivityUseCase
    @Provides
    fun provideSyncProfileUseCase(graph: UmbrellaGraph): SyncProfileUseCase = graph.syncProfileUseCase
    @Provides
    fun provideSyncSemesterListUseCase(graph: UmbrellaGraph): SyncSemesterListUseCase = graph.syncSemesterListUseCase
    @Provides
    fun provideSyncSemesterUseCase(graph: UmbrellaGraph): SyncSemesterUseCase = graph.syncSemesterUseCase
    @Provides
    fun provideSyncMessagesUseCase(graph: UmbrellaGraph): SyncMessagesUseCase = graph.syncMessagesUseCase
    @Provides
    fun provideFetchOnboardingStatusUseCase(graph: UmbrellaGraph): FetchOnboardingStatusUseCase =
        graph.fetchOnboardingStatusUseCase

    // Authenticated-shell sync — fired on every Connected entry and on
    // background → foreground transitions, mirroring iOS `ConnectedView`.
    @Provides
    fun provideRefreshSessionUseCase(graph: UmbrellaGraph): RefreshSessionUseCase = graph.refreshSessionUseCase
    @Provides
    fun provideBackfillMirrorUseCase(graph: UmbrellaGraph): BackfillMirrorUseCase = graph.backfillMirrorUseCase

    // Dashboard — Ready screen snapshot at the end of onboarding.
    @Provides
    fun provideGetReadyOverviewUseCase(graph: UmbrellaGraph): GetReadyOverviewUseCase = graph.getReadyOverviewUseCase

    // Notifications — push identifier registration (reconcile + auth phase of
    // sync) and the owner-scoped removal used on identifier swaps and logout.
    @Provides
    fun provideRegisterNotificationTokenUseCase(graph: UmbrellaGraph): RegisterNotificationTokenUseCase =
        graph.registerNotificationTokenUseCase

    @Provides
    fun provideUnregisterNotificationTokenUseCase(graph: UmbrellaGraph): UnregisterNotificationTokenUseCase =
        graph.unregisterNotificationTokenUseCase

    // Me ("Eu") tab — single flow with the hero identity, semester strip data,
    // CR/hours rollup, and the closest upcoming evaluation. Lifetime CR (the
    // value rendered in the hero stat rail) comes from a separate use case
    // shared with the Overview grade tile.
    @Provides
    fun provideRefreshCredentialStatusUseCase(graph: UmbrellaGraph): RefreshCredentialStatusUseCase =
        graph.refreshCredentialStatusUseCase

    @Provides
    fun provideReauthenticateUpstreamUseCase(graph: UmbrellaGraph): ReauthenticateUpstreamUseCase =
        graph.reauthenticateUpstreamUseCase

    @Provides
    fun provideObserveMeProfileUseCase(graph: UmbrellaGraph): ObserveMeProfileUseCase = graph.observeMeProfileUseCase
    @Provides
    fun provideCalculateOverallScoreUseCase(graph: UmbrellaGraph): CalculateOverallScoreUseCase =
        graph.calculateOverallScoreUseCase
    @Provides
    fun provideFetchAcademicDocumentUseCase(graph: UmbrellaGraph): FetchAcademicDocumentUseCase =
        graph.fetchAcademicDocumentUseCase
    @Provides
    fun provideUpdateProfileUseCase(graph: UmbrellaGraph): UpdateProfileUseCase = graph.updateProfileUseCase

    // Disciplinas tab — list (current + past + pending semesters) and per-offer
    // detail. Pair with `SyncSemesterUseCase` (already provided above) for the
    // tap-to-fetch flow on pending placeholder cards. Mirrors iOS
    // `DisciplinesUseCases` in `DisciplinesFactory.swift`.
    @Provides
    fun provideObserveDisciplinesListUseCase(graph: UmbrellaGraph): ObserveDisciplinesListUseCase =
        graph.observeDisciplinesListUseCase
    @Provides
    fun provideObserveDisciplineDetailUseCase(graph: UmbrellaGraph): ObserveDisciplineDetailUseCase =
        graph.observeDisciplineDetailUseCase

    // Horário tab — single flow emitting the seven-day week, today index, and
    // the current week number; nowMin ticks in the ViewModel.
    @Provides
    fun provideObserveScheduleWeekUseCase(graph: UmbrellaGraph): ObserveScheduleWeekUseCase =
        graph.observeScheduleWeekUseCase

    // First future day with at least one scheduled class. Drives the home
    // widget's `dayDone` copy so a Friday widget can name Monday's first
    // class even when the rest of the current week is empty.
    @Provides
    fun provideObserveNextClassDayUseCase(graph: UmbrellaGraph): ObserveNextClassDayUseCase =
        graph.observeNextClassDayUseCase

    // Mensagens tab — inbox observation, per-message detail observation, and
    // the local mark-as-read mutation (idempotent, so list and detail can
    // both invoke it without coordinating).
    @Provides
    fun provideObserveMessagesInboxUseCase(graph: UmbrellaGraph): ObserveMessagesInboxUseCase =
        graph.observeMessagesInboxUseCase
    @Provides
    fun provideObserveMessageDetailUseCase(graph: UmbrellaGraph): ObserveMessageDetailUseCase =
        graph.observeMessageDetailUseCase
    @Provides
    fun provideMarkMessageAsReadUseCase(graph: UmbrellaGraph): MarkMessageAsReadUseCase = graph.markMessageAsReadUseCase
    @Provides
    fun provideMarkAllMessagesAsReadUseCase(graph: UmbrellaGraph): MarkAllMessagesAsReadUseCase =
        graph.markAllMessagesAsReadUseCase
    @Provides
    fun provideToggleMessageStarUseCase(graph: UmbrellaGraph): ToggleMessageStarUseCase = graph.toggleMessageStarUseCase

    // Configurações — credential vault read flow lives in `feature/me`, the
    // user settings flow + patch live in `feature/settings`. `observeLastSync`
    // is already provided in the Overview block above and reused here.
    @Provides
    fun provideObserveCurrentCredentialsUseCase(graph: UmbrellaGraph): ObserveCurrentCredentialsUseCase =
        graph.observeCurrentCredentialsUseCase
    @Provides
    fun provideObserveSettingsUseCase(graph: UmbrellaGraph): ObserveSettingsUseCase = graph.observeSettingsUseCase
    @Provides
    fun provideUpdateSettingsUseCase(graph: UmbrellaGraph): UpdateSettingsUseCase = graph.updateSettingsUseCase

    // Paradoxo — grade-statistics explorer. Overview + index feed the home/
    // search screen (shared activity-scoped VM); discipline/teacher back the
    // detail pushes.
    @Provides
    fun provideGetParadoxoOverviewUseCase(graph: UmbrellaGraph): GetParadoxoOverviewUseCase =
        graph.getParadoxoOverviewUseCase
    @Provides
    fun provideGetParadoxoIndexUseCase(graph: UmbrellaGraph): GetParadoxoIndexUseCase = graph.getParadoxoIndexUseCase
    @Provides
    fun provideGetParadoxoDisciplineUseCase(graph: UmbrellaGraph): GetParadoxoDisciplineUseCase =
        graph.getParadoxoDisciplineUseCase
    @Provides
    fun provideGetParadoxoTeacherUseCase(graph: UmbrellaGraph): GetParadoxoTeacherUseCase =
        graph.getParadoxoTeacherUseCase

    // Biblioteca — the Pergamum catalogue (online-only). Search is paginated
    // server-side; the per-work availability consultation runs lazily as rows
    // become visible and degrades to a narrated state instead of failing.
    @Provides
    fun provideGetLibraryOverviewUseCase(graph: UmbrellaGraph): GetLibraryOverviewUseCase =
        graph.getLibraryOverviewUseCase
    @Provides
    fun provideSearchLibraryUseCase(graph: UmbrellaGraph): SearchLibraryUseCase = graph.searchLibraryUseCase
    @Provides
    fun provideCheckLibraryAvailabilityUseCase(graph: UmbrellaGraph): CheckLibraryAvailabilityUseCase =
        graph.checkLibraryAvailabilityUseCase
    @Provides
    fun provideClearLibraryRecentsUseCase(graph: UmbrellaGraph): ClearLibraryRecentsUseCase =
        graph.clearLibraryRecentsUseCase

    // Materiais — collaborative study-materials shelf (online-only). Reads
    // feed the hub/list/saved screens; the toggles back optimistic UI on the
    // detail screen; submit runs the presigned-slot upload transaction.
    @Provides
    fun provideGetMaterialsOverviewUseCase(graph: UmbrellaGraph): GetMaterialsOverviewUseCase =
        graph.getMaterialsOverviewUseCase
    @Provides
    fun provideGetMaterialsDisciplineUseCase(graph: UmbrellaGraph): GetMaterialsDisciplineUseCase =
        graph.getMaterialsDisciplineUseCase
    @Provides
    fun provideGetMaterialUseCase(graph: UmbrellaGraph): GetMaterialUseCase = graph.getMaterialUseCase
    @Provides
    fun provideGetSavedMaterialsUseCase(graph: UmbrellaGraph): GetSavedMaterialsUseCase = graph.getSavedMaterialsUseCase
    @Provides
    fun provideGetUploadSemestersUseCase(graph: UmbrellaGraph): GetUploadSemestersUseCase =
        graph.getUploadSemestersUseCase
    @Provides
    fun provideSetMaterialUsefulUseCase(graph: UmbrellaGraph): SetMaterialUsefulUseCase = graph.setMaterialUsefulUseCase
    @Provides
    fun provideSetMaterialSavedUseCase(graph: UmbrellaGraph): SetMaterialSavedUseCase = graph.setMaterialSavedUseCase
    @Provides
    fun provideReportMaterialUseCase(graph: UmbrellaGraph): ReportMaterialUseCase = graph.reportMaterialUseCase
    @Provides
    fun provideOpenMaterialUseCase(graph: UmbrellaGraph): OpenMaterialUseCase = graph.openMaterialUseCase
    @Provides
    fun provideSubmitMaterialUseCase(graph: UmbrellaGraph): SubmitMaterialUseCase = graph.submitMaterialUseCase

    // Matrícula — live window/offers reads plus the wholesale-proposal submit.
    // Nothing is cached (vacancy counts shift by the second during a window).
    @Provides
    fun provideGetEnrollmentWindowUseCase(graph: UmbrellaGraph): GetEnrollmentWindowUseCase =
        graph.getEnrollmentWindowUseCase
    @Provides
    fun provideGetEnrollmentOffersUseCase(graph: UmbrellaGraph): GetEnrollmentOffersUseCase =
        graph.getEnrollmentOffersUseCase
    @Provides
    fun provideSubmitEnrollmentUseCase(graph: UmbrellaGraph): SubmitEnrollmentUseCase = graph.submitEnrollmentUseCase

    // Campus event — the featured-event snapshot behind the Hoje entrance
    // card and the event hub, plus its silent refresh.
    @Provides
    fun provideObserveCampusEventUseCase(graph: UmbrellaGraph): ObserveCampusEventUseCase =
        graph.observeCampusEventUseCase
    @Provides
    fun provideRefreshCampusEventUseCase(graph: UmbrellaGraph): RefreshCampusEventUseCase =
        graph.refreshCampusEventUseCase
    @Provides
    fun provideClearCampusEventUseCase(graph: UmbrellaGraph): ClearCampusEventUseCase = graph.clearCampusEventUseCase

    // Progresso do curso — the mirrored curriculum payload behind the hours
    // gauge and the fluxograma. Offline-first: `observe` replays the mirror,
    // `refresh` re-pulls on every entry into the feature.
    @Provides
    fun provideObserveCourseProgressUseCase(graph: UmbrellaGraph): ObserveCourseProgressUseCase =
        graph.observeCourseProgressUseCase
    @Provides
    fun provideRefreshCourseProgressUseCase(graph: UmbrellaGraph): RefreshCourseProgressUseCase =
        graph.refreshCourseProgressUseCase
    @Provides
    fun provideSelectCurriculumVersionUseCase(graph: UmbrellaGraph): SelectCurriculumVersionUseCase =
        graph.selectCurriculumVersionUseCase
    @Provides
    fun provideResetCurriculumVersionUseCase(graph: UmbrellaGraph): ResetCurriculumVersionUseCase =
        graph.resetCurriculumVersionUseCase
    @Provides
    fun provideSetManualCompletionUseCase(graph: UmbrellaGraph): SetManualCompletionUseCase =
        graph.setManualCompletionUseCase

    // Calendário — academic-calendar events feed for the agenda + the
    // active-semester code that powers the header eyebrow. Mirrors iOS
    // `CalendarUseCases` in `CalendarFactory.swift`.
    @Provides
    fun provideObserveCalendarEventsUseCase(graph: UmbrellaGraph): ObserveCalendarEventsUseCase =
        graph.observeCalendarEventsUseCase
    @Provides
    fun provideObserveActiveSemesterCodeUseCase(graph: UmbrellaGraph): ObserveActiveSemesterCodeUseCase =
        graph.observeActiveSemesterCodeUseCase

    // The student's own calendar entries — observe for the screens, read for
    // the reminder snapshot, save/delete for the composer, completion for the
    // discipline checklist.
    @Provides
    fun provideObservePersonalEventsUseCase(graph: UmbrellaGraph): ObservePersonalEventsUseCase =
        graph.observePersonalEventsUseCase
    @Provides
    fun provideObserveDisciplinePersonalEventsUseCase(graph: UmbrellaGraph): ObserveDisciplinePersonalEventsUseCase =
        graph.observeDisciplinePersonalEventsUseCase
    @Provides
    fun provideSetPersonalEventCompletedUseCase(graph: UmbrellaGraph): SetPersonalEventCompletedUseCase =
        graph.setPersonalEventCompletedUseCase
    @Provides
    fun provideReadPersonalEventsUseCase(graph: UmbrellaGraph): ReadPersonalEventsUseCase =
        graph.readPersonalEventsUseCase
    @Provides
    fun provideSavePersonalEventUseCase(graph: UmbrellaGraph): SavePersonalEventUseCase = graph.savePersonalEventUseCase
    @Provides
    fun provideDeletePersonalEventUseCase(graph: UmbrellaGraph): DeletePersonalEventUseCase =
        graph.deletePersonalEventUseCase

    // Meu trajeto — the saved plan mirror and the bus reads behind the Hoje
    // line, the board, the follow screen and the setup steps.
    @Provides
    fun provideObserveCommutePlanUseCase(graph: UmbrellaGraph): ObserveCommutePlanUseCase =
        graph.observeCommutePlanUseCase
    @Provides
    fun provideRefreshCommutePlanUseCase(graph: UmbrellaGraph): RefreshCommutePlanUseCase =
        graph.refreshCommutePlanUseCase
    @Provides
    fun provideSaveCommutePlanUseCase(graph: UmbrellaGraph): SaveCommutePlanUseCase = graph.saveCommutePlanUseCase
    @Provides
    fun provideRemoveCommutePlanUseCase(graph: UmbrellaGraph): RemoveCommutePlanUseCase = graph.removeCommutePlanUseCase
    @Provides
    fun provideClearCommutePlanUseCase(graph: UmbrellaGraph): ClearCommutePlanUseCase = graph.clearCommutePlanUseCase
    @Provides
    fun provideGetTransitNetworkUseCase(graph: UmbrellaGraph): GetTransitNetworkUseCase = graph.getTransitNetworkUseCase
    @Provides
    fun provideGetStopArrivalsUseCase(graph: UmbrellaGraph): GetStopArrivalsUseCase = graph.getStopArrivalsUseCase
    @Provides
    fun provideFollowTransitArrivalUseCase(graph: UmbrellaGraph): FollowTransitArrivalUseCase =
        graph.followTransitArrivalUseCase
    @Provides
    fun provideRegisterTransitLiveUpdateUseCase(graph: UmbrellaGraph): RegisterTransitLiveUpdateUseCase =
        graph.registerTransitLiveUpdateUseCase
    @Provides
    fun provideUnregisterTransitLiveUpdateUseCase(graph: UmbrellaGraph): UnregisterTransitLiveUpdateUseCase =
        graph.unregisterTransitLiveUpdateUseCase
    @Provides
    fun provideDecodeTransitLiveUpdateUseCase(graph: UmbrellaGraph): DecodeTransitLiveUpdateUseCase =
        graph.decodeTransitLiveUpdateUseCase
}
