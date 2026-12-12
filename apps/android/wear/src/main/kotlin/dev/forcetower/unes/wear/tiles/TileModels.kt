package dev.forcetower.unes.wear.tiles

import android.content.Context
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.ui.format.RelativeTime

internal const val DAY_TILE_ROWS = 4

// The classes still to come, backed up into the finished ones while that keeps the card full.
internal fun dayTileRows(timeline: List<OverviewTodayItem>): List<OverviewTodayItem> {
    val firstPending = timeline.indexOfFirst { it.state != OverviewClassState.DONE }.takeIf { it >= 0 } ?: timeline.size
    val first = firstPending.coerceAtMost((timeline.size - DAY_TILE_ROWS).coerceAtLeast(0))
    return timeline.drop(first).take(DAY_TILE_ROWS)
}

internal sealed interface UnreadSummary {
    data object AllRead : UnreadSummary

    data object OnlyThisOne : UnreadSummary

    data class More(
        val others: Int,
    ) : UnreadSummary
}

// What is unread besides the featured message, which is the first unread one.
internal fun unreadSummary(unreadCount: Int): UnreadSummary =
    when {
        unreadCount <= 0 -> UnreadSummary.AllRead
        unreadCount == 1 -> UnreadSummary.OnlyThisOne
        else -> UnreadSummary.More(unreadCount - 1)
    }

internal fun UnreadSummary.label(context: Context): String =
    when (this) {
        UnreadSummary.AllRead -> context.getString(R.string.messages_all_read)
        UnreadSummary.OnlyThisOne -> context.resources.getQuantityString(R.plurals.messages_unread, 1, 1)
        is UnreadSummary.More ->
            context.resources.getQuantityString(R.plurals.tile_messages_more_unread, others, others)
    }

internal fun RelativeTime.label(context: Context): String =
    when (this) {
        RelativeTime.Now -> context.getString(R.string.time_now)
        is RelativeTime.Minutes -> context.getString(R.string.time_minutes, count)
        is RelativeTime.Hours -> context.getString(R.string.time_hours, count)
        RelativeTime.Yesterday -> context.getString(R.string.time_yesterday)
        is RelativeTime.Days -> context.getString(R.string.time_days, count)
    }
