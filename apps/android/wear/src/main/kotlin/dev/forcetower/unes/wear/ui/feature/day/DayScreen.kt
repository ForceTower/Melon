package dev.forcetower.unes.wear.ui.feature.day

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.tooling.preview.Preview
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.wear.compose.material3.SurfaceTransformation
import androidx.wear.compose.material3.lazy.transformedHeight
import androidx.wear.tooling.preview.devices.WearDevices
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState
import dev.forcetower.melon.feature.schedule.domain.model.ScheduleClass
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.theme.WearTheme
import dev.forcetower.unes.wear.ui.components.ClassRow
import dev.forcetower.unes.wear.ui.components.ClassRowState
import dev.forcetower.unes.wear.ui.components.ClassRowUi
import dev.forcetower.unes.wear.ui.components.ScreenHeader
import dev.forcetower.unes.wear.ui.components.SectionHeader
import dev.forcetower.unes.wear.ui.components.WearListScreen
import dev.forcetower.unes.wear.ui.format.WearFormat
import dev.forcetower.unes.wear.ui.format.classCount
import dev.forcetower.unes.wear.ui.format.currentLocale
import dev.forcetower.unes.wear.ui.format.parseDate
import kotlinx.datetime.LocalDate

@Composable
internal fun DayScreen(
    dateIso: String,
    onOpenDiscipline: (offerId: String) -> Unit,
) {
    val viewModel = hiltViewModel<DayViewModel, DayViewModel.Factory>(
        creationCallback = { factory -> factory.create(dateIso) },
    )
    val state by viewModel.state.collectAsStateWithLifecycle()
    DayContent(
        date = parseDate(state.dateIso),
        isToday = state.isToday,
        rows = state.toClassRows(),
        onOpenDiscipline = onOpenDiscipline,
    )
}

@Composable
internal fun DayContent(
    date: LocalDate?,
    isToday: Boolean,
    rows: List<ClassRowUi>,
    onOpenDiscipline: (offerId: String) -> Unit,
) {
    val locale = currentLocale()
    WearListScreen { spec ->
        item(key = "header") {
            val weekday = date?.let { WearFormat.weekdayName(it, locale) }.orEmpty()
            ScreenHeader(
                title = if (isToday) stringResource(R.string.day_today_title, weekday) else weekday,
                modifier = Modifier.transformedHeight(this, spec),
                kicker = date?.let {
                    stringResource(R.string.day_kicker, WearFormat.shortDate(it, locale), classCount(rows.size))
                },
                transformation = SurfaceTransformation(spec),
            )
        }
        if (rows.isEmpty()) {
            item(key = "empty") {
                SectionHeader(
                    text = stringResource(R.string.week_no_classes),
                    modifier = Modifier.transformedHeight(this, spec),
                    transformation = SurfaceTransformation(spec),
                )
            }
        }
        items(rows.size, key = { rows[it].key }) { index ->
            val row = rows[index]
            ClassRow(
                row = row,
                onClick = { onOpenDiscipline(row.offerId) },
                modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
                transformation = SurfaceTransformation(spec),
            )
        }
    }
}

internal fun DayUiState.toClassRows(): List<ClassRowUi> =
    day?.classes.orEmpty().map { scheduled -> scheduled.toClassRow(stateOf(scheduled)) }

private fun DayUiState.stateOf(scheduled: ScheduleClass): ClassRowState {
    if (!isToday) return ClassRowState.Later
    val item = timeline.firstOrNull { it.classId == scheduled.classId && it.startTime == scheduled.startTime }
    return when (item?.state) {
        OverviewClassState.DONE -> ClassRowState.Done
        OverviewClassState.NOW -> ClassRowState.Now
        OverviewClassState.NEXT -> ClassRowState.Next
        OverviewClassState.LATER, null -> ClassRowState.Later
    }
}

private fun ScheduleClass.toClassRow(state: ClassRowState) =
    ClassRowUi(
        key = allocationId,
        offerId = offerId,
        code = code,
        title = title,
        startTime = startTime,
        room = room?.takeIf(String::isNotBlank),
        state = state,
    )

@Preview(device = WearDevices.SMALL_ROUND, showSystemUi = true)
@Composable
private fun DayPreview() {
    WearTheme {
        DayContent(
            date = LocalDate(2025, 3, 13),
            isToday = false,
            rows = listOf(
                ClassRowUi("a1", "o1", "EXA806", "Estrutura de Dados II", "10:00", "Lab 3", ClassRowState.Later),
                ClassRowUi("a2", "o2", "EXA854", "Cálculo III", "19:00", "PA 204", ClassRowState.Later),
                ClassRowUi("a3", "o3", "EXA870", "Engenharia de Software II", "21:00", "PA 210", ClassRowState.Later),
            ),
            onOpenDiscipline = {},
        )
    }
}
