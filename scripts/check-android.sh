#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

java scripts/CompareScreenshots.java --self-test

./gradlew \
    -Pmelon.verification=true \
    ktlintCheck \
    :apps:android:lint-checks:test \
    :apps:android:app:assembleRelease \
    :apps:android:wear:assembleRelease \
    :apps:android:benchmark:assembleBenchmark \
    :apps:android:benchmark:assembleProfile \
    testDebugUnitTest lintDebug --stacktrace --profile "$@"

bun run scripts/check-wear-capabilities.ts
