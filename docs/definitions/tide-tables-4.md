# Tide Tables, level 4: two harbors

**Defined** 2026-12-07 from the [levels 1–2 definition](tide-tables.md#build-checks)'s later proposals (comparing places). Built 2026-12-06 (PR #2873). Same three jobs, same tap-a-job-then-a-time interaction as [levels 1–2](tide-tables.md); level 3 is [the falling tide](tide-tables-3.md).

## What changes

The keeper's helper can spend the day at one of two fictional harbors, **Gull Point** or **Reed Bay**, reached by one boat ride in the morning. The table keeps the same four times but shows **two height columns**, one per harbor, side by side. Two harbor buttons sit above the columns. The plan is a harbor plus a time for each of the three jobs (rock-pool sketch, toy-boat float, terrace picnic), and every job happens at the chosen harbor.

The new reading is a comparison between places: the same times, different water. On each board exactly one harbor can fit all three jobs, and it fits them one way only. The other harbor looks tempting (the deepest water, or the lowest) but its low and high water come in the wrong order for the picnic rule. This is the level 2 conflict seen across two tables at once, and the comparison is the point: the player reads why one place fails and the other works.

Use stable level ID 4 in the `grownup` band (`LEVELS.grownup.max` becomes 4). Levels 1–3 stay byte-identical. The seeded RNG picks one of the two boards per round. Every round starts with Gull Point chosen, so on 4A the player has to switch and on 4B has to resist switching to Reed Bay's deep water.

## The boards

Heights are tenths of a metre in the rule data, comparisons exact and inclusive, as on levels 1–2. The boat needs at least 3.0 m everywhere.

| Board | Times | Gull Point (m) | Reed Bay (m) | Conditions | Fitting plans (sketch, boat, picnic), by row from 0 |
| --- | --- | --- | --- | --- | --- |
| 4A | 07:00 · 11:00 · 15:00 · 19:00 | 0.8 · 3.4 · 4.2 · 2.0 | 2.0 · 0.6 · 2.4 · 3.6 | Sketch at most 1.0 m. Picnic strictly before the sketch. | Gull Point: none. Reed Bay: (1, 3, 0) only. |
| 4B | 07:30 · 11:30 · 15:30 · 19:30 | 1.4 · 2.2 · 3.4 · 1.8 | 1.0 · 2.6 · 2.8 · 3.4 | Sketch at most 1.5 m. Picnic strictly after the boat. | Gull Point: (0, 2, 3) only. Reed Bay: none. |

Why the wrong harbor fails, in words the keeper can say:

- **4A Gull Point:** the only water low enough for the sketch is at 07:00, the first time, so there is no time before it for the picnic. Reed Bay's low water comes later, at 11:00.
- **4B Reed Bay:** the only water deep enough for the boat is at 19:30, the last time, so there is no time after it for the picnic. Gull Point's deep water comes at 15:30.

A scratch enumeration with the real `check` and `solutions` from `logic.ts` gave these results. Of the 24 complete drafts per harbor, the verdicts are:

| Harbor | sketch | boat | order | ready |
| --- | --- | --- | --- | --- |
| 4A Gull Point | 18 | 2 | 4 | 0 |
| 4A Reed Bay | 18 | 4 | 1 | 1 |
| 4B Gull Point | 18 | 4 | 1 | 1 |
| 4B Reed Bay | 18 | 4 | 2 | 0 |

## Revision, feedback and credit

Tapping a harbor button chooses that harbor. The job placements stay on their rows, because the times are the same at both harbors. So "try the same plan at the other harbor" is one tap. Choosing a harbor is an edit that Undo restores, together with the draft. Tapping the chosen harbor again does nothing. Rows, cards, Undo, the free partial-board reminder and the one-miss-per-distinct-wrong-plan rule work as on levels 1–2. A distinct plan now includes its harbor: the same three times at Gull Point and at Reed Bay are two plans.

Check on a complete board reads the chosen harbor's column and tests the sketch's height, the boat's height and the picnic's order, as on level 2. The first failing rule is explained with that harbor's numbers, for example, "At Gull Point, seven o'clock is the only time low enough for the sketch. There is no time before it for the picnic." When the chosen harbor has no fitting plan at all, the explanation adds one line: "No plan fits at Gull Point today. Compare Reed Bay." The added line tells the player to look at the other harbor but does not give the plan.

The hint (after the second counted miss, or Help) works on the one fitting (harbor, plan) pair. If the chosen harbor is wrong, the hint highlights the other harbor's button and names why, for example "Reed Bay's low water comes later". Otherwise it points to the first job that differs, exactly as on levels 1–2. Each hint step adds a match (the harbor, then one more job), so following hints always finishes. A unit test walks hints from every state on both boards to the plan: 2 harbors × 73 drafts = 146 starting states per board. Replay at the chosen harbor and finish through the normal shell with misses and hints, one sticker.

## Play and presentation

Show the two harbor names over their height columns, each with a small distinct icon (a gull, a reed tuft) drawn in the paper cut-out style. The chosen column gets a thick crayon frame and a "Today" tag. The other column stays readable but softer. Choice never depends on colour alone. The job cards' condition text and the order icon are the same as on level 2.

Upright, use level 3's compact geometry: four rows 66 tall at a pitch of 70, with a header row of two harbor buttons 80 tall above them. Four rows plus the header take less height than level 3's six rows (4 × 70 + 80 + gap < 6 × 70), so it fits wherever level 3 fits on the 390 × 625 phone with captions. Each row is time, Gull Point height, Reed Bay height; the 584-wide row has room for three columns. Sideways, the harbor buttons sit above the table on the right, and the jobs and actions stay where levels 1–2 put them. Every target is at least 64 units, and the build's upright test adds the harbor buttons to the targets.

For voice, add lines under a new `tideharbors.` prefix: the instruction, the two harbor names when chosen ("Gull Point. Its heights are in the left column."), the row readout giving both heights, the no-plan nudge, the harbor hint and the two failing-harbor explanations. Slot every new line, because the clips test flags unslotted ones. Every line has a slot, so all of them stay on device speech; the `tideharbors` prefix is in the rendered list since 2026-12-08 ([PR #3006](https://github.com/rjdunlap/neo/pull/3006)), so a slot-free line added later gets a clip. The ghost finger taps the right harbor first, then follows the plan, then taps Check. A third how-to card is not needed; the instruction names the two columns.

For co-play, each person reads one harbor's column aloud and argues for their place. Off-screen, compare two days of a weather forecast and pick the day when an outdoor plan fits in the right order.

## Build checks

- Run typecheck and unit tests: the two boards' plan sets and verdict counts above, harbor switching that keeps placements, Undo across a harbor switch, distinct misses that count the harbor, hint completion from all 146 states per board, and levels 1–3 unchanged (their existing tests untouched).
- Extend the upright layout test with a four-row, three-job, two-harbor case at every upright view, the short phone and sideways.
- Take one 390 × 844 phone screenshot of each board, and run the grown-up ghost finger at level 4. A filtered `tidetables` browser case is optional if the unit tests cover the rules.

## Source check

NOAA's [tides and currents FAQ](https://tidesandcurrents.noaa.gov/faq.html) describes predictions for subordinate stations that apply time and height adjustments to a nearby reference station. It also says barrier islands can create different tidal conditions on their two sides. NOAA's [tidal cycles tutorial](https://oceanservice.noaa.gov/education/tutorial_tides/tides07_cycles.html) shows that tidal patterns vary from place to place. Both harbors and their tables here are authored puzzle data for made-up places, and real-shore advice stays behind the oceans study's reviewer gate.
