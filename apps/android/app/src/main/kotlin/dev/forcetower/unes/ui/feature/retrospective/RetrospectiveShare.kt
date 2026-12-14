package dev.forcetower.unes.ui.feature.retrospective

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectiveDeck
import dev.forcetower.unes.R
import dev.forcetower.unes.designsystem.components.rememberExpandedSheetState
import dev.forcetower.unes.designsystem.foundation.Mesh
import dev.forcetower.unes.designsystem.foundation.MeshVariant
import dev.forcetower.unes.designsystem.theme.MelonTheme
import dev.forcetower.unes.designsystem.theme.melon
import dev.forcetower.unes.ui.feature.disciplines.formatGrade
import dev.forcetower.unes.ui.feature.messages.share.recordShareCard
import dev.forcetower.unes.ui.feature.messages.share.shareImage
import dev.forcetower.unes.ui.feature.messages.share.toShareBitmap
import kotlinx.coroutines.launch

private val StoryWidth = 360.dp
private val StoryHeight = 640.dp
private const val PreviewScale = 0.55f
private const val ShareFileName = "retrospectiva-unes.png"

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun RetroShareSheet(
    deck: RetrospectiveDeck,
    card: RetroCard,
    firstName: String,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current
    val layer = rememberGraphicsLayer()
    val scope = rememberCoroutineScope()
    val chooserTitle = stringResource(R.string.retro_share_title)
    val previewShape = RoundedCornerShape(15.dp)

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberExpandedSheetState(),
        containerColor = MaterialTheme.colorScheme.surface,
    ) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(start = 20.dp, end = 20.dp, bottom = 6.dp)) {
                Text(
                    text = stringResource(R.string.retro_share_title),
                    style = MaterialTheme.typography.headlineSmall.copy(fontSize = 20.sp, letterSpacing = (-0.4).sp),
                    color = MaterialTheme.colorScheme.onSurface,
                )
                Text(
                    text = stringResource(R.string.retro_share_format),
                    style = MaterialTheme.typography.bodySmall.copy(fontSize = 13.sp, fontWeight = FontWeight.Medium),
                    color = MaterialTheme.colorScheme.outline,
                )
            }
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 24.dp),
                contentAlignment = Alignment.Center,
            ) {
                // Laid out at the story's full size and scaled down to preview,
                // so the layer records it at export resolution.
                Box(
                    modifier = Modifier
                        .size(StoryWidth * PreviewScale, StoryHeight * PreviewScale)
                        .shadow(18.dp, previewShape)
                        .clip(previewShape),
                ) {
                    RetroStoryRender(
                        deck = deck,
                        card = card,
                        firstName = firstName,
                        modifier = Modifier
                            .requiredSize(StoryWidth, StoryHeight)
                            .graphicsLayer {
                                scaleX = PreviewScale
                                scaleY = PreviewScale
                            }.recordShareCard(layer),
                    )
                }
            }
            Button(
                onClick = {
                    scope.launch {
                        layer.toShareBitmap()?.let { shareImage(context, it, chooserTitle, ShareFileName) }
                    }
                },
                modifier = Modifier
                    .padding(start = 18.dp, end = 18.dp, bottom = 16.dp)
                    .fillMaxWidth()
                    .height(52.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = MaterialTheme.colorScheme.onBackground,
                    contentColor = MaterialTheme.colorScheme.surface,
                ),
            ) {
                Icon(imageVector = Icons.Rounded.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(9.dp))
                Text(
                    text = stringResource(R.string.retro_share_action),
                    style = MaterialTheme.typography.titleSmall.copy(fontSize = 16.sp, letterSpacing = (-0.2).sp),
                )
            }
        }
    }
}

