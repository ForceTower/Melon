package dev.forcetower.unes.wear.ui.feature.week

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.wear.compose.material3.Button
import androidx.wear.compose.material3.ButtonDefaults
import androidx.wear.compose.material3.FilledTonalButton
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.OutlinedButton
import androidx.wear.compose.material3.SurfaceTransformation
import androidx.wear.compose.material3.Text
import androidx.wear.compose.material3.lazy.transformedHeight
import androidx.wear.tooling.preview.devices.WearDevices
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.theme.WearTheme
import dev.forcetower.unes.wear.theme.melon
import dev.forcetower.unes.wear.ui.components.ScreenHeader
import dev.forcetower.unes.wear.ui.components.StatusChip
import dev.forcetower.unes.wear.ui.components.WearListScreen
import dev.forcetower.unes.wear.ui.format.WearFormat
import dev.forcetower.unes.wear.ui.format.classCount
import dev.forcetower.unes.wear.ui.format.currentLocale
import kotlinx.datetime.LocalDate

@Composable
internal fun WeekScreen(onOpenDay: (dateIso: String) -> Unit) {
    val viewModel: WeekViewModel = hiltViewModel()
    val state by viewModel.state.collectAsStateWithLifecycle()
    WeekContent(days = state.week?.toWeekDays().orEmpty(), onOpenDay = onOpenDay)
}

@Composable
internal fun WeekContent(
    days: List<WeekDayUi>,
    onOpenDay: (dateIso: String) -> Unit,
) {
    val locale = currentLocale()
    WearListScreen { spec ->
        item(key = "header") {
            ScreenHeader(
                title = stringResource(R.string.week_title),
                modifier = Modifier.transformedHeight(this, spec),
                kicker = days.takeIf { it.isNotEmpty() }
                    ?.let { WearFormat.dateRange(it.first().date, it.last().date, locale) },
                transformation = SurfaceTransformation(spec),
            )
        }
        items(days.size, key = { days[it].dateIso }) { index ->
            val day = days[index]
            WeekDayRow(
                day = day,
                onClick = { onOpenDay(day.dateIso) },
                modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
                transformation = SurfaceTransformation(spec),
            )
        }
    }
}

@Composable
private fun WeekDayRow(
    day: WeekDayUi,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    transformation: SurfaceTransformation? = null,
) {
    val label = WearFormat.weekdayAndDay(day.date, currentLocale())
    if (day.classCodes.isEmpty()) {
        OutlinedButton(onClick = onClick, modifier = modifier, enabled = false, transformation = transformation) {
            WeekDayLabels(
                label = label,
                summary = stringResource(R.string.week_no_classes),
                isToday = day.isToday,
                classCodes = emptyList(),
            )
        }
        return
    }
    val summary = stringResource(
        R.string.week_day_summary,
        classCount(day.classCodes.size),
        day.firstStart.orEmpty(),
        day.lastEnd.orEmpty(),
    )
    if (day.isToday) {
        Button(
            onClick = onClick,
            modifier = modifier,
            colors = ButtonDefaults.buttonColors(
                containerColor = MaterialTheme.colorScheme.primaryContainer,
                contentColor = MaterialTheme.colorScheme.onSurface,
            ),
            transformation = transformation,
        ) {
            WeekDayLabels(label = label, summary = summary, isToday = true, classCodes = day.classCodes)
        }
    } else {
        FilledTonalButton(onClick = onClick, modifier = modifier, transformation = transformation) {
            WeekDayLabels(label = label, summary = summary, isToday = false, classCodes = day.classCodes)
        }
    }
}

@Composable
private fun WeekDayLabels(
    label: String,
    summary: String,
    isToday: Boolean,
    classCodes: List<String>,
) {
    val palette = MaterialTheme.melon.colors.palette
    val hasClasses = classCodes.isNotEmpty()
    Column(Modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelLarge,
                color = if (hasClasses) MaterialTheme.colorScheme.onSurface else MaterialTheme.melon.muted,
            )
            if (isToday) StatusChip(stringResource(R.string.day_today))
            Spacer(Modifier.weight(1f))
            Row(horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                classCodes.forEach { code ->
                    Box(Modifier.size(6.dp).background(palette.forDiscipline(code), CircleShape))
                }
            }
        }
        Text(
            text = summary,
            modifier = Modifier.padding(top = 2.dp),
            style = MaterialTheme.typography.bodySmall,
            color = if (isToday && hasClasses) {
                MaterialTheme.colorScheme.onPrimaryContainer
            } else {
                MaterialTheme.melon.muted
            },
            maxLines = 1,
        )
    }
}

@Preview(device = WearDevices.SMALL_ROUND, showSystemUi = true)
@Composable
private fun WeekPreview() {
    WearTheme {
        WeekContent(
            days = listOf(
                previewDay(10, listOf("EXA857", "EXA421")),
                previewDay(11, listOf("EXA806", "EXA818", "EXA854", "EXA870"), isToday = true),
                previewDay(12, listOf("EXA857", "EXA818", "EXA421")),
                previewDay(13, listOf("EXA806", "EXA854", "EXA870")),
                previewDay(14, listOf("EXA818", "EXA870")),
                previewDay(15, emptyList()),
            ),
            onOpenDay = {},
        )
    }
}

private fun previewDay(
    day: Int,
    classCodes: List<String>,
    isToday: Boolean = false,
) = WeekDayUi(
    dateIso = "2025-03-$day",
    date = LocalDate(2025, 3, day),
    isToday = isToday,
    classCodes = classCodes,
    firstStart = "08:00".takeIf { classCodes.isNotEmpty() },
    lastEnd = "20:40".takeIf { classCodes.isNotEmpty() },
)
