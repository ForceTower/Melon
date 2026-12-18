package dev.forcetower.unes.ui.feature.assistants

import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.assistants.domain.model.ConnectedApp
import dev.forcetower.melon.feature.assistants.domain.model.ConnectedAppsError
import dev.forcetower.melon.feature.assistants.domain.usecase.DisconnectConnectedAppUseCase
import dev.forcetower.melon.feature.assistants.domain.usecase.ListConnectedAppsUseCase
import dev.forcetower.unes.remote.FeatureGates
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.every
import io.mockk.mockk
import io.mockk.unmockkAll
import java.time.LocalDate
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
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
import kotlinx.datetime.TimeZone

@OptIn(ExperimentalCoroutinesApi::class)
internal class AssistantsViewModelTest {
    private val listConnectedApps = mockk<ListConnectedAppsUseCase>()
    private val disconnectConnectedApp = mockk<DisconnectConnectedAppUseCase>()
    private val now = Instant.parse("2026-10-02T13:00:00Z")
    private val claude = app(
        id = "claude",
        name = "Claude",
        scopes = listOf("student:read", "materials:write", "profile:write", "personal:write"),
        lastRefreshedAt = Instant.parse("2026-10-02T11:02:10Z"),
    )
    private val chatGpt = app(id = "chatgpt", name = "ChatGPT", scopes = listOf("student:read"))
    private var listed: Outcome<List<ConnectedApp>, ConnectedAppsError> = Outcome.Ok(listOf(claude, chatGpt))
    private val gates = MutableStateFlow(FeatureGates())

    @BeforeTest
    fun setup() {
        Dispatchers.setMain(StandardTestDispatcher())
        coEvery { listConnectedApps() } answers { listed }
        coEvery { disconnectConnectedApp(any()) } returns Outcome.Ok(Unit)
    }

    @AfterTest
    fun tearDown() {
        unmockkAll()
        Dispatchers.resetMain()
    }

    @Test
    fun connectionsLoadWithTheirPermissionCountsAndLastUse() =
        runTest {
            val model = model()
            assertTrue(model.state.value.loading)
            advanceUntilIdle()

            val state = model.state.value
            assertFalse(state.loading)
            assertFalse(state.loadError)
            assertEquals(now, state.checkedAt)
            val connectedOn = LocalDate.of(2026, 10, 1)
            assertEquals(
                listOf(
                    ConnectedAssistant("claude", "Claude", 3, connectedOn, true, Instant.parse("2026-10-02T11:02:10Z")),
                    ConnectedAssistant("chatgpt", "ChatGPT", 0, connectedOn, true, null),
                ),
                state.assistants,
            )
        }

    // 02:30Z on January 1 is still December 31 in Bahia, where the student is.
    @Test
    fun theConnectionDayFollowsTheStudentsTimeZoneAndKnowsAnOlderYear() =
        runTest {
            listed = Outcome.Ok(listOf(chatGpt.copy(connectedAt = Instant.parse("2026-01-01T02:30:00Z"))))
            val model = model()
            advanceUntilIdle()

            val assistant = model.state.value.assistants.single()
            assertEquals(LocalDate.of(2025, 12, 31), assistant.connectedOn)
            assertFalse(assistant.connectedThisYear)
        }

    @Test
    fun anAccountWithNothingConnectedIsEmptyNotAnError() =
        runTest {
            listed = Outcome.Ok(emptyList())
            val model = model()
            advanceUntilIdle()

            assertFalse(model.state.value.loading)
            assertFalse(model.state.value.loadError)
            assertFalse(model.state.value.hasConnections)
        }

    @Test
    fun aFailedLoadOffersARetryThatRecovers() =
        runTest {
            listed = Outcome.Err(ConnectedAppsError.Connection)
            val model = model()
            advanceUntilIdle()
            assertTrue(model.state.value.loadError)
            assertFalse(model.state.value.loading)

            listed = Outcome.Ok(listOf(claude))
            model.onIntent(AssistantsIntent.Load)
            assertTrue(model.state.value.loading)
            assertFalse(model.state.value.loadError)
            advanceUntilIdle()

            assertFalse(model.state.value.loadError)
            assertEquals(listOf("claude"), model.state.value.assistants.map { it.id })
        }

