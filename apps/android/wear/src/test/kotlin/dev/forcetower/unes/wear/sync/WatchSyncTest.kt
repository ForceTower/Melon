package dev.forcetower.unes.wear.sync

import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.AppClock
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.companion.CompanionSession
import dev.forcetower.melon.core.companion.CompanionUnlocks
import dev.forcetower.melon.core.companion.CompanionUser
import dev.forcetower.melon.core.network.MachineIdSource
import dev.forcetower.melon.core.session.domain.SessionStore
import dev.forcetower.melon.core.session.domain.model.AuthState
import dev.forcetower.melon.core.session.domain.model.User
import dev.forcetower.melon.core.session.domain.model.UserCredentials
import dev.forcetower.melon.core.storage.KeyValueStorage
import dev.forcetower.melon.core.sync.domain.model.SyncError
import dev.forcetower.unes.wear.link.PhoneAccount
import dev.forcetower.unes.wear.link.PhoneLink
import dev.forcetower.unes.wear.link.SessionReply
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.mockk
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.time.Clock
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Instant
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.runTest

internal class WatchSyncTest {
    private val clock = MutableClock(Instant.parse("2026-10-02T13:00:00Z"))
    private val sessionStore = FakeSessionStore()
    private val phone = FakePhoneLink()
    private val storage = InMemoryStorage()
    private val freshness = WatchFreshness(storage)
    private val refreshMirror = mockk<RefreshWatchMirrorUseCase>()

    init {
        coEvery { refreshMirror() } returns Outcome.Ok(Unit)
    }

    @Test
    fun `a watch without a session takes the phone's and fetches its mirror`() =
        runTest {
            phone.account = PhoneAccount.SignedIn("user-1")
            phone.reply = SessionReply.Minted(session("user-1"))

            watchSync().syncIfStale()

            assertEquals("user-1", sessionStore.user?.id)
            assertEquals("access-user-1", sessionStore.accessToken)
            assertEquals(listOf("watch-machine"), phone.sessionRequests)
            coVerify(exactly = 1) { refreshMirror() }
            assertEquals(clock.now(), freshness.lastRefresh())
        }

    @Test
    fun `the phone signing out wipes the session and the mirror`() =
        runTest {
            sessionStore.signIn("user-1")
            freshness.markRefreshed(clock.now())
            phone.account = PhoneAccount.SignedOut

            watchSync().syncIfStale()

            assertTrue(sessionStore.loggedOut)
            assertNull(sessionStore.user)
            assertNull(freshness.lastRefresh())
            assertTrue(phone.sessionRequests.isEmpty())
            coVerify(exactly = 0) { refreshMirror() }
        }

    @Test
    fun `another account on the phone replaces the watch's before anything is fetched`() =
        runTest {
            sessionStore.signIn("user-2")
            freshness.markRefreshed(clock.now())
            phone.account = PhoneAccount.SignedIn("user-1")
            phone.reply = SessionReply.Minted(session("user-1"))

            watchSync().syncIfStale()

            assertTrue(sessionStore.loggedOut)
            assertEquals("user-1", sessionStore.user?.id)
            coVerify(exactly = 1) { refreshMirror() }
        }

    @Test
    fun `a session minted for an account the phone has since left is dropped`() =
        runTest {
            phone.accounts += listOf(PhoneAccount.SignedIn("user-1"), PhoneAccount.SignedOut)
            phone.reply = SessionReply.Minted(session("user-1"))

            watchSync().syncIfStale()

            assertNull(sessionStore.user)
            coVerify(exactly = 0) { refreshMirror() }
        }

