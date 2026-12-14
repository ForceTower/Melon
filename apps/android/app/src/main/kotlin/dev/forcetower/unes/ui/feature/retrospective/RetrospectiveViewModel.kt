package dev.forcetower.unes.ui.feature.retrospective

import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.melon.core.analytics.Analytics
import dev.forcetower.melon.core.analytics.ContentTypes
import dev.forcetower.melon.core.analytics.Screens
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveOverviewHeaderUseCase
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectiveDeck
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectivePercentile
import dev.forcetower.melon.feature.retrospective.domain.usecase.FetchRetrospectivePercentilesUseCase
import dev.forcetower.melon.feature.retrospective.domain.usecase.LoadRetrospectiveDeckUseCase
import dev.forcetower.unes.mvi.MviViewModel
import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState
import javax.inject.Inject
import kotlin.time.Duration
import kotlin.time.Duration.Companion.milliseconds
import kotlin.time.Duration.Companion.seconds
import kotlin.time.Instant
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

// Data-dependent cards only exist when their numbers do.
internal enum class RetroCard {
    Abertura,
    Notas,
    Frequencia,
    Conquista,
    Score,
    Turma,
    Encerramento,
    ;

    companion object {
        fun cardsFor(deck: RetrospectiveDeck?): List<RetroCard> {
            if (deck == null) return listOf(Abertura)
            return buildList {
                add(Abertura)
                if (deck.grades != null) add(Notas)
                if (deck.attendance != null) add(Frequencia)
                if (deck.victory != null) add(Conquista)
                if (deck.score != null) add(Score)
                if (deck.turma != null) add(Turma)
                add(Encerramento)
            }
        }
    }
}

internal enum class RetroPlayback {
    Playing,

    // Held by a press or the share sheet.
    Paused,

    // The closing card dwelled out: the story is over, not held.
    Parked,
}

internal data class RetrospectiveUiState(
    val deck: RetrospectiveDeck? = null,
    // Until the mirror answers, a missing deck means loading rather than empty.
    val isLoaded: Boolean = false,
    // Signs the share render's footer.
    val firstName: String = "",
    val cards: List<RetroCard> = listOf(RetroCard.Abertura),
    val index: Int = 0,
    val isShowingAnnounce: Boolean = false,
    val playback: RetroPlayback = RetroPlayback.Playing,
    val isSharePresented: Boolean = false,
    // Bumped whenever the current card's dwell starts over, so the progress
    // bar restarts with it.
    val dwell: Int = 0,
    // The system's "remove animations" setting: no auto-advance, like iOS
    // under Reduce Motion.
    val reduceMotion: Boolean = false,
) : UiState {
    val currentCard: RetroCard get() = cards[index.coerceAtMost(cards.lastIndex)]

    val isPaused: Boolean get() = playback != RetroPlayback.Playing

    val showsPausedPill: Boolean
        get() = playback == RetroPlayback.Paused && !isSharePresented && !isShowingAnnounce
}

internal sealed interface RetrospectiveIntent : UiIntent {
    data class Load(
        val semesterCode: String,
        val reduceMotion: Boolean,
    ) : RetrospectiveIntent

    data object AnnounceEnterTapped : RetrospectiveIntent

    data object PressBegan : RetrospectiveIntent

    // `fraction` is where the press lifted, across the screen's width.
    data class PressEnded(
        val fraction: Float,
        val moved: Boolean,
    ) : RetrospectiveIntent

    data object ShareTapped : RetrospectiveIntent

    data object ShareDismissed : RetrospectiveIntent
}

internal sealed interface RetrospectiveEffect : UiEffect