// A 9:16 story of one card, exported at 1080×1920. The font scale is pinned so
// the image comes out the same whatever the reader's text size.
@Composable
internal fun RetroStoryRender(
    deck: RetrospectiveDeck,
    card: RetroCard,
    firstName: String,
    modifier: Modifier = Modifier,
) {
    val retro = MaterialTheme.melon.retro
    val density = LocalDensity.current
    CompositionLocalProvider(LocalDensity provides Density(density.density, fontScale = 1f)) {
        Box(
            modifier = modifier
                .size(StoryWidth, StoryHeight)
                .background(retro.night),
        ) {
            Mesh(variant = storyMesh(deck, card), modifier = Modifier.fillMaxSize())
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .retroVeil(retro.veil.copy(alpha = 0.8f), centerY = 0f, startRadius = 100.dp, endRadius = 760.dp),
            )
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 26.dp, vertical = 30.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    RetroUnesMark(size = 20.sp)
                    Spacer(Modifier.weight(1f))
                    Text(
                        text = stringResource(R.string.retro_story_tag).uppercased(),
                        style = retroText(11.sp, FontWeight.Bold, tracking = 1.4.sp),
                        color = retro.onNight.copy(alpha = 0.66f),
                    )
                }
                Spacer(Modifier.weight(1f))
                StorySlide(deck, card)
                Spacer(Modifier.weight(1f))
                HorizontalDivider(color = retro.onNight.copy(alpha = 0.16f))
                Row(
                    modifier = Modifier.padding(top = 16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = firstName,
                        style = retroText(13.sp, FontWeight.Bold, tracking = (-0.1).sp),
                        color = retro.onNight,
                    )
                    Spacer(Modifier.weight(1f))
                    Text(
                        text = deck.semesterLabel,
                        style = retroText(11.5.sp, FontWeight.Medium),
                        color = retro.onNight.copy(alpha = 0.62f),
                    )
                }
            }
        }
    }
}

private fun storyMesh(
    deck: RetrospectiveDeck,
    card: RetroCard,
): MeshVariant =
    when (card) {
        RetroCard.Abertura, RetroCard.Conquista, RetroCard.Encerramento -> MeshVariant.Warm
        RetroCard.Notas, RetroCard.Turma -> MeshVariant.Sun
        RetroCard.Frequencia -> MeshVariant.Cool
        RetroCard.Score -> if (deck.score?.isDown == true) MeshVariant.Sun else MeshVariant.Fresh
    }

@Composable
private fun StorySlide(
    deck: RetrospectiveDeck,
    card: RetroCard,
) {
    val percent = stringResource(R.string.retro_percent_unit)
    val hours = deck.glance.classHours
    when (card) {
        RetroCard.Abertura -> StoryHero(
            kicker = stringResource(R.string.retro_story_glance_kicker),
            big = deck.glance.disciplines.toString(),
            unit = stringResource(R.string.retro_story_glance_unit),
            sub = pluralStringResource(R.plurals.retro_story_glance_sub, hours, hours),
        )
        RetroCard.Notas -> deck.grades?.let { grades ->
            StoryHero(
                kicker = stringResource(R.string.retro_story_notas_kicker),
                big = formatGrade(grades.media),
                sub = stringResource(
                    R.string.retro_story_notas_sub,
                    formatGrade(grades.bestGrade),
                    grades.bestDiscipline,
                ),
            )
        }
        RetroCard.Frequencia -> deck.attendance?.let { attendance ->
            StoryHero(
                kicker = stringResource(R.string.retro_story_freq_kicker),
                big = attendance.percent.toString(),
                unit = percent,
                sub = when (attendance.missedHours) {
                    0 -> stringResource(R.string.retro_story_freq_sub_zero)
                    else -> pluralStringResource(
                        R.plurals.retro_story_freq_sub,
                        attendance.missedHours,
                        attendance.missedHours,
                    )
                },
            )
        }
        RetroCard.Conquista -> deck.victory?.let { victory ->
            val subRes = if (victory.viaFinal) {
                R.string.retro_story_conquista_sub_final
            } else {
                R.string.retro_story_conquista_sub
            }
            StoryWord(
                kicker = stringResource(R.string.retro_story_conquista_kicker),
                word = victory.discipline,
                sub = stringResource(subRes, formatGrade(victory.grade)),
            )
        }
        RetroCard.Score -> deck.score?.let { score ->
            StoryHero(
                kicker = stringResource(R.string.retro_story_score_kicker),
                big = formatGrade(score.value),
                sub = if (score.isFirst) {
                    stringResource(R.string.retro_story_score_sub_first)
                } else {
                    stringResource(R.string.retro_score_delta_chip, retroSigned(score.delta ?: 0.0))
                },
            )
        }
        RetroCard.Turma -> deck.turma?.let { turma ->
            StoryHero(
                kicker = stringResource(R.string.retro_turma_eyebrow),
                big = turma.percentile.toString(),
                unit = percent,
                sub = stringResource(R.string.retro_story_turma_sub, turma.discipline),
            )
        }
        RetroCard.Encerramento -> StoryRecap(deck)
    }
}

