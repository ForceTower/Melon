plugins {
    id("melon.android-library")
    alias(libs.plugins.kotlin.serialization)
}

android {
    namespace = "dev.forcetower.melon.core.companion"
}

dependencies {
    implementation(libs.kotlinx.serialization.json)

    testImplementation(kotlin("test-junit"))
}
