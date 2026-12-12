package dev.forcetower.unes.wear

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.companion.CompanionCodec
import dev.forcetower.melon.feature.settings.domain.usecase.UnlockAppIconsUseCase
import dev.forcetower.unes.appicon.AppIcon
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
internal class WatchUnlockReports @Inject constructor(
    private val unlockAppIcons: UnlockAppIconsUseCase,
    logger: Logger,
) {
    private val log = logger.withTag("WatchUnlockReports")

    // The same data item arrives again on every app start, so a repeat must change nothing.
    suspend fun received(payload: ByteArray?) {
        val reported = payload?.let(CompanionCodec::decodeUnlocks)?.appIcons ?: run {
            log.w { "unlock report dropped reason=decode" }
            return
        }
        // A watch can only find secrets; a name this build has no icon for is left to a newer one.
        val secrets = reported.mapNotNull(AppIcon::fromWireName).filter { it.isSecret }
        if (secrets.isEmpty()) return
        val fresh = unlockAppIcons(secrets.map { it.wireName }.toSet())
        if (fresh.isNotEmpty()) log.i { "secret icons unlocked from watch icons=$fresh" }
    }
}
