# 2026-12-06 — Box Balance level 5, Double (PR #2867)

**Changed:** Box Balance level 5 *Double*: a double move on the rules, a Double button in the layout, a 48-case prebuilt pool, the how-to card, a Help hint and its voice line; the `boxbalance` browser suite gained a level 5 section.
**Ran:** typecheck; vitest `src/games/box-balance` (rules including the new level 5 block, upright layout with Double), `src/content` (how-to, game-docs, voice), registry, grownup-thumbs and `scripts/voice-clips`, all pass; `BROWSER_SUITE=boxbalance` (shortest moves to a Double, piles checked doubled, Help to finish) pass; `fingerdemo` `FINGER_ONLY=box-balance FINGER_LEVELS=5` pass (21 s); phone screenshots at 390 × 844 in `docs/screenshots/box-balance-5/`.
**Not run:** `npm run build` (only game files and the box-balance browser suite changed); the full `npm test` locally (CI runs it).
