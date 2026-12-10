# Mystery Grid (Logic Grid), level 10: Before and after (definition)

**Built:** 2026-12-10 (PR #3090), levels 1–10; level 10 is the top of the `school` band (upper school, 9–12), on top of [levels 1–9](logic-grid.md). Nothing is left to build; read “Screen” for the layout the build kept.

**Defined:** 2026-12-10.

## Why this rung

School tops out at level 6, a 4 × 4 of friends and places with *not*, *or* and *neither…nor* clues. Ordering clues only arrive at grown-up level 8, on a 5 × 5 L of three blocks at 64-unit squares that slides under a window. The [puzzle-pages study](../deep-dives/subjects/puzzle-pages.md) gives upper school "4×4 logic grids with either-or and ordering clues", and [Mystery Grid's later proposals](logic-grid.md#what-comes-next) ask for a 4 × 4 ordering rung at 100-unit squares. Level 10 is that rung: one 4 × 4 block whose columns are **times of day in order**, so a child meets *before* and *after* on a board she can already read, at child-sized squares, without level 8's three blocks.

The learning step is reasoning from a relation rather than a fact: "Bear came before Duck" names no time, but it says Bear was not last and Duck was not first, and two such clues chained together pin a friend down. The second idea is that **after is before said the other way round**: "Duck came after Bear" is the same clue.

## What you do

- **The board.** Four friends (rows) by four times (columns): morning, noon, afternoon, evening, left to right and never shuffled. The column headers are level 8's `timeArt` pictures (the sun climbing over a little hill and setting), drawn at 100 units, using TIMES' own index (1–4) so the sun sits where it does at level 8. There is no place block and no hats: the only new idea is the time row.
- **The story.** The kite went missing during the day. When the grid is solved, the event clue is spoken with its time picture ("The kite string snapped in the afternoon. Who was flying it then?"), the friend cards hop, and she taps the friend whose time it is, as at levels 3–6.
- **The clue cards** (level 6's narrow 128 × 100 cards, rows of three under the grid upright, two wide beside it in landscape, the written clue in the caption):
  - **not:** a friend, a soft cross, a time picture ("Pig did not come in the morning"), level 6's *not* card with the time picture in place of the place picture.
  - **before / after:** two friend faces left and right with a small arc between them, a low sun at the arc's left end and a setting sun at its right end, the **earlier** friend always on the left. Both wordings draw the same picture, so the card shows that the two sentences mean one thing. The friend the sentence names first wears a soft ring, so the spoken subject is visible ("**Duck** came after Bear": Duck on the right, ringed).
- **Marks** are level 6's: tap to cycle empty → yes → no; a yes crosses its row and column lightly; nothing is refused.

## Rules (`logic.ts`)

- **Plan 10:** `{ level: 10, name: 'Before and after (4 friends, 4 times of day; "before" and "after" clues)', cast: six critters, friends: 4, placePool: TIMES.slice(1), places: 4, timeCols: true, kinds: ['not', 'order'], clues: 3, maxClues: 6, maxDirect: 0, hats: false, atLeast: { order: 2 }, thing: 'kite', boards: 1 }`. `timeCols` is new: the board's columns are times in order (block 0), so it has no `items`, no `case` and never the sliding window.
- **Ranges:** `school: { min: 3, max: 10, order: [3, 4, 5, 6, 10] }`; preschool, pre-K and grown-up unchanged (grown-ups keep 7–9). `registry.test.ts` pins band ranges, so update its logic-grid entry, and the `LEVELS.grownup` test stays as it is.
- **The order clue on block 0.** `OrderClue` gains `said?: 'after'` (how the sentence runs; the meaning is unchanged: `friend` came before `later`). Plan 10 never uses `by`. `holds` for an order clue reads the friend's time from the solution `a` when the board has `timeCols`, and from `h` otherwise; the rule solver's order step reads squares in block 0 on a `timeCols` board (a helper `timeBlock(b) = b.timeCols ? 0 : 1` keeps both paths one loop). The step already uses the other friend's open times, so chains propagate: with Bear before Duck and Duck before Pig, Duck crosses morning (Bear needs an earlier time) and evening (Pig needs a later one).
- **Generation** (level 8's additive path): every true `not` and plain `order` joins the pool; start from two order clues, add pool clues while they cut the answers, then drop each clue the answer no longer needs, never below two order clues. Keep a board only when it has one answer, the rule solver finishes it, no clue is spare to that solver, it has 3–6 clues and at least two order clues. Of a board's order clues the first is said *before* and the second *after*, the rest at random, so every board says both. A Python prototype of this generator (300 seeds) drew 3–6 clues (3: 24 %, 4: 41 %, 5: 25 %, 6: 9 %), every board solved by elimination plus the order step, in under one redraw on average.
- **Event:** a time; it alone decides nothing on the empty grid, and with the solution names exactly one friend.

## Misses, Help and finishing

Level 6's rules, with level 8's order miss: a mark is one miss only when one shown clue decides it alone. An order clue decides two squares alone, **the earlier friend's last time and the later friend's first time** (`told`); a yes there is a miss, and the card glows and speaks again. Anything a chain of clues rules out is exploration and never counted. A full wrong grid, a wrong answer, the glow after two misses, Help (points at the clue behind the next step, speaks it and pulses the square; a second press places it) and `ctx.finish({ misses, hints })` are as at level 6.

## Screen

Level 6's layout unchanged (`narrow(b)` is already true for four friends): the grid is 516 × 516 at 100-unit squares with 4-unit gaps, cards in rows of three under it upright and two wide beside it in landscape, Help beside or under the caption. Six cards fill two rows, as at level 6. Every target stays at 100 units, clear of the pet's corner and the corner buttons, on the upright phone view (390 × 844 at 2×, laid out on the 768 × 1024 area) and in landscape 1024 × 768. A tablet in either orientation lays out on 1024 × 768 (`src/engine/view.ts` gives the upright area only to an upright phone, the `v.upright` flag), so the landscape check is the tablet check. The time headers are not targets. **Check while there** (added 2026-12-10 from a parallel definition, PR #3086): level 5 starts its grid at y214 on an upright phone because y150 sat under Home and "?"; level 6's grid (and so level 10's) still starts at y150 there, so the build looks at that corner on the 390 × 844 screenshot and, if they overlap, starts both levels at y214 when `v.upright` (not the scene's aspect-based `upright` getter), naming it in the PR.

## Words

New lines under the unrendered prefix `lgten.` (device speech until clips are rendered; the 2026-12-09 voice pass moved them to `lg.ten`, which has a clip, `lg.case.after`, `lg.event.kite.time` and `lg.reveal.kite.time`, and reuses level 8's identical `lg.case.before` and `lg.case.camenot`; slotted lines stay on device speech): `lgten.intro` ("Some clues say who came before or after. The sun climbs from morning to evening. Mark the grid until each friend has one time."), `lgten.before` ("{friend} came before {later}."), `lgten.after` ("{later} came after {friend}."), `lgten.not` ("{friend} did not come {when}.", with level 8's `WHEN` phrases), `lgten.event` ("The kite string snapped {when}. Who was flying it then?"), `lgten.reveal` ("{friend} was flying the kite {when}!"). The how-to card adds a level 10 step ("Before and after: the sun moves left to right; a friend who came before another cannot be last") within the 840-character limit, and its ranges reach 10.

## Checks

- `logic.test.ts`, a level 10 block on 30 seeds: plan 10 and the school range and order; one 4 × 4 block with the times in order and no items; one answer, every clue true, the rule solver finishes, no clue spare to it, 3–6 clues, at least two order clues with one *before* and one *after*; `told` for an order clue equals exactly the two squares it decides alone on an empty grid (by enumeration); every solver step agrees with the solution and the order step occurs; Help finishes from empty and from scrambled marks; the event decides nothing alone; same seed, same board. The existing level 8 tests that say other plans have no `order` kind exclude plan 10 rather than being loosened.
- Layout tests: level 10 at the upright phone, tablet and landscape views, with every square, card and Help at 100 units, inside the view and clear of the pet.
- Browser: `BROWSER_SUITE=logicgrid LOGICGRID_FROM=10` with one counted miss on an order clue's told square and one Help, `LOGICGRID_PHONE=1` for the upright view, the level 10 finger demo, and one 390 × 844 phone screenshot. Registry, lands, how-to and game-docs tests.
- Not checked by this definition: whether a nine-year-old reads the arc picture as earlier-to-later without the spoken clue, and device speech of the slotted lines; both are for a person.
