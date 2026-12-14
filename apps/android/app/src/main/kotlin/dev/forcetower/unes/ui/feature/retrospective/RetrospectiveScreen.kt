package dev.forcetower.unes.ui.feature.retrospective

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectiveDeck
import dev.forcetower.unes.R
import dev.forcetower.unes.designsystem.foundation.Mesh
import dev.forcetower.unes.designsystem.foundation.MeshVariant
import dev.forcetower.unes.designsystem.theme.MelonMotion
import dev.forcetower.unes.designsystem.theme.MelonTheme
import dev.forcetower.unes.designsystem.theme.melon
import kotlin.math.abs

@Composable
internal fun RetrospectiveScreen(
    semesterCode: String,
    onClose: () -> Unit,
) {
    val vm: RetrospectiveViewModel = hiltViewModel()
    val state by vm.state.collectAsStateWithLifecycle()
    val reduceMotion = rememberSystemReduceMotion()
    LaunchedEffect(semesterCode) { vm.onIntent(RetrospectiveIntent.Load(semesterCode, reduceMotion)) }

    CompositionLocalProvider(LocalRetroReduceMotion provides reduceMotion) {
        RetrospectiveContent(state = state, onIntent = vm::onIntent, onClose = onClose)
    }
}

@Composable
internal fun RetrospectiveContent(
    state: RetrospectiveUiState,
    onIntent: (RetrospectiveIntent) -> Unit,
    onClose: () -> Unit,
) {
    val deck = state.deck
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.melon.retro.night),
    ) {
        when {
            deck != null -> {
                AnimatedContent(
                    targetState = state.currentCard,
                    transitionSpec = {
                        val spec = tween<Float>(500, easing = MelonMotion.GlideEasing)
                        (fadeIn(spec) + scaleIn(spec, initialScale = 1.04f)) togetherWith
                            (fadeOut(spec) + scaleOut(spec, targetScale = 1.04f))
                    },
                    label = "retro-card",
                ) { card ->
                    RetroCardFor(card = card, deck = deck, onShare = { onIntent(RetrospectiveIntent.ShareTapped) })
                }
                if (!state.isShowingAnnounce) {
                    PressLayer(card = state.currentCard, onIntent = onIntent)
                    Chrome(state = state, onIntent = onIntent, onClose = onClose)
                }
                AnimatedVisibility(
                    visible = state.isShowingAnnounce,
                    enter = fadeIn(tween(500, easing = MelonMotion.GlideEasing)),
                    exit = fadeOut(tween(500, easing = MelonMotion.GlideEasing)),
                ) {
                    RetroAnnounce(deck = deck, onEnter = { onIntent(RetrospectiveIntent.AnnounceEnterTapped) })
                }
            }
            state.isLoaded -> EmptyState(onClose = onClose, modifier = Modifier.align(Alignment.Center))
        }
    }

    if (deck != null && state.isSharePresented) {
        RetroShareSheet(
            deck = deck,
            card = state.currentCard,
            firstName = state.firstName,
            onDismiss = { onIntent(RetrospectiveIntent.ShareDismissed) },
        )
    }
}

@Composable
private fun RetroCardFor(
    card: RetroCard,
    deck: RetrospectiveDeck,
    onShare: () -> Unit,
) {
    when (card) {
        RetroCard.Abertura -> RetroCardAbertura(deck)
        RetroCard.Notas -> deck.grades?.let { RetroCardNotas(it) }
        RetroCard.Frequencia -> deck.attendance?.let { RetroCardFrequencia(it) }
        RetroCard.Conquista -> deck.victory?.let { RetroCardConquista(it) }
        RetroCard.Score -> deck.score?.let { RetroCardScore(it) }
        RetroCard.Turma -> deck.turma?.let { RetroCardTurma(it) }
        RetroCard.Encerramento -> RetroCardEncerramento(deck, onShare)
    }
}

// Tap the left third to rewind and anywhere else to advance; hold to pause.
// It leaves the top chrome and the bottom action band free, and the closing
// card's share button sits higher than the usual band.
@Composable
private fun PressLayer(
    card: RetroCard,
    onIntent: (RetrospectiveIntent) -> Unit,
) {
    val slop = with(LocalDensity.current) { 12.dp.toPx() }
    Box(
        modifier = Modifier
            .fillMaxSize()
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .padding(top = 96.dp, bottom = if (card == RetroCard.Encerramento) 220.dp else 116.dp)
            .pointerInput(slop) {
                awaitEachGesture {
                    val down = awaitFirstDown()
                    onIntent(RetrospectiveIntent.PressBegan)
                    var moved = false
                    var liftX = down.position.x
                    do {
                        val change = awaitPointerEvent().changes.firstOrNull { it.id == down.id } ?: break
                        liftX = change.position.x
                        if (abs(change.position.x - down.position.x) > slop) moved = true
                    } while (change.pressed)
                    onIntent(RetrospectiveIntent.PressEnded(fraction = liftX / size.width, moved = moved))
                }
            },
    )
}

