# 2026-11-29 — Sea Lift card friends fit clear of the question

**Changed:** Sea Lift's request card fits each friend to a box by its drawn size (`fitFriend` in `game.ts`) instead of a fixed scale and position. Level 6's duck had covered "Where do I end up?" on a 1366 × 768 laptop and on a 390 × 844 phone; levels 1–3's bunny ears stood above the card, and level 4's right-hand friend covered the arrow's head.
**Ran:** `npm run typecheck`; Sea Lift's unit tests (36); `BROWSER_SUITE=sealift SEALIFT_LEVELS=6` passed; screenshots of levels 1–6 at 1366 × 768 and level 6 at 390 × 844 (touch), each card clear.
**Not run:** the full `sealift` suite fails its 3.3 s level-1 ride timing in the cloud container on unchanged `main` as well (recorded as a container flake); `npm run build` (no shared files or assets changed).
