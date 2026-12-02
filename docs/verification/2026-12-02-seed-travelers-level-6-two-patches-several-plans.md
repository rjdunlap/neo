# 2026-12-02 — Seed Travelers level 6, Two patches, several plans (PR #2660)

**Changed:** `seed-travelers` level 6 (school 3–6): two frozen maps of two stops and two patches; she taps each asked-for seed's trail place by place, Go runs every planned seed leg by leg, a seed crosses a path only with its own helper, and any working plan wins. Rules in `plan.ts`, scene in `plan-scene.ts`, art in `art.ts`, `seedplan.*` lines on device speech, three how-to steps.

**Ran:** `npm run typecheck`, `npm run lint`, `npm run format:check`; vitest on the game (`logic`, `plan`, `upright`), barrels, game-docs, registry and how-to tests (265 passed, 1 skipped); `BROWSER_SUITE=seeds` (levels 1, 3, 4, 5 unchanged; level 6 upright 390 × 844: a not-joined tap, a run where the garden seed stays, an undo hint asked twice and counted once, then the hint to the end, saved 0 misses and 1 hint) and its upright screenshot `seed-travelers-6-upright.png` (local, not committed); `BROWSER_SUITE=fingerdemo FINGER_ONLY=seed-travelers FINGER_LEVELS=6` (finished in 33.7 s); `npm run build`.

**Not run:** the full `npm test` (left to PR CI); Kokoro clips for `seedplan.*` (device speech until a Better voice item renders them).
