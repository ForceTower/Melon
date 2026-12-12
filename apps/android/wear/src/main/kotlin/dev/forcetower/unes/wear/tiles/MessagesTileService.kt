package dev.forcetower.unes.wear.tiles

import androidx.wear.protolayout.DimensionBuilders.dp
import androidx.wear.protolayout.DimensionBuilders.expand
import androidx.wear.protolayout.LayoutElementBuilders.HORIZONTAL_ALIGN_START
import androidx.wear.protolayout.LayoutElementBuilders.LayoutElement
import androidx.wear.protolayout.LayoutElementBuilders.TEXT_ALIGN_START
import androidx.wear.protolayout.LayoutElementBuilders.VERTICAL_ALIGN_CENTER
import androidx.wear.protolayout.layout.box
import androidx.wear.protolayout.layout.column
import androidx.wear.protolayout.layout.row
import androidx.wear.protolayout.layout.spacer
import androidx.wear.protolayout.material3.CardDefaults.filledTonalCardColors
import androidx.wear.protolayout.material3.MaterialScope
import androidx.wear.protolayout.material3.TitleCardStyle.Companion.smallTitleCardStyle
import androidx.wear.protolayout.material3.Typography
import androidx.wear.protolayout.material3.text
import androidx.wear.protolayout.material3.titleCard
import androidx.wear.protolayout.modifiers.LayoutModifier
import androidx.wear.protolayout.modifiers.background
import androidx.wear.protolayout.modifiers.clip
import androidx.wear.protolayout.modifiers.contentDescription
import androidx.wear.protolayout.types.layoutString
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedItem
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.surfaces.WatchGlance
import dev.forcetower.unes.wear.ui.format.RelativeTime
import dev.forcetower.unes.wear.ui.format.WearFormat
import dev.forcetower.unes.wear.ui.format.parseInstant
import dev.forcetower.unes.wear.ui.navigation.WearLaunch
import kotlin.time.Duration.Companion.minutes

internal class MessagesTileService : GlanceTileService(R.string.messages_title, freshness = 5.minutes) {
    override fun MaterialScope.signedInTile(glance: WatchGlance): LayoutElement = messagesTile(glance)
}

internal fun MaterialScope.messagesTile(glance: WatchGlance): LayoutElement =
    surfaceTile(
        title = context.getString(R.string.messages_title),
        action = context.getString(R.string.tile_messages_action),
        onAction = WearLaunch.Messages,
    ) {
        val message = glance.featuredMessage
        if (message == null) {
            noticeCard(WearLaunch.Messages, context.getString(R.string.messages_empty))
        } else {
            messageCard(message, glance)
        }
    }

private fun MaterialScope.messageCard(
    message: MessageFeedItem,
    glance: WatchGlance,
): LayoutElement {
    val received = parseInstant(message.timestamp)
        ?.let { RelativeTime.between(it, glance.now, glance.timeZone).label(context) }
    val preview = WearFormat.preview(message.subject?.takeIf(String::isNotBlank) ?: message.content)
    val unread = unreadSummary(glance.unreadCount).label(context)
    return titleCard(
        onClick = WearLaunch.Message(message.id).toClickable(context),
        title = { senderRow(message) },
        modifier = LayoutModifier.contentDescription(
            listOfNotNull(message.senderName, received, preview, unread)
                .joinToString(context.getString(R.string.separator)),
        ),
        content = {
            column(
                text(preview.layoutString, maxLines = 2, alignment = TEXT_ALIGN_START),
                spacer(height = dp(UNREAD_GAP)),
                text(unread.layoutString, typography = Typography.BODY_EXTRA_SMALL, color = colorScheme.primary),
                width = expand(),
                horizontalAlignment = HORIZONTAL_ALIGN_START,
            )
        },
        time = received?.let { { text(it.layoutString) } },
        height = expand(),
        colors = filledTonalCardColors().copy(timeColor = TileMuted),
        style = smallTitleCardStyle(),
    )
}

private fun MaterialScope.senderRow(message: MessageFeedItem): LayoutElement {
    val sender = text(message.senderName.layoutString, maxLines = 1, alignment = TEXT_ALIGN_START)
    if (!message.isUnread) return sender
    return row(
        box(
            width = dp(UNREAD_DOT),
            height = dp(UNREAD_DOT),
            modifier = LayoutModifier.background(colorScheme.primary).clip(UNREAD_DOT / 2),
        ),
        spacer(width = dp(UNREAD_DOT)),
        sender,
        verticalAlignment = VERTICAL_ALIGN_CENTER,
    )
}

private const val UNREAD_DOT = 6f
private const val UNREAD_GAP = 2f
