package dev.forcetower.unes.ui.feature.retrospective

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.StarOutline
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import dev.forcetower.melon.feature.retrospective.domain.model.RetrospectiveDeck
import dev.forcetower.unes.R
import dev.forcetower.unes.designsystem.foundation.MeshVariant
import dev.forcetower.unes.designsystem.theme.MelonTheme
import dev.forcetower.unes.designsystem.theme.melon
import dev.forcetower.unes.ui.feature.disciplines.formatGrade

// Each card replays its entrance choreography when it becomes current: the
// player composes a fresh card per beat.

@Composable
internal fun RetroCardAbertura(deck: RetrospectiveDeck) {
    val onNight = MaterialTheme.melon.retro.onNight
    RetroCardShell(mesh = MeshVariant.Warm, dim = 0.66f) {
        RetroEyebrow(text = stringResource(R.string.retro_abertura_eyebrow))
        Spacer(Modifier.weight(1f))
        Text(
            text = deck.semesterLabel,
            style = retroText(96.sp, FontWeight.ExtraBold, tracking = (-5).sp, lineHeight = 96.sp),
            color = onNight,
            modifier = Modifier.retroFadeUp(180),
        )
        Text(
            text = stringResource(R.string.retro_abertura_subtitle),
            style = retroText(22.sp, FontWeight.SemiBold, tracking = (-0.4).sp),
            color = onNight.copy(alpha = 0.9f),
            modifier = Modifier
                .retroFadeUp(420)
                .padding(top = 14.dp),
        )
        Spacer(Modifier.weight(1f))
        Column(modifier = Modifier.retroFadeUp(600)) {
            HorizontalDivider(color = onNight.copy(alpha = 0.16f))
            Row(
                modifier = Modifier.padding(top = 20.dp),
                horizontalArrangement = Arrangement.spacedBy(30.dp),
            ) {
                GlanceStat(
                    value = deck.glance.disciplines,
                    label = stringResource(R.string.retro_abertura_disciplines),
                    delayMs = 500,
                )
                GlanceStat(
                    value = deck.glance.classHours,
                    label = stringResource(R.string.retro_abertura_hours),
                    delayMs = 620,
                )
            }
        }
    }
}

@Composable
private fun GlanceStat(
    value: Int,
    label: String,
    delayMs: Int,
) {
    val onNight = MaterialTheme.melon.retro.onNight
    Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
        RetroCountUp(target = value.toDouble(), delayMs = delayMs, durationMs = 1000) {
            Text(
                text = it,
                style = retroNumeral(40.sp, tracking = (-1.6).sp),
                color = onNight,
            )
        }
        Text(
            text = label,
            style = retroText(13.sp, FontWeight.SemiBold),
            color = onNight.copy(alpha = 0.66f),
        )
    }
}

