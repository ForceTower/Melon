package dev.forcetower.unes.ui.feature.overview

import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.GppMaybe
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState as KmpOverviewClassState
import dev.forcetower.melon.feature.overview.domain.model.OverviewMessagesTile as KmpOverviewMessagesTile
import dev.forcetower.melon.feature.overview.domain.model.OverviewNowClass as KmpOverviewNowClass
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem as KmpOverviewTodayItem
import dev.forcetower.melon.feature.transit.domain.model.TransitDirection
import dev.forcetower.unes.R
import dev.forcetower.unes.designsystem.components.MelonBanner
import dev.forcetower.unes.designsystem.foundation.PinnedHeaderHairline
import dev.forcetower.unes.designsystem.foundation.fadeInOnAppear
import dev.forcetower.unes.designsystem.foundation.fadeUpOnAppear
import dev.forcetower.unes.designsystem.foundation.scaleInOnAppear
import dev.forcetower.unes.designsystem.theme.melon
import dev.forcetower.unes.mvi.collectAsEffect
import dev.forcetower.unes.ui.feature.campusevent.CampusEventHomeCard
import dev.forcetower.unes.ui.feature.commute.CommuteDaySchedule
import dev.forcetower.unes.ui.feature.commute.CommuteHeroCard
import dev.forcetower.unes.ui.feature.commute.CommuteHeroSection
import dev.forcetower.unes.ui.feature.commute.CommuteHeroViewModel
import dev.forcetower.unes.ui.feature.disciplines.formatSemesterCode
import dev.forcetower.unes.ui.feature.overview.components.FinalStretchCard
import dev.forcetower.unes.ui.feature.overview.components.HeroCard
import dev.forcetower.unes.ui.feature.overview.components.InterceptionSheet
import dev.forcetower.unes.ui.feature.overview.components.MessagesPreview
import dev.forcetower.unes.ui.feature.overview.components.OverviewHeader
import dev.forcetower.unes.ui.feature.overview.components.ReauthSheet
import dev.forcetower.unes.ui.feature.overview.components.SessionExpiredSheet
import dev.forcetower.unes.ui.feature.overview.components.TodayTimeline
import dev.forcetower.unes.ui.feature.overview.components.WatchAppCard
import dev.forcetower.unes.ui.feature.overview.components.WatchAppSheet
import dev.forcetower.unes.ui.feature.retrospective.RetrospectiveBanner
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.time.Instant

