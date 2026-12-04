package dev.forcetower.melon.core.common

import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.merge
import kotlinx.datetime.LocalDateTime

// `resume` refreshes derived state the instant the app returns to the
// foreground rather than waiting on the delay timer, which doesn't reliably
// fire after a long OS suspension.
fun tickerFlow(
    periodMs: Long,
    resume: Flow<Unit>,
    clock: AppClock = AppClock(),
): Flow<LocalDateTime> =
    merge(
        flow {
            while (true) {
                emit(clock.localNow())
                delay(periodMs)
            }
        },
        resume.map { clock.localNow() },
    )
