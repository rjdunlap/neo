# 2026-12-04 — Define Drop's Journey level 4, Many routes (PR #2785)

**Changed:** docs only. A new [definition](../definitions/drops-journey-4.md) for school level 4, from the first definition's *What comes next*: one postcard, two trips, the second different from the first, both strips shown together. Its build line is `docs/ready/next/2049-drops-journey-level-4-many-routes.md`. The define line came from the same run's refill and is dropped there.
**Sources:** none newly opened; the one new claim (water reaches a place by more than one path) rests on the first definition's USGS diagram and MS-ESS2-4, which the building session reopens.
**Probed while defining:** a scratch script (not committed) over the lawful `MOVES` table enumerated every simple path for each `(start, goal)` pair and every first-and-second trip the `offer4` filter allows for the six chosen postcards: no dead end, no repeated trip.
**Ran:** `node scripts/check-links.mjs`, `node scripts/ready.mjs`, `git diff --check`, `npm run format:check`, `npx vitest run scripts/ready.test.mjs scripts/docs-map.test.mjs scripts/verification.test.mjs`.
**Not run:** typecheck, unit tests, build, browser and offline checks (docs only; no game changed). No coverage row, since no suite ran.
