# 2026-12-09 — Define Animal Charades level 2, An animal with an action (PR #3015)

**Changed:** docs only. [A new definition](../definitions/animal-charades-action.md) sets Animal Charades level 2, *An animal with an action*: the pet's shape moves like an animal, then sleeps, eats, spins or sneezes; she picks the card with both from a 2×2 grid (rows are animals, columns actions; 360 deals); a wrong card's line says which half it shares; the act-it-out turn uses the diagonal card and a four-card pet order; pre-K starts at level 2; a list of the level 1 code that assumes three cards. The [level 1 definition](../definitions/animal-charades.md#the-level), the [game page](../games/animal-charades.md) and the movement study point to it, and the pick-list line became a build line (`3369`).

**Ran:** `node scripts/check-links.mjs`, `git diff --check`, and the ready, verification and game-docs unit tests. Checked the level 1 code (`logic.ts`, `layout.ts`, `motion.ts`, `game.ts`, `index.ts`) for the three-card assumptions listed.

**Not run:** typecheck, the full unit suite, build and browser suites: docs only, nothing to run them on.
