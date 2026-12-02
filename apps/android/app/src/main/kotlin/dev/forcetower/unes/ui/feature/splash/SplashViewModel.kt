package dev.forcetower.unes.ui.feature.splash

import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.core.session.domain.model.AuthState
import dev.forcetower.unes.mvi.MviViewModel
import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState
import dev.forcetower.unes.restore.RestoreKeyManager
import dev.forcetower.unes.ui.feature.onboarding.firstName
import javax.inject.Inject
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

// Minimum time the splash stays up before flowing into Welcome — only for
// users who still need onboarding. Mirrors iOS OnboardingFeature (2.6s).
internal const val SplashHoldMillis = 2_600L

internal const val SplashRestoreTimeoutMillis = 10_000L

// State, not a one-shot effect: a splash recreated mid-hold (rotation, theme
// switch) must still find out where to go.
internal sealed interface SplashState : UiState {
    data object Holding : SplashState

    data object GoHome : SplashState

    data object GoOnboarding : SplashState

    // Signed in by a restore key; the new device still needs its initial sync.
    data class GoSync(
        val firstName: String,
    ) : SplashState
}

internal sealed interface SplashIntent : UiIntent

internal sealed interface SplashEffect : UiEffect

@HiltViewModel
internal class SplashViewModel @Inject constructor(
    private val sessionStore: SessionStore,
    private val restoreKeys: RestoreKeyManager,
) : MviViewModel<SplashState, SplashIntent, SplashEffect>(SplashState.Holding) {

    // A returning user goes home as soon as the session is known (same as iOS
    // RootFeature.bootstrap); only the onboarding path waits out the hold.
    init {
        viewModelScope.launch {
            val hold = launch { delay(SplashHoldMillis) }
            val next = when (sessionStore.currentAuthState()) {
                is AuthState.Authenticated -> {
                    hold.cancel()
                    SplashState.GoHome
                }
                AuthState.Unauthenticated -> restoreOrOnboard(hold)
            }
            setState { next }
        }
    }

    private suspend fun restoreOrOnboard(hold: Job): SplashState {
        withTimeoutOrNull(SplashRestoreTimeoutMillis) { restoreKeys.restoreSession() }
        // Read the session back: the timeout can fire after a restored session was saved.
        return when (val session = sessionStore.currentAuthState()) {
            is AuthState.Authenticated -> {
                hold.cancel()
                SplashState.GoSync(session.user.firstName())
            }
            AuthState.Unauthenticated -> {
                hold.join()
                SplashState.GoOnboarding
            }
        }
    }

    override fun onIntent(intent: SplashIntent) = Unit
}
