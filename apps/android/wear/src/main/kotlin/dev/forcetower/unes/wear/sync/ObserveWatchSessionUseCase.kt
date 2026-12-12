package dev.forcetower.unes.wear.sync

import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.core.session.domain.model.AuthState
import javax.inject.Inject
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.dropWhile
import kotlinx.coroutines.flow.emitAll
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.map

internal class ObserveWatchSessionUseCase @Inject constructor(
    private val sessionStore: SessionStore,
) {
    operator fun invoke(): Flow<Boolean> =
        flow {
            val signedIn = sessionStore.currentAuthState() is AuthState.Authenticated
            emit(signedIn)
            // `authState` seeds as signed out before it has read the stored token.
            emitAll(sessionStore.authState.map { it is AuthState.Authenticated }.dropWhile { signedIn && !it })
        }.distinctUntilChanged()
}
