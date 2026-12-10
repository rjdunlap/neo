# 2026-12-10 — Lantern Lights level 10, Half-lit lanterns (PR #3080)

**Changed:** Lantern Lights level 10 (grown-up, `LEVELS.grownup` max 10): three-step lanterns solved over three numbers, Undo as a step back, a hint that can say twice, `halflit.three` and `halflit.hint-twice` voice lines, a how-to step; the `lanterntouch` suite gained a level 10 pass.
**Ran:** typecheck; `npx vitest run src/games/lantern-lights` (39 tests, including the 3^9 brute force); the how-to, game-docs and lands tests; browser `BROWSER_SUITE=lanterntouch LANTERN_ONLY=10` at 390×844 (a press, Undo steps back, the hint, a phone screenshot, hints to lit, the short way counts nothing, the sticker).
**Not run:** the couch suites (the course does not reach level 10), the full vitest run, `fingerdemo`.
