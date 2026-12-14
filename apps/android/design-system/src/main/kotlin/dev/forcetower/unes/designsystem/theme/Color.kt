package dev.forcetower.unes.designsystem.theme

import androidx.compose.ui.graphics.Color

internal val InkLight = Color(0xFF1A1420)
internal val Ink2Light = Color(0xFF3A2F42)
internal val Ink3Light = Color(0xFF6B5E70)
internal val Ink4Light = Color(0xFF9C8FA0)
internal val SurfaceLight = Color(0xFFFFFFFF)
internal val Surface2Light = Color(0xFFFFFFFF)
internal val Surface3Light = Color(0xFFF0EDF2)
internal val SurfaceContainerLight = Color(0xFFF7F5F8)
internal val CardLight = Color(0xFFFFFFFF)
internal val PageBgLight = Color(0xFFFFFFFF)
internal val LineLight = Color(0x171A1420)
internal val CardLineLight = Color(0x0D000000)

internal val InkDark = Color(0xFFF5EFE6)
internal val Ink2Dark = Color(0xFFD6CEC2)
internal val Ink3Dark = Color(0xFF9F9386)
internal val Ink4Dark = Color(0xFF6B6156)
internal val SurfaceDark = Color(0xFF15101A)
internal val Surface2Dark = Color(0xFF1E1824)
internal val Surface3Dark = Color(0xFF2A2232)
internal val CardDark = Color(0xFF1C1624)
internal val PageBgDark = Color(0xFF0C0810)
internal val LineDark = Color(0x1AF5EFE6)
internal val CardLineDark = Color(0x0FF5EFE6)

internal val BrandPlum = Color(0xFF2D1B4E)
internal val BrandMagenta = Color(0xFFB23A7A)
internal val BrandCoral = Color(0xFFE85D4E)
internal val BrandAmber = Color(0xFFF4A23C)
internal val BrandPeach = Color(0xFFFBD9A8)

internal val AlwaysDarkBg = Color(0xFF1A0F28)

internal val NightFixed = Color(0xFF12100E)
internal val NightVeilFixed = Color(0xFF0A0810)

internal val DestructiveFixed = Color(0xFFC94538)
internal val OkFixed = Color(0xFF4AA679)
internal val OkOnDarkFixed = Color(0xFF7FD4A2)

// `onHero` is the pure-white foreground the design specifies (deliberately
// not the cream `surfaceLight`).
internal val HeroNightFixed = Color(0xFF201133)
internal val HeroVeilFixed = Color(0xFF180C28)
internal val OnHeroFixed = Color(0xFFFFFFFF)

internal val LiveFixed = Color(0xFF6BE29A)
internal val LiveTextFixed = Color(0xFFA8F0C4)

internal val SuccessFixed = Color(0xFF2F9E5E)

// Dark values are lifted so the same semantic reads on `SurfaceDark`; warn
// dark intentionally lands on the amber accent.
internal val StatusOkLight = Color(0xFF2F9E5E)
internal val StatusOkDark = Color(0xFF4AB878)
internal val StatusWarnLight = Color(0xFFC77F16)
internal val StatusWarnDark = BrandAmber
internal val StatusBadLight = Color(0xFFD64A3C)
internal val StatusBadDark = Color(0xFFF26D5B)

internal val AccentLight = BrandCoral
internal val AccentPressLight = Color(0xFFC94538)
internal val AccentDark = BrandAmber
internal val AccentPressDark = Color(0xFFE88A1D)

// Dark values are lifted so the same semantic ("CALC is teal") still reads on
// `SurfaceDark`.
internal val PaletteCoralLight = BrandCoral
internal val PaletteCoralDark = Color(0xFFF27E6E)
internal val PaletteAmberLight = BrandAmber
internal val PaletteAmberDark = BrandAmber
internal val PaletteMagentaLight = BrandMagenta
internal val PaletteMagentaDark = Color(0xFFD46299)
internal val PaletteTealLight = Color(0xFF3B9EAE)
internal val PaletteTealDark = Color(0xFF5BB8C6)
internal val PalettePlumLight = BrandPlum
internal val PalettePlumDark = Color(0xFFB39DDB)
internal val PaletteRoseLight = Color(0xFFC64A6D)
internal val PaletteRoseDark = Color(0xFFE88AA5)
internal val PaletteSkyLight = Color(0xFF3C7DC9)
internal val PaletteSkyDark = Color(0xFF79AEE8)
internal val PaletteEmeraldLight = Color(0xFF2E8B5C)
internal val PaletteEmeraldDark = Color(0xFF5FC48E)
internal val PaletteIndigoLight = Color(0xFF4A5FB8)
internal val PaletteIndigoDark = Color(0xFF8A9EE8)
internal val PaletteMustardLight = Color(0xFFA0741F)
internal val PaletteMustardDark = Color(0xFFD4A84C)

// Not part of the 10-hue discipline rotation in `ColorFor`.
internal val PaletteVioletLight = Color(0xFF7C4DD6)
internal val PaletteVioletDark = Color(0xFFB08CF0)
internal val PaletteGreenLight = Color(0xFF2F9E5E)
internal val PaletteGreenDark = Color(0xFF4AB878)

// Greener than the discipline-rotation teal, also outside the rotation.
internal val PaletteJadeLight = Color(0xFF1F9E93)
internal val PaletteJadeDark = Color(0xFF3FC3B5)

// Softer than brand coral so it reads on `PageBgLight`; outside the
// discipline rotation.
internal val PaletteOrangeLight = Color(0xFFE8894E)
internal val PaletteOrangeDark = Color(0xFFF2A26B)

