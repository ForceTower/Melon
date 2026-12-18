package dev.forcetower.unes.ui.feature.assistants

import dev.forcetower.unes.mvi.UiEffect
import dev.forcetower.unes.mvi.UiIntent
import dev.forcetower.unes.mvi.UiState
import java.time.LocalDate
import kotlin.time.Instant

internal data class ConnectedAssistant(
    val id: String,
    val name: String,
    val permissionCount: Int,
    val connectedOn: LocalDate,
    val connectedThisYear: Boolean,
    val lastUsedAt: Instant?,
)

internal data class AssistantsUiState(
    val loading: Boolean = true,
    val loadError: Boolean = false,
    val assistants: List<ConnectedAssistant> = emptyList(),
    // When the list was last fetched: the "now" its relative times are read against.
    val checkedAt: Instant? = null,
    val guide: AssistantGuide = AssistantGuide.Claude,
    val confirmDisconnectId: String? = null,
    val disconnectingIds: Set<String> = emptySet(),
    val canScan: Boolean = false,
) : UiState {
    val hasConnections: Boolean get() = assistants.isNotEmpty()
    val confirmTarget: ConnectedAssistant? get() = assistants.firstOrNull { it.id == confirmDisconnectId }
}

internal sealed interface AssistantsIntent : UiIntent {
    data object Load : AssistantsIntent
    data object Refresh : AssistantsIntent
    data class SelectGuide(
        val guide: AssistantGuide,
    ) : AssistantsIntent
    data class RequestDisconnect(
        val id: String,
    ) : AssistantsIntent
    data object CancelDisconnect : AssistantsIntent
    data object ConfirmDisconnect : AssistantsIntent
    data class Scanned(
        val raw: String,
    ) : AssistantsIntent
}

internal sealed interface AssistantsEffect : UiEffect {
    data object DisconnectFailed : AssistantsEffect
    data class OpenConnectRequest(
        val code: String,
    ) : AssistantsEffect
    data object ScanNotOurs : AssistantsEffect
}
