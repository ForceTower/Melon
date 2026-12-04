package dev.forcetower.unes.ui.navigation

import androidx.navigation3.runtime.NavKey
import kotlinx.serialization.Serializable

internal sealed interface AppRoute : NavKey {
    @Serializable data object Splash : AppRoute
    @Serializable data object Welcome : AppRoute
    @Serializable data object Intro : AppRoute
    @Serializable data object Login : AppRoute
    @Serializable data class Sync(
        val firstName: String,
    ) : AppRoute
    @Serializable data class Ready(
        val firstName: String,
    ) : AppRoute
    @Serializable data object Connected : AppRoute
    @Serializable data object FolioRunner : AppRoute
}
