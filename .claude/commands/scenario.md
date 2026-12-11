---
description: "Run one synthetic Android scenario from docs/scenarios.md on a connected device and report its evidence. Use when asked to run or check a named scenario; needs the scenario id and a device serial."
---
Run one scenario from `docs/scenarios.md` using `bun run android:scenario $ARGUMENTS`.
Read `scripts/scenarios.ts` first, require an explicit connected-device serial,
inspect the generated screenshot and assertions, and report the artifact path.
Use the isolated scenario package and hermetic server. Never supply real credentials.
