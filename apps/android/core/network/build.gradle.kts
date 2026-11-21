plugins {
    id("melon.android-library")
    id("melon.hilt")
    alias(libs.plugins.kotlin.serialization)
}

android {
    namespace = "dev.forcetower.melon.core.network"
}

dependencies {
    implementation(project(":apps:android:core:logging"))
    implementation(libs.ktor.client.core)
    implementation(libs.ktor.client.okhttp)
    implementation(libs.ktor.client.content.negotiation)
    implementation(libs.ktor.client.logging)
    implementation(libs.ktor.serialization.kotlinx.json)
    implementation(libs.kotlinx.coroutines.core)
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.kotlinx.datetime)

    testImplementation(kotlin("test-junit"))
    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(libs.ktor.client.mock)
}
