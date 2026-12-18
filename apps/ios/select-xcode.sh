#!/usr/bin/env bash
set -euo pipefail

# The newest release Xcode on the runner. Betas are skipped by build number, not version: a beta
# and its release report the same version, but only a beta's build ends in a letter (27C5032e).
# `latest-stable` once archived a TestFlight build with the 27.1 beta, and App Store Connect
# needs a release Xcode.

plist() {
  /usr/libexec/PlistBuddy -c "Print :$2" "$1" 2>/dev/null || true
}

candidates=()
for app in /Applications/Xcode*.app; do
  version=$(plist "$app/Contents/Info.plist" CFBundleShortVersionString)
  build=$(plist "$app/Contents/version.plist" ProductBuildVersion)
  if [[ -n $version && -n $build && ! $build =~ [a-z]$ ]]; then
    candidates+=("$version $build $app")
  fi
done

if ((${#candidates[@]} == 0)); then
  echo "No release Xcode is installed on this runner." >&2
  exit 1
fi

read -r version build app < <(printf '%s\n' "${candidates[@]}" | sort -V | tail -1)
# Scoped to the job, unlike xcode-select, which switches the whole runner.
echo "DEVELOPER_DIR=$app/Contents/Developer" >>"$GITHUB_ENV"
printf 'Selected Xcode %s (%s) at %s\n' "$version" "$build" "$app"
if [[ -n ${GITHUB_STEP_SUMMARY:-} ]]; then
  printf 'Xcode %s (%s)\n' "$version" "$build" >>"$GITHUB_STEP_SUMMARY"
fi
