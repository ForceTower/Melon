package dev.forcetower.unes.ui.feature.assistants.connect

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.assistants.domain.model.ConnectRequest
import dev.forcetower.melon.feature.assistants.domain.model.ConnectRequestError
import dev.forcetower.melon.feature.assistants.domain.model.OptionalScope
import dev.forcetower.melon.feature.assistants.domain.usecase.ApproveConnectRequestUseCase
import dev.forcetower.melon.feature.assistants.domain.usecase.ClaimConnectRequestUseCase
import dev.forcetower.melon.feature.assistants.domain.usecase.DenyConnectRequestUseCase
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.mockk
import io.mockk.unmockkAll
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlin.time.Instant
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain

@OptIn(ExperimentalCoroutinesApi::class)
internal class ConnectRequestViewModelTest {
    private val claim = mockk<ClaimConnectRequestUseCase>()
    private val approve = mockk<ApproveConnectRequestUseCase>()
    private val deny = mockk<DenyConnectRequestUseCase>()
    private val request = ConnectRequest(
        id = "request",
        clientName = "Claude",
        redirectHost = "claude.ai",
        offeredScopes = listOf(OptionalScope.Materials, OptionalScope.Personal),
        browser = "Chrome",
        os = "macOS",
        city = null,
        expiresAt = Instant.parse("2026-10-02T13:05:00Z"),
    )
    private var claimed: Outcome<ConnectRequest, ConnectRequestError> = Outcome.Ok(request)
    private var approved: Outcome<Unit, ConnectRequestError> = Outcome.Ok(Unit)
    private var denied: Outcome<Unit, ConnectRequestError> = Outcome.Ok(Unit)

    @BeforeTest
    fun setup() {
        Dispatchers.setMain(StandardTestDispatcher())
        coEvery { claim(any()) } answers { claimed }
        coEvery { approve(any(), any()) } answers { approved }
        coEvery { deny(any()) } answers { denied }
    }

    @AfterTest
    fun tearDown() {
        unmockkAll()
        Dispatchers.resetMain()
    }

    @Test
    fun openingACodeClaimsItAndShowsTheRequestWithNothingOptionalChosen() =
        runTest {
            val model = model()
            model.onIntent(ConnectRequestIntent.Open(CODE))
            assertEquals(ConnectPhase.Loading, model.state.value.phase)
            advanceUntilIdle()

            val state = model.state.value
            assertEquals(ConnectPhase.Ready, state.phase)
            assertEquals(request, state.request)
            assertEquals(emptySet(), state.chosenScopes)
            coVerify(exactly = 1) { claim(CODE) }
        }

    @Test
    fun theSameCodeReopeningKeepsItsStateInsteadOfClaimingAgain() =
        runTest {
            val model = model()
            model.onIntent(ConnectRequestIntent.Open(CODE))
            advanceUntilIdle()
            model.onIntent(ConnectRequestIntent.ToggleScope(OptionalScope.Personal, on = true))

            model.onIntent(ConnectRequestIntent.Open(CODE))
            advanceUntilIdle()

            assertEquals(setOf(OptionalScope.Personal), model.state.value.chosenScopes)
            coVerify(exactly = 1) { claim(CODE) }
        }

    @Test
    fun aNewCodeStartsOverFromNothing() =
        runTest {
            val model = model()
            model.onIntent(ConnectRequestIntent.Open(CODE))
            advanceUntilIdle()
            model.onIntent(ConnectRequestIntent.ToggleScope(OptionalScope.Personal, on = true))
            model.onIntent(ConnectRequestIntent.Approve)
            advanceUntilIdle()

            model.onIntent(ConnectRequestIntent.Open("another-synthetic-connect-code"))
            assertEquals(ConnectRequestUiState(code = "another-synthetic-connect-code"), model.state.value)
            advanceUntilIdle()

            assertEquals(ConnectPhase.Ready, model.state.value.phase)
            assertEquals(emptySet(), model.state.value.chosenScopes)
        }

    @Test
    fun eachClaimFailureLandsOnItsOwnScreen() =
        runTest {
            val cases = mapOf(
                ConnectRequestError.Expired to ConnectPhase.Expired,
                ConnectRequestError.ClaimedByAnother to ConnectPhase.ClaimedByAnother,
                ConnectRequestError.RateLimited to ConnectPhase.RateLimited,
                ConnectRequestError.Connection to ConnectPhase.Failed,
            )
            for ((error, phase) in cases) {
                claimed = Outcome.Err(error)
                val model = model()
                model.onIntent(ConnectRequestIntent.Open(CODE))
                advanceUntilIdle()
                assertEquals(phase, model.state.value.phase, "for $error")
            }
        }

    @Test
    fun retryClaimsAgainOnlyAfterAConnectionFailure() =
        runTest {
            claimed = Outcome.Err(ConnectRequestError.Expired)
            val expired = model()
            expired.onIntent(ConnectRequestIntent.Open(CODE))
            advanceUntilIdle()
            expired.onIntent(ConnectRequestIntent.Retry)
            advanceUntilIdle()
            assertEquals(ConnectPhase.Expired, expired.state.value.phase)
            coVerify(exactly = 1) { claim(CODE) }

            claimed = Outcome.Err(ConnectRequestError.Connection)
            val offline = model()
            offline.onIntent(ConnectRequestIntent.Open(CODE))
            advanceUntilIdle()
            claimed = Outcome.Ok(request)
            offline.onIntent(ConnectRequestIntent.Retry)
            advanceUntilIdle()
            assertEquals(ConnectPhase.Ready, offline.state.value.phase)
        }

