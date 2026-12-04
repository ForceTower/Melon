package dev.forcetower.unes.ui.feature.licenses

import android.content.Context
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dagger.hilt.android.qualifiers.ApplicationContext
import dev.forcetower.unes.mvi.MviViewModel
import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState
import javax.inject.Inject
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json

internal sealed interface LicensesIntent : UiIntent
internal sealed interface LicensesEffect : UiEffect

internal data class LicensesUiState(
    // Empty list means "loaded but nothing there", which is the fresh-checkout
    // case before the Licensee task has run.
    val packages: List<LicensePackage>? = null,
    val manifestSizeBytes: Int? = null,
) : UiState

@HiltViewModel
internal class LicensesViewModel @Inject constructor(
    @ApplicationContext private val context: Context,
    private val json: Json,
) : MviViewModel<LicensesUiState, LicensesIntent, LicensesEffect>(LicensesUiState()) {

    init {
        viewModelScope.launch {
            val (loaded, size) = withContext(Dispatchers.IO) {
                LicensesAssetLoader.load(context, json) to LicensesAssetLoader.rawManifest(context)?.size
            }
            setState { copy(packages = loaded, manifestSizeBytes = size) }
        }
    }

    override fun onIntent(intent: LicensesIntent) = Unit
}
