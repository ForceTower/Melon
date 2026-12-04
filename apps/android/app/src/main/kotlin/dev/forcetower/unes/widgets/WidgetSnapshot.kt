package dev.forcetower.unes.widgets

import android.content.Context
import java.io.File
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

// Only raw schedule data lives here. Time-derived state is recomputed from
// `now` at every widget update via `renderEntry`, so a stale snapshot still
// produces a correct entry.
@Serializable
internal data class WidgetSnapshot(
    val generatedAtEpochMs: Long,
    val todayDateIso: String,
    val today: List<Class>,
    val nextDay: NextDay?,
) {
    @Serializable
    data class Class(
        val classId: String,
        val code: String,
        val title: String,
        val prof: String?,
        val room: String?,
        val topic: String?,
        // "HH:mm"
        val startTime: String,
        // "HH:mm"; null when upstream didn't ship one.
        val endTime: String?,
    )

    @Serializable
    data class NextDay(
        // "YYYY-MM-DD".
        val dateIso: String,
        val daysAway: Int,
        val first: Class,
    )

    companion object {
        const val FILE_NAME = "next-class-snapshot.json"

        fun file(context: Context): File = File(context.filesDir, FILE_NAME)

        fun load(
            context: Context,
            json: Json,
        ): WidgetSnapshot? {
            val f = file(context)
            if (!f.exists()) return null
            return runCatching {
                json.decodeFromString(serializer(), f.readText())
            }.getOrNull()
        }

        fun save(
            context: Context,
            json: Json,
            snapshot: WidgetSnapshot,
        ) {
            val f = file(context)
            // Atomic replace so a half-written JSON never lands on disk for the
            // widget reader to trip over.
            val tmp = File(f.parentFile, "${f.name}.tmp")
            tmp.writeText(json.encodeToString(serializer(), snapshot))
            if (!tmp.renameTo(f)) {
                // renameTo can fail across some filesystems — fall back to a
                // copy + delete which is still atomic w.r.t. partial writes
                // because the temp file contains the full payload.
                f.writeText(tmp.readText())
                tmp.delete()
            }
        }
    }
}

// The receiver's tick path is theme-agnostic and can pass `isDark = false`
// (the bar/subject colors aren't read by the alarm scheduler).
internal fun loadCurrentEntry(
    context: Context,
    json: Json,
    isDark: Boolean = false,
): NextClassEntry? {
    val snapshot = WidgetSnapshot.load(context, json) ?: return null
    val tz = TimeZone.getDefault()
    val now = Calendar.getInstance(tz)
    val nowMinutes = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
    val nowDateIso = String.format(
        Locale.US,
        "%04d-%02d-%02d",
        now.get(Calendar.YEAR),
        now.get(Calendar.MONTH) + 1,
        now.get(Calendar.DAY_OF_MONTH),
    )
    return snapshot.renderEntry(
        nowDateIso = nowDateIso,
        nowMinutes = nowMinutes,
        weekdayResolver = ::weekdayLabelForIsoDay,
        isDark = isDark,
    )
}

