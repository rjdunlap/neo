# 2026-12-09 — Drop's Journey level 7, Rain on the leaves (PR #3072)

**Changed:** `src/games/drops-journey` level 7 (a `leaves` place on the crown, `catch`/`dryoff`/`drip`, off-the-leaves and through-the-tree trips, `hint7`, layout on all views); levels 1–6 unchanged.
**Ran:** typecheck; `npx vitest run src/games/drops-journey` (185 passed, including the new level 7 rule tests and layout at level 7 on all views); the howto and game-docs tests; browser `BROWSER_SUITE=dropsjourney DROPS_LEVELS=7` passed (hint to the leaves, dry-off trip kept, drip, then tree, then out of the leaves, leaf, 0 misses and 1 hint); `fingerdemo` drops-journey level 7 school finished in 11.9 s; screenshots in `docs/screenshots/drops-journey-7/`.
**Source check:** the definition lists the sources opened 2026-12-09; the spoken lines match the definition word for word (only the prefix changed to the unrendered `dropleaves.`).
**Not run:** build (no shared files changed), full `npm test`, voice clips (not rendered; a [READY line](../READY.md) holds the voice pass).
