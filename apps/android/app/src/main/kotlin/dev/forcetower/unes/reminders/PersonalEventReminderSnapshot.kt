package dev.forcetower.unes.reminders

import android.content.Context
import java.io.File
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

// The alarm receiver reads this back at fire time, so it never needs a
// database connection.
@Serializable
internal data class PersonalEventReminderSnapshot(
    val reminders: List<Entry>,
) {
    @Serializable
    data class Entry(
        val id: String,
        val title: String,
        // "YYYY-MM-DD" — the day the alarm should fire, already offset by the
        // student's chosen lead time.
        val fireDateIso: String,
    )

    companion object {
        const val FILE_NAME = "personal-event-reminders.json"

        fun file(context: Context): File = File(context.filesDir, FILE_NAME)

        fun load(
            context: Context,
            json: Json,
        ): PersonalEventReminderSnapshot? {
            val f = file(context)
            if (!f.exists()) return null
            return runCatching {
                json.decodeFromString(serializer(), f.readText())
            }.getOrNull()
        }

        fun save(
            context: Context,
            json: Json,
            snapshot: PersonalEventReminderSnapshot,
        ) {
            val f = file(context)
            // Tmp sibling + rename so a half-written JSON never reaches the receiver.
            val tmp = File(f.parentFile, "${f.name}.tmp")
            tmp.writeText(json.encodeToString(serializer(), snapshot))
            if (!tmp.renameTo(f)) {
                f.writeText(tmp.readText())
                tmp.delete()
            }
        }
    }
}
