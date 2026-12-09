# 2026-12-09 — Two Tablets level 5, A fresh tablet (PR #3039)

**Changed:** 
**Ran:** 
**Not run:** 

**Changed:** built level 5 from [its definition](../definitions/two-tablets-seeded.md): a seeded case bank in `logic.ts` (18 listed skeletons, 6,670 cases; `skeletonCases` uses a per-skeleton fit table so a round builds in a few ms) and a how-to step; no new pictures or voice lines.
**Ran:** `npx vitest run src/games/two-tablets` (new `logic5.test.ts` pins all counts, checks the rules on every case, `readsAsChain` on 1 case in 5 and the Show me walk on 1 case in 10 because the full set is too slow for CI, seeds 0-999), `src/content/howto.test.ts`, `src/content/game-docs.test.ts`; typecheck; browser `BROWSER_SUITE=twotablets TABLETS_LEVELS=5` (trap miss, Show me, ghost finger to finish, upright 390x844); `FINGER_ONLY=two-tablets FINGER_LEVELS=5 FINGER_BAND=grownup` finger demo (11 s); screenshots in `docs/screenshots/two-tablets-5/`.
**Not run:** `npm run build` (no shared file or asset changed), lint and full `npm test` (left to CI).