@Composable
internal fun OverviewScreen(
    modifier: Modifier = Modifier,
    bottomInset: Dp = 0.dp,
    onOpenDiscipline: (OverviewDiscipline) -> Unit = {},
    onOpenMessages: () -> Unit = {},
    onOpenSchedule: () -> Unit = {},
    onOpenProfile: () -> Unit = {},
    onOpenCampusEvent: () -> Unit = {},
    onOpenRetrospective: (semesterCode: String) -> Unit = {},
    onOpenCommute: (TransitDirection) -> Unit = {},
    onOpenCommuteSetup: () -> Unit = {},
) {
    val vm: OverviewViewModel = hiltViewModel()
    val state by vm.state.collectAsStateWithLifecycle()
    // Its own ViewModel so the bus polling stays tied to this tab being on screen.
    val commuteVm: CommuteHeroViewModel = hiltViewModel()
    val commuteState by commuteVm.state.collectAsStateWithLifecycle()
    val commuteSchedule = CommuteDaySchedule.fromStartTimes(state.todayRaw.map { it.startTime })
    val commute: (@Composable (separated: Boolean) -> Unit)? = if (commuteState.isShown) {
        { separated ->
            CommuteHeroSection(
                vm = commuteVm,
                schedule = commuteSchedule,
                separated = separated,
                onOpenBoard = onOpenCommute,
                onOpenSetup = onOpenCommuteSetup,
            )
        }
    } else {
        null
    }

    var showReloginSheet by remember { mutableStateOf(false) }
    var showReauthSheet by remember { mutableStateOf(false) }
    var showInterceptionSheet by remember { mutableStateOf(false) }
    val context = LocalContext.current
    vm.effects.collectAsEffect { effect ->
        when (effect) {
            OverviewEffect.ShowRelogin -> showReloginSheet = true
            OverviewEffect.ShowReauth -> showReauthSheet = true
            OverviewEffect.ReauthSucceeded -> {
                showReauthSheet = false
                Toast.makeText(context, R.string.reauth_success_toast, Toast.LENGTH_LONG).show()
            }
            OverviewEffect.ShowInterception -> showInterceptionSheet = true
        }
    }

    val watchVm: WatchAppPromptViewModel = hiltViewModel()
    val watchState by watchVm.state.collectAsStateWithLifecycle()
    var showWatchSheet by remember { mutableStateOf(false) }
    watchVm.effects.collectAsEffect { effect ->
        when (effect) {
            WatchAppPromptEffect.ShowSheet -> showWatchSheet = true
            is WatchAppPromptEffect.StoreOpened -> {
                showWatchSheet = false
                val message = if (effect.onWatch) {
                    R.string.overview_watch_opened_toast
                } else {
                    R.string.overview_watch_failed_toast
                }
                Toast.makeText(context, message, Toast.LENGTH_LONG).show()
            }
        }
    }
    val watch = watchState.watch
    if (showWatchSheet && watch != null) {
        WatchAppSheet(
            watchName = watch.name,
            onInstall = { watchVm.onIntent(WatchAppPromptIntent.InstallTapped) },
            onDismiss = { showWatchSheet = false },
        )
    }
    val watchApp: (@Composable () -> Unit)? = if (watch != null && watchState.showCard) {
        {
            WatchAppCard(
                watchName = watch.name,
                onInstall = { watchVm.onIntent(WatchAppPromptIntent.InstallTapped) },
                onDismiss = { watchVm.onIntent(WatchAppPromptIntent.CardDismissed) },
            )
        }
    } else {
        null
    }
    val interception = state.tlsInterception
    // Closes the sheet once any response gets through — the retry or a
    // background sync alike.
    LaunchedEffect(interception == null) {
        if (interception == null) showInterceptionSheet = false
    }
    if (showInterceptionSheet && interception != null) {
        InterceptionSheet(
            issuerName = interception.issuerName,
            isRetrying = state.interceptionRetrying,
            stillBlocked = state.interceptionStillBlocked,
            onRetry = { vm.onIntent(OverviewIntent.InterceptionRetryTapped) },
            onDismiss = {
                showInterceptionSheet = false
                vm.onIntent(OverviewIntent.InterceptionDismissed)
            },
        )
    }
    if (showReauthSheet) {
        ReauthSheet(
            username = state.upstreamUsername,
            isLoading = state.reauthLoading,
            errorRes = state.reauthErrorRes,
            onSubmit = { vm.onIntent(OverviewIntent.ReauthSubmitted(it)) },
            onDismiss = {
                showReauthSheet = false
                vm.onIntent(OverviewIntent.ReauthDismissed)
            },
        )
    }
    if (showReloginSheet) {
        SessionExpiredSheet(
            onDismiss = { showReloginSheet = false },
            // The refresher already cleared the flag when the new session
            // landed, so the banner drops on its own.
            onSignedIn = { showReloginSheet = false },
        )
    }

    OverviewContent(
        state = state,
        modifier = modifier,
        bottomInset = bottomInset,
        onIntent = vm::onIntent,
        onOpenDiscipline = {
            vm.trackDisciplineTap(it.offerId)
            onOpenDiscipline(it)
        },
        onOpenNowClass = {
            vm.trackNowClassTap(it.offerId)
            onOpenDiscipline(it)
        },
        onOpenMessages = {
            vm.trackMessagesTileTap()
            onOpenMessages()
        },
        onOpenSchedule = {
            vm.trackScheduleTileTap()
            onOpenSchedule()
        },
        onOpenProfile = onOpenProfile,
        onOpenCampusEvent = {
            vm.trackCampusEventTap()
            onOpenCampusEvent()
        },
        onOpenRetrospective = { code ->
            vm.trackRetrospectiveTap()
            onOpenRetrospective(code)
        },
        commute = commute,
        watchApp = watchApp,
    )
}

