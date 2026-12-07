# 2026-12-06 — Fence the Field levels 5–6, Little field (PR #2869)

**Changed:** `fence-the-field` gains levels 5–6 (*Little field: close it*, *Little field: don't hand it over*) on a 3 × 2 field of six plots, `school` band only with `entryLevels` [5, 6]; plots stay 200 units (100-unit rail targets) on every view, the field turned sideways (2 across, 3 down). The little-field hint names a give plainly. New voice lines `fence.score6.0–6` (device speech). Levels 1–4 pools byte-identical.

**Ran (2026-12-06):** `npm run typecheck` clean; `npx vitest run src/games/fence-the-field` all pass (new little-field logic, voice and upright tests at a 100-unit floor; a test confirms only claim, safe and give hints occur at levels 5–6), plus the registry, lands, howto and progress tests. Pool script printed level 5: 3,963 classes tried, 3,555 pass, 60 kept; level 6: 13,928 tried, 376 pass, 60 kept.

**Not run:** the `fencethefield` and `fingerdemo` browser suites; the full `npm test` and lint. Phone screenshots are taken separately in `docs/screenshots/fence-the-field-little-field/`.
