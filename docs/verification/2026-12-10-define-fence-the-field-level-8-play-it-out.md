# 2026-12-10 — Define Fence the Field level 8, Play it out (PR #3149)

**Changed:** Defined Fence the Field level 8, *Play it out* ([definition](../definitions/fence-the-field-play-it-out.md)), from Next ten line 4890 (docs only): one whole game from an empty field, with the pet laying first. Rails are judged only from 15 open rails, where the built solver is fast. The pet sometimes slips and takes a whole run instead of leaving two, and the round completes on any finish. Scratch probes against `logic.ts` on `origin/main` found the following:
- A full solve of the empty field takes 8.8 s; the first player gets 3 of 9 plots.
- Cold solves at 15 open rails take at most 44 ms over 15 sampled positions, and at most 90 ms over 300 whole-game crossings; they reach 455 ms at 18 open.
- The safe rails always run out at 10–14 open.
- At 16–17 open, "safe" and "sound" disagree more often than not.
- With the pet laying first, she ends on five or more plots in 290 of 300 rounds when she plays sound rails, and in 106 of 300 when she plays loosely. With her laying first, the counts are 24 and 8.
- After each of 199 slips, every rail the pet could lay next was a give.

Incidental: the roadmap and strategy-games rows still said level 7 was queued to build; it was built 2026-12-08 (PR #2979).
**Ran:** the scratch probes (not committed), `node scripts/check-links.mjs` and `git diff --check`.
**Not run:** code checks (docs only).
