package dev.forcetower.unes.wear.ui.navigation

import androidx.navigation3.runtime.NavKey
import kotlinx.serialization.Serializable

internal sealed interface WearRoute : NavKey {
    @Serializable data object Today : WearRoute

    @Serializable data object Week : WearRoute

    @Serializable data class Day(
        val dateIso: String,
    ) : WearRoute

    @Serializable data class Discipline(
        val offerId: String,
    ) : WearRoute

    @Serializable data object Messages : WearRoute

    @Serializable data class Message(
        val messageId: String,
    ) : WearRoute

    @Serializable data object Impact : WearRoute
}