@Composable
private fun Chrome(
    state: RetrospectiveUiState,
    onIntent: (RetrospectiveIntent) -> Unit,
    onClose: () -> Unit,
) {
    val onNight = MaterialTheme.melon.retro.onNight
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .windowInsetsPadding(WindowInsets.safeDrawing.only(WindowInsetsSides.Top + WindowInsetsSides.Horizontal))
            .padding(start = 16.dp, top = 8.dp, end = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        StoryProgress(state)
        Row(verticalAlignment = Alignment.CenterVertically) {
            RetroGlassButton(
                icon = Icons.Rounded.Close,
                contentDescription = stringResource(R.string.retro_close_a11y),
                onClick = onClose,
            )
            Spacer(Modifier.weight(1f))
            AnimatedVisibility(
                visible = state.showsPausedPill,
                enter = fadeIn(tween(300)),
                exit = fadeOut(tween(300)),
            ) {
                Surface(
                    modifier = Modifier.padding(end = 8.dp),
                    shape = CircleShape,
                    color = onNight.copy(alpha = 0.14f),
                ) {
                    Text(
                        text = stringResource(R.string.retro_paused).uppercased(),
                        style = retroText(12.sp, FontWeight.Bold, tracking = 0.7.sp),
                        color = onNight.copy(alpha = 0.7f),
                        modifier = Modifier.padding(horizontal = 11.dp, vertical = 6.dp),
                    )
                }
            }
            RetroGlassButton(
                icon = Icons.Rounded.Share,
                contentDescription = stringResource(R.string.retro_share_a11y),
                onClick = { onIntent(RetrospectiveIntent.ShareTapped) },
            )
        }
    }
}

// The bar runs on its own clock, restarted with each dwell and held with the
// playback, so it tracks the view model's timer without reading it per frame.
@Composable
private fun StoryProgress(state: RetrospectiveUiState) {
    val onNight = MaterialTheme.melon.retro.onNight
    val reduceMotion = state.reduceMotion
    val current = remember(state.dwell) { Animatable(0f) }
    LaunchedEffect(state.dwell, state.isPaused, reduceMotion) {
        when {
            reduceMotion -> current.snapTo(1f)
            !state.isPaused -> {
                val remaining = (1f - current.value) * RetrospectiveViewModel.CardDuration.inWholeMilliseconds
                current.animateTo(1f, tween(remaining.toInt(), easing = LinearEasing))
            }
        }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        state.cards.indices.forEach { position ->
            LinearProgressIndicator(
                progress = {
                    when {
                        position < state.index -> 1f
                        position == state.index -> current.value
                        else -> 0f
                    }
                },
                modifier = Modifier
                    .weight(1f)
                    .height(3.dp),
                color = onNight,
                trackColor = onNight.copy(alpha = 0.28f),
                strokeCap = StrokeCap.Round,
                gapSize = 0.dp,
                drawStopIndicator = {},
            )
        }
    }
}

