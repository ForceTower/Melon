package dev.forcetower.unes.ui.feature.settings

import dev.forcetower.unes.appicon.AppIcon
import dev.forcetower.unes.mvi.UiState
import dev.forcetower.unes.theme.ThemeMode

// What the grade notification reveals on the lock screen. Wire encoding
// matches `user_settings.grade_spoiler` on the API and Room mirror; the
// integers are the contract iOS `SpoilerMode.serverInt` writes.
internal enum class SpoilerMode(
    val serverInt: Int,
) {
    Value(0),
    Comment(1),
    Posted(2),
    ;

    companion object {
        fun fromServerInt(value: Int): SpoilerMode? = entries.firstOrNull { it.serverInt == value }
    }
}

internal data class SettingsUiState(
    val displayName: String = "",
    val avatarInitial: String = "?",
    val avatarUrl: String? = null,
    val campusLabel: String? = null,
    val username: String? = null,
    val password: String? = null,
    val nowEpochSeconds: Long = 0L,
    // Null until the first fetch resolves (or if it fails) so the row can stay quiet.
    val passkeyCount: Int? = null,
    val themeMode: ThemeMode = ThemeMode.System,
    val scheduleGridEnabled: Boolean = true,
    val spoiler: SpoilerMode = SpoilerMode.Comment,
    val notifMsgBroadcast: Boolean = true,
    val notifMsgClass: Boolean = true,
    val notifMsgDirect: Boolean = true,
    val notifGradePosted: Boolean = true,
    val notifGradeChanged: Boolean = true,
    val notifGradeDateChanged: Boolean = false,
    val notifClassLocation: Boolean = true,
    val notifClassMaterial: Boolean = true,
    val notifClassSubject: Boolean = false,
    // Device-local (never syncs); not part of the "n/9 ativas" server-toggle count.
    val evaluationRemindersAvailable: Boolean = false,
    val evaluationRemindersEnabled: Boolean = true,
    val commuteAvailable: Boolean = false,
    val commuteOnHome: Boolean = true,
    val appIcon: AppIcon = AppIcon.Aurora,
    val unlockedAppIcons: Set<AppIcon> = emptySet(),
) : UiState {
    val messageActiveCount: Int get() = countOn(notifMsgBroadcast, notifMsgClass, notifMsgDirect)
    val gradeActiveCount: Int get() = countOn(notifGradePosted, notifGradeChanged, notifGradeDateChanged)
    val classActiveCount: Int get() = countOn(notifClassLocation, notifClassMaterial, notifClassSubject)
    val totalActive: Int get() = messageActiveCount + gradeActiveCount + classActiveCount
}

private fun countOn(vararg values: Boolean): Int = values.count { it }

// Lets the screen route taps back through one mutator instead of nine.
internal enum class NotifToggle {
    MsgBroadcast,
    MsgClass,
    MsgDirect,
    GradePosted,
    GradeChanged,
    GradeDateChanged,
    ClassLocation,
    ClassMaterial,
    ClassSubject,
}
