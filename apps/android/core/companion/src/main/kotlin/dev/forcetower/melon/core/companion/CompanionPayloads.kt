package dev.forcetower.melon.core.companion

import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json

// `userId` is null once the phone signs out.
@Serializable
data class CompanionAccount(
    val userId: String? = null,
)

// The same mirror state always encodes the same, so a phone restart doesn't read as a change.
@Serializable
data class CompanionMirrorRevision(
    val revision: String,
)

// Data items only notify when their bytes change, hence the timestamp.
@Serializable
data class CompanionPushNudge(
    val receivedAt: Long,
)

// Icon names are the ones the API stores in `unlockedAppIcons`.
@Serializable
data class CompanionUnlocks(
    val appIcons: List<String> = emptyList(),
) {
    companion object {
        const val NOW_SHIP_ICON = "NowShip"
    }
}

@Serializable
data class CompanionSessionRequest(
    val machineId: String,
)

// `session` is null when the phone is signed out or could not mint one.
@Serializable
data class CompanionSessionReply(
    val session: CompanionSession? = null,
)

// The watch's own token pair: refresh tokens rotate on use, so it can't share the phone's.
@Serializable
data class CompanionSession(
    val accessToken: String,
    val refreshToken: String,
    val user: CompanionUser,
)

@Serializable
data class CompanionUser(
    val id: String,
    val name: String,
    val imageUrl: String? = null,
)

object CompanionCodec {
    private val json = Json { ignoreUnknownKeys = true }

    fun encode(account: CompanionAccount): ByteArray = json.encodeToString(account).encodeToByteArray()

    fun encode(revision: CompanionMirrorRevision): ByteArray = json.encodeToString(revision).encodeToByteArray()

    fun encode(nudge: CompanionPushNudge): ByteArray = json.encodeToString(nudge).encodeToByteArray()

    fun encode(unlocks: CompanionUnlocks): ByteArray = json.encodeToString(unlocks).encodeToByteArray()

    fun encode(request: CompanionSessionRequest): ByteArray = json.encodeToString(request).encodeToByteArray()

    fun encode(reply: CompanionSessionReply): ByteArray = json.encodeToString(reply).encodeToByteArray()

    fun decodeAccount(bytes: ByteArray): CompanionAccount? = decode(bytes)

    fun decodeUnlocks(bytes: ByteArray): CompanionUnlocks? = decode(bytes)

    fun decodeSessionRequest(bytes: ByteArray): CompanionSessionRequest? = decode(bytes)

    fun decodeSessionReply(bytes: ByteArray): CompanionSessionReply? = decode(bytes)

    private inline fun <reified T> decode(bytes: ByteArray): T? =
        try {
            json.decodeFromString<T>(bytes.decodeToString())
        } catch (_: SerializationException) {
            null
        } catch (_: IllegalArgumentException) {
            null
        }
}
