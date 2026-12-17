import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Play services reads each app's Data Layer capability by resource name. Release shrinking once
// dropped the array without a trace, and the watch could no longer find the phone.
const releases = [
  { dir: "apps/android/app/build/outputs/apk/release", capability: "melon_phone" },
  { dir: "apps/android/wear/build/outputs/apk/release", capability: "melon_watch" },
];

const aapt2 = findAapt2();
const errors: string[] = [];
for (const { dir, capability } of releases) {
  const apk = readdirSync(dir).find((name) => name.endsWith(".apk"));
  if (!apk) {
    errors.push(`${dir}: no release APK`);
    continue;
  }
  const dump = Bun.spawnSync([aapt2, "dump", "resources", join(dir, apk)]);
  if (dump.exitCode !== 0)
    throw new Error(`aapt2 could not read ${apk}: ${dump.stderr.toString()}`);
  const lines = dump.stdout.toString().split("\n");
  const entry = lines.findIndex((line) =>
    line.trimEnd().endsWith("array/android_wear_capabilities"),
  );
  // The entry line is followed by its configuration line and then the values.
  const values = entry < 0 ? "" : lines.slice(entry + 1, entry + 3).join("\n");
  if (!values.includes(`"${capability}"`)) {
    errors.push(`${dir}/${apk}: android_wear_capabilities lacks ${capability}`);
  }
}

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("Both release APKs keep their Wear OS capability.");

function findAapt2() {
  const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT ?? localSdkDir();
  if (!sdk) throw new Error("Set ANDROID_HOME or sdk.dir in local.properties");
  const buildTools = join(sdk, "build-tools");
  const versions = readdirSync(buildTools).sort((a, b) =>
    b.localeCompare(a, undefined, { numeric: true }),
  );
  for (const version of versions) {
    for (const name of ["aapt2", "aapt2.exe"]) {
      const path = join(buildTools, version, name);
      if (existsSync(path)) return path;
    }
  }
  throw new Error(`No aapt2 under ${buildTools}`);
}

function localSdkDir() {
  if (!existsSync("local.properties")) return undefined;
  const line = readFileSync("local.properties", "utf8")
    .split(/\r?\n/)
    .find((entry) => entry.startsWith("sdk.dir="));
  // Properties files escape `:` and `\` with a backslash.
  return line?.slice("sdk.dir=".length).replace(/\\(.)/g, "$1");
}
