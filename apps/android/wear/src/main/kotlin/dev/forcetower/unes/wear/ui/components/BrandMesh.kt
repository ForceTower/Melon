package dev.forcetower.unes.wear.ui.components

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.painter.Painter
import androidx.wear.compose.material3.MaterialTheme
import dev.forcetower.unes.wear.theme.melon

@Composable
internal fun rememberBrandMeshPainter(): Painter {
    val melon = MaterialTheme.melon
    return remember(melon) {
        BrandMeshPainter(
            base = melon.colors.brand.plum,
            startGlow = melon.colors.brand.magenta,
            endGlow = melon.colors.brand.coral,
            scrimStart = melon.heroScrimStart,
            scrimEnd = melon.heroScrimEnd,
        )
    }
}

private class BrandMeshPainter(
    private val base: Color,
    private val startGlow: Color,
    private val endGlow: Color,
    private val scrimStart: Color,
    private val scrimEnd: Color,
) : Painter() {
    override val intrinsicSize: Size = Size.Unspecified

    override fun DrawScope.onDraw() {
        drawRect(base)
        drawRect(
            Brush.radialGradient(
                colors = listOf(startGlow, startGlow.copy(alpha = 0f)),
                center = Offset.Zero,
                radius = size.width * 0.75f,
            ),
        )
        drawRect(
            Brush.radialGradient(
                colors = listOf(endGlow, endGlow.copy(alpha = 0f)),
                center = Offset(size.width, 0f),
                radius = size.width * 0.7f,
            ),
        )
        drawRect(
            Brush.linearGradient(
                colors = listOf(scrimStart, scrimEnd),
                start = Offset.Zero,
                end = Offset(size.width, size.height),
            ),
        )
    }
}
