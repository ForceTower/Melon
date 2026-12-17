plugins {
    id("melon.android-application")
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.google.services)
    alias(libs.plugins.firebase.crashlytics)
}

fun gitOutput(vararg args: String): String? {
    val execOutput =
        providers.exec {
            commandLine("git", *args)
            workingDir = rootDir
            isIgnoreExitValue = true
        }
    return if (execOutput.result.get().exitValue == 0) {
        execOutput.standardOutput.asText.get().trim().ifEmpty { null }
    } else {
        null
    }
}

// Bumped by hand on every release, together with the phone app's.
val marketingVersion = "12.12.0"

val gitVersionCode = gitOutput("rev-list", "--count", "HEAD")?.toIntOrNull() ?: 1

// Set by CI for store uploads; local release builds are signed from Android Studio.
val uploadKeystore = providers.environmentVariable("ANDROID_UPLOAD_KEYSTORE_FILE").orNull

android {
    namespace = "dev.forcetower.unes.wear"

    defaultConfig {
        // The Data Layer only pairs apps that share an application id and signing key.
        applicationId = "com.forcetower.uefs"
        // Play wants a version code no other artifact of the app uses; the phone's start at 2130000.
        versionCode = 3130000 + gitVersionCode
        versionName = marketingVersion
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"

        // Override for a local mock/proxy via `-Pmelon.apiBaseUrl=http://127.0.0.1:8787`.
        val apiBaseUrl = providers.gradleProperty("melon.apiBaseUrl")
            .getOrElse("https://melon.forcetower.dev")
        buildConfigField("String", "API_BASE_URL", "\"$apiBaseUrl\"")
    }

    signingConfigs {
        getByName("debug") {
            storeFile = project(":apps:android:app").file("debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
        if (uploadKeystore != null) {
            create("upload") {
                storeFile = file(uploadKeystore)
                storePassword = providers.environmentVariable("ANDROID_UPLOAD_KEYSTORE_PASSWORD").get()
                keyAlias = providers.environmentVariable("ANDROID_UPLOAD_KEY_ALIAS").get()
                keyPassword = providers.environmentVariable("ANDROID_UPLOAD_KEY_PASSWORD").get()
            }
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("debug")
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.findByName("upload")
        }
    }
}

val verificationBuild = providers.gradleProperty("melon.verification").map(String::toBoolean).getOrElse(false)
tasks.matching { it.name.startsWith("uploadCrashlytics") && verificationBuild }.configureEach { enabled = false }

dependencies {
    implementation(project(":apps:android:design-system"))
    implementation(project(":apps:android:mvi"))

    implementation(project(":apps:android:core:common"))
    implementation(project(":apps:android:core:companion"))
    implementation(project(":apps:android:core:logging"))
    implementation(project(":apps:android:core:network"))
    implementation(project(":apps:android:core:session"))
    implementation(project(":apps:android:core:storage"))
    implementation(project(":apps:android:core:sync"))
    implementation(project(":apps:android:features:disciplines"))
    implementation(project(":apps:android:features:messages"))
    implementation(project(":apps:android:features:overview"))
    implementation(project(":apps:android:features:schedule"))
    implementation(project(":apps:android:features:sync"))

    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.core.splashscreen)
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.lifecycle.process)

    val composeBom = platform(libs.androidx.compose.bom)
    implementation(composeBom)
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    debugImplementation(libs.androidx.compose.ui.tooling)

    implementation(libs.androidx.wear.compose.material3)
    implementation(libs.androidx.wear.compose.foundation)
    implementation(libs.androidx.wear.compose.navigation3)
    implementation(libs.androidx.wear.compose.ui.tooling)
    implementation(libs.androidx.wear.tooling.preview)
    implementation(libs.androidx.wear.remote.interactions)
    implementation(libs.androidx.wear.ongoing)

    implementation(libs.androidx.wear.tiles)
    implementation(libs.androidx.wear.protolayout)
    implementation(libs.androidx.wear.protolayout.material3)
    implementation(libs.androidx.wear.watchface.complications.data.source)
    implementation(libs.androidx.wear.tiles.tooling.preview)
    debugImplementation(libs.androidx.wear.tiles.tooling)

    implementation(libs.androidx.navigation3.runtime)
    implementation(libs.androidx.navigation3.ui)
    implementation(libs.androidx.lifecycle.viewmodel.navigation3)
    implementation(libs.kotlinx.serialization.json)

    implementation(libs.kotlinx.coroutines.core)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.kotlinx.coroutines.play.services)
    implementation(libs.kotlinx.datetime)

    implementation(libs.timber)
    implementation(libs.kermit)

    implementation(libs.hilt.android)
    ksp(libs.hilt.compiler)
    implementation(libs.androidx.hilt.lifecycle.viewmodel.compose)

    implementation(libs.play.services.wearable)
    implementation(libs.androidx.work.runtime.ktx)

    implementation(platform(libs.firebase.bom))
    implementation(libs.firebase.crashlytics)

    testImplementation(kotlin("test-junit"))
    testImplementation(libs.mockk)
    testImplementation(libs.kotlinx.coroutines.test)

    androidTestImplementation(composeBom)
    androidTestImplementation(kotlin("test-junit"))
    androidTestImplementation(libs.androidx.compose.ui.test.junit4)
    androidTestImplementation(libs.androidx.test.runner)
}
