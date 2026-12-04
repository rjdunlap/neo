# 2026-12-04 — Word Stack level 4 grown-up rung

**Changed:** `word-stack` level 4 (grown-up): two gaps share one twelve-letter rack, with the uncross and crossed voice lines, `solveAll` hints and a 104-unit grown-up thumbs entry. Claimed the READY line `1779` (it came from unmerged refill PR #2705) and removed it with `git rm`.
**Ran:** `npm run typecheck`; `npx vitest run src/games/word-stack` (111 pass) and the grown-up thumbs test; `BROWSER_SUITE=wordstack` PASS, now also playing level 4 on a 390×844 phone (the trap, the back arrow, then both frogs across with no miss or hint). Full `npm test` was running separately and is not reported here.
**Not run:** build (no shared files or assets changed), offline, other browser suites, `fingerdemo` for level 4.
