package dev.forcetower.unes.ui.feature.me

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.automirrored.filled.ReceiptLong
import androidx.compose.material.icons.filled.Assistant
import androidx.compose.material.icons.filled.AutoAwesomeMotion
import androidx.compose.material.icons.filled.BugReport
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Copyright
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.DirectionsBus
import androidx.compose.material.icons.filled.EditNote
import androidx.compose.material.icons.filled.HourglassTop
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Insights
import androidx.compose.material.icons.filled.LocalLibrary
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Settings
import dev.forcetower.unes.R
import dev.forcetower.unes.remote.FeatureGates

internal object MeFixtures {
    // Previews only — the live screen hides those cards until the profile flow emits.
    val identity = ProfileIdentity(
        name = "Mariana Nogueira",
        firstName = "Mariana",
        officialName = "Mariana Nogueira dos Santos",
        avatarUrl = null,
        course = "Engenharia de Computação",
        campusLabel = "UEFS · Módulo 5",
        enrollment = "26111463",
        username = "mariana.nogueira",
        avatarInitial = "M",
        semesterWeek = 21,
        semesterTotalWeeks = 21,
        progressPct = 100,
        cr = 6.7,
        crDelta = 0.1,
        crTrack = null,
        crIsSplit = false,
        attendancePercent = 94,
        semesterOrdinal = 6,
        semesterStart = "18 fev",
        semesterEnd = "8 jul",
    )

    private val gridLibrary = listOf(
        Shortcut(
            id = ShortcutKind.Assistants,
            labelRes = R.string.me_shortcut_assistants_label,
            hintRes = R.string.me_shortcut_assistants_hint,
            tone = ShortcutTone.Violet,
            icon = Icons.Filled.Assistant,
            tag = ShortcutTag.New,
        ),
        Shortcut(
            id = ShortcutKind.Commute,
            labelRes = R.string.me_shortcut_commute_label,
            hintRes = R.string.me_shortcut_commute_hint,
            tone = ShortcutTone.Coral,
            icon = Icons.Filled.DirectionsBus,
        ),
        Shortcut(
            id = ShortcutKind.Enrollment,
            labelRes = R.string.me_shortcut_enrollment_label,
            hintRes = R.string.me_shortcut_enrollment_hint,
            tone = ShortcutTone.Teal,
            icon = Icons.Filled.EditNote,
        ),
        Shortcut(
            id = ShortcutKind.Calendar,
            labelRes = R.string.me_shortcut_calendar_label,
            hintRes = R.string.me_shortcut_calendar_hint,
            tone = ShortcutTone.Coral,
            icon = Icons.Filled.CalendarMonth,
        ),
        Shortcut(
            id = ShortcutKind.Countdown,
            labelRes = R.string.me_shortcut_countdown_label,
            tone = ShortcutTone.Magenta,
            icon = Icons.Filled.HourglassTop,
        ),
        Shortcut(
            id = ShortcutKind.CourseProgress,
            labelRes = R.string.me_shortcut_course_progress_label,
            hintRes = R.string.me_shortcut_course_progress_hint,
            tone = ShortcutTone.Mustard,
            icon = Icons.Filled.School,
        ),
        Shortcut(
            id = ShortcutKind.Certificate,
            labelRes = R.string.me_shortcut_certificate_label,
            tone = ShortcutTone.Indigo,
            icon = Icons.Filled.Description,
        ),
        Shortcut(
            id = ShortcutKind.History,
            labelRes = R.string.me_shortcut_history_label,
            tone = ShortcutTone.Violet,
            icon = Icons.AutoMirrored.Filled.ReceiptLong,
        ),
        Shortcut(
            id = ShortcutKind.Paradoxo,
            labelRes = R.string.me_shortcut_paradoxo_label,
            hintRes = R.string.me_shortcut_paradoxo_hint,
            tone = ShortcutTone.Amber,
            icon = Icons.Filled.Insights,
        ),
        Shortcut(
            id = ShortcutKind.Library,
            labelRes = R.string.me_shortcut_library_label,
            hintRes = R.string.me_shortcut_library_hint,
            tone = ShortcutTone.Teal,
            icon = Icons.Filled.LocalLibrary,
        ),
        Shortcut(
            id = ShortcutKind.Materials,
            labelRes = R.string.me_shortcut_materials_label,
            hintRes = R.string.me_shortcut_materials_hint,
            tone = ShortcutTone.Green,
            icon = Icons.AutoMirrored.Filled.MenuBook,
        ),
        Shortcut(
            id = ShortcutKind.Retrospective,
            labelRes = R.string.me_shortcut_retrospective_label,
            hintRes = R.string.me_shortcut_retrospective_hint,
            tone = ShortcutTone.Magenta,
            icon = Icons.Filled.AutoAwesomeMotion,
        ),
    )

    // The Retrospectiva also needs an open window, not just its gate.
    fun gridShortcuts(
        gates: FeatureGates,
        retrospectiveOpen: Boolean = false,
    ): List<Shortcut> =
        gridLibrary.filter {
            when (it.id) {
                ShortcutKind.Retrospective -> gates.retrospective && retrospectiveOpen
                ShortcutKind.Commute -> gates.commute
                ShortcutKind.Enrollment -> gates.enrollment
                ShortcutKind.CourseProgress -> gates.courseProgress
                ShortcutKind.Certificate -> gates.enrollmentCertificate
                ShortcutKind.History -> gates.academicHistory
                ShortcutKind.Paradoxo -> gates.paradoxo
                ShortcutKind.Library -> gates.library
                ShortcutKind.Materials -> gates.materials
                else -> true
            }
        }

    val settingsRows: List<SettingsRow> = listOf(
        SettingsRow(
            id = SettingsRowKind.Settings,
            labelRes = R.string.me_settings_row_settings_label,
            hintRes = R.string.me_settings_row_settings_hint,
            icon = Icons.Filled.Settings,
            tone = null,
        ),
        SettingsRow(
            id = SettingsRowKind.About,
            labelRes = R.string.me_settings_row_about_label,
            hintRes = R.string.me_settings_row_about_hint,
            icon = Icons.Filled.Info,
            tone = ShortcutTone.Indigo,
        ),
        SettingsRow(
            id = SettingsRowKind.Feedback,
            labelRes = R.string.me_settings_row_feedback_label,
            hintRes = R.string.me_settings_row_feedback_hint,
            icon = Icons.Filled.BugReport,
            tone = ShortcutTone.Amber,
        ),
        SettingsRow(
            id = SettingsRowKind.Licenses,
            labelRes = R.string.me_settings_row_licenses_label,
            hintRes = R.string.me_settings_row_licenses_hint,
            icon = Icons.Filled.Copyright,
            tone = ShortcutTone.Violet,
        ),
    )
}
