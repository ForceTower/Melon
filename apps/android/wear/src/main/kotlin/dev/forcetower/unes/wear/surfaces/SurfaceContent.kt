package dev.forcetower.unes.wear.surfaces

import android.app.PendingIntent
import android.content.Context
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.ui.feature.today.TodayHero
import dev.forcetower.unes.wear.ui.navigation.WearLaunch
import java.util.Objects

internal fun WearLaunch.pendingIntent(context: Context): PendingIntent =
    PendingIntent.getActivity(
        context,
        // Launch intents differ only in their extras, which don't tell two PendingIntents apart.
        Objects.hash(destination, argument),
        intent(context),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

// "19:00 · PA 204", or "até 20:40 · PA 204" while the class runs.
internal fun TodayHero.scheduleLine(context: Context): String {
    val time = endTime?.takeIf { happeningNow }?.let { context.getString(R.string.surface_class_until, it) }
        ?: startTime
    return room?.let { context.getString(R.string.class_time_room, time, it) } ?: time
}

internal enum class CountdownUnit { Minutes, Hours, Days }

internal data class Countdown(
    val amount: Int,
    val unit: CountdownUnit,
)

private const val MINUTES_IN_HOUR = 60
private const val MINUTES_IN_DAY = 24 * MINUTES_IN_HOUR

// Rounded down to its largest unit, as the hero in Hoje counts.
internal fun TodayHero.countdown(): Countdown? =
    minutes?.let {
        when {
            it < MINUTES_IN_HOUR -> Countdown(it, CountdownUnit.Minutes)
            it < MINUTES_IN_DAY -> Countdown(it / MINUTES_IN_HOUR, CountdownUnit.Hours)
            else -> Countdown(it / MINUTES_IN_DAY, CountdownUnit.Days)
        }
    }

internal fun Countdown.unitLabel(context: Context): String =
    context.getString(
        when (unit) {
            CountdownUnit.Minutes -> R.string.surface_unit_minutes
            CountdownUnit.Hours -> R.string.surface_unit_hours
            CountdownUnit.Days -> R.string.surface_unit_days
        },
    )

internal fun Countdown.label(context: Context): String =
    context.getString(
        when (unit) {
            CountdownUnit.Minutes -> R.string.time_minutes
            CountdownUnit.Hours -> R.string.time_hours
            CountdownUnit.Days -> R.string.time_days
        },
        amount,
    )
