plugins {
    id("melon.android-library")
    id("melon.hilt")
    alias(libs.plugins.kotlin.serialization)
}

android {
    namespace = "dev.forcetower.melon.core.session"
}

dependencies {
    api(project(":apps:android:core:common"))
    api(project(":apps:android:core:network"))
    implementation(project(":apps:android:core:storage"))
    implementation(project(":apps:android:core:database"))
    implementation(libs.androidx.room.runtime)
    implementation(libs.kermit)
    implementation(libs.kotlinx.coroutines.core)
    implementation(libs.kotlinx.datetime)
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.ktor.client.core)
    implementation(libs.ktor.client.content.negotiation)
    implementation(libs.ktor.serialization.kotlinx.json)

    testImplementation(kotlin("test-junit"))
    testImplementation(testFixtures(project(":apps:android:core:database")))
    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(libs.ktor.client.mock)
    testImplementation(libs.androidx.sqlite.bundled)
}
