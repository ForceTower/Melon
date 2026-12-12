package dev.forcetower.melon.core.storage

import kotlinx.coroutines.flow.Flow

// Names are the ones the API stores in `unlockedAppIcons`; ones this build doesn't know are kept as they came.
data class AppIconUnlockState(
    val unlocked: Set<String> = emptySet(),
    val announced: Set<String> = emptySet(),
    val synced: Set<String> = emptySet(),
) {
    val unannounced: Set<String> get() = unlocked - announced

    val unsynced: Set<String> get() = unlocked - synced

    // A find the server already knew came from another device, so this one doesn't announce it.
    fun absorbingServer(icons: Set<String>): AppIconUnlockState =
        copy(
            unlocked = unlocked + icons,
            announced = announced + (icons - unlocked),
            synced = icons,
        )
}

// Device-level: an unlock outlives a sign-out and can happen before a sign-in.
interface AppIconUnlockStore {
    val state: Flow<AppIconUnlockState>

    // Returns the names that were not unlocked before.
    suspend fun unlock(icons: Set<String>): Set<String>

    suspend fun absorbServer(icons: Set<String>)

    suspend fun markAnnounced(icons: Set<String>)
}
