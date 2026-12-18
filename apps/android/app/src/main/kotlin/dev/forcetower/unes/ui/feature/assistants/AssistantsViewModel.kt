package dev.forcetower.unes.ui.feature.assistants

import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.assistants.domain.model.ConnectedApp
import dev.forcetower.melon.feature.assistants.domain.model.ConnectedAppsError
import dev.forcetower.melon.feature.assistants.domain.usecase.DisconnectConnectedAppUseCase
import dev.forcetower.melon.feature.assistants.domain.usecase.ListConnectedAppsUseCase
import dev.forcetower.unes.mvi.MviViewModel
import dev.forcetower.unes.remote.FeatureFlags
import dev.forcetower.unes.ui.feature.connected.parseConnectCode
import java.time.Instant as JavaInstant
import java.time.LocalDate
import javax.inject.Inject
import kotlin.time.Instant
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import kotlinx.datetime.toJavaZoneId

@HiltViewModel
internal class AssistantsViewModel @Inject constructor(
    private val listConnectedApps: ListConnectedAppsUseCase,
    private val disconnectConnectedApp: DisconnectConnectedAppUseCase,
    private val clock: AppClock,
    featureFlags: FeatureFlags,
) : MviViewModel<AssistantsUiState, AssistantsIntent, AssistantsEffect>(AssistantsUiState()) {

    private var loadJob: Job? = null

    // A list requested before a disconnect finished can still carry that
    // connection when it lands. Ids are per connection, so reconnecting the
    // same assistant is never hidden by this.
    private val removedIds = mutableSetOf<String>()

    init {
        load(initial = true)
        viewModelScope.launch {
            featureFlags.gates.map { it.qrConnect }.distinctUntilChanged().collect { setState { copy(canScan = it) } }
        }
    }

    override fun onIntent(intent: AssistantsIntent) {
        when (intent) {
            AssistantsIntent.Load -> load(initial = true)
            AssistantsIntent.Refresh -> if (!currentState.loading) load(initial = false)
            is AssistantsIntent.SelectGuide -> setState { copy(guide = intent.guide) }
            is AssistantsIntent.RequestDisconnect -> setState {
                val canAsk = intent.id !in disconnectingIds && assistants.any { it.id == intent.id }
                if (canAsk) copy(confirmDisconnectId = intent.id) else this
            }
            AssistantsIntent.CancelDisconnect -> setState { copy(confirmDisconnectId = null) }
            AssistantsIntent.ConfirmDisconnect -> confirmDisconnect()
            is AssistantsIntent.Scanned -> emitEffect(
                parseConnectCode(intent.raw)?.let(AssistantsEffect::OpenConnectRequest) ?: AssistantsEffect.ScanNotOurs,
            )
        }
    }

    private fun load(initial: Boolean) {
        loadJob?.cancel()
        if (initial) setState { copy(loading = true, loadError = false) }
        loadJob = viewModelScope.launch {
            when (val outcome = listConnectedApps()) {
                is Outcome.Ok -> setState {
                    val now = clock.now()
                    val listed = outcome.value.filterNot { it.id in removedIds }.map { it.toAssistant(now) }
                    copy(
                        loading = false,
                        loadError = false,
                        assistants = listed,
                        checkedAt = now,
                        confirmDisconnectId = confirmDisconnectId?.takeIf { id -> listed.any { it.id == id } },
                    )
                }
                // A background refresh keeps what is on screen; only a load the
                // student is waiting on reports the failure.
                is Outcome.Err -> setState { if (initial) copy(loading = false, loadError = true) else this }
            }
        }
    }

    private fun confirmDisconnect() {
        val id = currentState.confirmDisconnectId ?: return
        setState { copy(confirmDisconnectId = null) }
        if (id in currentState.disconnectingIds) return
        setState { copy(disconnectingIds = disconnectingIds + id) }
        viewModelScope.launch {
            val outcome = disconnectConnectedApp(id)
            // NotFound means the connection was already gone, which is what was asked for.
            val gone = outcome is Outcome.Ok || (outcome as? Outcome.Err)?.error == ConnectedAppsError.NotFound
            if (gone) removedIds += id
            setState {
                copy(
                    disconnectingIds = disconnectingIds - id,
                    assistants = if (gone) assistants.filterNot { it.id == id } else assistants,
                )
            }
            if (!gone) emitEffect(AssistantsEffect.DisconnectFailed)
        }
    }

    private fun ConnectedApp.toAssistant(now: Instant): ConnectedAssistant {
        val connectedOn = connectedAt.localDate()
        return ConnectedAssistant(
            id = id,
            name = name,
            permissionCount = permissionCount,
            connectedOn = connectedOn,
            connectedThisYear = connectedOn.year == now.localDate().year,
            lastUsedAt = lastRefreshedAt,
        )
    }

    private fun Instant.localDate(): LocalDate =
        JavaInstant.ofEpochMilli(toEpochMilliseconds()).atZone(clock.timeZone.toJavaZoneId()).toLocalDate()
}
