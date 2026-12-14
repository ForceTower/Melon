package dev.forcetower.unes.ui.feature.retrospective

import android.provider.Settings
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.TrendingDown
import androidx.compose.material.icons.automirrored.rounded.TrendingUp
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectiveDeck
import dev.forcetower.unes.R
import dev.forcetower.unes.designsystem.foundation.Mesh
import dev.forcetower.unes.designsystem.foundation.MeshVariant
import dev.forcetower.unes.designsystem.foundation.fadeUpOnAppear
import dev.forcetower.unes.designsystem.foundation.scaleInOnAppear
import dev.forcetower.unes.designsystem.theme.MelonMotion
import dev.forcetower.unes.designsystem.theme.MelonTheme
import dev.forcetower.unes.designsystem.theme.melon
import dev.forcetower.unes.ui.feature.disciplines.formatGrade
import kotlin.math.roundToInt
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

// The system's "remove animations" switch, read once per story: count-ups,
// draws and the auto-advance all settle at their end state under it.
internal val LocalRetroReduceMotion = staticCompositionLocalOf { false }

@Composable
internal fun rememberSystemReduceMotion(): Boolean {
    val resolver = LocalContext.current.contentResolver
    return remember(resolver) {
        Settings.Global.getFloat(resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
    }
}

// The story's type is the app sans at the design's point sizes, white on
// night; `tabular` lines digits up the way iOS `monospacedDigit()` does.
@Composable
@ReadOnlyComposable
internal fun retroText(
    size: TextUnit,
    weight: FontWeight,
    tracking: TextUnit = 0.sp,
    lineHeight: TextUnit = size * 1.2f,
    tabular: Boolean = false,
): TextStyle =
    MaterialTheme.typography.bodyLarge.copy(
        fontSize = size,
        fontWeight = weight,
        letterSpacing = tracking,
        lineHeight = lineHeight,
        fontFeatureSettings = if (tabular) "tnum" else null,
    )

@Composable
@ReadOnlyComposable
internal fun retroNumeral(
    size: TextUnit,
    tracking: TextUnit,
): TextStyle = retroText(size, FontWeight.ExtraBold, tracking = tracking, tabular = true)

@Composable
@ReadOnlyComposable
internal fun String.uppercased(): String = uppercase(LocalConfiguration.current.locales[0])

// "+0,4" / "−0,4", with the typographic minus the design uses.
internal fun retroSigned(value: Double): String = (if (value >= 0) "+" else "−") + formatGrade(kotlin.math.abs(value))

internal fun Modifier.retroFadeUp(delayMs: Int): Modifier = fadeUpOnAppear(delayMs = delayMs, fromOffset = 16.dp)

internal fun Modifier.retroPopIn(
    delayMs: Int,
    fromScale: Float = 0.92f,
): Modifier = scaleInOnAppear(delayMs = delayMs, durationMs = 600, fromScale = fromScale)

// Dims the mesh toward the edges, leaving a lit spot near the top.
internal fun Modifier.retroVeil(
    color: Color,
    centerY: Float,
    startRadius: Dp,
    endRadius: Dp,
): Modifier =
    drawWithCache {
        val end = endRadius.toPx()
        val brush = Brush.radialGradient(
            colorStops = arrayOf(startRadius.toPx() / end to Color.Transparent, 1f to color),
            center = Offset(size.width / 2f, size.height * centerY),
            radius = end,
        )
        onDrawBehind { drawRect(brush) }
    }

@Composable
internal fun RetroCountUp(
    target: Double,
    modifier: Modifier = Modifier,
    decimals: Int = 0,
    delayMs: Int = 120,
    durationMs: Int = 1150,
    content: @Composable (String) -> Unit,
) {
    val reduceMotion = LocalRetroReduceMotion.current
    val progress = remember { Animatable(if (reduceMotion) 1f else 0f) }
    LaunchedEffect(target) {
        if (reduceMotion) return@LaunchedEffect
        delay(delayMs.toLong())
        progress.animateTo(1f, tween(durationMs, easing = MelonMotion.GlideEasing))
    }
    val value = target * progress.value
    Box(modifier) {
        content(if (decimals == 0) value.roundToInt().toString() else formatGrade(value))
    }
}

@Composable
internal fun RetroProgressRing(
    percent: Int,
    modifier: Modifier = Modifier,
    size: Dp = 200.dp,
    stroke: Dp = 14.dp,
    content: @Composable BoxScope.() -> Unit,
) {
    val onNight = MaterialTheme.melon.retro.onNight
    val reduceMotion = LocalRetroReduceMotion.current
    val shown = remember { Animatable(if (reduceMotion) 1f else 0f) }
    LaunchedEffect(Unit) {
        if (reduceMotion) return@LaunchedEffect
        delay(200)
        shown.animateTo(1f, tween(1300, easing = MelonMotion.GlideEasing))
    }
    Box(modifier = modifier.size(size), contentAlignment = Alignment.Center) {
        CircularProgressIndicator(
            progress = { shown.value * percent / 100f },
            modifier = Modifier.fillMaxSize(),
            color = onNight,
            strokeWidth = stroke,
            trackColor = onNight.copy(alpha = 0.16f),
            strokeCap = StrokeCap.Round,
            gapSize = 0.dp,
        )
        content()
    }
}

@Composable
internal fun RetroScoreChart(
    points: List<Double>,
    up: Boolean,
    modifier: Modifier = Modifier,
    width: Dp = 260.dp,
    height: Dp = 92.dp,
) {
    val retro = MaterialTheme.melon.retro
    val line = if (up) retro.rise else retro.dip
    val reduceMotion = LocalRetroReduceMotion.current
    val settled = if (reduceMotion) 1f else 0f
    val drawn = remember { Animatable(settled) }
    val area = remember { Animatable(settled) }
    val dot = remember { Animatable(settled) }
    val ping = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        if (reduceMotion) return@LaunchedEffect
        launch {
            delay(180)
            drawn.animateTo(1f, tween(1150, easing = MelonMotion.GlideEasing))
        }
        launch {
            delay(700)
            area.animateTo(1f, tween(500, easing = FastOutSlowInEasing))
        }
        launch {
            delay(1000)
            dot.animateTo(1f, tween(500, easing = MelonMotion.PopEasing))
        }
        launch {
            delay(1200)
            while (true) {
                ping.snapTo(0f)
                ping.animateTo(1f, tween(2000, easing = LinearOutSlowInEasing))
            }
        }
    }

    Canvas(modifier = modifier.size(width, height)) {
        val coords = chartCoordinates(points, size)
        val first = coords.firstOrNull() ?: return@Canvas
        val last = coords.last()
        val stroke = Path().apply {
            moveTo(first.x, first.y)
            coords.drop(1).forEach { lineTo(it.x, it.y) }
        }
        val fill = Path().apply {
            addPath(stroke)
            lineTo(last.x, size.height)
            lineTo(first.x, size.height)
            close()
        }
        drawPath(
            path = fill,
            brush = Brush.verticalGradient(listOf(line.copy(alpha = 0.28f), line.copy(alpha = 0f))),
            alpha = area.value,
        )
        val measure = PathMeasure().apply { setPath(stroke, false) }
        val trimmed = Path()
        measure.getSegment(0f, measure.length * drawn.value, trimmed, true)
        drawPath(
            path = trimmed,
            color = line,
            style = Stroke(width = 3.2.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round),
        )

        val radius = 6.5.dp.toPx()
        drawCircle(color = line, radius = radius * dot.value, center = last)
        drawCircle(
            color = line.copy(alpha = 0.5f),
            radius = radius * (1f + 1.4f * ping.value) - 1.dp.toPx(),
            center = last,
            alpha = 0.6f * (1f - ping.value) * dot.value,
            style = Stroke(width = 2.dp.toPx()),
        )
    }
}

