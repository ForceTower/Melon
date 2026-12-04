package dev.forcetower.melon.core.sync.domain.model

data class MessagePageResult(
    val appliedCount: Int,
    val nextCursor: String?,
)
