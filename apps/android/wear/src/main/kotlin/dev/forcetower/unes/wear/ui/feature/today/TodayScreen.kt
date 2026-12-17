package dev.forcetower.unes.wear.ui.feature.today

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.ChatBubble
import androidx.compose.material.icons.rounded.Smartphone
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.wear.compose.material3.Card
import androidx.wear.compose.material3.CardDefaults
import androidx.wear.compose.material3.EdgeButton
import androidx.wear.compose.material3.FilledTonalButton
import androidx.wear.compose.material3.Icon
import androidx.wear.compose.material3.LinearProgressIndicator
import androidx.wear.compose.material3.LinearProgressIndicatorDefaults
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.ProgressIndicatorDefaults
import androidx.wear.compose.material3.SurfaceTransformation
import androidx.wear.compose.material3.Text
import androidx.wear.compose.material3.TitleCard
import androidx.wear.compose.material3.lazy.transformedHeight
import androidx.wear.tooling.preview.devices.WearDevices
import dev.forcetower.melon.feature.overview.domain.model.OverviewActiveSemester
import dev.forcetower.melon.feature.overview.domain.model.OverviewClassState
import dev.forcetower.melon.feature.overview.domain.model.OverviewNowClass
import dev.forcetower.melon.feature.overview.domain.model.OverviewTodayItem
import dev.forcetower.unes.mvi.collectAsEffect
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.theme.WearTheme
import dev.forcetower.unes.wear.theme.melon
import dev.forcetower.unes.wear.ui.components.ClassRow
import dev.forcetower.unes.wear.ui.components.CountBadge
import dev.forcetower.unes.wear.ui.components.Eyebrow
import dev.forcetower.unes.wear.ui.components.IconDisc
import dev.forcetower.unes.wear.ui.components.LoadingScreen
import dev.forcetower.unes.wear.ui.components.NoticeScreen
import dev.forcetower.unes.wear.ui.components.PhoneHandoff
import dev.forcetower.unes.wear.ui.components.PhoneHandoffDialog
import dev.forcetower.unes.wear.ui.components.RowLabels
import dev.forcetower.unes.wear.ui.components.ScreenHeader
import dev.forcetower.unes.wear.ui.components.SectionHeader
import dev.forcetower.unes.wear.ui.components.WearListScreen
import dev.forcetower.unes.wear.ui.components.rememberBrandMeshPainter
import dev.forcetower.unes.wear.ui.feature.impact.ImpactShipTrigger
import dev.forcetower.unes.wear.ui.format.WearFormat
import dev.forcetower.unes.wear.ui.format.classCount
import dev.forcetower.unes.wear.ui.format.currentLocale
import dev.forcetower.unes.wear.ui.format.unreadLabel
import kotlinx.datetime.LocalDate

@Composable
internal fun TodayScreen(
    onOpenDiscipline: (offerId: String) -> Unit,
    onOpenMessages: () -> Unit,
    onOpenWeek: () -> Unit,
    onOpenImpact: () -> Unit,
) {
    val viewModel: TodayViewModel = hiltViewModel()
    val state by viewModel.state.collectAsStateWithLifecycle()
    var handoff by remember { mutableStateOf<PhoneHandoff?>(null) }
    viewModel.effects.collectAsEffect { effect ->
        when (effect) {
            is TodayEffect.PhoneHandoffDone -> handoff = effect.handoff
        }
    }
    TodayContent(
        state = state,
        onOpenDiscipline = onOpenDiscipline,
        onOpenMessages = onOpenMessages,
        onOpenWeek = onOpenWeek,
        onOpenImpact = onOpenImpact,
        onOpenAppOnPhone = { viewModel.onIntent(TodayIntent.OpenAppOnPhone) },
    )
    PhoneHandoffDialog(handoff = handoff, onDismiss = { handoff = null })
}

@Composable
internal fun TodayContent(
    state: TodayUiState,
    onOpenDiscipline: (offerId: String) -> Unit,
    onOpenMessages: () -> Unit,
    onOpenWeek: () -> Unit,
    onOpenImpact: () -> Unit,
    onOpenAppOnPhone: () -> Unit,
) {
    when {
        state.signedIn == false -> SignedOut(onOpenAppOnPhone)
        state.signedIn == null || !state.semesterLoaded -> LoadingScreen()
        // The first fetch after the phone hands over a session.
        state.semester == null -> if (state.refreshing) LoadingScreen() else EmptyMirror()
        else -> TodayList(state, onOpenDiscipline, onOpenMessages, onOpenWeek, onOpenImpact)
    }
}

