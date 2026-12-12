package dev.forcetower.unes.wear

import android.content.Context
import android.net.Uri
import co.touchlab.kermit.Logger
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.wearable.PutDataRequest
import com.google.android.gms.wearable.Wearable
import dagger.hilt.android.qualifiers.ApplicationContext
import dev.forcetower.melon.core.companion.CompanionLink
import dev.forcetower.unes.di.ApplicationScope
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

// `WearLinkService` only hears changes; a report from before this app could listen is still on the Data Layer.
@Singleton
internal class WearUnlockReader @Inject constructor(
    @ApplicationContext private val context: Context,
    private val reports: WatchUnlockReports,
    @ApplicationScope private val scope: CoroutineScope,
    logger: Logger,
) {
    private val log = logger.withTag("WearUnlockReader")

    fun start() {
        scope.launch { storedReports().forEach { reports.received(it) } }
    }

    private suspend fun storedReports(): List<ByteArray> {
        val uri = Uri.Builder()
            .scheme(PutDataRequest.WEAR_URI_SCHEME)
            .path(CompanionLink.UNLOCKS_PATH)
            .build()
        return try {
            val items = Wearable.getDataClient(context).getDataItems(uri).await()
            try {
                items.mapNotNull { it.data }
            } finally {
                items.release()
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: ApiException) {
            // Most phones have no Wear OS companion installed.
            log.d { "unlock reports skipped status=${e.statusCode}" }
            emptyList()
        } catch (e: Exception) {
            log.w(e) { "unlock reports read failed" }
            emptyList()
        }
    }
}
