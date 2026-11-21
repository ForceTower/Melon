plugins {
    id("melon.android-library")
    id("melon.hilt")
}

android {
    namespace = "dev.forcetower.melon.core.logging"
}

dependencies {
    api(libs.kermit)
    api(libs.timber)
}
