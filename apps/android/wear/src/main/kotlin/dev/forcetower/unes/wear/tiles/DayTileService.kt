package dev.forcetower.unes.wear.tiles

import androidx.wear.protolayout.DimensionBuilders.dp
import androidx.wear.protolayout.DimensionBuilders.expand
import androidx.wear.protolayout.LayoutElementBuilders.HORIZONTAL_ALIGN_START
import androidx.wear.protolayout.LayoutElementBuilders.LayoutElement
import androidx.wear.protolayout.LayoutElementBuilders.TEXT_ALIGN_START
import androidx.wear.protolayout.LayoutElementBuilders.VERTICAL_ALIGN_CENTER
import androidx.wear.protolayout.layout.box
import androidx.wear.protolayout.layout.column
import androidx.wear.protolayout.layout.row
import androidx.wear.protolayout.layout.spacer
import androidx.wear.protolayout.material3.MaterialScope
import androidx.wear.protolayout.material3.Typography
import androidx.wear.protolayout.material3.text
import androidx.wear.protolayout.modifiers.LayoutModifier
import androidx.wear.protolayout.modifiers.background
import androidx.wear.protolayout.modifiers.clip
import androidx.wear.protolayout.modifiers.padding
import androidx.wear.protolayout.types.layoutString
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.surfaces.WatchGlance
import dev.forcetower.unes.wear.ui.format.WearFormat
import dev.forcetower.unes.wear.ui.navigation.WearLaunch
import kotlin.time.Duration.Companion.seconds

internal class DayTileService : GlanceTileService(R.string.tile_day_label, freshness = 60.seconds) {
    override fun MaterialScope.signedInTile(glance: WatchGlance): LayoutElement = dayTile(glance.timeline)
}

internal fun MaterialScope.dayTile(timeline: List<OverviewTodayItem>): LayoutElement {
    val today = context.getString(R.string.today_title)
    val classes = context.resources.getQuantityString(R.plurals.class_count, timeline.size, timeline.size)
    return surfaceTile(
        title = if (timeline.isEmpty()) today else context.getString(R.string.tile_day_title, classes),
        action = context.getString(R.string.week_title),
        onAction = WearLaunch.Week,
    ) {
        if (timeline.isEmpty()) {
            noticeCard(WearLaunch.Today, context.getString(R.string.today_day_empty))
        } else {
            dayCard(dayTileRows(timeline))
        }
    }
}

private fun MaterialScope.dayCard(rows: List<OverviewTodayItem>): LayoutElement =
    surfaceCard(
        onClick = WearLaunch.Today,
        description = rows.joinToString(context.getString(R.string.separator)) {
            context.getString(R.string.class_time_room, WearFormat.clock(it.startTime), it.title)
        },
        contentPadding = padding(horizontal = CARD_PADDING_HORIZONTAL, vertical = CARD_PADDING_VERTICAL),
    ) {
        column(*rows.map { dayRow(it) }.toTypedArray(), width = expand())
    }

private fun MaterialScope.dayRow(item: OverviewTodayItem): LayoutElement {
    val done = item.state == OverviewClassState.DONE
    val upNext = item.state == OverviewClassState.NOW || item.state == OverviewClassState.NEXT
    val ink = if (done) TileMuted else colorScheme.onSurface
    return row(
        box(
            text(
                WearFormat.clock(item.startTime).layoutString,
                typography = Typography.BODY_SMALL,
                color = if (upNext) colorScheme.primary else ink,
                scalable = false,
            ),
            width = dp(TIME_WIDTH),
            horizontalAlignment = HORIZONTAL_ALIGN_START,
        ),
        box(
            width = dp(BAR_WIDTH),
            height = dp(BAR_HEIGHT),
            modifier = LayoutModifier.background(disciplineColor(item.code, dimmed = done)).clip(BAR_WIDTH / 2),
        ),
        spacer(width = dp(BAR_GAP)),
        box(
            text(
                item.title.layoutString,
                typography = Typography.BODY_SMALL,
                color = ink,
                scalable = false,
                alignment = TEXT_ALIGN_START,
            ),
            width = expand(),
            horizontalAlignment = HORIZONTAL_ALIGN_START,
        ),
        width = expand(),
        height = dp(ROW_HEIGHT),
        verticalAlignment = VERTICAL_ALIGN_CENTER,
    )
}

private const val CARD_PADDING_HORIZONTAL = 12f
private const val CARD_PADDING_VERTICAL = 4f

// Four rows only fit at the base text size, so the row text doesn't scale: a tile can't scroll.
private const val ROW_HEIGHT = 19f
private const val TIME_WIDTH = 40f
private const val BAR_WIDTH = 3f
private const val BAR_HEIGHT = 11f
private const val BAR_GAP = 6f
