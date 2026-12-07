# 2026-12-03 — Refill Next ten with second grown-up rungs (evening)

**Changed:** at 20:15 UTC every Next ten line was taken (Galaxy stops #2675, Zoom Walk 1–3 #2680, Tangram Town 12 #2710, Bubble Cannon 1–3 #2711) or not a level slice (the `woods` suite's Animal Snack check), Queued held nothing eligible, and the earlier refills (#2705, #2719, #2720, #2725, lines 1779–1849) are still open. Three docs-only definition lines went in as 1859–1879, numbered after those so they do not collide: Orchard Rows level 11 *Side by side*, Measuring Post level 6 and Memory Desk level 5. Each game has a single grown-up level today (Orchard Rows 10, Measuring Post 5, Memory Desk 4), so each line asks for a second rung.

**Landed 2026-12-07 without two of its lines:** this refill stayed unmerged until then, and by that time Measuring Post level 6 and Memory Desk level 5 had been defined and built through other lines, so their files (1869, 1879) were dropped. Only the Orchard Rows line landed, already turned into its build line by the definition (#2732).

**Checked:** every dive's and study's *Build slices* list for lines not marked built, sketched, gated or waiting on a decision (none left that are unbuilt and unclaimed), the game pages' level tables on `origin/main` for games with one grown-up level, and each candidate against the open pull requests, the remote branches and the last day of commits to `src/games/`. Paint Mixer, Meadow Pens and Drift Cards also have one grown-up level and are left for a later refill.

**Ran:** `node scripts/ready.mjs`, `node scripts/check-links.mjs`, `git diff --check`, `npx vitest run scripts/ready.test.mjs scripts/verification.test.mjs scripts/docs-map.test.mjs`.

**Not run:** typecheck, unit tests, build, browser and offline checks (docs only; no game changed).
