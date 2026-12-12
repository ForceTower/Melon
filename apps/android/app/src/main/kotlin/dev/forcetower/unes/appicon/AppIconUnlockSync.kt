package dev.forcetower.unes.appicon

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.core.session.domain.model.AuthState
import dev.forcetower.melon.feature.settings.domain.usecase.ObserveAppIconUnlocksUseCase
import dev.forcetower.melon.feature.settings.domain.usecase.SyncAppIconUnlocksUseCase
import dev.forcetower.unes.di.ApplicationScope
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch

// A failed send is not looped: the next one comes with the next app start, sign-in or unlock.
@Singleton
internal class AppIconUnlockSync @Inject constructor(
    private val observeUnlocks: ObserveAppIconUnlocksUseCase,
    private val syncUnlocks: SyncAppIconUnlocksUseCase,
    private val sessionStore: SessionStore,
    @ApplicationScope private val scope: CoroutineScope,
    logger: Logger,
) {
    private val log = logger.withTag("AppIconUnlockSync")

    fun start() {
        scope.launch {
            val signedInUser = sessionStore.authState.map { (it as? AuthState.Authenticated)?.user?.id }
            combine(signedInUser, observeUnlocks()) { userId, unlocks -> userId to unlocks.unsynced }
                .distinctUntilChanged()
                .collect { (userId, unsynced) ->
                    if (userId == null || unsynced.isEmpty()) return@collect
                    val outcome = syncUnlocks()
                    if (outcome is Outcome.Err) log.w { "unlocked icons sync failed err=${outcome.error}" }
                }
        }
    }
}