internal fun WidgetSnapshot.renderEntry(
    nowDateIso: String,
    nowMinutes: Int,
    weekdayResolver: (isoDay: String) -> String? = { null },
    isDark: Boolean = false,
): NextClassEntry {
    val todayIsToday = todayDateIso == nowDateIso
    val currentClasses = if (todayIsToday) today else emptyList()

    val running = currentClasses.firstOrNull { c ->
        val start = parseHhMm(c.startTime) ?: return@firstOrNull false
        val end = parseHhMm(c.endTime) ?: return@firstOrNull false
        nowMinutes in start until end
    }

    val upcoming = currentClasses
        .mapNotNull { c ->
            val start = parseHhMm(c.startTime) ?: return@mapNotNull null
            if (start <= nowMinutes) null else c to start
        }
        .minByOrNull { it.second }
        ?.first

    val completedCount = currentClasses.count { c ->
        val end = parseHhMm(c.endTime) ?: return@count false
        nowMinutes >= end
    }

    val bars = currentClasses.map { c ->
        val start = parseHhMm(c.startTime) ?: 0
        val end = parseHhMm(c.endTime) ?: start
        val state = when {
            nowMinutes >= end -> NextClassEntry.TodayBar.State.Done
            upcoming != null && upcoming.classId == c.classId -> NextClassEntry.TodayBar.State.Next
            running != null && running.classId == c.classId -> NextClassEntry.TodayBar.State.Next
            else -> NextClassEntry.TodayBar.State.Later
        }
        NextClassEntry.TodayBar(
            code = shortCode(c.code),
            time = c.startTime,
            state = state,
            colorArgb = SubjectPalette.argb(c.code, isDark),
        )
    }

    // In the final stretch of a running class we shift attention to the
    // next class so the student gets a heads-up before walking out, but only
    // when there's actually another class to flag.
    val inClassSwitchThreshold = 30
    if (running != null) {
        val start = parseHhMm(running.startTime) ?: nowMinutes
        val end = parseHhMm(running.endTime) ?: (nowMinutes + 60)
        val endsIn = (end - nowMinutes).coerceAtLeast(0)
        val handOff = endsIn <= inClassSwitchThreshold && upcoming != null
        if (!handOff) {
            return NextClassEntry(
                state = NextClassState.InClass,
                code = running.code,
                shortCode = shortCode(running.code),
                title = running.title,
                shortTitle = shortTitle(running.title),
                prof = running.prof.orEmpty(),
                room = running.room.orEmpty(),
                startsIn = 0,
                endsIn = endsIn,
                totalDurationMin = (end - start).coerceAtLeast(1),
                startTime = running.startTime,
                endTime = running.endTime.orEmpty(),
                topic = running.topic,
                todayBars = bars,
                dayDoneLine = null,
                completedTodayCount = completedCount,
                subjectColorArgb = SubjectPalette.argb(running.code, isDark),
            )
        }
    }

    if (upcoming != null) {
        val start = parseHhMm(upcoming.startTime) ?: nowMinutes
        val end = parseHhMm(upcoming.endTime) ?: start
        return NextClassEntry(
            state = NextClassState.Upcoming,
            code = upcoming.code,
            shortCode = shortCode(upcoming.code),
            title = upcoming.title,
            shortTitle = shortTitle(upcoming.title),
            prof = upcoming.prof.orEmpty(),
            room = upcoming.room.orEmpty(),
            startsIn = (start - nowMinutes).coerceAtLeast(0),
            endsIn = 0,
            totalDurationMin = (end - start).coerceAtLeast(1),
            startTime = upcoming.startTime,
            endTime = upcoming.endTime.orEmpty(),
            topic = upcoming.topic,
            todayBars = bars,
            dayDoneLine = null,
            completedTodayCount = completedCount,
            subjectColorArgb = SubjectPalette.argb(upcoming.code, isDark),
        )
    }

    // Surface `nextDay` so the main subject area on Small / Large renders real
    // data — countdown spans the day boundary.
    //
    // Re-derive `daysAway` against render time: `n.daysAway` was computed
    // when the snapshot was written, so it drifts on day rollover before
    // the host writes a fresh snapshot. When the re-derivation lands at
    // 0 — i.e. the next populated day is *today* — emit `Upcoming` instead
    // of `DayDone` so the copy doesn't read "Sem aulas até hoje, 07:30"
    // while a class is genuinely coming up later today.
    val n = nextDay
    if (n != null) {
        val nextStart = parseHhMm(n.first.startTime) ?: 0
        val nextEnd = parseHhMm(n.first.endTime) ?: nextStart
        val daysAway = (daysBetweenIsoDays(nowDateIso, n.dateIso) ?: n.daysAway).coerceAtLeast(0)
        val startsIn = (daysAway * 1440 - nowMinutes + nextStart).coerceAtLeast(0)
        val isToday = daysAway == 0
        return NextClassEntry(
            state = if (isToday) NextClassState.Upcoming else NextClassState.DayDone,
            code = n.first.code,
            shortCode = shortCode(n.first.code),
            title = n.first.title,
            shortTitle = shortTitle(n.first.title),
            prof = n.first.prof.orEmpty(),
            room = n.first.room.orEmpty(),
            startsIn = startsIn,
            endsIn = 0,
            totalDurationMin = (nextEnd - nextStart).coerceAtLeast(1),
            startTime = n.first.startTime,
            endTime = n.first.endTime.orEmpty(),
            topic = n.first.topic,
            todayBars = bars,
            dayDoneLine = if (isToday) null else formatDayDoneLine(n, daysAway, weekdayResolver),
            completedTodayCount = completedCount,
            subjectColorArgb = SubjectPalette.argb(n.first.code, isDark),
        )
    }

    return NextClassEntry(
        state = NextClassState.DayDone,
        code = "",
        shortCode = "",
        title = "",
        shortTitle = "",
        prof = "",
        room = "",
        startsIn = 0,
        endsIn = 0,
        totalDurationMin = 0,
        startTime = "",
        endTime = "",
        topic = null,
        todayBars = bars,
        dayDoneLine = null,
        completedTodayCount = completedCount,
        subjectColorArgb = 0xFF3B9EAE.toInt(),
    )
}

