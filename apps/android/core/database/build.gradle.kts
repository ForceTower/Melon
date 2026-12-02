plugins {
    id("melon.android-library")
    id("melon.hilt")
    alias(libs.plugins.ksp)
    alias(libs.plugins.androidx.room)
}

android {
    namespace = "dev.forcetower.melon.core.database"
    testFixtures {
        enable = true
    }
    sourceSets {
        getByName("test") {
            resources.directories.add("schemas")
        }
    }
}

room3 {
    schemaDirectory("$projectDir/schemas")
}

dependencies {
    api(project(":apps:android:core:common"))
    implementation(libs.androidx.room.runtime)
    implementation(libs.androidx.sqlite.bundled)
    implementation(libs.kotlinx.coroutines.core)
    ksp(libs.androidx.room.compiler)

    testImplementation(kotlin("test-junit"))
    testImplementation(testFixtures(project(":apps:android:core:database")))
    testImplementation(libs.kotlinx.serialization.json)
}
