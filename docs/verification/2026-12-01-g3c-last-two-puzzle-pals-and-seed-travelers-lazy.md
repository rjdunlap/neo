# 2026-12-01 — G3c last two: Puzzle Pals and Seed Travelers lazy (PR #2613)

**Changed:** `node scripts/lazy-split.mjs --write puzzle-pals seed-travelers` moved both games' gameplay into `game.ts` behind `lazyCreate`, so every game is now lazy and `src/games/lazy.test.ts` expects no eager game. The codemod dropped its first id when run without `--skip` (it excluded argument index `skipArg + 1`, which is 0 when there is no `--skip`); fixed.
**Ran:** `npm run typecheck`, `npm run lint`, Prettier check, vitest for `lazy`, `registry`, both games, barrels and game docs (207 passed); `npm run build`; `BROWSER_SUITE=fingerdemo FINGER_ONLY=puzzle-pals,seed-travelers` (Seed Travelers levels 1 and 4, Puzzle Pals levels 8 and 12, each finished through its lazy chunk); `npm run test:offline` against a preview of the build.
**Not run:** the full `npm test` suite locally (PR CI runs it), `world` and `couchgames` (navigation and couch code are unchanged; neither game declares couch play).
