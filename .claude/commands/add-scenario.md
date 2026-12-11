---
description: "Add a synthetic, named app scenario for a feature, then run it and inspect its evidence. Use when a behavior change needs new scenario coverage."
---
Read `docs/scenarios.md` and the relevant feature code. Add a synthetic, named
scenario with independently specified visible outcomes and a transition assertion.
Extend the shared contract only if needed; coordinate provider verification with
the private server repository. Run the scenario and inspect its evidence. Preserve
unknown-route failure and fresh storage; do not automatically accept screenshots.
