# Tide Tables, level 3: the falling tide

**Built:** level 3 (grown-up), extending [levels 1–2](tide-tables.md). Same harbor, same table, same tap-a-job-then-a-time interaction.

## What changes

Six time rows two hours apart instead of four, and a fourth job: the **shell walk**, which needs a **falling tide**: the water at its time is lower than at the time before it. The first row has no earlier height, so it never counts as falling. The picnic now has to fit **between** two jobs: after the toy-boat float and before the shell walk. The sketch (at most 1.5 m) and the boat (at least 3.0 m) keep their kinds of rule.

The new reading is a comparison between neighbouring rows, not against a fixed number, and the order rule ties three jobs together. On board A the highest water (11:00, 4.0 m) is the tempting boat time, but it leaves no picnic time before the only free falling row, so the player has to move the boat to 09:00.

| Board | Times and heights (m), in row order | Falling rows | Fitting plans (sketch, boat, picnic, shells), by row from 0 |
| --- | --- | --- | --- |
| 3A | 07:00 1.8 · 09:00 3.4 · 11:00 4.0 · 13:00 2.6 · 15:00 1.2 · 17:00 2.2 | 13:00, 15:00 | (4, 1, 2, 3) |
| 3B | 07:30 1.2 · 09:30 2.4 · 11:30 3.8 · 13:30 3.0 · 15:30 1.6 · 17:30 2.6 | 13:30, 15:30 | (0, 2, 3, 4) |
| 3C | 07:00 3.6 · 09:00 2.8 · 11:00 1.4 · 13:00 2.0 · 15:00 3.2 · 17:00 2.4 | 09:00, 11:00, 17:00 | (2, 0, 1, 5), (2, 0, 3, 5), (2, 0, 4, 5) |

The seeded RNG picks one of the three boards per round.

## Check, misses and hints

Check tests, in order: every job placed (free reminder), the sketch's height, the boat's height, the shell walk's falling tide, the picnic after the boat, the picnic before the shells. The first unmet rule is explained with the numbers on screen, for example "At 17:00 the water is 2.2 metres. It was 1.2 metres before, so the tide is not falling", or for the first row "07:00 is the first time, with no earlier height". Misses, the hint after two misses and Help work as on levels 1–2 (one miss per distinct wrong full draft; a hint points at the fitting plan that keeps the most current placements). A test follows hints from all 1,045 partial and full drafts on each board to a fitting plan.

## Layout

Upright: the six rows are 66 units tall at a pitch of 70, the four job cards sit in one row (170 wide, 100 tall), and Undo, Help and Check (80 tall) clear the caption bubble on the 390 × 625 phone. Sideways: the jobs sit two by two on the left above the caption bubble, and the actions go under the table on the right. Every target is at least 66 units (grown-up floor 64).

## Voice

The new lines use the `tideshells.` prefix (instruction, shell walk card, picnic card, two shell misses, the until-miss and two hints). The three slot-free lines (instruction, shell walk card, picnic card) have Kokoro clips since 2026-12-08 ([PR #3006](https://github.com/rjdunlap/neo/pull/3006)); the slotted ones stay on device speech.
