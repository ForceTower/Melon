package dev.forcetower.unes.wear.ui.feature.today

import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.common.ForegroundSignal
import dev.forcetower.melon.core.common.tickerFlow
import dev.forcetower.melon.feature.overview.domain.model.OverviewActiveSemester
import dev.forcetower.melon.feature.overview.domain.model.OverviewNowClass
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveActiveSemesterUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveNowClassUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveTodayTimelineUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveUnreadMessagesTileUseCase
import dev.forcetower.unes.mvi.MviViewModel
import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState
import dev.forcetower.unes.wear.link.PhoneLink
import dev.forcetower.unes.wear.sync.ObserveWatchSessionUseCase
import dev.forcetower.unes.wear.sync.WatchSync
import dev.forcetower.unes.wear.ui.components.PhoneHandoff
import javax.inject.Inject
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import kotlinx.datetime.LocalDate

internal sealed interface TodayIntent : UiIntent {
    data object OpenAppOnPhone : TodayIntent
}

internal sealed interface TodayEffect : UiEffect {
    data class PhoneHandoffDone(
        val handoff: PhoneHandoff,
    ) : TodayEffect
}

internal data class TodayUiState(
    // Null until the stored session has been read.
    val signedIn: Boolean? = null,
    val refreshing: Boolean = false,
    val today: LocalDate? = null,
    val semester: OverviewActiveSemester? = null,
    val semesterLoaded: Boolean = false,
    val nowClass: OverviewNowClass? = null,
    val timeline: List<OverviewTodayItem> = emptyList(),
    val unreadCount: Int = 0,
) : UiState

@HiltViewModel
internal class TodayViewModel @Inject constructor(
    observeSession: ObserveWatchSessionUseCase,
    observeActiveSemester: ObserveActiveSemesterUseCase,
    observeNowClass: ObserveNowClassUseCase,
    observeTodayTimeline: ObserveTodayTimelineUseCase,
    observeUnreadMessages: ObserveUnreadMessagesTileUseCase,
    watchSync: WatchSync,
    private val phoneLink: PhoneLink,
    clock: AppClock,
    foreground: ForegroundSignal,
) : MviViewModel<TodayUiState, TodayIntent, TodayEffect>(TodayUiState()) {

    init {
        viewModelScope.launch {
            observeSession().collect { setState { copy(signedIn = it) } }
        }
        viewModelScope.launch {
            watchSync.refreshing.collect { setState { copy(refreshing = it) } }
        }
        viewModelScope.launch {
            tickerFlow(60_000, foreground.pulses, clock)
                .map { it.date }
                .distinctUntilChanged()
                .collect { setState { copy(today = it) } }
        }
        viewModelScope.launch {
            observeActiveSemester().collect { setState { copy(semester = it, semesterLoaded = true) } }
        }
        viewModelScope.launch {
            observeNowClass().collect { setState { copy(nowClass = it) } }
        }
        viewModelScope.launch {
            observeTodayTimeline().collect { setState { copy(timeline = it) } }
        }
        viewModelScope.launch {
            observeUnreadMessages().collect { setState { copy(unreadCount = it.unreadCount) } }
        }
    }

    override fun onIntent(intent: TodayIntent) {
        when (intent) {
            TodayIntent.OpenAppOnPhone -> openAppOnPhone()
        }
    }

    private fun openAppOnPhone() {
        viewModelScope.launch {
            val opened = phoneLink.openAppOnPhone()
            emitEffect(TodayEffect.PhoneHandoffDone(if (opened) PhoneHandoff.Opened else PhoneHandoff.Failed))
        }
    }
}
