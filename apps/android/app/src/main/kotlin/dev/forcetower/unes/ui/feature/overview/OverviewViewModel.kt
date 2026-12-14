package dev.forcetower.unes.ui.feature.overview

import androidx.annotation.StringRes
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.melon.core.analytics.Analytics
import dev.forcetower.melon.core.analytics.ContentTypes
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.common.ForegroundSignal
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.network.TlsInterception
import dev.forcetower.melon.core.network.TlsInterceptionMonitor
import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.feature.campusevent.domain.model.CampusEvent
import dev.forcetower.melon.feature.campusevent.domain.usecase.ObserveCampusEventUseCase
import dev.forcetower.melon.feature.campusevent.domain.usecase.RefreshCampusEventUseCase
import dev.forcetower.melon.feature.me.domain.model.ReauthError
import dev.forcetower.melon.feature.me.domain.usecase.ObserveMeProfileUseCase
import dev.forcetower.melon.feature.me.domain.usecase.ReauthenticateUpstreamUseCase
import dev.forcetower.melon.feature.me.domain.usecase.RefreshCredentialStatusUseCase
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState as KmpOverviewClassState
import dev.forcetower.melon.feature.overview.domain.model.OverviewMessagesTile as KmpOverviewMessagesTile
import dev.forcetower.melon.feature.overview.domain.model.OverviewNextTestTile as KmpOverviewNextTestTile
import dev.forcetower.melon.feature.overview.domain.model.OverviewNowClass as KmpOverviewNowClass
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem as KmpOverviewTodayItem
import dev.forcetower.melon.feature.overview.domain.model.OverviewTomorrowPreview as KmpOverviewTomorrowPreview
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveNextTestTileUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveNowClassUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveOverviewHeaderUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveTodayTimelineUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveTomorrowPreviewUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveUnreadMessagesTileUseCase
import dev.forcetower.melon.feature.retrospective.domain.usecase.ObserveRetrospectiveWindowUseCase
import dev.forcetower.melon.feature.sync.domain.usecase.RefreshSessionUseCase
import dev.forcetower.unes.R
import dev.forcetower.unes.mvi.MviViewModel
import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState
import dev.forcetower.unes.remote.FeatureFlags
import dev.forcetower.unes.ui.feature.retrospective.RetrospectivePreferenceStore
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.util.Locale
import javax.inject.Inject
import kotlin.time.Clock
import kotlin.time.Duration.Companion.milliseconds
import kotlin.time.Instant
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime

internal enum class GreetingKind { Morning, Afternoon, Evening }

