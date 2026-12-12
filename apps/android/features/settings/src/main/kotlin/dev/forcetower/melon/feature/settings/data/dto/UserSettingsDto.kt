package dev.forcetower.melon.feature.settings.data.dto

import kotlinx.serialization.Serializable

@Serializable
data class UserSettingsDto(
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
    // Null from an API that doesn't report them, which says nothing about what is unlocked.
    val unlockedAppIcons: List<String>? = null,
)

// Optional fields so the client only ships what changed. `unlockedAppIcons` is always the full list.
@Serializable
internal data class UpdateUserSettingsRequest(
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
    val unlockedAppIcons: List<String>? = null,
)

@Serializable
internal data class UpdateUserSettingsResponse(
    val settings: UserSettingsDto,
)