@Composable
private fun TodayList(
    state: TodayUiState,
    onOpenDiscipline: (offerId: String) -> Unit,
    onOpenMessages: () -> Unit,
    onOpenWeek: () -> Unit,
    onOpenImpact: () -> Unit,
) {
    val locale = currentLocale()
    val hero = state.nowClass?.toHero()
    val rows = state.timeline.map { it.toClassRow() }
    val finalStretch = finalStretchOf(state.semester, state.today)
    WearListScreen(
        edgeButton = {
            EdgeButton(onClick = onOpenWeek) { Text(stringResource(R.string.week_title)) }
        },
    ) { spec ->
        item(key = "header") {
            ScreenHeader(
                title = stringResource(R.string.today_title),
                modifier = Modifier.transformedHeight(this, spec),
                kicker = state.today?.let { WearFormat.dayKicker(it, locale) },
                transformation = SurfaceTransformation(spec),
            )
        }
        if (hero != null) {
            item(key = "hero") {
                HeroCard(
                    hero = hero,
                    onClick = { onOpenDiscipline(hero.offerId) },
                    modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
                    transformation = SurfaceTransformation(spec),
                )
            }
        }
        item(key = "day") {
            SectionHeader(
                text = if (rows.isEmpty()) {
                    stringResource(R.string.today_day_empty)
                } else {
                    stringResource(R.string.today_day_header, classCount(rows.size))
                },
                modifier = Modifier.transformedHeight(this, spec),
                transformation = SurfaceTransformation(spec),
            )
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
        item(key = "messages") {
            FilledTonalButton(
                onClick = onOpenMessages,
                modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
                transformation = SurfaceTransformation(spec),
            ) {
                IconDisc(
                    icon = Icons.Rounded.ChatBubble,
                    containerColor = MaterialTheme.colorScheme.primaryContainer,
                    tint = MaterialTheme.colorScheme.primary,
                )
                Spacer(Modifier.width(9.dp))
                RowLabels(
                    label = stringResource(R.string.messages_title),
                    secondaryLabel = unreadLabel(state.unreadCount),
                )
                if (state.unreadCount > 0) CountBadge(state.unreadCount)
            }
        }
        if (finalStretch != null) {
            item(key = "final-stretch") {
                FinalStretchCard(
                    finalStretch = finalStretch,
                    modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
                    transformation = SurfaceTransformation(spec),
                )
            }
        }
        item(key = "impact") {
            Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                ImpactShipTrigger(onOpen = onOpenImpact)
            }
        }
    }
}

@Composable
private fun HeroCard(
    hero: TodayHero,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    transformation: SurfaceTransformation? = null,
) {
    val melon = MaterialTheme.melon
    val onHero = melon.colors.fixed.onHero
    TitleCard(
        onClick = onClick,
        containerPainter = rememberBrandMeshPainter(),
        title = {
            Box(Modifier.size(6.dp).background(melon.colors.fixed.live, CircleShape))
            Spacer(Modifier.width(6.dp))
            Eyebrow(
                text = stringResource(if (hero.happeningNow) R.string.hero_now else R.string.hero_next),
                color = melon.onHeroMuted,
            )
        },
        modifier = modifier,
        time = {
            hero.minutes?.let { minutes ->
                Text(
                    text = if (hero.happeningNow) remainingLabel(minutes) else startsInLabel(minutes),
                    style = MaterialTheme.typography.titleSmall,
                    color = onHero,
                )
            }
        },
        colors = CardDefaults.cardWithContainerPainterColors(
            contentColor = onHero,
            titleColor = onHero,
            timeColor = onHero,
        ),
        transformation = transformation,
    ) {
        Column {
            Text(
                text = hero.title,
                style = MaterialTheme.typography.titleLarge,
                color = onHero,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = listOfNotNull(
                    hero.endTime?.let { stringResource(R.string.time_range, hero.startTime, it) } ?: hero.startTime,
                    hero.room,
                ).joinToString(stringResource(R.string.separator)),
                modifier = Modifier.padding(top = 4.dp),
                style = MaterialTheme.typography.bodySmall,
                color = melon.onHeroMuted,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            LinearProgressIndicator(
                progress = { hero.progress },
                modifier = Modifier.fillMaxWidth().padding(top = 9.dp),
                colors = ProgressIndicatorDefaults.colors(indicatorColor = onHero, trackColor = melon.heroTrack),
                strokeWidth = LinearProgressIndicatorDefaults.StrokeWidthSmall,
            )
        }
    }
}

@Composable
private fun FinalStretchCard(
    finalStretch: FinalStretch,
    modifier: Modifier = Modifier,
    transformation: SurfaceTransformation? = null,
) {
    Card(
        modifier = modifier,
        colors = CardDefaults.outlinedCardColors(),
        border = CardDefaults.outlinedCardBorder(),
        transformation = transformation,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconDisc(
                icon = Icons.Rounded.Bolt,
                containerColor = MaterialTheme.colorScheme.surfaceContainerHigh,
                tint = MaterialTheme.colorScheme.primary,
            )
            Spacer(Modifier.width(9.dp))
            RowLabels(
                label = pluralStringResource(
                    R.plurals.final_stretch_days,
                    finalStretch.daysLeft,
                    finalStretch.daysLeft,
                ),
                secondaryLabel = stringResource(R.string.final_stretch_label, finalStretch.semesterLabel),
            )
        }
    }
}

