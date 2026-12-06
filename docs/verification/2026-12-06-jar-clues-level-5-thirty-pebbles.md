# 2026-12-06 — Jar Clues level 5 Thirty pebbles

**Changed:** Jar Clues gains level 5, *Thirty pebbles*, a school form: a board of 1 to 30 in rows of five (a gap after rows 2 and 4), two clues, a jar that holds thirty with the ten line a third up. `LEVELS` is school 5–5 and grown-up 1–4; plans gained `top` and `across`. On short captioned upright phones the board sits right with the clue card, jar and buttons stacked left. No new voice lines.
**Ran:** `vitest run src/games/jar-clues` (121 passed): updated `logic.test.ts`, new `school.test.ts` (generator reaches at least 120 boards and all 25 counts, rows of five, hint walk within 6, pile brim 30, no excluded words) and `upright.test.ts` (level-5 layout at all views). `npm run game-docs` run.
**Not run:** the `jarclues` browser suite and the finger demo (not run when this entry was written; the PR records them).
