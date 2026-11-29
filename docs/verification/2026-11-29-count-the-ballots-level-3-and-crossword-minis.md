# 2026-11-29 — Count the Ballots level 3 and twelve Crossword minis

**Changed:** Count the Ballots level 3 (grown-up only): twelve ballots, four rides, a majority of seven, two eliminations with one smallest pile each, at least one ballot moving twice; `runoffs`, `bigHand`, a four-ride layout at 64-unit targets. Crossword level 6 has eighteen minis (twelve new, clued by hand).
**Ran:** `npm run typecheck`; Count the Ballots rule and layout tests (200 seeds against `runoffs`; the level 3 layout at every view at 64 units, levels 1–2 still at 100); Crossword rule tests (every mini symmetric, fully checked, clued, nothing blocked); `BROWSER_SUITE=countballots` (levels 1, 2 and 3; level 3 upright at 390×844 through both run-offs, screenshots looked at).
**Not run:** a browser play of a new mini (same interaction, rule tests cover the grids); `fingerdemo`; `npm run build`.
