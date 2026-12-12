package dev.forcetower.unes.wear.ui.feature.discipline

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Smartphone
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.wear.compose.material3.Card
import androidx.wear.compose.material3.CardDefaults
import androidx.wear.compose.material3.CircularProgressIndicator
import androidx.wear.compose.material3.EdgeButton
import androidx.wear.compose.material3.Icon
import androidx.wear.compose.material3.LinearProgressIndicator
import androidx.wear.compose.material3.LinearProgressIndicatorDefaults
import androidx.wear.compose.material3.ListHeader
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.ProgressIndicatorDefaults
import androidx.wear.compose.material3.SurfaceTransformation
import androidx.wear.compose.material3.Text
import androidx.wear.compose.material3.lazy.transformedHeight
import androidx.wear.tooling.preview.devices.WearDevices
import dev.forcetower.unes.mvi.collectAsEffect
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.theme.WearTheme
import dev.forcetower.unes.wear.theme.melon
import dev.forcetower.unes.wear.ui.components.IconDisc
import dev.forcetower.unes.wear.ui.components.LoadingScreen
import dev.forcetower.unes.wear.ui.components.NoticeScreen
import dev.forcetower.unes.wear.ui.components.PhoneHandoff
import dev.forcetower.unes.wear.ui.components.PhoneHandoffDialog
import dev.forcetower.unes.wear.ui.components.RowLabels
import dev.forcetower.unes.wear.ui.components.SectionHeader
import dev.forcetower.unes.wear.ui.components.WearListScreen
import dev.forcetower.unes.wear.ui.format.NearDay
import dev.forcetower.unes.wear.ui.format.WearFormat
import dev.forcetower.unes.wear.ui.format.currentLocale
import dev.forcetower.unes.wear.ui.format.label
import kotlinx.datetime.LocalDate

@Composable
internal fun DisciplineScreen(offerId: String) {
    val viewModel = hiltViewModel<DisciplineViewModel, DisciplineViewModel.Factory>(
        creationCallback = { factory -> factory.create(offerId) },
    )
    val state by viewModel.state.collectAsStateWithLifecycle()
    var handoff by remember { mutableStateOf<PhoneHandoff?>(null) }
    viewModel.effects.collectAsEffect { effect ->
        when (effect) {
            is DisciplineEffect.PhoneHandoffDone -> handoff = effect.handoff
        }
    }

    val discipline = remember(state.detail, state.week, state.now) { state.detail?.toUi(state.week, state.now) }
    when {
        discipline != null -> DisciplineContent(
            discipline = discipline,
            onOpenOnPhone = { viewModel.onIntent(DisciplineIntent.OpenOnPhone) },
        )
        state.loaded -> NoticeScreen(body = stringResource(R.string.discipline_unavailable))
        else -> LoadingScreen()
    }
    PhoneHandoffDialog(handoff = handoff, onDismiss = { handoff = null })
}

@Composable
internal fun DisciplineContent(
    discipline: DisciplineUi,
    onOpenOnPhone: () -> Unit,
) {
    val accent = MaterialTheme.melon.colors.palette.forDiscipline(discipline.code)
    WearListScreen(
        edgeButton = {
            EdgeButton(onClick = onOpenOnPhone) { Text(stringResource(R.string.open_on_phone)) }
        },
    ) { spec ->
        item(key = "header") {
            ListHeader(
                modifier = Modifier.transformedHeight(this, spec),
                transformation = SurfaceTransformation(spec),
            ) {
                DisciplineHeader(discipline, accent)
            }
        }
        item(key = "next-class") {
            NextClassCard(
                nextClass = discipline.nextClass,
                modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
                transformation = SurfaceTransformation(spec),
            )
        }
        item(key = "average") {
            AverageCard(
                discipline = discipline,
                accent = accent,
                modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
                transformation = SurfaceTransformation(spec),
            )
        }
        if (discipline.grades.isNotEmpty()) {
            item(key = "grades-header") {
                SectionHeader(
                    text = stringResource(R.string.discipline_grades),
                    modifier = Modifier.transformedHeight(this, spec),
                    transformation = SurfaceTransformation(spec),
                )
            }
            item(key = "grades") {
                GradesCard(
                    grades = discipline.grades,
                    accent = accent,
                    modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
                    transformation = SurfaceTransformation(spec),
                )
            }
        }
        item(key = "absences-header") {
            SectionHeader(
                text = stringResource(R.string.discipline_absences),
                modifier = Modifier.transformedHeight(this, spec),
                transformation = SurfaceTransformation(spec),
            )
        }
        item(key = "absences") {
            AbsencesCard(
                discipline = discipline,
                modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
                transformation = SurfaceTransformation(spec),
            )
        }
    }
}

