plugins {
    id("melon.android-library")
    id("melon.hilt")
}

android {
    namespace = "dev.forcetower.melon.feature.dashboard"
}

dependencies {
    api(project(":apps:android:core:common"))
    implementation(project(":apps:android:core:database"))
    implementation(project(":apps:android:core:network"))
    implementation(libs.kotlinx.coroutines.core)
    implementation(libs.kotlinx.datetime)
}
