# 2026-12-10 — Refill Next ten with two definition lines, midday

**Changed:** at 12:15 UTC Next ten held no eligible line: Fossil Dig 3 and Sorting Machine 6 clips are claimed by open pull requests (#3111, #3112), and Crossword couch's top button, Trackway Tales 4 clips, Key It Out 5 clip and Draw a Ramp 4 share a game with a commit in the last day. Queued held nothing eligible. Added two docs-only definition lines (`4660`–`4670`): Species Comeback level 5 *Two release sites* and Lost Layers level 4 *A thick plain piece*, both named as later cases in their definitions.
**Checked:** neither is built (`LEVELS` on `origin/main`: Species Comeback grown-up 1–4, Lost Layers 1–3), claimed by an open pull request or a remote branch, or has a commit to its game in the last 24 hours apart from repo-wide sweeps. Outcrop Detective's erosion and fault cases were skipped: they wait on the study's model reviewer.
**Ran:** `node scripts/ready.mjs`, `node scripts/check-links.mjs` and `git diff --check`.
**Not run:** typecheck, unit tests, build, browser and offline checks (docs only; no game changed).
