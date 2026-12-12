package dev.forcetower.unes.wear.tiles

import androidx.wear.protolayout.DimensionBuilders.dp
import androidx.wear.protolayout.DimensionBuilders.expand
import androidx.wear.protolayout.LayoutElementBuilders.HORIZONTAL_ALIGN_CENTER
import androidx.wear.protolayout.LayoutElementBuilders.LayoutElement
import androidx.wear.protolayout.LayoutElementBuilders.VERTICAL_ALIGN_BOTTOM
import androidx.wear.protolayout.layout.column
import androidx.wear.protolayout.layout.row
import androidx.wear.protolayout.layout.spacer
import androidx.wear.protolayout.material3.MaterialScope
import androidx.wear.protolayout.material3.Typography
import androidx.wear.protolayout.material3.text
import androidx.wear.protolayout.modifiers.LayoutModifier
import androidx.wear.protolayout.modifiers.padding
import androidx.wear.protolayout.types.layoutString
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.surfaces.Countdown
import dev.forcetower.unes.wear.surfaces.WatchGlance
import dev.forcetower.unes.wear.surfaces.countdown
import dev.forcetower.unes.wear.surfaces.label
import dev.forcetower.unes.wear.surfaces.scheduleLine
import dev.forcetower.unes.wear.surfaces.unitLabel
import dev.forcetower.unes.wear.ui.feature.today.TodayHero
import dev.forcetower.unes.wear.ui.feature.today.toHero
import dev.forcetower.unes.wear.ui.navigation.WearLaunch
import kotlin.time.Duration.Companion.seconds

internal class NextClassTileService : GlanceTileService(R.string.surface_next_class, freshness = 60.seconds) {
    override fun MaterialScope.signedInTile(glance: WatchGlance): LayoutElement =
        nextClassTile(glance.nowClass?.toHero())
}

internal fun MaterialScope.nextClassTile(hero: TodayHero?): LayoutElement =
    surfaceTile(
        title = context.getString(if (hero?.happeningNow == true) R.string.hero_now else R.string.surface_next_class),
        action = context.getString(R.string.tile_next_class_action),
        onAction = WearLaunch.Today,
    ) {
        if (hero == null) {
            noticeCard(WearLaunch.Today, context.getString(R.string.tile_next_class_empty))
        } else {
            nextClassCard(hero)
        }
    }

private fun MaterialScope.nextClassCard(hero: TodayHero): LayoutElement {
    val countdown = hero.countdown()
    val schedule = hero.scheduleLine(context)
    return surfaceCard(
        onClick = WearLaunch.Discipline(hero.offerId),
        description = listOfNotNull(countdown?.label(context), hero.title, schedule)
            .joinToString(context.getString(R.string.separator)),
    ) {
        column(
            *listOfNotNull(
                countdown?.let { countdownRow(it) },
                text(hero.title.layoutString, typography = Typography.LABEL_MEDIUM, color = colorScheme.onSurface),
                text(schedule.layoutString, typography = Typography.BODY_SMALL, color = TileMuted),
            ).toTypedArray(),
            width = expand(),
            horizontalAlignment = HORIZONTAL_ALIGN_CENTER,
        )
    }
}

private fun MaterialScope.countdownRow(countdown: Countdown): LayoutElement =
    row(
        text(
            countdown.amount.toString().layoutString,
            typography = Typography.NUMERAL_SMALL,
            color = colorScheme.primary,
        ),
        spacer(width = dp(UNIT_GAP)),
        text(
            countdown.unitLabel(context).layoutString,
            // A row can't align baselines; this lifts the unit onto the number's.
            modifier = LayoutModifier.padding(bottom = UNIT_BASELINE_LIFT),
            typography = Typography.LABEL_SMALL,
            color = colorScheme.onSurfaceVariant,
        ),
        verticalAlignment = VERTICAL_ALIGN_BOTTOM,
    )

private const val UNIT_GAP = 3f
private const val UNIT_BASELINE_LIFT = 3f