    @Test
    fun aQuietRefreshThatFailsKeepsTheListOnScreen() =
        runTest {
            val model = model()
            advanceUntilIdle()

            listed = Outcome.Err(ConnectedAppsError.Connection)
            model.onIntent(AssistantsIntent.Refresh)
            advanceUntilIdle()

            assertFalse(model.state.value.loadError)
            assertEquals(listOf("claude", "chatgpt"), model.state.value.assistants.map { it.id })
        }

    @Test
    fun aRefreshWhileTheFirstLoadIsStillRunningAsksTheServerOnlyOnce() =
        runTest {
            val model = model()
            model.onIntent(AssistantsIntent.Refresh)
            advanceUntilIdle()

            coVerify(exactly = 1) { listConnectedApps() }
        }

    @Test
    fun aConfirmedDisconnectRemovesTheRowAndLocksItWhileInFlight() =
        runTest {
            val answer = CompletableDeferred<Outcome<Unit, ConnectedAppsError>>()
            coEvery { disconnectConnectedApp("chatgpt") } coAnswers { answer.await() }
            val model = model()
            val effects = effectsOf(model)
            advanceUntilIdle()

            model.onIntent(AssistantsIntent.RequestDisconnect("chatgpt"))
            assertEquals("ChatGPT", model.state.value.confirmTarget?.name)
            coVerify(exactly = 0) { disconnectConnectedApp(any()) }

            model.onIntent(AssistantsIntent.ConfirmDisconnect)
            runCurrent()
            assertNull(model.state.value.confirmTarget)
            assertEquals(setOf("chatgpt"), model.state.value.disconnectingIds)

            model.onIntent(AssistantsIntent.RequestDisconnect("chatgpt"))
            assertNull(model.state.value.confirmTarget)

            answer.complete(Outcome.Ok(Unit))
            advanceUntilIdle()

            assertEquals(listOf("claude"), model.state.value.assistants.map { it.id })
            assertEquals(emptySet(), model.state.value.disconnectingIds)
            assertEquals(emptyList(), effects)
            coVerify(exactly = 1) { disconnectConnectedApp("chatgpt") }
        }

    @Test
    fun aConnectionTheServerNoLongerHasIsRemovedLikeASuccess() =
        runTest {
            coEvery { disconnectConnectedApp("chatgpt") } returns Outcome.Err(ConnectedAppsError.NotFound)
            val model = model()
            val effects = effectsOf(model)
            advanceUntilIdle()

            model.onIntent(AssistantsIntent.RequestDisconnect("chatgpt"))
            model.onIntent(AssistantsIntent.ConfirmDisconnect)
            advanceUntilIdle()

            assertEquals(listOf("claude"), model.state.value.assistants.map { it.id })
            assertEquals(emptyList(), effects)
        }

    @Test
    fun aFailedDisconnectKeepsTheRowUnlocksItAndTellsTheStudent() =
        runTest {
            coEvery { disconnectConnectedApp("chatgpt") } returns Outcome.Err(ConnectedAppsError.Connection)
            val model = model()
            val effects = effectsOf(model)
            advanceUntilIdle()

            model.onIntent(AssistantsIntent.RequestDisconnect("chatgpt"))
            model.onIntent(AssistantsIntent.ConfirmDisconnect)
            advanceUntilIdle()

            assertEquals(listOf("claude", "chatgpt"), model.state.value.assistants.map { it.id })
            assertEquals(emptySet(), model.state.value.disconnectingIds)
            assertEquals(listOf<AssistantsEffect>(AssistantsEffect.DisconnectFailed), effects)

            model.onIntent(AssistantsIntent.RequestDisconnect("chatgpt"))
            assertEquals("ChatGPT", model.state.value.confirmTarget?.name)
        }

