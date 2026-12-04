package dev.forcetower.melon.core.common

import kotlinx.coroutines.channels.BufferOverflow
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow

// Time-derived flows merge this into their ticker (see `tickerFlow`) so
// wall-clock state recomputes the instant the app resumes, instead of waiting
// on the next delay tick (which is unreliable after a long OS suspension).
interface ForegroundSignal {
    val pulses: SharedFlow<Unit>
    fun pulse()
}

internal class ForegroundSignalImpl : ForegroundSignal {
    // replay = 0: a pulse only matters to flows currently collecting. A screen
    // subscribed after resume already gets a fresh tick from tickerFlow's own
    // immediate emit, so it doesn't need the missed pulse replayed.
    private val _pulses = MutableSharedFlow<Unit>(
        extraBufferCapacity = 1,
        onBufferOverflow = BufferOverflow.DROP_OLDEST,
    )
    override val pulses: SharedFlow<Unit> = _pulses.asSharedFlow()

    override fun pulse() {
        _pulses.tryEmit(Unit)
    }
}
