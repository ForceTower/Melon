package dev.forcetower.melon.feature.transit.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.transit.data.TransitRepository
import dev.forcetower.melon.feature.transit.domain.model.TransitDirection
import dev.forcetower.melon.feature.transit.domain.model.TransitError
import dev.forcetower.melon.feature.transit.domain.model.TransitFollow
import dev.forcetower.melon.feature.transit.domain.model.TransitLiveUpdate
import dev.forcetower.melon.feature.transit.domain.model.TransitLiveUpdateRegistration
import dev.forcetower.melon.feature.transit.domain.model.TransitNetwork
import dev.forcetower.melon.feature.transit.domain.model.TransitStopBoard
import javax.inject.Inject

// The lines, routes and stops — cached for a few hours, stale on failure.
class GetTransitNetworkUseCase @Inject internal constructor(
    private val repository: TransitRepository,
) {
    suspend operator fun invoke(): Outcome<TransitNetwork, TransitError> = repository.network()
}

// One stop's board for the saved lines in one direction. Polled while the
// board or the Hoje line is on screen.
class GetStopArrivalsUseCase @Inject internal constructor(
    private val repository: TransitRepository,
) {
    suspend operator fun invoke(
        stopId: String,
        direction: TransitDirection,
        lineNumbers: List<String>,
    ): Outcome<TransitStopBoard, TransitError> = repository.arrivals(stopId, direction, lineNumbers)
}

// Asks the backend to push a followed departure's updates to this device,
// which redraws its ongoing notification from them.
class RegisterTransitLiveUpdateUseCase @Inject internal constructor(
    private val repository: TransitRepository,
) {
    suspend operator fun invoke(registration: TransitLiveUpdateRegistration): Outcome<Unit, TransitError> =
        repository.registerLiveUpdate(registration)
}

class UnregisterTransitLiveUpdateUseCase @Inject internal constructor(
    private val repository: TransitRepository,
) {
    suspend operator fun invoke(activityId: String): Outcome<Unit, TransitError> =
        repository.unregisterLiveUpdate(activityId)
}

// Reads the `content` of a pushed update.
class DecodeTransitLiveUpdateUseCase @Inject internal constructor(
    private val repository: TransitRepository,
) {
    operator fun invoke(content: String): TransitLiveUpdate? = repository.decodeLiveUpdate(content)
}

// One departure's buses and band, polled while "Seguindo" is on screen.
class FollowTransitArrivalUseCase @Inject internal constructor(
    private val repository: TransitRepository,
) {
    suspend operator fun invoke(
        lineNumber: String,
        direction: TransitDirection,
        stopId: String,
        arrivalId: String,
        vehicleId: String?,
    ): Outcome<TransitFollow, TransitError> = repository.follow(lineNumber, direction, stopId, arrivalId, vehicleId)
}
