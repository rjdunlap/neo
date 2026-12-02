# 2026-12-01 — Define Workshop Cases and refill Next ten (PR #2621)

**Changed:** Defined [Workshop Cases](../definitions/workshop-cases.md) (inventions slice 6 / I4: `workshop-cases`, levels 1–3 across `school` 1–2 and `grownup` 1–3 on Lantern Lake, `upright: true`, 6 cases with exhaustive enumeration and naive-copy-failure proofs); updated [docs map](../README.md), [STUDY-BACKLOG](../STUDY-BACKLOG.md), [inventions study](../deep-dives/subjects/inventions.md) and [ROADMAP](../ROADMAP.md); queued the `workshop-cases` build slice and refilled [Next ten](../ready/next/) with four unclaimed study definitions (`story-weaver` WC4, `forecast-detective`, `life-story-lab`, `seed-travelers` 5–7).
**Ran:** `node scripts/check-links.mjs`, `git diff --check`, and an exhaustive Node enumeration check of all six cases in the definition.
**Not run:** Code, unit, build and browser suites (docs-only tier; waiting on CI for `docs-map.test.mjs`, `ready.test.mjs` and `verification.test.mjs`).
