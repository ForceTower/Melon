package dev.forcetower.unes.ui.feature.splash

import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.core.session.domain.model.AuthState
import dev.forcetower.melon.core.session.domain.model.User
import dev.forcetower.unes.restore.RestoreKeyManager
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.mockk
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.awaitCancellation
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceTimeBy
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain

@OptIn(ExperimentalCoroutinesApi::class)
internal class SplashViewModelTest {
    private val restoreKeys = mockk<RestoreKeyManager>(relaxed = true)

    @BeforeTest
    fun setup() {
        Dispatchers.setMain(StandardTestDispatcher())
    }

    @AfterTest
    fun tearDown() {
        Dispatchers.resetMain()
    }

    @Test
    fun aLoggedOutUserWaitsOutTheHoldBeforeOnboarding() =
        runTest {
            val vm = SplashViewModel(sessionStore(AuthState.Unauthenticated), restoreKeys)

            advanceTimeBy(SplashHoldMillis - 1)
            assertEquals(SplashState.Holding, vm.state.value)
            advanceTimeBy(1)
            runCurrent()

            assertEquals(SplashState.GoOnboarding, vm.state.value)
        }

    @Test
    fun aRecreatedSplashStillSendsALoggedOutUserToOnboarding() =
        runTest {
            val vm = SplashViewModel(sessionStore(AuthState.Unauthenticated), restoreKeys)

            val firstScreen = backgroundScope.launch { vm.state.collect { } }
            advanceTimeBy(200)
            firstScreen.cancel()
            advanceTimeBy(SplashHoldMillis)

            assertEquals(SplashState.GoOnboarding, vm.state.value)
        }

    @Test
    fun aReturningUserGoesHomeWithoutTheHoldOrARestoreAttempt() =
        runTest {
            val vm = SplashViewModel(sessionStore(AuthState.Authenticated(mockk())), restoreKeys)

            runCurrent()

            assertEquals(SplashState.GoHome, vm.state.value)
            coVerify(exactly = 0) { restoreKeys.restoreSession() }
        }

    @Test
    fun aRestoredUserGoesToTheInitialSyncAsSoonAsTheSessionIsSaved() =
        runTest {
            coEvery { restoreKeys.restoreSession() } coAnswers { delay(800) }
            val vm = SplashViewModel(
                sessionStore(AuthState.Unauthenticated, AuthState.Authenticated(User("user-1", "Ana Souza", null))),
                restoreKeys,
            )

            advanceTimeBy(800)
            runCurrent()

            assertEquals(SplashState.GoSync(firstName = "Ana"), vm.state.value)
        }

    @Test
    fun aRestoreAttemptThatHangsGivesUpAndOnboards() =
        runTest {
            coEvery { restoreKeys.restoreSession() } coAnswers { awaitCancellation() }
            val vm = SplashViewModel(sessionStore(AuthState.Unauthenticated), restoreKeys)

            advanceTimeBy(SplashRestoreTimeoutMillis - 1)
            assertEquals(SplashState.Holding, vm.state.value)
            advanceTimeBy(1)
            runCurrent()

            assertEquals(SplashState.GoOnboarding, vm.state.value)
        }

    @Test
    fun aSessionSavedAsTheRestoreTimesOutStillGoesToTheInitialSync() =
        runTest {
            coEvery { restoreKeys.restoreSession() } coAnswers { awaitCancellation() }
            val vm = SplashViewModel(
                sessionStore(AuthState.Unauthenticated, AuthState.Authenticated(User("user-1", "Ana Souza", null))),
                restoreKeys,
            )

            advanceTimeBy(SplashRestoreTimeoutMillis)
            runCurrent()

            assertEquals(SplashState.GoSync(firstName = "Ana"), vm.state.value)
        }

    private fun sessionStore(vararg authStates: AuthState): SessionStore =
        mockk {
            coEvery { currentAuthState() } returnsMany authStates.toList()
        }
}
