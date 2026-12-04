package dev.forcetower.unes.ui.feature.courseprogress

import android.icu.text.MessageFormat
import java.text.NumberFormat
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale

internal object CourseProgressFormat {

    fun count(
        value: Int,
        locale: Locale = Locale.getDefault(),
    ): String = NumberFormat.getIntegerInstance(locale).format(value.toLong())

    // `value` is 0…100.
    fun percent(
        value: Double,
        fractionDigits: Int = 2,
        locale: Locale = Locale.getDefault(),
    ): String =
        NumberFormat.getPercentInstance(locale).apply {
            minimumFractionDigits = 0
            maximumFractionDigits = fractionDigits
        }.format(value / 100)

    // Always one decimal so 37,1% never rounds up to a round 40 in the reader's head.
    fun headlinePercent(
        value: Double,
        locale: Locale = Locale.getDefault(),
    ): String =
        NumberFormat.getPercentInstance(locale).apply {
            minimumFractionDigits = 1
            maximumFractionDigits = 1
        }.format(value / 100)

    // Locales ICU has no ordinal rules for fall back to the plain number.
    fun ordinal(
        period: Int,
        locale: Locale = Locale.getDefault(),
    ): String =
        runCatching {
            ordinalFormats.getOrPut(locale) { MessageFormat("{0,ordinal}", locale) }
                .format(arrayOf(period))
        }.getOrNull() ?: period.toString()

    private val ordinalFormats = mutableMapOf<Locale, MessageFormat>()

    fun syncedAt(
        epochMillis: Long,
        locale: Locale = Locale.getDefault(),
    ): String =
        DateTimeFormatter
            .ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT)
            .withLocale(locale)
            .format(Instant.ofEpochMilli(epochMillis).atZone(ZoneId.systemDefault()))

    fun asOf(
        raw: String,
        locale: Locale = Locale.getDefault(),
    ): String? =
        runCatching { LocalDate.parse(raw) }.getOrNull()?.let {
            DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(locale).format(it)
        }
}
