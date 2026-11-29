# 2026-11-29 — G8: no lap toys in a grown-up's Today's Six (PR #2495)

**Changed:** `dailyPool('grownup')` in `src/content/daily.ts` keeps the games made for grown-ups and drops early-school filler that also lists `lap` (48 toys such as `bubble-pop`, `stamp-studio`, `size-parade`), leaving 63 grown-up and 79 early-school games; `GROWNUP_FIRST` stays 4. A new test sweeps 30 days on the island and the phone deal: no lap toy, six different games, at least five kinds and four lands each day.
**Ran:** `npm run typecheck`, `npm run format:check`, `npm run lint`, `npx vitest run src/content src/games/registry.test.ts` (42 files, 416 passed).
**Not run:** Browser suites (pure rules tier); full `npm test` and build left to PR CI.
