package dev.forcetower.unes.wear.link

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.companion.CompanionUnlocks
import javax.inject.Inject

// Finding the game unlocks the NowShip icon on the phone.
internal class ReportImpactDiscoveryUseCase @Inject constructor(
    private val phoneLink: PhoneLink,
    logger: Logger,
) {
    private val log = logger.withTag("ImpactDiscovery")

    suspend operator fun invoke() {
        val published = phoneLink.publishUnlocks(CompanionUnlocks(listOf(CompanionUnlocks.NOW_SHIP_ICON)))
        log.i { "impact discovery reported published=$published" }
    }
}
