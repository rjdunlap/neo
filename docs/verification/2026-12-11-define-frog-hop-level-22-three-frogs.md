# 2026-12-11 — Define Frog Hop level 22, Three frogs (PR #3179)

**Changed:** defined `frog-hop` level 22, *Three frogs* (`docs/definitions/frog-hop-three-frogs.md`, new; school order 3–15, 21, 22; grown-up 13, 14, 15, 20, 21, 22): three frogs on level 21's 0–24 path, the first pad all three land on; nine triples from one rule (sizes 2–8, meeting at most 24, two meet sooner, not the biggest hop's first landing), counted by a throwaway script; five questions (2, 3, 4 watched then predicted, a meet-on-12 triple, 2, 4, 5, a meet-on-24 triple; 10 triple orders); `'two'` misses name the frog that hops over; new unrendered `hopthree` voice prefix. Build line 5135; Two frogs' *Left for later* and the Frog Hop dive point to it.
**Ran:** `node scripts/check-links.mjs`, `git diff --check`, `npx vitest run scripts/ready.test.mjs`.
**Not run:** code checks (docs only).