@Composable
internal fun OverviewContent(
    state: OverviewUiState,
    modifier: Modifier = Modifier,
    bottomInset: Dp = 0.dp,
    onIntent: (OverviewIntent) -> Unit = {},
    onOpenDiscipline: (OverviewDiscipline) -> Unit = {},
    onOpenNowClass: (OverviewDiscipline) -> Unit = onOpenDiscipline,
    onOpenMessages: () -> Unit = {},
    onOpenSchedule: () -> Unit = {},
    onOpenProfile: () -> Unit = {},
    onOpenCampusEvent: () -> Unit = {},
    onOpenRetrospective: (semesterCode: String) -> Unit = {},
    // `separated` draws the hairline that splits it from the class above.
    // Null hides it (gate off, switch off, or tests).
    commute: (@Composable (separated: Boolean) -> Unit)? = null,
    // Null while no connected watch is missing the app, or once the card was dismissed.
    watchApp: (@Composable () -> Unit)? = null,
) {
    val hero = deriveHeroState(state)
    val finalStretch = deriveFinalStretch(state)
    val today = state.todayRaw.map(::mapTodayItem)
    val messages = state.messagesTileRaw?.let { mapMessages(it, state.clock) }

    val name = state.firstName ?: stringResource(R.string.overview_default_user)
    val greeting = stringResource(
        R.string.overview_greeting_format,
        stringResource(
            when (state.greetingKind) {
                GreetingKind.Morning -> R.string.overview_greeting_morning
                GreetingKind.Afternoon -> R.string.overview_greeting_afternoon
                GreetingKind.Evening -> R.string.overview_greeting_evening
            },
        ),
        name,
    )

    val scrollState = rememberScrollState()
    val scrolled by remember { derivedStateOf { scrollState.value > 0 } }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Horizontal))
            .windowInsetsPadding(WindowInsets.statusBars),
    ) {
        Spacer(Modifier.height(8.dp))
        OverviewHeader(
            dateEyebrow = state.dateEyebrow,
            greeting = greeting,
            courseLine = state.courseName,
            avatarInitials = state.avatarInitials ?: "?",
            avatarUrl = state.avatarUrl,
            onOpenProfile = onOpenProfile,
            modifier = Modifier
                .padding(horizontal = 20.dp)
                .fadeInOnAppear(delayMs = 50),
        )
        PinnedHeaderHairline(
            scrolled = scrolled,
            modifier = Modifier.padding(top = 10.dp),
        )
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(scrollState)
                .padding(horizontal = 20.dp),
        ) {
            Spacer(Modifier.height(8.dp))

            // Sync is dead until the user signs in again, but everything below
            // keeps working off the local mirror.
            if (state.sessionInvalid) {
                MelonBanner(
                    title = stringResource(R.string.session_expired_banner_title),
                    detail = stringResource(R.string.session_expired_banner_body),
                    tone = MaterialTheme.melon.status.bad,
                    onClick = { onIntent(OverviewIntent.ReloginTapped) },
                )
                Spacer(Modifier.height(22.dp))
            } else if (state.tlsInterception != null) {
                // Ahead of the password banner: the reauth request can't get
                // through the interception either.
                val issuerName = state.tlsInterception.issuerName
                MelonBanner(
                    title = if (issuerName != null) {
                        stringResource(R.string.interception_banner_title_named, issuerName)
                    } else {
                        stringResource(R.string.interception_banner_title_unnamed)
                    },
                    detail = stringResource(R.string.interception_banner_body),
                    tone = MaterialTheme.melon.status.warn,
                    icon = Icons.Filled.GppMaybe,
                    onClick = { onIntent(OverviewIntent.InterceptionTapped) },
                )
                Spacer(Modifier.height(22.dp))
            } else if (state.credentialsInvalid) {
                // One at a time: a dead Melon session is the more fundamental
                // problem, and fixing it re-polls the credential status.
                MelonBanner(
                    title = stringResource(R.string.credentials_banner_title),
                    detail = stringResource(R.string.credentials_banner_body),
                    tone = MaterialTheme.melon.status.warn,
                    onClick = { onIntent(OverviewIntent.ReauthTapped) },
                )
                Spacer(Modifier.height(22.dp))
            }

            val campusEvent = state.campusEvent
            if (campusEvent != null) {
                CampusEventHomeCard(
                    event = campusEvent,
                    onOpen = {
                        onOpenCampusEvent()
                    },
                    modifier = Modifier.scaleInOnAppear(delayMs = 60, fromScale = 0.97f),
                )
                Spacer(Modifier.height(22.dp))
            }

            val retrospectiveSemester = state.retrospectiveSemester
            if (state.showsRetrospectiveBanner && retrospectiveSemester != null) {
                RetrospectiveBanner(
                    semesterLabel = formatSemesterCode(retrospectiveSemester),
                    seen = state.isRetrospectiveSeen,
                    onOpen = { onOpenRetrospective(retrospectiveSemester) },
                    onDismiss = { onIntent(OverviewIntent.RetrospectiveBannerDismissed) },
                    modifier = Modifier.scaleInOnAppear(delayMs = 60, fromScale = 0.97f),
                )
                Spacer(Modifier.height(22.dp))
            }

            if (hero != null) {
                HeroCard(
                    state = hero,
                    firstName = name,
                    tomorrowEyebrow = state.tomorrowEyebrow,
                    isEvening = state.greetingKind == GreetingKind.Evening,
                    onOpenClassDetails = { klass ->
                        onOpenNowClass(
                            OverviewDiscipline(
                                code = klass.code,
                                title = klass.title,
                                offerId = klass.offerId,
                            ),
                        )
                    },
                    modifier = Modifier.scaleInOnAppear(delayMs = 140, fromScale = 0.97f),
                    accessory = commute?.let { line -> { line(true) } },
                )
                Spacer(Modifier.height(26.dp))
            } else if (commute != null) {
                CommuteHeroCard(modifier = Modifier.scaleInOnAppear(delayMs = 140, fromScale = 0.97f)) {
                    commute(false)
                }
                Spacer(Modifier.height(26.dp))
            }

            if (watchApp != null) {
                watchApp()
                Spacer(Modifier.height(24.dp))
            }

            if (finalStretch != null) {
                FinalStretchCard(
                    data = finalStretch,
                    modifier = Modifier.fadeUpOnAppear(delayMs = 550),
                )
                Spacer(Modifier.height(24.dp))
            }

            TodayTimeline(
                items = today,
                weekdayLabel = state.weekdayLabel,
                onOpenClass = { item ->
                    onOpenDiscipline(
                        OverviewDiscipline(
                            code = item.code,
                            title = item.title,
                            offerId = item.offerId,
                        ),
                    )
                },
                onOpenSchedule = {
                    onOpenSchedule()
                },
                modifier = Modifier.fadeUpOnAppear(delayMs = 640),
            )
            Spacer(Modifier.height(22.dp))

            if (messages != null) {
                MessagesPreview(
                    data = messages,
                    onOpenMessages = {
                        onOpenMessages()
                    },
                )
            }

            Spacer(Modifier.height(28.dp + bottomInset))
        }
    }
}

