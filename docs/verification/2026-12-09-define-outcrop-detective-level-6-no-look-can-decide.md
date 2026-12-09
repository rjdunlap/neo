# 2026-12-09 — Define Outcrop Detective level 6, No look can decide (PR #3049)

**Changed:** Defined Outcrop Detective level 6, *No look can decide* ([definition](../definitions/outcrop-detective.md#level-6-no-look-can-decide)), for the top of `grownup`. Two rocks rise apart and never meet, nothing is hidden, and two stories fit that build the same cliff. The definition settles how the answer is given and counted: after *Not enough to tell* comes a new *decide* step that uses the existing answer boxes. There *No look can tell* is right, and *One more look* opens three looks that are free (no look decides, so looking is honest checking, not a wrong pick). The only answer miss is a wrong *Yes*. A throwaway vitest file (deleted) enumerated all 120 ribbons with `fitting`, `whyNot`, `hintsToFit`, `informative` and `predict` from `logic.ts` on current `origin/main`:
- 2 stories fit;
- 118 reasons, none a crossing;
- hint counts 2, 17, 46, 43 and 12, with a 46-ribbon opening set;
- `informative` is true for `look-cross` only because `afterLook` invents a crossing, so the level-6 look set excludes it and the rule test rests on `predict` instead.

A both-rocks-cut-C variant was enumerated and left out. Also updated the definition's title, built line and Later list, and the game page's Grows-into line. The define line in Next ten was replaced with the build line (`3599`).
**Ran:** Links (`node scripts/check-links.mjs`), `git diff --check`, `npm run format:check`, and `npx vitest run scripts/ready.test.mjs scripts/verification.test.mjs scripts/docs-map.test.mjs src/content/game-docs.test.ts`.
**Not run:** Code checks beyond the scratch enumeration (docs only); no browser play.
