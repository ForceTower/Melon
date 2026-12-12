package dev.forcetower.unes.wear.theme

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import androidx.wear.compose.material3.ColorScheme
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.Typography
import dev.forcetower.unes.designsystem.theme.MelonWearFonts
import dev.forcetower.unes.designsystem.theme.MelonWearTheme

private val LocalMelonWearTheme = staticCompositionLocalOf { MelonWearTheme.dark }

internal val MaterialTheme.melon: MelonWearTheme
    @Composable
    @ReadOnlyComposable
    get() = LocalMelonWearTheme.current

internal val Typography.monoFontFamily: FontFamily
    get() = MelonWearFonts.mono

@Composable
internal fun WearTheme(content: @Composable () -> Unit) {
    val tokens = MelonWearTheme.dark
    CompositionLocalProvider(LocalMelonWearTheme provides tokens) {
        MaterialTheme(
            colorScheme = tokens.toColorScheme(),
            typography = WearTypography,
            content = content,
        )
    }
}

private fun MelonWearTheme.toColorScheme() =
    ColorScheme(
        primary = primary,
        primaryDim = colors.surface.pressedAccent,
        primaryContainer = primaryContainer,
        onPrimary = onPrimary,
        onPrimaryContainer = onPrimaryContainer,
        secondary = colors.brand.peach,
        secondaryDim = onSurfaceVariant,
        secondaryContainer = surfaceContainerHigh,
        onSecondary = onPrimary,
        onSecondaryContainer = onSurface,
        tertiary = colors.palette.magenta,
        tertiaryDim = colors.brand.magenta,
        tertiaryContainer = colors.brand.plum,
        onTertiary = background,
        onTertiaryContainer = onSurface,
        surfaceContainerLow = surfaceContainerLow,
        surfaceContainer = surfaceContainer,
        surfaceContainerHigh = surfaceContainerHigh,
        onSurface = onSurface,
        onSurfaceVariant = onSurfaceVariant,
        outline = outline,
        outlineVariant = outline,
        background = background,
        onBackground = onSurface,
        error = colors.status.bad,
        errorDim = colors.fixed.destructive,
        onError = background,
    )

private const val TABULAR_NUMBERS = "tnum"

private val WearTypography = Typography(
    defaultFontFamily = MelonWearFonts.sans,
    titleLarge = TextStyle(
        fontWeight = FontWeight.ExtraBold,
        fontSize = 20.sp,
        lineHeight = 23.sp,
        letterSpacing = (-0.4).sp,
    ),
    titleMedium = TextStyle(
        fontWeight = FontWeight.ExtraBold,
        fontSize = 17.sp,
        lineHeight = 19.sp,
        letterSpacing = (-0.34).sp,
    ),
    titleSmall = TextStyle(
        fontWeight = FontWeight.ExtraBold,
        fontSize = 12.sp,
        lineHeight = 16.sp,
    ),
    labelLarge = TextStyle(
        fontWeight = FontWeight.ExtraBold,
        fontSize = 14.sp,
        lineHeight = 18.sp,
    ),
    labelMedium = TextStyle(
        fontWeight = FontWeight.Bold,
        fontSize = 14.sp,
        lineHeight = 16.sp,
        letterSpacing = (-0.14).sp,
    ),
    // Eyebrows and chips, whose wide tracking is meant to be rendered uppercase.
    labelSmall = TextStyle(
        fontWeight = FontWeight.ExtraBold,
        fontSize = 10.sp,
        lineHeight = 13.sp,
        letterSpacing = 1.sp,
    ),
    bodyLarge = TextStyle(
        fontWeight = FontWeight.Medium,
        fontSize = 14.sp,
        lineHeight = 20.sp,
    ),
    bodyMedium = TextStyle(
        fontWeight = FontWeight.SemiBold,
        fontSize = 13.sp,
        lineHeight = 17.sp,
    ),
    bodySmall = TextStyle(
        fontWeight = FontWeight.SemiBold,
        fontSize = 12.sp,
        lineHeight = 15.sp,
    ),
    bodyExtraSmall = TextStyle(
        fontWeight = FontWeight.SemiBold,
        fontSize = 11.sp,
        lineHeight = 14.sp,
    ),
    numeralMedium = TextStyle(
        fontWeight = FontWeight.ExtraBold,
        fontSize = 30.sp,
        lineHeight = 32.sp,
        letterSpacing = (-1.2).sp,
        fontFeatureSettings = TABULAR_NUMBERS,
    ),
    numeralSmall = TextStyle(
        fontWeight = FontWeight.ExtraBold,
        fontSize = 22.sp,
        lineHeight = 24.sp,
        letterSpacing = (-0.66).sp,
        fontFeatureSettings = TABULAR_NUMBERS,
    ),
    numeralExtraSmall = TextStyle(
        fontWeight = FontWeight.ExtraBold,
        fontSize = 17.sp,
        lineHeight = 20.sp,
        letterSpacing = (-0.34).sp,
        fontFeatureSettings = TABULAR_NUMBERS,
    ),
)
