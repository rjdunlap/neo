# Memory Desk, level 4: Picture hatches (definition)

**Built:** 2026-11-29, grown-up band. Memory Desk now lists `school` (levels 1–3, unchanged) and `grownup` (level 4). This answers open decision 5 of the [levels 1–3 definition](memory-desk.md#open-decisions): longer queues, and a hatch driven by a condition on the arriving token. The rules are in `src/games/memory-desk/logic.ts` (`pictureBrief`, `stepHatches`, `meetsRow`, `pictureLayout`; `kinds` and `wanted` on a `HatchBrief`); the scene is the same `HatchDesk` in `hatch.ts`.

## Why this rung

Levels 2–3 set one hatch per step for a single wanted ending, which a grown-up reads at a glance. Here the hatch belongs to a kind of picture, so one setting decides several steps at once, and the sign shows the window only after some steps. She has to read the machine's state backwards from its output: a window that shows the leaf two steps after the leaf arrived means the leaf's hatch was open and the next arrival's was shut.

The Parcel Programs line in the level 1–3 definition still holds: she never arranges commands, and one setting serves one queue.

## What you do

- Six pictures arrive in a row along the top. Under each is its cell of the yellow **sign row** (what the window must show after that step, or a question mark) and her own trace cell (drawer and window after the step, filled as she runs).
- Below are **four picture hatches**, one per kind of picture that arrives, in the order the kinds first arrive. A step goes through the hatch of its picture: open writes it into the drawer, shut keeps the drawer.
- The drawer starts with a fifth picture that never arrives. All four hatches start shut.
- Step, Slow, Undo and the tick work as at levels 2–3. The tick runs all six steps and passes when every shown cell of the sign row matches her window. Two briefs a round.

## The briefs

`pictureBrief` draws four kinds and a fifth starting picture, six arrivals that use every kind with no picture twice in a row (a repeat could never change the window), and a hidden setting that opens one to three kinds. The sign row shows the fewest cells (two to four, always the last) for which exactly one of the sixteen settings matches, with these filters:

- no single shown cell settles the row on its own;
- neither the all-shut start nor an all-open desk meets it.

The two briefs of a round start from different pictures.

## Misses and help

- An untouched Check is a nudge, not a miss.
- A failed Check is one miss. Her trace row stops after the first step that differs from the sign, and the desk says which step ("After step 3, the window shows something different from the sign row"), never which hatch. The same setting checked again plays again and is not a second miss.
- Every second miss glows the hatch nearest an answer (one hint). Help runs slowly to the first step that goes through that hatch, then sets it, as at level 3.

## Screen

Upright, the six step columns span the width (cells 104 units at most, pictures), the four picture hatches are 116 units and grow to 147 on a 390 × 844 phone, and the desk's panels stack beside the button column as at levels 2–3. Nothing sits in the top left corner (the pause button and the pet). The smallest target is a button at 69.7 CSS pixels ([thumb table](phone-portrait.md)).

## Words

New lines use the `md4.` prefix (device speech until clips are rendered): `instruct`, `next`, `untouched`, `check-fail` (with the step number), `check-pass`, `done`. Glow and Help reuse `md.glow`, `md.help.*`, `md.open` and `md.shut`. The how-to card has a level 4 step, finish and note.

## Checks

`logic.test.ts` ("level 4, picture hatches": 600 briefs, one answer each, the shown cells, Help converging, the layout at seven views), `grownup-thumbs`, `MEMORY_DESK_LEVELS=4 BROWSER_SUITE=memorydesk` on a 390 × 844 touch phone, and `fingerdemo` at level 4.
