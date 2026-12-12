package dev.forcetower.melon.core.storage

import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.MutablePreferences
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringSetPreferencesKey
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map

internal class DataStoreAppIconUnlockStore(
    private val dataStore: DataStore<Preferences>,
) : AppIconUnlockStore {

    override val state: Flow<AppIconUnlockState> = dataStore.data.map { it.toState() }.distinctUntilChanged()

    override suspend fun unlock(icons: Set<String>): Set<String> {
        var fresh = emptySet<String>()
        dataStore.edit { preferences ->
            val current = preferences.toState()
            fresh = icons - current.unlocked
            preferences.write(current.copy(unlocked = current.unlocked + icons))
        }
        return fresh
    }

    override suspend fun absorbServer(icons: Set<String>) {
        dataStore.edit { it.write(it.toState().absorbingServer(icons)) }
    }

    override suspend fun markAnnounced(icons: Set<String>) {
        dataStore.edit { preferences ->
            val current = preferences.toState()
            preferences.write(current.copy(announced = current.announced + icons))
        }
    }

    private companion object {
        val unlockedKey = stringSetPreferencesKey("app_icons.unlocked")
        val announcedKey = stringSetPreferencesKey("app_icons.announced")
        val syncedKey = stringSetPreferencesKey("app_icons.synced")

        fun Preferences.toState() =
            AppIconUnlockState(
                unlocked = this[unlockedKey].orEmpty(),
                announced = this[announcedKey].orEmpty(),
                synced = this[syncedKey].orEmpty(),
            )

        fun MutablePreferences.write(state: AppIconUnlockState) {
            this[unlockedKey] = state.unlocked
            this[announcedKey] = state.announced
            this[syncedKey] = state.synced
        }
    }
}
