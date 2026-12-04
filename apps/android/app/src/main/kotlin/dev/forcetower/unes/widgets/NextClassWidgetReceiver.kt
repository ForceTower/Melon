package dev.forcetower.unes.widgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import dagger.hilt.android.AndroidEntryPoint
import java.util.Calendar
import javax.inject.Inject
import kotlinx.serialization.json.Json

@AndroidEntryPoint
internal class NextClassWidgetReceiver : GlanceAppWidgetReceiver() {

    @Inject lateinit var json: Json

    // Lazy: Hilt injects in onReceive, after construction.
    override val glanceAppWidget: GlanceAppWidget by lazy { NextClassWidget(json) }

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray,
    ) {
        super.onUpdate(context, appWidgetManager, appWidgetIds)
        scheduleNextTick(context)
    }

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        scheduleNextTick(context)
    }

    override fun onDisabled(context: Context) {
        cancelTick(context)
        super.onDisabled(context)
    }

    override fun onReceive(
        context: Context,
        intent: Intent,
    ) {
        super.onReceive(context, intent)
        when (intent.action) {
            ACTION_TICK,
            // RTC alarms are pinned to wall-clock time, so a clock jump either
            // fires the pending alarm early or orphans it in the future. onUpdate
            // also reschedules, which re-anchors the tick chain to the new wall clock.
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED,
            -> {
                val mgr = AppWidgetManager.getInstance(context)
                val ids = mgr.getAppWidgetIds(
                    ComponentName(context, NextClassWidgetReceiver::class.java),
                )
                if (ids.isNotEmpty()) {
                    onUpdate(context, mgr, ids)
                }
            }
        }
    }

    private fun scheduleNextTick(context: Context) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val nowMs = System.currentTimeMillis()
        val entry = runCatching { loadCurrentEntry(context, json) }.getOrNull()
        val nextAtMs = nextTickEpochMs(entry, nowMs)
        val pi = tickPendingIntent(context)
        // Inexact lets the system batch the wakeup with other pending alarms.
        // `setAndAllowWhileIdle` lets the tick survive Doze, at the cost of being
        // rate-limited to ~once every 9 min in idle — acceptable, since the user
        // only sees the widget when the screen comes on (and `updatePeriodMillis`
        // in the provider info acts as a 30-min safety net on top of this).
        alarmManager.setAndAllowWhileIdle(AlarmManager.RTC, nextAtMs, pi)
    }

    private fun cancelTick(context: Context) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        alarmManager.cancel(tickPendingIntent(context))
    }

    private fun tickPendingIntent(context: Context): PendingIntent {
        val intent = Intent(context, NextClassWidgetReceiver::class.java).apply {
            action = ACTION_TICK
        }
        // FLAG_IMMUTABLE is mandatory on API 31+ for non-mutable PendingIntents.
        val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        return PendingIntent.getBroadcast(context, REQUEST_TICK, intent, flags)
    }

    companion object {
        private const val ACTION_TICK = "dev.forcetower.unes.widgets.ACTION_TICK"
        private const val REQUEST_TICK = 0xC1A5
    }
}

// The user doesn't notice 47→46 in "em 3h 47min", but does notice the value
// being many minutes stale, so the wake stays cheap-but-frequent. Off-screen,
// Doze's ~9-min rate limit on `setAndAllowWhileIdle` attenuates this to
// ~7 wakes/hour, so no separate off-screen branch is needed.
private const val PASSIVE_TICK_MS = 2L * 60_000L

private const val MINUTE_MS = 60_000L

internal fun nextTickEpochMs(
    entry: NextClassEntry?,
    nowMs: Long,
): Long {
    // No snapshot yet (first install, before the publisher ran). Default to
    // per-minute so the widget self-heals as soon as a snapshot lands.
    if (entry == null) return alignToNextMinute(nowMs)

    return when (entry.state) {
        NextClassState.InClass -> alignToNextMinute(nowMs)
        // Beyond the last hour the eyebrow reads in hours+minutes and
        // per-minute deltas are invisible.
        NextClassState.Upcoming ->
            if (entry.startsIn <= 60) {
                alignToNextMinute(nowMs)
            } else {
                alignToNextMinute(nowMs + PASSIVE_TICK_MS)
            }
        // `startsIn == 0` means no next-day class to count down to; the visible
        // frame doesn't change until "today" rolls over.
        NextClassState.DayDone -> when {
            entry.startsIn == 0 -> nextMidnightEpochMs(nowMs)
            entry.startsIn <= 60 -> alignToNextMinute(nowMs)
            else -> alignToNextMinute(nowMs + PASSIVE_TICK_MS)
        }
    }
}

// Lands the alarm on a HH:MM:00 instant so the countdown rolls in lockstep with
// the user's clock instead of drifting by the few seconds of broadcast latency.
private fun alignToNextMinute(epochMs: Long): Long = ((epochMs / MINUTE_MS) + 1L) * MINUTE_MS

private fun nextMidnightEpochMs(nowMs: Long): Long {
    val cal = Calendar.getInstance()
    cal.timeInMillis = nowMs
    cal.add(Calendar.DATE, 1)
    cal.set(Calendar.HOUR_OF_DAY, 0)
    cal.set(Calendar.MINUTE, 0)
    cal.set(Calendar.SECOND, 0)
    cal.set(Calendar.MILLISECOND, 0)
    return cal.timeInMillis
}