@Composable
internal fun RetroCardNotas(grades: RetrospectiveDeck.Grades) {
    val retro = MaterialTheme.melon.retro
    RetroCardShell(mesh = MeshVariant.Sun) {
        RetroEyebrow(text = stringResource(R.string.retro_notas_eyebrow))
        Spacer(Modifier.weight(1f))
        Text(
            text = stringResource(R.string.retro_notas_lead),
            style = retroText(18.sp, FontWeight.SemiBold),
            color = retro.onNight.copy(alpha = 0.82f),
            modifier = Modifier
                .retroFadeUp(160)
                .padding(bottom = 8.dp),
        )
        RetroCountUp(target = grades.media, decimals = 1, delayMs = 340, modifier = Modifier.retroPopIn(200)) {
            Text(
                text = it,
                style = retroNumeral(112.sp, tracking = (-6).sp),
                color = retro.onNight,
            )
        }
        Spacer(Modifier.weight(1f))
        Surface(
            modifier = Modifier
                .retroFadeUp(560)
                .fillMaxWidth(),
            shape = RoundedCornerShape(20.dp),
            color = retro.onNight.copy(alpha = 0.10f),
            border = BorderStroke(1.dp, retro.onNight.copy(alpha = 0.14f)),
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 18.dp, vertical = 15.dp),
                horizontalArrangement = Arrangement.spacedBy(14.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(
                    modifier = Modifier
                        .size(46.dp)
                        .background(retro.onNight.copy(alpha = 0.16f), RoundedCornerShape(15.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = Icons.Rounded.StarOutline,
                        contentDescription = null,
                        tint = retro.star,
                        modifier = Modifier.size(22.dp),
                    )
                }
                Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text(
                        text = stringResource(R.string.retro_notas_best_label).uppercased(),
                        style = retroText(12.5.sp, FontWeight.Bold, tracking = 0.6.sp),
                        color = retro.onNight.copy(alpha = 0.6f),
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = formatGrade(grades.bestGrade),
                            style = retroNumeral(26.sp, tracking = (-0.8).sp),
                            color = retro.onNight,
                            modifier = Modifier.alignByBaseline(),
                        )
                        Text(
                            text = stringResource(R.string.retro_notas_best_in, grades.bestDiscipline),
                            style = retroText(15.5.sp, FontWeight.SemiBold),
                            color = retro.onNight.copy(alpha = 0.9f),
                            modifier = Modifier.alignByBaseline(),
                        )
                    }
                }
            }
        }
    }
}

@Composable
internal fun RetroCardFrequencia(attendance: RetrospectiveDeck.Attendance) {
    val onNight = MaterialTheme.melon.retro.onNight
    val headline = when (attendance.missedHours) {
        0 -> stringResource(R.string.retro_freq_headline_zero)
        else -> pluralStringResource(R.plurals.retro_freq_headline, attendance.missedHours, attendance.missedHours)
    }
    val note = when {
        attendance.percent >= 95 -> stringResource(R.string.retro_freq_note_high)
        attendance.percent >= 90 -> stringResource(R.string.retro_freq_note_steady)
        else -> stringResource(R.string.retro_freq_note_tough)
    }
    RetroCardShell(mesh = MeshVariant.Cool) {
        RetroEyebrow(text = stringResource(R.string.retro_freq_eyebrow))
        Spacer(Modifier.weight(1f))
        RetroProgressRing(
            percent = attendance.percent,
            modifier = Modifier
                .retroPopIn(160)
                .align(Alignment.CenterHorizontally),
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                RetroCountUp(target = attendance.percent.toDouble(), delayMs = 380, durationMs = 1250) {
                    Text(
                        text = stringResource(R.string.retro_percent_format, it),
                        style = retroNumeral(52.sp, tracking = (-2).sp),
                        color = onNight,
                    )
                }
                Text(
                    text = stringResource(R.string.retro_freq_ring_label).uppercased(),
                    style = retroText(12.5.sp, FontWeight.SemiBold, tracking = 0.5.sp),
                    color = onNight.copy(alpha = 0.6f),
                )
            }
        }
        Spacer(Modifier.weight(1f))
        Text(
            text = headline,
            style = retroText(30.sp, FontWeight.ExtraBold, tracking = (-0.9).sp, lineHeight = 34.sp),
            color = onNight,
            modifier = Modifier.retroFadeUp(620),
        )
        RetroCaption(text = note, delayMs = 780, modifier = Modifier.padding(top = 12.dp))
    }
}

