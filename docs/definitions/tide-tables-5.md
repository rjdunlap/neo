# Tide Tables, level 5: last week's plan

**Defined** 2026-12-08 (READY line 3179, docs only, branch `claude/nightly-define-tide-tables-5`, [PR #2991](https://github.com/rjdunlap/neo/pull/2991)), from the [levels 1–2 definition](tide-tables.md#build-checks)'s later proposals ("comparing tidal patterns and minimizing changes"). Built 2026-12-08 ([PR #3001](https://github.com/rjdunlap/neo/pull/3001)); the slot-free `tideweek.start` and `tideweek.miss.changes` got their Kokoro clips 2026-12-08 ([PR #3006](https://github.com/rjdunlap/neo/pull/3006)), and the slotted lines stay on device speech. Same harbor, same three jobs and same tap-a-job-then-a-time interaction as [levels 1–2](tide-tables.md); level 3 is [the falling tide](tide-tables-3.md) and level 4 is [two harbors](tide-tables-4.md).

## What changes

The round starts with a **full plan already on the board**: last week's plan, which fitted last week's tide. The table shows two height columns for the same four times, **Last week** (soft, read-only) and **Today**. The tide comes about 50 minutes later each day, so a week later the highs and lows sit at different times, and last week's plan breaks today. The keeper has already told the friends the plan, so the job is to **fix it with as few changes as possible**. The instruction says how few: "Last week's plan does not fit today's tide. Fix it by moving two jobs."

The new idea is the smallest repair. Any fitting plan is not enough: on each board one fitting plan changes exactly two jobs, and at least one other fitting plan changes all three. Each board also has a tempting one-job fix (move the failing job to the free time) that does not fit, so the player has to see that two jobs trade places or one job pushes another along.

Use stable level ID 5 in the `grownup` band (`LEVELS.grownup.max` becomes 5). Levels 1–4 stay byte-identical. The seeded RNG picks one of the two boards per round.

## The boards

Heights are tenths of a metre in the rule data, comparisons exact and inclusive, as on levels 1–2. The boat needs at least 3.0 m. Each column is a sampled tide curve (mean 2.0 m, 1.2 m swing, 12.42-hour period) with today's curve 7 × 50 minutes later than last week's, rounded to 0.2 m; both are authored puzzle data for a made-up harbor. Plans are rows from 0 for (sketch, boat, picnic).

| Board | Times | Last week (m) | Today (m) | Conditions | Last week's plan | Today it fails on | Fitting plans today, with jobs changed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 5A | 07:00 · 11:00 · 15:00 · 19:00 | 1.0 · 1.8 · 3.2 · 1.2 | 3.0 · 2.0 · 1.0 · 3.0 | Sketch at most 1.5 m. Picnic strictly before the sketch. | (3, 2, 0) | the sketch: 19:00 is 3.0 m | **(2, 3, 0): two**; (2, 0, 1) and (2, 3, 1): three |
| 5B | 07:30 · 11:30 · 15:30 · 19:30 | 1.8 · 3.2 · 1.2 · 1.6 | 1.8 · 1.0 · 3.0 · 2.2 | Sketch at most 2.0 m. Picnic strictly after the boat. | (0, 1, 2) | the boat: 11:30 is 1.0 m | **(0, 2, 3): two**; (1, 2, 3): three |

What the fix looks like, in words the keeper can say:

- **5A:** the sketch and the boat swap. The sketch moves to 15:00 (1.0 m) and the boat to 19:00 (3.0 m); the picnic stays at 07:00, still before the sketch. Moving the sketch to the free 11:00 alone fails (2.0 m is too deep).
- **5B:** the boat moves to 15:30 (3.0 m), which lifts the picnic, and the picnic goes to 19:30, the only time after the boat. The sketch stays at 07:30. Moving the boat to the free 19:30 alone fails (2.2 m is too shallow).

A scratch enumeration of the rules above (Python, mirroring `check` in `logic.ts`) gave these verdicts on today's column for the 24 complete drafts:

| Board | sketch | boat | order | fits, two changes | fits, three changes |
| --- | --- | --- | --- | --- | --- |
| 5A | 18 | 2 | 1 | 1 | 2 |
| 5B | 12 | 8 | 2 | 1 | 1 |

On both boards last week's plan fits last week's column, the fewest taps from it to the two-change plan is 2 (a breadth-first search over `place`), and following the hint from each of the 73 drafts reaches that plan in at most 3 steps, each adding a match.

## Revision, feedback and credit

A **changed** job is one whose time differs from last week's plan. Each job card shows last week's time small under its current time, and a changed card gets a crayon "moved" tag (text and outline, not colour alone). A counter under the table reads "Changed: 1 of 2". Placing a job back on last week's row unchanges it. Rows, cards, Undo (back to last week's plan at most), previews and the free partial-board reminder work as on levels 1–2; a lifted card in the tray counts as not yet placed.

Check on a complete board tests today's column in the level 2 order (sketch height, boat height, picnic order), then the changes. A plan that fits but changes three jobs is a counted miss, explained with the count: "This fits today's tide, but it changes all three jobs. The friends already know last week's plan. Two changes are enough." One miss per distinct wrong complete plan, as before; checking last week's plan unchanged is a miss explained with today's height ("At seven o'clock tonight the water is 3.0 metres now. Last week it was 1.2.").

The hint (after the second counted miss, or Help) aims at the one two-change plan and points to the first job that differs, as `hintFor` does with that single plan; each step adds a match, so following hints always finishes. Replay the jobs in time order and finish through the normal shell with misses and hints, one sticker.

## Play and presentation

Reuse level 4's two-column table: the same four rows 66 tall at a pitch of 70 upright, with the column headers **Last week** and **Today** in place of the harbor buttons (not tappable; 40 tall instead of 80, so it fits wherever level 4 fits). The Last week column is softer, with a small torn-calendar icon in the paper cut-out style; the Today column has the thick crayon frame. Sideways, the table sits on the right as on level 4. The counter sits between the table and the job cards. Every target stays at least 64 units, and the build's upright test adds the counter and headers to the layout case.

For voice, add lines under a new `tideweek.` prefix: the instruction, the row readout with both heights ("Eleven o'clock. Last week 1.8 metres, today 2.0."), the changes miss, the unchanged-plan miss and the hint lead-in. Slot every new line, since the clips test flags unslotted ones, and add a voice-pass line so the Kokoro clips are rendered on the Mac. The ghost finger makes the two moves, then taps Check. One how-to card shows a swap; the instruction names the two columns.

For co-play, one person reads last week's column and the other today's, and they agree which jobs must change before touching a card. Off-screen, take last week's calendar, cross out what no longer fits this week, and move as few things as possible.

## Build checks

- Run typecheck and unit tests: both boards' last-week fit, today's verdict counts and fitting plans by changes (above), the changes count after moves, lifts and Undo, the three-change miss, distinct-miss counting, hint completion from all 73 drafts per board, and levels 1–4 unchanged (their existing tests untouched).
- Extend the upright layout test with the headers and counter at every upright view, the short 390 × 625 phone with captions and sideways.
- Take one 390 × 844 phone screenshot of each board and run the grown-up ghost finger at level 5. A filtered `tidetables` browser case is optional if the unit tests cover the rules.

## Source check

NOAA's [Frequency of Tides: the lunar day](https://oceanservice.noaa.gov/education/tutorial_tides/tides05_lunarday.html) says a lunar day is 24 hours and 50 minutes and that coasts get two highs and two lows in that time, so by the clock each day's tides come about 50 minutes later (the 7 × 50 minutes used above); its [tidal cycles page](https://oceanservice.noaa.gov/education/tutorial_tides/tides07_cycles.html) describes the semidiurnal pattern of two highs and two lows a day. The two columns here are a simple sampled curve for a made-up harbor, not a prediction, and real-shore advice stays behind the oceans study's reviewer gate.