private fun chartCoordinates(
    points: List<Double>,
    size: Size,
): List<Offset> {
    if (points.size < 2) return points.map { Offset(size.width / 2f, size.height / 2f) }
    val min = points.min() - 0.4
    val max = points.max() + 0.4
    return points.mapIndexed { index, value ->
        Offset(
            x = index.toFloat() / (points.size - 1) * size.width,
            y = size.height - ((value - min) / (max - min)).toFloat() * size.height,
        )
    }
}

@Composable
internal fun RetroPill(
    color: Color,
    contentColor: Color,
    modifier: Modifier = Modifier,
    content: @Composable RowScope.() -> Unit,
) {
    Surface(modifier = modifier, shape = CircleShape, color = color, contentColor = contentColor) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
            content = content,
        )
    }
}

@Composable
internal fun RetroTrendChip(
    score: RetrospectiveDeck.ScoreCard,
    modifier: Modifier = Modifier,
) {
    val retro = MaterialTheme.melon.retro
    if (score.isFirst) {
        RetroPill(color = retro.onNight.copy(alpha = 0.16f), contentColor = retro.onNight, modifier = modifier) {
            Icon(imageVector = Icons.Rounded.AutoAwesome, contentDescription = null, modifier = Modifier.size(14.dp))
            Text(
                text = stringResource(R.string.retro_score_first_chip),
                style = retroText(14.sp, FontWeight.Bold),
            )
        }
    } else {
        val tone = if (score.isDown) retro.dip else retro.rise
        RetroPill(color = tone.copy(alpha = 0.15f), contentColor = tone, modifier = modifier) {
            Icon(
                imageVector = if (score.isDown) {
                    Icons.AutoMirrored.Rounded.TrendingDown
                } else {
                    Icons.AutoMirrored.Rounded.TrendingUp
                },
                contentDescription = null,
                modifier = Modifier.size(16.dp),
            )
            Text(
                text = stringResource(R.string.retro_score_delta_chip, retroSigned(score.delta ?: 0.0)),
                style = retroText(15.sp, FontWeight.ExtraBold),
            )
        }
    }
}

