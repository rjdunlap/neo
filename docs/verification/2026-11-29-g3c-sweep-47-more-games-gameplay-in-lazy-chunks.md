# 2026-11-29 — G3c sweep: 47 more games' gameplay in lazy chunks (PR #2462)

**Changed:** `scripts/lazy-split.mjs` split the 47 games the first batch ([PR #2459](https://github.com/rjdunlap/neo/pull/2459)) skipped, leaving out only `puzzle-pals` and `seed-travelers`, which have open PRs (READY line 999 queues them). `habitat-helpers` and `recipe-workshop` lost a top-level `export { … }` nothing imported, so they split too. Four frog-hop tests and Stamp Studio's `finish.test.ts` await `loadGame` before calling `create`. `scripts/new-game.mjs` now scaffolds the split shape (`index.ts` listing with `lazyCreate`, `game.ts` gameplay), and `src/games/lazy.test.ts` pins the two remaining eager games so the list only shrinks.

**Sizes (production build, this Mac):** the JavaScript `index.html` loads at boot fell from 7,827,513 bytes (first batch) to 6,592,105; the `registry` chunk is 476,355 bytes. 307 `game-*`/`common-*` chunks (204 games), every one in the `sw.js` precache.

**Ran:** `npm run typecheck`, `npm run lint`, `npm run format:check`; vitest on the 48 changed game folders plus `src/content`, `lazy` and `registry` (154 files: 2 failures, the `lemonade-stand` and `market-stall` sticker-art snapshot pins, which fail the same way with `origin/main`'s code on this Mac and pass in PR CI, as the earlier G3c entries recorded); `scripts/new-game.test.mjs`; `npm run build`; `npm run test:offline` on the production preview (pass); `BROWSER_SUITE=couchgames` (pass: couch play loads the moved couch games with its scene). PR CI on the head commit is the full-suite proof.

**Not run:** `world` (navigation did not change; it passed on the first batch's same loading path), a per-game scripted play of the moved games, the hour-long flow.
