package dev.forcetower.unes.wear.ui.feature.messages

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.DoneAll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.wear.compose.material3.CardDefaults
import androidx.wear.compose.material3.ConfirmationDialog
import androidx.wear.compose.material3.ConfirmationDialogDefaults
import androidx.wear.compose.material3.EdgeButton
import androidx.wear.compose.material3.Icon
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.SurfaceTransformation
import androidx.wear.compose.material3.Text
import androidx.wear.compose.material3.TitleCard
import androidx.wear.compose.material3.confirmationDialogCurvedText
import androidx.wear.compose.material3.lazy.transformedHeight
import androidx.wear.tooling.preview.devices.WearDevices
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedItem
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedOrigin
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedSource
import dev.forcetower.unes.mvi.collectAsEffect
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.theme.WearTheme
import dev.forcetower.unes.wear.theme.melon
import dev.forcetower.unes.wear.ui.components.LoadingScreen
import dev.forcetower.unes.wear.ui.components.ScreenHeader
import dev.forcetower.unes.wear.ui.components.SectionHeader
import dev.forcetower.unes.wear.ui.components.WearListScreen
import dev.forcetower.unes.wear.ui.format.RelativeTime
import dev.forcetower.unes.wear.ui.format.WearFormat
import dev.forcetower.unes.wear.ui.format.label
import dev.forcetower.unes.wear.ui.format.parseInstant
import dev.forcetower.unes.wear.ui.format.unreadLabel
import kotlin.time.Instant
import kotlinx.datetime.TimeZone

@Composable
internal fun MessagesScreen(onOpenMessage: (id: String) -> Unit) {
    val viewModel: MessagesViewModel = hiltViewModel()
    val state by viewModel.state.collectAsStateWithLifecycle()
    var confirmAllRead by remember { mutableStateOf(false) }
    viewModel.effects.collectAsEffect { effect ->
        when (effect) {
            MessagesEffect.AllMarkedRead -> confirmAllRead = true
        }
    }

    if (state.loaded) {
        MessagesContent(
            state = state,
            onOpenMessage = onOpenMessage,
            onMarkAllRead = { viewModel.onIntent(MessagesIntent.MarkAllRead) },
        )
    } else {
        LoadingScreen()
    }

    val confirmationText = stringResource(R.string.messages_all_read)
    val confirmationStyle = ConfirmationDialogDefaults.curvedTextStyle
    ConfirmationDialog(
        visible = confirmAllRead,
        onDismissRequest = { confirmAllRead = false },
        curvedText = { confirmationDialogCurvedText(text = confirmationText, style = confirmationStyle) },
    ) {
        Icon(
            imageVector = Icons.Rounded.DoneAll,
            contentDescription = null,
            modifier = Modifier.size(ConfirmationDialogDefaults.SmallIconSize),
        )
    }
}

@Composable
internal fun MessagesContent(
    state: MessagesUiState,
    onOpenMessage: (id: String) -> Unit,
    onMarkAllRead: () -> Unit,
) {
    val items = state.items
    WearListScreen(
        edgeButton = if (state.unreadCount > 0) {
            {
                EdgeButton(onClick = onMarkAllRead) { Text(stringResource(R.string.messages_mark_all_read)) }
            }
        } else {
            null
        },
    ) { spec ->
        item(key = "header") {
            ScreenHeader(
                title = stringResource(R.string.messages_title),
                modifier = Modifier.transformedHeight(this, spec),
                kicker = unreadLabel(state.unreadCount),
                transformation = SurfaceTransformation(spec),
            )
        }
        if (items.isEmpty()) {
            item(key = "empty") {
                SectionHeader(
                    text = stringResource(R.string.messages_empty),
                    modifier = Modifier.transformedHeight(this, spec),
                    transformation = SurfaceTransformation(spec),
                )
            }
        }
        items(items.size, key = { items[it].id }) { index ->
            val message = items[index]
            MessageCard(
                message = message,
                received = parseInstant(message.timestamp)?.let { RelativeTime.between(it, state.now, state.timeZone) },
                onClick = { onOpenMessage(message.id) },
                modifier = Modifier.fillMaxWidth().transformedHeight(this, spec),
                transformation = SurfaceTransformation(spec),
            )
        }
    }
}

