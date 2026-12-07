# 2026-12-05 — Nightly bug hunt 2026-12-05: Fruit Sums and Duck Pond suites

**Changed:** test suites only. `fruitsums`' R4 hook holds a found way's line for at least 1.5 s, since headless device speech here ends a line at once; `originals` Duck Pond 16's `keep()` waits out the Check button's 400 ms cooldown. Findings in [the bug hunt](../reviews/BUGHUNT-2026-12-05.md).
**Ran:** `npm test` (716 files, pass); `fruitsums` unfiltered (failed on `origin/main`, passes); `originals` `ORIGINALS_ONLY=ducks DUCK_LEVELS=16` (failed on `origin/main`, passes). On `origin/main` `12a7eb192`: play suites for bunny-patches, orbit-garden, adventure-walk, drift-cards, drops-journey, forecast-detective, campsite, bubble-cannon, puppet-workshop, bouncy-launch, cue-studio, domino-pond, and `fingerdemo` at each game's new level, at 390 × 844 (pass).
**Not run:** typecheck and build (no app code changed); `world`; the rest of `originals`.
