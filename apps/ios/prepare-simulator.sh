#!/usr/bin/env bash
set -euo pipefail

# Xcode ships without simulator runtimes, and verify.sh needs an iPhone on the one matching
# Xcode's SDK. A runner that just got a newer Xcode downloads that runtime here, once, then
# gets an iPhone on it if the download brought none.
version=$(xcrun --sdk iphonesimulator --show-sdk-version)
runtime="com.apple.CoreSimulator.SimRuntime.iOS-${version//./-}"

runtime_installed() {
  xcrun simctl list runtimes --json | SIM_RUNTIME="$runtime" bun -e '
    const { runtimes } = await Bun.stdin.json();
    const found = runtimes.some(r => r.identifier === process.env.SIM_RUNTIME && r.isAvailable);
    process.exit(found ? 0 : 1);
  '
}

iphone_on_runtime() {
  xcrun simctl list devices available --json | SIM_RUNTIME="$runtime" bun -e '
    const { devices } = await Bun.stdin.json();
    const iphone = (devices[process.env.SIM_RUNTIME] ?? [])
      .find(device => device.isAvailable && device.name.startsWith("iPhone"));
    if (iphone) console.log(`${iphone.name} (${iphone.udid})`);
  '
}

if ! runtime_installed; then
  echo "Downloading the iOS $version simulator runtime"
  xcodebuild -downloadPlatform iOS
fi

if [[ -z $(iphone_on_runtime) ]]; then
  device_type=$(xcrun simctl list runtimes --json | SIM_RUNTIME="$runtime" bun -e '
    const { runtimes } = await Bun.stdin.json();
    // The runtime lists its device types newest first.
    const types = runtimes.find(r => r.identifier === process.env.SIM_RUNTIME)?.supportedDeviceTypes ?? [];
    const iphone = types.find(type => type.productFamily === "iPhone");
    if (!iphone) { console.error(`${process.env.SIM_RUNTIME} supports no iPhone.`); process.exit(1); }
    console.log(iphone.identifier);
  ')
  xcrun simctl create "iPhone (iOS $version)" "$device_type" "$runtime" >/dev/null
fi

printf 'iOS %s simulator: %s\n' "$version" "$(iphone_on_runtime)"
