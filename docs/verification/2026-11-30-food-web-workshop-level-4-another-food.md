# 2026-11-30 — Food Web Workshop level 4, Another food (PR #2559)

**Changed:** School level 4 uses three reviewed feeding cards in four seeded cases. Two arrows converge on the same eater. The diamond keeps the vertical diagonal clear of required arrows so the top badge cannot hide an arrowhead. The same sticker art serves all levels.

**Ran at `7cf6463b2`:** Typecheck, scoped format and lint, and 152 focused rule, layout, how-to, registry, caption and voice assertions. Rules cover all six orders per case and all reachable level 4 boards for hint repair. Game-doc generation, links and diff checks passed.

**Chromium:** `BROWSER_SUITE=foodweb FOOD_WEB_LEVELS=4 GAME_URL=http://127.0.0.1:5199/` passed caption clearance at 390 × 625 and portrait play at 390 × 844. Three arrows in reverse card order, one extra-arrow miss, Undo, rotation and one sticker. Reviewed the portrait screenshot. `BROWSER_SUITE=fingerdemo FINGER_ONLY=food-web-workshop FINGER_LEVELS=4 FINGER_BAND=school` finished in 16.5 s.

**Not run locally:** A standalone build, the full unit suite, wider browser suites or offline play.
