package dev.forcetower.unes.ui.feature.settings.components

import androidx.annotation.DrawableRes
import androidx.annotation.StringRes
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
import dev.forcetower.unes.R
import dev.forcetower.unes.appicon.AppIcon

// Draws the launcher icon from its own layers, so the tile can't drift from what the launcher shows.
@Composable
internal fun AppIconArt(
    icon: AppIcon,
    size: Dp,
    modifier: Modifier = Modifier,
) {
    Box(
        modifier = modifier
            .size(size)
            .clip(RoundedCornerShape(size * CORNER_FRACTION)),
    ) {
        Image(
            painter = painterResource(R.drawable.ic_launcher_background),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            modifier = Modifier.matchParentSize(),
        )
        Image(
            painter = painterResource(icon.foregroundRes()),
            contentDescription = null,
            modifier = Modifier
                .matchParentSize()
                .scale(ADAPTIVE_LAYER_SCALE),
        )
    }
}

@StringRes
internal fun AppIcon.labelRes(): Int =
    when (this) {
        AppIcon.Aurora -> R.string.settings_app_icon_aurora
        AppIcon.NowShip -> R.string.settings_app_icon_now_ship
    }

@DrawableRes
private fun AppIcon.foregroundRes(): Int =
    when (this) {
        AppIcon.Aurora -> R.drawable.ic_launcher_foreground
        AppIcon.NowShip -> R.drawable.ic_launcher_now_ship_foreground
    }

private const val CORNER_FRACTION = 0.25f

// A launcher shows the middle 72dp of an adaptive icon's 108dp layers.
private const val ADAPTIVE_LAYER_SCALE = 108f / 72f
