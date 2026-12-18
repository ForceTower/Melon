#!/usr/bin/env bash
set -euo pipefail

# Pinned by build, not version: a beta and its release report the same version, so
# `latest-stable` once archived a TestFlight build with the 27.1 beta. App Store
# Connect needs a release Xcode. 27C47 is the Xcode 27.3 release.
release=27C47

build_of() {
  /usr/libexec/PlistBuddy -c "Print :ProductBuildVersion" "$1/Contents/version.plist" 2>/dev/null || true
}

for app in /Applications/Xcode*.app; do
  if [[ $(build_of "$app") == "$release" ]]; then
    # Scoped to the job, unlike xcode-select, which switches the whole runner.
    echo "DEVELOPER_DIR=$app/Contents/Developer" >>"$GITHUB_ENV"
    printf 'Selected %s (%s)\n' "$app" "$release"
    exit 0
  fi
done

printf 'Xcode %s is not installed on this runner. Installed:\n' "$release" >&2
for app in /Applications/Xcode*.app; do
  printf '  %s %s\n' "$app" "$(build_of "$app")" >&2
done
exit 1
