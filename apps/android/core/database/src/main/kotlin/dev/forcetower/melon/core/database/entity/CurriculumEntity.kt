package dev.forcetower.melon.core.database.entity

import androidx.room3.ColumnInfo
import androidx.room3.Entity
import androidx.room3.PrimaryKey

// The bound version is named by [CurriculumProgressEntity.curriculumId];
// requirements, entries and edges only ever exist for that one.
//
// `asOf` is `YYYY-MM-DD` (the transcription date of the source document).
@Entity(tableName = "Curriculum")
data class CurriculumEntity(
    @PrimaryKey val id: String,
    // SAGRES's own version identifier, a semester code: "20232".
    val code: String,
    // Verbatim upstream label, e.g. "BACHAREL E FORMAÇÃO DE PSICÓLOGO".
    val label: String,
    val asOf: String,
    val minPeriods: Int?,
    val maxPeriods: Int?,
    // The source document is old enough that required hours may have moved.
    val stale: Boolean,
    @ColumnInfo(defaultValue = "0") val current: Boolean = false,
    val supersededByCode: String? = null,
    val supersededByEffectiveFrom: String? = null,
    // "resolved" / "manual" / "upstream"; null on every version the student is
    // not bound to.
    val source: String? = null,
    val completedHours: Int? = null,
    val requiredHours: Int? = null,
    val percent: Double? = null,
    // 0…100: the share of the student's approved hours this version lists.
    val fit: Double? = null,
    // The server's order — newest first.
    @ColumnInfo(defaultValue = "0") val position: Int = 0,
)
