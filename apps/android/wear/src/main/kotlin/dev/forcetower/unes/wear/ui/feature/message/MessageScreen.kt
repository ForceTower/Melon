package dev.forcetower.unes.wear.ui.feature.message

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.BookmarkBorder
import androidx.compose.material.icons.rounded.Smartphone
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.wear.compose.material3.EdgeButton
import androidx.wear.compose.material3.FilledTonalButton
import androidx.wear.compose.material3.Icon
import androidx.wear.compose.material3.ListHeader
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.SurfaceTransformation
import androidx.wear.compose.material3.Text
import androidx.wear.compose.material3.lazy.transformedHeight
import androidx.wear.tooling.preview.devices.WearDevices
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedDetail
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedOrigin
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedSource
import dev.forcetower.unes.mvi.collectAsEffect
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.theme.WearTheme
import dev.forcetower.unes.wear.theme.melon
import dev.forcetower.unes.wear.ui.components.Eyebrow
import dev.forcetower.unes.wear.ui.components.LoadingScreen
import dev.forcetower.unes.wear.ui.components.PhoneHandoff
import dev.forcetower.unes.wear.ui.components.PhoneHandoffDialog
import dev.forcetower.unes.wear.ui.components.WearListScreen
import dev.forcetower.unes.wear.ui.feature.messages.accent
import dev.forcetower.unes.wear.ui.feature.messages.label
import dev.forcetower.unes.wear.ui.format.NearDay
import dev.forcetower.unes.wear.ui.format.WearFormat
import dev.forcetower.unes.wear.ui.format.label
import dev.forcetower.unes.wear.ui.format.parseInstant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone
import kotlinx.datetime.toLocalDateTime

@Composable
internal fun MessageScreen(
    messageId: String,
    onMissing: () -> Unit,
) {
    val viewModel = hiltViewModel<MessageViewModel, MessageViewModel.Factory>(
        creationCallback = { factory -> factory.create(messageId) },
    )
    val state by viewModel.state.collectAsStateWithLifecycle()
    var handoff by remember { mutableStateOf<PhoneHandoff?>(null) }
    viewModel.effects.collectAsEffect { effect ->
        when (effect) {
            MessageEffect.Missing -> onMissing()
            is MessageEffect.PhoneHandoffDone -> handoff = effect.handoff
        }
    }

    val detail = state.detail
    if (detail == null) {
        LoadingScreen()
    } else {
        MessageContent(
            message = detail,
            today = state.today,
            timeZone = state.timeZone,
            onToggleStar = { viewModel.onIntent(MessageIntent.ToggleStar) },
            onOpenOnPhone = { viewModel.onIntent(MessageIntent.OpenOnPhone) },
        )
    }
    PhoneHandoffDialog(handoff = handoff, onDismiss = { handoff = null })
}

@Composable
internal fun MessageContent(
    message: MessageFeedDetail,
    today: LocalDate,
    timeZone: TimeZone,
    onToggleStar: () -> Unit,
    onOpenOnPhone: () -> Unit,
) {
    val paragraphs = remember(message.content) { WearFormat.paragraphs(message.content) }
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
                MessageHeader(message, today, timeZone)
            }
        }
        if (!message.subject.isNullOrBlank()) {
            item(key = "subject") {
                Text(
                    text = message.subject.orEmpty(),
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 6.dp),
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                )
            }
        }
        items(paragraphs.size, key = { "paragraph-$it" }) { index ->
            Text(
                text = paragraphs[index],
                modifier = Modifier.fillMaxWidth().padding(horizontal = 6.dp, vertical = 2.dp),
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        item(key = "save") {
            FilledTonalButton(
                onClick = onToggleStar,
                modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
                transformation = SurfaceTransformation(spec),
                icon = {
                    Icon(
                        imageVector = if (message.isStarred) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                    )
                },
                label = {
                    Text(
                        text = stringResource(if (message.isStarred) R.string.message_saved else R.string.message_save),
                        style = MaterialTheme.typography.labelMedium,
                    )
                },
            )
        }
    }
}

@Composable
private fun MessageHeader(
    message: MessageFeedDetail,
    today: LocalDate,
    timeZone: TimeZone,
) {
    val received = remember(message.timestamp, timeZone) {
        parseInstant(message.timestamp)?.toLocalDateTime(timeZone)
    }
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Eyebrow(
            text = message.disciplineName?.takeIf { message.origin == MessageFeedOrigin.DISCIPLINE }
                ?: message.origin.label(),
            color = message.origin.accent(),
        )
        Text(
            text = message.senderName,
            modifier = Modifier.padding(top = 2.dp),
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.onSurface,
            textAlign = TextAlign.Center,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
        )
        if (received != null) {
            val day = when (val near = NearDay.of(received.date, today)) {
                NearDay.Today, NearDay.Yesterday -> near
                else -> NearDay.On(received.date)
            }
            Text(
                text = stringResource(
                    R.string.message_received,
                    day.label(),
                    WearFormat.clock(received.time.toString()),
                ),
                modifier = Modifier.padding(top = 3.dp),
                style = MaterialTheme.typography.bodyExtraSmall,
                color = MaterialTheme.melon.muted,
            )
        }
    }
}

@Preview(device = WearDevices.SMALL_ROUND, showSystemUi = true)
@Composable
private fun MessagePreview() {
    WearTheme {
        MessageContent(
            message = MessageFeedDetail(
                id = "m1",
                source = MessageFeedSource.UPSTREAM,
                origin = MessageFeedOrigin.CAMPUS,
                disciplineCode = null,
                disciplineName = null,
                subject = null,
                content = "O prazo de rematrícula para 2025.2 termina nesta sexta-feira, 14/03.\n\n" +
                    "As vagas remanescentes por componente estão no portal do discente.",
                senderName = "Coordenação do curso",
                senderType = null,
                authorName = null,
                timestamp = "2025-03-11T19:20:00Z",
                isUnread = false,
                isStarred = false,
                attachments = emptyList(),
            ),
            today = LocalDate(2025, 3, 11),
            timeZone = TimeZone.of("America/Bahia"),
            onToggleStar = {},
            onOpenOnPhone = {},
        )
    }
}
