# Toy Drawer: Make it Fit, levels 1–4 (definition)

Defined 2026-11-27 on `claude/define-toy-drawer`, from the [routines and self-care study's follow-up](../deep-dives/subjects/routines-self-care.md#toy-drawer-follow-up-make-it-fit) (the developer's 2026-10-14 "inventory Tetris" direction), its [recommendation row](../deep-dives/subjects/RECOMMENDATIONS.md#routines-and-self-care-recommendations) and the [IDEAS row](../IDEAS.md#candidates). Docs only: no game, ID registration, voice line or save field exists yet. **Ready to build** for levels 1–3 (slice 1); level 4 is defined here and **built 2026-11-27 as slice 2** (five authored cases, each with a starting arrangement; `Case.start`, `startState`). Level 5, *An odd-shaped drawer*, is [defined below](#level-5-an-odd-shaped-drawer-school) (2026-12-07) and ready to build. Every open call has a default under the [October 23 standing rules](../archive/DECISIONS-2026-10-23.md#standing-rules) (S4 deterministic handwritten solver, S8 identity, land, band and accounting); none needs a reviewer or the developer. Proposed game ID `toy-drawer`.

**Fun action and purpose:** a pretend toy drawer is open on the screen and a tray of toys waits beside it: a long train, a big bear, a little ball. She drags each toy into the drawer (a faint footprint shows which cells it would fill), moves them around, takes them out, and when every toy is in she taps a big **Close drawer** and the drawer slides shut with a happy toy jingle. The learning goal is **spatial reasoning with area**: things of different sizes share a limited space, a toy can go in more than one place, and when one will not fit you can move the others (and, from level 3, turn it). There is no single right layout: every arrangement that keeps the toys inside the drawer without overlapping is accepted, and empty cells are fine. No timer, lives, score, par or star rating.

## References

None was played; pages were read (the study opened them). The first three below are first-party descriptions of the mechanic, not tested for toddlers or preschoolers.

| Reference | What it shows | What Toy Drawer takes or rejects |
| --- | --- | --- |
| [Diablo II inventory basics](https://classic.battle.net/DIABLO2EXP/ITEMS/basics.shtml) | A limited grid where items of different footprints compete for space | The finite grid and footprints. Rejects loot, weight, currency and any persistent inventory |
| [Backpack Hero](https://thejaspel.itch.io/backpack-hero) | Bag organization with rotating held items | The quarter-turn button (level 3). Rejects combat, item synergies and run structure |
| [Save Room](https://store.steampowered.com/app/1955330/Save_Room__Organization_Puzzle/) | Inventory organization as a stand-alone puzzle | Packing as the whole game, many accepted layouts. Rejects its scoring and tight bonus fits |
| A Little to the Left (via [IDEAS](../IDEAS.md#candidates)) | Cozy tidying where several arrangements are right | No single correct layout; a gentle nudge, not a verdict |

## Overlap

- **[Tangram Town](../games/tangram-town.md)** fills authored picture silhouettes with fixed pieces; the target shape is the answer. Toy Drawer has no target picture: any non-overlapping layout inside the drawer is right, and spare cells are expected.
- **[Block Garden](../games/block-garden.md)** places blocks and clears lines. Toy Drawer clears nothing and has no pressure to fill every cell.
- **[Keep House](../games/keep-house.md)** places room tiles to meet spoken needs; Toy Drawer's constraint is capacity, not needs. **Ready for Adventure** keeps order-of-preparation; **Pack the Wagon** (choosing among goods for a pictured manifest) is a later, separate definition; stacking and Find it Again are not defined here.
- The pet's treehouse is a personal creation space; Toy Drawer saves nothing.

## The model (`logic.ts`)

Pure, Pixi-free, seeded, testable in Node.

- **Cells.** A drawer is `cols × rows` cells, row-major `(r, c)`, up to **5 × 4**. `blocked` cells (none in slice 1) are reserved for later dividers. A **toy** is a set of cells normalized so its minimum row and column are 0, plus a `kind` (picture) and a stable `id`. Slice 1 toys are rectangles: train 3×1, bear 2×2, ball 1×1, car 2×1, book 2×1, blocks box 2×2, plus a tall 1×3 ladder (level 3).
- **Placement.** `{ toy, turns (0–3), anchor: [r, c] }`: the toy's turned cells shifted so its top-left cell sits at `anchor`. `legal(board, placed, toy, turns, anchor)` is true when every cell is inside the drawer, not blocked and not covered. `turn(cells)` rotates a quarter-turn clockwise and re-normalizes to the origin (area preserved; two turns of a rectangle returns the same footprint set).
- **Turning pivot.** The turned toy keeps its **top-left cell** where it is; if that makes it overlap or leave the drawer, the nearest legal anchor within one cell is used, else the turn is refused with a gentle bump and the toy stays as it was (never a miss).
- **Solver.** `solve(puzzle, placed, canTurn)` is an exhaustive backtracking search (at most 6 toys on at most 20 cells, so instant) returning a complete legal packing that **keeps as many of the current placements as it can**, or `null`. `nextHint(puzzle, state)` returns `{ kind: 'place', toy, turns, anchor }` when the current layout can be completed without moving anything, otherwise `{ kind: 'take-out', toy }` naming the placed toy whose removal (smallest set, ties by id) makes a completion possible. It is therefore never a glow on an impossible empty space, even after a blocking legal arrangement.
- **Completion.** `complete(puzzle, placed)` is every required toy legally placed. **Close drawer** is enabled only then; pressing it early gives a gentle spoken nudge (`toy-drawer.not-yet`) and pulses the toy tray, never a miss.
- **Generation.** Each level has a hand-authored list of cases; the seeded RNG picks a case and draws the toy pictures. (This first said a case would also be mirrored; the build does not mirror, so every case plays as authored.) Generation never invents a case: every authored case is proved by the tests below.

## Screen and controls

- **Scene.** A wooden drawer with a lit floor of cells, a tray of loose toys, the controls and the pet corner. Pixi `Graphics` from `src/art/palette.ts`; toys are chunky, flat-coloured, each filling its footprint cells with its picture (bear's face, train's three cars), so a toy's cells are clear without a grid shown on it. Original art; no imported asset.
- **Cell size.** **120 logical units**, never shrunk: the 5 × 4 cap is 600 × 480, which fits a 768-wide upright view; the board is capped, not scaled. Every toy is as large as its cells, so the smallest child target is a 1×1 ball at 120 × 120. A 1×3 or 3×1 toy's drag hit area is its full footprint.
- **Layout (`drawerLayout`, tested at every standard landscape and upright view).** Landscape: drawer left of centre, tray at its right, controls in a row along the bottom. Upright: drawer at the top, the tray in up to two rows below it, controls in one row **up from the bottom edge**, clear of the top shell buttons and the bottom-left pet corner. The round-ending **Close drawer** sits with the controls, at least 100 × 100.
- **Drag a toy.** Custom pointer handling through `src/engine/drag.ts` with palm rejection; immediate touch-down feedback (the toy lifts and tilts), a footprint preview snapped to the **nearest legal anchor within one cell** of the toy's top-left cell, green when it would fit. Releasing over a legal anchor places it with a soft wooden thump and a pentatonic note from `src/audio/notes.ts`; releasing anywhere else (outside, or no legal anchor near) slides it back to where it came from with a gentle bump. Pointer cancel, leaving the screen and `destroy()` end the drag cleanly and put the toy back.
- **Tap to select, tap to place.** Tapping a toy selects it (ring); tapping a cell then places it at the nearest legal anchor to that cell; tapping a placed toy picks it up; tapping the tray takes a selected toy out. Same rules as dragging, for players who tap better than drag.
- **Why a drop failed.** When a release finds no legal anchor, the cells it would have covered that are already full flash briefly, and the toy returns. The pet says a short line (`toy-drawer.full`) at most once per toy per round.
- **Turn (levels 3+).** A **Turn** button (100 × 100) beside the tray turns the selected toy a quarter-turn (see the pivot above); the button is absent at levels 1–2 so a child there never meets rotation. A toy in the tray can be turned before it is placed.
- **Undo and Start over.** **Undo** (100 × 100) reverses the last place, take-out or turn, any number of times. **Start over** returns every toy to the tray (not at level 4, where it returns to the round's starting arrangement). Neither counts anything.
- **Sound and feel.** A soft wooden *thump* on placing, a hollow *pop* when a toy comes out, a gentle *boing* on a bounce, a toy-box jingle and a drawer-slide on Close. Island music keeps playing.
- **Speech.** `ctx.instruct` repeats the level's instruction from the corner pet; navigation never needs reading. Lines live in `voice.ts`.

## Levels

Misses are not counted at any level (see below). Bands: **preschool 1–2, prek 1–3, school 2–4**; no lap or toddler levels (independent fitting is not established for that audience; free put-in and take-out stays in the existing lap and toddler games) and no grown-up levels. Slice 1 builds levels 1–3.

| Level | Band | Drawer | Toys | New decision |
| --- | --- | --- | --- | --- |
| 1 Roomy packing | preschool, prek | 4 × 3 | three, **at least 4 spare cells** (the study's round: train 3×1, bear 2×2, ball 1×1, spare 4) | Put each toy somewhere it fits; no outlines, no rule, no need to fill every cell |
| 2 A snug drawer | preschool, prek, school | 4 × 3 or 5 × 3 | four or five rectangles already in the right orientation, **1–3 spare cells** | The first toy placed can block a later one, so some arrangements must be moved |
| 3 Turn it to fit | prek, school | 4 × 3, 3 × 4 or 5 × 3 | three to five, **at least one toy that cannot fit unturned in any packing** | The **Turn** button (a tall 1×3 in a wide drawer) |
| 4 Make room for one more (slice 2) | school | 4 × 3 or 4 × 4 | three toys are already in the drawer as a legal arrangement in which the fourth, arriving in the tray, **has no legal place**; turning is on | Take a placed toy out, move it and fit the newcomer; every toy can return to the tray |

Each level's `describeLevel` line states its drawer and what is new. Two smooth rounds step up and two struggling rounds step down through `src/progress/difficulty.ts` as for every game. Pinned levels, saved levels and the save format are untouched (there is no save field).

## Accounting, help and finishing

- **Free experiments (`misses = 0`, always).** Moving, turning, taking out and a toy that will not fit are experiments, never misses; Close drawer pressed early is a nudge. The round cannot be lost.
- **Hints (`hints`).** The **Hint** button (100 × 100, in the pause sheet too) shows `nextHint`: a dashed ghost of the toy in a legal place, or, when the current arrangement blocks completion, the placed toy to take out (it pulses, with a spoken "try moving this one"), never a ghost on an impossible place. **Hints count once per round**: asking again in the same round (or after two bounced drops of one toy, when the ghost fades in by itself, counted once) adds nothing, so help repeated for one drawer is one hint and a round with any hint is **assisted completion**, not independent mastery. Level 1 gives the automatic ghost after two bounces; levels 2–4 give it only on request or after three bounced drops of one toy.
- **Finish.** Close drawer calls `ctx.finish({ misses: 0, hints })` through the shell: one ordinary sticker per round, with or without help. No creation or discovery entry is filed (nothing in the round is a creation worth keeping); the game saves nothing.

## Rule tests (`logic.test.ts`)

For every authored case at every level and every mirror: a complete packing exists (`solve` is not `null`) and `complete` is true for it; **every** legal single placement is accepted and every overlapping, off-board or blocked one refused; `turn` preserves the area and four turns return the original cells; unturned `solve` is `null` for at least one toy in each level 3 case and a turned solution exists; spare-cell counts match the table for levels 1–2; undo restores the exact prior state after place, take-out and turn; `nextHint` returns a `place` that, applied, keeps the layout completable, and from every legal blocking arrangement of every case (all arrangements enumerated) returns a `take-out` whose removal makes completion possible, so repeated hints reach a full packing; the level 4 starting arrangements leave the fourth toy with no legal placement and are completable by moving at least one toy; the toys' tap sizes at 120 units are at least 100 at every layout view.

## Ghost finger, how-to card, voice and registration

- **`autotouch()`** drags each toy from the tray to its place in `solve`'s packing (level 3: tap the toy, tap **Turn**, drag), then taps **Close drawer**; its strokes are clamped to the view.
- **`touchDemo`** on the how-to card shows one toy dragged into the drawer; the card is level-scoped (levels 3–4 also show **Turn**, level 4 the take-out) with the note that nothing here is ever wrong.
- **Registration.** `src/games/toy-drawer/index.ts`: `region: 'cozy-village'` (as `keep-house` does), `challenge: 'space'`, skills `spatial-reasoning`, `area`, bands above, `upright: true`, `autotouch`, one land: **Cozy Village** (everyday routines). A full land pages, so the build runs the lands test and checks the Cozy Village page at every band; if it would not fit, it moves to Rainbow Meadow beside Tangram Town. Co-play: "Pack a real shoebox or lunch box together and talk about what goes where." Off-screen: tidy a real toy basket and let her choose the layout. Run `node scripts/content-barrels.mjs` after `voice.ts` and `howto.ts`; no Kokoro run is needed to ship (device speech is the fallback).

## Build slices

1. **Levels 1–3 as a registered game (new-game tier):** `logic.ts`, `logic.test.ts`, `layout.ts` (`drawerLayout`) with its per-level, five-view test, `index.ts`, `art.ts`, `voice.ts`, `howto.ts`, registry and land entry, a `browser-check.mjs` case, the game page (`npm run game-docs`), and a verification entry.
2. **Level 4, make room for one more (existing-game tier):** the arrival of a fourth toy, the starting arrangements, take-out hinting and Start-over-to-start, with their tests.

Later, each its own definition: irregular shapes and compartments (a drawer with a fixture is [level 5](#level-5-an-odd-shaped-drawer-school), defined 2026-12-07; one L-shaped toy is [level 6](#level-6-a-toy-with-a-corner-school), defined the same day), **Pack the Wagon** (choosing cargo for a pictured manifest), and an optional **Find it Again** retrieval mode.

## Check tier

- **Slice 1:** `npm run typecheck`, `npm run format:check`, `npm run lint`, targeted unit tests (`logic.test.ts`, layout, registry, lands, barrels, game-docs, how-to), one filtered scripted play (`toy-drawer` level 1 and level 3 with one bounced drop, one hint and Close drawer), `fingerdemo` at levels 1 and 3, one portrait screenshot (`390 × 844`), and `npm run build` only if shared files change. The full `npm test` is PR CI's.
- **Slice 2:** typecheck, the game's rule tests and one filtered play of level 4.
- **Not claimed:** device, finger-size and child checks are [parked](../DEVICE-CHECKS.md); packing's appeal, preschool success with footprints and older appeal are unestablished until someone plays.

## Decisions (defaults the build uses)

1. **Bands and rotation:** rotation first appears at level 3, so preschool never meets it; no toddler or lap levels.
2. **One drawer per round, one sticker per round,** assisted rounds count as finished and as helped.
3. **Cell size 120, board cap 5 × 4,** capped rather than shrunk; a bigger drawer is a later layout decision, not a smaller cell.
4. **Solver-backed help:** exhaustive backtracking in `logic.ts`, no library; `take-out` hints for blocked layouts.
5. **Land:** Cozy Village, with Rainbow Meadow as the fallback if the land page would not fit.
6. **No persistence:** nothing is saved or collected; no creation or journal kind.

## Level 5: An odd-shaped drawer (school)

Defined 2026-12-07 on `claude/define-toy-drawer-odd-drawer` (docs only), from this definition's *Later* list under [Build slices](#build-slices); built 2026-12-07 on `claude/toy-drawer-odd-shaped` ([game](../games/toy-drawer.md)). It is new levels on an existing interaction: the same drag, tap, Turn, Undo, Start over, Hint and Close drawer, in a drawer whose shape is no longer a plain rectangle.

**What is new and why.** The drawer has a **fixture**: a built-in part of the furniture (a lidded cubby in a corner, a short divider wall, a post) that takes some cells and never moves. The toys stay the rectangles of levels 1–4. An L-shaped *toy* would add a footprint with four distinct turns as well as a new drawer, two new things at once, so irregular toys stay later. She already knows toys can be moved and turned; level 5 asks her to see that the room itself has a shape, and that a layout which worked in a plain drawer can run into the fixture here.

**Bands and ladder.** `LEVELS.school` grows from `{ min: 2, max: 4 }` to `{ min: 2, max: 5 }`; preschool (1–2) and pre-K (1–3) are unchanged, and no `order` is needed. Level 5 is the next free ID: no saved level or pin is renumbered, and there is still no save field. `describeLevel(5)`: *An odd-shaped drawer: a built-in box or wall, fit the toys around it*. `PLANS[4]` is named *An odd-shaped drawer: fit around the built-in part*, with `canTurn: true` and no `start`.

**Model.** `Case` and `Puzzle` gain an optional `blocked?: Cell[]`, the fixture's cells (the name this definition gave dividers from the start). The field is not the existing `blockedCells()` function, which lists the full cells a failed drop would cover. Seeding `covered()` with the fixture cells, ahead of the placed toys, carries the fixture into `legal`, `nearestAnchor`, `turnToy`, `pack`, `solve` and `nextHint` in one place. `spareCells` also subtracts the fixture cells. `blockedCells()` then reports a fixture cell under a failed drop too, and it flashes with the full cells; that is intended (the toy could not go there because something is already there). `puzzleOf` copies `blocked` like `start`. Cases are not mirrored, as at levels 1–4.

**The five cases.** Rows × columns; fixture cells as `[row, column]`; spare cells left once every toy is in; the count of complete packings found by an exhaustive search with turning allowed (two toys of one kind counted as distinct).

| Case | Drawer | Fixture (`blocked`) | Toys | Spare | Packings |
| --- | --- | --- | --- | --- | --- |
| A cubby in the back corner | 3 × 4 | `[0,3]`, `[1,3]` | train, bear, car | 1 | 13 |
| The sock box (an L-shaped drawer) | 4 × 4 | `[0,2]`, `[0,3]`, `[1,2]`, `[1,3]` | train, bear, ladder, ball | 1 | 32 |
| A divider from the back | 3 × 5 | `[0,2]`, `[1,2]` | bear, blocks, train, ball | 1 | 20 |
| A post in the middle | 4 × 4 | `[1,2]`, `[2,2]` | train, ladder, bear, car | 2 | 64 |
| A box at the front | 4 × 4 | `[3,0]`, `[3,1]` | train, train, bear, car | 2 | 158 |

Every case leaves 1–2 spare cells (snug, as level 2), its free cells form one connected region (it reads as one drawer), and every case has many accepted layouts, so there is still no single right answer. The sock box cannot be packed without turning (its ladder or train must turn); the other four can be packed either way, so Turn is available but not forced. A 4 × 5 drawer with five toys (bear, blocks, two ladders, train) was tried and dropped: on current `origin/main`, `packTray` could not hold its full tray on the upright phone views, the iPad-shaped upright view or the 1024 × 768 sideways view. The five cases above were checked with `drawerLayout` and `packTray` on all seven views the upright test uses (phone, small, tall, captioned, iPad-shaped upright, design and wide sideways), every tray subset, every toy at least `MIN_HIT`, the drawer clear of Home and, upright, above the tray and the tray above the controls. Adding them to `PLANS` extends `upright.test.ts` to them with no new layout code.

**Screen.** The fixture is drawn in `art.ts` as part of the drawer (darker wood, a raised rim, one piece across adjacent fixture cells, a lid or knob so it reads as furniture rather than a toy), on top of the lit floor so its cells show no cell light. It is not a toy: it has no hit area, does not lift, and tapping it does nothing; a selected toy tapped onto it places at the nearest legal anchor within one cell, as for any full cell, or bounces. Board size stays within the 5 × 4 cap and cells stay 120 units.

**Hint order and help.** `nextHint` is unchanged and, with the fixture seeded, never puts a ghost over a fixture cell: a `place` ghost when the layout can be finished without moving anything, else the placed toy to take out (smallest set, ties by toy order). Help counts once per round; the ghost shows by itself after three bounced drops of one toy, as at levels 2–4 (`AUTO_GHOST.later`). Misses stay 0; Close drawer pressed early is the usual nudge.

**Start over and Undo.** Level 5 has no starting arrangement, so Start over empties the drawer back to the tray (the fixture stays, being furniture). Undo is unchanged.

**Voice and how-to.** `game.ts` picks the instruction by the puzzle, so it checks the fixture first: `blocked` → a new line `toy-drawer.odd-shape`, *This drawer has a box built in. Fit the toys around it! You can turn them, too.*; then `start` → `toy-drawer.make-room`; then `canTurn` → `toy-drawer.turn`. A failed drop over the fixture uses the existing `toy-drawer.full`. The how-to card's level 4 step (toys start in the drawer, Start over brings back the first arrangement) gains `to: 4`, since neither is true at level 5, and a new step `{ from: 5, text: 'Some drawers have a box or a wall built in. Fit the toys around it; it never moves.' }`. Run `node scripts/content-barrels.mjs` after both files change; no Kokoro run is needed to ship.

**Ghost finger.** `autotouch()` is unchanged: it drags each toy to `solve`'s packing (tapping Turn first when the packing turns it), and that packing already avoids the fixture.

**Rule tests (`logic.test.ts`).** For each level 5 case: the fixture cells are inside the drawer; the free cells are connected; `spareCells` matches the table's 1–2; `solve` from the empty drawer is not `null` and no placement in it covers a fixture cell; there are at least two distinct complete packings; every placement that covers a fixture cell is refused by `legal`, and `nearestAnchor` never returns one; `turnToy` never turns a placed toy onto the fixture; `nextHint` from every legal partial arrangement (enumerated) never returns a `place` over the fixture and repeated hints reach a full packing; the sock box has no unturned packing. The existing tests for every case (undo, take-out hints, tray sizes) take level 5 in through `PLANS`.

**Check tier.** New levels on an existing interaction: `npm run typecheck`, the game's rule and upright tests, `node scripts/content-barrels.mjs`, one filtered browser play of level 5 (one bounced drop onto the fixture, one hint, Close drawer) and `fingerdemo` at level 5. `npm run build` only if shared files change. Not claimed: whether a school-age player reads the fixture as furniture is unestablished until someone plays; device and child checks are [parked](../DEVICE-CHECKS.md).

**Still later, each its own definition:** L-shaped and other non-rectangular toys (one L-shaped toy is [level 6](#level-6-a-toy-with-a-corner-school), defined 2026-12-07), two fixtures in one drawer, **Pack the Wagon** and **Find it Again**.

## Level 6: A toy with a corner (school)

Defined 2026-12-07 on `claude/define-toy-drawer-l-toys` (docs only), from level 5's *Still later* list; built 2026-12-07 on `claude/toy-drawer-corner` ([page](../games/toy-drawer.md)). It is new levels on an existing interaction: the same drag, tap, Turn, Undo, Start over, Hint and Close drawer, in a plain rectangular drawer (no fixture), with one new toy whose footprint is an L.

**What is new and why.** One toy, a **rain boot**, covers four cells in an L: a shaft three cells tall and a foot one cell to the side at the bottom. Unlike every earlier toy it has **four distinct turns** (a rectangle has two, a square one), and it leaves an empty **corner** inside its own bounding box where another toy can tuck in. Level 5 changed the room's shape and kept the toys plain; level 6 keeps the room plain and changes one toy's shape, so each level adds one new thing. The idea she meets is that a toy's outline, not the box around it, is what takes space: in every case here the toys fit only when something sits in the boot's corner.

**Bands and ladder.** `LEVELS.school` grows from `{ min: 2, max: 5 }` to `{ min: 2, max: 6 }`; preschool (1–2) and pre-K (1–3) are unchanged and no `order` is needed. Level 6 is the next free ID: no saved level or pin is renumbered, and there is still no save field. `describeLevel(6)`: *A rain boot shaped like an L: turn it and tuck a toy into its corner*. `PLANS[5]` is named *A toy with a corner: fit the rain boot*, with `canTurn: true` and neither `start` nor `blocked`.

**Model (`logic.ts`).** Every toy so far is a full `w × h` block, and several functions assume it; the build changes each in one place.

- `ToyKind` gains `'boot'`. `TOY_SIZE.boot` is its **bounding box**, `{ w: 2, h: 3 }`, so `sizeAt`, `slotSize`, the tray and the art's turning keep working unchanged. A new `TOY_CELLS: Partial<Record<ToyKind, Cell[]>>` holds the cells of a non-rectangular kind, `boot: [[0,0],[1,0],[2,0],[2,1]]`; `footprint` starts from `TOY_CELLS[kind]` when it is set and from the full `w × h` block otherwise (its quarter-turn loop already works on any cell list).
- **Area.** `area()` (the solver's largest-first order) and `spareCells` count `footprint(kind, 0).length` instead of `w × h`, so the boot counts as 4 cells, not 6.
- **Turns.** `turnChoices` returns each turn 0–3 whose footprint differs from the earlier ones, instead of `[0, 1]` for any non-square: one for a square, two for a rectangle, **four for the boot**. Without this `pack`, `solve` and `nextHint` would never try two of the boot's turns.
- **Turning only, never flipping.** The Turn button turns; nothing mirrors. The boot's mirror image (foot on the other side) cannot be reached and is not a fifth footprint; a mirrored boot stays later. There is one boot per case.
- **Anchor and pivot.** An anchor stays the top-left corner of the toy's **bounding box**, as for every toy, even where that cell is empty: at three turns the boot covers `[0,2],[1,0],[1,1],[1,2]` and its top-left cell is its corner. `legal`, `blockedCells` and `nearestAnchor` already test the footprint's own cells, so a toy in the boot's corner is legal. A turn keeps the bounding box's top-left cell, as now (else the nearest legal anchor within one cell, else a gentle refusal); the boot visibly swings about that corner, which is the existing rule and is kept rather than adding a second pivot.
- **Tray turns.** `trayToys` tries only turns 0 and 1; that still covers every tray size of the boot, because turns 2 and 3 have the same bounding boxes as 0 and 1. No mask bit is added.

**The five cases.** Rows × columns; packings are complete legal packings found by an exhaustive search with all four boot turns and every rectangle's turns allowed, no flips, two toys of one kind counted as distinct (as at level 5). *Nothing turned* counts the packings in which no toy is turned; *Solid boot* is the number of packings if the boot were a solid 2 × 3 block, so 0 means another toy must reach into its corner in every packing.

| Case | Drawer | Toys | Spare | Packings | Boot turns used (0 / 1 / 2 / 3) | Nothing turned | Solid boot |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Boot, train and bear | 3 × 4 | boot, train, bear | 1 | 10 | 3 / 2 / 3 / 2 | 1 | 0 |
| A tall drawer | 4 × 3 | boot, bear, ball, car | 1 | 84 | 14 / 28 / 14 / 28 | 10 | 0 |
| A long drawer | 3 × 5 | boot, train, bear, ladder | 1 | 40 | 10 / 10 / 10 / 10 | 2 | 0 |
| Two trains standing up | 4 × 3 | boot, train, train, ball | 1 | 96 | 32 / 16 / 32 / 16 | 0 | 0 |
| Two trains and a bear | 3 × 5 | boot, train, train, bear | 1 | 40 | 10 / 10 / 10 / 10 | 0 | 0 |

Every case leaves exactly one spare cell (snug, as levels 2 and 5), uses every one of the boot's four turns in some packing (so no single way is right), and has no packing with the boot's corner left empty. In the last two something must turn; in the first three the drawer can be packed with nothing turned, so Turn is offered but not forced, as at level 5. The boot's tray turn (0) is never the only one that works. Two 4 × 4 cases (boot, train, bear, blocks; boot, two trains, bear) were tried and dropped: their trays did not fit on the iPad-shaped upright view (768 × 1024), because the boot's 2 × 3 tray box is taller than any earlier toy. The five above were checked by adding them, with `boot` as a 2 × 3 `TOY_SIZE` entry, to a temporary copy of `PLANS` and running `upright.test.ts` (not committed): the whole file (232 tests) passes, the new cases on every view it uses (the upright phone views, the tallest, the iPad-shaped upright and the 1024 × 768 and 1366 × 768 sideways views), every tray turned every way, every toy at least `MIN_HIT`, the drawer clear of Home and above the tray, the tray above the controls.

**Screen.** The boot is drawn in `art.ts` over its four cells only: a flat-coloured rain boot (shaft up the long side, toe along the foot, a darker sole and a pull loop at the top), drawn upright and turned by the existing `toyBody` rotation, so its corner cells stay empty and show the floor or the toy tucked in. Cells stay 120 units.

**Hit areas and outlines follow the cells.** Because every case puts a toy in the boot's corner, nothing may use the boot's bounding box once it is in the drawer or being dragged:

- `game.ts` sets each piece's `hitArea` to a `Rectangle` of its turned size (line 153 today). For the boot it becomes the union of its turned footprint cells (a `Polygon`, or a hit object whose `contains` tests the cells), updated on each turn, so a tap on the toy in the corner reaches that toy. In the tray the bounding slot (at least `MIN_HIT`) stays the hit area, since tray toys never overlap.
- The selection ring, the hint pulse, the drop preview and the hint ghost (which draw a rectangle of `sizeAt` today) trace the footprint's cells for the boot. A shared helper that outlines a cell set serves all four and the rectangles alike.
- The failed-drop flash already uses `blockedCells`, which is per cell.

**Hint order and help.** `nextHint` is unchanged; with four turns in `turnChoices` its `place` ghost may show the boot at any turn, drawn in that turn's footprint, and accepting it works as at level 3. Help counts once per round, the ghost shows by itself after three bounced drops of one toy (`AUTO_GHOST.later`), misses stay 0, and Close drawer pressed early is the usual nudge.

**Start over and Undo.** No starting arrangement and no fixture: Start over empties the drawer back to the tray; Undo is unchanged.

**Voice and how-to.** `game.ts` picks the instruction by the puzzle: `blocked` → `toy-drawer.odd-shape`; `start` → `toy-drawer.make-room`; then, new and before the Turn check, a toy with `TOY_CELLS` → a new line `toy-drawer.corner`, *This rain boot has a corner. Turn it, and tuck another toy into its corner!*; then `canTurn` → `toy-drawer.turn`. A failed drop uses the existing `toy-drawer.full`. On the how-to card, level 5's step (*Some drawers have a box or a wall built in*) gains `to: 5`, since level 6 has no fixture, and a new step `{ from: 6, text: 'The rain boot is shaped like an L. Turn it to face any of four ways, and tuck another toy into its corner.' }`. Run `node scripts/content-barrels.mjs` after both files change; no Kokoro run is needed to ship.

**Ghost finger.** `autotouch()` is unchanged: it taps the toy and then Turn until the toy's turns match `solve`'s packing (up to three taps for the boot), then drags it by its bounding box's centre, which drops it at the packing's anchor.

**Rule tests (`logic.test.ts`).** `footprint('boot', t)` has 4 cells for every `t`, its four turns are distinct, four turns return the original, and none is the mirror `[[0,1],[1,1],[2,1],[2,0]]`; `turnChoices` gives four for the boot and is unchanged for the rectangles; `spareCells` is 1 for each level 6 case. For each case: `solve` from the empty drawer is not `null`; the number of complete packings matches the table; every boot turn appears in some packing; no packing exists with the boot replaced by a solid 2 × 3 block; a placement in the boot's corner is `legal` and `nearestAnchor` finds it; `nextHint` from every legal partial arrangement (enumerated) returns a `place` that keeps the layout completable or a `take-out` whose removal does, so repeated hints reach a full packing. The existing tests for every case (undo after place, take-out and turn; tray sizes; upright layout) take level 6 in through `PLANS`. In `game.ts`'s browser check or a small hit test: with a toy in the boot's corner, a tap at that cell's centre selects that toy, not the boot.

**Check tier.** New levels on an existing interaction, with one new hit-area rule: `npm run typecheck`, the game's rule and upright tests, `node scripts/content-barrels.mjs`, one filtered browser play of level 6 (turn the boot, tuck a toy into its corner and tap that toy, one hint, Close drawer) and `fingerdemo` at level 6. `npm run build` only if shared files change. Not claimed: whether a school-age player sees the corner as room is unestablished until someone plays; device and child checks are [parked](../DEVICE-CHECKS.md).

**Still later, each its own definition:** a mirrored boot or a second L in one drawer (a pair of boots is [level 7](#level-7-a-pair-of-boots-school), defined 2026-12-09), other non-rectangular toys (a T, an S), an L toy in a drawer with a fixture, **Pack the Wagon** and **Find it Again**.

## Level 7: A pair of boots (school)

Defined 2026-12-09 on `claude/nightly-define-toy-drawer-second-l` (docs only), from level 6's *Still later* list (a mirrored boot or a second L in one drawer); built 2026-12-09 on `claude/nightly-toy-drawer-pair-of-boots` ([page](../games/toy-drawer.md)). It is new levels on an existing interaction: the same drag, tap, Turn, Undo, Start over, Hint and Close drawer, in a plain rectangular drawer (no fixture), with level 6's rain boot and its partner.

**What is new and why.** Level 6 has one toy with a corner; level 7 has **two**, a real pair: level 6's boot and its **other boot**, the same L seen in a mirror (foot on the other side). Turning never flips (level 6's rule), so the partner is a new toy kind, not a turn of the first boot. Two corners must now be filled at once, and in the two smallest drawers one boot's foot always tucks into the other boot's corner: the idea she meets is that two odd shapes can fit *into each other*, not only around a rectangle. Level 6 kept the room plain and changed one toy; level 7 keeps the room and the L, and adds the second corner, so each level still adds one new thing.

**Bands and ladder.** `LEVELS.school` grows from `{ min: 2, max: 6 }` to `{ min: 2, max: 7 }`; preschool (1–2) and pre-K (1–3) are unchanged and no `order` is needed. Level 7 is the next free ID: no saved level or pin is renumbered, and there is still no save field. `describeLevel(7)`: *A pair of rain boots: two corners to fill, and a boot can tuck into the other's corner*. `PLANS[6]` is named *A pair of boots: fill both corners*, with `canTurn: true` and neither `start` nor `blocked`.

**Model (`logic.ts`).** Level 6 already made every function work on a toy's own cells, so the change is data only:

- `ToyKind` gains `'pairBoot'`. `TOY_SIZE.pairBoot` is `{ w: 2, h: 3 }` and `TOY_CELLS.pairBoot` is `[[0,1],[1,1],[2,1],[2,0]]`, the mirror of `boot` (the cells level 6's rule tests name as the one footprint `boot` can never reach). `cellCount`, `footprint`, `turnChoices` (four distinct turns), `spareCells`, `area`, `pack`, `solve`, `nextHint`, `legal`, `nearestAnchor` and `trayToys` take it with no other change. Its four turns are distinct from each other and from all four of `boot`'s.
- **Ids.** One `boot` and one `pairBoot` per case, so ids stay the kind (`boot`, `pairBoot`), as for any toy that appears once.
- **The mirror is a picture, not a rule.** A drawer with two identical boots would pack too in every case below (the *Same foot* column), so nothing is judged on which boot is which; every complete packing is accepted, as always. The pair is there because boots come in pairs, and because it gives the two corners two different looks.

**The five cases.** Rows × columns; packings counted as at level 6 (exhaustive, all four turns of both boots and every rectangle's turns, no flips). *Nothing turned*: packings with no toy turned. *Solid boot*: packings if either boot were a solid 2 × 3 block (0 means both corners must be filled in every packing). *Boot in a boot*: packings where at least one boot reaches into the other boot's corner, then where both do. *Same foot*: packings if the pair were two copies of `boot`.

| Case | Drawer | Toys | Spare | Packings | `boot` turns (0 / 1 / 2 / 3) | `pairBoot` turns | Nothing turned | Solid boot | Boot in a boot (one / both) | Same foot |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A pair and a train | 3 × 4 | boot, pairBoot, train | 1 | 8 | 1 / 3 / 1 / 3 | 1 / 3 / 1 / 3 | 0 | 0 | 8 / 4 | 16 |
| A pair and a ladder | 4 × 3 | boot, pairBoot, ladder | 1 | 8 | 3 / 1 / 3 / 1 | 3 / 1 / 3 / 1 | 0 | 0 | 8 / 4 | 16 |
| A pair, a ball and a car | 4 × 3 | boot, pairBoot, ball, car | 1 | 128 | 30 / 34 / 30 / 34 | 30 / 34 / 30 / 34 | 4 | 0 | 88 / 16 | 160 |
| A pair, a bear and a car | 3 × 5 | boot, pairBoot, bear, car | 1 | 52 | 17 / 9 / 17 / 9 | 17 / 9 / 17 / 9 | 0 | 0 | 8 / 0 | 84 |
| A pair, blocks and a car | 3 × 5 | boot, pairBoot, blocks, car | 1 | 52 | 17 / 9 / 17 / 9 | 17 / 9 / 17 / 9 | 0 | 0 | 8 / 0 | 84 |

Every case leaves exactly one spare cell (snug, as levels 2, 5 and 6), uses all four turns of both boots in some packing, and has no packing with either boot's corner left empty. In the first two, every packing puts a boot into the other boot's corner; in the last two, a bear-sized toy or the car usually fills a corner instead, so she meets both ways. Four cases need a turn; the ball-and-car drawer can be packed with nothing turned (4 of 128), so Turn is offered but not forced there, as at levels 5 and 6. The last two cases share a geometry (the bear and the blocks are both 2 × 2) and differ in pictures; that is deliberate, to keep five draws without a 4 × 4 drawer.

**Rejected cases.** Every 4 × 4 drawer with the pair (train and bear; bear and ladder; train, ball and ladder; and the rest the search found) failed the upright test's tray on the iPad-shaped upright view (768 × 1024), and the 4 × 4 train-ball-ladder case also on the phone views, because two 2 × 3 tray boxes do not fit beside the others there. The 3 × 5 drawers with two trains, or a train and a ladder, failed the 1024 × 768 sideways tray. The five above were checked by adding `pairBoot` to `TOY_SIZE` and `TOY_CELLS` and the cases to a temporary copy of `PLANS`, then running `upright.test.ts` (not committed): the whole file passes (264 tests), the new cases on every view it uses, every tray turned every way, every toy at least `MIN_HIT`, the drawer clear of Home and above the tray, the tray above the controls. The packing counts came from a standalone exhaustive search written for this definition (it reproduces level 6's table first).

**Screen.** `art.ts` draws `pairBoot` as level 6's boot mirrored left to right (shaft on the right of its box, toe pointing left), the same teal so the two read as a pair, with its own outline from `outlinePoints(TOY_CELLS.pairBoot, …)`. The branch on `kind === 'boot'` becomes one on `TOY_CELLS[kind]`, with the boot's details (sole, pull loop) mirrored for `pairBoot`. Cells stay 120 units.

**Hit areas and outlines.** Unchanged code: level 6's rule already gives any kind in `TOY_CELLS` a hit area over its own cells once in the drawer and traces rings, pulses, previews and ghosts around its cells. What is new is that a boot can sit in the other boot's corner, so the check is that a tap on a cell of the inner boot selects that boot, not the outer one.

**Hint order and help.** `nextHint` is unchanged; its `place` ghost may show either boot at any turn. Help counts once per round, the ghost shows by itself after three bounced drops of one toy (`AUTO_GHOST.later`), misses stay 0, and Close drawer pressed early is the usual nudge.

**Start over and Undo.** No starting arrangement and no fixture: Start over empties the drawer back to the tray; Undo is unchanged.

**Voice and how-to.** `game.ts` picks the instruction by the puzzle: `blocked` → `toy-drawer.odd-shape`; `start` → `toy-drawer.make-room`; then, new and before the single-corner check, two toys with `TOY_CELLS` → a new line `toy-drawer.pair`, *Here is a pair of rain boots. Each one has a corner. Turn them, and fill both corners!*; then one toy with `TOY_CELLS` → `toy-drawer.corner`; then `canTurn` → `toy-drawer.turn`. A failed drop uses the existing `toy-drawer.full`. Level 6's how-to step (*The rain boot is shaped like an L…*) stays true at level 7 and keeps no `to`; a new step `{ from: 7, text: 'Two boots make two corners. A boot can even tuck into the other boot\'s corner.' }`. The `toy-drawer.*` prefix is not rendered, so no Kokoro run is needed to ship; run `node scripts/content-barrels.mjs` after both files change.

**Ghost finger.** `autotouch()` is unchanged: it taps each toy and Turn until its turns match `solve`'s packing, then drags it over one of its own cells (level 6's rule), which drops it at the packing's anchor.

**Rule tests (`logic.test.ts`).** `footprint('pairBoot', t)` has 4 cells for every `t`, its four turns are distinct, none equals any of `boot`'s four, and `pairBoot` at turn 0 is `boot` at turn 0 mirrored; `turnChoices('pairBoot', true)` gives four; `spareCells` is 1 for each level 7 case. For each case: `solve` from the empty drawer is not `null`; the number of complete packings matches the table; every turn of both boots appears in some packing; no packing exists with either boot replaced by a solid 2 × 3 block; in the first two cases every packing has a boot cell in the other boot's corner; `nextHint` from every legal partial arrangement (enumerated) returns a `place` that keeps the layout completable or a `take-out` whose removal does, so repeated hints reach a full packing. The existing tests for every case (undo after place, take-out and turn; tray sizes; upright layout) take level 7 in through `PLANS`. In the browser check or a small hit test: with one boot tucked into the other's corner, a tap at the inner boot's corner cell selects the inner boot.

**Check tier.** New levels on an existing interaction: `npm run typecheck`, the game's rule and upright tests, `node scripts/content-barrels.mjs`, one filtered browser play of level 7 (turn a boot, tuck it into the other boot's corner and tap the inner one, one hint, Close drawer) and `fingerdemo` at level 7. `npm run build` only if shared files change. Not claimed: whether a school-age player sees that one boot can fill the other's corner is unestablished until someone plays; device and child checks are [parked](../DEVICE-CHECKS.md).

**Still later, each its own definition:** a second L that is not a boot (a T or an S), an L toy in a drawer with a fixture, **Pack the Wagon** and **Find it Again**.