@Composable
private fun MessageCard(
    message: MessageFeedItem,
    received: RelativeTime?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    transformation: SurfaceTransformation? = null,
) {
    val unread = message.isUnread
    val accent = message.origin.accent()
    TitleCard(
        onClick = onClick,
        title = {
            Box(
                modifier = Modifier.size(22.dp).background(accent.copy(alpha = 0.22f), CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                Icon(message.origin.icon(), contentDescription = null, modifier = Modifier.size(14.dp), tint = accent)
            }
            Spacer(Modifier.width(7.dp))
            Text(
                text = message.senderName,
                modifier = Modifier.weight(1f),
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = if (unread) FontWeight.ExtraBold else FontWeight.SemiBold,
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        },
        modifier = modifier,
        time = received?.let {
            {
                Text(
                    text = it.label(),
                    style = MaterialTheme.typography.bodyExtraSmall,
                    color = MaterialTheme.melon.muted,
                )
            }
        },
        colors = if (unread) {
            CardDefaults.cardColors(containerColor = MaterialTheme.melon.unreadContainer)
        } else {
            CardDefaults.outlinedCardColors()
        },
        border = if (unread) null else CardDefaults.outlinedCardBorder(),
        transformation = transformation,
    ) {
        Text(
            text = WearFormat.preview(message.subject?.takeIf(String::isNotBlank) ?: message.content),
            style = MaterialTheme.typography.bodySmall,
            fontWeight = if (unread) FontWeight.SemiBold else FontWeight.Medium,
            color = if (unread) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.melon.muted,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Preview(device = WearDevices.SMALL_ROUND, showSystemUi = true)
@Composable
private fun MessagesPreview() {
    val now = Instant.parse("2025-03-11T21:22:00Z")
    WearTheme {
        MessagesContent(
            state = MessagesUiState(
                items = listOf(
                    previewMessage(
                        id = "m1",
                        origin = MessageFeedOrigin.CAMPUS,
                        sender = "Coordenação do curso",
                        content = "Prazo de rematrícula até sexta-feira.",
                        timestamp = "2025-03-11T19:20:00Z",
                        unread = true,
                    ),
                    previewMessage(
                        id = "m2",
                        origin = MessageFeedOrigin.DISCIPLINE,
                        sender = "Helena Braga",
                        content = "Lista 4 disponível no ambiente virtual. Entrega até domingo, 16/03.",
                        timestamp = "2025-03-10T20:40:00Z",
                        unread = true,
                    ),
                    previewMessage(
                        id = "m3",
                        origin = MessageFeedOrigin.APP,
                        sender = "UNES",
                        content = "Novidade: o UNES agora também está no seu relógio.",
                        timestamp = "2025-03-05T15:00:00Z",
                        unread = false,
                    ),
                ),
                loaded = true,
                unreadCount = 2,
                now = now,
                timeZone = TimeZone.of("America/Bahia"),
            ),
            onOpenMessage = {},
            onMarkAllRead = {},
        )
    }
}

private fun previewMessage(
    id: String,
    origin: MessageFeedOrigin,
    sender: String,
    content: String,
    timestamp: String,
    unread: Boolean,
) = MessageFeedItem(
    id = id,
    source = if (origin == MessageFeedOrigin.APP) MessageFeedSource.APP else MessageFeedSource.UPSTREAM,
    origin = origin,
    disciplineCode = null,
    disciplineName = null,
    subject = null,
    content = content,
    senderName = sender,
    senderType = null,
    authorName = null,
    timestamp = timestamp,
    isUnread = unread,
    isStarred = false,
    attachmentCount = 0,
    imageCount = 0,
)
