package dev.forcetower.unes.designsystem.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color
import kotlin.math.absoluteValue

// `brand` colors don't flip with light/dark but are still theme-routed (not
// top-level `val`s) so all color access goes through one CompositionLocal
// entry point.
@Immutable
data class MelonColors(
    val brand: MelonBrandColors,
    val surface: MelonSurfaceColors,
    val palette: MelonPaletteColors,
    val fixed: MelonFixedColors,
    val verdict: MelonVerdictColors,
    val vault: MelonVaultColors,
    val retro: MelonRetroColors,
    val status: MelonStatusColors,
    val transit: MelonTransitColors,
)

@Immutable
data class MelonTransitColors(
    val line003: Color,
    val line087: Color,
    val line088: Color,
    val waiting: Color,
    val unknownLine: Color,
) {
    fun line(number: String): Color =
        when (number) {
            "003" -> line003
            "087" -> line087
            "088" -> line088
            else -> unknownLine
        }
}

// Unlike `fixed.success`/`fixed.destructive` these flip with the theme so
// they stay legible on dark surfaces.
@Immutable
data class MelonStatusColors(
    val ok: Color,
    val warn: Color,
    val bad: Color,
)

@Immutable
data class MelonFixedColors(
    val surfaceLight: Color,
    val onSurfaceLight: Color,
    val destructive: Color,
    val ok: Color,
    val okOnDark: Color,
    val heroNight: Color,
    val heroVeil: Color,
    val onHero: Color,
    val live: Color,
    val liveText: Color,
    val night: Color,
    val nightVeil: Color,
    val success: Color,
)

@Immutable
data class MelonBrandColors(
    val plum: Color,
    val magenta: Color,
    val coral: Color,
    val amber: Color,
    val peach: Color,
    val alwaysDarkBg: Color,
)

@Immutable
data class MelonSurfaceColors(
    val card: Color,
    val cardLine: Color,
    val line: Color,
    val pressedAccent: Color,
    // Lock-screen notification preview — adaptive, but dark-leaning in both themes.
    val previewPlate: Color,
    val previewCard: Color,
    val skeletonPlate: Color,
    val skeletonSheen: Color,
)

@Immutable
data class MelonVerdictPalette(
    val blobA: Color,
    val blobB: Color,
    val blobC: Color,
    val hue: Color,
) {
    val blobs: List<Color> get() = listOf(blobA, blobB, blobC)
}

@Immutable
data class MelonVerdictColors(
    val night: Color,
    val veil: Color,
    // Aprovação direta (green).
    val passed: MelonVerdictPalette,
    // No caminho / comece a preencher (teal).
    val track: MelonVerdictPalette,
    // Dá pra passar (amber).
    val warn: MelonVerdictPalette,
    // Rumo à Prova Final / caminho difícil (coral-ember).
    val ember: MelonVerdictPalette,
    // Matemática perdida / reprovada (berry).
    val lost: MelonVerdictPalette,
)

@Immutable
data class MelonVaultColors(
    val night: Color,
    val veil: Color,
    val blobA: Color,
    val blobB: Color,
    val blobC: Color,
) {
    val blobs: List<Color> get() = listOf(blobA, blobB, blobC)
}

// The Retrospectiva story is always dark. `onPaper` is the ink on its white
// pill buttons; `rise`/`dip` tint a Score that went up or down.
@Immutable
data class MelonRetroColors(
    val night: Color,
    val veil: Color,
    val bannerNight: Color,
    val onNight: Color,
    val onPaper: Color,
    val rise: Color,
    val riseText: Color,
    val dip: Color,
    val star: Color,
)

// The first ten slots mirror iOS `ColorFor` — keep the two in sync. The rest
// sit outside the discipline rotation.
@Immutable
data class MelonPaletteColors(
    val coral: Color,
    val amber: Color,
    val magenta: Color,
    val teal: Color,
    val plum: Color,
    val rose: Color,
    val sky: Color,
    val emerald: Color,
    val indigo: Color,
    val mustard: Color,
    val violet: Color,
    val green: Color,
    val jade: Color,
    val orange: Color,
) {
    // djb2 with seed 5381 over Char codes, byte-identical to iOS `ColorFor`.
    fun forDiscipline(code: String): Color {
        val slots = listOf(coral, amber, magenta, teal, plum, rose, sky, emerald, indigo, mustard)
        var hash = 5381
        for (char in code) hash = ((hash shl 5) + hash) + char.code
        return slots[hash.absoluteValue % slots.size]
    }
}

private val MelonBrandDefaults = MelonBrandColors(
    plum = BrandPlum,
    magenta = BrandMagenta,
    coral = BrandCoral,
    amber = BrandAmber,
    peach = BrandPeach,
    alwaysDarkBg = AlwaysDarkBg,
)

private val MelonFixedDefaults = MelonFixedColors(
    surfaceLight = SurfaceLight,
    onSurfaceLight = InkLight,
    destructive = DestructiveFixed,
    ok = OkFixed,
    okOnDark = OkOnDarkFixed,
    heroNight = HeroNightFixed,
    heroVeil = HeroVeilFixed,
    onHero = OnHeroFixed,
    live = LiveFixed,
    liveText = LiveTextFixed,
    night = NightFixed,
    nightVeil = NightVeilFixed,
    success = SuccessFixed,
)

