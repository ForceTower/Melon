package dev.forcetower.unes.wear.ui.navigation

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.unes.wear.sync.ObserveWatchSessionUseCase
import javax.inject.Inject
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn

@HiltViewModel
internal class WearAppViewModel @Inject constructor(
    observeSession: ObserveWatchSessionUseCase,
) : ViewModel() {
    // Null until the stored session has been read.
    val signedIn: StateFlow<Boolean?> =
        observeSession().stateIn(viewModelScope, SharingStarted.Eagerly, null)
}