@Composable
private fun StoryKicker(text: String) {
    Text(
        text = text,
        style = retroText(15.sp, FontWeight.SemiBold),
        color = MaterialTheme.melon.retro.onNight.copy(alpha = 0.82f),
        modifier = Modifier.padding(bottom = 10.dp),
    )
}

@Composable
private fun StorySub(text: String) {
    Text(
        text = text,
        style = retroText(15.sp, FontWeight.SemiBold),
        color = MaterialTheme.melon.retro.onNight.copy(alpha = 0.86f),
        modifier = Modifier.padding(top = 16.dp),
    )
}

@Composable
private fun StoryHero(
    kicker: String,
    big: String,
    sub: String,
    unit: String? = null,
) {
    val onNight = MaterialTheme.melon.retro.onNight
    Column {
        StoryKicker(kicker)
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(
                text = big,
                style = retroNumeral(96.sp, tracking = (-5).sp),
                color = onNight,
                modifier = Modifier.alignByBaseline(),
            )
            unit?.let {
                Text(
                    text = it,
                    style = retroText(34.sp, FontWeight.ExtraBold),
                    color = onNight.copy(alpha = 0.82f),
                    modifier = Modifier.alignByBaseline(),
                )
            }
        }
        StorySub(sub)
    }
}

@Composable
private fun StoryWord(
    kicker: String,
    word: String,
    sub: String,
) {
    Column {
        StoryKicker(kicker)
        Text(
            text = word,
            style = retroText(40.sp, FontWeight.ExtraBold, tracking = (-1.6).sp, lineHeight = 44.sp),
            color = MaterialTheme.melon.retro.onNight,
        )
        StorySub(sub)
    }
}

@Composable
private fun StoryRecap(deck: RetrospectiveDeck) {
    val onNight = MaterialTheme.melon.retro.onNight
    Column(verticalArrangement = Arrangement.spacedBy(22.dp)) {
        Text(
            text = deck.semesterLabel,
            style = retroText(58.sp, FontWeight.ExtraBold, tracking = (-2.4).sp, lineHeight = 60.sp),
            color = onNight,
        )
        Column(verticalArrangement = Arrangement.spacedBy(9.dp)) {
            recapCells(deck, detailed = false).chunked(2).forEach { row ->
                Row(horizontalArrangement = Arrangement.spacedBy(9.dp)) {
                    row.forEach { cell ->
                        Surface(
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(14.dp),
                            color = onNight.copy(alpha = 0.10f),
                            border = BorderStroke(1.dp, onNight.copy(alpha = 0.15f)),
                        ) {
                            Column(
                                modifier = Modifier.padding(horizontal = 13.dp, vertical = 11.dp),
                                verticalArrangement = Arrangement.spacedBy(4.dp),
                            ) {
                                Text(
                                    text = cell.label.uppercased(),
                                    style = retroText(10.sp, FontWeight.Bold, tracking = 0.5.sp),
                                    color = onNight.copy(alpha = 0.6f),
                                )
                                Text(
                                    text = cell.value,
                                    style = retroNumeral(24.sp, tracking = (-1).sp),
                                    color = onNight,
                                )
                            }
                        }
                    }
                    if (row.size == 1) Spacer(Modifier.weight(1f))
                }
            }
        }
    }
}

@Preview
@Composable
private fun RetroStoryRenderPreview() {
    MelonTheme(darkTheme = true) {
        RetroStoryRender(deck = RetrospectiveFixtures.deck, card = RetroCard.Encerramento, firstName = "Marina")
    }
}
