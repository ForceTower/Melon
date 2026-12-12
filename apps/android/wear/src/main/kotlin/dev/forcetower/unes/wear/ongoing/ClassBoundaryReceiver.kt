package dev.forcetower.unes.wear.ongoing

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import dev.forcetower.unes.wear.surfaces.watchSurfaces
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

internal class ClassBoundaryReceiver : BroadcastReceiver() {
    override fun onReceive(
        context: Context,
        intent: Intent,
    ) {
        if (intent.action !in ACTIONS) return
        val entryPoint = context.watchSurfaces
        val pending = goAsync()
        entryPoint.applicationScope().launch {
            try {
                withTimeoutOrNull(REFRESH_BUDGET) { entryPoint.surfaces().refresh() }
            } finally {
                pending.finish()
            }
        }
    }

    companion object {
        const val ACTION_CLASS_BOUNDARY = "dev.forcetower.unes.wear.action.CLASS_BOUNDARY"

        private val ACTIONS = setOf(
            ACTION_CLASS_BOUNDARY,
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED,
        )

        // A receiver is killed past ten seconds of work.
        private val REFRESH_BUDGET = 8.seconds
    }
}
