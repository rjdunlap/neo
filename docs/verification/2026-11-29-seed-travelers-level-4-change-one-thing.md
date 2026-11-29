# 2026-11-29 — Seed Travelers level 4, Change one thing (PR #2421)

**Changed:** `seed-travelers` level 4 *Change one thing* (two test tables, three test cards, the looking glass claim; pre-K window 2–4, school window 3–4). Voice ids `seedtest.*` (device speech); upright the stack sits in the middle of tall phone views; at most one hint counted per round.
**Ran:** `tsc`; `eslint`; vitest on `src/games/seed-travelers`, `src/content` and `src/games/registry` (498 passed); the `scripts/voice-clips` tests; `BROWSER_SUITE=seeds` extended to level 4 (passed: both-changed test, one unsupported claim, requested hint, fair test, saved 1 miss and 1 hint); phone screenshots at 390×844 looked at (kept in project files, not in the repo).
**Not run:** `npm run build` (left to PR CI); the full suite.

**Added when the PR was finished (2026-11-29):** after merging `origin/main`, `BROWSER_SUITE=fingerdemo FINGER_ONLY=seed-travelers FINGER_LEVELS=4` passed (the ghost finger finished level 4 at pre-K in 8.4 s), and typecheck, format, lint and the game, content and registry vitest files (499 passed) passed again.
