# 2026-11-28 — Market Stall bakery stall (PR #2400)

**Changed:** Market Stall's fourth stall skin, the bakery (dive slice 12): orange awning, dog keeper, and four code-drawn props in `src/art/props.ts` (loaf, bun, cupcake, cookie). Monster Munch's cookie drawing moved unchanged into `cookieArt()` and both games call it. The pair line chooses "a" or "an" for both goods (`pairArticles`), fixing "A orange for 4". Fruit Slice's prop colour table gained the four new kinds.

**Ran:** `npm run typecheck`, `npm run format:check`, `npm run lint`, `npm run build`; `npx vitest run src/games/market-stall src/games/monster-munch src/games/fruit-slice src/content/barrels.test.ts src/content/game-docs.test.ts` (403 tests; all pass but the Market Stall sticker snapshot, which fails identically on untouched `origin/main` on this Mac and passes in CI; the snapshot file was not changed). A scripted Playwright launch of level 1 at 390×844 with a seed that draws the bakery (seed 1: orange awning, dog keeper, a bun at 3), plus the four props side by side at stall scale; checked by eye, no page errors. Screenshots kept in the session scratchpad, not committed.

**Not run:** the `woods` suite's shop loop (the bakery changes no level or interaction, and the scripted launch covered the new stall), `fingerdemo`, offline, the full `npm test` (left to PR CI).