internal data class OverviewUiState(
    val userName: String? = null,
    val avatarUrl: String? = null,
    val courseName: String? = null,
    val nowRaw: KmpOverviewNowClass? = null,
    val todayRaw: List<KmpOverviewTodayItem> = emptyList(),
    val tomorrowRaw: KmpOverviewTomorrowPreview? = null,
    val semesterCode: String? = null,
    val semesterEndIso: String? = null,
    val messagesTileRaw: KmpOverviewMessagesTile? = null,
    val nextTestTileRaw: KmpOverviewNextTestTile? = null,
    val campusEventRaw: CampusEvent? = null,
    val campusEventEnabled: Boolean = false,
    // Null with the gate off, outside the window, or while grades are still landing.
    val retrospectiveSemester: String? = null,
    val retrospectiveSeenSemester: String? = null,
    val retrospectiveDismissedSemester: String? = null,
    /** Set once the refresh token is spent — nothing syncs until a new login. */
    val sessionInvalid: Boolean = false,
    /** Set when the server reports the stored portal password stopped working. */
    val credentialsInvalid: Boolean = false,
    val upstreamUsername: String? = null,
    val reauthLoading: Boolean = false,
    @StringRes val reauthErrorRes: Int? = null,
    /** Set while the network re-signs the API's TLS, so nothing syncs from here. */
    val tlsInterception: TlsInterception? = null,
    val interceptionRetrying: Boolean = false,
    val interceptionStillBlocked: Boolean = false,
    val clock: Instant = Clock.System.now(),
    val timeZone: TimeZone = TimeZone.currentSystemDefault(),
    val locale: Locale = Locale.getDefault(),
) : UiState {
    val campusEvent: CampusEvent?
        get() = campusEventRaw.takeIf { campusEventEnabled }

    val isRetrospectiveSeen: Boolean
        get() = retrospectiveSemester != null && retrospectiveSemester == retrospectiveSeenSemester

    // The celebratory banner can be dismissed until the story is seen; the
    // slim "rewatch" row stays for the whole window.
    val showsRetrospectiveBanner: Boolean
        get() {
            val semester = retrospectiveSemester ?: return false
            return isRetrospectiveSeen || retrospectiveDismissedSemester != semester
        }

    val firstName: String?
        get() = userName?.trim()?.substringBefore(' ')?.takeIf { it.isNotBlank() }

    val avatarInitials: String?
        get() {
            val parts = userName?.trim()?.split(Regex("\\s+"))?.filter { it.isNotBlank() }
            if (parts.isNullOrEmpty()) return null
            val first = parts.first().first()
            val last = parts.drop(1).lastOrNull()?.first()
            return listOfNotNull(first, last).joinToString("").uppercase()
        }

    val greetingKind: GreetingKind
        get() {
            val hour = clock.toLocalDateTime(timeZone).hour
            return when {
                hour < 12 -> GreetingKind.Morning
                hour < 18 -> GreetingKind.Afternoon
                else -> GreetingKind.Evening
            }
        }

    val dateEyebrow: String
        get() = formatDayEyebrow(localDate(clock, timeZone), locale)

    val weekdayLabel: String
        get() = formatWeekday(localDate(clock, timeZone), locale)

    val tomorrowEyebrow: String
        get() = formatDayEyebrow(localDate(clock, timeZone).plusDays(1), locale)

    val semesterDaysLeft: Int?
        get() {
            val endIso = semesterEndIso ?: return null
            val end = runCatching { LocalDate.parse(endIso.take(10)) }.getOrNull() ?: return null
            val days = ChronoUnit.DAYS.between(localDate(clock, timeZone), end)
            return if (days >= 0) days.toInt() else null
        }
}

internal sealed interface OverviewIntent : UiIntent {
    data object ReloginTapped : OverviewIntent
    data object ReauthTapped : OverviewIntent
    data class ReauthSubmitted(
        val password: String,
    ) : OverviewIntent
    data object ReauthDismissed : OverviewIntent
    data object InterceptionTapped : OverviewIntent
    data object InterceptionRetryTapped : OverviewIntent
    data object InterceptionDismissed : OverviewIntent
    data object RetrospectiveBannerDismissed : OverviewIntent
}

internal sealed interface OverviewEffect : UiEffect {
    data object ShowRelogin : OverviewEffect
    data object ShowReauth : OverviewEffect
    data object ReauthSucceeded : OverviewEffect
    data object ShowInterception : OverviewEffect
}

