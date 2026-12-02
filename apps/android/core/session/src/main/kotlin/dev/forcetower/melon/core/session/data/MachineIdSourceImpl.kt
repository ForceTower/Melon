package dev.forcetower.melon.core.session.data

import android.annotation.SuppressLint
import android.content.Context
import android.provider.Settings
import dagger.hilt.android.qualifiers.ApplicationContext
import dev.forcetower.melon.core.network.MachineIdSource
import dev.forcetower.melon.core.storage.KeyValueStorage
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.uuid.ExperimentalUuidApi
import kotlin.uuid.Uuid
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

internal const val MACHINE_ID_KEY = "melon.machine_id"

@Singleton
internal class MachineIdSourceImpl @Inject constructor(
    private val storage: KeyValueStorage,
    @ApplicationContext private val context: Context,
) : MachineIdSource {

    private val mutex = Mutex()

    @OptIn(ExperimentalUuidApi::class)
    override suspend fun getMachineId(): String =
        mutex.withLock {
            storage.get(MACHINE_ID_KEY) ?: run {
                val id = androidId() ?: Uuid.random().toString().replace("-", "")
                storage.put(MACHINE_ID_KEY, id)
                id
            }
        }

    // ANDROID_ID is scoped to the app signing key and user, so it survives reinstalls
    // without identifying the device to other apps; null falls back to a stored UUID.
    @SuppressLint("HardwareIds")
    private fun androidId(): String? =
        Settings.Secure.getString(context.contentResolver, Settings.Secure.ANDROID_ID)
            ?.takeIf { it.isNotBlank() }
}