@Composable
private fun DisciplineHeader(
    discipline: DisciplineUi,
    accent: Color,
) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            text = discipline.code,
            modifier = Modifier
                .background(accent.copy(alpha = 0.22f), RoundedCornerShape(8.dp))
                .padding(horizontal = 8.dp, vertical = 2.dp),
            style = MaterialTheme.typography.labelSmall.copy(letterSpacing = 0.6.sp),
            color = accent,
        )
        Text(
            text = discipline.name,
            modifier = Modifier.padding(top = 5.dp),
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.onSurface,
            textAlign = TextAlign.Center,
            maxLines = 3,
            overflow = TextOverflow.Ellipsis,
        )
        if (discipline.teacherName != null) {
            Text(
                text = discipline.teacherName,
                modifier = Modifier.padding(top = 3.dp),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.melon.muted,
                textAlign = TextAlign.Center,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
private fun NextClassCard(
    nextClass: NextClass?,
    modifier: Modifier = Modifier,
    transformation: SurfaceTransformation? = null,
) {
    val label = when {
        nextClass == null -> stringResource(R.string.discipline_no_class_this_week)
        nextClass.isToday -> stringResource(
            R.string.discipline_next_class,
            stringResource(R.string.day_today),
            nextClass.startTime,
        )
        else -> stringResource(
            R.string.discipline_next_class,
            WearFormat.weekdayAndDay(nextClass.date, currentLocale()),
            nextClass.startTime,
        )
    }
    Card(
        modifier = modifier,
        colors = CardDefaults.outlinedCardColors(),
        border = CardDefaults.outlinedCardBorder(),
        transformation = transformation,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconDisc(
                icon = Icons.Rounded.Schedule,
                containerColor = MaterialTheme.colorScheme.surfaceContainerHigh,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.width(9.dp))
            RowLabels(label = label, secondaryLabel = nextClass?.location)
        }
    }
}

@Composable
private fun AverageCard(
    discipline: DisciplineUi,
    accent: Color,
    modifier: Modifier = Modifier,
    transformation: SurfaceTransformation? = null,
) {
    val average = discipline.partialAverage
    Card(modifier = modifier, transformation = transformation) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(
                    text = stringResource(R.string.discipline_partial_average),
                    style = MaterialTheme.typography.bodyExtraSmall,
                    color = MaterialTheme.melon.muted,
                )
                Text(
                    text = average?.let { WearFormat.grade(it, currentLocale()) }
                        ?: stringResource(R.string.value_missing),
                    style = MaterialTheme.typography.numeralMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                )
                Text(
                    text = pluralStringResource(
                        R.plurals.discipline_grades_released,
                        discipline.grades.size,
                        discipline.releasedCount,
                        discipline.grades.size,
                    ),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.melon.muted,
                )
            }
            Box(Modifier.size(46.dp), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(
                    progress = { ((average ?: 0.0) / 10.0).toFloat().coerceIn(0f, 1f) },
                    modifier = Modifier.fillMaxSize(),
                    colors = ProgressIndicatorDefaults.colors(
                        indicatorColor = accent,
                        trackColor = accent.copy(alpha = 0.24f),
                    ),
                    strokeWidth = 5.dp,
                )
                Text(
                    text = stringResource(R.string.discipline_out_of_ten),
                    style = MaterialTheme.typography.bodyExtraSmall,
                    color = accent,
                )
            }
        }
    }
}

@Composable
private fun GradesCard(
    grades: List<GradeUi>,
    accent: Color,
    modifier: Modifier = Modifier,
    transformation: SurfaceTransformation? = null,
) {
    Card(modifier = modifier, transformation = transformation) {
        grades.forEachIndexed { index, grade ->
            if (index > 0) {
                Box(
                    Modifier
                        .padding(vertical = 8.dp)
                        .fillMaxWidth()
                        .height(1.dp)
                        .background(MaterialTheme.colorScheme.outlineVariant),
                )
            }
            GradeRow(grade, accent)
        }
    }
}

