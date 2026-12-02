# 2026-12-02 — Refill Next ten from the studies' hand-offs to game dives

**Changed:** Next ten held two eligible lines (Define Night Safari, Define Material Match); the Water Commissioner definition and Observatory Files level 5 are claimed by open pull requests. The game dives' build-slice lists are built or gated, so this pass took three settled hand-offs that the subject studies passed to a game dive but no dive had queued: Photo Safari *Outside the frame* (media literacy ML5), Monster Munch *Lunch boxes* (number structure NS2, home settled by the study's lean 4) and Frog Hop *Two frogs* (number structure NS3), as Next ten lines 1339–1359. ML5's second half, Photo Safari *Pasted in*, went under Queued after *Outside the frame*.
**Checked:** none of the four is built (`LEVELS` and the level tables on `origin/main`: Photo Safari 1–17, Monster Munch 1–13, Frog Hop 1–20) or claimed by an open pull request or a branch with a commit in the last day.
**Skipped:** the gated dive lines (decisions, person or device checks, reviewers, the rework) and Wave Ribbon's later levels (no study names them yet).
**Ran:** `node scripts/ready.mjs`, `node scripts/check-links.mjs` and `git diff --check`.
**Not run:** typecheck, unit tests, build, browser and offline checks (docs only; no game changed).