@Composable
private fun EmptyState(
    onClose: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val onNight = MaterialTheme.melon.retro.onNight
    Column(
        modifier = modifier.padding(horizontal = 32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Text(
            text = stringResource(R.string.retro_empty_title),
            style = retroText(26.sp, FontWeight.Bold),
            color = onNight,
        )
        Text(
            text = stringResource(R.string.retro_empty_subtitle),
            style = retroText(14.sp, FontWeight.Medium),
            color = onNight.copy(alpha = 0.6f),
            textAlign = TextAlign.Center,
        )
        FilledTonalButton(
            onClick = onClose,
            modifier = Modifier.padding(top = 10.dp),
            colors = ButtonDefaults.filledTonalButtonColors(
                containerColor = onNight.copy(alpha = 0.14f),
                contentColor = onNight,
            ),
        ) {
            Text(text = stringResource(R.string.retro_empty_close), style = retroText(15.sp, FontWeight.Bold))
        }
    }
}

@Composable
internal fun RetroAnnounce(
    deck: RetrospectiveDeck,
    onEnter: () -> Unit,
) {
    val retro = MaterialTheme.melon.retro
    val density = LocalDensity.current
    val labelShadow = Shadow(
        color = retro.veil.copy(alpha = 0.4f),
        offset = Offset(0f, with(density) { 12.dp.toPx() }),
        blurRadius = with(density) { 20.dp.toPx() },
    )
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(retro.night),
    ) {
        Mesh(variant = MeshVariant.Warm, modifier = Modifier.fillMaxSize())
        Box(
            modifier = Modifier
                .fillMaxSize()
                .retroVeil(retro.veil.copy(alpha = 0.76f), centerY = 0.1f, startRadius = 80.dp, endRadius = 700.dp),
        )
        Column(
            modifier = Modifier
                .align(Alignment.Center)
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            RetroUnesMark(modifier = Modifier.retroFadeUp(150), size = 22.sp)
            Text(
                text = stringResource(R.string.retro_announce_lead),
                style = retroText(19.sp, FontWeight.SemiBold, tracking = (-0.2).sp),
                color = retro.onNight.copy(alpha = 0.86f),
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .retroFadeUp(340)
                    .padding(top = 22.dp),
            )
            Text(
                text = stringResource(R.string.retro_announce_kicker).uppercased(),
                style = retroText(15.sp, FontWeight.Bold, tracking = 4.8.sp),
                color = retro.onNight.copy(alpha = 0.6f),
                modifier = Modifier
                    .retroFadeUp(520)
                    .padding(top = 12.dp),
            )
            Text(
                text = deck.semesterLabel,
                style = retroText(76.sp, FontWeight.ExtraBold, tracking = (-4).sp, lineHeight = 80.sp)
                    .copy(shadow = labelShadow),
                color = retro.onNight,
                modifier = Modifier
                    .retroFadeUp(680)
                    .padding(top = 6.dp),
            )
            Text(
                text = stringResource(
                    R.string.retro_announce_sub,
                    pluralStringResource(
                        R.plurals.retro_count_disciplines,
                        deck.glance.disciplines,
                        deck.glance.disciplines,
                    ),
                    pluralStringResource(R.plurals.retro_count_hours, deck.glance.classHours, deck.glance.classHours),
                ),
                style = retroText(15.5.sp, FontWeight.Medium, lineHeight = 21.sp),
                color = retro.onNight.copy(alpha = 0.8f),
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .retroFadeUp(900)
                    .padding(top = 20.dp)
                    .widthIn(max = 290.dp),
            )
            Button(
                onClick = onEnter,
                modifier = Modifier
                    .retroFadeUp(1120)
                    .padding(top = 34.dp),
                colors = ButtonDefaults.buttonColors(containerColor = retro.onNight, contentColor = retro.onPaper),
                elevation = ButtonDefaults.buttonElevation(defaultElevation = 10.dp),
                contentPadding = PaddingValues(horizontal = 32.dp, vertical = 16.dp),
            ) {
                Text(
                    text = stringResource(R.string.retro_announce_enter),
                    style = retroText(16.5.sp, FontWeight.Bold, tracking = (-0.2).sp),
                )
                Spacer(Modifier.width(9.dp))
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                    contentDescription = null,
                    modifier = Modifier.size(18.dp),
                )
            }
            Text(
                text = stringResource(R.string.retro_announce_hint),
                style = retroText(12.5.sp, FontWeight.Medium),
                color = retro.onNight.copy(alpha = 0.5f),
                modifier = Modifier
                    .retroFadeUp(1280)
                    .padding(top = 16.dp),
            )
        }
        FilledTonalButton(
            onClick = onEnter,
            modifier = Modifier
                .align(Alignment.TopEnd)
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(top = 14.dp, end = 18.dp),
            colors = ButtonDefaults.filledTonalButtonColors(
                containerColor = retro.onNight.copy(alpha = 0.14f),
                contentColor = retro.onNight,
            ),
            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
        ) {
            Text(
                text = stringResource(R.string.retro_announce_skip),
                style = retroText(13.5.sp, FontWeight.SemiBold),
            )
        }
    }
}

@Preview
@Composable
private fun RetrospectiveAnnouncePreview() {
    MelonTheme(darkTheme = true) {
        RetroAnnounce(deck = RetrospectiveFixtures.deck, onEnter = {})
    }
}

@Preview
@Composable
private fun RetrospectiveContentPreview() {
    MelonTheme(darkTheme = true) {
        RetrospectiveContent(
            state = RetrospectiveUiState(
                deck = RetrospectiveFixtures.deck,
                isLoaded = true,
                cards = RetroCard.cardsFor(RetrospectiveFixtures.deck),
                index = 1,
                playback = RetroPlayback.Paused,
            ),
            onIntent = {},
            onClose = {},
        )
    }
}