@Composable
internal fun RetroCardConquista(victory: RetrospectiveDeck.Victory) {
    val retro = MaterialTheme.melon.retro
    RetroCardShell(mesh = MeshVariant.Warm, dim = 0.78f) {
        RetroEyebrow(text = stringResource(R.string.retro_conquista_eyebrow))
        Spacer(Modifier.weight(1f))
        Surface(
            modifier = Modifier
                .retroFadeUp(160)
                .padding(bottom = 20.dp),
            shape = CircleShape,
            color = retro.rise.copy(alpha = 0.2f),
            contentColor = retro.riseText,
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 15.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(imageVector = Icons.Rounded.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                Text(
                    text = stringResource(
                        if (victory.viaFinal) R.string.retro_conquista_chip_final else R.string.retro_conquista_chip,
                    ),
                    style = retroText(14.5.sp, FontWeight.ExtraBold),
                )
            }
        }
        Text(
            text = victory.discipline,
            style = retroText(46.sp, FontWeight.ExtraBold, tracking = (-1.8).sp, lineHeight = 48.sp),
            color = retro.onNight,
            modifier = Modifier.retroFadeUp(280),
        )
        Row(
            modifier = Modifier
                .retroFadeUp(500)
                .padding(top = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = stringResource(R.string.retro_conquista_grade_label).uppercased(),
                style = retroText(13.sp, FontWeight.Bold, tracking = 0.6.sp),
                color = retro.onNight.copy(alpha = 0.55f),
                modifier = Modifier.alignByBaseline(),
            )
            Text(
                text = formatGrade(victory.grade),
                style = retroNumeral(30.sp, tracking = (-0.9).sp),
                color = retro.onNight,
                modifier = Modifier.alignByBaseline(),
            )
        }
        Spacer(Modifier.weight(1f))
        RetroCaption(
            text = stringResource(
                if (victory.viaFinal) R.string.retro_conquista_line_final else R.string.retro_conquista_line,
            ),
            delayMs = 660,
        )
    }
}

@Composable
internal fun RetroCardScore(score: RetrospectiveDeck.ScoreCard) {
    val retro = MaterialTheme.melon.retro
    val caption = when {
        score.isFirst -> stringResource(R.string.retro_score_caption_first)
        score.isDown -> stringResource(R.string.retro_score_caption_down)
        else -> stringResource(R.string.retro_score_caption_up)
    }
    RetroCardShell(mesh = if (score.isDown) MeshVariant.Sun else MeshVariant.Fresh, dim = 0.72f) {
        RetroEyebrow(
            text = stringResource(
                if (score.isFirst) R.string.retro_score_eyebrow_first else R.string.retro_score_eyebrow,
            ),
        )
        Spacer(Modifier.weight(1f))
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(18.dp),
        ) {
            RetroCountUp(target = score.value, decimals = 1, delayMs = 340, modifier = Modifier.retroPopIn(160)) {
                Text(
                    text = it,
                    style = retroNumeral(108.sp, tracking = (-5.5).sp),
                    color = retro.onNight,
                )
            }
            RetroTrendChip(score = score, modifier = Modifier.retroFadeUp(620))
            Box(
                modifier = Modifier
                    .retroFadeUp(800)
                    .heightIn(min = 104.dp),
                contentAlignment = Alignment.Center,
            ) {
                if (score.isFirst) {
                    Column(
                        modifier = Modifier.padding(top = 20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(16.dp)
                                .shadow(8.dp, CircleShape, ambientColor = retro.rise, spotColor = retro.rise)
                                .background(retro.rise, CircleShape),
                        )
                        Text(
                            text = stringResource(R.string.retro_score_first_footer),
                            style = retroText(13.sp, FontWeight.SemiBold),
                            color = retro.onNight.copy(alpha = 0.6f),
                        )
                    }
                } else {
                    RetroScoreChart(points = score.series, up = !score.isDown)
                }
            }
        }
        Spacer(Modifier.weight(1f))
        RetroCaption(text = caption, delayMs = 900)
    }
}

