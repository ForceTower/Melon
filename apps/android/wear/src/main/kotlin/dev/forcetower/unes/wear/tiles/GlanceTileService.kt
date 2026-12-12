package dev.forcetower.unes.wear.tiles

import androidx.annotation.StringRes
import androidx.wear.protolayout.LayoutElementBuilders.LayoutElement
import androidx.wear.protolayout.TimelineBuilders.Timeline
import androidx.wear.protolayout.material3.MaterialScope
import androidx.wear.tiles.Material3TileService
import androidx.wear.tiles.RequestBuilders.TileRequest
import androidx.wear.tiles.TileBuilders.Tile
import androidx.wear.tiles.tile
import dev.forcetower.unes.wear.surfaces.WatchGlance
import dev.forcetower.unes.wear.surfaces.watchSurfaces
import kotlin.time.Duration

// Wear OS has no light theme and the brand shouldn't follow the watch face's colors.
internal abstract class GlanceTileService(
    @param:StringRes private val label: Int,
    private val freshness: Duration,
) : Material3TileService(allowDynamicTheme = false, defaultColorScheme = TileColorScheme) {
    protected abstract fun MaterialScope.signedInTile(glance: WatchGlance): LayoutElement

    final override suspend fun MaterialScope.tileResponse(requestParams: TileRequest): Tile {
        val glance = context.watchSurfaces.glanceReader().read()
        val root = if (glance.signedIn) signedInTile(glance) else signedOutTile(context.getString(label))
        return tile(timeline = Timeline.fromLayoutElement(root), freshness = freshness)
    }
}
