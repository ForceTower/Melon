package dev.forcetower.unes.wear

import android.content.Context
import android.content.Intent
import androidx.core.net.toUri
import androidx.wear.remote.interactions.RemoteActivityHelper
import co.touchlab.kermit.Logger
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.wearable.CapabilityClient
import com.google.android.gms.wearable.Wearable
import dagger.hilt.android.qualifiers.ApplicationContext
import dev.forcetower.melon.core.companion.CompanionLink
import java.util.concurrent.ExecutionException
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.coroutines.resume
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.tasks.await

internal data class WatchNode(
    val id: String,
    val name: String,
)

internal interface WatchCompanion {
    // A watch connected to this phone that doesn't have the watch app yet.
    suspend fun watchWithoutApp(): WatchNode?

    // Opens the app's Play Store page on the watch. False when the watch couldn't take it.
    suspend fun openStoreOnWatch(watch: WatchNode): Boolean
}

internal object NoWatchCompanion : WatchCompanion {
    override suspend fun watchWithoutApp(): WatchNode? = null

    override suspend fun openStoreOnWatch(watch: WatchNode): Boolean = false
}

@Singleton
internal class WearableWatchCompanion @Inject constructor(
    @ApplicationContext private val context: Context,
    logger: Logger,
) : WatchCompanion {
    private val log = logger.withTag("WatchCompanion")

    override suspend fun watchWithoutApp(): WatchNode? =
        try {
            val connected = Wearable.getNodeClient(context).connectedNodes.await()
            val withApp = Wearable.getCapabilityClient(context)
                .getCapability(CompanionLink.WATCH_CAPABILITY, CapabilityClient.FILTER_ALL)
                .await()
                .nodes
                .map { it.id }
            connected.firstOrNull { it.id !in withApp }?.let { WatchNode(id = it.id, name = it.displayName) }
        } catch (e: CancellationException) {
            throw e
        } catch (e: ApiException) {
            // Most phones have no Wear OS companion installed.
            log.d { "watch lookup skipped status=${e.statusCode}" }
            null
        } catch (e: Exception) {
            log.w(e) { "watch lookup failed" }
            null
        }

    override suspend fun openStoreOnWatch(watch: WatchNode): Boolean {
        val intent = Intent(Intent.ACTION_VIEW)
            .addCategory(Intent.CATEGORY_BROWSABLE)
            .setData("market://details?id=${context.packageName}".toUri())
        val future = RemoteActivityHelper(context).startRemoteActivity(intent, watch.id)
        return suspendCancellableCoroutine { continuation ->
            future.addListener(
                {
                    val opened = try {
                        future.get()
                        true
                    } catch (e: ExecutionException) {
                        log.w(e) { "store open on watch failed" }
                        false
                    } catch (_: CancellationException) {
                        false
                    }
                    continuation.resume(opened)
                },
                Runnable::run,
            )
            continuation.invokeOnCancellation { future.cancel(false) }
        }
    }
}
