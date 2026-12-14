package dev.forcetower.unes.ui.feature.retrospective

import dev.forcetower.melon.core.analytics.NoOpAnalytics
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveOverviewHeaderUseCase
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectiveDeck
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectivePercentile
import dev.forcetower.melon.feature.retrospective.domain.usecase.FetchRetrospectivePercentilesUseCase
import dev.forcetower.melon.feature.retrospective.domain.usecase.LoadRetrospectiveDeckUseCase
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.every
import io.mockk.just
import io.mockk.mockk
import io.mockk.runs
import io.mockk.unmockkAll
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.TestCoroutineScheduler
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain

// The dwell timer is a delay on the main dispatcher, so the scheduler's virtual
// time drives both it and the clock the press duration is measured on.
@OptIn(ExperimentalCoroutinesApi::class)
internal class RetrospectiveViewModelTest {
    private val scheduler = TestCoroutineScheduler()
    private val clock = AppClock(
        clock = object : Clock {
            override fun now(): Instant = Instant.fromEpochMilliseconds(scheduler.currentTime)
        },
    )
    private val dwellMs = RetrospectiveViewModel.CardDuration.inWholeMilliseconds

    @BeforeTest
    fun setup() {
        Dispatchers.setMain(StandardTestDispatcher(scheduler))
    }

    @AfterTest
    fun tearDown() {
        unmockkAll()
        Dispatchers.resetMain()
    }

    @Test
    fun the_closing_card_parks_without_the_paused_pill() {
        val model = model()
        model.onIntent(RetrospectiveIntent.Load("20261", reduceMotion = false))
        scheduler.runCurrent()

        scheduler.advanceTimeBy(dwellMs + 1)
        scheduler.advanceTimeBy(dwellMs + 1)

        val state = model.state.value
        assertEquals(RetroCard.Encerramento, state.currentCard)
        assertEquals(RetroPlayback.Parked, state.playback)
        assertFalse(state.showsPausedPill)
    }

    @Test
    fun a_hold_pauses_and_letting_go_resumes_the_same_card() {
        val model = model()
        model.onIntent(RetrospectiveIntent.Load("20261", reduceMotion = false))
        scheduler.runCurrent()

        model.onIntent(RetrospectiveIntent.PressBegan)
        assertTrue(model.state.value.showsPausedPill)
        scheduler.advanceTimeBy(dwellMs * 2)
        assertEquals(RetroCard.Abertura, model.state.value.currentCard)

        model.onIntent(RetrospectiveIntent.PressEnded(fraction = 0.8f, moved = false))
        assertEquals(RetroCard.Abertura, model.state.value.currentCard)
        assertEquals(RetroPlayback.Playing, model.state.value.playback)
    }

    @Test
    fun a_tap_advances_and_a_tap_on_the_left_third_rewinds() {
        val model = model()
        model.onIntent(RetrospectiveIntent.Load("20261", reduceMotion = false))
        scheduler.runCurrent()

        tap(model, fraction = 0.8f)
        assertEquals(1, model.state.value.index)
        tap(model, fraction = 0.1f)
        assertEquals(0, model.state.value.index)
    }

    @Test
    fun the_announce_holds_the_story_until_entered_and_remembers_the_semester() {
        val preferences = preferences(seen = null)
        val model = model(preferences = preferences)
        model.onIntent(RetrospectiveIntent.Load("20261", reduceMotion = false))
        scheduler.runCurrent()

        assertTrue(model.state.value.isShowingAnnounce)
        scheduler.advanceTimeBy(dwellMs * 2)
        assertEquals(RetroCard.Abertura, model.state.value.currentCard)

        model.onIntent(RetrospectiveIntent.AnnounceEnterTapped)
        scheduler.runCurrent()
        assertFalse(model.state.value.isShowingAnnounce)
        coVerify(exactly = 1) { preferences.markSeen("20261") }
    }

    @Test
    fun the_turma_card_slots_in_without_moving_the_reader() {
        val percentiles = CompletableDeferred<List<RetrospectivePercentile>>()
        val model = model(percentiles = percentiles)
        model.onIntent(RetrospectiveIntent.Load("20261", reduceMotion = false))
        scheduler.runCurrent()
        tap(model, fraction = 0.8f)
        assertEquals(RetroCard.Encerramento, model.state.value.currentCard)

        percentiles.complete(listOf(RetrospectivePercentile("d1", "Cálculo I", percentile = 80, cohortSize = 30)))
        scheduler.runCurrent()

        val state = model.state.value
        assertEquals(listOf(RetroCard.Abertura, RetroCard.Turma, RetroCard.Encerramento), state.cards)
        assertEquals(RetroCard.Encerramento, state.currentCard)
    }

    @Test
    fun without_animations_the_story_never_advances_on_its_own() {
        val model = model()
        model.onIntent(RetrospectiveIntent.Load("20261", reduceMotion = true))
        scheduler.runCurrent()

        scheduler.advanceTimeBy(dwellMs * 3)

        assertEquals(RetroCard.Abertura, model.state.value.currentCard)
    }

    private fun tap(
        model: RetrospectiveViewModel,
        fraction: Float,
    ) {
        model.onIntent(RetrospectiveIntent.PressBegan)
        scheduler.advanceTimeBy(100)
        model.onIntent(RetrospectiveIntent.PressEnded(fraction = fraction, moved = false))
    }

    private fun preferences(seen: String?): RetrospectivePreferenceStore {
        val preferences = mockk<RetrospectivePreferenceStore>()
        every { preferences.seenSemester } returns flowOf(seen)
        coEvery { preferences.markSeen(any()) } just runs
        return preferences
    }

    private fun model(
        preferences: RetrospectivePreferenceStore = preferences(seen = "20261"),
        percentiles: CompletableDeferred<List<RetrospectivePercentile>> = CompletableDeferred(emptyList()),
    ): RetrospectiveViewModel {
        val loadDeck = mockk<LoadRetrospectiveDeckUseCase>()
        coEvery { loadDeck(any()) } returns deck
        val fetchPercentiles = mockk<FetchRetrospectivePercentilesUseCase>()
        coEvery { fetchPercentiles(any()) } coAnswers { percentiles.await() }
        val observeHeader = mockk<ObserveOverviewHeaderUseCase>()
        every { observeHeader() } returns flowOf(null)
        return RetrospectiveViewModel(
            loadDeck = loadDeck,
            fetchPercentiles = fetchPercentiles,
            observeHeader = observeHeader,
            preferences = preferences,
            clock = clock,
            analytics = NoOpAnalytics,
        )
    }

    // Glance-only: the story is just the opening and the closing card.
    private val deck = RetrospectiveDeck(
        semesterCode = "20261",
        semesterLabel = "2026.1",
        nextLabel = "2026.2",
        glance = RetrospectiveDeck.Glance(disciplines = 5, classHours = 340),
        grades = null,
        attendance = null,
        victory = null,
        score = null,
        failures = emptyList(),
    )
}
