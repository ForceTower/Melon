package dev.forcetower.unes.wear.ui.feature.impact

import android.os.SystemClock
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.changedToUp
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.rotary.onRotaryScrollEvent
import androidx.compose.ui.keepScreenOn
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.core.graphics.createBitmap
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import androidx.wear.compose.foundation.requestFocusOnHierarchyActive
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.ScreenScaffold
import androidx.wear.compose.material3.Text
import androidx.wear.tooling.preview.devices.WearDevices
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.theme.WearTheme
import dev.forcetower.unes.wear.theme.melon
import dev.forcetower.unes.wear.theme.monoFontFamily
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlinx.coroutines.delay

@Composable
internal fun ImpactScreen() {
    val viewModel: ImpactViewModel = hiltViewModel()
    ImpactContent(game = viewModel.game, onGameEnded = viewModel::onGameEnded)
}

internal const val IMPACT_LCD_TAG = "impact-lcd"

private data class ImpactHud(
    val phase: ImpactGame.Phase,
    val lives: Int,
    val score: Int,
    val level: Int,
    val bonus: Int,
    val weapon: Int,
    val bossHealth: Float?,
    val best: Int,
    val newRecord: Boolean,
)

private fun ImpactGame.hud() =
    ImpactHud(
        phase = phase,
        lives = player.lives,
        score = player.score,
        level = level,
        bonus = player.bonus,
        weapon = player.weapon,
        bossHealth = bossHealth,
        best = best,
        newRecord = newRecord,
    )

private class ImpactLcd(
    private val backlight: Int,
    private val ink: Int,
) {
    private val colors = IntArray(ImpactGame.SCREEN_WIDTH * ImpactGame.SCREEN_HEIGHT)
    private val bitmap = createBitmap(ImpactGame.SCREEN_WIDTH, ImpactGame.SCREEN_HEIGHT)
    val image = bitmap.asImageBitmap()

    fun render(pixels: BooleanArray) {
        for (index in colors.indices) colors[index] = if (pixels[index]) ink else backlight
        bitmap.setPixels(colors, 0, ImpactGame.SCREEN_WIDTH, 0, 0, ImpactGame.SCREEN_WIDTH, ImpactGame.SCREEN_HEIGHT)
    }
}

// The ship's row as the input moves it, kept fractional between ticks.
private class ShipInput(
    var row: Float,
)

