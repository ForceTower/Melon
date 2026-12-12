package dev.forcetower.unes.wear.ui.feature.message

import androidx.lifecycle.viewModelScope
import dagger.assisted.Assisted
import dagger.assisted.AssistedFactory
import dagger.assisted.AssistedInject
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedDetail
import dev.forcetower.melon.feature.messages.domain.usecase.MarkMessageAsReadUseCase
import dev.forcetower.melon.feature.messages.domain.usecase.ObserveMessageDetailUseCase
import dev.forcetower.melon.feature.messages.domain.usecase.ToggleMessageStarUseCase
import dev.forcetower.unes.mvi.MviViewModel
import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState
import dev.forcetower.unes.wear.link.PhoneLink
import dev.forcetower.unes.wear.sync.WatchSync
import dev.forcetower.unes.wear.ui.components.PhoneHandoff
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone

internal sealed interface MessageIntent : UiIntent {
    data object ToggleStar : MessageIntent

    data object OpenOnPhone : MessageIntent
}

internal sealed interface MessageEffect : UiEffect {
    // The mirror doesn't hold the message, even after a fetch.
    data object Missing : MessageEffect

    data class PhoneHandoffDone(
        val handoff: PhoneHandoff,
    ) : MessageEffect
}

internal data class MessageUiState(
    val detail: MessageFeedDetail? = null,
    val today: LocalDate,
    val timeZone: TimeZone,
) : UiState

@HiltViewModel(assistedFactory = MessageViewModel.Factory::class)
internal class MessageViewModel @AssistedInject constructor(
    @Assisted private val messageId: String,
    private val observeDetail: ObserveMessageDetailUseCase,
    private val markAsRead: MarkMessageAsReadUseCase,
    private val toggleStar: ToggleMessageStarUseCase,
    private val phoneLink: PhoneLink,
    private val watchSync: WatchSync,
    clock: AppClock,
) : MviViewModel<MessageUiState, MessageIntent, MessageEffect>(
    MessageUiState(today = clock.localNow().date, timeZone = clock.timeZone),
) {

    @AssistedFactory
    interface Factory {
        fun create(messageId: String): MessageViewModel
    }

    init {
        viewModelScope.launch {
            var markedRead = false
            observeDetail(messageId).collect { detail ->
                setState { copy(detail = detail) }
                if (detail?.isUnread == true && !markedRead) {
                    markedRead = true
                    launch { attempt { markAsRead(messageId) } }
                }
            }
        }
        viewModelScope.launch {
            if (observeDetail(messageId).first() != null) return@launch
            // A tapped message can outrun the mirror: fetch once before giving up on it.
            attempt { watchSync.syncNow() }
            if (observeDetail(messageId).first() == null) emitEffect(MessageEffect.Missing)
        }
    }

    override fun onIntent(intent: MessageIntent) {
        when (intent) {
            MessageIntent.ToggleStar -> viewModelScope.launch { attempt { toggleStar(messageId) } }
            MessageIntent.OpenOnPhone -> openOnPhone()
        }
    }

    private fun openOnPhone() {
        viewModelScope.launch {
            val opened = phoneLink.openOnPhone("unes://messages/$messageId")
            emitEffect(MessageEffect.PhoneHandoffDone(if (opened) PhoneHandoff.Opened else PhoneHandoff.Failed))
        }
    }

    // Failures are logged where they happen; the screen keeps what the mirror holds.
    private suspend fun attempt(block: suspend () -> Unit) {
        try {
            block()
        } catch (e: CancellationException) {
            throw e
        } catch (_: Exception) {
        }
    }
}