internal val TransitLine003Light = BrandPlum
internal val TransitLine003Dark = Color(0xFF7A5BC0)
internal val TransitLine087Light = BrandMagenta
internal val TransitLine087Dark = Color(0xFFD8609E)
internal val TransitLine088Light = BrandCoral
internal val TransitLine088Dark = Color(0xFFF07C6E)
internal val TransitWaitingLight = BrandMagenta
internal val TransitWaitingDark = Color(0xFFD8609E)

internal val VerdictNight = NightFixed
internal val VerdictVeil = NightVeilFixed

internal val VerdictPassedBlobA = Color(0xFF2F9E5E)
internal val VerdictPassedBlobB = Color(0xFF4FD69C)
internal val VerdictPassedBlobC = Color(0xFF3B9EAE)
internal val VerdictPassedHue = Color(0xFF4FD69C)

internal val VerdictTrackBlobA = Color(0xFF2AA5B8)
internal val VerdictTrackBlobB = Color(0xFF3B9EAE)
internal val VerdictTrackBlobC = Color(0xFF5AD1E0)
internal val VerdictTrackHue = Color(0xFF5AD1E0)

internal val VerdictWarnBlobA = Color(0xFFF4A23C)
internal val VerdictWarnBlobB = Color(0xFFE8894E)
internal val VerdictWarnBlobC = Color(0xFFF6B03C)
internal val VerdictWarnHue = Color(0xFFF4B54C)

internal val VerdictEmberBlobA = Color(0xFFE85D4E)
internal val VerdictEmberBlobB = Color(0xFFF4A23C)
internal val VerdictEmberBlobC = Color(0xFFB23A7A)
internal val VerdictEmberHue = Color(0xFFF0805E)

internal val VerdictLostBlobA = Color(0xFFB23A7A)
internal val VerdictLostBlobB = Color(0xFF9B5AD0)
internal val VerdictLostBlobC = Color(0xFFE85D4E)
internal val VerdictLostHue = Color(0xFFC97BD6)

internal val VaultNight = Color(0xFF14231E)
internal val VaultVeil = Color(0xFF081410)
internal val VaultBlobA = Color(0xFF1F7A5E)
internal val VaultBlobB = Color(0xFF2F9E6E)
internal val VaultBlobC = Color(0xFF1B5C6E)

internal val RetroNight = Color(0xFF0B0712)
internal val RetroVeil = Color(0xFF06040C)
internal val RetroBannerNight = Color(0xFF120C1C)
internal val RetroOnNight = Color(0xFFFFFFFF)
internal val RetroOnPaper = Color(0xFF140F1C)
internal val RetroRise = Color(0xFF5CE07A)
internal val RetroRiseText = Color(0xFF7BEE99)
internal val RetroDip = Color(0xFFFFB27A)
internal val RetroStar = Color(0xFFFFDFA0)

// The plate mocks a phone lock screen so it stays near-dark in both themes.
internal val PreviewPlateLight = Color(0xFF2A2233)
internal val PreviewPlateDark = Color(0xFF181020)
internal val PreviewCardLight = Color(0x24FFFFFF)
internal val PreviewCardDark = Color(0xD93C3448)

// The sheen is white in both themes — a lighter pass reads as "loading" on
// dark and light alike.
internal val SkeletonPlateLight = Color(0x2E9C8FA0)
internal val SkeletonSheenLight = Color(0xB3FFFFFF)
internal val SkeletonPlateDark = Color(0xFF2A2232)
internal val SkeletonSheenDark = Color(0x26FFFFFF)

// Wear OS draws on true black, so secondary text and hairlines sit a step lighter than on `SurfaceDark`.
internal val WearBackground = Color(0xFF000000)
internal val WearOnPrimary = Color(0xFF2A1A04)
internal val WearPrimaryContainer = Color(0xFF463021)
internal val WearOnPrimaryContainer = Color(0xFFFAD5A7)
internal val WearMuted = Color(0xFFA99D90)
internal val WearOutline = Color(0x2EF5EFE6)
internal val WearUnreadContainer = Color(0xFF3E2D28)
internal val WearProgressTrack = Color(0x24F5EFE6)
internal val WearHeroScrimStart = Color(0x4D0A0610)
internal val WearHeroScrimEnd = Color(0xBD0A0610)
internal val WearOnHeroMuted = Color(0xDBFFFFFF)
internal val WearHeroTrack = Color(0x3DFFFFFF)

internal val WidgetCream = Color(0xFFFBF7F2)
internal val WidgetLineLight = Color(0x141A1420)
internal val WidgetDividerLight = Color(0x261A1420)
internal val WidgetCardLineLight = Color(0x0F1A1420)
internal val WidgetVeilTopLight = Color(0x8CFBF7F2)
internal val WidgetVeilBottomLight = Color(0xC7FBF7F2)
internal val WidgetTodayCellLight = Color(0x0A1A1420)
internal val WidgetProgressTrackLight = Color(0x1A1A1420)
internal val WidgetInk2Dark = Color(0xEAFBF7F2)
internal val WidgetInk3Dark = Color(0xC7FBF7F2)
internal val WidgetInk4Dark = Color(0x8CFBF7F2)
internal val WidgetLineDark = Color(0x26FBF7F2)
internal val WidgetDividerDark = Color(0x33FBF7F2)
internal val WidgetCardLineDark = Color(0x0FFFFFFF)
internal val WidgetVeilTopDark = Color(0x141A0F28)
internal val WidgetVeilBottomDark = Color(0x8C1A0F28)
internal val WidgetTodayCellDark = Color(0x0FFBF7F2)
internal val WidgetProgressTrackDark = Color(0x1FFBF7F2)