private fun formatDayDoneLine(
    nextDay: WidgetSnapshot.NextDay,
    daysAway: Int,
    weekdayResolver: (isoDay: String) -> String?,
): String {
    val when_ = when (daysAway) {
        0 -> "hoje"
        1 -> "amanhã"
        in 2..Int.MAX_VALUE -> weekdayResolver(nextDay.dateIso) ?: "em $daysAway dias"
        else -> "em breve"
    }
    val title = nextDay.first.title
    var line = "$when_, ${nextDay.first.startTime} · $title"
    val room = nextDay.first.room
    if (!room.isNullOrEmpty()) line += " — $room"
    return line
}

internal fun daysBetweenIsoDays(
    from: String,
    to: String,
): Int? {
    val a = parseIsoDay(from) ?: return null
    val b = parseIsoDay(to) ?: return null
    val diffMs = b.timeInMillis - a.timeInMillis
    // Use the per-day midpoint rounding to absorb DST transitions without
    // ever crossing a calendar-day boundary.
    return ((diffMs + (if (diffMs >= 0) 43_200_000L else -43_200_000L)) / 86_400_000L).toInt()
}

private fun parseIsoDay(iso: String): Calendar? {
    val parts = iso.split("-")
    if (parts.size != 3) return null
    val year = parts[0].toIntOrNull() ?: return null
    val month = parts[1].toIntOrNull() ?: return null
    val day = parts[2].toIntOrNull() ?: return null
    return Calendar.getInstance().apply {
        clear()
        set(year, month - 1, day)
    }
}

internal fun parseHhMm(value: String?): Int? {
    if (value.isNullOrBlank() || value.length < 4) return null
    val parts = value.split(":")
    if (parts.size < 2) return null
    val h = parts[0].toIntOrNull() ?: return null
    val m = parts[1].toIntOrNull() ?: return null
    return h * 60 + m
}

// Approximation of the design's `shortCode`; upstream doesn't carry one.
private fun shortCode(code: String): String {
    val first = code.split(" ").firstOrNull().orEmpty()
    return first.take(6)
}

private fun shortTitle(title: String): String {
    val separators = listOf(" — ", " – ", " - ", ": ")
    var base = title
    for (sep in separators) {
        val idx = base.indexOf(sep)
        if (idx >= 0) base = base.substring(0, idx)
    }
    return if (base.length <= 14) base else base.take(13) + "…"
}

// Same hex values + djb2 hashing as `ColorFor.discipline`, carried here
// because Glance code is read outside `MaterialTheme` (which the
// design-system palette requires).
//
// The light slots are dim against the cool/dark plum mesh — particularly plum
// and indigo, which effectively disappear on dark surfaces.
internal object SubjectPalette {
    private val light = longArrayOf(
        0xFFE85D4E, // coral
        0xFFF4A23C, // amber
        0xFFB23A7A, // magenta
        0xFF3B9EAE, // teal
        0xFF2D1B4E, // plum
        0xFFC64A6D, // rose
        0xFF3C7DC9, // sky
        0xFF2E8B5C, // emerald
        0xFF4A5FB8, // indigo
        0xFFA0741F, // mustard
    )

    private val dark = longArrayOf(
        0xFFF27E6E, // coral
        0xFFF4A23C, // amber
        0xFFD46299, // magenta
        0xFF5BB8C6, // teal
        0xFFB39DDB, // plum
        0xFFE88AA5, // rose
        0xFF79AEE8, // sky
        0xFF5FC48E, // emerald
        0xFF8A9EE8, // indigo
        0xFFD4A84C, // mustard
    )

    fun argb(
        code: String,
        isDark: Boolean = false,
    ): Int {
        val palette = if (isDark) dark else light
        val bucket = (stableHash(code).let { if (it < 0) -it else it }) % palette.size
        return palette[bucket].toInt()
    }

    private fun stableHash(s: String): Int {
        var h = 5381
        for (c in s) h = ((h shl 5) + h) + c.code
        return h
    }
}

internal fun weekdayLabelForIsoDay(isoDay: String): String? =
    runCatching {
        val parts = isoDay.split("-")
        if (parts.size != 3) return null
        val year = parts[0].toInt()
        val month = parts[1].toInt()
        val day = parts[2].toInt()
        val cal = java.util.Calendar.getInstance(Locale.Builder().setLanguage("pt").setRegion("BR").build())
        cal.set(year, month - 1, day)
        val df = java.text.SimpleDateFormat("EEEE", Locale.Builder().setLanguage("pt").setRegion("BR").build())
        df.format(cal.time)
            .replace("-feira", "")
            .lowercase(Locale.Builder().setLanguage("pt").setRegion("BR").build())
    }.getOrNull()
