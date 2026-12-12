package dev.forcetower.unes.wear

import android.content.Context
import co.touchlab.kermit.Logger
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.wearable.PutDataRequest
import com.google.android.gms.wearable.Wearable
import dagger.hilt.android.qualifiers.ApplicationContext
import dev.forcetower.melon.core.companion.CompanionAccount
import dev.forcetower.melon.core.companion.CompanionCodec
import dev.forcetower.melon.core.companion.CompanionLink
import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.core.session.domain.model.AuthState
import dev.forcetower.unes.di.ApplicationScope
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

@Singleton
internal class WearAccountPublisher @Inject constructor(
    @ApplicationContext private val context: Context,
    private val sessionStore: SessionStore,
    @ApplicationScope private val scope: CoroutineScope,
    logger: Logger,
) {
    private val log = logger.withTag("WearAccountPublisher")

    fun start() {
        scope.launch {
            publishCurrent()
            // `authState` seeds as signed out; only a sign-out after a sign-in may reach the watch.
            var signedIn = false
            sessionStore.authState
                .map { (it as? AuthState.Authenticated)?.user?.id }
                .distinctUntilChanged()
                .collect { userId ->
                    when {
                        userId != null -> {
                            signedIn = true
                            publish(userId)
                        }
                        signedIn -> {
                            signedIn = false
                            publish(null)
                        }
                    }
                }
        }
    }

    suspend fun publishCurrent() {
        publish((sessionStore.currentAuthState() as? AuthState.Authenticated)?.user?.id)
    }

    private suspend fun publish(userId: String?) {
        val request = PutDataRequest.create(CompanionLink.ACCOUNT_PATH)
            .setData(CompanionCodec.encode(CompanionAccount(userId)))
            .setUrgent()
        try {
            Wearable.getDataClient(context).putDataItem(request).await()
            log.d { "account published signedIn=${userId != null}" }
        } catch (e: CancellationException) {
            throw e
        } catch (e: ApiException) {
            // Most phones have no Wear OS companion installed.
            log.d { "account publish skipped status=${e.statusCode}" }
        } catch (e: Exception) {
            log.w(e) { "account publish failed" }
        }
    }
}
