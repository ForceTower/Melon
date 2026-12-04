package dev.forcetower.melon.feature.messages.data.dto

import kotlinx.serialization.Serializable

@Serializable
internal data class MarkMessagesReadRequest(
    val ids: List<String>,
)

@Serializable
internal data class StarMessageRequest(
    val id: String,
    val starred: Boolean,
)