private val MelonVaultDefaults = MelonVaultColors(
    night = VaultNight,
    veil = VaultVeil,
    blobA = VaultBlobA,
    blobB = VaultBlobB,
    blobC = VaultBlobC,
)

private val MelonRetroDefaults = MelonRetroColors(
    night = RetroNight,
    veil = RetroVeil,
    bannerNight = RetroBannerNight,
    onNight = RetroOnNight,
    onPaper = RetroOnPaper,
    rise = RetroRise,
    riseText = RetroRiseText,
    dip = RetroDip,
    star = RetroStar,
)

private val MelonVerdictDefaults = MelonVerdictColors(
    night = VerdictNight,
    veil = VerdictVeil,
    passed = MelonVerdictPalette(
        blobA = VerdictPassedBlobA,
        blobB = VerdictPassedBlobB,
        blobC = VerdictPassedBlobC,
        hue = VerdictPassedHue,
    ),
    track = MelonVerdictPalette(
        blobA = VerdictTrackBlobA,
        blobB = VerdictTrackBlobB,
        blobC = VerdictTrackBlobC,
        hue = VerdictTrackHue,
    ),
    warn = MelonVerdictPalette(
        blobA = VerdictWarnBlobA,
        blobB = VerdictWarnBlobB,
        blobC = VerdictWarnBlobC,
        hue = VerdictWarnHue,
    ),
    ember = MelonVerdictPalette(
        blobA = VerdictEmberBlobA,
        blobB = VerdictEmberBlobB,
        blobC = VerdictEmberBlobC,
        hue = VerdictEmberHue,
    ),
    lost = MelonVerdictPalette(
        blobA = VerdictLostBlobA,
        blobB = VerdictLostBlobB,
        blobC = VerdictLostBlobC,
        hue = VerdictLostHue,
    ),
)

internal fun melonColorsLight() =
    MelonColors(
        brand = MelonBrandDefaults,
        surface = MelonSurfaceColors(
            card = CardLight,
            cardLine = CardLineLight,
            line = LineLight,
            pressedAccent = AccentPressLight,
            previewPlate = PreviewPlateLight,
            previewCard = PreviewCardLight,
            skeletonPlate = SkeletonPlateLight,
            skeletonSheen = SkeletonSheenLight,
        ),
        palette = MelonPaletteColors(
            coral = PaletteCoralLight,
            amber = PaletteAmberLight,
            magenta = PaletteMagentaLight,
            teal = PaletteTealLight,
            plum = PalettePlumLight,
            rose = PaletteRoseLight,
            sky = PaletteSkyLight,
            emerald = PaletteEmeraldLight,
            indigo = PaletteIndigoLight,
            mustard = PaletteMustardLight,
            violet = PaletteVioletLight,
            green = PaletteGreenLight,
            jade = PaletteJadeLight,
            orange = PaletteOrangeLight,
        ),
        fixed = MelonFixedDefaults,
        verdict = MelonVerdictDefaults,
        vault = MelonVaultDefaults,
        retro = MelonRetroDefaults,
        status = MelonStatusColors(
            ok = StatusOkLight,
            warn = StatusWarnLight,
            bad = StatusBadLight,
        ),
        transit = MelonTransitColors(
            line003 = TransitLine003Light,
            line087 = TransitLine087Light,
            line088 = TransitLine088Light,
            waiting = TransitWaitingLight,
            unknownLine = Ink3Light,
        ),
    )

internal fun melonColorsDark() =
    MelonColors(
        brand = MelonBrandDefaults,
        surface = MelonSurfaceColors(
            card = CardDark,
            cardLine = CardLineDark,
            line = LineDark,
            pressedAccent = AccentPressDark,
            previewPlate = PreviewPlateDark,
            previewCard = PreviewCardDark,
            skeletonPlate = SkeletonPlateDark,
            skeletonSheen = SkeletonSheenDark,
        ),
        palette = MelonPaletteColors(
            coral = PaletteCoralDark,
            amber = PaletteAmberDark,
            magenta = PaletteMagentaDark,
            teal = PaletteTealDark,
            plum = PalettePlumDark,
            rose = PaletteRoseDark,
            sky = PaletteSkyDark,
            emerald = PaletteEmeraldDark,
            indigo = PaletteIndigoDark,
            mustard = PaletteMustardDark,
            violet = PaletteVioletDark,
            green = PaletteGreenDark,
            jade = PaletteJadeDark,
            orange = PaletteOrangeDark,
        ),
        fixed = MelonFixedDefaults,
        verdict = MelonVerdictDefaults,
        vault = MelonVaultDefaults,
        retro = MelonRetroDefaults,
        status = MelonStatusColors(
            ok = StatusOkDark,
            warn = StatusWarnDark,
            bad = StatusBadDark,
        ),
        transit = MelonTransitColors(
            line003 = TransitLine003Dark,
            line087 = TransitLine087Dark,
            line088 = TransitLine088Dark,
            waiting = TransitWaitingDark,
            unknownLine = Ink3Dark,
        ),
    )

internal val LocalMelonColors = compositionLocalOf<MelonColors> {
    error("MelonColors not provided — wrap your content in MelonTheme { … }")
}

val MaterialTheme.melon: MelonColors
    @Composable
    @ReadOnlyComposable
    get() = LocalMelonColors.current
