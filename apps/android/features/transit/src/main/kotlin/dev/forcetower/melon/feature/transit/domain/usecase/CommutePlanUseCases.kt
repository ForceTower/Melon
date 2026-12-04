package dev.forcetower.melon.feature.transit.domain.usecase

import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.feature.transit.data.CommutePlanRepository
import dev.forcetower.melon.feature.transit.domain.model.CommutePlan
import dev.forcetower.melon.feature.transit.domain.model.TransitError
import javax.inject.Inject
import kotlinx.coroutines.flow.Flow

// An empty plan means the student hasn't set Meu trajeto up (or removed it).
class ObserveCommutePlanUseCase @Inject internal constructor(
    private val repository: CommutePlanRepository,
) {
    operator fun invoke(): Flow<CommutePlan> = repository.observe()
}

// The answer lands through `ObserveCommutePlanUseCase`; a failure keeps the
// mirrored plan.
class RefreshCommutePlanUseCase @Inject internal constructor(
    private val repository: CommutePlanRepository,
) {
    suspend operator fun invoke(): Outcome<Unit, TransitError> = repository.refresh()
}

// Answers with what the server resolved (stop names included), which is what
// the mirror then holds.
class SaveCommutePlanUseCase @Inject internal constructor(
    private val repository: CommutePlanRepository,
) {
    suspend operator fun invoke(plan: CommutePlan): Outcome<CommutePlan, TransitError> = repository.save(plan)
}

class RemoveCommutePlanUseCase @Inject internal constructor(
    private val repository: CommutePlanRepository,
) {
    suspend operator fun invoke(): Outcome<Unit, TransitError> = repository.remove()
}

class ClearCommutePlanUseCase @Inject internal constructor(
    private val repository: CommutePlanRepository,
) {
    suspend operator fun invoke() = repository.clear()
}
