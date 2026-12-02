package dev.forcetower.unes.restore

import android.content.Context
import co.touchlab.kermit.Logger
import dev.forcetower.melon.core.common.Outcome
import dev.forcetower.melon.core.session.domain.model.User
import dev.forcetower.melon.feature.auth.domain.model.LoginError
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAssertion
import dev.forcetower.melon.feature.auth.domain.model.PasskeyAttestation
import dev.forcetower.melon.feature.auth.domain.model.PasskeyChallenge
import dev.forcetower.melon.feature.auth.domain.model.PasskeyError
import dev.forcetower.melon.feature.auth.domain.model.PasskeyRegistrationOptions
import dev.forcetower.melon.feature.auth.domain.usecase.BeginRestoreKeyLoginUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.CompleteRestoreKeyLoginUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.DeactivateRestoreKeyUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.GetRestoreKeyRegistrationOptionsUseCase
import dev.forcetower.melon.feature.auth.domain.usecase.RegisterRestoreKeyUseCase
import dev.forcetower.unes.restore.RestoreCredentialClient.RestoreCredentialException
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.every
import io.mockk.mockk
import io.mockk.slot
import io.mockk.unmockkAll
import java.io.File
import java.nio.file.Files
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json

@OptIn(ExperimentalCoroutinesApi::class)
internal class RestoreKeyManagerTest {
    private val noBackupDir: File = Files.createTempDirectory("restore-key").toFile()
    private val markerFile = File(noBackupDir, "has_synced_restore_credential")
    private val context = mockk<Context>().also { context ->
        every { context.noBackupFilesDir } returns noBackupDir
    }
    private val client = mockk<RestoreCredentialClient>()
    private val getOptions = mockk<GetRestoreKeyRegistrationOptionsUseCase>()
    private val register = mockk<RegisterRestoreKeyUseCase>()
    private val deactivate = mockk<DeactivateRestoreKeyUseCase>()
    private val beginLogin = mockk<BeginRestoreKeyLoginUseCase>()
    private val completeLogin = mockk<CompleteRestoreKeyLoginUseCase>()
    private val manager = RestoreKeyManager(
        client = client,
        marker = RestoreKeyMarker(context),
        getRegistrationOptions = getOptions,
        registerRestoreKey = register,
        deactivateRestoreKey = deactivate,
        beginRestoreLogin = beginLogin,
        completeRestoreLogin = completeLogin,
        logger = Logger,
    )

    @BeforeTest
    fun setup() {
        coEvery { getOptions() } returns Outcome.Ok(PasskeyRegistrationOptions(CREATION_OPTIONS))
        coEvery { client.create(any()) } returns REGISTRATION_RESPONSE
        coEvery { register(any()) } returns Outcome.Ok(Unit)
        coEvery { client.clear() } returns Unit
        coEvery { beginLogin() } returns Outcome.Ok(challenge)
        coEvery { client.get(any()) } returns ASSERTION_RESPONSE
        coEvery { completeLogin(any(), any()) } returns Outcome.Ok(User("user-1", "Ana Souza", null))
        coEvery { deactivate() } returns Outcome.Ok(Unit)
    }

    @AfterTest
    fun tearDown() {
        noBackupDir.deleteRecursively()
        unmockkAll()
    }

    @Test
    fun enrollmentRegistersThePlatformKeyAndMarksTheInstall() =
        runTest {
            manager.ensureEnrolled()

            coVerify(exactly = 1) { client.create(CREATION_OPTIONS) }
            coVerify(exactly = 1) {
                register(
                    PasskeyAttestation(
                        id = "key-id",
                        rawId = "key-raw-id",
                        authenticatorAttachment = "platform",
                        clientDataJSON = "client-data",
                        attestationObject = "attestation-object",
                    ),
                )
            }
            assertTrue(markerFile.exists())
        }

    @Test
    fun aMarkedInstallDoesNotEnrollAgain() =
        runTest {
            manager.ensureEnrolled()
            manager.ensureEnrolled()

            coVerify(exactly = 1) { getOptions() }
            coVerify(exactly = 1) { client.create(any()) }
        }

    @Test
    fun aRejectedVerificationLeavesTheInstallUnmarkedSoTheNextLaunchRetries() =
        runTest {
            coEvery { register(any()) } returns Outcome.Err(PasskeyError.Unexpected)

            manager.ensureEnrolled()

            assertFalse(markerFile.exists())

            coEvery { register(any()) } returns Outcome.Ok(Unit)
            manager.ensureEnrolled()

            coVerify(exactly = 2) { client.create(any()) }
            assertTrue(markerFile.exists())
        }

    @Test
    fun anOptionsFailureNeverReachesThePlatform() =
        runTest {
            coEvery { getOptions() } returns Outcome.Err(PasskeyError.NoConnection)

            manager.ensureEnrolled()

            coVerify(exactly = 0) { client.create(any()) }
            assertFalse(markerFile.exists())
        }

    @Test
    fun aDeviceWithoutRestoreCredentialSupportIsSkippedQuietly() =
        runTest {
            coEvery { client.create(any()) } throws RestoreCredentialException.Unsupported(IllegalStateException())

            manager.ensureEnrolled()

            coVerify(exactly = 0) { register(any()) }
            assertFalse(markerFile.exists())
        }

    @Test
    fun aMalformedPlatformResponseIsNotSentToTheServer() =
        runTest {
            coEvery { client.create(any()) } returns """{"id":"key-id"}"""

            manager.ensureEnrolled()

            coVerify(exactly = 0) { register(any()) }
            assertFalse(markerFile.exists())
        }

