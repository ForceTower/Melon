package dev.forcetower.melon.core.database.entity

import androidx.room3.Entity
import androidx.room3.Index
import androidx.room3.PrimaryKey

// `start`/`end` are stored as `YYYY-MM-DD` strings so they sort lexically and
// align with the wire format.
@Entity(
    tableName = "AcademicCalendarEvent",
    indices = [Index(value = ["start"])],
)
data class AcademicCalendarEventEntity(
    @PrimaryKey val id: String,
    val platformId: String,
    val description: String,
    val start: String,
    val end: String?,
    val fixed: Boolean,
    val closed: Boolean,
    // GENERAL | FACULTY | COURSE | CLASS | CAMPUS
    val scope: String,
    // MANUAL | EVALUATION | FINAL_EXAM | SECOND_CALL | SECOND_EPOCH
    val origin: String,
)
