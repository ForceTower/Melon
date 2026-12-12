package dev.forcetower.unes.wear.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.navigation3.rememberViewModelStoreNavEntryDecorator
import androidx.navigation3.runtime.NavKey
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.runtime.rememberNavBackStack
import androidx.navigation3.runtime.rememberSaveableStateHolderNavEntryDecorator
import androidx.navigation3.ui.NavDisplay
import androidx.wear.compose.material3.AppScaffold
import androidx.wear.compose.navigation3.rememberSwipeDismissableSceneStrategy
import dev.forcetower.unes.wear.ui.feature.day.DayScreen
import dev.forcetower.unes.wear.ui.feature.discipline.DisciplineScreen
import dev.forcetower.unes.wear.ui.feature.impact.ImpactScreen
import dev.forcetower.unes.wear.ui.feature.message.MessageScreen
import dev.forcetower.unes.wear.ui.feature.messages.MessagesScreen
import dev.forcetower.unes.wear.ui.feature.today.TodayScreen
import dev.forcetower.unes.wear.ui.feature.week.WeekScreen

@Composable
internal fun WearNavHost(
    launch: WearLaunch?,
    onLaunchConsumed: () -> Unit,
    onSignedIn: () -> Unit,
) {
    val backStack = rememberNavBackStack(WearRoute.Today)
    val appViewModel: WearAppViewModel = hiltViewModel()
    val signedIn by appViewModel.signedIn.collectAsStateWithLifecycle()

    fun goBack() {
        if (backStack.size > 1) backStack.removeAt(backStack.lastIndex)
    }

    LaunchedEffect(launch) {
        if (launch == null) return@LaunchedEffect
        backStack.clear()
        backStack.addAll(launch.backStack)
        onLaunchConsumed()
    }

    LaunchedEffect(signedIn) {
        when (signedIn) {
            true -> onSignedIn()
            // Whatever was on the stack belongs to an account that is gone.
            false -> if (backStack.size > 1) {
                backStack.clear()
                backStack.add(WearRoute.Today)
            }
            null -> Unit
        }
    }

    AppScaffold {
        NavDisplay(
            backStack = backStack,
            onBack = { goBack() },
            entryDecorators = listOf(
                rememberSaveableStateHolderNavEntryDecorator(),
                rememberViewModelStoreNavEntryDecorator(),
            ),
            sceneStrategies = listOf(rememberSwipeDismissableSceneStrategy<NavKey>()),
            entryProvider = entryProvider {
                entry<WearRoute.Today> {
                    TodayScreen(
                        onOpenDiscipline = { offerId -> backStack.add(WearRoute.Discipline(offerId)) },
                        onOpenMessages = { backStack.add(WearRoute.Messages) },
                        onOpenWeek = { backStack.add(WearRoute.Week) },
                        onOpenImpact = { backStack.add(WearRoute.Impact) },
                    )
                }
                entry<WearRoute.Impact> { ImpactScreen() }
                entry<WearRoute.Week> {
                    WeekScreen(onOpenDay = { dateIso -> backStack.add(WearRoute.Day(dateIso)) })
                }
                entry<WearRoute.Day> { route ->
                    DayScreen(
                        dateIso = route.dateIso,
                        onOpenDiscipline = { offerId -> backStack.add(WearRoute.Discipline(offerId)) },
                    )
                }
                entry<WearRoute.Discipline> { route ->
                    DisciplineScreen(offerId = route.offerId)
                }
                entry<WearRoute.Messages> {
                    MessagesScreen(onOpenMessage = { id -> backStack.add(WearRoute.Message(id)) })
                }
                entry<WearRoute.Message> { route ->
                    MessageScreen(messageId = route.messageId, onMissing = { goBack() })
                }
            },
        )
    }
}
