# 2026-11-29 — Quick Tricks and Sink or Float upright (PR #2490)

**Changed:** G6 finished upright play for both games. Quick Tricks keeps the first show's progress on rotation and cancellation remains free. Sink or Float fits the clay, raft, salt and boat experiments, with corrected ghost-finger tap points and rotation updates for clay, the raft weight marker, salt pieces and boat hulls.
**Ran:** At `9cf433319`, typecheck, 578 focused rule, layout and registry tests, scoped ESLint and diff check passed. Game-doc generation and Markdown links also passed. At `http://127.0.0.1:5249/`, `BROWSER_SUITE=uprightgames PHONE_BAND=school` passed at 390 × 844 for `PHONE_ONLY=quick-tricks PHONE_LEVELS=7` (9 touches) and `PHONE_ONLY=sink-float PHONE_LEVELS=7,8,10,11` (2, 11, 13 and 28 touches). Each round saved one sticker. Reviewed active portrait screenshots. A 390 × 625 captioned Chromium probe checked that a partial leaf survived rotation both ways, the bridge controls cleared the caption, and the shaker and settled eggs survived rotation.

After integrating the Family play route change (PR #2489), typecheck, 601 focused tests (one skipped), Markdown links and diff checks passed. The integrated route change is specific to Family play, so the portrait replays above cover the same game and touch code.

**Not run:** A separate local full build, broader browser suites and offline checks.
