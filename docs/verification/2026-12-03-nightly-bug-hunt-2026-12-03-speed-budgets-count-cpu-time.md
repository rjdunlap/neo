# 2026-12-03 — Nightly bug hunt 2026-12-03: speed budgets count CPU time

**Changed:** speed budgets in 12 rule-test files time with `cpuNow()` (process CPU time, `src/test-support/cpu-time.ts`) instead of wall time; findings in [the bug hunt](../reviews/BUGHUNT-2026-12-03.md).
**Ran:** typecheck, eslint and prettier on the touched files; the 12 test files (424 tests) pass; secret-code level 11 under four busy-loops per core fails its 250 ms budget on wall time (439 ms) and passes it on CPU time. On `origin/main` `f2dd6bc47`: filtered play suites and `fingerdemo` for the 20 games and levels merged in the last day at 390 × 844 (all pass), `discovery` with `DISCOVERY_ONLY=mix` and `my-mix`, build and `test:offline` (pass).
**Not run:** the full `npm test` after the change (CI runs it); `world`.
