package dev.forcetower.unes.wear.sync

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.companion.CompanionSession
import dev.forcetower.melon.core.network.MachineIdSource
import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.core.session.domain.model.AuthState
import dev.forcetower.melon.core.session.domain.model.User
import dev.forcetower.unes.wear.di.ApplicationScope
import dev.forcetower.unes.wear.link.PhoneAccount
import dev.forcetower.unes.wear.link.PhoneLink
import dev.forcetower.unes.wear.link.SessionReply
import dev.forcetower.unes.wear.sync.WatchSessionHandoff.Step
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Instant
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

@Singleton
internal class WatchSync @Inject constructor(
    private val sessionStore: SessionStore,
    private val phoneLink: PhoneLink,
    private val machineIdSource: MachineIdSource,
    private val refreshMirror: RefreshWatchMirrorUseCase,
    private val freshness: WatchFreshness,
    private val clock: AppClock,
    @ApplicationScope private val scope: CoroutineScope,
    logger: Logger,
) {
    private val log = logger.withTag("WatchSync")

    // Account changes and fetches touch the same session and mirror, so they run one at a time.
    private val jobs = Mutex()
    private var lastRefusal: Refusal? = null

    val refreshing: StateFlow<Boolean>
        field = MutableStateFlow(false)

    fun onForeground() = launchSync()

    fun onPhoneAccountChanged() = launchSync()

    private fun launchSync() {
        scope.launch {
            try {
                syncIfStale()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                // Play services and the database can still throw; the next foreground tries again.
                log.e(e) { "sync failed" }
            }
        }
    }

    // False only when a fetch was due and failed, so the caller knows to try again.
    suspend fun syncIfStale(): Boolean =
        jobs.withLock {
            if (!reconcileSession()) return true
            if (!WatchFreshness.isStale(freshness.lastRefresh(), clock.now())) return true
            refresh()
        }

    // For news the phone announced, which always outruns the staleness window.
    suspend fun syncNow(): Boolean =
        jobs.withLock {
            if (!reconcileSession()) return true
            refresh()
        }

    private suspend fun refresh(): Boolean {
        refreshing.value = true
        try {
            if (fetch()) return true
            // A fetch that burned the session leaves it to be replaced.
            return sessionStore.sessionInvalid.value && reconcileSession() && fetch()
        } finally {
            refreshing.value = false
        }
    }

    private suspend fun fetch(): Boolean =
        when (val result = refreshMirror()) {
            is Outcome.Ok -> {
                freshness.markRefreshed(clock.now())
                log.i { "refresh ok" }
                true
            }
            is Outcome.Err -> {
                log.w { "refresh failed err=${result.error}" }
                false
            }
        }

    // True when the watch holds a live session for the phone's account.
    private suspend fun reconcileSession(): Boolean {
        val phone = phoneLink.account()
        val stored = storedUser()
        return when (WatchSessionHandoff.step(phone, stored?.id, sessionStore.sessionInvalid.value)) {
            Step.Keep -> stored != null
            Step.Clear -> {
                clear()
                log.i { "session cleared: phone signed out" }
                false
            }
            Step.Request -> requestSession(phone)
            Step.ClearAndRequest -> {
                clear()
                log.i { "session cleared: phone account changed" }
                requestSession(phone)
            }
        }
    }

    private suspend fun requestSession(phone: PhoneAccount): Boolean {
        val now = clock.now()
        // Minting is a server round trip the backend rate limits, so an answer without a session waits
        // out the cooldown. A phone whose account changed since is asked at once: it may have just signed in.
        if (lastRefusal?.let { it.phone == phone && now - it.at < sessionRequestCooldown } == true) return false
        val session = when (val reply = phoneLink.requestSession(machineIdSource.getMachineId())) {
            SessionReply.Unreachable -> return false
            SessionReply.Refused -> {
                lastRefusal = Refusal(phone, now)
                log.i { "session request refused by the phone" }
                return false
            }
            is SessionReply.Minted -> reply.session
        }
        // Minted for an account the phone has since signed out of.
        val current = phoneLink.account()
        if (current == PhoneAccount.SignedOut ||
            (current is PhoneAccount.SignedIn && current.userId != session.user.id)
        ) {
            lastRefusal = Refusal(phone, now)
            log.w { "session dropped: phone account changed" }
            return false
        }
        save(session)
        lastRefusal = null
        return true
    }

    private suspend fun save(session: CompanionSession) {
        // Another account's mirror must not outlive its session.
        if (storedUser()?.let { it.id != session.user.id } == true) clear()
        sessionStore.persist(
            accessToken = session.accessToken,
            refreshToken = session.refreshToken,
            user = User(id = session.user.id, name = session.user.name, imageUrl = session.user.imageUrl),
        )
        log.i { "session received userId=${session.user.id}" }
    }

    private suspend fun clear() {
        sessionStore.logout()
        freshness.clear()
    }

    private suspend fun storedUser(): User? = (sessionStore.currentAuthState() as? AuthState.Authenticated)?.user

    private data class Refusal(
        val phone: PhoneAccount,
        val at: Instant,
    )

    private companion object {
        val sessionRequestCooldown = 5.minutes
    }
}