@Composable
internal fun ImpactContent(
    game: ImpactGame,
    onGameEnded: () -> Unit,
    running: Boolean = true,
) {
    val haptics = LocalHapticFeedback.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val backlight = MaterialTheme.colorScheme.onBackground.toArgb()
    val ink = MaterialTheme.colorScheme.background.toArgb()
    val lcd = remember(game, backlight, ink) { ImpactLcd(backlight, ink).apply { render(game.pixels) } }
    val ship = remember(game) { ShipInput(game.player.y.toFloat()) }
    var hud by remember(game) { mutableStateOf(game.hud()) }
    var frame by remember(game) { mutableIntStateOf(0) }
    var shipResets by remember(game) { mutableIntStateOf(game.shipResets) }

    fun publish() {
        for (event in game.drainEvents()) {
            when (event) {
                ImpactGame.Event.Started -> haptics.performHapticFeedback(HapticFeedbackType.Confirm)
                ImpactGame.Event.BonusFired -> haptics.performHapticFeedback(HapticFeedbackType.SegmentTick)
                ImpactGame.Event.LifeLost -> haptics.performHapticFeedback(HapticFeedbackType.Reject)
                is ImpactGame.Event.GameEnded -> {
                    haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                    onGameEnded()
                }
            }
        }
        lcd.render(game.pixels)
        if (game.shipResets != shipResets || ship.row.roundToInt() != game.player.y) {
            shipResets = game.shipResets
            ship.row = game.player.y.toFloat()
        }
        hud = game.hud()
        frame += 1
    }

    fun moveShip(rows: Float) {
        ship.row = (ship.row + rows).coerceIn(0f, (ImpactGame.SCREEN_HEIGHT - 1).toFloat())
        game.setShipY(ship.row.roundToInt())
    }

    LaunchedEffect(game, lcd, running, lifecycleOwner) {
        if (!running) return@LaunchedEffect
        lifecycleOwner.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            while (true) {
                val started = SystemClock.uptimeMillis()
                game.tick()
                publish()
                delay((TICK_MILLIS - (SystemClock.uptimeMillis() - started)).coerceAtLeast(1))
            }
        }
    }

    val rotaryStep = with(LocalDensity.current) { RotaryPerRow.toPx() }
    val dragStep = with(LocalDensity.current) { DragPerRow.toPx() }
    val tapSlop = with(LocalDensity.current) { TapSlop.toPx() }

    ScreenScaffold(timeText = {}) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.background)
                .then(if (hud.phase == ImpactGame.Phase.Playing) Modifier.keepScreenOn() else Modifier)
                .pointerInput(game, lcd) {
                    awaitEachGesture {
                        val down = awaitFirstDown(requireUnconsumed = false)
                        var last = down.position
                        var travelled = 0f
                        while (true) {
                            val change = awaitPointerEvent().changes.firstOrNull { it.id == down.id } ?: break
                            val delta = change.position - last
                            last = change.position
                            travelled += abs(delta.x) + abs(delta.y)
                            if (travelled > tapSlop) moveShip(delta.y / dragStep)
                            if (change.changedToUp()) {
                                if (travelled <= tapSlop) {
                                    game.tap()
                                    publish()
                                }
                                break
                            }
                        }
                    }
                }
                .requestFocusOnHierarchyActive()
                .onRotaryScrollEvent { event ->
                    moveShip(event.verticalScrollPixels / rotaryStep)
                    true
                }
                .focusable(),
            contentAlignment = Alignment.Center,
        ) {
            if (hud.phase == ImpactGame.Phase.GameOver) {
                GameOver(hud = hud, blinkOn = (frame / 5) % 2 == 0)
            } else {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    val playing = hud.phase == ImpactGame.Phase.Playing
                    if (playing) TopBar(hud, Modifier.fillMaxWidth(0.66f).height(18.dp))
                    Spacer(Modifier.height(4.dp))
                    Canvas(
                        Modifier
                            .fillMaxWidth(0.82f)
                            .aspectRatio(ImpactGame.SCREEN_WIDTH.toFloat() / ImpactGame.SCREEN_HEIGHT)
                            .border(1.dp, MaterialTheme.colorScheme.outline)
                            .testTag(IMPACT_LCD_TAG),
                    ) {
                        // Reading the frame count redraws the bitmap, which changes in place.
                        if (frame >= 0) {
                            drawImage(
                                image = lcd.image,
                                dstSize = IntSize(size.width.roundToInt(), size.height.roundToInt()),
                                filterQuality = FilterQuality.None,
                            )
                        }
                    }
                    Spacer(Modifier.height(4.dp))
                    if (playing) WeaponBar(hud)
                }
            }
        }
    }
}

@Composable
private fun TopBar(
    hud: ImpactHud,
    modifier: Modifier = Modifier,
) {
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        Row(Modifier.width(36.dp), horizontalArrangement = Arrangement.spacedBy(2.dp)) {
            repeat(hud.lives.coerceAtLeast(0)) {
                ImpactSpriteImage(ImpactData.heart, pixel = 1.5.dp, color = MaterialTheme.melon.colors.brand.coral)
            }
        }
        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
            val bossHealth = hud.bossHealth
            if (bossHealth != null) {
                BossBar(bossHealth)
            } else {
                Text(
                    text = stringResource(R.string.impact_stage, hud.level + 1),
                    style = MaterialTheme.typography.bodyExtraSmall.mono(),
                    color = MaterialTheme.melon.muted,
                    maxLines = 1,
                )
            }
        }
        Text(
            text = padded(hud.score),
            style = MaterialTheme.typography.bodySmall.mono(),
            color = MaterialTheme.colorScheme.onBackground,
            maxLines = 1,
        )
    }
}

@Composable
private fun BossBar(health: Float) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            text = stringResource(R.string.impact_boss),
            style = MaterialTheme.typography.labelSmall.mono(),
            color = MaterialTheme.melon.colors.brand.coral,
            maxLines = 1,
        )
        Box(
            Modifier
                .size(width = 40.dp, height = 3.dp)
                .clip(CircleShape)
                .background(MaterialTheme.melon.progressTrack),
        ) {
            Box(
                Modifier
                    .fillMaxHeight()
                    .fillMaxWidth(health.coerceIn(0f, 1f))
                    .background(MaterialTheme.melon.colors.brand.coral),
            )
        }
    }
}

