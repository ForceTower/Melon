package dev.forcetower.unes.wear.link

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.net.toUri
import androidx.wear.remote.interactions.RemoteActivityHelper
import co.touchlab.kermit.Logger
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.wearable.CapabilityClient
import com.google.android.gms.wearable.PutDataRequest
import com.google.android.gms.wearable.Wearable
import dagger.hilt.android.qualifiers.ApplicationContext
import dev.forcetower.melon.core.companion.CompanionCodec
import dev.forcetower.melon.core.companion.CompanionLink
import dev.forcetower.melon.core.companion.CompanionSessionRequest
import dev.forcetower.melon.core.companion.CompanionUnlocks
import java.util.concurrent.ExecutionException
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.coroutines.resume
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.tasks.await

@Singleton
internal class WearablePhoneLink @Inject constructor(
    @ApplicationContext private val context: Context,
    logger: Logger,
) : PhoneLink {
    private val log = logger.withTag("PhoneLink")

    override suspend fun account(): PhoneAccount {
        val uri = Uri.Builder()
            .scheme(PutDataRequest.WEAR_URI_SCHEME)
            .path(CompanionLink.ACCOUNT_PATH)
            .build()
        return try {
            val items = Wearable.getDataClient(context).getDataItems(uri).await()
            val payload = try {
                items.firstNotNullOfOrNull { it.data }
            } finally {
                items.release()
            }
            val account = payload?.let(CompanionCodec::decodeAccount) ?: return PhoneAccount.Unknown
            account.userId?.let(PhoneAccount::SignedIn) ?: PhoneAccount.SignedOut
        } catch (e: ApiException) {
            log.w(e) { "account read failed status=${e.statusCode}" }
            PhoneAccount.Unknown
        }
    }

    override suspend fun requestSession(machineId: String): SessionReply {
        val nodeId = phoneNodeId() ?: run {
            log.d { "session request skipped: no phone in reach" }
            return SessionReply.Unreachable
        }
        return try {
            val bytes = Wearable.getMessageClient(context)
                .sendRequest(
                    nodeId,
                    CompanionLink.SESSION_PATH,
                    CompanionCodec.encode(CompanionSessionRequest(machineId)),
                )
                .await()
            val reply = CompanionCodec.decodeSessionReply(bytes) ?: run {
                log.w { "session reply dropped reason=decode" }
                return SessionReply.Refused
            }
            reply.session?.let(SessionReply::Minted) ?: SessionReply.Refused
        } catch (e: ApiException) {
            log.w(e) { "session request failed status=${e.statusCode}" }
            SessionReply.Unreachable
        }
    }

    override suspend fun openOnPhone(deeplink: String): Boolean {
        val nodeId = phoneNodeId() ?: return false
        return startOnPhone(deeplink, nodeId)
    }

    override suspend fun openAppOnPhone(): Boolean {
        val nodeId = phoneNodeId() ?: return false
        // A phone without UNES can't take the deeplink; its Play Store page can.
        return startOnPhone(HOME_DEEPLINK, nodeId) ||
            startOnPhone("market://details?id=${context.packageName}", nodeId)
    }

    private suspend fun startOnPhone(
        uri: String,
        nodeId: String,
    ): Boolean {
        val intent = Intent(Intent.ACTION_VIEW)
            .addCategory(Intent.CATEGORY_BROWSABLE)
            .setData(uri.toUri())
        val future = RemoteActivityHelper(context).startRemoteActivity(intent, nodeId)
        return suspendCancellableCoroutine { continuation ->
            future.addListener(
                {
                    val opened = try {
                        future.get()
                        true
                    } catch (e: ExecutionException) {
                        log.w(e) { "open on phone failed" }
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

    override suspend fun publishUnlocks(unlocks: CompanionUnlocks): Boolean {
        val request = PutDataRequest.create(CompanionLink.UNLOCKS_PATH)
            .setData(CompanionCodec.encode(unlocks))
            .setUrgent()
        return try {
            Wearable.getDataClient(context).putDataItem(request).await()
            true
        } catch (e: ApiException) {
            log.w(e) { "unlocks publish failed status=${e.statusCode}" }
            false
        }
    }

    private suspend fun phoneNodeId(): String? =
        try {
            val withApp = Wearable.getCapabilityClient(context)
                .getCapability(CompanionLink.PHONE_CAPABILITY, CapabilityClient.FILTER_REACHABLE)
                .await()
                .nodes
            // The paired phone stands in when none declares the capability: it may not have UNES
            // yet, or run a build whose release shrinking dropped the capability.
            val nodes = withApp.ifEmpty { Wearable.getNodeClient(context).connectedNodes.await() }
            (nodes.firstOrNull { it.isNearby } ?: nodes.firstOrNull())?.id
        } catch (e: ApiException) {
            log.w(e) { "phone lookup failed status=${e.statusCode}" }
            null
        }

    private companion object {
        const val HOME_DEEPLINK = "unes://home"
    }
}
