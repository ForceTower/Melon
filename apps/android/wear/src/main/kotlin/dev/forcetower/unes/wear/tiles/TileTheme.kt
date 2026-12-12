package dev.forcetower.unes.wear.tiles

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.wear.protolayout.material3.ColorScheme
import androidx.wear.protolayout.types.LayoutColor
import androidx.wear.protolayout.types.argb
import dev.forcetower.unes.designsystem.theme.MelonWearTheme

private val tokens = MelonWearTheme.dark

internal fun Color.toLayoutColor(): LayoutColor = toArgb().argb

// The same slots as the app's Wear Compose scheme in `WearTheme`.
internal val TileColorScheme = ColorScheme(
    primary = tokens.primary.toLayoutColor(),
    primaryDim = tokens.colors.surface.pressedAccent.toLayoutColor(),
    primaryContainer = tokens.primaryContainer.toLayoutColor(),
    onPrimary = tokens.onPrimary.toLayoutColor(),
    onPrimaryContainer = tokens.onPrimaryContainer.toLayoutColor(),
    secondary = tokens.colors.brand.peach.toLayoutColor(),
    secondaryDim = tokens.onSurfaceVariant.toLayoutColor(),
    secondaryContainer = tokens.surfaceContainerHigh.toLayoutColor(),
    onSecondary = tokens.onPrimary.toLayoutColor(),
    onSecondaryContainer = tokens.onSurface.toLayoutColor(),
    tertiary = tokens.colors.palette.magenta.toLayoutColor(),
    tertiaryDim = tokens.colors.brand.magenta.toLayoutColor(),
    tertiaryContainer = tokens.colors.brand.plum.toLayoutColor(),
    onTertiary = tokens.background.toLayoutColor(),
    onTertiaryContainer = tokens.onSurface.toLayoutColor(),
    surfaceContainerLow = tokens.surfaceContainerLow.toLayoutColor(),
    surfaceContainer = tokens.surfaceContainer.toLayoutColor(),
    surfaceContainerHigh = tokens.surfaceContainerHigh.toLayoutColor(),
    onSurface = tokens.onSurface.toLayoutColor(),
    onSurfaceVariant = tokens.onSurfaceVariant.toLayoutColor(),
    outline = tokens.outline.toLayoutColor(),
    outlineVariant = tokens.outline.toLayoutColor(),
    background = tokens.background.toLayoutColor(),
    onBackground = tokens.onSurface.toLayoutColor(),
    error = tokens.colors.status.bad.toLayoutColor(),
    errorDim = tokens.colors.fixed.destructive.toLayoutColor(),
    onError = tokens.background.toLayoutColor(),
)

// The ink below `onSurfaceVariant`, which the Material scheme has no slot for.
internal val TileMuted: LayoutColor = tokens.muted.toLayoutColor()

private const val DIMMED_ALPHA = 0.55f

internal fun disciplineColor(
    code: String,
    dimmed: Boolean,
): LayoutColor {
    val color = tokens.colors.palette.forDiscipline(code)
    return (if (dimmed) color.copy(alpha = DIMMED_ALPHA) else color).toLayoutColor()
}