@Composable
private fun WeaponBar(hud: ImpactHud) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
            Text(
                text = stringResource(R.string.impact_weapon),
                style = MaterialTheme.typography.bodyExtraSmall.mono(),
                color = MaterialTheme.melon.muted,
            )
            ImpactSpriteImage(
                sprite = when (hud.weapon) {
                    ImpactGame.WEAPON_BEAM -> ImpactData.beamIcon
                    ImpactGame.WEAPON_WALL -> ImpactData.wallIcon
                    else -> ImpactData.missileIcon
                },
                pixel = 2.dp,
                color = MaterialTheme.melon.colors.brand.coral,
            )
            Text(
                text = stringResource(R.string.impact_bonus_count, hud.bonus),
                style = MaterialTheme.typography.bodySmall.mono(),
                color = MaterialTheme.colorScheme.onBackground,
            )
        }
        Text(
            text = stringResource(R.string.impact_bonus_hint),
            style = MaterialTheme.typography.bodyExtraSmall,
            color = MaterialTheme.melon.muted,
            maxLines = 1,
        )
    }
}

@Composable
private fun GameOver(
    hud: ImpactHud,
    blinkOn: Boolean,
) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            text = stringResource(R.string.impact_game_over),
            style = MaterialTheme.typography.labelLarge.mono(),
            color = MaterialTheme.melon.colors.brand.coral,
        )
        Text(
            text = padded(hud.score),
            modifier = Modifier.padding(top = 4.dp),
            style = MaterialTheme.typography.numeralMedium.mono(),
            color = MaterialTheme.colorScheme.onBackground,
        )
        Text(
            text = stringResource(R.string.impact_points),
            style = MaterialTheme.typography.labelSmall.mono(),
            color = MaterialTheme.melon.muted,
        )
        Text(
            text = stringResource(
                if (hud.newRecord) R.string.impact_new_record else R.string.impact_record,
                padded(hud.best),
            ),
            modifier = Modifier.padding(top = 6.dp),
            style = MaterialTheme.typography.bodyExtraSmall.mono(),
            color = if (hud.newRecord) MaterialTheme.melon.colors.status.ok else MaterialTheme.melon.muted,
        )
        Text(
            text = stringResource(R.string.impact_tap_to_play),
            modifier = Modifier.padding(top = 8.dp),
            style = MaterialTheme.typography.bodySmall.mono(),
            color = if (blinkOn) MaterialTheme.melon.colors.brand.coral else Color.Transparent,
        )
    }
}

// Long-pressed, so a stray tap while scrolling doesn't open the game.
@Composable
internal fun ImpactShipTrigger(
    onOpen: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val label = stringResource(R.string.impact_title)
    Box(
        modifier
            .combinedClickable(role = Role.Button, onLongClick = onOpen, onClick = {})
            .semantics { contentDescription = label }
            .padding(6.dp),
    ) {
        ImpactSpriteImage(ImpactData.playerShip, pixel = 1.5.dp, color = MaterialTheme.melon.colors.brand.coral)
    }
}

@Composable
private fun ImpactSpriteImage(
    sprite: ImpactSprite,
    pixel: Dp,
    color: Color,
    modifier: Modifier = Modifier,
) {
    Canvas(modifier.size(width = pixel * sprite.width, height = pixel * sprite.height)) {
        val side = pixel.toPx()
        for (row in 0 until sprite.height) {
            for (column in 0 until sprite.width) {
                if (sprite.lit(column, row)) {
                    drawRect(color, topLeft = Offset(column * side, row * side), size = Size(side, side))
                }
            }
        }
    }
}

@Composable
private fun TextStyle.mono() = copy(fontFamily = MaterialTheme.typography.monoFontFamily)

private fun padded(score: Int): String = score.toString().padStart(5, '0')

private const val TICK_MILLIS = 1000L / ImpactGame.TICKS_PER_SECOND
private val RotaryPerRow = 5.dp
private val DragPerRow = 2.dp
private val TapSlop = 8.dp

@Preview(device = WearDevices.SMALL_ROUND, showSystemUi = true)
@Composable
private fun ImpactPreview() {
    val game = remember {
        ImpactGame(best = 1250).apply {
            tap()
            repeat(120) { tick() }
        }
    }
    WearTheme { ImpactContent(game = game, onGameEnded = {}, running = false) }
}
