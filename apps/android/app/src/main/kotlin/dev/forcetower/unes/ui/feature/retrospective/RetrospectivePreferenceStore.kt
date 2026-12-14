package dev.forcetower.unes.ui.feature.retrospective

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.retrospectiveDataStore by preferencesDataStore(name = "retrospective_preferences")

// Both values are semester codes, so a new semester's Retrospectiva starts
// unseen and undismissed on its own.
@Singleton
internal class RetrospectivePreferenceStore @Inject constructor(
    @ApplicationContext context: Context,
) {
    private val dataStore = context.retrospectiveDataStore

    val seenSemester: Flow<String?> = dataStore.data.map { it[seenSemesterKey] }

    val dismissedSemester: Flow<String?> = dataStore.data.map { it[dismissedSemesterKey] }

    suspend fun markSeen(semesterCode: String) {
        dataStore.edit { it[seenSemesterKey] = semesterCode }
    }

    suspend fun markDismissed(semesterCode: String) {
        dataStore.edit { it[dismissedSemesterKey] = semesterCode }
    }

    private companion object {
        val seenSemesterKey = stringPreferencesKey("seen_semester")
        val dismissedSemesterKey = stringPreferencesKey("banner_dismissed_semester")
    }
}