    @Test
    fun overlappingEnrollmentsCreateASingleKey() =
        runTest {
            val created = CompletableDeferred<String>()
            coEvery { client.create(any()) } coAnswers { created.await() }

            launch { manager.ensureEnrolled() }
            launch { manager.ensureEnrolled() }
            runCurrent()
            created.complete(REGISTRATION_RESPONSE)
            advanceUntilIdle()

            coVerify(exactly = 1) { client.create(any()) }
            coVerify(exactly = 1) { register(any()) }
        }

    @Test
    fun forgettingClearsThePlatformKeyAndTheMarkerSoTheNextAccountEnrolls() =
        runTest {
            manager.ensureEnrolled()

            manager.forgetLocally()

            coVerify(exactly = 1) { client.clear() }
            assertFalse(markerFile.exists())

            manager.ensureEnrolled()

            coVerify(exactly = 2) { client.create(any()) }
        }

    @Test
    fun forgettingOnAnUnsupportedDeviceStillDropsTheMarker() =
        runTest {
            manager.ensureEnrolled()
            coEvery { client.clear() } throws RestoreCredentialException.Unsupported(IllegalStateException())

            manager.forgetLocally()

            assertFalse(markerFile.exists())
        }

    @Test
    fun restoreAssertsTheServerChallengeWithTheDevicesRestoreKey() =
        runTest {
            val requestJson = slot<String>()
            coEvery { client.get(capture(requestJson)) } returns ASSERTION_RESPONSE

            manager.restoreSession()

            assertEquals(
                Json.parseToJsonElement(
                    """
                    {
                      "challenge": "restore-challenge",
                      "rpId": "restore.example.invalid",
                      "userVerification": "discouraged",
                      "allowCredentials": []
                    }
                    """.trimIndent(),
                ),
                Json.parseToJsonElement(requestJson.captured),
            )
            coVerify(exactly = 1) {
                completeLogin(
                    "restore-session",
                    PasskeyAssertion(
                        id = "key-id",
                        rawId = "key-raw-id",
                        authenticatorAttachment = null,
                        clientDataJSON = "client-data",
                        authenticatorData = "authenticator-data",
                        signature = "signature",
                        userHandle = "user-handle",
                    ),
                )
            }
        }

    @Test
    fun aDeviceWithoutARestoreKeyDoesNotSignIn() =
        runTest {
            coEvery { client.get(any()) } returns null

            manager.restoreSession()

            coVerify(exactly = 0) { completeLogin(any(), any()) }
        }

    @Test
    fun anUnreachableServerSkipsTheRestoreKeyLookup() =
        runTest {
            coEvery { beginLogin() } returns Outcome.Err(LoginError.Kind.NoConnection)

            manager.restoreSession()

            coVerify(exactly = 0) { client.get(any()) }
        }

    @Test
    fun aRevokedRestoreKeyAndAPlatformFailureAreSwallowed() =
        runTest {
            coEvery { completeLogin(any(), any()) } returns Outcome.Err(LoginError.Kind.InvalidCredentials)
            manager.restoreSession()

            coEvery { client.get(any()) } throws RestoreCredentialException.Failed(IllegalStateException())
            manager.restoreSession()

            coVerify(exactly = 1) { completeLogin(any(), any()) }
        }

    @Test
    fun aRestoreKeyTheServerRejectsIsRemovedFromTheDevice() =
        runTest {
            coEvery { completeLogin(any(), any()) } returns Outcome.Err(LoginError.Kind.InvalidCredentials)

            manager.restoreSession()

            coVerify(exactly = 1) { client.clear() }
        }

    @Test
    fun aRestoreKeyIsKeptWhenTheServerCannotBeReached() =
        runTest {
            coEvery { completeLogin(any(), any()) } returns Outcome.Err(LoginError.Kind.NoConnection)

            manager.restoreSession()

            coVerify(exactly = 0) { client.clear() }
        }

    @Test
    fun aFailedServerDeactivationIsSwallowed() =
        runTest {
            coEvery { deactivate() } returns Outcome.Err(PasskeyError.NoConnection)

            manager.deactivateOnServer()

            coVerify(exactly = 1) { deactivate() }
        }

    private val challenge = PasskeyChallenge(
        sessionId = "restore-session",
        challenge = "restore-challenge",
        rpId = "restore.example.invalid",
        userVerification = "discouraged",
        timeout = null,
        allowCredentials = emptyList(),
    )
}

private const val CREATION_OPTIONS = """{"challenge":"enroll-challenge","user":{"id":"user-handle"}}"""

private val REGISTRATION_RESPONSE =
    """
    {
      "id": "key-id",
      "rawId": "key-raw-id",
      "type": "public-key",
      "authenticatorAttachment": "platform",
      "response": {
        "clientDataJSON": "client-data",
        "attestationObject": "attestation-object",
        "transports": ["internal"]
      },
      "clientExtensionResults": {}
    }
    """.trimIndent()

private val ASSERTION_RESPONSE =
    """
    {
      "id": "key-id",
      "rawId": "key-raw-id",
      "type": "public-key",
      "response": {
        "clientDataJSON": "client-data",
        "authenticatorData": "authenticator-data",
        "signature": "signature",
        "userHandle": "user-handle"
      },
      "clientExtensionResults": {}
    }
    """.trimIndent()
