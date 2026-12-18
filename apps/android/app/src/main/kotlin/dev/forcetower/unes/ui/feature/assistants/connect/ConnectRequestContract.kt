package dev.forcetower.unes.ui.feature.assistants.connect

import dev.forcetower.melon.feature.assistants.domain.model.ConnectRequest
import dev.forcetower.melon.feature.assistants.domain.model.OptionalScope
import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState

internal enum class ConnectPhase { Loading, Ready, Approved, Denied, Expired, ClaimedByAnother, RateLimited, Failed }

internal data class ConnectRequestUiState(
    val code: String? = null,
    val phase: ConnectPhase = ConnectPhase.Loading,
    val request: ConnectRequest? = null,
    val chosenScopes: Set<OptionalScope> = emptySet(),
    val submitting: Boolean = false,
) : UiState

internal sealed interface ConnectRequestIntent : UiIntent {
    data class Open(
        val code: String,
    ) : ConnectRequestIntent
    data object Retry : ConnectRequestIntent
    data class ToggleScope(
        val scope: OptionalScope,
        val on: Boolean,
    ) : ConnectRequestIntent
    data object Approve : ConnectRequestIntent
    data object Deny : ConnectRequestIntent
}

internal sealed interface ConnectRequestEffect : UiEffect {
    data object ApproveFailed : ConnectRequestEffect
    data object DenyFailed : ConnectRequestEffect
}
