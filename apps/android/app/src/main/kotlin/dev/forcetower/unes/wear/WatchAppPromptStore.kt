package dev.forcetower.unes.wear

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.watchAppPromptDataStore by preferencesDataStore(name = "watch_app_prompt_preferences")

// Device-local: another phone of the same account may well be paired with a watch that lacks the app.
@Singleton
internal class WatchAppPromptStore @Inject constructor(
    @ApplicationContext context: Context,
) {
    private val dataStore = context.watchAppPromptDataStore

    val sheetSeen: Flow<Boolean> = dataStore.data.map { it[sheetSeenKey] == true }

    val cardDismissed: Flow<Boolean> = dataStore.data.map { it[cardDismissedKey] == true }

    suspend fun markSheetSeen() {
        dataStore.edit { it[sheetSeenKey] = true }
    }

    suspend fun dismissCard() {
        dataStore.edit { it[cardDismissedKey] = true }
    }

    private companion object {
        val sheetSeenKey = booleanPreferencesKey("sheet_seen")
        val cardDismissedKey = booleanPreferencesKey("card_dismissed")
    }
}
