package dev.forcetower.unes.firebase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.feature.sync.domain.usecase.RefreshSessionUseCase
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.mockk
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.delay
import kotlinx.coroutines.test.advanceTimeBy
import kotlinx.coroutines.test.runTest

// Waits use advanceTimeBy, not advanceUntilIdle: the coordinator's collector
// lives in backgroundScope, whose delayed tasks don't count toward the
// scheduler's idleness.
@OptIn(ExperimentalCoroutinesApi::class)
class PushSyncCoordinatorTest {
    private val sessionStore = mockk<SessionStore>().also { store ->
        coEvery { store.getAccessToken() } returns "access-token"
    }
    private val refreshSession = mockk<RefreshSessionUseCase>().also { useCase ->
        coEvery { useCase() } returns Outcome.Ok(Unit)
    }

    @Test
    fun `a burst of requests collapses into one refresh`() =
        runTest {
            val coordinator = PushSyncCoordinator(backgroundScope, sessionStore, refreshSession)

            repeat(5) { coordinator.request() }
            advanceTimeBy(10.seconds)

            coVerify(exactly = 1) { refreshSession() }
        }

    @Test
    fun `each request restarts the debounce window`() =
        runTest {
            val coordinator = PushSyncCoordinator(backgroundScope, sessionStore, refreshSession)

            coordinator.request()
            advanceTimeBy(1.5.seconds)
            coVerify(exactly = 0) { refreshSession() }
            coordinator.request()
            advanceTimeBy(1.5.seconds)
            coVerify(exactly = 0) { refreshSession() }
            advanceTimeBy(1.seconds)

            coVerify(exactly = 1) { refreshSession() }
        }

    @Test
    fun `separate bursts refresh separately`() =
        runTest {
            val coordinator = PushSyncCoordinator(backgroundScope, sessionStore, refreshSession)

            coordinator.request()
            advanceTimeBy(10.seconds)
            coVerify(exactly = 1) { refreshSession() }
            coordinator.request()
            advanceTimeBy(10.seconds)

            coVerify(exactly = 2) { refreshSession() }
        }

    @Test
    fun `a request arriving mid-refresh runs once more, never concurrently`() =
        runTest {
            var inFlight = 0
            var maxInFlight = 0
            coEvery { refreshSession() } coAnswers {
                inFlight++
                maxInFlight = maxOf(maxInFlight, inFlight)
                delay(10.seconds)
                inFlight--
                Outcome.Ok(Unit)
            }
            val coordinator = PushSyncCoordinator(backgroundScope, sessionStore, refreshSession)

            coordinator.request()
            // Past the debounce window — the first refresh is now in flight.
            advanceTimeBy(3.seconds)
            coVerify(exactly = 1) { refreshSession() }
            coordinator.request()
            advanceTimeBy(30.seconds)

            coVerify(exactly = 2) { refreshSession() }
            assertEquals(1, maxInFlight)
        }

    @Test
    fun `requests without a session refresh nothing`() =
        runTest {
            coEvery { sessionStore.getAccessToken() } returns null
            val coordinator = PushSyncCoordinator(backgroundScope, sessionStore, refreshSession)

            coordinator.request()
            advanceTimeBy(10.seconds)

            coVerify(exactly = 0) { refreshSession() }
        }

    @Test
    fun `a crashing refresh does not kill the pipeline`() =
        runTest {
            coEvery { refreshSession() } throws IllegalStateException("boom") andThen Outcome.Ok(Unit)
            val coordinator = PushSyncCoordinator(backgroundScope, sessionStore, refreshSession)

            coordinator.request()
            advanceTimeBy(10.seconds)
            coVerify(exactly = 1) { refreshSession() }
            coordinator.request()
            advanceTimeBy(10.seconds)

            coVerify(exactly = 2) { refreshSession() }
        }
}