@HiltViewModel
internal class RetrospectiveViewModel @Inject constructor(
    private val loadDeck: LoadRetrospectiveDeckUseCase,
    private val fetchPercentiles: FetchRetrospectivePercentilesUseCase,
    private val observeHeader: ObserveOverviewHeaderUseCase,
    private val preferences: RetrospectivePreferenceStore,
    private val clock: AppClock,
    private val analytics: Analytics,
) : MviViewModel<RetrospectiveUiState, RetrospectiveIntent, RetrospectiveEffect>(RetrospectiveUiState()) {
    private var semesterCode: String? = null
    private var cardStartedAt: Instant? = null
    private var elapsedBeforePause: Duration = Duration.ZERO
    private var pressBeganAt: Instant? = null
    private var advanceJob: Job? = null

    override fun onIntent(intent: RetrospectiveIntent) {
        when (intent) {
            is RetrospectiveIntent.Load -> load(intent.semesterCode, intent.reduceMotion)
            RetrospectiveIntent.AnnounceEnterTapped -> enter()
            RetrospectiveIntent.PressBegan -> pressBegan()
            is RetrospectiveIntent.PressEnded -> pressEnded(intent.fraction, intent.moved)
            RetrospectiveIntent.ShareTapped -> openShare()
            RetrospectiveIntent.ShareDismissed -> {
                setState { copy(isSharePresented = false) }
                resumeDwell()
            }
        }
    }

    private fun load(
        code: String,
        reduceMotion: Boolean,
    ) {
        if (semesterCode == code) return
        semesterCode = code
        setState { copy(reduceMotion = reduceMotion) }
        analytics.screen(Screens.RETROSPECTIVE, mapOf("semester" to code))
        viewModelScope.launch {
            val firstName = observeHeader().first()?.userName?.trim()?.substringBefore(' ').orEmpty()
            val seen = preferences.seenSemester.first()
            val deck = loadDeck(code)
            setState {
                copy(
                    deck = deck,
                    isLoaded = true,
                    firstName = firstName,
                    cards = RetroCard.cardsFor(deck),
                    isShowingAnnounce = deck != null && seen != code,
                )
            }
            if (deck == null) return@launch
            if (!currentState.isShowingAnnounce) restartDwell()

            val percentiles = fetchPercentiles(code)
            if (percentiles.isNotEmpty()) merge(percentiles)
        }
    }

    // Re-anchoring by card keeps the reader on the same beat when the turma
    // card slots in mid-story.
    private fun merge(percentiles: List<RetrospectivePercentile>) {
        setState {
            val merged = deck?.merging(percentiles) ?: return@setState this
            val current = currentCard
            val cards = RetroCard.cardsFor(merged)
            val anchored = cards.indexOf(current).takeIf { it >= 0 } ?: index.coerceAtMost(cards.lastIndex)
            copy(deck = merged, cards = cards, index = anchored)
        }
    }

    private fun enter() {
        val code = semesterCode ?: return
        viewModelScope.launch { preferences.markSeen(code) }
        setState { copy(isShowingAnnounce = false) }
        restartDwell()
    }

    private fun pressBegan() {
        if (currentState.isSharePresented) return
        pressBeganAt = clock.now()
        pause()
    }

    // A short still press navigates (the left third rewinds); anything longer
    // was a hold, and letting go just resumes.
    private fun pressEnded(
        fraction: Float,
        moved: Boolean,
    ) {
        val held = pressBeganAt?.let { clock.now() - it } ?: Duration.ZERO
        pressBeganAt = null
        if (held >= TapThreshold || moved) {
            resumeDwell()
            return
        }
        setState {
            val target = if (fraction < RewindZone) index - 1 else index + 1
            copy(index = target.coerceIn(0, cards.lastIndex))
        }
        restartDwell()
    }

    private fun openShare() {
        analytics.selectContent(
            contentType = ContentTypes.CTA,
            itemId = "retrospective_share",
            properties = mapOf(
                "semester" to semesterCode.orEmpty(),
                "card" to currentState.currentCard.name.lowercase(),
            ),
        )
        setState { copy(isSharePresented = true) }
        pause()
    }

    private fun restartDwell() {
        elapsedBeforePause = Duration.ZERO
        cardStartedAt = clock.now()
        setState { copy(playback = RetroPlayback.Playing, dwell = dwell + 1) }
        scheduleAdvance(CardDuration)
    }

    private fun pause(playback: RetroPlayback = RetroPlayback.Paused) {
        if (currentState.playback != RetroPlayback.Playing) return
        cardStartedAt?.let { elapsedBeforePause += clock.now() - it }
        cardStartedAt = null
        advanceJob?.cancel()
        setState { copy(playback = playback) }
    }

    private fun resumeDwell() {
        cardStartedAt = clock.now()
        setState { copy(playback = RetroPlayback.Playing) }
        scheduleAdvance((CardDuration - elapsedBeforePause).coerceAtLeast(MinRemainingDwell))
    }

    private fun scheduleAdvance(after: Duration) {
        advanceJob?.cancel()
        if (currentState.reduceMotion) return
        advanceJob = viewModelScope.launch {
            delay(after)
            advance()
        }
    }

    private fun advance() {
        if (currentState.index >= currentState.cards.lastIndex) {
            pause(RetroPlayback.Parked)
            return
        }
        setState { copy(index = index + 1) }
        restartDwell()
    }

    companion object {
        val CardDuration = 7.seconds
        private val TapThreshold = 260.milliseconds
        private val MinRemainingDwell = 50.milliseconds
        private const val RewindZone = 0.32f
    }
}
