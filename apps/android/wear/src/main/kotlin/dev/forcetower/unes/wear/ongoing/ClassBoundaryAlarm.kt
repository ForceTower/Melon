package dev.forcetower.unes.wear.ongoing

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.content.getSystemService
import dagger.hilt.android.qualifiers.ApplicationContext
import dev.forcetower.melon.core.common.parseHhMm
import dev.forcetower.unes.wear.surfaces.WatchGlance
import javax.inject.Inject
import kotlin.time.Instant
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.atStartOfDayIn
import kotlinx.datetime.atTime
import kotlinx.datetime.plus
import kotlinx.datetime.toInstant

// Wakes the app when a class starts or ends, so the surfaces follow the day without the app open.
internal class ClassBoundaryAlarm @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    fun arm(glance: WatchGlance) {
        val alarms = context.getSystemService<AlarmManager>() ?: return
        val operation = PendingIntent.getBroadcast(
            context,
            0,
            Intent(context, ClassBoundaryReceiver::class.java).setAction(ClassBoundaryReceiver.ACTION_CLASS_BOUNDARY),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        if (!glance.signedIn) {
            alarms.cancel(operation)
            return
        }
        alarms.setWindow(
            AlarmManager.RTC_WAKEUP,
            nextClassBoundary(glance).toEpochMilliseconds(),
            WINDOW_MILLIS,
            operation,
        )
    }

    private companion object {
        // The shortest window the platform keeps for an inexact alarm.
        const val WINDOW_MILLIS = 10 * 60 * 1000L
    }
}

private const val MINUTES_IN_DAY = 24 * 60

// The next start or end of one of today's classes, or midnight, when tomorrow's classes take over.
internal fun nextClassBoundary(glance: WatchGlance): Instant =
    glance.timeline
        .flatMap { listOfNotNull(parseHhMm(it.startTime), parseHhMm(it.endTime)) }
        .filter { it in 0 until MINUTES_IN_DAY }
        .map { glance.today.atTime(it / 60, it % 60).toInstant(glance.timeZone) }
        .filter { it > glance.now }
        .minOrNull()
        ?: glance.today.plus(1, DateTimeUnit.DAY).atStartOfDayIn(glance.timeZone)