// A fully concluded day wins over the (tomorrow's) next class.
private fun deriveHeroState(state: OverviewUiState): OverviewHeroState? {
    val now = state.nowRaw
    if (now != null && now.isHappeningNow) {
        val start = parseHhMm(now.startTime)
        val end = now.endTime?.let(::parseHhMm)
        val elapsed = (-now.startsInMinutes).coerceAtLeast(0)
        val duration = if (start != null && end != null && end > start) end - start else null
        return OverviewHeroState.Live(
            klass = mapHeroClass(now),
            endsInMinutes = duration?.let { (it - elapsed).coerceAtLeast(0) } ?: 0,
            progress = duration?.let { elapsed.toFloat() / it } ?: 0f,
        )
    }
    val today = state.todayRaw
    if (today.isNotEmpty() && today.all { it.state == KmpOverviewClassState.DONE }) {
        return OverviewHeroState.DayDone(
            classCount = today.size,
            tomorrow = state.tomorrowRaw?.let { raw ->
                OverviewTomorrowUi(
                    title = raw.title,
                    startTime = raw.startTime.take(5),
                    room = raw.roomLocation,
                    extraCount = raw.extraCount,
                )
            },
        )
    }
    if (now != null) {
        return OverviewHeroState.Upcoming(
            klass = mapHeroClass(now),
            startsInMinutes = now.startsInMinutes,
        )
    }
    return null
}

