package dev.forcetower.unes.wear.ui.feature.day

import androidx.lifecycle.viewModelScope
import dagger.assisted.Assisted
import dagger.assisted.AssistedFactory
import dagger.assisted.AssistedInject
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveTodayTimelineUseCase
import dev.forcetower.melon.feature.schedule.domain.model.ScheduleDay
import dev.forcetower.melon.feature.schedule.domain.usecase.ObserveScheduleWeekUseCase
import dev.forcetower.unes.mvi.MviViewModel
import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState
import kotlinx.coroutines.launch

internal sealed interface DayIntent : UiIntent

internal sealed interface DayEffect : UiEffect

internal data class DayUiState(
    val dateIso: String,
    // Null once the week has rolled past this date.
    val day: ScheduleDay? = null,
    val isToday: Boolean = false,
    // What is done, running and next, for today only.
    val timeline: List<OverviewTodayItem> = emptyList(),
) : UiState

@HiltViewModel(assistedFactory = DayViewModel.Factory::class)
internal class DayViewModel @AssistedInject constructor(
    @Assisted dateIso: String,
    observeScheduleWeek: ObserveScheduleWeekUseCase,
    observeTodayTimeline: ObserveTodayTimelineUseCase,
) : MviViewModel<DayUiState, DayIntent, DayEffect>(DayUiState(dateIso = dateIso)) {

    @AssistedFactory
    interface Factory {
        fun create(dateIso: String): DayViewModel
    }

    init {
        viewModelScope.launch {
            observeScheduleWeek().collect { week ->
                val day = week.days.firstOrNull { it.dateIso == dateIso }
                setState { copy(day = day, isToday = day != null && day.dayIndex == week.todayDayIndex) }
            }
        }
        viewModelScope.launch {
            observeTodayTimeline().collect { setState { copy(timeline = it) } }
        }
    }

    override fun onIntent(intent: DayIntent) = Unit
}
