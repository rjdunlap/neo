# 2026-12-04 — Drift Cards level 4, Fewest cards (PR #2753)

**Changed:** [level 4](../games/drift-cards.md#design-notes) adds the two-boat plan before reading the numbered returns, with separate feedback in each phase.
**Ran:** at `359b1dbe7` (base `2c84d479c`), typecheck and 275 focused rule, layout, registry, how-to and voice tests. Scoped lint and the production build passed before integrating that base. Generated game docs, READY, links and whitespace checked.
**Browser:** `GAME_URL=http://127.0.0.1:5393 BROWSER_SUITE=driftcards DRIFT_LEVELS=4` passed at `f81ae9463` with native Chromium touch at 390 × 844. The script checked free choice, the ambiguity and Show me replays, the game's restart hook and the two-miss glow, separately legible returns, a wrong Check and one sticker (three misses, one hint). Both portrait views were inspected. At `359b1dbe7`, `BROWSER_SUITE=fingerdemo FINGER_ONLY=drift-cards FINGER_LEVELS=4 FINGER_BAND=grownup` finished cleanly in 58.5 seconds on the same server.
**Not run:** broader browser suites and standalone offline checks.
