package dev.forcetower.melon.feature.settings

import dev.forcetower.melon.core.storage.AppIconUnlockState
import dev.forcetower.melon.core.storage.AppIconUnlockStore
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update

internal class MemoryAppIconUnlockStore(
    initial: AppIconUnlockState = AppIconUnlockState(),
) : AppIconUnlockStore {
    override val state: StateFlow<AppIconUnlockState>
        field = MutableStateFlow(initial)

    override suspend fun unlock(icons: Set<String>): Set<String> {
        val fresh = icons - state.value.unlocked
        state.update { it.copy(unlocked = it.unlocked + icons) }
        return fresh
    }

    override suspend fun absorbServer(icons: Set<String>) {
        state.update { it.absorbingServer(icons) }
    }

    override suspend fun markAnnounced(icons: Set<String>) {
        state.update { it.copy(announced = it.announced + icons) }
    }
}
