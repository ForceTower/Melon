package dev.forcetower.unes.wear

import co.touchlab.kermit.Logger
import com.google.android.gms.tasks.Task
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.WearableListenerService
import dagger.hilt.android.AndroidEntryPoint
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.companion.CompanionCodec
import dev.forcetower.melon.core.companion.CompanionLink
import dev.forcetower.melon.core.companion.CompanionSession
import dev.forcetower.melon.core.companion.CompanionSessionReply
import dev.forcetower.melon.core.companion.CompanionUser
import dev.forcetower.melon.feature.auth.domain.model.CompanionSessionGrant
import dev.forcetower.melon.feature.auth.domain.usecase.MintCompanionSessionUseCase
import dev.forcetower.unes.di.ApplicationScope
import javax.inject.Inject
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.async
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.asTask

@AndroidEntryPoint
internal class WearLinkService : WearableListenerService() {
    @Inject
    lateinit var mintCompanionSession: MintCompanionSessionUseCase

    @Inject
    lateinit var accountPublisher: WearAccountPublisher

    @Inject
    lateinit var unlockReports: WatchUnlockReports

    @Inject
    @ApplicationScope
    lateinit var applicationScope: CoroutineScope

    @Inject
    lateinit var logger: Logger

    override fun onRequest(
        nodeId: String,
        path: String,
        data: ByteArray,
    ): Task<ByteArray>? {
        if (path != CompanionLink.SESSION_PATH) return super.onRequest(nodeId, path, data)
        return applicationScope.async { CompanionCodec.encode(answerSessionRequest(data)) }.asTask()
    }

    override fun onDataChanged(events: DataEventBuffer) {
        // The buffer is released once this returns, so the payloads leave it first.
        val reports = events
            .filter { it.type == DataEvent.TYPE_CHANGED && it.dataItem.uri.path == CompanionLink.UNLOCKS_PATH }
            .map { it.dataItem.data }
        if (reports.isEmpty()) return
        applicationScope.launch { reports.forEach { unlockReports.received(it) } }
    }

    private suspend fun answerSessionRequest(data: ByteArray): CompanionSessionReply {
        val log = logger.withTag("WearLinkService")
        log.i { "session request received from watch" }
        // A watch paired after the last app start has never seen the account.
        accountPublisher.publishCurrent()
        val machineId = CompanionCodec.decodeSessionRequest(data)?.machineId
        return when (val minted = mintCompanionSession(machineId)) {
            is Outcome.Ok -> {
                log.i { "watch session minted userId=${minted.value.user.id}" }
                CompanionSessionReply(minted.value.toCompanionSession())
            }
            is Outcome.Err -> {
                log.w { "watch session mint failed err=${minted.error}" }
                CompanionSessionReply()
            }
        }
    }
}

private fun CompanionSessionGrant.toCompanionSession() =
    CompanionSession(
        accessToken = accessToken,
        refreshToken = refreshToken,
        user = CompanionUser(id = user.id, name = user.name, imageUrl = user.imageUrl),
    )
