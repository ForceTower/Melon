package dev.forcetower.unes.wear.ui.format

import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.floor
import kotlin.time.Instant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone
import kotlinx.datetime.daysUntil
import kotlinx.datetime.toJavaLocalDate
import kotlinx.datetime.toLocalDateTime

internal object WearFormat {
    // "Ter, 11 mar"
    fun dayKicker(
        date: LocalDate,
        locale: Locale,
    ): String = "${weekdayShort(date, locale)}, ${shortDate(date, locale)}"

    fun shortDate(
        date: LocalDate,
        locale: Locale,
    ): String = format(date, "d MMM", locale)

    fun weekdayShort(
        date: LocalDate,
        locale: Locale,
    ): String = format(date, "EEE", locale).capitalized(locale)

    // "Terça", without the "-feira" pt-BR weekdays carry.
    fun weekdayName(
        date: LocalDate,
        locale: Locale,
    ): String = format(date, "EEEE", locale).substringBefore('-').capitalized(locale)

    fun weekdayAndDay(
        date: LocalDate,
        locale: Locale,
    ): String = "${weekdayShort(date, locale)} ${date.day}"

    // "10 – 15 mar", or "28 fev – 5 mar" across a month boundary.
    fun dateRange(
        first: LocalDate,
        last: LocalDate,
        locale: Locale,
    ): String {
        val start = if (first.month == last.month) first.day.toString() else shortDate(first, locale)
        return "$start – ${shortDate(last, locale)}"
    }

    // Times come as "19:00" or "19:00:00".
    fun clock(time: String): String = time.take(5)

    // Truncated like the university does, so a 6,95 never reads as a 7,0.
    fun grade(
        value: Double,
        locale: Locale,
    ): String = String.format(locale, "%.1f", floor(value * 10 + 1e-9) / 10)

    // "20251" → "2025.1"
    fun semesterCode(code: String): String =
        if (code.length == 5 && code.all(Char::isDigit)) "${code.take(4)}.${code.last()}" else code

    fun paragraphs(body: String): List<String> =
        body.split(Regex("\\n\\s*\\n")).map { it.trim() }.filter { it.isNotEmpty() }

    fun preview(text: String): String = text.replace(Regex("\\s+"), " ").trim()

    private fun format(
        date: LocalDate,
        pattern: String,
        locale: Locale,
    ): String = DateTimeFormatter.ofPattern(pattern, locale).format(date.toJavaLocalDate()).replace(".", "")

    private fun String.capitalized(locale: Locale): String = replaceFirstChar { it.titlecase(locale) }
}

internal sealed interface RelativeTime {
    data object Now : RelativeTime

    data class Minutes(
        val count: Int,
    ) : RelativeTime

    data class Hours(
        val count: Int,
    ) : RelativeTime

    data object Yesterday : RelativeTime

    data class Days(
        val count: Int,
    ) : RelativeTime

    companion object {
        fun between(
            then: Instant,
            now: Instant,
            zone: TimeZone,
        ): RelativeTime {
            val minutes = (now - then).inWholeMinutes
            val days = then.toLocalDateTime(zone).date.daysUntil(now.toLocalDateTime(zone).date)
            return when {
                minutes < 1 -> Now
                minutes < 60 -> Minutes(minutes.toInt())
                days <= 0 -> Hours((minutes / 60).toInt())
                days == 1 -> Yesterday
                else -> Days(days)
            }
        }
    }
}

internal sealed interface NearDay {
    data object Today : NearDay

    data object Yesterday : NearDay

    data object Tomorrow : NearDay

    data class InDays(
        val count: Int,
    ) : NearDay

    data class On(
        val date: LocalDate,
    ) : NearDay

    companion object {
        // Past days are dated; only the future counts down.
        fun of(
            date: LocalDate,
            today: LocalDate,
        ): NearDay =
            when (val days = today.daysUntil(date)) {
                0 -> Today
                -1 -> Yesterday
                1 -> Tomorrow
                else -> if (days > 1) InDays(days) else On(date)
            }
    }
}

internal fun parseInstant(iso: String): Instant? = runCatching { Instant.parse(iso) }.getOrNull()

// Upstream dates come as "yyyy-MM-dd", sometimes with a time after it.
internal fun parseDate(iso: String?): LocalDate? =
    iso?.take(10)?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
