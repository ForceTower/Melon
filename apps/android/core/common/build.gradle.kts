plugins {
    id("melon.android-library")
    id("melon.hilt")
}

android {
    namespace = "dev.forcetower.melon.core.common"
}

dependencies {
    implementation(libs.kotlinx.coroutines.core)
    api(libs.kotlinx.datetime)
}
