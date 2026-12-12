package dev.forcetower.unes.wear.ui.feature.week

import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.melon.feature.schedule.domain.model.ScheduleWeek
import dev.forcetower.melon.feature.schedule.domain.usecase.ObserveScheduleWeekUseCase
import dev.forcetower.unes.mvi.MviViewModel
import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState
import javax.inject.Inject
import kotlinx.coroutines.launch

internal sealed interface WeekIntent : UiIntent

internal sealed interface WeekEffect : UiEffect

internal data class WeekUiState(
    val week: ScheduleWeek? = null,
) : UiState

@HiltViewModel
internal class WeekViewModel @Inject constructor(
    observeScheduleWeek: ObserveScheduleWeekUseCase,
) : MviViewModel<WeekUiState, WeekIntent, WeekEffect>(WeekUiState()) {

    init {
        viewModelScope.launch {
            observeScheduleWeek().collect { setState { copy(week = it) } }
        }
    }

    override fun onIntent(intent: WeekIntent) = Unit
}
