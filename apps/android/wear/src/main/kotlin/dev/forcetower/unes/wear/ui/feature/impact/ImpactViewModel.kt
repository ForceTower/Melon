package dev.forcetower.unes.wear.ui.feature.impact

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.unes.wear.link.ReportImpactDiscoveryUseCase
import javax.inject.Inject
import kotlinx.coroutines.launch

@HiltViewModel
internal class ImpactViewModel @Inject constructor(
    private val scores: ImpactScoreStore,
    reportDiscovery: ReportImpactDiscoveryUseCase,
) : ViewModel() {
    val game = ImpactGame(best = scores.best())

    init {
        viewModelScope.launch { reportDiscovery() }
    }

    fun onGameEnded() {
        scores.save(game.best)
    }
}
