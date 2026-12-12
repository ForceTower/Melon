package dev.forcetower.melon.core.sync

import dev.forcetower.melon.core.common.Outcome
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject

internal class ProfileAppIconUnlocksTest {
    private val profile = contractFixture("/v1/pilot.json").getValue("profile").jsonObject
    private val settings = profile.getValue("settings").jsonObject

    @Test
    fun iconsTheProfileReportsReachTheDeviceStore() =
        assertEquals(
            listOf(setOf("NowShip", "Paper")),
            absorbedFrom(settings + ("unlockedAppIcons" to JsonArray(listOf("NowShip", "Paper").map(::JsonPrimitive)))),
        )

    @Test
    fun theProviderExampleReportsNoneUnlocked() = assertEquals(listOf(emptySet()), absorbedFrom(settings))

    @Test
    fun aProfileWithoutTheFieldSaysNothingAboutUnlocks() =
        assertEquals(emptyList(), absorbedFrom(settings - "unlockedAppIcons"))

    private fun absorbedFrom(settings: Map<String, JsonElement>): List<Set<String>> {
        val unlocks = RecordingAppIconUnlockStore()
        val body = JsonObject(profile + ("settings" to JsonObject(settings))).toString()
        mirrorTest(respond = { _, _ -> respondEnvelope(body) }, appIconUnlocks = unlocks) { _, repository ->
            assertIs<Outcome.Ok<Unit>>(repository.syncProfile())
        }
        return unlocks.absorbed
    }
}
