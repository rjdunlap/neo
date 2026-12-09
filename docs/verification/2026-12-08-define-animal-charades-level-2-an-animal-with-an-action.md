# 2026-12-08 — Define Animal Charades level 2, An animal with an action (PR #3016)

**Changed:** docs only. [A new definition](../definitions/animal-charades-action.md) sets Animal Charades level 2, *An animal with an action*, for preschool and pre-K: the pet's plain shape does the level 1 motion, then eats, sleeps or plays; three animal-and-action cards, one matching both clues, one with only the animal and one with only the action, each wrong card with its own spoken line; both bands 1–2; and the places in the built code that assume one level. The [level 1 definition](../definitions/animal-charades.md#the-level), the [game page](../games/animal-charades.md) and the movement study point to it, and the define line in Next ten became its build line.

**Ran:** a throwaway enumeration (a one-line node script, not committed) over every target, other animal and other action: 180 deals, each with exactly one card matching both clues and two matching one. `node scripts/check-links.mjs`, `git diff --check`, and the game-docs, docs-map, ready and verification unit tests.

**Not run:** typecheck, the full unit suite, build and browser suites: docs only, nothing to run them on.
