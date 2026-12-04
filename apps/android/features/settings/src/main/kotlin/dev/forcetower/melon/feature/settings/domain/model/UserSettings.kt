package dev.forcetower.melon.feature.settings.domain.model

data class UserSettings(
    val gradeSpoiler: Int,
    val notifMsgBroadcast: Boolean,
    val notifMsgClass: Boolean,
    val notifMsgDirect: Boolean,
    val notifGradePosted: Boolean,
    val notifGradeChanged: Boolean,
    val notifGradeDateChanged: Boolean,
    val notifClassLocation: Boolean,
    val notifClassMaterial: Boolean,
    val notifClassSubject: Boolean,
)

// Null = leave alone.
data class UserSettingsPatch(
    val gradeSpoiler: Int? = null,
    val notifMsgBroadcast: Boolean? = null,
    val notifMsgClass: Boolean? = null,
    val notifMsgDirect: Boolean? = null,
    val notifGradePosted: Boolean? = null,
    val notifGradeChanged: Boolean? = null,
    val notifGradeDateChanged: Boolean? = null,
    val notifClassLocation: Boolean? = null,
    val notifClassMaterial: Boolean? = null,
    val notifClassSubject: Boolean? = null,
)
