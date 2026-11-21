package dev.forcetower.melon.feature.auth.data.mapper

import dev.forcetower.melon.feature.auth.data.dto.RestoreKeyAuthOptionsResponse
import dev.forcetower.melon.feature.auth.domain.model.RestoreKeyChallenge

internal fun RestoreKeyAuthOptionsResponse.toDomain(): RestoreKeyChallenge =
    RestoreKeyChallenge(sessionId = sessionId, requestJson = options.toString())
