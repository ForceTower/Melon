plugins {
    id("melon.android-library")
    id("melon.hilt")
    alias(libs.plugins.kotlin.serialization)
}

android {
    namespace = "dev.forcetower.melon.feature.campusevent"
}

dependencies {
    api(project(":apps:android:core:common"))
    implementation(project(":apps:android:core:network"))
    implementation(project(":apps:android:core:storage"))
    implementation(libs.kotlinx.coroutines.core)
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.ktor.client.core)

    testImplementation(kotlin("test-junit"))
    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(libs.ktor.client.mock)
    testImplementation(libs.ktor.client.content.negotiation)
    testImplementation(libs.ktor.serialization.kotlinx.json)
}