@OptIn(ExperimentalCoroutinesApi::class)
@HiltViewModel
internal class OverviewViewModel @Inject constructor(
    private val appClock: AppClock,
    observeHeader: ObserveOverviewHeaderUseCase,
    observeMeProfile: ObserveMeProfileUseCase,
    observeNowClass: ObserveNowClassUseCase,
    observeToday: ObserveTodayTimelineUseCase,
    observeTomorrow: ObserveTomorrowPreviewUseCase,
    observeMessagesTile: ObserveUnreadMessagesTileUseCase,
    observeNextTestTile: ObserveNextTestTileUseCase,
    observeCampusEvent: ObserveCampusEventUseCase,
    refreshCampusEvent: RefreshCampusEventUseCase,
    observeRetrospectiveWindow: ObserveRetrospectiveWindowUseCase,
    private val retrospectivePreferences: RetrospectivePreferenceStore,
    featureFlags: FeatureFlags,
    foregroundSignal: ForegroundSignal,
    sessionStore: SessionStore,
    private val tlsInterceptionMonitor: TlsInterceptionMonitor,
    private val refreshSession: RefreshSessionUseCase,
    private val refreshCredentialStatus: RefreshCredentialStatusUseCase,
    private val reauthenticateUpstream: ReauthenticateUpstreamUseCase,
    private val analytics: Analytics,
) : MviViewModel<OverviewUiState, OverviewIntent, OverviewEffect>(
    OverviewUiState(clock = appClock.now(), timeZone = appClock.timeZone),
) {
    private var reauthJob: Job? = null

    init {
        viewModelScope.launch {
            observeHeader().collect { header ->
                setState { copy(userName = header?.userName, avatarUrl = header?.avatarUrl) }
            }
        }
        viewModelScope.launch {
            observeMeProfile().collect { profile ->
                setState {
                    copy(
                        courseName = profile.identity.courseName,
                        semesterCode = profile.semester?.code,
                        semesterEndIso = profile.semester?.endDate,
                    )
                }
            }
        }
        viewModelScope.launch {
            observeNowClass().collect { value -> setState { copy(nowRaw = value) } }
        }
        viewModelScope.launch {
            observeToday().collect { value -> setState { copy(todayRaw = value) } }
        }
        viewModelScope.launch {
            observeTomorrow().collect { value -> setState { copy(tomorrowRaw = value) } }
        }
        viewModelScope.launch {
            observeMessagesTile().collect { value -> setState { copy(messagesTileRaw = value) } }
        }
        viewModelScope.launch {
            observeNextTestTile().collect { value -> setState { copy(nextTestTileRaw = value) } }
        }
        viewModelScope.launch {
            observeCampusEvent().collect { value -> setState { copy(campusEventRaw = value) } }
        }
        // Failures keep the stale snapshot.
        viewModelScope.launch {
            featureFlags.gates
                .map { it.campusEvent }
                .distinctUntilChanged()
                .collect { enabled ->
                    setState { copy(campusEventEnabled = enabled) }
                    if (enabled) refreshCampusEvent()
                }
        }
        viewModelScope.launch {
            featureFlags.gates
                .map { it.retrospective }
                .distinctUntilChanged()
                .flatMapLatest { enabled -> if (enabled) observeRetrospectiveWindow() else flowOf(null) }
                .collect { code -> setState { copy(retrospectiveSemester = code) } }
        }
        viewModelScope.launch {
            retrospectivePreferences.seenSemester.collect { code ->
                setState { copy(retrospectiveSeenSemester = code) }
            }
        }
        viewModelScope.launch {
            retrospectivePreferences.dismissedSemester.collect { code ->
                setState { copy(retrospectiveDismissedSemester = code) }
            }
        }
        // Re-fetch on background → foreground so mid-event edits land without
        // a pull; the result flows in through the observe stream above.
        viewModelScope.launch {
            foregroundSignal.pulses.collect {
                if (currentState.campusEventEnabled) refreshCampusEvent()
            }
        }
        viewModelScope.launch {
            sessionStore.sessionInvalid.collect { invalid -> setState { copy(sessionInvalid = invalid) } }
        }
        viewModelScope.launch {
            sessionStore.credentialsInvalid.collect { invalid -> setState { copy(credentialsInvalid = invalid) } }
        }
        viewModelScope.launch {
            sessionStore.upstreamUsername.collect { name -> setState { copy(upstreamUsername = name) } }
        }
        viewModelScope.launch {
            tlsInterceptionMonitor.interception.collect { value -> setState { copy(tlsInterception = value) } }
        }
        // Polled on the same foreground pulse as the campus-event refresh, so
        // the banner clears on its own when the password is fixed elsewhere.
        viewModelScope.launch { refreshCredentialStatus() }
        viewModelScope.launch {
            foregroundSignal.pulses.collect { refreshCredentialStatus() }
        }
        // Refreshes greeting/eyebrow/countdown labels without forcing the use
        // case flows to re-emit.
        viewModelScope.launch {
            while (isActive) {
                setState { copy(clock = appClock.now(), timeZone = appClock.timeZone, locale = Locale.getDefault()) }
                delay(CLOCK_TICK_MS.milliseconds)
            }
        }
    }

    override fun onIntent(intent: OverviewIntent) {
        when (intent) {
            OverviewIntent.ReloginTapped -> {
                analytics.selectContent(contentType = ContentTypes.CTA, itemId = "session_expired")
                emitEffect(OverviewEffect.ShowRelogin)
            }
            OverviewIntent.ReauthTapped -> {
                analytics.selectContent(contentType = ContentTypes.CTA, itemId = "credentials_invalid")
                setState { copy(reauthErrorRes = null) }
                emitEffect(OverviewEffect.ShowReauth)
            }
            // The dismissed sheet's attempt goes with it, so its late reply
            // can't land on the next sheet.
            OverviewIntent.ReauthDismissed -> {
                reauthJob?.cancel()
                setState { copy(reauthErrorRes = null, reauthLoading = false) }
            }
            is OverviewIntent.ReauthSubmitted -> submitReauth(intent.password)
            OverviewIntent.InterceptionTapped -> {
                analytics.selectContent(contentType = ContentTypes.CTA, itemId = "tls_intercepted")
                setState { copy(interceptionStillBlocked = false) }
                emitEffect(OverviewEffect.ShowInterception)
            }
            OverviewIntent.InterceptionRetryTapped -> retryAfterInterception()
            OverviewIntent.InterceptionDismissed -> setState { copy(interceptionStillBlocked = false) }
            OverviewIntent.RetrospectiveBannerDismissed -> {
                val code = currentState.retrospectiveSemester ?: return
                viewModelScope.launch { retrospectivePreferences.markDismissed(code) }
            }
        }
    }

    // Success is judged by the monitor, not the refresh outcome: any response
    // from the API host clears it, even if the sync itself fails for an
    // unrelated reason.
    private fun retryAfterInterception() {
        if (currentState.interceptionRetrying) return
        setState { copy(interceptionRetrying = true, interceptionStillBlocked = false) }
        viewModelScope.launch {
            refreshSession()
            val stillBlocked = tlsInterceptionMonitor.interception.value != null
            setState { copy(interceptionRetrying = false, interceptionStillBlocked = stillBlocked) }
        }
    }

    private fun submitReauth(password: String) {
        if (currentState.reauthLoading) return
        setState { copy(reauthLoading = true, reauthErrorRes = null) }
        reauthJob = viewModelScope.launch {
            when (val outcome = reauthenticateUpstream(password)) {
                is Outcome.Ok -> {
                    // The use case already cleared the flag, which drops the
                    // banner; the server brought the sync forward.
                    setState { copy(reauthLoading = false) }
                    emitEffect(OverviewEffect.ReauthSucceeded)
                }
                is Outcome.Err -> setState {
                    copy(reauthLoading = false, reauthErrorRes = outcome.error.toMessageRes())
                }
            }
        }
    }

    fun trackNowClassTap(offerId: String?) {
        analytics.selectContent(
            contentType = ContentTypes.TILE,
            itemId = "now_class",
            properties = offerId?.let { mapOf("offer_id" to it) } ?: emptyMap(),
        )
    }

    fun trackDisciplineTap(offerId: String?) {
        if (offerId == null) return
        analytics.selectContent(contentType = ContentTypes.DISCIPLINE, itemId = offerId)
    }

    fun trackScheduleTileTap() {
        analytics.selectContent(contentType = ContentTypes.TILE, itemId = "schedule")
    }

    fun trackMessagesTileTap() {
        analytics.selectContent(contentType = ContentTypes.TILE, itemId = "unread_messages")
    }

    fun trackCampusEventTap() {
        analytics.selectContent(contentType = ContentTypes.HUB, itemId = "campus_event")
    }

    fun trackRetrospectiveTap() {
        analytics.selectContent(contentType = ContentTypes.HUB, itemId = "retrospective")
    }

    private companion object {
        const val CLOCK_TICK_MS = 30_000L
    }
}

private fun localDate(
    now: Instant,
    timeZone: TimeZone,
): LocalDate =
    java.time.Instant.ofEpochMilli(now.toEpochMilliseconds())
        .atZone(ZoneId.of(timeZone.id))
        .toLocalDate()

// "ter, 11 mar" in pt-BR. Abbreviation dots are dropped to match the design's
// compact eyebrow.
private fun formatDayEyebrow(
    date: LocalDate,
    locale: Locale,
): String =
    DateTimeFormatter.ofPattern("EEE, d MMM", locale)
        .format(date)
        .replace(".", "")

// "Terça-feira"
private fun formatWeekday(
    date: LocalDate,
    locale: Locale,
): String =
    DateTimeFormatter.ofPattern("EEEE", locale)
        .format(date)
        .replaceFirstChar { it.titlecase(locale) }

private fun ReauthError.toMessageRes(): Int =
    when (this) {
        ReauthError.InvalidPassword -> R.string.reauth_error_invalid
        ReauthError.Unavailable -> R.string.reauth_error_unavailable
        ReauthError.NoConnection -> R.string.reauth_error_network
        is ReauthError.Server -> R.string.reauth_error_unavailable
    }
