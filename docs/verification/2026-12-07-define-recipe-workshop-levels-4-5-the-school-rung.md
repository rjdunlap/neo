# 2026-12-07 — Define Recipe Workshop levels 4–5, the school rung (PR #2895)

**Changed:** Defined Recipe Workshop levels 4, *Mend the bowl*, and 5, *Same ingredients, different result* ([definition](../definitions/recipe-workshop-school.md)), opening `school: 3–5`, and queued them as two build lines. Scratch probes ran the built `src/games/recipe-workshop/logic.ts` under `node --experimental-strip-types`: a breadth-first search (add, mix, topper, Undo) gave each level-4 case's fewest repair (3, 2, 2, 5, 6) and confirmed level 3's `hintFor` walk reaches a passing bowl from each; with three pots, 359 bowl states are reachable in up to five actions, and 18 sequences make the stirred bowl, 2 the striped one and 4 the half-and-half one.
**Ran:** Links (`node scripts/check-links.mjs`), `git diff --check`, `npx prettier --check` on the changed Markdown, and `npx vitest run scripts/ready.test.mjs scripts/verification.test.mjs scripts/docs-map.test.mjs`.
**Not run:** Code checks (docs only).
