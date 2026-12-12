package dev.forcetower.unes.wear

import android.content.Context
import co.touchlab.kermit.Logger
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.wearable.PutDataRequest
import com.google.android.gms.wearable.Wearable
import dagger.hilt.android.qualifiers.ApplicationContext
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.companion.CompanionCodec
import dev.forcetower.melon.core.companion.CompanionLink
import dev.forcetower.melon.core.companion.CompanionMirrorRevision
import dev.forcetower.melon.core.companion.CompanionPushNudge
import dev.forcetower.melon.feature.overview.domain.model.OverviewMessagesTile
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveLastSyncUseCase
import dev.forcetower.melon.feature.overview.domain.usecase.ObserveUnreadMessagesTileUseCase
import dev.forcetower.unes.di.ApplicationScope
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

// The watch only fetches when it is opened; this tells it when there is something new to fetch.
@Singleton
internal class WearNudge @Inject constructor(
    @ApplicationContext private val context: Context,
    private val observeLastSync: ObserveLastSyncUseCase,
    private val observeUnreadMessages: ObserveUnreadMessagesTileUseCase,
    private val clock: AppClock,
    @ApplicationScope private val scope: CoroutineScope,
    logger: Logger,
) {
    private val log = logger.withTag("WearNudge")

    fun start() {
        scope.launch {
            // A sync writes in bursts; the watch should fetch once it has settled.
            @OptIn(FlowPreview::class)
            combine(observeLastSync(), observeUnreadMessages(), ::mirrorRevision)
                .distinctUntilChanged()
                .debounce(MIRROR_SETTLE)
                .collect { revision ->
                    put(CompanionLink.MIRROR_NUDGE_PATH, CompanionCodec.encode(CompanionMirrorRevision(revision)))
                }
        }
    }

    // A push certifies upstream data changed, whether or not this phone's mirror has caught up.
    fun onPush() {
        scope.launch {
            val nudge = CompanionPushNudge(receivedAt = clock.now().toEpochMilliseconds())
            put(CompanionLink.PUSH_NUDGE_PATH, CompanionCodec.encode(nudge))
        }
    }

    private suspend fun put(
        path: String,
        payload: ByteArray,
    ) {
        try {
            Wearable.getDataClient(context)
                .putDataItem(PutDataRequest.create(path).setData(payload).setUrgent())
                .await()
            log.d { "nudge sent path=$path" }
        } catch (e: CancellationException) {
            throw e
        } catch (e: ApiException) {
            // Most phones have no Wear OS companion installed.
            log.d { "nudge skipped status=${e.statusCode}" }
        } catch (e: Exception) {
            log.w(e) { "nudge failed path=$path" }
        }
    }

    private companion object {
        val MIRROR_SETTLE = 5.seconds
    }
}

// What a watch would see differently: the server's last sync and the head of the inbox.
internal fun mirrorRevision(
    lastSyncCompletedAt: String?,
    messages: OverviewMessagesTile,
): String = "${lastSyncCompletedAt.orEmpty()}|${messages.unreadCount}|${messages.lastTimestamp.orEmpty()}"
