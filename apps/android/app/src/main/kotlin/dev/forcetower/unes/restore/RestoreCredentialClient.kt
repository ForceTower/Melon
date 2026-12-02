package dev.forcetower.unes.restore

import android.content.Context
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CreateCredentialResponse
import androidx.credentials.CreateRestoreCredentialRequest
import androidx.credentials.CreateRestoreCredentialResponse
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetRestoreCredentialOption
import androidx.credentials.RestoreCredential
import androidx.credentials.exceptions.ClearCredentialProviderConfigurationException
import androidx.credentials.exceptions.CreateCredentialProviderConfigurationException
import androidx.credentials.exceptions.GetCredentialProviderConfigurationException
import androidx.credentials.exceptions.NoCredentialException
import androidx.credentials.exceptions.restorecredential.E2eeUnavailableException
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.coroutines.cancellation.CancellationException

// Restore credentials never show UI, so the application context is enough.
@Singleton
internal class RestoreCredentialClient @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val credentialManager = CredentialManager.create(context)

    suspend fun create(requestJson: String): String =
        translated {
            val response = try {
                createRestoreCredential(requestJson, cloudBackup = true)
            } catch (e: E2eeUnavailableException) {
                // No end-to-end encrypted cloud backup here; the key still moves device-to-device.
                createRestoreCredential(requestJson, cloudBackup = false)
            }
            checkNotNull(response as? CreateRestoreCredentialResponse) { "unexpected ${response.type}" }.responseJson
        }

    // Null when this device holds no restore key.
    suspend fun get(requestJson: String): String? =
        translated {
            val request = GetCredentialRequest(listOf(GetRestoreCredentialOption(requestJson)))
            val response = try {
                credentialManager.getCredential(context, request)
            } catch (e: NoCredentialException) {
                return null
            }
            val credential = response.credential
            checkNotNull(credential as? RestoreCredential) {
                "unexpected ${credential.type}"
            }.authenticationResponseJson
        }

    suspend fun clear() {
        translated {
            credentialManager.clearCredentialState(
                ClearCredentialStateRequest(ClearCredentialStateRequest.TYPE_CLEAR_RESTORE_CREDENTIAL),
            )
        }
    }

    private suspend fun createRestoreCredential(
        requestJson: String,
        cloudBackup: Boolean,
    ): CreateCredentialResponse =
        credentialManager.createCredential(
            context,
            CreateRestoreCredentialRequest(requestJson, isCloudBackupEnabled = cloudBackup),
        )

    private inline fun <T> translated(block: () -> T): T =
        try {
            block()
        } catch (e: CancellationException) {
            throw e
        } catch (e: CreateCredentialProviderConfigurationException) {
            throw RestoreCredentialException.Unsupported(e)
        } catch (e: GetCredentialProviderConfigurationException) {
            throw RestoreCredentialException.Unsupported(e)
        } catch (e: ClearCredentialProviderConfigurationException) {
            throw RestoreCredentialException.Unsupported(e)
        } catch (e: Exception) {
            throw RestoreCredentialException.Failed(e)
        }

    sealed class RestoreCredentialException(
        cause: Throwable,
    ) : Exception(cause) {
        // No Play services build that implements restore credentials.
        class Unsupported(
            cause: Throwable,
        ) : RestoreCredentialException(cause)
        class Failed(
            cause: Throwable,
        ) : RestoreCredentialException(cause)
    }
}