@Composable
internal fun RetroCardTurma(turma: RetrospectiveDeck.Turma) {
    val onNight = MaterialTheme.melon.retro.onNight
    RetroCardShell(mesh = MeshVariant.Sun, dim = 0.72f) {
        RetroEyebrow(text = stringResource(R.string.retro_turma_eyebrow))
        Spacer(Modifier.weight(1f))
        Text(
            text = stringResource(R.string.retro_turma_lead),
            style = retroText(18.sp, FontWeight.SemiBold),
            color = onNight.copy(alpha = 0.82f),
            modifier = Modifier
                .retroFadeUp(160)
                .padding(bottom = 8.dp),
        )
        RetroCountUp(target = turma.percentile.toDouble(), delayMs = 340, modifier = Modifier.retroPopIn(200)) {
            Text(
                text = stringResource(R.string.retro_percent_format, it),
                style = retroNumeral(108.sp, tracking = (-5).sp),
                color = onNight,
            )
        }
        Text(
            text = stringResource(R.string.retro_turma_headline, turma.discipline),
            style = retroText(30.sp, FontWeight.ExtraBold, tracking = (-0.9).sp, lineHeight = 34.sp),
            color = onNight,
            modifier = Modifier
                .retroFadeUp(560)
                .padding(top = 16.dp),
        )
        Spacer(Modifier.weight(1f))
        RetroCaption(
            text = pluralStringResource(R.plurals.retro_turma_caption, turma.cohortSize, turma.cohortSize),
            delayMs = 720,
        )
    }
}

@Composable
internal fun RetroCardEncerramento(
    deck: RetrospectiveDeck,
    onShare: () -> Unit,
) {
    val retro = MaterialTheme.melon.retro
    RetroCardShell(mesh = MeshVariant.Warm, dim = 0.72f) {
        Row(
            modifier = Modifier
                .retroFadeUp(50)
                .fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            RetroUnesMark(size = 22.sp)
            Spacer(Modifier.weight(1f))
            Text(
                text = deck.semesterLabel,
                style = retroText(12.5.sp, FontWeight.Bold, tracking = 1.8.sp),
                color = retro.onNight.copy(alpha = 0.6f),
            )
        }
        Spacer(Modifier.weight(1f))
        Text(
            text = closingHeadline(deck),
            style = retroText(38.sp, FontWeight.ExtraBold, tracking = (-1.3).sp, lineHeight = 42.sp),
            color = retro.onNight,
            modifier = Modifier.retroFadeUp(160),
        )
        RetroCaption(text = closingSub(deck), delayMs = 400, modifier = Modifier.padding(top = 10.dp))
        RecapGrid(
            deck = deck,
            modifier = Modifier
                .retroFadeUp(560)
                .padding(top = 24.dp),
        )
        if (deck.failures.isNotEmpty()) {
            Text(
                text = pluralStringResource(
                    R.plurals.retro_fecho_retakes,
                    deck.failures.size,
                    deck.failures.size,
                    deck.nextLabel,
                ),
                style = retroText(13.5.sp, FontWeight.Medium),
                color = retro.onNight.copy(alpha = 0.7f),
                modifier = Modifier
                    .retroFadeUp(660)
                    .padding(top = 12.dp),
            )
        }
        Spacer(Modifier.weight(1f))
        Button(
            onClick = onShare,
            modifier = Modifier
                .retroFadeUp(800)
                .padding(top = 8.dp)
                .fillMaxWidth()
                .height(54.dp),
            colors = ButtonDefaults.buttonColors(containerColor = retro.onNight, contentColor = retro.onPaper),
            elevation = ButtonDefaults.buttonElevation(defaultElevation = 8.dp),
        ) {
            Icon(imageVector = Icons.Rounded.Share, contentDescription = null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(9.dp))
            Text(
                text = stringResource(R.string.retro_fecho_share_button),
                style = retroText(16.5.sp, FontWeight.Bold, tracking = (-0.2).sp),
            )
        }
    }
}

@Composable
private fun closingHeadline(deck: RetrospectiveDeck): String =
    when (deck.profile) {
        RetrospectiveDeck.Profile.Freshman -> stringResource(R.string.retro_fecho_headline_first)
        RetrospectiveDeck.Profile.Struggled -> stringResource(R.string.retro_fecho_headline_tough, deck.semesterLabel)
        RetrospectiveDeck.Profile.Veteran -> if (deck.score?.isDown == true) {
            stringResource(R.string.retro_fecho_headline_down, deck.semesterLabel)
        } else {
            stringResource(R.string.retro_fecho_headline_up, deck.semesterLabel)
        }
    }