@Composable
private fun startsInLabel(minutes: Int): String =
    when {
        minutes < 60 -> stringResource(R.string.hero_in_minutes, minutes)
        minutes < 24 * 60 -> stringResource(R.string.hero_in_hours, minutes / 60)
        else -> pluralStringResource(R.plurals.hero_in_days, minutes / (24 * 60), minutes / (24 * 60))
    }

@Composable
private fun remainingLabel(minutes: Int): String =
    if (minutes < 60) {
        stringResource(R.string.hero_remaining_minutes, minutes)
    } else {
        stringResource(R.string.hero_remaining_hours, minutes / 60)
    }

@Composable
private fun SignedOut(onOpenAppOnPhone: () -> Unit) {
    NoticeScreen(
        title = stringResource(R.string.signed_out_title),
        body = stringResource(R.string.signed_out_body),
        icon = Icons.Rounded.Smartphone,
        edgeButton = {
            EdgeButton(onClick = onOpenAppOnPhone) { Text(stringResource(R.string.signed_out_open_phone)) }
        },
    )
}

@Composable
private fun EmptyMirror() {
    NoticeScreen(
        title = stringResource(R.string.empty_mirror_title),
        body = stringResource(R.string.empty_mirror_body),
        icon = Icons.Rounded.Smartphone,
    )
}

@Preview(device = WearDevices.SMALL_ROUND, showSystemUi = true)
@Composable
private fun TodayPreview() {
    WearTheme {
        TodayContent(
            state = TodayUiState(
                signedIn = true,
                today = LocalDate(2025, 3, 11),
                semester = OverviewActiveSemester(code = "20251", startDate = "2024-11-04", endDate = "2025-04-03"),
                semesterLoaded = true,
                nowClass = OverviewNowClass(
                    offerId = "o3",
                    code = "EXA854",
                    title = "Cálculo III",
                    teacherName = "Helena Braga",
                    roomLocation = "PA 204",
                    startTime = "19:00",
                    endTime = "20:40",
                    startsInMinutes = 38,
                    topic = null,
                    isHappeningNow = false,
                ),
                timeline = listOf(
                    previewItem("c1", "EXA806", "Estrutura de Dados II", "10:00", "Lab 3", OverviewClassState.DONE),
                    previewItem("c2", "EXA818", "Banco de Dados", "14:00", "PA 108", OverviewClassState.DONE),
                    previewItem("c3", "EXA854", "Cálculo III", "19:00", "PA 204", OverviewClassState.NEXT),
                    previewItem(
                        "c4",
                        "EXA870",
                        "Engenharia de Software II",
                        "21:00",
                        "PA 210",
                        OverviewClassState.LATER,
                    ),
                ),
                unreadCount = 3,
            ),
            onOpenDiscipline = {},
            onOpenMessages = {},
            onOpenWeek = {},
            onOpenImpact = {},
            onOpenAppOnPhone = {},
        )
    }
}

@Preview(device = WearDevices.SMALL_ROUND, showSystemUi = true)
@Composable
private fun TodaySignedOutPreview() {
    WearTheme {
        TodayContent(
            state = TodayUiState(signedIn = false),
            onOpenDiscipline = {},
            onOpenMessages = {},
            onOpenWeek = {},
            onOpenImpact = {},
            onOpenAppOnPhone = {},
        )
    }
}

private fun previewItem(
    classId: String,
    code: String,
    title: String,
    startTime: String,
    room: String,
    state: OverviewClassState,
) = OverviewTodayItem(
    classId = classId,
    offerId = classId,
    code = code,
    title = title,
    startTime = startTime,
    endTime = null,
    roomLocation = room,
    topic = null,
    state = state,
)
