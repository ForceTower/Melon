package dev.forcetower.unes.ui.feature.assistants.connect

import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.assistants.domain.model.ConnectRequestError
import dev.forcetower.melon.feature.assistants.domain.usecase.ApproveConnectRequestUseCase
import dev.forcetower.melon.feature.assistants.domain.usecase.ClaimConnectRequestUseCase
import dev.forcetower.melon.feature.assistants.domain.usecase.DenyConnectRequestUseCase
import dev.forcetower.unes.mvi.MviViewModel
import javax.inject.Inject
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

@HiltViewModel
internal class ConnectRequestViewModel @Inject constructor(
    private val claimConnectRequest: ClaimConnectRequestUseCase,
    private val approveConnectRequest: ApproveConnectRequestUseCase,
    private val denyConnectRequest: DenyConnectRequestUseCase,
) : MviViewModel<ConnectRequestUiState, ConnectRequestIntent, ConnectRequestEffect>(ConnectRequestUiState()) {

    private var job: Job? = null

    override fun onIntent(intent: ConnectRequestIntent) {
        when (intent) {
            // The ViewModel outlives the screen, so the same code reopening (a
            // rotation, or a return to it) keeps where it was instead of claiming again.
            is ConnectRequestIntent.Open -> if (intent.code != currentState.code) open(intent.code)
            ConnectRequestIntent.Retry -> if (currentState.phase == ConnectPhase.Failed) claim()
            is ConnectRequestIntent.ToggleScope -> setState {
                if (phase != ConnectPhase.Ready || submitting) {
                    this
                } else {
                    copy(chosenScopes = if (intent.on) chosenScopes + intent.scope else chosenScopes - intent.scope)
                }
            }
            ConnectRequestIntent.Approve -> submit(approve = true)
            ConnectRequestIntent.Deny -> submit(approve = false)
        }
    }

    private fun open(code: String) {
        job?.cancel()
        setState { ConnectRequestUiState(code = code) }
        claim()
    }

    private fun claim() {
        val code = currentState.code ?: return
        setState { copy(phase = ConnectPhase.Loading) }
        job = viewModelScope.launch {
            when (val outcome = claimConnectRequest(code)) {
                is Outcome.Ok -> setState { copy(phase = ConnectPhase.Ready, request = outcome.value) }
                is Outcome.Err -> setState { copy(phase = outcome.error.phase()) }
            }
        }
    }

    private fun submit(approve: Boolean) {
        val state = currentState
        val request = state.request ?: return
        if (state.phase != ConnectPhase.Ready || state.submitting) return
        setState { copy(submitting = true) }
        job = viewModelScope.launch {
            val outcome = if (approve) {
                approveConnectRequest(request.id, state.chosenScopes)
            } else {
                denyConnectRequest(request.id)
            }
            when (outcome) {
                is Outcome.Ok -> setState {
                    copy(submitting = false, phase = if (approve) ConnectPhase.Approved else ConnectPhase.Denied)
                }
                is Outcome.Err -> when (outcome.error) {
                    ConnectRequestError.Expired, ConnectRequestError.ClaimedByAnother ->
                        setState { copy(submitting = false, phase = outcome.error.phase()) }
                    // The request may still be answerable, so the student stays on it.
                    ConnectRequestError.RateLimited, ConnectRequestError.Connection -> {
                        setState { copy(submitting = false) }
                        emitEffect(if (approve) ConnectRequestEffect.ApproveFailed else ConnectRequestEffect.DenyFailed)
                    }
                }
            }
        }
    }

    private fun ConnectRequestError.phase(): ConnectPhase =
        when (this) {
            ConnectRequestError.Expired -> ConnectPhase.Expired
            ConnectRequestError.ClaimedByAnother -> ConnectPhase.ClaimedByAnother
            ConnectRequestError.RateLimited -> ConnectPhase.RateLimited
            ConnectRequestError.Connection -> ConnectPhase.Failed
        }
}
