# Memory Desk, level 5: Old pictures (definition)

**Defined:** 2026-12-04, grown-up band, docs only. Level 5 is the second grown-up rung, after [level 4](memory-desk-4.md) *Picture hatches*. The build makes the `grownup` range 4–5. Being built on branch `claude/memory-desk-old-pictures` (claimed 2026-12-04); its build line is in [Next ten](../ready/next/1899-memory-desk-level-5-old-pictures.md).

## Why this rung

At level 4 a grown-up sets one hatch per kind of picture from a sign row that shows the window after some of six steps. Most shown cells hold the picture that has just arrived, or the one before it, so she can read each cell from its own step and its neighbour. Level 5 makes her read further back: the queue is eight steps, the sign shows the window after only two or three of them, and at least one shown cell holds an **old picture**, one that went into the drawer three or more steps earlier (or the starting picture, still there after three or more steps). To explain that cell she has to account for every arrival in between: each of them had a shut hatch.

That is the step from "what did this step do" to "what has the desk kept, and why has nothing replaced it", which is the state idea the [how-computers-work study](../deep-dives/subjects/how-computers-work.md#picture-bytes-and-memory-desk-bounded-follow-ups) asks the later cases to reach. The Parcel Programs line in the [levels 1–3 definition](memory-desk.md) still holds: she sets hatches on one desk and never arranges commands.

## What you do

- **Eight** pictures arrive in a row along the top (level 4: six). Under each is its cell of the yellow sign row (what the window must show after that step, or a question mark) and her own trace cell, filled as she runs.
- Below are **four picture hatches**, one per kind, in the order the kinds first arrive, as at level 4. The drawer starts with a fifth picture that never arrives, and all four hatches start shut.
- Step, Slow, Undo and the tick work as at levels 2–4. The tick runs all eight steps and passes when every shown cell of the sign row matches her window. Two briefs a round.
- An old picture's sign cell carries a small paper **clock** sticker in its corner (drawn, not a word), so the card can point at it: "This picture has been in the drawer a while." The sticker is a reading aid only; it never says which hatches are shut.

## The briefs

A new `oldBrief(rng)` beside `pictureBrief`, sharing its row search (lift the shared part into one helper rather than copying it). It draws:

1. Four kinds and a fifth starting picture from the six tokens.
2. Eight arrivals built one at a time, each a kind other than the one before (no repeat in a row, since a repeat could never change the window), drawn again unless every kind arrives at least once. Build the queue step by step rather than shuffle-and-reject: the probe below lost 85% of shuffled draws to repeats.
3. A hidden setting that opens **one or two** kinds. (Three open never produced a fair row in the probe, so drawing them only wastes tries.)
4. The fewest shown cells, **two or three**, always including the last, for which exactly one of the sixteen settings matches, with level 4's filters (no single shown cell settles the row on its own; neither all-shut nor all-open meets it) and one new one: **at least one shown cell is an old picture** (its picture was written three or more steps before that cell, or it is the starting picture after three or more steps).

The two briefs of a round start from different pictures, as at level 4.

**Probe (2026-12-04, not committed).** A scratch vitest over seeds 1–4000 with these rules, using `run`, `meetsRow` and `allSettings` from `logic.ts` unchanged: 704 fair briefs (18%), 2,603 draws with no fair row and 693 queues missing a kind, so a round needs about ten draws, all cheap. Of the fair briefs, 504 show two cells and 200 show three; 400 open one kind and 304 two; in 124 the last cell is itself the old picture. Tried and rejected: **three kinds** (what the refill line suggested) gave fair rows in only 6–12% of draws and every one opened exactly one kind, so the only answers were three single hatches: too thin for a grown-up rung. An old-picture threshold of **four** steps cut fair briefs to 8% and mostly to one open kind; three is the rung.

## Misses and help

As at level 4:

- An untouched Check is a nudge, not a miss.
- A failed Check is one miss. Her trace row stops after the first step that differs from a shown sign cell, and the desk says which step, never which hatch. The same setting checked again plays again and is not a second miss.
- Every second miss glows the hatch nearest an answer (`helpFor`, one hint). Help runs slowly to the first step that goes through that hatch, then sets it.

One addition for the old picture: when the first differing step is an old-picture cell, the fail line names the step and the picture ("After step 7, the window should still show the shell"), so she knows to look back along the steps since the shell went in. The line takes the step number and the picture name as slots.

## Screen

The level 4 layout with eight columns, `pictureLayout(8, 4, v)`, already fits. Measured with the current function: upright on a 390 × 844 phone the step cards are 88 units (34 CSS pixels, against level 4's 41) and run from x 34 to 990 of the 1024-unit view; on the wide phone and in landscape the row stays at full size (84 units) inside the view. Cards and sign cells are pictures to read, not targets; the hatches (116 units, 147 upright on the phone) and buttons do not change, so the smallest target is still the 69.7 CSS-pixel button from the [thumb table](phone-portrait.md). The build extends the layout test in `logic.test.ts` to eight steps at the same seven views, including the top-left corner (the pause button and the pet) staying clear in landscape, where the eight-column row starts at x 38; if that corner fails, close the row's gap from 118 to 108 units rather than shrinking the cards.

## Words

New lines under a new `md5.` prefix, which is not a rendered-clip prefix in `scripts/voice-clips/clips.mjs` (`md` is; `md4` and `md5` are not), so they stay on device speech and need no render:

- `md5.instruct`: eight pictures, four hatches, and some windows on the sign are pictures kept from long ago.
- `md5.next`, `md5.untouched`, `md5.check-pass`, `md5.done`: as level 4's, with "eight" where it says six.
- `md5.check-fail` (slot `{n}`): as level 4's.
- `md5.check-old` (slots `{n}` and `{thing}`): "After step {n}, the window should still show the {thing}."

Glow and Help reuse `md.glow`, `md.help.*`, `md.open` and `md.shut`. The how-to card gets a level 5 step (find the clock on the sign, then follow the steps back to when that picture went in), finish ("The window row matches the sign row, twice.") and note. `describeLevel(5)` is "Old pictures". The ghost finger sets the `helpFor` hatches and checks, as at level 4.

## Checks for the build

New levels on an existing interaction: `npm run typecheck`, `logic.test.ts` ("level 5, old pictures": 600 briefs with one answer each, two or three shown cells always including the last, at least one old picture, no repeat in a row, every kind arriving, one or two kinds open, Help converging, and the layout at eight steps and seven views), `grownup-thumbs`, `MEMORY_DESK_LEVELS=5 BROWSER_SUITE=memorydesk` on a 390 × 844 touch phone, `fingerdemo` at level 5, and one 390 × 844 screenshot at deviceScaleFactor 2 in `docs/screenshots/memory-desk-5/`.

## Open decisions

None block the build. The defaults: the clock sticker is drawn (an alternative is no marker at all, leaving the old cell to be found); the threshold is three steps; the level is grown-up only and the school range stays 1–3.
