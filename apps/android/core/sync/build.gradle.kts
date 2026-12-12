plugins {
    id("melon.android-library")
    id("melon.hilt")
    alias(libs.plugins.kotlin.serialization)
}

android {
    namespace = "dev.forcetower.melon.core.sync"
    sourceSets {
        getByName("test") {
            resources.directories.add(rootProject.file("contracts").path)
        }
    }
}

dependencies {
    api(project(":apps:android:core:common"))
    implementation(project(":apps:android:core:network"))
    implementation(project(":apps:android:core:database"))
    implementation(project(":apps:android:core:session"))
    implementation(project(":apps:android:core:storage"))
    implementation(libs.kermit)
    implementation(libs.kotlinx.coroutines.core)
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.ktor.client.core)
    implementation(libs.ktor.client.content.negotiation)

    testImplementation(kotlin("test-junit"))
    testImplementation(testFixtures(project(":apps:android:core:database")))
    testImplementation(libs.kotlinx.coroutines.test)
    testImplementation(libs.ktor.client.mock)
    testImplementation(libs.ktor.serialization.kotlinx.json)
    testImplementation(libs.androidx.room.runtime)
    testImplementation(libs.androidx.sqlite.bundled)
}