    @Test
    fun `a refused request waits out the cooldown, an undelivered one does not`() =
        runTest {
            phone.account = PhoneAccount.SignedIn("user-1")
            val sync = watchSync()

            phone.reply = SessionReply.Unreachable
            sync.syncIfStale()
            sync.syncIfStale()
            assertEquals(2, phone.sessionRequests.size)

            phone.reply = SessionReply.Refused
            sync.syncIfStale()
            sync.syncIfStale()
            assertEquals(3, phone.sessionRequests.size)

            clock.advance(5.minutes)
            phone.reply = SessionReply.Minted(session("user-1"))
            sync.syncIfStale()
            assertEquals(4, phone.sessionRequests.size)
            assertEquals("user-1", sessionStore.user?.id)
        }

    @Test
    fun `a phone that signs in right after refusing is asked again at once`() =
        runTest {
            val sync = watchSync()

            // The watch app opened before anyone signed in on the phone.
            phone.reply = SessionReply.Refused
            sync.syncIfStale()

            phone.account = PhoneAccount.SignedIn("user-1")
            phone.reply = SessionReply.Minted(session("user-1"))
            sync.syncIfStale()

            assertEquals(2, phone.sessionRequests.size)
            assertEquals("user-1", sessionStore.user?.id)
            coVerify(exactly = 1) { refreshMirror() }
        }

    @Test
    fun `the mirror is fetched again only once it has gone stale`() =
        runTest {
            sessionStore.signIn("user-1")
            phone.account = PhoneAccount.SignedIn("user-1")
            freshness.markRefreshed(clock.now())
            val sync = watchSync()

            clock.advance(14.minutes)
            sync.syncIfStale()
            coVerify(exactly = 0) { refreshMirror() }

            clock.advance(1.minutes)
            sync.syncIfStale()
            coVerify(exactly = 1) { refreshMirror() }
            assertEquals(clock.now(), freshness.lastRefresh())
        }

    @Test
    fun `a nudge from the phone fetches even while the mirror is fresh`() =
        runTest {
            sessionStore.signIn("user-1")
            phone.account = PhoneAccount.SignedIn("user-1")
            freshness.markRefreshed(clock.now())

            assertTrue(watchSync().syncNow())

            coVerify(exactly = 1) { refreshMirror() }
        }

    @Test
    fun `only a fetch that failed asks to be tried again`() =
        runTest {
            val sync = watchSync()

            phone.account = PhoneAccount.SignedOut
            assertTrue(sync.syncNow())

            sessionStore.signIn("user-1")
            phone.account = PhoneAccount.SignedIn("user-1")
            coEvery { refreshMirror() } returns Outcome.Err(SyncError.NoConnection)
            assertFalse(sync.syncNow())
            assertFalse(sync.syncIfStale())

            coEvery { refreshMirror() } returns Outcome.Ok(Unit)
            assertTrue(sync.syncIfStale())
            assertTrue(sync.syncIfStale())
            coVerify(exactly = 3) { refreshMirror() }
        }

    @Test
    fun `a failed fetch keeps the mirror stale`() =
        runTest {
            sessionStore.signIn("user-1")
            phone.account = PhoneAccount.SignedIn("user-1")
            coEvery { refreshMirror() } returns Outcome.Err(SyncError.NoConnection)

            watchSync().syncIfStale()

            assertNull(freshness.lastRefresh())
            assertTrue(phone.sessionRequests.isEmpty())
        }

    @Test
    fun `a fetch that burned the session asks for a new one and tries again`() =
        runTest {
            sessionStore.signIn("user-1")
            phone.account = PhoneAccount.SignedIn("user-1")
            phone.reply = SessionReply.Minted(session("user-1", accessToken = "fresh-access"))
            coEvery { refreshMirror() } coAnswers {
                sessionStore.setSessionInvalid(true)
                Outcome.Err(SyncError.Unauthorized)
            } andThen Outcome.Ok(Unit)

            watchSync().syncIfStale()

            assertEquals("fresh-access", sessionStore.accessToken)
            assertFalse(sessionStore.loggedOut)
            coVerify(exactly = 2) { refreshMirror() }
            assertEquals(clock.now(), freshness.lastRefresh())
        }

