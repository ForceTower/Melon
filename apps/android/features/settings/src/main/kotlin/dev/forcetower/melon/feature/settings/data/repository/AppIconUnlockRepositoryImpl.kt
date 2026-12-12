package dev.forcetower.melon.feature.settings.data.repository

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.network.ApiEnvelope
import dev.forcetower.melon.core.storage.AppIconUnlockStore
import dev.forcetower.melon.feature.settings.data.dto.UpdateUserSettingsRequest
import dev.forcetower.melon.feature.settings.data.dto.UpdateUserSettingsResponse
import dev.forcetower.melon.feature.settings.data.network.SettingsApi
import dev.forcetower.melon.feature.settings.domain.model.AppIconUnlocks
import dev.forcetower.melon.feature.settings.domain.repository.AppIconUnlockRepository
import dev.forcetower.melon.feature.settings.domain.repository.SettingsError
import io.ktor.client.call.body
import io.ktor.client.statement.HttpResponse
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.serialization.SerializationException

@Singleton
internal class AppIconUnlockRepositoryImpl @Inject constructor(
    private val store: AppIconUnlockStore,
    private val api: SettingsApi,
    logger: Logger,
) : AppIconUnlockRepository {

    private val log = logger.withTag("AppIconUnlockRepositoryImpl")

    override fun observe(): Flow<AppIconUnlocks> =
        store.state.map {
            AppIconUnlocks(unlocked = it.unlocked, unannounced = it.unannounced, unsynced = it.unsynced)
        }

    override suspend fun unlock(icons: Set<String>): Set<String> = store.unlock(icons)

    override suspend fun markAnnounced(icons: Set<String>) = store.markAnnounced(icons)

    override suspend fun pushUnsynced(): Outcome<Unit, SettingsError> {
        val unlocks = store.state.first()
        if (unlocks.unsynced.isEmpty()) return Outcome.Ok(Unit)
        val sent = unlocks.unlocked.sorted()
        return try {
            classifyPush(api.update(UpdateUserSettingsRequest(unlockedAppIcons = sent)), sent)
        } catch (cancellation: CancellationException) {
            throw cancellation
        } catch (ex: SerializationException) {
            log.e(throwable = ex) { "unlocked icons push serialization failure" }
            Outcome.Err(SettingsError.Unexpected)
        } catch (ex: Throwable) {
            log.w(throwable = ex) { "unlocked icons push transport failure" }
            Outcome.Err(SettingsError.NoConnection)
        }
    }

    private suspend fun classifyPush(
        response: HttpResponse,
        sent: List<String>,
    ): Outcome<Unit, SettingsError> {
        val statusCode = response.status.value
        return when (statusCode) {
            in 200..299 -> {
                val payload = response.body<ApiEnvelope<UpdateUserSettingsResponse>>().data
                if (payload != null) {
                    // An API that accepts the list without echoing it is taken at its word.
                    store.absorbServer((payload.settings.unlockedAppIcons ?: sent).toSet())
                    log.i { "unlocked icons push ok count=${sent.size}" }
                    Outcome.Ok(Unit)
                } else {
                    log.w { "unlocked icons push 2xx envelope had null data" }
                    Outcome.Err(SettingsError.Unexpected)
                }
            }
            401 -> {
                log.w { "unlocked icons push unauthorized" }
                Outcome.Err(SettingsError.Unauthorized)
            }
            in 500..599 -> {
                log.w { "unlocked icons push server $statusCode" }
                Outcome.Err(SettingsError.Server(null))
            }
            else -> {
                log.w { "unlocked icons push unexpected status $statusCode" }
                Outcome.Err(SettingsError.Unexpected)
            }
        }
    }
}
