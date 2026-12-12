package dev.forcetower.unes.ui.feature.assistants

import android.icu.text.DisplayContext
import android.icu.text.RelativeDateTimeFormatter
import android.icu.text.RelativeDateTimeFormatter.AbsoluteUnit
import android.icu.text.RelativeDateTimeFormatter.Direction
import android.icu.text.RelativeDateTimeFormatter.RelativeUnit
import android.icu.util.ULocale
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import dev.forcetower.unes.R
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.time.Duration
import kotlin.time.Instant

@Composable
internal fun assistantPermissionsLine(permissionCount: Int): String =
    if (permissionCount == 0) {
        stringResource(R.string.assistants_permissions_none)
    } else {
        pluralStringResource(R.plurals.assistants_permissions, permissionCount, permissionCount)
    }

@Composable
internal fun assistantDetailLine(
    assistant: ConnectedAssistant,
    now: Instant,
): String {
    val locale = LocalConfiguration.current.locales[0]
    val since = stringResource(
        R.string.assistants_since,
        remember(assistant.connectedOn, assistant.connectedThisYear, locale) {
            formatConnectedDate(assistant.connectedOn, assistant.connectedThisYear, locale)
        },
    )
    val lastUsedAt = assistant.lastUsedAt ?: return since
    val lastUse = stringResource(
        R.string.assistants_last_use,
        remember(lastUsedAt, now, locale) { formatLastUse(lastUsedAt, now, locale) },
    )
    return stringResource(R.string.assistants_detail_format, since, lastUse)
}

// "1 out", gaining the year once it is not the current one.
private fun formatConnectedDate(
    connectedOn: LocalDate,
    thisYear: Boolean,
    locale: Locale,
): String {
    val pattern = if (thisYear) "d MMM" else "d MMM yyyy"
    return connectedOn.format(DateTimeFormatter.ofPattern(pattern, locale)).replace(".", "")
}

// The system's own relative wording ("há 2 h"), stopping at minutes: a use
// from seconds ago reads as "agora". Abbreviation dots go, as in the dates.
private fun formatLastUse(
    lastUsedAt: Instant,
    now: Instant,
    locale: Locale,
): String = relativeLastUse(lastUsedAt, now, locale).replace(".", "")

private fun relativeLastUse(
    lastUsedAt: Instant,
    now: Instant,
    locale: Locale,
): String {
    val formatter = RelativeDateTimeFormatter.getInstance(
        ULocale.forLocale(locale),
        null,
        RelativeDateTimeFormatter.Style.SHORT,
        DisplayContext.CAPITALIZATION_NONE,
    )
    val elapsed = (now - lastUsedAt).coerceAtLeast(Duration.ZERO)
    val (quantity, unit) = when {
        elapsed.inWholeMinutes < 1 -> return formatter.format(Direction.PLAIN, AbsoluteUnit.NOW)
        elapsed.inWholeHours < 1 -> elapsed.inWholeMinutes to RelativeUnit.MINUTES
        elapsed.inWholeDays < 1 -> elapsed.inWholeHours to RelativeUnit.HOURS
        elapsed.inWholeDays < DAYS_PER_MONTH -> elapsed.inWholeDays to RelativeUnit.DAYS
        elapsed.inWholeDays < DAYS_PER_YEAR -> elapsed.inWholeDays / DAYS_PER_MONTH to RelativeUnit.MONTHS
        else -> elapsed.inWholeDays / DAYS_PER_YEAR to RelativeUnit.YEARS
    }
    return formatter.format(quantity.toDouble(), Direction.LAST, unit)
}

private const val DAYS_PER_MONTH = 30L
private const val DAYS_PER_YEAR = 365L
