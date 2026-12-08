# Tide Tables

<!-- generated: from src/games/tide-tables; edit the text below the end mark (npm run game-docs) -->

**ID:** `tide-tables` · **Land:** Lantern Lake · **Ages:** grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** reading a table, comparing measurements, planning with constraints

| Band | Levels, easiest first |
| --- | --- |
| grown-up | 1–5 |

| Level | Plays like |
| --- | --- |
| 1 | Find a time: fit three jobs to the tide heights. |
| 2 | Make room: fit the heights and the order of jobs. |
| 3 | Falling tide: six times, four jobs; a shell walk on a falling tide and a picnic between two jobs. |
| 4 | Two harbors: compare Gull Point and Reed Bay across the same four times. |
| 5 | Last week's plan: fix it for today's later tide by changing as few jobs as possible. |

<!-- end generated -->

**Starts as:** read four tide heights and tap a time for each of three harbor jobs.

**Grows into:** make room for a picnic that needs to happen before the sketch or after the boat float; at level 3, six times and a shell walk on a falling tide, with the picnic between the boat and the shells ([level 3 definition](../definitions/tide-tables-3.md)); at level 4, compare two harbors (**Gull Point** and **Reed Bay**) across the same four times ([level 4 definition](../definitions/tide-tables-4.md)); at level 5, *Last week's plan*, last week's plan starts on the board beside a Last week and a Today column, and she fixes it for today's later tide by changing as few jobs as possible ([level 5 definition](../definitions/tide-tables-5.md)).

## Design notes

The fictional harbor has two boards per level (three at level 3). Each time fits one job. Tapping a time with a job selected places it there and lifts any occupant. Undo restores the whole previous draft (and chosen harbor at level 4). Tapping a time without a selection reads its height and selects any job already there.

Check accepts every fitting schedule and replays its jobs in time order for one sticker. A partial draft gets a reminder. Each distinct invalid full draft (including the chosen harbor at level 4) counts once, with feedback on the first unmet condition and a no-plan nudge when the chosen harbor cannot fit any schedule. Help and the glow after two misses point to the fitting harbor first when needed, then to one move toward the schedule that keeps the most current placements. The same hint can replay until the draft changes. [Definition](../definitions/tide-tables.md)

Level 5 keeps level 4's two-column table, with short Last week and Today headers in place of the harbor buttons (not tappable; a torn-calendar icon marks the softer Last week column, and the crayon frame stays on Today). The round starts from last week's plan, so Undo goes back to it at most. Each job card shows its current time, last week's time small under it and an outlined "moved" tag when the job left last week's row; a counter between the table and the cards reads "Changed: n of 2" (a job lifted to the tray is not yet counted). Check tests today's tide in level 2's order, then the changes: a fitting plan that moves all three jobs is a counted miss, and checking last week's plan unchanged is a miss explained with today's and last week's heights. Help and the glow aim at the one two-change plan (`weekSolutions`), and the ghost finger makes the two moves, then taps Check.
