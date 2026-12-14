pluginManagement {
    includeBuild("build-logic")
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "Melon"

include(":apps:android:app")
include(":apps:android:benchmark")
include(":apps:android:design-system")
include(":apps:android:mvi")
include(":apps:android:lint-checks")
include(":apps:android:wear")

include(":apps:android:core:common")
include(":apps:android:core:companion")
include(":apps:android:core:analytics")
include(":apps:android:core:logging")
include(":apps:android:core:network")
include(":apps:android:core:database")
include(":apps:android:core:storage")
include(":apps:android:core:session")
include(":apps:android:core:sync")
include(":apps:android:features:assistants")
include(":apps:android:features:auth")
include(":apps:android:features:calendar")
include(":apps:android:features:campusevent")
include(":apps:android:features:courseprogress")
include(":apps:android:features:dashboard")
include(":apps:android:features:disciplines")
include(":apps:android:features:enrollment")
include(":apps:android:features:library")
include(":apps:android:features:materials")
include(":apps:android:features:me")
include(":apps:android:features:messages")
include(":apps:android:features:notifications")
include(":apps:android:features:overview")
include(":apps:android:features:paradoxo")
include(":apps:android:features:retrospective")
include(":apps:android:features:schedule")
include(":apps:android:features:settings")
include(":apps:android:features:sync")
include(":apps:android:features:transit")