@Composable
private fun closingSub(deck: RetrospectiveDeck): String =
    when (deck.profile) {
        RetrospectiveDeck.Profile.Freshman -> stringResource(R.string.retro_fecho_sub_first)
        RetrospectiveDeck.Profile.Struggled -> stringResource(R.string.retro_fecho_sub_tough, deck.nextLabel)
        RetrospectiveDeck.Profile.Veteran -> if (deck.score?.isDown == true) {
            stringResource(R.string.retro_fecho_sub_down, deck.nextLabel)
        } else {
            stringResource(R.string.retro_fecho_sub_up)
        }
    }

internal data class RecapCell(
    val label: String,
    val value: String,
    val sub: String? = null,
)

@Composable
internal fun recapCells(
    deck: RetrospectiveDeck,
    detailed: Boolean,
): List<RecapCell> =
    buildList {
        deck.grades?.let { add(RecapCell(stringResource(R.string.retro_fecho_recap_media), formatGrade(it.media))) }
        deck.score?.let { score ->
            val sub = when {
                !detailed -> null
                score.isFirst -> stringResource(R.string.retro_fecho_recap_first)
                else -> retroSigned(score.delta ?: 0.0)
            }
            add(RecapCell(stringResource(R.string.retro_fecho_recap_score), formatGrade(score.value), sub))
        }
        add(RecapCell(stringResource(R.string.retro_fecho_recap_disciplines), deck.glance.disciplines.toString()))
        deck.attendance?.let {
            val presence = stringResource(R.string.retro_fecho_recap_presence)
            if (detailed) {
                add(RecapCell(presence, it.percent.toString(), stringResource(R.string.retro_percent_unit)))
            } else {
                add(RecapCell(presence, stringResource(R.string.retro_percent_format, it.percent.toString())))
            }
        }
    }

@Composable
private fun RecapGrid(
    deck: RetrospectiveDeck,
    modifier: Modifier = Modifier,
) {
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(10.dp)) {
        recapCells(deck, detailed = true).chunked(2).forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                row.forEach { cell -> RecapCellView(cell, Modifier.weight(1f)) }
                if (row.size == 1) Spacer(Modifier.weight(1f))
            }
        }
    }
}

@Composable
private fun RecapCellView(
    cell: RecapCell,
    modifier: Modifier = Modifier,
) {
    val onNight = MaterialTheme.melon.retro.onNight
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(18.dp),
        color = onNight.copy(alpha = 0.09f),
        border = BorderStroke(1.dp, onNight.copy(alpha = 0.14f)),
    ) {
        Column(
            modifier = Modifier.padding(horizontal = 15.dp, vertical = 13.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Text(
                text = cell.label.uppercased(),
                style = retroText(11.5.sp, FontWeight.Bold, tracking = 0.6.sp),
                color = onNight.copy(alpha = 0.58f),
            )
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    text = cell.value,
                    style = retroNumeral(30.sp, tracking = (-1.2).sp),
                    color = onNight,
                    modifier = Modifier.alignByBaseline(),
                )
                cell.sub?.let {
                    Text(
                        text = it,
                        style = retroText(13.sp, FontWeight.SemiBold),
                        color = onNight.copy(alpha = 0.7f),
                        modifier = Modifier.alignByBaseline(),
                    )
                }
            }
        }
    }
}

@Preview
@Composable
private fun RetroCardScorePreview() {
    MelonTheme(darkTheme = true) {
        RetroCardScore(
            score = RetrospectiveDeck.ScoreCard(value = 7.8, previous = 7.4, series = listOf(6.9, 7.1, 7.0, 7.4, 7.8)),
        )
    }
}

@Preview
@Composable
private fun RetroCardEncerramentoPreview() {
    MelonTheme(darkTheme = true) {
        RetroCardEncerramento(deck = RetrospectiveFixtures.deck, onShare = {})
    }
}
