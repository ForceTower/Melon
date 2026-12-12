package dev.forcetower.unes.ui.feature.overview

import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.melon.core.common.ForegroundSignal
import dev.forcetower.unes.mvi.MviViewModel
import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState
import dev.forcetower.unes.wear.WatchAppPromptStore
import dev.forcetower.unes.wear.WatchCompanion
import dev.forcetower.unes.wear.WatchNode
import javax.inject.Inject
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.merge
import kotlinx.coroutines.launch

internal data class WatchAppPromptUiState(
    // A connected watch that doesn't have the watch app yet.
    val watch: WatchNode? = null,
    val cardDismissed: Boolean = true,
) : UiState {
    val showCard: Boolean get() = watch != null && !cardDismissed
}

internal sealed interface WatchAppPromptIntent : UiIntent {
    data object InstallTapped : WatchAppPromptIntent

    data object CardDismissed : WatchAppPromptIntent
}

internal sealed interface WatchAppPromptEffect : UiEffect {
    data object ShowSheet : WatchAppPromptEffect

    data class StoreOpened(
        val onWatch: Boolean,
    ) : WatchAppPromptEffect
}

// Its own ViewModel so Início keeps working whatever Play services answers about watches.
@HiltViewModel
internal class WatchAppPromptViewModel @Inject constructor(
    private val companion: WatchCompanion,
    private val store: WatchAppPromptStore,
    foregroundSignal: ForegroundSignal,
) : MviViewModel<WatchAppPromptUiState, WatchAppPromptIntent, WatchAppPromptEffect>(WatchAppPromptUiState()) {

    init {
        viewModelScope.launch {
            store.cardDismissed.collect { setState { copy(cardDismissed = it) } }
        }
        viewModelScope.launch {
            // Again on every return to the app: the watch may have been paired, or the app installed.
            merge(flowOf(Unit), foregroundSignal.pulses).collect { lookForWatch() }
        }
    }

    override fun onIntent(intent: WatchAppPromptIntent) {
        when (intent) {
            WatchAppPromptIntent.InstallTapped -> install()
            WatchAppPromptIntent.CardDismissed -> viewModelScope.launch { store.dismissCard() }
        }
    }

    private suspend fun lookForWatch() {
        val watch = companion.watchWithoutApp()
        setState { copy(watch = watch) }
        if (watch != null && !store.sheetSeen.first()) {
            store.markSheetSeen()
            emitEffect(WatchAppPromptEffect.ShowSheet)
        }
    }

    private fun install() {
        val watch = currentState.watch ?: return
        viewModelScope.launch {
            emitEffect(WatchAppPromptEffect.StoreOpened(onWatch = companion.openStoreOnWatch(watch)))
        }
    }
}
