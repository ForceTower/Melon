package dev.forcetower.unes.ui.text

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameNanos
import kotlinx.coroutines.flow.drop

@Composable
internal fun rememberBoundTextFieldState(
    text: String,
    onTextChange: (String) -> Unit,
): TextFieldState {
    val state = remember { TextFieldState(text) }
    val binding = remember { TextFieldBinding() }
    val currentOnTextChange by rememberUpdatedState(onTextChange)
    LaunchedEffect(state) {
        snapshotFlow { state.text.toString() }
            .drop(1)
            .collect { edited -> if (binding.report(edited)) currentOnTextChange(edited) }
    }
    LaunchedEffect(text) {
        when (binding.reconcile(model = text, field = state.text.toString())) {
            ModelChange.InSync -> Unit
            ModelChange.External -> state.setTextAndPlaceCursorAtEnd(text)
            ModelChange.Lagging -> {
                // A newer model value cancels this wait; one that outlasts it is what the model holds.
                repeat(LAGGING_FRAMES) { withFrameNanos {} }
                if (binding.adopt(model = text, field = state.text.toString())) {
                    state.setTextAndPlaceCursorAtEnd(text)
                }
            }
        }
    }
    return state
}

internal enum class ModelChange { InSync, External, Lagging }

// Collected state reaches composition a dispatch after the edit, so the model can trail the field.
internal class TextFieldBinding {
    private val unacknowledged = ArrayDeque<String>()
    private var applied: String? = null

    fun report(edited: String): Boolean {
        val echo = applied
        applied = null
        if (edited == echo) return false
        unacknowledged.addLast(edited)
        return true
    }

    fun reconcile(
        model: String,
        field: String,
    ): ModelChange {
        if (model == field) {
            unacknowledged.clear()
            return ModelChange.InSync
        }
        val reported = unacknowledged.indexOf(model)
        if (reported >= 0) {
            repeat(reported + 1) { unacknowledged.removeFirst() }
            return ModelChange.Lagging
        }
        unacknowledged.clear()
        applied = model
        return ModelChange.External
    }

    fun adopt(
        model: String,
        field: String,
    ): Boolean {
        unacknowledged.clear()
        if (model == field) return false
        applied = model
        return true
    }
}

private const val LAGGING_FRAMES = 2
