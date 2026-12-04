package dev.forcetower.melon.core.database.entity

import androidx.room3.ColumnInfo
import androidx.room3.Entity
import androidx.room3.PrimaryKey

// Exists independently of [CurriculumEntity] because the portal can answer
// with hours for a course whose grid we don't hold — `curriculumId` is null
// then, and the screen renders hours with no denominator.
@Entity(tableName = "CurriculumProgress")
data class CurriculumProgressEntity(
    @PrimaryKey val key: String = CURRENT,
    val curriculumId: String?,
    val completedHours: Int,
    val requiredHours: Int?,
    // Capped per requirement so surplus electives can't push it past 100.
    val percent: Double?,
    // Of `requiredHours`, how much sits in buckets whose completion is never
    // observable (paper certificates).
    val excludedHours: Int,
    // Completed hours whose requirement bucket is unknown — counted in the
    // total, absent from the per-nature bars.
    val unclassifiedHours: Int,
    val disciplinesCompleted: Int,
    val disciplinesTotal: Int,
    // Where the student is now — the highest período they have work in.
    val currentPeriod: Int?,
    // False when too few entries carry prerequisites to claim availability.
    val prerequisitesKnown: Boolean,
    // Epoch millis.
    val syncedAt: Long,
    // Every hour the student has passed, whichever version lists it — what
    // each version's `fit` is a share of.
    @ColumnInfo(defaultValue = "0") val approvedHours: Int = 0,
    @ColumnInfo(defaultValue = "0") val manuallyCompletedHours: Int = 0,
) {
    companion object {
        const val CURRENT = "current"
    }
}
