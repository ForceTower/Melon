package dev.forcetower.unes.wear.surfaces

import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.core.session.domain.model.AuthState
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedItem
import dev.forcetower.melon.feature.messages.domain.usecase.ObserveMessagesInboxUseCase
import dev.forcetower.melon.feature.overview.domain.model.OverviewNowClass
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveActiveSemesterUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveNowClassUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveTodayTimelineUseCase
import dev.forcetower.unes.wear.ui.feature.today.FinalStretch
import dev.forcetower.unes.wear.ui.feature.today.finalStretchOf
import javax.inject.Inject
import kotlin.time.Instant
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.first
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone

internal data class WatchGlance(
    val signedIn: Boolean,
    val now: Instant,
    val timeZone: TimeZone,
    val today: LocalDate,
    val nowClass: OverviewNowClass?,
    val timeline: List<OverviewTodayItem>,
    val unreadCount: Int,
    // The first unread message, or the newest one once everything is read.
    val featuredMessage: MessageFeedItem?,
    val finalStretch: FinalStretch?,
)

internal class WatchGlanceReader @Inject constructor(
    private val sessionStore: SessionStore,
    private val observeNowClass: ObserveNowClassUseCase,
    private val observeTodayTimeline: ObserveTodayTimelineUseCase,
    private val observeInbox: ObserveMessagesInboxUseCase,
    private val observeActiveSemester: ObserveActiveSemesterUseCase,
    private val clock: AppClock,
) {
    suspend fun read(): WatchGlance = observe().first()

    fun observe(): Flow<WatchGlance> =
        combine(
            observeNowClass(),
            observeTodayTimeline(),
            observeInbox(),
            observeActiveSemester(),
            sessionStore.authState,
        ) { nowClass, timeline, inbox, semester, _ ->
            val today = clock.localNow().date
            WatchGlance(
                // `authState` seeds as signed out before it has read the stored token.
                signedIn = sessionStore.currentAuthState() is AuthState.Authenticated,
                now = clock.now(),
                timeZone = clock.timeZone,
                today = today,
                nowClass = nowClass,
                timeline = timeline,
                unreadCount = inbox.count { it.isUnread },
                featuredMessage = inbox.firstOrNull { it.isUnread } ?: inbox.firstOrNull(),
                finalStretch = finalStretchOf(semester, today),
            )
        }.distinctUntilChanged()
}
