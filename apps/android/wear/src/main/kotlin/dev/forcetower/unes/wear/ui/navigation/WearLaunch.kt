package dev.forcetower.unes.wear.ui.navigation

import android.content.Context
import android.content.Intent
import dev.forcetower.unes.wear.MainActivity

// Hoje stays underneath, so swiping back from a deep screen never leaves the app.
internal sealed interface WearLaunch {
    data object Today : WearLaunch

    data object Week : WearLaunch

    data object Messages : WearLaunch

    data class Message(
        val messageId: String,
    ) : WearLaunch

    data class Discipline(
        val offerId: String,
    ) : WearLaunch

    val backStack: List<WearRoute>
        get() = when (this) {
            Today -> listOf(WearRoute.Today)
            Week -> listOf(WearRoute.Today, WearRoute.Week)
            Messages -> listOf(WearRoute.Today, WearRoute.Messages)
            is Message -> listOf(WearRoute.Today, WearRoute.Messages, WearRoute.Message(messageId))
            is Discipline -> listOf(WearRoute.Today, WearRoute.Discipline(offerId))
        }

    val destination: String
        get() = when (this) {
            Today -> TODAY
            Week -> WEEK
            Messages -> MESSAGES
            is Message -> MESSAGE
            is Discipline -> DISCIPLINE
        }

    val argument: String?
        get() = when (this) {
            is Message -> messageId
            is Discipline -> offerId
            else -> null
        }

    fun intent(context: Context): Intent =
        Intent(context, MainActivity::class.java)
            .setAction(Intent.ACTION_VIEW)
            .putExtra(EXTRA_DESTINATION, destination)
            .putExtra(EXTRA_ARGUMENT, argument)

    companion object {
        const val EXTRA_DESTINATION = "dev.forcetower.unes.wear.extra.DESTINATION"
        const val EXTRA_ARGUMENT = "dev.forcetower.unes.wear.extra.ARGUMENT"

        private const val TODAY = "today"
        private const val WEEK = "week"
        private const val MESSAGES = "messages"
        private const val MESSAGE = "message"
        private const val DISCIPLINE = "discipline"

        // Null for a plain launcher open, which keeps whatever the app was showing.
        fun from(intent: Intent?): WearLaunch? =
            parse(intent?.getStringExtra(EXTRA_DESTINATION), intent?.getStringExtra(EXTRA_ARGUMENT))

        fun parse(
            destination: String?,
            argument: String?,
        ): WearLaunch? =
            when (destination) {
                TODAY -> Today
                WEEK -> Week
                MESSAGES -> Messages
                MESSAGE -> argument?.takeIf(String::isNotBlank)?.let(::Message) ?: Messages
                DISCIPLINE -> argument?.takeIf(String::isNotBlank)?.let(::Discipline) ?: Today
                else -> null
            }
    }
}
