package dev.forcetower.unes.ui.navigation

import android.widget.Toast
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.lifecycle.viewmodel.navigation3.rememberViewModelStoreNavEntryDecorator
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.runtime.rememberNavBackStack
import androidx.navigation3.runtime.rememberSaveableStateHolderNavEntryDecorator
import androidx.navigation3.ui.NavDisplay
import dev.forcetower.unes.R
import dev.forcetower.unes.ui.feature.connected.ConnectedScreen
import dev.forcetower.unes.ui.feature.foliorunner.FolioRunnerScreen
import dev.forcetower.unes.ui.feature.onboarding.components.SystemBarIconsEffect
import dev.forcetower.unes.ui.feature.onboarding.intro.IntroCarouselScreen
import dev.forcetower.unes.ui.feature.onboarding.login.LoginScreen
import dev.forcetower.unes.ui.feature.onboarding.ready.ReadyScreen
import dev.forcetower.unes.ui.feature.onboarding.sync.SyncScreen
import dev.forcetower.unes.ui.feature.onboarding.welcome.WelcomeScreen
import dev.forcetower.unes.ui.feature.retrospective.RetrospectiveScreen
import dev.forcetower.unes.ui.feature.splash.SplashScreen

@Composable
internal fun AppNavHost() {
    val backStack = rememberNavBackStack(AppRoute.Splash)
    val context = LocalContext.current
    val authFailedToast = stringResource(R.string.onboarding_sync_auth_failed)

    fun replace(route: AppRoute) {
        backStack.clear()
        backStack.add(route)
    }

    // Same root floor as `ConnectedNavigator.goBack` — `NavDisplay` requires a
    // non-empty stack, and the screens' own back chevrons pop without the
    // guard the system back handler has.
    fun goBack() {
        if (backStack.size > 1) backStack.removeAt(backStack.lastIndex)
    }

    // Splash/Welcome/Sync and the Retrospectiva are always-dark.
    val top = backStack.lastOrNull()
    SystemBarIconsEffect(
        darkChrome = top is AppRoute.Splash ||
            top is AppRoute.Welcome ||
            top is AppRoute.Sync ||
            top is AppRoute.Retrospective,
    )

    NavDisplay(
        backStack = backStack,
        onBack = { goBack() },
        // Scope ViewModels to each NavEntry (cleared on pop/replace). Without
        // this, hiltViewModel() falls back to the Activity store and a second
        // login reuses the finished SyncViewModel, wedging onboarding at 100%.
        entryDecorators = listOf(
            rememberSaveableStateHolderNavEntryDecorator(),
            rememberViewModelStoreNavEntryDecorator(),
        ),
        transitionSpec = { iosPush() },
        popTransitionSpec = { iosPop() },
        predictivePopTransitionSpec = { _ -> iosPop() },
        entryProvider = entryProvider {
            entry<AppRoute.Splash> {
                SplashScreen(
                    onGoHome = { replace(AppRoute.Connected) },
                    onGoOnboarding = { replace(AppRoute.Welcome) },
                    onGoSync = { firstName -> replace(AppRoute.Sync(firstName = firstName)) },
                )
            }
            entry<AppRoute.Welcome> {
                WelcomeScreen(
                    onNext = { backStack.add(AppRoute.Intro) },
                    onLogin = { backStack.add(AppRoute.Login) },
                )
            }
            entry<AppRoute.Intro> {
                IntroCarouselScreen(
                    onDone = { backStack.add(AppRoute.Login) },
                    onBack = { goBack() },
                )
            }
            entry<AppRoute.Login> {
                LoginScreen(
                    onSubmit = { firstName -> replace(AppRoute.Sync(firstName = firstName)) },
                    onBack = { goBack() },
                )
            }
            entry<AppRoute.Sync> { route ->
                SyncScreen(
                    firstName = route.firstName,
                    onDone = { replace(AppRoute.Ready(firstName = route.firstName)) },
                    onAuthFailed = {
                        Toast.makeText(context, authFailedToast, Toast.LENGTH_LONG).show()
                        replace(AppRoute.Welcome)
                    },
                )
            }
            entry<AppRoute.Ready> { route ->
                ReadyScreen(
                    firstName = route.firstName,
                    onEnter = { replace(AppRoute.Connected) },
                )
            }
            entry<AppRoute.Connected> {
                ConnectedScreen(
                    onLoggedOut = { replace(AppRoute.Welcome) },
                    onOpenFolioRunner = { backStack.add(AppRoute.FolioRunner) },
                    onOpenRetrospective = { code -> backStack.add(AppRoute.Retrospective(code)) },
                )
            }
            entry<AppRoute.FolioRunner> {
                FolioRunnerScreen(onClose = { goBack() })
            }
            entry<AppRoute.Retrospective> { route ->
                RetrospectiveScreen(semesterCode = route.semesterCode, onClose = { goBack() })
            }
        },
    )
}
