package dev.forcetower.unes.wear.ui.feature.messages

import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.common.ForegroundSignal
import dev.forcetower.melon.core.common.tickerFlow
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedItem
import dev.forcetower.melon.feature.messages.domain.usecase.MarkAllMessagesAsReadUseCase
import dev.forcetower.melon.feature.messages.domain.usecase.ObserveMessagesInboxUseCase
import dev.forcetower.unes.mvi.MviViewModel
import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState
import javax.inject.Inject
import kotlin.time.Instant
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import kotlinx.datetime.TimeZone

internal sealed interface MessagesIntent : UiIntent {
    data object MarkAllRead : MessagesIntent
}

internal sealed interface MessagesEffect : UiEffect {
    data object AllMarkedRead : MessagesEffect
}

internal data class MessagesUiState(
    val items: List<MessageFeedItem> = emptyList(),
    val loaded: Boolean = false,
    val unreadCount: Int = 0,
    val now: Instant,
    val timeZone: TimeZone,
) : UiState

@HiltViewModel
internal class MessagesViewModel @Inject constructor(
    observeInbox: ObserveMessagesInboxUseCase,
    private val markAllRead: MarkAllMessagesAsReadUseCase,
    private val clock: AppClock,
    foreground: ForegroundSignal,
) : MviViewModel<MessagesUiState, MessagesIntent, MessagesEffect>(
    MessagesUiState(now = clock.now(), timeZone = clock.timeZone),
) {

    init {
        viewModelScope.launch {
            observeInbox().collect { items ->
                setState {
                    copy(
                        items = items.take(INBOX_LIMIT),
                        loaded = true,
                        unreadCount = items.count { it.isUnread },
                    )
                }
            }
        }
        viewModelScope.launch {
            tickerFlow(60_000, foreground.pulses, clock).collect {
                setState { copy(now = clock.now(), timeZone = clock.timeZone) }
            }
        }
    }

    override fun onIntent(intent: MessagesIntent) {
        when (intent) {
            MessagesIntent.MarkAllRead -> markAllRead()
        }
    }

    private fun markAllRead() {
        viewModelScope.launch {
            try {
                markAllRead.invoke()
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                return@launch
            }
            emitEffect(MessagesEffect.AllMarkedRead)
        }
    }

    private companion object {
        // The wrist is for what just arrived; the whole history stays on the phone.
        const val INBOX_LIMIT = 30
    }
}