    @Test
    fun cancellingTheConfirmationSendsNothing() =
        runTest {
            val model = model()
            advanceUntilIdle()

            model.onIntent(AssistantsIntent.RequestDisconnect("claude"))
            model.onIntent(AssistantsIntent.CancelDisconnect)
            model.onIntent(AssistantsIntent.ConfirmDisconnect)
            advanceUntilIdle()

            assertNull(model.state.value.confirmTarget)
            assertEquals(listOf("claude", "chatgpt"), model.state.value.assistants.map { it.id })
            coVerify(exactly = 0) { disconnectConnectedApp(any()) }
        }

    @Test
    fun aListRequestedBeforeTheDisconnectFinishedCannotBringTheRowBack() =
        runTest {
            val staleList = CompletableDeferred<Outcome<List<ConnectedApp>, ConnectedAppsError>>()
            val model = model()
            advanceUntilIdle()

            coEvery { listConnectedApps() } coAnswers { staleList.await() }
            model.onIntent(AssistantsIntent.Refresh)
            model.onIntent(AssistantsIntent.RequestDisconnect("chatgpt"))
            model.onIntent(AssistantsIntent.ConfirmDisconnect)
            advanceUntilIdle()
            staleList.complete(Outcome.Ok(listOf(claude, chatGpt)))
            advanceUntilIdle()

            assertEquals(listOf("claude"), model.state.value.assistants.map { it.id })
        }

    @Test
    fun choosingAnAssistantSwitchesTheStepsShown() =
        runTest {
            val model = model()
            assertEquals(AssistantGuide.Claude, model.state.value.guide)

            model.onIntent(AssistantsIntent.SelectGuide(AssistantGuide.Gemini))

            assertEquals(AssistantGuide.Gemini, model.state.value.guide)
        }

    @Test
    fun theScannerShowsOnlyWhileItsGateIsOpen() =
        runTest {
            val model = model()
            runCurrent()
            assertFalse(model.state.value.canScan)

            gates.value = FeatureGates(qrConnect = true)
            runCurrent()
            assertTrue(model.state.value.canScan)

            gates.value = FeatureGates()
            runCurrent()
            assertFalse(model.state.value.canScan)
        }

    @Test
    fun aScannedSignInCodeOpensItsRequestAndAnyOtherQrIsTurnedAway() =
        runTest {
            val model = model()
            val effects = effectsOf(model)

            model.onIntent(AssistantsIntent.Scanned("https://unes.forcetower.dev/oauth/connect/$CODE"))
            model.onIntent(AssistantsIntent.Scanned("https://example.invalid/oauth/connect/$CODE"))
            model.onIntent(AssistantsIntent.Scanned("WIFI:S:rede;T:WPA;P:senha;;"))
            advanceUntilIdle()

            assertEquals(
                listOf(
                    AssistantsEffect.OpenConnectRequest(CODE),
                    AssistantsEffect.ScanNotOurs,
                    AssistantsEffect.ScanNotOurs,
                ),
                effects,
            )
        }

    private fun TestScope.effectsOf(model: AssistantsViewModel): List<AssistantsEffect> {
        val effects = mutableListOf<AssistantsEffect>()
        backgroundScope.launch(UnconfinedTestDispatcher(testScheduler)) { model.effects.toList(effects) }
        return effects
    }

    private fun model() =
        AssistantsViewModel(
            listConnectedApps = listConnectedApps,
            disconnectConnectedApp = disconnectConnectedApp,
            clock = AppClock(
                clock = object : Clock {
                    override fun now() = now
                },
                fixedTimeZone = TimeZone.of("America/Bahia"),
            ),
            featureFlags = mockk { every { gates } returns this@AssistantsViewModelTest.gates },
        )

    private fun app(
        id: String,
        name: String,
        scopes: List<String>,
        lastRefreshedAt: Instant? = null,
    ) = ConnectedApp(
        id = id,
        name = name,
        connectedAt = Instant.parse("2026-10-01T19:51:33.965Z"),
        lastRefreshedAt = lastRefreshedAt,
        scopes = scopes,
    )

    private companion object {
        const val CODE = "synthetic-connect-code-not-for-real-use-001"
    }
}
