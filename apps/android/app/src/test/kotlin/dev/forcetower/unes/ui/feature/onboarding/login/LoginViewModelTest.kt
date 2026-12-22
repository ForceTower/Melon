package dev.forcetower.unes.ui.feature.onboarding.login

import dev.forcetower.melon.core.analytics.NoOpAnalytics
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.auth.domain.model.LoginError
import dev.forcetower.melon.feature.auth.domain.usecase.LoginUseCase
import dev.forcetower.unes.R
import io.mockk.coEvery
import io.mockk.mockk
import io.mockk.unmockkAll
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain

@OptIn(ExperimentalCoroutinesApi::class)
internal class LoginViewModelTest {
    private val login = mockk<LoginUseCase>()

    @BeforeTest
    fun setup() {
        Dispatchers.setMain(StandardTestDispatcher())
    }

    @AfterTest
    fun tearDown() {
        unmockkAll()
        Dispatchers.resetMain()
    }

    @Test
    fun aServerErrorShowsTheServersOwnMessage() =
        runTest {
            val model = failingWith(LoginError.Server("O portal está em manutenção."))
            advanceUntilIdle()

            assertEquals(R.string.onboarding_login_error_server, model.state.value.errorRes)
            assertEquals("O portal está em manutenção.", model.state.value.errorArg)
        }

    // The server string is a bare "%1$s", so without a message it would show up as is.
    @Test
    fun aServerErrorWithoutAMessageFallsBackToTheGenericText() =
        runTest {
            for (message in listOf(null, "", " ")) {
                val model = failingWith(LoginError.Server(message))
                advanceUntilIdle()

                assertEquals(R.string.onboarding_login_error_unexpected, model.state.value.errorRes)
                assertNull(model.state.value.errorArg)
            }
        }

    private fun failingWith(error: LoginError): LoginViewModel {
        coEvery { login(any(), any()) } returns Outcome.Err(error)
        return LoginViewModel(
            loginUseCase = login,
            beginPasskeyLogin = mockk(),
            completePasskeyLogin = mockk(),
            passkeyClient = mockk(),
            analytics = NoOpAnalytics,
        ).apply {
            onIntent(LoginIntent.UsernameChanged("mariana.nogueira"))
            onIntent(LoginIntent.PasswordChanged("secret"))
            onIntent(LoginIntent.Submit)
        }
    }
}
