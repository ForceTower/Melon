package dev.forcetower.unes.designsystem.theme

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily

// Wear Compose and tiles bring their own `MaterialTheme`, so the watch builds its schemes from these.
@Immutable
data class MelonWearTheme(
    val background: Color,
    val primary: Color,
    val onPrimary: Color,
    val primaryContainer: Color,
    val onPrimaryContainer: Color,
    val surfaceContainerLow: Color,
    val surfaceContainer: Color,
    val surfaceContainerHigh: Color,
    val onSurface: Color,
    val onSurfaceVariant: Color,
    val muted: Color,
    val outline: Color,
    val unreadContainer: Color,
    val progressTrack: Color,
    val heroScrimStart: Color,
    val heroScrimEnd: Color,
    val onHeroMuted: Color,
    val heroTrack: Color,
    val colors: MelonColors,
) {
    companion object {
        val dark = MelonWearTheme(
            background = WearBackground,
            primary = AccentDark,
            onPrimary = WearOnPrimary,
            primaryContainer = WearPrimaryContainer,
            onPrimaryContainer = WearOnPrimaryContainer,
            surfaceContainerLow = SurfaceDark,
            surfaceContainer = Surface2Dark,
            surfaceContainerHigh = Surface3Dark,
            onSurface = InkDark,
            onSurfaceVariant = Ink2Dark,
            muted = WearMuted,
            outline = WearOutline,
            unreadContainer = WearUnreadContainer,
            progressTrack = WearProgressTrack,
            heroScrimStart = WearHeroScrimStart,
            heroScrimEnd = WearHeroScrimEnd,
            onHeroMuted = WearOnHeroMuted,
            heroTrack = WearHeroTrack,
            colors = melonColorsDark(),
        )
    }
}

object MelonWearFonts {
    val sans: FontFamily = MelonSans
    val mono: FontFamily = MelonMono
}