    @Test
    fun approvingSendsTheScopesTheStudentLeftOn() =
        runTest {
            val model = readyModel()
            model.onIntent(ConnectRequestIntent.ToggleScope(OptionalScope.Materials, on = true))
            model.onIntent(ConnectRequestIntent.ToggleScope(OptionalScope.Personal, on = true))
            model.onIntent(ConnectRequestIntent.ToggleScope(OptionalScope.Materials, on = false))

            model.onIntent(ConnectRequestIntent.Approve)
            assertTrue(model.state.value.submitting)
            advanceUntilIdle()

            assertEquals(ConnectPhase.Approved, model.state.value.phase)
            assertFalse(model.state.value.submitting)
            coVerify(exactly = 1) { approve("request", setOf(OptionalScope.Personal)) }
        }

    @Test
    fun scopesCanNotChangeAndNothingSendsTwiceWhileASubmitIsInFlight() =
        runTest {
            val gate = CompletableDeferred<Outcome<Unit, ConnectRequestError>>()
            coEvery { approve(any(), any()) } coAnswers { gate.await() }
            val model = readyModel()

            model.onIntent(ConnectRequestIntent.Approve)
            runCurrent()
            model.onIntent(ConnectRequestIntent.ToggleScope(OptionalScope.Personal, on = true))
            model.onIntent(ConnectRequestIntent.Approve)
            model.onIntent(ConnectRequestIntent.Deny)
            gate.complete(Outcome.Ok(Unit))
            advanceUntilIdle()

            assertEquals(emptySet(), model.state.value.chosenScopes)
            coVerify(exactly = 1) { approve(any(), any()) }
            coVerify(exactly = 0) { deny(any()) }
        }

    @Test
    fun anApprovalTooLateForTheRequestShowsItExpired() =
        runTest {
            approved = Outcome.Err(ConnectRequestError.Expired)
            val model = readyModel()

            model.onIntent(ConnectRequestIntent.Approve)
            advanceUntilIdle()

            assertEquals(ConnectPhase.Expired, model.state.value.phase)
        }

    @Test
    fun anApprovalThatFailsToArriveKeepsTheRequestAndSaysSo() =
        runTest {
            approved = Outcome.Err(ConnectRequestError.Connection)
            val model = readyModel()
            model.onIntent(ConnectRequestIntent.ToggleScope(OptionalScope.Personal, on = true))
            val effects = mutableListOf<ConnectRequestEffect>()
            val collector = backgroundScope.launch(UnconfinedTestDispatcher(testScheduler)) {
                model.effects.toList(effects)
            }

            model.onIntent(ConnectRequestIntent.Approve)
            advanceUntilIdle()

            val state = model.state.value
            assertEquals(ConnectPhase.Ready, state.phase)
            assertFalse(state.submitting)
            assertEquals(setOf(OptionalScope.Personal), state.chosenScopes)
            assertEquals(listOf<ConnectRequestEffect>(ConnectRequestEffect.ApproveFailed), effects)
            collector.cancel()
        }

    @Test
    fun aDenialThatFailsToArriveKeepsTheRequestAndSaysItWasTheDenial() =
        runTest {
            denied = Outcome.Err(ConnectRequestError.RateLimited)
            val model = readyModel()
            val effects = mutableListOf<ConnectRequestEffect>()
            val collector = backgroundScope.launch(UnconfinedTestDispatcher(testScheduler)) {
                model.effects.toList(effects)
            }

            model.onIntent(ConnectRequestIntent.Deny)
            advanceUntilIdle()

            assertEquals(ConnectPhase.Ready, model.state.value.phase)
            assertEquals(listOf<ConnectRequestEffect>(ConnectRequestEffect.DenyFailed), effects)
            collector.cancel()
        }

    @Test
    fun anotherAccountTakingTheRequestBeforeTheAnswerShowsItTaken() =
        runTest {
            denied = Outcome.Err(ConnectRequestError.ClaimedByAnother)
            val model = readyModel()

            model.onIntent(ConnectRequestIntent.Deny)
            advanceUntilIdle()

            assertEquals(ConnectPhase.ClaimedByAnother, model.state.value.phase)
        }

    @Test
    fun denyingEndsTheRequest() =
        runTest {
            val model = readyModel()

            model.onIntent(ConnectRequestIntent.Deny)
            advanceUntilIdle()

            assertEquals(ConnectPhase.Denied, model.state.value.phase)
            coVerify(exactly = 1) { deny("request") }
            coVerify(exactly = 0) { approve(any(), any()) }
        }

    private fun TestScope.readyModel(): ConnectRequestViewModel {
        val model = model()
        model.onIntent(ConnectRequestIntent.Open(CODE))
        advanceUntilIdle()
        assertEquals(ConnectPhase.Ready, model.state.value.phase)
        return model
    }

    private fun model() = ConnectRequestViewModel(claim, approve, deny)

    private companion object {
        const val CODE = "synthetic-connect-code-not-for-real-use-001"
    }
}
