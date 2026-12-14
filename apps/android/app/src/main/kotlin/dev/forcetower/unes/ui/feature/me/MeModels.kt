package dev.forcetower.unes.ui.feature.me

import androidx.compose.ui.graphics.vector.ImageVector
import dev.forcetower.unes.R

internal data class ProfileIdentity(
    // The profile-customization alternate name when set, the registry name otherwise.
    val name: String,
    val firstName: String,
    // University-issued surfaces (documents) render this one regardless of customization.
    val officialName: String,
    val avatarUrl: String?,
    val course: String,
    // "UEFS · Módulo 5" — modal campus/módulo of the semester's allocations.
    // Null while no space data is synced.
    val campusLabel: String?,
    val enrollment: String,
    val username: String,
    val avatarInitial: String,
    val semesterWeek: Int,
    val semesterTotalWeeks: Int,
    val progressPct: Int,
    // Lifetime CR ("Score") of one program; null until the score flow emits.
    val cr: Double?,
    // Signed movement caused by the last closed semester.
    val crDelta: Double?,
    // Null is the graduação. Only meaningful when `crIsSplit`.
    val crTrack: String?,
    val crIsSplit: Boolean,
    val attendancePercent: Int?,
    // 1-based ("6º").
    val semesterOrdinal: Int?,
    // Pre-formatted ("18 fev").
    val semesterStart: String,
    val semesterEnd: String,
)

internal enum class ShortcutTone { Teal, Coral, Magenta, Indigo, Violet, Amber, Green, Mustard }

internal enum class ShortcutTag(
    val labelRes: Int,
) {
    Beta(R.string.me_shortcut_beta),
    New(R.string.me_shortcut_new),
}

internal enum class ShortcutKind {
    Assistants,
    Commute,
    Enrollment,
    Calendar,
    Countdown,
    CourseProgress,
    Certificate,
    History,
    Paradoxo,
    Library,
    Materials,
    Retrospective,
}

internal data class Shortcut(
    val id: ShortcutKind,
    val labelRes: Int,
    val hintRes: Int? = null,
    val tone: ShortcutTone,
    val icon: ImageVector,
    val tag: ShortcutTag? = null,
)

internal enum class SettingsRowKind { Settings, About, Feedback, Licenses }

internal data class SettingsRow(
    val id: SettingsRowKind,
    val labelRes: Int,
    val hintRes: Int,
    val icon: ImageVector,
    val tone: ShortcutTone?,
)
