package dev.forcetower.unes.wear.ui.feature.discipline

import androidx.lifecycle.viewModelScope
import dagger.assisted.Assisted
import dagger.assisted.AssistedFactory
import dagger.assisted.AssistedInject
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.common.ForegroundSignal
import dev.forcetower.melon.core.common.tickerFlow
import dev.forcetower.melon.feature.disciplines.domain.model.DisciplineDetail
import dev.forcetower.melon.feature.disciplines.domain.usecase.ObserveDisciplineDetailUseCase
import dev.forcetower.melon.feature.schedule.domain.model.ScheduleWeek
import dev.forcetower.melon.feature.schedule.domain.usecase.ObserveScheduleWeekUseCase
import dev.forcetower.unes.mvi.MviViewModel
import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState
import dev.forcetower.unes.wear.link.PhoneLink
import dev.forcetower.unes.wear.ui.components.PhoneHandoff
import kotlinx.coroutines.launch
import kotlinx.datetime.LocalDateTime

internal sealed interface DisciplineIntent : UiIntent {
    data object OpenOnPhone : DisciplineIntent
}

internal sealed interface DisciplineEffect : UiEffect {
    data class PhoneHandoffDone(
        val handoff: PhoneHandoff,
    ) : DisciplineEffect
}

internal data class DisciplineUiState(
    val detail: DisciplineDetail? = null,
    val loaded: Boolean = false,
    val week: ScheduleWeek? = null,
    val now: LocalDateTime,
) : UiState

@HiltViewModel(assistedFactory = DisciplineViewModel.Factory::class)
internal class DisciplineViewModel @AssistedInject constructor(
    @Assisted offerId: String,
    observeDisciplineDetail: ObserveDisciplineDetailUseCase,
    observeScheduleWeek: ObserveScheduleWeekUseCase,
    private val phoneLink: PhoneLink,
    clock: AppClock,
    foreground: ForegroundSignal,
) : MviViewModel<DisciplineUiState, DisciplineIntent, DisciplineEffect>(DisciplineUiState(now = clock.localNow())) {

    @AssistedFactory
    interface Factory {
        fun create(offerId: String): DisciplineViewModel
    }

    init {
        viewModelScope.launch {
            observeDisciplineDetail(offerId).collect { setState { copy(detail = it, loaded = true) } }
        }
        viewModelScope.launch {
            observeScheduleWeek().collect { setState { copy(week = it) } }
        }
        viewModelScope.launch {
            tickerFlow(60_000, foreground.pulses, clock).collect { setState { copy(now = it) } }
        }
    }

    override fun onIntent(intent: DisciplineIntent) {
        when (intent) {
            DisciplineIntent.OpenOnPhone -> openOnPhone()
        }
    }

    private fun openOnPhone() {
        viewModelScope.launch {
            val opened = phoneLink.openOnPhone(DISCIPLINES_DEEPLINK)
            emitEffect(DisciplineEffect.PhoneHandoffDone(if (opened) PhoneHandoff.Opened else PhoneHandoff.Failed))
        }
    }

    private companion object {
        // The phone has no deeplink into one discipline; its list is the closest stop.
        const val DISCIPLINES_DEEPLINK = "unes://classes"
    }
}
