package dev.forcetower.unes.wear.ui.feature.messages

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.rounded.AccountBalance
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.Person
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.wear.compose.material3.MaterialTheme
import dev.forcetower.melon.feature.messages.domain.model.MessageFeedOrigin
import dev.forcetower.unes.wear.R
import dev.forcetower.unes.wear.theme.melon

@Composable
internal fun MessageFeedOrigin.accent(): Color {
    val palette = MaterialTheme.melon.colors.palette
    return when (this) {
        MessageFeedOrigin.DISCIPLINE -> palette.jade
        MessageFeedOrigin.SECRETARIAT, MessageFeedOrigin.CAMPUS -> palette.amber
        MessageFeedOrigin.APP -> palette.violet
        MessageFeedOrigin.DIRECT -> palette.sky
    }
}

internal fun MessageFeedOrigin.icon(): ImageVector =
    when (this) {
        MessageFeedOrigin.DISCIPLINE -> Icons.AutoMirrored.Rounded.MenuBook
        MessageFeedOrigin.SECRETARIAT -> Icons.Rounded.AccountBalance
        MessageFeedOrigin.CAMPUS -> Icons.Rounded.Campaign
        MessageFeedOrigin.APP -> Icons.Rounded.AutoAwesome
        MessageFeedOrigin.DIRECT -> Icons.Rounded.Person
    }

@Composable
internal fun MessageFeedOrigin.label(): String =
    stringResource(
        when (this) {
            MessageFeedOrigin.DISCIPLINE -> R.string.message_origin_discipline
            MessageFeedOrigin.SECRETARIAT -> R.string.message_origin_secretariat
            MessageFeedOrigin.CAMPUS -> R.string.message_origin_campus
            MessageFeedOrigin.APP -> R.string.message_origin_app
            MessageFeedOrigin.DIRECT -> R.string.message_origin_direct
        },
    )
