# Tide Tables

<!-- generated: from src/games/tide-tables; edit the text below the end mark (npm run game-docs) -->

**ID:** `tide-tables` · **Land:** Lantern Lake · **Ages:** grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** reading a table, comparing measurements, planning with constraints

| Band | Levels, easiest first |
| --- | --- |
| grown-up | 1–4 |

| Level | Plays like |
| --- | --- |
| 1 | Find a time: fit three jobs to the tide heights. |
| 2 | Make room: fit the heights and the order of jobs. |
| 3 | Falling tide: six times, four jobs; a shell walk on a falling tide and a picnic between two jobs. |
| 4 | Two harbors: compare Gull Point and Reed Bay across the same four times. |

<!-- end generated -->

**Starts as:** read four tide heights and tap a time for each of three harbor jobs.

**Grows into:** make room for a picnic that needs to happen before the sketch or after the boat float; at level 3, six times and a shell walk on a falling tide, with the picnic between the boat and the shells ([level 3 definition](../definitions/tide-tables-3.md)); at level 4, compare two harbors (**Gull Point** and **Reed Bay**) across the same four times ([level 4 definition](../definitions/tide-tables-4.md)); level 5, *Last week's plan*, is defined, not built: fix last week's plan for today's later tide with as few changes as possible ([level 5 definition](../definitions/tide-tables-5.md)).

## Design notes

The fictional harbor has two boards per level (three at level 3). Each time fits one job. Tapping a time with a job selected places it there and lifts any occupant. Undo restores the whole previous draft (and chosen harbor at level 4). Tapping a time without a selection reads its height and selects any job already there.

Check accepts every fitting schedule and replays its jobs in time order for one sticker. A partial draft gets a reminder. Each distinct invalid full draft (including the chosen harbor at level 4) counts once, with feedback on the first unmet condition and a no-plan nudge when the chosen harbor cannot fit any schedule. Help and the glow after two misses point to the fitting harbor first when needed, then to one move toward the schedule that keeps the most current placements. The same hint can replay until the draft changes. [Definition](../definitions/tide-tables.md)
