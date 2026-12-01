# 2026-12-01 — Observatory Files level 3, The season file (PR #2598)

**Changed:** `observatory-files` grown-up level 3 *The season file* from [the definition](../definitions/observatory-files.md#level-3-the-season-file-grownup): candidates G (5, dock), H (7, hilltop) and I (5, hilltop) with both records open, and three questions of which only the Zigzag one helps. `LEVELS.grownup` is now 1–3 (school stays 1). New lines `observatory.instruct.3` and `observatory.useless.no` (device speech): an unhelpful question whose fact is false now answers "No. Both still fit." instead of always "Yes". A level-3 how-to step and `describeLevel(3)`. The `observatory` browser suite gains a level 3 play.

**Ran:**
- `npm run typecheck`, `npm run lint`, `npm run format:check`.
- Vitest on the game's folder, `src/content/barrels.test.ts`, `src/content/game-docs.test.ts` and `scripts/voice-clips`. The new rule tests check the level 3 survivors after each record among the candidates and all sixteen settings (eleven, then three, then `5/dock` alone), that only the Zigzag question helps and its answer is the Zigzag under the hill, that I is one miss against record 2, that the Ring and Ladder questions answer yes and no and are free, and that following `hintAction` finishes level 3 with no miss and no hint.
- `BROWSER_SUITE=observatory` at 390 × 844 on a touch phone, passed. Grown-up level 3 ran: I claimed (one miss, the scene set to 5 / hilltop), Can't tell (free), the Ladder question (free, answered no), Show a hint (one hint, the Zigzag question glowing), the Zigzag question leaving G, and G (saved 1 miss, 1 hint). Upright screenshot `observatory-files-3-hint`.
- `BROWSER_SUITE=fingerdemo FINGER_ONLY=observatory-files FINGER_LEVELS=3`: finished in 11.6 s.

**Not run:** the full `npm test` and `npm run build` (left to PR CI; no shared files or assets changed), `world` and offline (no navigation or persistence change).