private fun mapHeroClass(raw: KmpOverviewNowClass): OverviewHeroClass =
    OverviewHeroClass(
        offerId = raw.offerId,
        code = raw.code,
        title = raw.title,
        prof = raw.teacherName?.takeIf { it.isNotBlank() },
        room = raw.roomLocation?.takeIf { it.isNotBlank() },
        timeRange = formatTimeRange(raw.startTime, raw.endTime),
    )

// Keeps a freshly started semester from advertising 130+ days as "Reta final".
private const val FINAL_STRETCH_WINDOW_DAYS = 30

private fun deriveFinalStretch(state: OverviewUiState): OverviewFinalStretch? {
    val exam = state.nextTestTileRaw
    if (exam != null) {
        return OverviewFinalStretch.Exam(
            label = exam.label,
            disciplineName = exam.disciplineName,
            daysUntil = exam.daysUntil,
            dateLabel = formatExamDate(exam.date),
        )
    }
    val daysLeft = state.semesterDaysLeft?.takeIf { it <= FINAL_STRETCH_WINDOW_DAYS } ?: return null
    val semesterLabel = state.semesterCode?.let(::formatSemesterCode) ?: return null
    return OverviewFinalStretch.Semester(daysLeft = daysLeft, semesterLabel = semesterLabel)
}

private fun mapTodayItem(raw: KmpOverviewTodayItem): OverviewTodayItem =
    OverviewTodayItem(
        offerId = raw.offerId,
        code = raw.code,
        title = raw.title,
        startTime = raw.startTime,
        endTime = raw.endTime,
        room = raw.roomLocation?.takeIf { it.isNotBlank() },
        state = when (raw.state) {
            KmpOverviewClassState.DONE -> OverviewClassState.Done
            KmpOverviewClassState.NOW -> OverviewClassState.Now
            KmpOverviewClassState.NEXT -> OverviewClassState.Next
            KmpOverviewClassState.LATER -> OverviewClassState.Later
        },
    )

@Composable
private fun mapMessages(
    raw: KmpOverviewMessagesTile,
    clock: Instant,
): OverviewMessagePreview? {
    val sender = raw.lastSender ?: return null
    return OverviewMessagePreview(
        unreadCount = raw.unreadCount,
        sender = sender,
        preview = raw.lastPreview.orEmpty(),
        timeLabel = raw.lastTimestamp?.let { relativeTimeLabel(it, clock) },
    )
}

@Composable
private fun relativeTimeLabel(
    iso: String,
    clock: Instant,
): String? {
    val parsed = runCatching { Instant.parse(iso) }.getOrNull() ?: return null
    val minutes = ((clock.epochSeconds - parsed.epochSeconds) / 60).coerceAtLeast(0)
    return when {
        minutes < 1 -> stringResource(R.string.overview_time_now)
        minutes < 60 -> stringResource(R.string.overview_time_min_short, minutes.toInt())
        minutes < 24 * 60 -> stringResource(R.string.overview_time_hour_short, (minutes / 60).toInt())
        else -> stringResource(R.string.overview_time_day_short, (minutes / (24 * 60)).toInt())
    }
}

private fun parseHhMm(value: String?): Int? {
    if (value == null) return null
    val parts = value.take(5).split(':')
    if (parts.size != 2) return null
    val h = parts[0].toIntOrNull() ?: return null
    val m = parts[1].toIntOrNull() ?: return null
    return h * 60 + m
}

private fun formatTimeRange(
    start: String,
    end: String?,
): String {
    val s = start.take(5)
    val e = end?.take(5)?.takeIf { it.isNotEmpty() } ?: return s
    return "$s – $e"
}

// "Seg, 21 mar" — abbreviation dots stripped, leading capital to match the design.
private fun formatExamDate(iso: String): String =
    runCatching {
        DateTimeFormatter.ofPattern("EEE, d MMM", Locale.getDefault())
            .format(LocalDate.parse(iso.take(10)))
            .replace(".", "")
            .replaceFirstChar { it.titlecase(Locale.getDefault()) }
    }.getOrDefault(iso)
