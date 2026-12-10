# 2026-12-10 — Define Key It Out level 6, Read the entry (PR #3151)

**Changed:** Defined Key It Out school level 6, *Read the entry* ([definition](../definitions/key-it-out-prose-entry.md)), from Next ten line 4920 (docs only): the key's last question, which always ends in two names, is printed as a written entry ("Both have fanned tails. Dabbin: the one with a crest. Fennow: the other one."), so the fit rule, faults and hints are unchanged and 26 new voice lines are needed. A scratch probe of the current `logic.ts` generator over seeds 1–20,000 found that level 5's filter kept every board, the last printed question always ended in two names, the entry asked a part not on its path on 15,466, a shared lead existed on 18,494, and both held on 14,418 (about 1.4 draws per kept board). Added the build line to Next ten.

Incidental: the roadmap's informational-reading row, the study's progress line and the docs map's Key It Out row did not mention school level 5, built 2026-12-10 (PR #3109).
**Ran:** the scratch probe (not committed), `node scripts/check-links.mjs` and `git diff --check`.
**Not run:** code checks (docs only).