@Composable
private fun GradeRow(
    grade: GradeUi,
    accent: Color,
) {
    val released = grade.value != null
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
            modifier = Modifier
                .size(28.dp)
                .background(accent.copy(alpha = if (released) 0.22f else 0.1f), CircleShape),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                text = grade.tag,
                style = MaterialTheme.typography.labelSmall.copy(letterSpacing = 0.sp),
                color = if (released) accent else MaterialTheme.melon.muted,
                maxLines = 1,
            )
        }
        Spacer(Modifier.width(9.dp))
        Column(Modifier.weight(1f)) {
            Text(
                text = grade.title,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            grade.day?.let { day ->
                Text(
                    text = day.label(),
                    style = MaterialTheme.typography.bodyExtraSmall,
                    color = MaterialTheme.melon.muted,
                    maxLines = 1,
                )
            }
        }
        Text(
            text = grade.value?.let { WearFormat.grade(it, currentLocale()) } ?: stringResource(R.string.value_missing),
            modifier = Modifier.padding(start = 6.dp),
            style = MaterialTheme.typography.numeralExtraSmall,
            color = gradeColor(grade.value),
        )
    }
}

@Composable
private fun gradeColor(value: Double?): Color =
    when {
        value == null -> MaterialTheme.melon.muted
        value < 5.0 -> MaterialTheme.melon.colors.status.bad
        value >= 9.0 -> MaterialTheme.melon.colors.status.ok
        else -> MaterialTheme.colorScheme.onSurface
    }

@Composable
private fun AbsencesCard(
    discipline: DisciplineUi,
    modifier: Modifier = Modifier,
    transformation: SurfaceTransformation? = null,
) {
    val status = MaterialTheme.melon.colors.status
    val riskColor = when (discipline.absenceRisk) {
        AbsenceRisk.Ok -> status.ok
        AbsenceRisk.Warn -> status.warn
        AbsenceRisk.Bad -> status.bad
    }
    val left = (discipline.allowedMissedHours - discipline.missedHours).coerceAtLeast(0)
    Card(modifier = modifier, transformation = transformation) {
        Row(verticalAlignment = Alignment.Bottom) {
            Text(
                text = discipline.missedHours.toString(),
                style = MaterialTheme.typography.numeralSmall,
                color = riskColor,
            )
            Text(
                text = stringResource(R.string.discipline_absences_limit, discipline.allowedMissedHours),
                modifier = Modifier.padding(start = 5.dp, bottom = 2.dp),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.melon.muted,
            )
            Spacer(Modifier.weight(1f))
            Text(
                text = pluralStringResource(R.plurals.discipline_absences_left, left, left),
                modifier = Modifier.padding(bottom = 2.dp),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        LinearProgressIndicator(
            progress = {
                if (discipline.allowedMissedHours <= 0) {
                    0f
                } else {
                    (discipline.missedHours.toFloat() / discipline.allowedMissedHours).coerceIn(0f, 1f)
                }
            },
            modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
            colors = ProgressIndicatorDefaults.colors(
                indicatorColor = riskColor,
                trackColor = MaterialTheme.melon.progressTrack,
            ),
            strokeWidth = LinearProgressIndicatorDefaults.StrokeWidthSmall,
        )
    }
}

@Preview(device = WearDevices.SMALL_ROUND, showSystemUi = true)
@Composable
private fun DisciplinePreview() {
    WearTheme {
        DisciplineContent(
            discipline = DisciplineUi(
                code = "EXA854",
                name = "Cálculo III",
                teacherName = "Helena Braga",
                nextClass = NextClass(
                    date = LocalDate(2025, 3, 11),
                    isToday = true,
                    startTime = "19:00",
                    location = "Módulo 2 · PA 204",
                ),
                partialAverage = 7.8,
                releasedCount = 2,
                grades = listOf(
                    GradeUi("g1", "P1", "Prova 1", NearDay.On(LocalDate(2025, 2, 18)), 7.5),
                    GradeUi("g2", "L", "Listas", null, 8.0),
                    GradeUi("g3", "P2", "Prova 2", NearDay.InDays(10), null),
                ),
                missedHours = 2,
                allowedMissedHours = 15,
            ),
            onOpenOnPhone = {},
        )
    }
}
