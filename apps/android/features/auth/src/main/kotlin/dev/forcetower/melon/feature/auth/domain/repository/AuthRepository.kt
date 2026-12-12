package dev.forcetower.melon.feature.auth.domain.repository

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.session.domain.model.User
import dev.forcetower.melon.feature.auth.domain.model.CompanionSessionError
import dev.forcetower.melon.feature.auth.domain.model.CompanionSessionGrant
import dev.forcetower.melon.feature.auth.domain.model.LoginError
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAssertion
import dev.forcetower.melon.feature.auth.domain.model.PasskeyChallenge
import dev.forcetower.melon.feature.auth.domain.model.RestoreKeyChallenge

internal interface AuthRepository {
    suspend fun login(
        username: String,
        password: String,
    ): Outcome<User, LoginError>

    suspend fun beginPasskeyLogin(username: String?): Outcome<PasskeyChallenge, LoginError>

    suspend fun completePasskeyLogin(
        sessionId: String,
        assertion: PasskeyAssertion,
    ): Outcome<User, LoginError>

    suspend fun beginRestoreKeyLogin(): Outcome<RestoreKeyChallenge, LoginError>

    suspend fun completeRestoreKeyLogin(
        sessionId: String,
        responseJson: String,
    ): Outcome<User, LoginError>

    // A session of its own for a companion device, minted from the signed-in one.
    suspend fun mintCompanionSession(machineId: String?): Outcome<CompanionSessionGrant, CompanionSessionError>
}
