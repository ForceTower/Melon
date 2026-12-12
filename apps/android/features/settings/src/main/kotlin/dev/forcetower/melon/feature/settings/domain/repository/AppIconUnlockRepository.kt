package dev.forcetower.melon.feature.settings.domain.repository

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.settings.domain.model.AppIconUnlocks
import kotlinx.coroutines.flow.Flow

internal interface AppIconUnlockRepository {
    fun observe(): Flow<AppIconUnlocks>

    // Returns the names that were not unlocked before.
    suspend fun unlock(icons: Set<String>): Set<String>

    suspend fun markAnnounced(icons: Set<String>)

    // Sends the whole set when the server lacks part of it; a failure keeps it for the next call.
    suspend fun pushUnsynced(): Outcome<Unit, SettingsError>
}
