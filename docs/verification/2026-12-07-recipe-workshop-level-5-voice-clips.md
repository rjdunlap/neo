# 2026-12-07 — Recipe Workshop level 5 voice clips (PR #2917)

**Changed:** Recipe Workshop level 5's five slot-free lines renamed from `recipesame.*` to `recipe.instruct.5`, `recipe.stirred`, `recipe.mixfirst`, `recipe.order` and `recipe.compare` (in `voice.ts` and `game.ts`), rendered with `scripts/voice-clips/render.mjs` (Kokoro, pinned settings; five clips of 3.7–5.6 s) and committed with `src/content/voice-clips.json` (7264 entries).
**Ran:** `npm run typecheck`, `npm run format:check`, `npm run lint` (with an 8 GB Node heap; the default heap ran out of memory on this Mac), `node scripts/content-barrels.mjs` (current), vitest on `scripts/voice-clips`, `src/games/recipe-workshop`, `src/content/barrels.test.ts` and `src/content/game-docs.test.ts` (77 passed).
**Not run:** browser play (only line IDs changed; the clips play through the existing clip lookup), the build and the full `npm test` (left to PR CI); listening to the clips on a phone.
