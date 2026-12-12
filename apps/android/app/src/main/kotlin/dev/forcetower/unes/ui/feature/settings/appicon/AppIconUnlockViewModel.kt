package dev.forcetower.unes.ui.feature.settings.appicon

import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.melon.feature.settings.domain.usecase.MarkAppIconsAnnouncedUseCase
import dev.forcetower.melon.feature.settings.domain.usecase.ObserveAppIconUnlocksUseCase
import dev.forcetower.unes.appicon.AppIcon
import dev.forcetower.unes.appicon.LauncherIconSwitcher
import dev.forcetower.unes.mvi.MviViewModel
import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState
import javax.inject.Inject
import kotlinx.coroutines.launch

internal data class AppIconUnlockUiState(
    // Secret icons found on this device that the user hasn't been told about yet.
    val celebrating: List<AppIcon> = emptyList(),
) : UiState

internal sealed interface AppIconUnlockIntent : UiIntent {
    data object Dismissed : AppIconUnlockIntent

    data class UseTapped(
        val icon: AppIcon,
    ) : AppIconUnlockIntent
}

internal sealed interface AppIconUnlockEffect : UiEffect

// Announced only once the sheet is answered, so a find the app never got to show is celebrated next time.
@HiltViewModel
internal class AppIconUnlockViewModel @Inject constructor(
    observeAppIconUnlocks: ObserveAppIconUnlocksUseCase,
    private val markAnnounced: MarkAppIconsAnnouncedUseCase,
    private val launcherIcons: LauncherIconSwitcher,
) : MviViewModel<AppIconUnlockUiState, AppIconUnlockIntent, AppIconUnlockEffect>(AppIconUnlockUiState()) {

    init {
        viewModelScope.launch {
            observeAppIconUnlocks().collect { unlocks ->
                setState { copy(celebrating = AppIcon.secrets.filter { it.wireName in unlocks.unannounced }) }
            }
        }
    }

    override fun onIntent(intent: AppIconUnlockIntent) {
        when (intent) {
            AppIconUnlockIntent.Dismissed -> announce()
            is AppIconUnlockIntent.UseTapped -> {
                announce()
                viewModelScope.launch { launcherIcons.switchTo(intent.icon) }
            }
        }
    }

    private fun announce() {
        val shown = currentState.celebrating.map { it.wireName }.toSet()
        if (shown.isEmpty()) return
        setState { copy(celebrating = emptyList()) }
        viewModelScope.launch { markAnnounced(shown) }
    }
}
