package dev.forcetower.unes.wear.ui.feature.impact

import android.content.Context
import androidx.core.content.edit
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject

internal class ImpactScoreStore @Inject constructor(
    @ApplicationContext context: Context,
) {
    private val preferences = context.getSharedPreferences("impact", Context.MODE_PRIVATE)

    fun best(): Int = preferences.getInt(BEST_SCORE, 0)

    fun save(best: Int) {
        preferences.edit { putInt(BEST_SCORE, best) }
    }

    private companion object {
        const val BEST_SCORE = "best_score"
    }
}
