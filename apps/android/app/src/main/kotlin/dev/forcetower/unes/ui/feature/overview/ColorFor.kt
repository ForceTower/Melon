package dev.forcetower.unes.ui.feature.overview

import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.graphics.Color
import dev.forcetower.unes.designsystem.foundation.MeshVariant
import dev.forcetower.unes.designsystem.theme.MelonPaletteColors
import dev.forcetower.unes.designsystem.theme.melon
import kotlin.math.absoluteValue

internal object ColorFor {
    @Composable
    @ReadOnlyComposable
    fun discipline(code: String): Color = discipline(MaterialTheme.melon.palette, code)

    fun discipline(
        palette: MelonPaletteColors,
        code: String,
    ): Color = palette.forDiscipline(code)

    fun meshVariant(code: String): MeshVariant {
        val variants = listOf(MeshVariant.Cool, MeshVariant.Warm, MeshVariant.Rose)
        return variants[stableHash(code).absoluteValue % variants.size]
    }

    // The same djb2 as `MelonPaletteColors.forDiscipline`.
    private fun stableHash(s: String): Int {
        var h = 5381
        for (c in s) h = ((h shl 5) + h) + c.code
        return h
    }
}
