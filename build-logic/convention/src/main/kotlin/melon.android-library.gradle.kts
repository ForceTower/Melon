plugins {
    id("com.android.library")
}

kotlin {
    jvmToolchain(21)
    compilerOptions {
        allWarningsAsErrors = true
    }
}

android {
    compileSdk {
        version = release(37) {
            minorApiLevel = 2
        }
    }
    defaultConfig {
        minSdk = 28
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_21
        targetCompatibility = JavaVersion.VERSION_21
    }
    lint {
        warningsAsErrors = true
        abortOnError = true
        // Typos: false positives on base64 font-cert hashes and pt-BR copy.
        // The version checks flag upstream releases, not code issues.
        disable += setOf(
            "Typos",
            "NewerVersionAvailable",
            "GradleDependency",
            "AndroidGradlePluginVersion",
        )
    }
}

// The sqlite-bundled AAR only ships device ABIs; host unit tests need the JVM build's natives.
val sqliteVersion = the<VersionCatalogsExtension>().named("libs").findVersion("sqlite").get().requiredVersion
configurations.configureEach {
    if (name.endsWith("UnitTestRuntimeClasspath")) {
        resolutionStrategy.dependencySubstitution {
            substitute(module("androidx.sqlite:sqlite-bundled-android"))
                .using(module("androidx.sqlite:sqlite-bundled-jvm:$sqliteVersion"))
        }
    }
}
