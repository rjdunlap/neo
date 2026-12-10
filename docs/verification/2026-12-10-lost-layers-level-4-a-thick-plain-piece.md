# 2026-12-10 — Lost Layers level 4, A thick plain piece (PR #3121)

**Changed:** Lost Layers level 4 (seven-layer Gull Cliff, two-row plain mud piece, two fits that sometimes tell the same story), its how-to card and voice lines; `lost-layers-play.mjs` gained a `LOSTLAYERS_ONLY` level filter.
**Ran:** `npm run typecheck`; `npx vitest run src/games/lost-layers` (114 tests) plus the how-to, registry and clips tests, all passing; `BROWSER_SUITE=lostlayers LOSTLAYERS_ONLY=4` PASS (authored round with a red It fits, both fits, a wrong Can't tell, one hint, a shared-story win, then a bot round); `BROWSER_SUITE=fingerdemo FINGER_ONLY=lost-layers FINGER_LEVELS=4` PASS; phone screenshots in `docs/screenshots/lost-layers-4/`.
**Not run:** the full `lostlayers` suite at levels 1–3 (their behaviour is unchanged in code), `npm run build` (CI runs it), a real phone.
