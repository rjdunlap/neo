# 2026-12-09 — Define Down We Go level 8, Fewest dips (PR #3053)

**Changed:** Defined Down We Go level 8, *Fewest dips* ([definition](../definitions/down-we-go-fewest-dips.md)), the parent's grown-up fewest-measurements case. It settles the band (`grownup` 2–8, order `[2, 8]`, staying in Bubble Beach rather than a new Lantern Lake game), the rope (nine knots, top and floor open), what a dip is (a dial opened where the lantern rests; passing is free) and the par rule (the fewest sure, `ceil(log2)` of the possible ledges, against a cove that answers each dip as unhelpfully as the open dials allow). The counts were enumerated with a throwaway script (not kept in the repository):
- one-sprout rope of nine knots: par 3, and knot 4 is the only first dip that keeps it;
- the fourteen one-dial logbook starts: four have par 2 (knot 4 lit or dark, knot 5 lit, knot 3 dark), with the par-keeping first dips in the definition's table;
- two sprouts on one rope (needs 2 and 4, three-way readings): fewest sure 5 against 6 for two separate searches, but halving one sprout then the other also reaches 5, so that option was left out.

Also updated the parent's What comes next and the game page's Grows-into line. Landscape layout numbers were derived from `downLayout` and the need card's drawn size in `game.ts` (220 × 112 at y 80, so level 8 draws it at 0.8 scale and starts the sea at 128). The define line in Next ten was replaced with the build line (`3689`).
**Ran:** Links (`node scripts/check-links.mjs`), `git diff --check`, `npm run format:check`, and `npx vitest run scripts/ready.test.mjs scripts/verification.test.mjs scripts/docs-map.test.mjs src/content/game-docs.test.ts`.
**Not run:** Code checks beyond the scratch enumeration (docs only); no browser play.
