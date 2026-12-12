package dev.forcetower.unes.appicon

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.core.session.domain.model.AuthState
import dev.forcetower.melon.core.session.domain.model.User
import dev.forcetower.melon.feature.settings.domain.model.AppIconUnlocks
import dev.forcetower.melon.feature.settings.domain.repository.SettingsError
import dev.forcetower.melon.feature.settings.domain.usecase.ObserveAppIconUnlocksUseCase
import dev.forcetower.melon.feature.settings.domain.usecase.SyncAppIconUnlocksUseCase
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.every
import io.mockk.mockk
import io.mockk.unmockkAll
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest

@OptIn(ExperimentalCoroutinesApi::class)
internal class AppIconUnlockSyncTest {
    private val signedIn = AuthState.Authenticated(User(id = "user-1", name = "Estudante Exemplo", imageUrl = null))
    private val found = AppIconUnlocks(unlocked = setOf("NowShip"), unsynced = setOf("NowShip"))
    private val auth = MutableStateFlow<AuthState>(AuthState.Unauthenticated)
    private val unlocks = MutableStateFlow(AppIconUnlocks())
    private val sessionStore = mockk<SessionStore>()
    private val observeUnlocks = mockk<ObserveAppIconUnlocksUseCase>()
    private val syncUnlocks = mockk<SyncAppIconUnlocksUseCase>()

    @BeforeTest
    fun setup() {
        every { sessionStore.authState } returns auth
        every { observeUnlocks() } returns unlocks
        coEvery { syncUnlocks() } returns Outcome.Ok(Unit)
    }

    @AfterTest
    fun tearDown() {
        unmockkAll()
    }

    @Test
    fun aFindMadeWhileSignedInIsSentAtOnce() =
        runTest {
            auth.value = signedIn
            start()
            coVerify(exactly = 0) { syncUnlocks() }

            unlocks.value = found
            runCurrent()

            coVerify(exactly = 1) { syncUnlocks() }
        }

    @Test
    fun aFindMadeWhileSignedOutWaitsForTheSignIn() =
        runTest {
            unlocks.value = found
            start()
            coVerify(exactly = 0) { syncUnlocks() }

            auth.value = signedIn
            runCurrent()

            coVerify(exactly = 1) { syncUnlocks() }
        }

    @Test
    fun aFailedSendIsNotRepeatedUntilTheNextAppStart() =
        runTest {
            coEvery { syncUnlocks() } returns Outcome.Err(SettingsError.NoConnection)
            auth.value = signedIn
            unlocks.value = found
            start()
            coVerify(exactly = 1) { syncUnlocks() }

            start()

            coVerify(exactly = 2) { syncUnlocks() }
        }

    @Test
    fun aServerThatHasEverythingIsLeftAlone() =
        runTest {
            auth.value = signedIn
            unlocks.value = AppIconUnlocks(unlocked = setOf("NowShip"))
            start()

            coVerify(exactly = 0) { syncUnlocks() }
        }

    private fun TestScope.start() {
        AppIconUnlockSync(observeUnlocks, syncUnlocks, sessionStore, backgroundScope, Logger).start()
        runCurrent()
    }
}
