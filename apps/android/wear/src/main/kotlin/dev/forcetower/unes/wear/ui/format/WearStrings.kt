package dev.forcetower.unes.wear.ui.format

import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import dev.forcetower.unes.wear.R
import java.util.Locale

@Composable
internal fun currentLocale(): Locale = LocalConfiguration.current.locales[0]

@Composable
internal fun classCount(count: Int): String = pluralStringResource(R.plurals.class_count, count, count)

@Composable
internal fun unreadLabel(count: Int): String =
    if (count == 0) {
        stringResource(R.string.messages_all_read)
    } else {
        pluralStringResource(R.plurals.messages_unread, count, count)
    }

@Composable
internal fun RelativeTime.label(): String =
    when (this) {
        RelativeTime.Now -> stringResource(R.string.time_now)
        is RelativeTime.Minutes -> stringResource(R.string.time_minutes, count)
        is RelativeTime.Hours -> stringResource(R.string.time_hours, count)
        RelativeTime.Yesterday -> stringResource(R.string.time_yesterday)
        is RelativeTime.Days -> stringResource(R.string.time_days, count)
    }

@Composable
internal fun NearDay.label(): String =
    when (this) {
        NearDay.Today -> stringResource(R.string.day_today)
        NearDay.Yesterday -> stringResource(R.string.day_yesterday)
        NearDay.Tomorrow -> stringResource(R.string.day_tomorrow)
        is NearDay.InDays -> pluralStringResource(R.plurals.day_in_days, count, count)
        is NearDay.On -> WearFormat.shortDate(date, currentLocale())
    }