    private fun TestScope.watchSync() =
        WatchSync(
            sessionStore = sessionStore,
            phoneLink = phone,
            machineIdSource = object : MachineIdSource {
                override suspend fun getMachineId() = "watch-machine"
            },
            refreshMirror = refreshMirror,
            freshness = freshness,
            clock = AppClock(clock),
            scope = this,
            logger = Logger,
        )

    private fun session(
        userId: String,
        accessToken: String = "access-$userId",
    ) = CompanionSession(
        accessToken = accessToken,
        refreshToken = "refresh-$userId",
        user = CompanionUser(id = userId, name = "Marina", imageUrl = null),
    )
}

private class MutableClock(
    private var instant: Instant,
) : Clock {
    override fun now(): Instant = instant

    fun advance(duration: kotlin.time.Duration) {
        instant += duration
    }
}

private class InMemoryStorage : KeyValueStorage {
    private val values = mutableMapOf<String, String>()

    override suspend fun get(key: String): String? = values[key]

    override suspend fun put(
        key: String,
        value: String,
    ) {
        values[key] = value
    }

    override suspend fun remove(key: String) {
        values.remove(key)
    }
}

private class FakePhoneLink : PhoneLink {
    var account: PhoneAccount = PhoneAccount.Unknown

    // Answers read in order before falling back to `account`.
    val accounts = ArrayDeque<PhoneAccount>()
    var reply: SessionReply = SessionReply.Unreachable
    val sessionRequests = mutableListOf<String>()

    override suspend fun account(): PhoneAccount = accounts.removeFirstOrNull() ?: account

    override suspend fun requestSession(machineId: String): SessionReply {
        sessionRequests += machineId
        return reply
    }

    override suspend fun openOnPhone(deeplink: String): Boolean = false

    override suspend fun openAppOnPhone(): Boolean = false

    override suspend fun publishUnlocks(unlocks: CompanionUnlocks): Boolean = false
}

private class FakeSessionStore : SessionStore {
    var user: User? = null
    var accessToken: String? = null
    var loggedOut = false

    fun signIn(userId: String) {
        user = User(userId, "Marina", null)
        accessToken = "access-$userId"
    }

    override val authState: StateFlow<AuthState>
        field = MutableStateFlow<AuthState>(AuthState.Unauthenticated)

    override val sessionInvalid: StateFlow<Boolean>
        field = MutableStateFlow(false)

    override val credentialsInvalid: StateFlow<Boolean>
        field = MutableStateFlow(false)

    override val upstreamUsername: StateFlow<String?>
        field = MutableStateFlow<String?>(null)

    override suspend fun currentAuthState(): AuthState =
        user?.let { AuthState.Authenticated(it) } ?: AuthState.Unauthenticated

    override suspend fun persist(
        accessToken: String,
        refreshToken: String,
        user: User,
        username: String?,
        password: String?,
    ) {
        this.user = user
        this.accessToken = accessToken
        sessionInvalid.value = false
    }

    override suspend fun getAccessToken(): String? = accessToken

    override suspend fun getRefreshToken(): String? = null

    override suspend fun replaceTokens(
        staleAccessToken: String,
        accessToken: String,
        refreshToken: String,
    ): Boolean = false

    override suspend fun setSessionInvalid(invalid: Boolean) {
        sessionInvalid.value = invalid
    }

    override suspend fun setCredentialsInvalid(invalid: Boolean) = Unit

    override suspend fun setUpstreamUsername(username: String) = Unit

    override suspend fun getCredentials(): UserCredentials? = null

    override fun observeCredentials(): Flow<UserCredentials?> = flowOf(null)

    override suspend fun updateUpstreamCredentials(
        username: String,
        password: String,
    ) = Unit

    override suspend fun logout() {
        user = null
        accessToken = null
        loggedOut = true
        sessionInvalid.value = false
    }
}