@Composable
internal fun RetroGlassButton(
    icon: ImageVector,
    contentDescription: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    size: Dp = 38.dp,
) {
    val onNight = MaterialTheme.melon.retro.onNight
    FilledIconButton(
        onClick = onClick,
        modifier = modifier.size(size),
        colors = IconButtonDefaults.filledIconButtonColors(
            containerColor = onNight.copy(alpha = 0.16f),
            contentColor = onNight,
        ),
    ) {
        Icon(imageVector = icon, contentDescription = contentDescription, modifier = Modifier.size(size * 0.46f))
    }
}

@Composable
internal fun RetroUnesMark(
    modifier: Modifier = Modifier,
    size: TextUnit = 20.sp,
) {
    val brand = MaterialTheme.melon.brand
    val dot = with(LocalDensity.current) { (size * 0.26f).toDp() }
    val gap = with(LocalDensity.current) { (size * 0.16f).toDp() }
    Row(modifier = modifier) {
        Text(
            text = stringResource(R.string.retro_wordmark),
            style = retroText(size, FontWeight.ExtraBold, tracking = size * -0.05f),
            color = MaterialTheme.melon.retro.onNight,
            modifier = Modifier.alignByBaseline(),
        )
        Spacer(Modifier.width(gap))
        Box(
            modifier = Modifier
                .alignBy { it.measuredHeight }
                .size(dot)
                .background(Brush.linearGradient(listOf(brand.amber, brand.coral, brand.magenta)), CircleShape),
        )
    }
}

// The design's content insets: 108dp below the chrome, 120dp above the
// action band, inside the system bars.
@Composable
internal fun RetroCardShell(
    mesh: MeshVariant,
    modifier: Modifier = Modifier,
    dim: Float = 0.74f,
    content: @Composable ColumnScope.() -> Unit,
) {
    val retro = MaterialTheme.melon.retro
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(retro.night),
    ) {
        Mesh(variant = mesh, modifier = Modifier.fillMaxSize())
        Box(
            modifier = Modifier
                .fillMaxSize()
                .retroVeil(retro.veil.copy(alpha = dim), centerY = 0.04f, startRadius = 60.dp, endRadius = 720.dp),
        )
        Column(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(start = 30.dp, top = 108.dp, end = 30.dp, bottom = 120.dp),
            content = content,
        )
    }
}

@Composable
internal fun RetroEyebrow(
    text: String,
    delayMs: Int = 50,
) {
    Text(
        text = text.uppercased(),
        style = retroText(12.5.sp, FontWeight.Bold, tracking = 2.sp),
        color = MaterialTheme.melon.retro.onNight.copy(alpha = 0.72f),
        modifier = Modifier.retroFadeUp(delayMs),
    )
}

@Composable
internal fun RetroCaption(
    text: String,
    modifier: Modifier = Modifier,
    delayMs: Int = 500,
) {
    Text(
        text = text,
        style = retroText(16.sp, FontWeight.Medium, lineHeight = 22.sp),
        color = MaterialTheme.melon.retro.onNight.copy(alpha = 0.86f),
        modifier = modifier
            .retroFadeUp(delayMs)
            .widthIn(max = 300.dp),
    )
}

@Preview
@Composable
private fun RetroUiPreview() {
    MelonTheme(darkTheme = true) {
        val score = RetrospectiveDeck.ScoreCard(value = 7.8, previous = 7.4, series = listOf(6.9, 7.1, 7.0, 7.4, 7.8))
        Column(
            modifier = Modifier
                .background(MaterialTheme.melon.retro.night)
                .padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            RetroUnesMark(size = 22.sp)
            RetroTrendChip(score = score)
            RetroScoreChart(points = score.series, up = true)
            RetroProgressRing(percent = 94, size = 160.dp, stroke = 12.dp) {
                Text(
                    text = stringResource(R.string.retro_percent_format, "94"),
                    style = retroText(36.sp, FontWeight.ExtraBold),
                    color = MaterialTheme.melon.retro.onNight,
                )
            }
        }
    }
}
