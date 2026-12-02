plugins {
    id("melon.android-library")
    id("melon.hilt")
}

android {
    namespace = "dev.forcetower.melon.feature.disciplines"
}

dependencies {
    api(project(":apps:android:core:common"))
    implementation(project(":apps:android:core:database"))
    implementation(libs.kotlinx.coroutines.core)
    implementation(libs.kotlinx.datetime)

    testImplementation(kotlin("test-junit"))
}
