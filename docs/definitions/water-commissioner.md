# The Water Commissioner (definition)

Defined 2026-12-01 as slice **AM5** of the [ancient-mediterranean study](../deep-dives/subjects/ancient-mediterranean.md#build-slices-in-order) ([PR #2615](https://github.com/rjdunlap/neo/pull/2615), branch `claude/define-water-commissioner`). **Built 2026-12-02** in [PR #2641](https://github.com/rjdunlap/neo/pull/2641) (levels 1–2; [game page](../games/water-commissioner.md), which notes where the build differs: round targets, marks that slide across their channel when a midpoint is crowded, and a clean ghost finger on the how-to card). The definition itself was docs only: no code, no registration, no save field. Study decision 4 was taken 2026-10-23 on the developer's delegation: The Water Commissioner is a **separate Lantern Lake puzzle**, not Water Road level 9, so the child's game keeps its eight levels of one action and Lantern Lake gains a network puzzle. Game id `water-commissioner`; grown-up name *The Water Commissioner*; spoken title "The Water Commissioner". The town is an island town on a slope. Rome, Frontinus and Vitruvius appear only on the grown-up card. No ruler, army or date is spoken.

**Fun action and purpose.** A spring sits at the top of a hillside town. Below it are public fountains, a bath and houses, and a few round stone basins where channels can meet. Faint marks show every place a channel could run. She taps a mark to lay a stone channel there, and taps it again to lift it. Then she opens the spring for a **dry day** and a **full day** and watches the water. The town's rule is the old one: **every public fountain runs before any bath or house**, and every channel must fall. The puzzle is to do it with the **fewest channels**. The learning is **planning a network under an order constraint**. Water only goes down, so the fountains have to be passed in falling order. A fountain passes water on only once it is full, so everything else has to hang below the last fountain. Each shortcut that saves a stone is checked against that rule.

## Overlap, boundaries and reuse

- **Water Road level 8** (*The fountains first*) owns the same priority rule as **outlet heights in one tank**, with a dry-day mark and a full-day mark. The Commissioner keeps the rule and changes the action: **channel layout across a slope and the least-channel search**. Neither game sets outlet heights in the other's way. Water Road levels 4–5 own piers and the fall budget along one road. Here a channel either falls or it does not: no piers, no fall budget.
- **Island Bridges** owns laying links between islands to meet counts, where a bridge count is the constraint. Here the links are one-way by height, and the constraint is reachability and order, with a minimum to find. **Village Planner** owns placing buildings by rules, not connecting them.
- **Reuse:**
  - `onTap` (`src/engine/input.ts`) for channel marks, the spring and the buttons.
  - Island Bridges' pattern of tapping a link mark to lay and lift (`src/games/island-bridges/game.ts`), by reading it, not by importing it.
  - Water Road's `channelArt`, `WATER`, `townArt` and `openButtonArt` (`src/games/water-road/art.ts`), imported only if they draw what is needed at these sizes. Otherwise use a small local copy rather than reshaping that file.
  - Helper House's scene-owned step player for water travel (as Water Road's `flow.ts` uses it), `ctx.particles` for the finish, and `src/progress/coach.ts` for counting.
  - The network model, search, fault and hint live in a new `logic.ts`. No new engine, save field or render texture.
- **Placement.** Lantern Lake (`src/content/lands.ts`), appended after `observatory-files`. The land pages by the [location-capacity](location-capacity.md) rule, so the study's "thirteenth Lantern Lake game" capacity test is already a property: `landLayout` returning null is caught by the lands test at every band. The build appends the game and runs that test first. It does not change `LAND_SPOTS`.
- **History on screen.** None spoken. The grown-up card carries one line, checked by the build against the [Water Road source check](water-road-6-8.md#aqueduct-source-check-2026-12-01) and the study's anchors, and cut if not supported: *Rome's water commissioner Frontinus wrote a book about the city's aqueducts; the architect Vitruvius set the order: public fountains first, then baths, then houses.*

## The model (`logic.ts`)

- **Points.** Each case is a set of named points with a **height** (a whole number, shown on the stone as a numeral, and by contour shading). There are five kinds:
  - `spring`: one, the source.
  - `basin`: a junction. Water passes straight through.
  - `fountain`: a public basin. It takes one unit and passes water on only once full, by overflow.
  - `bath`: takes one unit and passes nothing on.
  - `house`: takes one unit and passes nothing on.
- **Channel marks (slots).** Each case authors a list of unordered point pairs. A laid channel carries water from its higher end to its lower end. A channel between equal heights is **flat** and carries nothing. The **plan** is the set of laid channels; laying and lifting are free.
- **Wet points.** Starting from the spring, follow laid channels downhill, passing through the spring, basins and fountains and stopping at baths and houses. A point the walk reaches is wet.
- **Units, dry day and full day.** The spring's daily units are drawn as drops beside it.
  - **Dry day:** exactly as many units as there are fountains. On a dry day, water reaching a fork can go either way, so the rule has to hold **for every way the water could split**. The rule holds when no unit can reach a bath or house while any fountain is still not full.
  - **Full day:** the spring runs long enough to fill every outlet its channels reach. Water that spills down a dead-end channel costs nothing.
  - The study's "spring with so many units a day" lives here, and in the two-day animation.
- **`works(case, plan)`** is true when both of these hold:
  1. **Every outlet is wet** (the full day).
  2. **Fountains first:** for every bath or house X and every fountain F, every path of laid, falling channels from the spring to X passes through F. That is the dry-day condition exactly: a path that avoids F reaches X after filling at most every other fountain, which is at most one unit fewer than the dry day gives, so a unit could reach X before F is full. The test is to remove F from the network and check that no bath or house is still wet.

  Two consequences follow. All fountains lie on one falling chain from the spring, so they are passed in falling height order. Every bath and house hangs below the lowest fountain.
- **The least plan.** `least(case)` enumerates every subset of the case's slots, which is at most 2^18 = 262,144 sets and runs in milliseconds, and returns the working plans of smallest size. Each authored case has **exactly one**, pinned by test.
- **`fault(case, plan)`**, for the explanation after a failed opening. It returns the first problem in this order:
  1. `{ kind: 'dry', outlet, slot? }`: the first dry outlet in the case's outlet order. If a laid slot touches that outlet but cannot carry water into it, the fault also names the slot. A slot cannot carry water in if it is flat, runs uphill into the outlet, or starts at a bath or house.
  2. `{ kind: 'first', fountain, outlet }`: the highest fountain that some path skips, and the first bath or house that path reaches.
- **Seeded variation.** The seed may mirror the slope left to right. It also chooses which of two drawn house styles each house uses and shuffles the order in which the spring's drops sparkle. Heights, slots and every count below are invariant.

### Level 1, *Fountains first* (case `hillside`)

Points, as (x, y) on a 7 × 10 layout grid with y down, and height:

| Point | Kind | Height | (x, y) |
| --- | --- | --- | --- |
| S | spring | 9 | (0, 0.5) |
| A | basin | 7 | (3, 2) |
| F1 | fountain | 6 | (1, 2.5) |
| F2 | fountain | 5 | (2, 4) |
| C | basin | 5 | (5, 3) |
| D | basin | 4 | (2, 7) |
| B | bath | 3 | (0, 7.5) |
| H | house | 2 | (2, 9) |

Twelve slots: S–A, S–F1, A–F1, A–C, F1–F2, F1–B, C–F2 (flat), F2–B, F2–D, C–D, D–H, B–H.

The least plan, 5 channels, is **S–F1, F1–F2, F2–B, F2–D, D–H**. The traps:
- **F1–B** feeds the bath before the second fountain.
- **S–A, A–C, C–D** reaches the house past both fountains.
- **C–F2** is flat.
- **B–H** asks a bath to pass water on.

### Level 2, *Three fountains in a row* (case `terraces`)

| Point | Kind | Height | (x, y) |
| --- | --- | --- | --- |
| S | spring | 9 | (2.5, 0) |
| A | basin | 8 | (5, 0.5) |
| F1 | fountain | 7 | (0, 1.5) |
| F2 | fountain | 6 | (2.5, 2.5) |
| E | basin | 6 | (0, 4) |
| G | basin | 5 | (6, 4.5) |
| F3 | fountain | 4 | (3.5, 5.5) |
| K | basin | 3 | (5, 6.5) |
| B | bath | 2 | (0, 7.5) |
| H1 | house | 2 | (2, 8) |
| H2 | house | 1 | (3.5, 9) |

Eighteen slots: S–A, S–F1, A–F1, A–F2, F1–F2, F1–E, E–F2 (flat), E–G, E–F3, F2–G, G–F3, G–K, F3–K, F3–B, K–H1, K–H2, B–H1, H1–H2.

There is no channel straight from the second fountain to the third, so the chain needs basin G. The least plan, 8 channels, is **S–F1, F1–F2, F2–G, G–F3, F3–K, F3–B, K–H1, K–H2**. The traps:
- **A–F2** skips the first fountain.
- **F1–E, E–F3** skips the second.
- **G–K** hangs the houses above the third fountain.
- **E–F2** is flat.
- **H1–H2** asks a house to pass water on.

**Layout.** Both layouts were checked by script while writing this definition:
- No two slot segments cross.
- No point lies within 0.6 grid units of a slot it does not end.
- No two points are closer than 1.3.
- No two slot midpoints, and no midpoint and point, are closer than 0.8.
- A higher point is always drawn higher on screen (no ties across heights).

The coordinates fix the **topology and reading order**, not exact positions: no count depends on where a point is drawn. The build may stretch, shift or mirror points so long as these checks still hold at the real view sizes, and pins them as a layout test. Two places need that freedom:
- **The home corner.** Level 1's spring at (0, 0.5) and level 2's F1 at (0, 1.5) sit where `HOME_CORNER` is likely to be, so they are shifted clear, in both mirrors.
- **Landscape.** The design area is only 768 units tall, so a uniform unit is about 72 and points 1.3 apart are under 100. Landscape stretches the grid wider than tall where that keeps the checks. Failing that, it takes the grown-up fallback of zooming or scrolling a board that cannot fit. Upright needs no fallback: on the phone view (768 wide) a uniform unit of about 105 fits 100-unit points and 64-unit slot marks 0.8 units apart.

### Facts proved by exhaustive enumeration (checked by script while writing this definition; pin by test)

| | Level 1 | Level 2 |
| --- | --- | --- |
| Slots / subsets | 12 / 4,096 | 18 / 262,144 |
| Working plans | 68 | 280 |
| Least size, and how many | 5, exactly 1 | 8, exactly 1 |
| Working plans by size | 5:1, 6:7, 7:19, 8:24, 9:14, 10:3 | 8:1, 9:10, 10:39, 11:77, 12:84, 13:51, 14:16, 15:2 |
| Working plans above the least where **no single channel can be lifted** | exactly 1: S–A, A–F1 in place of S–F1 | exactly 1: S–A, A–F1 in place of S–F1 |
| Every slot laid | fails *fountains first* at F1 (the house via A–C–D) | fails *fountains first* at F1 (bath and both houses) |

The traps above give these results, pinned by test:

| Level | Plan | Result |
| --- | --- | --- |
| 1 | S–F1, F1–F2, F1–B, F2–D, D–H | `first` at F2, bath |
| 1 | S–F1, F1–F2, F2–B, B–H | `dry`, house |
| 1 | S–A, A–C, C–F2, S–F1, F2–B, F2–D, D–H | `dry`: F2 and everything below it, because C–F2 is flat |
| 2 | S–F1, F1–F2, F1–E, E–F3, F3–K, F3–B, K–H1, K–H2 | `first` at F2 |
| 2 | S–F1, S–A, A–F2, F2–G, G–F3, F3–K, F3–B, K–H1, K–H2 | `first` at F1 |
| 2 | S–F1, F1–F2, F2–G, G–K, K–H1, K–H2, G–F3, F3–B | `first` at F3, both houses |
| 2 | the least plan with K–H2 replaced by H1–H2 | `dry`, H2 |

## Screen and controls

- **Upright first** (the phone focus). The slope fills the screen above a footer strip. The footer holds:
  - the **channel counter**: "Channels: N" and, once known, "Fewest: M";
  - **Open the spring**;
  - **Show me**;
  - **Clear**.

  In landscape the footer becomes a right-hand panel. Layout comes from `view` in `resize()`, never from `window`.
- **Target sizes.** Points are at least 100 logical units at every view. Slot marks are tapped at their midpoints, where each has a lay/lift target. These targets are at least 100 units where the view allows, and never below 64, the grown-up band's minimum. No two targets overlap, and none overlaps `PET_CORNER` or `HOME_CORNER`. This is pinned at the four landscape views and the `UPRIGHT_VIEWS`.
- **Telling points apart.** Points are never told apart by colour alone. Each kind has its own shape: the spring is a rock with a falling line, a basin a plain ring, a fountain a bowl with a jet, the bath a long pool with steps, and a house a roof. The height numeral is on each stone. Flat slots look no different until water meets them; spotting them from the numerals is part of the puzzle.
- **Laying and lifting.** Tapping a slot mark lays a channel, with a stone sound on touch-down, and tapping it again lifts the channel. Neither is ever wrong, and the counter updates. Tapping a point speaks its kind and height ("Fountain, height six"). There are no drags.
- **Opening the spring** plays the **dry day** first. A number of drops equal to the fountain count runs down the laid channels, filling fountain basins in flow order and stopping at a flat or uphill channel with a small splash. Drops are routed so that what she sees matches the verdict:
  - When *fountains first* fails, the first drop goes along the path `fault` names, so she sees the bath or house drink early.
  - Otherwise drops fill the fountain chain in order and never enter a dead-end channel on the dry day. A plan with a spare dead end still shows every fountain running.

  Then the **full day** plays, filling every outlet the channels reach. Water travels by the scene-owned step player, and Open is disabled while it runs.
- Keys and a pad: arrows move a ring over points and slot marks in reading order; Enter taps; Esc goes through `App.escape()`.

## Accounting, help and finishing

- **A miss** is an opening of the spring where `works` is false. It counts one miss per opening, however many faults there are. The pet explains the `fault` by pointing at it, never at the answer:
  - dry outlet: "This one got no water." If the fault names a slot, the pet adds "That channel is flat", "That channel runs uphill" or "A bath passes no water on", as fits.
  - `first`: "On a dry day, this could drink before that fountain." The skipped fountain and the outlet both pulse.
- **A working plan with extra channels is never a miss and does not finish the round.** The water runs on both days, the town cheers briefly, and the counter shows "Fewest: M". Then the pet says one of two things:
  - If some single channel can be lifted with the plan still working, it says "It works! One of these channels isn't needed." It does not say which.
  - Otherwise it says "It works! A shorter plan takes a different way." This is the one plan per level that the table above pins.

  She keeps her plan and trims it. Lifting is free.
- **The finish** comes when an opening works with exactly the least number of channels. The water runs both days, the fountains sparkle, and `ctx.finish({ misses, hints })` is called once. One sticker, as for every game. Nothing is kept: no creation and no journal entry.
- **Hint rule (`channelHint`).** **Show me**, or the automatic glow after two misses, counts **1 hint** per use and makes one change in this order:
  1. glow the first slot of the least plan that is not laid ("Lay this one"), in the least plan's water order from the spring;
  2. otherwise, glow a laid slot outside the least plan ("Lift this one"), choosing first a slot that breaks *fountains first* and then the others in slot order.

  The study asks that a hint strictly reduce the candidate set. With one least plan, that is pinned as follows: the set of channels still to change, her plan's symmetric difference with the least plan, **shrinks by exactly one with every followed hint**, and every hint names a channel to lay that is in the least plan or one to lift that is not. Following hints from any plan, including the empty plan and the all-slots plan, finishes the level.
- **Clear** lifts every channel; it is not counted. There is no other undo, since lifting is the undo.

## Levels and bands

| Level | Name | What changes |
| --- | --- | --- |
| 1 | *Fountains first* | Two fountains, a bath and a house; one chain and a short fan below the last fountain |
| 2 | *Three fountains in a row* | Three fountains with no direct channel between the second and third; a basin bridges the gap, and two shortcuts skip a fountain |

**Bands.** `grownup` levels 1 to 2, the default: the study's audience is "M–G", and Two Tablets set the precedent. The build writes the `BandLevels` table, reads it with `rangeFor`, and gives `describeLevel` plain text:
- 1: `"Fountains first: lay the fewest falling channels so two fountains run before the bath and house"`
- 2: `"Three fountains in a row: bridge a gap with a basin and avoid the shortcuts that skip a fountain"`

## Rule tests (`logic.test.ts`)

- **Exhaustive counts.** For each level, enumerate every subset and assert the facts table: working-plan counts by size, one least plan equal to the authored list, and exactly one stuck plan above the least with its channels named. Run the check for the mirrored layout too.
- **`works` against a brute-force dry day.** For every plan where every outlet is wet (276 at level 1, 4,472 at level 2), search every way the dry day's drops could take forks. A fountain absorbs one drop and then overflows, a bath or house absorbs, and a dead end spills. Assert that some routing lets a bath or house drink while a fountain is not full exactly when *fountains first* fails. This agreement held on every one of those plans when checked by script while writing this definition.
- The trap plans above return the named faults.
- Flat slots (C–F2, E–F2) carry nothing in either direction, and a channel starting at a bath or house (B–H, B–H1, H1–H2) carries nothing onward.
- **Hints.** From the empty plan, from the all-slots plan and from each trap plan, repeated followed hints reach the least plan. The symmetric difference shrinks by one each time, and a hint never lifts a least-plan channel or lays one outside it.
- **Accounting.** A failed opening is one miss, whatever the number of faults. A working non-least opening is neither a miss nor a finish, and it chooses the correct one of the two lines. Laying, lifting, Clear and tapping points are never misses.
- **Layout (`commissionerLayout`).** The geometry facts above: no crossing segments, the point, midpoint and spacing distances, height order on screen, and target sizes at every landscape and upright view clear of the corners.

## Ghost finger, how-to card, voice and registration

- **Ghost finger.** The `autotouch()` bot plays one wrong opening and then the finish:
  - Level 1: lay S–F1, F1–F2, F1–B, F2–D and D–H, then open the spring. The fault is `first` at F2, for the bath. Lift F1–B, lay F2–B, and open again to finish.
  - Level 2: lay S–A, A–F2, F2–G, G–F3, F3–K, F3–B, K–H1, K–H2 and S–F1, then open the spring. The fault is `first` at F1. Press **Show me**, which glows F1–F2, and lay it. Lift S–A and A–F2, and open again to finish.
- **How-to card** (`howto.ts`, level-scoped):
  - level 1: "Tap the marks to lay channels downhill. Every fountain must run before the bath and the house. Use as few channels as you can."
  - level 2: "Water only runs down, so the fountains go highest to lowest. A basin can bridge a gap."
- **Voice lines** in `voice.ts`:
  - the instruction the pet repeats: "Bring water to the town. Fountains first, and as few channels as you can."
  - the point names with height: "Fountain, height six"
  - the fault lines and the two works-with-extras lines above
  - the hint lines: "Lay this one." and "Lift this one."
  - the finish line: "Fewest channels. The fountains run first."

  Run `node scripts/content-barrels.mjs` after.
- **Registration.** `src/games/water-commissioner/index.ts` exports a `GameModule` listed last in Lantern Lake's `games`, with:
  - `challenge: 'space'` and skills `planning`, `logic`, as Island Bridges has;
  - `region` copied from the Lantern Lake puzzle it most resembles, or else Two Tablets';
  - a hub icon (a fountain bowl under a falling channel) and sticker art (three stacked fountain bowls overflowing into each other).

  The id `water-commissioner` is stable. There is no save field, no pin special case, and no tie to Water Road's levels or pins.
- **Co-play and off-screen.**
  - Co-play: one person reads the heights aloud while the other lays channels, and they argue the shortcut together.
  - Off-screen: pour water down a sloping tray of paper cups joined by straws or folded-card gutters, and see which cup fills first.
- **Couch play.** None. The couch catalog (`src/couch/`) is a separate route, and a one-player network puzzle with a moving ring has nothing for a shared screen, so it is not offered there and [COUCH-PLAY](../COUCH-PLAY.md) needs no change. A couch version would be its own definition: for example, two commissioners race to the least plan on mirrored slopes.

## Check tier (for the build)

This is a new game, so the build runs:
- the lands test at every band after appending to Lantern Lake;
- typecheck;
- unit tests (the enumeration takes milliseconds);
- **one** filtered scripted play of level 1 and level 2, with one wrong opening, one works-with-extras opening and one hint;
- one upright phone screenshot (390 × 844);
- `fingerdemo` at level 2;
- `npm run game-docs`.

`npm run build` is needed only if shared files or assets change. The registry's upright-ready list gains the game, since it is built upright first. Docs: the game's page `docs/games/water-commissioner.md`, the study's AM5 row as built, and a verification entry.

## Level 3, *One fountain too high* (case `knoll`)

Defined 2026-12-08 from the *More cases* open decision below ([PR #2938](https://github.com/rjdunlap/neo/pull/2938), branch `claude/nightly-define-water-commissioner-cases`); **built 2026-12-07** ([PR #2941](https://github.com/rjdunlap/neo/pull/2941), [game page](../games/water-commissioner.md)). Of the three later cases that decision names, this is the one picked: **a spring too low for one fountain, so that fountain must be left dry and said so**. Two springs and a seeded generator stay later (see *Open decisions*).

**What changes.** A fountain stands on a knoll **higher than the spring**. No channel can ever bring water up to it, so the town's rule cannot mean "this fountain before the bath". The commissioner's job is to see that from the numerals, **hang a dry sign** on that fountain, and lay the fewest channels for everything else. The learning is the edge of the rule: *fountains first* is about the fountains the spring can reach, and an honest plan says which ones it cannot reach instead of pretending.

### Points and slots

| Point | Kind | Height | (x, y) |
| --- | --- | --- | --- |
| FX | fountain | 9 | (5.5, 0) |
| S | spring | 8 | (2.5, 0.8) |
| A | basin | 7 | (0.5, 2) |
| F1 | fountain | 6 | (2.5, 3) |
| C | basin | 5 | (5.5, 3.5) |
| F2 | fountain | 4 | (1.5, 5) |
| D | basin | 3 | (4, 6.5) |
| B | bath | 2 | (0, 7) |
| H1 | house | 1 | (1.5, 8.5) |
| H2 | house | 1 | (4.5, 9) |

Seventeen slots: S–FX (uphill), FX–C (falls, but FX is never wet), S–A, S–F1, S–C, A–F1, A–B, F1–F2, F1–C, C–F2, C–D, F2–B, F2–D, D–H1, D–H2, B–H1, H1–H2 (flat).

The least plan, 6 channels, with the dry sign on FX: **S–F1, F1–F2, F2–B, F2–D, D–H1, D–H2**. The traps:
- **S–FX** runs uphill: the obvious try for a commissioner who thinks the knoll fountain must run first.
- **FX–C** looks like it feeds C from the top fountain, but FX never has water.
- **S–C, C–F2** reaches F2 past F1; **C–D** reaches the houses past F2; **A–B** feeds the bath past both.
- **B–H1** asks a bath to pass water on; **H1–H2** is flat.

The layout passes every check in *Layout* above (no crossings, 0.6 point–slot clearance, 1.3 point spacing, 0.8 midpoint spacing, higher drawn higher, with H1 and H2 level). The build keeps the same freedom to stretch, shift or mirror, and pins it in the layout test. FX at the top right and A at the left keep the home corner clear in the unmirrored layout; the mirrored layout shifts A as levels 1–2 do.

### Rule changes (`logic.ts`), level 3 only in effect

- **Reachable.** `reachable(case)` is `wet(case, every slot)`: the outlets some plan could water. At levels 1–2 every outlet is reachable, so nothing below changes there. At level 3 FX is the only unreachable outlet.
- **Dry signs.** The plan gains `signs`, a set of fountains marked *left dry*. Signs exist only at level 3 in play; the model allows them at every level so one code path serves all three.
- **`fault(case, plan, signs)`** checks, in this order, then falls through to the existing order:
  1. `{ kind: 'signed', fountain }`: a signed fountain that is reachable ("Water can reach this fountain, so it must run.").
  2. `{ kind: 'unsaid', fountain }`: an unreachable fountain without a sign ("No channel can bring water up to this fountain.").
  3. `dry`, over **reachable** outlets only (FX is never a `dry` fault).
  4. `first`, over **reachable** fountains only. An unreachable fountain is skipped: without this, FX would make every plan fail, since removing it from the network changes nothing.

  Signed comes before dry so that signing a reachable fountain to dodge the rule is named for what it is, not as "this one got no water".
- **Dry day.** The spring's units equal the number of **reachable** fountains (two at level 3). Level 1–2 counts are unchanged.
- **`least`, `verdict`** enumerate channels with the correct signs held fixed: signs cost nothing and are not counted as channels. The finish needs the correct signs and the least channel count.
- **`channelHint`** fixes signs first, one per hint, then channels as before: (0a) glow the sign tab of an unsigned unreachable fountain ("This one can't get water. Hang the sign."), (0b) glow a wrongly hung sign ("Take this sign down."), then rules 1–2. The pinned property becomes: the symmetric difference of (channels ∪ signs) with (least plan ∪ correct signs) shrinks by exactly one with every followed hint.

### Facts proved by exhaustive enumeration (checked by script while writing this, over all 2^17 = 131,072 channel subsets with the sign on FX; pin by test)

| | Level 3 |
| --- | --- |
| Unreachable outlets | FX only |
| Plans that wet every reachable outlet | 6,448 |
| Working plans | 1,008 |
| Working plans by size | 6:1, 7:13, 8:67, 9:180, 10:281, 11:265, 12:149, 13:46, 14:6 |
| Least size, and how many | 6, exactly 1 |
| Working plans above the least where **no single channel can be lifted** | exactly 3: S–A, A–F1 in place of S–F1; F1–C, C–F2 in place of F1–F2; both swaps together |
| Every slot laid | fails *fountains first* at F1 |
| Brute-force dry day (every way two drops can fork) agrees with *fountains first* | on all 6,448 plans that wet every reachable outlet |

Any plan containing S–FX or FX–C is never stuck: either channel can always be lifted, since neither carries water. So the "A shorter plan takes a different way" line is said for exactly the three stuck plans.

The traps give these results, pinned by test:

| Plan (channels) | Signs | Result |
| --- | --- | --- |
| the least plan | none | `unsaid`, FX |
| the least plan | FX and F1 | `signed`, F1 |
| the least plan plus S–FX, FX–C, C–F2 | FX | works, `extra` |
| FX–C, C–F2, F2–B, F2–D, D–H1, D–H2 | FX | `dry`, F1 (nothing leaves the spring) |
| S–F1, S–C, C–F2, F2–B, F2–D, D–H1, D–H2 | FX | `first` at F1: bath and both houses |
| S–F1, F1–F2, F2–B, F1–C, C–D, D–H1, D–H2 | FX | `first` at F2: both houses |
| S–F1, F1–F2, S–A, A–B, F2–D, D–H1, D–H2 | FX | `first` at F1: bath |
| the least plan with D–H1 replaced by B–H1 | FX | `dry`, H1 |
| the least plan with D–H2 replaced by H1–H2 | FX | `dry`, H2 |

### Screen, voice and how-to

- **The dry sign.** At level 3 only, every fountain (FX, F1, F2) carries a small paper tag hanging below its stone, blank by default, so the tag itself gives nothing away. Tapping the tag toggles a crayon sign showing a drop crossed out. The tag's target is at least 64 units, clear of every point, slot midpoint and the corners, pinned with the other targets at every view. Keys and pad: tags join the reading-order ring after their fountain. Tapping the fountain stone still speaks its kind and height ("Fountain, height nine").
- **Opening the spring** with FX signed: the sign sways, the drops never go near the knoll, and the two days play as before. With FX unsigned, the opening is a miss: the pet points at FX and the spring and says the `unsaid` line; S–FX, if laid, also gets "That channel runs uphill".
- **Voice lines** (new, in `voice.ts`; `water-commissioner.*` lines are unrendered, so new unslotted lines are fine): `unsaid` "No channel can bring water up to this fountain."; `signed` "Water can reach this fountain, so it must run."; hints "This one can't get water. Hang the sign." and "Take this sign down."; level 3 finish "Fewest channels. Every fountain that can run, runs first."
- **How-to card** level 3: "A fountain higher than the spring can never run. Hang its dry sign, then lay the fewest channels for the rest."
- **`describeLevel(3)`**: `"One fountain too high: hang a dry sign on the fountain the spring can't reach, then lay the fewest channels"`.
- **Bands.** `grownup` 1–3 (`TOP = 3`). No school access change.
- **Ghost finger, level 3.** Lay the least plan in water order and open: the `unsaid` miss. Tap FX's tag, open again to finish. The how-to card's ghost plays the clean version (tag first, then the least plan, then Open), as levels 1–2 do.

### Check tier (for the build)

New level on the existing interaction plus one new control (the tag): typecheck; the game folder's unit tests with the level-3 enumeration, brute-force dry day, trap faults, sign hints and layout (the enumeration is 131,072 plans, well under a second); levels 1–2 counts unchanged; one filtered scripted play of level 3 (`watercommissioner` suite) with the unsigned miss, one works-with-extras opening and a sign hint; one upright phone screenshot (390 × 844); `fingerdemo` at level 3; `npm run game-docs`.

## Level 4, *Two springs* (case `quarters`)

Defined 2026-12-08 from the *More cases* open decision below ([PR #2986](https://github.com/rjdunlap/neo/pull/2986), branch `claude/define-water-commissioner-two-springs`). **Built 2026-12-08** ([PR #2992](https://github.com/rjdunlap/neo/pull/2992), [game page](../games/water-commissioner.md)): every count and trap below matched on the first run. The wall runs from just below basin D down between the two houses, and a stone over the guide's corner moves right as the home corner does (the mirrored east house on the captioned phone).

**What changes.** The town has two springs and two quarters, west and east. Each fountain, bath and house belongs to one quarter. The town's rule now reads: **each quarter's fountains run before any bath or house in that quarter**, whichever spring the water comes from. The west spring stands high above the west quarter; the east spring is lower and closer to the east fountain. The commissioner decides which spring serves which quarter, where channels **split** to feed two outlets, and where they may **join**: joining two springs' water above a quarter's fountains is fine, but joining it below them lets one quarter's water reach the other quarter's houses past their fountain. The learning is the same order constraint over a network with two sources: the rule is about each quarter's fountains, so the commissioner checks every path into a quarter, from either spring.

**The reading taken (the open decision's question).** The open decision asked whether *fountains first* holds for each spring's water separately or for all of it together. This definition takes a third reading, **per quarter**, and records why:
- **All together** (every bath and house after every fountain, town-wide) makes this slope unsolvable: the west quarter's lower fountain F2 and the east fountain F3 stand at the same height, so no falling chain can pass both, and the enumeration finds **no** working plan. On slopes where a joint chain does exist, the second spring can only join at or above the top fountain, so the least plan never needs it.
- **Each spring separately** (a spring's baths and houses wait only for the fountains that spring's water happens to reach) has a loophole: lay the second spring straight to a house and never to a fountain, and the house drinks first on a dry day with nothing to wait for.
- **Per quarter** has neither problem. Where a fountain stands decides whose water must pass it, so no plan can dodge it, and each quarter can have its own spring. At levels 1–3 every point is in one quarter, so the rule there is unchanged.

This is the definition's default, reversible before the build (see *Open decisions*).

### Points and slots

| Point | Kind | Quarter | Height | (x, y) |
| --- | --- | --- | --- | --- |
| S1 | spring | none | 9 | (2, 0) |
| A | basin | none | 8 | (4.5, 1) |
| S2 | spring | none | 7 | (6.5, 2) |
| F1 | fountain | west | 7 | (0.5, 2.5) |
| E | basin | none | 6 | (4, 3.5) |
| F2 | fountain | west | 5 | (1.5, 5) |
| F3 | fountain | east | 5 | (5.5, 4.5) |
| D | basin | none | 3 | (3.5, 7) |
| B | bath | west | 3 | (0, 7.5) |
| H1 | house | west | 2 | (1.5, 9) |
| H2 | house | east | 1 | (5.5, 9.5) |

Springs and basins belong to no quarter: water passes through them.

Seventeen slots: S1–F1, S1–A, A–F1, A–E, S2–E, S2–F3, F1–F2, E–F2, E–F3, F2–F3 (flat), F2–B, F2–D, F3–D, F3–H2, D–H1, D–H2, B–H1.

The least plan, 7 channels: **S1–F1, F1–F2, F2–B, F2–D, D–H1** from the west spring, and **S2–F3, F3–H2** from the east spring. The traps:
- **S2–E, E–F2** joins the east spring's water into the west chain below F1, so the bath and the west house can drink before F1.
- **F2–D, D–H2** (or **F3–D, D–H2**) joins at basin D below the fountains: west water reaches the east house past F3.
- **F3–D, D–H1** feeds the west house from the east quarter, past F1 and F2.
- **F2–F3** is flat: the joint-reading try of hanging the east fountain below the west one.
- **B–H1** asks a bath to pass water on.
- **S1–A, A–E, E–F3** works, but serves the east fountain from the west spring in three channels where the east spring needs one.

The layout passes every check in *Layout* above (no crossings, 0.6 point–slot clearance, 1.3 point spacing, 0.8 midpoint spacing, higher drawn higher), checked by script while writing this, for the mirrored layout too. The build keeps the same freedom to stretch, shift or mirror and pins it in the layout test. F1 at the left keeps the home corner clear unmirrored, as level 3's A does; the mirrored layout puts S2 there and shifts it as levels 1–2 shift their corner points.

### Rule changes (`logic.ts`), level 4 only in effect

- **Quarters.** Each outlet gains an optional `quarter`; points without one (levels 1–3) share a single quarter, so nothing changes there.
- **Springs.** `wet`, `reachable` and the drop walk start from every spring. A spring passes water on like a basin, and no slot carries water into a spring.
- **Fountains first,** per quarter: for every bath or house X and every reachable fountain F **in X's quarter**, every path of laid, falling channels **from any spring** to X passes through F. The test is to remove F and check that no bath or house of F's quarter is still wet.
- **Dry day.** As at levels 1–3, the town gets exactly as many drops as there are reachable fountains (three at level 4), now one shared pool: each drop may come from either spring. The dry-day condition is: no bath or house drinks while a fountain of its own quarter is not full. The per-quarter rule is that condition exactly. A path from either spring that avoids F passes at most the other two fountains, so all three drops can come from that spring, fill those two and reach X before F is full. Conversely, a drop passes F only once F is full.
- **`fault`.** The order is unchanged (`dry`, then `first`). `first` scans the springs from higher to lower and, for each, the fountains from highest to lowest, and names the first fountain some path from that spring skips, with the first bath or house of that fountain's quarter that the path reaches, in the case's outlet order. `first` gains a `spring` field so the pet can point at where the water comes from.
- **`least`, `verdict`** enumerate the 2^17 = 131,072 channel subsets as before. There are no signs at level 4.
- **`channelHint`**: the "water order" of rule 1 walks the least plan from the higher spring first (S1–F1, F1–F2, F2–B, F2–D, D–H1), then from the lower spring (S2–F3, F3–H2), breadth first, ties broken by slot order. Rule 2 and the pinned property (the symmetric difference with the least plan shrinks by exactly one with every followed hint) are unchanged.

### Facts proved by exhaustive enumeration (checked by script while writing this, over all 2^17 = 131,072 channel subsets; pin by test)

The script first reproduced the published counts for levels 1 and 3 (68 and 1,008 working plans, and the brute-force agreement on 276 and 6,448 plans).

| | Level 4 |
| --- | --- |
| Unreachable outlets | none |
| Plans that wet every outlet | 5,220 |
| Working plans | 268 |
| Working plans by size | 7:1, 8:10, 9:41, 10:80, 11:81, 12:43, 13:11, 14:1 |
| Least size, and how many | 7, exactly 1 (uses both springs) |
| Working plans that use no channel from the east spring | 12, the shortest 9 channels (2 such plans) |
| Working plans that use no channel from the west spring | none (F1 is out of the east spring's reach) |
| Working plans above the least where **no single channel can be lifted** | exactly 5: S1–A, A–F1 in place of S1–F1; S1–A, A–E, E–F3 in place of S2–F3; S2–E, E–F3 in place of S2–F3; the first swap with each of the other two |
| Every slot laid | fails *fountains first* at F1 (the bath and the west house, from the west spring via A–E–F2) |
| Brute-force dry day (three drops, each from either spring, every way they could fork) agrees with the per-quarter rule | on all 5,220 plans that wet every outlet |
| Under the joint reading (every fountain before every bath and house) | no working plan |

The traps give these results, pinned by test:

| Plan | Result |
| --- | --- |
| the least plan | works, finish |
| the least plan with S2–E and E–F2 added | `first` at F1, from the east spring: bath and the west house |
| S1–F1, F1–F2, F2–B, F2–D, D–H1, D–H2, S2–F3 | `first` at F3, from the west spring: the east house |
| the least plan with F3–D and D–H2 in place of F3–H2 | `first` at F3, from the west spring: the east house |
| S1–F1, F1–F2, F2–B, S2–F3, F3–H2, F3–D, D–H1 | `first` at F1, from the east spring: the west house |
| the least plan with F2–F3 and F3–H2 in place of S2–F3 | `dry`, F3 (the flat channel) |
| the least plan with B–H1 in place of F2–D, D–H1 | `dry`, H1 |
| the least plan with S1–A, A–E, E–F3 in place of S2–F3 | works, stuck: "A shorter plan takes a different way" |
| the least plan with S2–E, E–F3 added | works, `extra` |

### Screen, voice and how-to

- **The quarters on screen.** Never by colour alone: every fountain, bath and house carries its quarter's pennant (west a triangle, east a swallowtail), and a faint low wall runs down the lower slope between the quarters. The wall is drawing only; channels cross it, and the build places it so it crosses no point and no slot mark, pinned in the layout test. Tapping a point speaks its quarter: "Fountain, height five, east quarter."
- **Two springs** share the day's three drops, drawn in a row between them. On opening, each drop leaves from a spring whose water, in her plan, reaches the highest fountain not yet full (ties in the case's point order; the higher spring when both reach it) and is routed to that fountain, so a working plan's dry day shows only fountains filling, as at levels 1–3. When *fountains first* fails, the first drop instead leaves from the spring `fault` names along the path it names, so she sees the bath or house drink early.
- **The `first` explanation** points at the skipped fountain, the outlet and the spring the water came from. New line: "On a dry day, this could drink before its own quarter's fountain." The other fault, hint and works-with-extras lines are unchanged.
- **Voice lines** (new, in `voice.ts`; unrendered, like level 3's): the level 4 instruction the pet repeats, "Two springs. Each quarter's fountains run before its own baths and houses."; the quarter names "west quarter" and "east quarter" for point taps; the `first` line above; the level 4 finish line, "Fewest channels. Each quarter's fountains run first."
- **How-to card** level 4: "Two springs, two quarters. Each quarter's fountains must run before its own bath and houses. Join channels above the fountains, never below."
- **`describeLevel(4)`**: `"Two springs: serve two quarters with the fewest channels, each quarter's fountains before its own baths and houses"`.
- **Bands.** `grownup` 1–4 (`TOP = 4`). No school access change.
- **Ghost finger, level 4.** Lay S1–F1, F1–F2, F2–B, F2–D, D–H1, D–H2 and S2–F3, then open the spring: the `first` miss at F3 for the east house, west water having joined at D. Lift D–H2, lay F3–H2 and open again to finish. The how-to card's ghost plays the clean version: the least plan in water order, then Open.

### Check tier (for the build)

A new level on the existing interaction, with no new control (the pennants and wall are drawing): typecheck; the game folder's unit tests with the level-4 enumeration, the brute-force dry day, the joint-reading count, the trap faults, hints from the empty, all-slots and trap plans, and the layout with the wall; levels 1–3 counts unchanged; one filtered scripted play of level 4 (`watercommissioner` suite) with one wrong opening and one works-with-extras opening; one upright phone screenshot (390 × 844); `fingerdemo` at level 4; `npm run game-docs`.

## Level 5, *A new slope* (seeded slopes)

Defined 2026-12-08 from the *More cases* open decision below ([PR #2997](https://github.com/rjdunlap/neo/pull/2997), branch `claude/define-water-commissioner-seeded-slopes`). **Built 2026-12-08** in [PR #3004](https://github.com/rjdunlap/neo/pull/3004). The build's generator reproduces both replay slopes and every bank row as written, so the bank is the one below. Two build notes:

- **The wall has gates.** Checked in pixels, the grid wall rule in step 7 is not enough: a mark can slide onto the line, and a house–bath channel often crosses it low down, so six of the eight two-spring entries failed the upright test's wall clearance. Rather than drop them, the layout draws the case's wall as runs. A gap opens wherever a stone or mark sits on the line, like a gate for the channel crossing there. The upright test checks every run is clear and that at least 100 units and 45% of the wall's height are drawn, at every view and both mirrors. Level 4's wall is one clear run, unchanged. A wall whose bottom would sit below the lowest row stops 0.3 below it, so it stays on screen.
- **The shapes alternate per session, not per visit.** The shell gives a round no visit index, so level 5 remembers the previous slope for as long as the app is open. The first level 5 round after opening the app has one spring, and later rounds alternate and never repeat the previous slope.

**What changes.** Every round is a new town. A seeded generator lays out a slope with **one spring** (like levels 1–2) or **two springs and two quarters** (like level 4): points, heights and channel marks. It keeps the slope only if exhaustive search proves the puzzle as good as an authored one. The rules, screen, accounting, hints and explanations are those of levels 1–4 unchanged. The new things are the generator, its rejection rule and a pinned bank of accepted seeds. The learning stays the same. What is new for the commissioner is reading an unfamiliar slope from the numerals alone, with no remembered answer.

**Why a bank, not a scan at round start.** Most seeds are rejected: about 1 in 94 for one spring and 1 in 368 for two. Proving one seed means enumerating up to 2^16 plans, so scanning at round start would take seconds. Scanning the seed ranges below took 25 s and 82 s on this Mac. So `logic.ts` pins the accepted seeds, and the rule tests regenerate and **re-prove every bank entry** (re-proving one takes milliseconds: 91 ms and 26 ms for the two replay slopes below). A round only ever plays a proved case. The tests never re-scan the seed range.

### The generator, `slope(seed, shape)`

Deterministic in `seed` through `Rng` (`src/engine/random.ts`), drawn in exactly this order so a seed replays:

1. **Counts.** One spring: `nf = int(2, 3)` fountains, `nh = int(1, 2)` houses, `nb = int(2, 4)` basins, and one bath. Two springs: `nfw = int(1, 2)` west fountains, then (after the placements in step 2) `nb = int(2, 3)` basins. There is always one east fountain, one west bath, one west house and one east house.
2. **Placement.** `place(kind, rows, xs)` tries up to 60 times: `y = int(r0, r1)`, then `x = int(2·x0, 2·x1) / 2` (half-unit columns). It keeps the first spot at least 1.3 from every placed point. Height is `10 − y`, so a higher point is always drawn higher and points on one row are level. If a point cannot be placed, the seed is rejected (*crowded*; this never happened in the scans below). The order and ranges, as rows / columns:
   - **One spring:** spring 0 / 1–5; each fountain 1–6 / 0–6; the bath 5–9 / 0–6; each house 6–9 / 0–6; each basin 1–8 / 0–6.
   - **Two springs:** S1 0 / 0.5–3; S2 1–2 / 4–6.5; each west fountain 1–6 / 0–3; the east fountain 2–6 / 4–6.5; the bath (west) 5–9 / 0–3; the west house 6–9 / 0–3; the east house 6–9 / 4–6.5; then `nb` and each basin 1–8 / 0–6.5 (basins belong to no quarter).
3. **Reading order and names.** Points are sorted by `y`, then `x`, and renamed in that order:
   - fountains F1, F2, … (F1 the highest);
   - houses H, or H1, H2;
   - basins A, C, D, E, G;
   - springs S, or S1, S2.

   At two springs, F1 may stand in either quarter; the pennant says which.
4. **Channel marks.** Take every pair of points at most 4.5 apart (pairs in sorted order), shuffle the list with `rng.shuffle`, and walk it, keeping a pair while fewer than 16 are kept and all of these hold:
   - no other point lies within 0.6 of its segment;
   - it crosses no kept slot it does not share an end with;
   - its midpoint is at least 0.8 from every kept slot's midpoint and from every point.

   The kept slots are then sorted by their two point indices. They pass the definition's *Layout* checks by construction, except the home corner, which step 6 checks.
5. **The least plan.** Enumerate all 2^n plans with `works` (no dry signs: step 6 rejects any slope with an unreachable outlet). The single least plan is stored **in water order**: breadth first from the higher spring, then from the lower, ties by slot order, as level 4 orders it. This order matters because `channelHint` lays the first missing least-plan channel in this order.
6. **The rejection rule.** Reject the seed, in this order, if:
   - fewer than **12** slots were kept;
   - any fountain, bath or house is **unreachable** (no dry signs at this level);
   - laying **every** slot already works, so there is no shortcut to avoid;
   - **no** plan works;
   - the least plan is **not unique**;
   - the least plan has fewer than **5** or more than **9** channels;
   - more than **3** working plans above the least are **stuck**, meaning no single channel can be lifted (the authored levels have 1, 1, 3 and 5; the bound keeps "A shorter plan takes a different way" rare);
   - fewer than **5** slots lie outside the least plan (too few traps);
   - **no trap of the same size:** no plan of at most the least size waters every outlet yet fails *fountains first*. That is the authored levels' signature shortcut, like level 1's F1–B. Without one, the least plan is just the cheapest way to get water anywhere, and the rule costs nothing;
   - the least plan uses **no basin**, so the puzzle is only the fountain chain;
   - (two springs) the least plan does not use **both springs**;
   - (two springs) there is **no wall**, as described below;
   - the **layout** fails: the upright test's checks (points 100, marks at least 64, no overlaps, inside the view and clear of the corners, no stone on a channel it does not end) fail at any `UPRIGHT_VIEWS` or landscape view, mirrored or not.

   A further rule was tried and dropped: requiring the fewest channels that water every outlet to be fewer than the least plan. It rejected nearly every slope, and the authored levels do not meet it either.
7. **The wall** (two springs). The case carries its own wall polyline in grid units. Level 4's fixed `WALL` in `layout.ts` moves into `QUARTERS` as its `wall`, so one code path draws both. For a generated slope, try `wx` from 0.5 to 6.5 in steps of 0.25. Take the first vertical line `(wx, 5)–(wx, 9.8)` that meets all of these:
   - every quartered point with `y ≥ 5` lies on its own quarter's side;
   - every point with `y ≥ 4.4` is at least 0.6 from the line;
   - every slot midpoint with `y ≥ 4.55` is at least 0.45 from it.

   The scan checked these in grid units. The build's upright test checks the wall in pixels for every bank case. If an entry fails there, the build drops it and re-scans by the same rule.

### The bank and the replay slopes

The scan took the first 16 accepted one-spring seeds and the first 8 accepted two-spring seeds, from seed 1 up. Every count was enumerated while writing this. Each row is pinned by test: least size, working plans, stuck plans, the number of same-size traps, and for two springs the wall `wx`.

**One spring** (seeds 1–1,499 scanned; 16 accepted). Rejections: 728 too few slots, 498 unreachable, 213 unsolvable, 18 tied least, 9 no basin, 6 layout, 5 no same-size trap, 4 least size, 2 stuck.

| Seed | Points | Slots | Working | Least | Stuck | Same-size traps | Least plan (water order) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 379 | 8 | 15 | 156 | 5 | 0 | 1 | S–A, A–F1, F1–F2, F2–B, F2–H |
| 569 | 10 | 16 | 42 | 6 | 0 | 19 | S–F1, F1–F2, F2–F3, F3–D, D–H, D–B |
| 605 | 9 | 16 | 374 | 5 | 2 | 2 | S–F1, F1–F2, F2–D, D–H, D–B |
| 829 | 9 | 15 | 28 | 7 | 0 | 3 | S–A, A–F1, F1–F2, F2–F3, F3–H1, F3–H2, F3–B |
| 832 | 9 | 12 | 12 | 6 | 0 | 3 | S–F1, F1–F2, F2–F3, F3–C, F3–B, C–H |
| 922 | 9 | 13 | 80 | 6 | 1 | 1 | S–F1, F1–F2, F2–F3, F3–B, F3–D, D–H |
| 1002 | 9 | 12 | 16 | 6 | 0 | 3 | S–F1, F1–F2, F2–B, F2–H1, F2–D, D–H2 |
| 1157 | 8 | 13 | 25 | 5 | 0 | 3 | S–C, C–F1, F1–F2, F2–B, F2–H |
| 1172 | 9 | 15 | 364 | 5 | 1 | 1 | S–F1, F1–F2, F2–C, C–H, C–B |
| 1182 | 8 | 12 | 9 | 6 | 1 | 3 | S–F1, F1–F2, F2–F3, F3–C, F3–H, C–B |
| 1223 | 8 | 13 | 72 | 5 | 1 | 1 | S–F1, F1–F2, F2–C, C–B, C–H |
| 1299 | 9 | 13 | 8 | 7 | 0 | 7 | S–A, A–D, D–F1, F1–F2, F2–F3, F3–B, F3–H |
| 1303 | 9 | 14 | 20 | 6 | 0 | 7 | S–F1, F1–F2, F2–C, C–F3, F3–B, F3–H |
| 1417 | 9 | 13 | 48 | 6 | 0 | 1 | S–F1, F1–F2, F2–B, F2–H1, F2–C, C–H2 |
| 1436 | 8 | 12 | 20 | 5 | 0 | 3 | S–F1, F1–F2, F2–C, C–H, C–B |
| 1499 | 11 | 16 | 176 | 7 | 1 | 1 | S–F1, F1–F2, F2–F3, F3–H1, F3–E, E–H2, E–B |

**Two springs** (seeds 1–2,942 scanned; 8 accepted). Rejections: 1,577 unreachable, 685 too few slots, 346 unsolvable, 193 tied least, 30 stuck, 26 no wall, 24 one spring enough, 19 no basin, 17 every slot works, 13 no same-size trap, 3 layout, 1 too few traps.

| Seed | Points | Slots | Working | Least | Stuck | Same-size traps | Wall `wx` | Least plan (water order) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 321 | 10 | 13 | 100 | 6 | 3 | 1 | 4.25 | S1–F1, F1–B, F1–H1, S2–F2, F2–D, D–H2 |
| 848 | 10 | 14 | 8 | 8 | 0 | 5 | 3.75 | S1–F1, F1–F2, F2–B, F2–H1, S2–A, A–F3, F3–C, C–H2 |
| 910 | 10 | 16 | 60 | 7 | 2 | 5 | 3.75 | S1–F1, F1–A, A–H1, A–B, S2–C, C–F2, F2–H2 |
| 1737 | 10 | 13 | 4 | 7 | 0 | 11 | 3.25 | S1–C, C–F2, F2–F3, F3–H1, F3–B, S2–F1, F1–H2 |
| 1959 | 10 | 13 | 80 | 6 | 1 | 10 | 3.75 | S1–F1, F1–B, F1–C, C–H1, S2–F2, F2–H2 |
| 2068 | 11 | 16 | 440 | 7 | 3 | 1 | 3.25 | S1–F1, F1–F2, F2–H1, F2–B, S2–C, C–F3, F3–H2 |
| 2246 | 9 | 13 | 16 | 6 | 0 | 5 | 3.75 | S1–F1, F1–A, A–H1, A–B, S2–F2, F2–H2 |
| 2942 | 10 | 12 | 32 | 6 | 0 | 1 | 4.25 | S1–C, C–F2, F2–H1, F2–B, S2–F1, F1–H2 |

"Working" counts every working plan. "Same-size traps" counts plans of at most the least size that water every outlet and fail *fountains first*.

**Replay slopes.** Two seeds are pinned point for point, so the build can show its generator reproduces this one:

*Seed 379, one spring:*

| Point | Kind | Height | (x, y) |
| --- | --- | --- | --- |
| S | spring | 10 | (3, 0) |
| A | basin | 8 | (3, 2) |
| C | basin | 7 | (5, 3) |
| F1 | fountain | 6 | (0, 4) |
| D | basin | 6 | (2.5, 4) |
| F2 | fountain | 4 | (3.5, 6) |
| B | bath | 3 | (5.5, 7) |
| H | house | 2 | (2, 8) |

Fifteen slots: S–A, S–C, A–C, A–F1, A–D, C–D, C–F2, C–B, F1–D (flat), F1–F2, F1–H, D–F2, F2–B, F2–H, B–H. The least plan is S–A, A–F1, F1–F2, F2–B, F2–H. Its one same-size trap is **F1–H in place of F2–H** (`first` at F2, the house). Other traps: S–C, C–F2 skips F1; A–D, D–F2 skips F1; F1–D is flat; B–H asks a bath to pass water on.

*Seed 1737, two springs* (wall `wx` 3.25):

| Point | Kind | Quarter | Height | (x, y) |
| --- | --- | --- | --- | --- |
| S1 | spring | none | 10 | (1, 0) |
| A | basin | none | 9 | (5.5, 1) |
| C | basin | none | 8 | (0.5, 2) |
| S2 | spring | none | 8 | (6.5, 2) |
| F1 | fountain | east | 6 | (6.5, 4) |
| F2 | fountain | west | 5 | (1, 5) |
| F3 | fountain | west | 4 | (2.5, 6) |
| H1 | house | west | 3 | (1, 7) |
| H2 | house | east | 3 | (5.5, 7) |
| B | bath | west | 1 | (2, 9) |

Thirteen slots: S1–C, C–F2, C–F3, S2–F1, F1–F3, F1–H2, F2–F3, F2–H1, F3–H1, F3–H2, F3–B, H1–B, H2–B. Basin A has no slot; it is scenery the commissioner must see is useless. The least plan is S1–C, C–F2, F2–F3, F3–H1, F3–B, then S2–F1, F1–H2. There are eleven same-size traps, among them:
- C–F3 in place of F2–F3 (`first` at F2, from S1);
- F2–H1 in place of F3–H1 (`first` at F3, from S1);
- F3–H2 in place of F1–H2 (`first` at F1, the east house, from S1);
- F1–F3 in place of F2–F3 (`first` at F2, from S2: east water joining the west chain below its top fountain).

The `seed`-ordered draws above are the contract. If the build's generator does not reproduce these two slopes, the draw order differs. The build then fixes its order, or re-scans and pins its own bank under every rule above, and records which it did.

### Rounds, levels and voice

- **Level 5,** `grownup` 1–5 (`TOP = 5`).
  - Each round picks a shape and a bank seed with `ctx.rng`. A visit's first round is one spring, and the shapes then alternate. A round never repeats the previous round's slope.
  - `dress` still mirrors the slope and picks house styles. Every count is invariant under mirroring, and the layout test runs both mirrors.
  - A one-spring slope has no quarters and no wall. A two-spring slope draws its pennants and its wall as level 4 does.
- **The slope's name.** The footer under the channel counter shows "Slope 379" or "Slope 1737 · two springs" in small type, never spoken. A playtest note can then name the slope, and a test can replay it with `slope(379, 'one')`.
- **Accounting, hints and explanations** are unchanged: `fault`, `verdict` and `channelHint` take any case. The hint property is pinned for every bank case: from the empty plan, from all slots laid, and from the first same-size trap, the symmetric difference with the least plan shrinks by exactly one per followed hint. `dryDay`'s drop routing is pinned for every bank case on the least plan, where only fountains fill, and on the first same-size trap, where the named outlet drinks early.
- **Voice lines** (new in `voice.ts`, unrendered like levels 3–4):
  - the level 5 instruction the pet repeats for a one-spring slope: "A new slope. Fountains first, with the fewest channels.";
  - for a two-spring slope, level 4's instruction;
  - finish lines reuse level 1's for one spring and level 4's for two.
- **How-to card** level 5: "Every round is a new slope, with one spring or two. Read the numbers: fountains first, then the fewest channels." The card's ghost plays replay seed 379's least plan in water order, then Open.
- **`describeLevel(5)`**: `"A new slope: a seeded town with one spring or two, fountains first with the fewest channels"`.
- **Ghost finger, level 5** (generic for any bank case):
  1. Lay the round's first same-size trap: the first such plan in subset order, which the rejection rule guarantees exists.
  2. Open the spring: a `first` miss.
  3. Follow `channelHint` until it returns null.
  4. Open again to finish.

### Check tier (for the build)

New levels on the existing interaction, plus a generator in `logic.ts`.
- Typecheck.
- The game folder's unit tests:
  - the two replay slopes point for point;
  - every bank entry re-proved: its row's counts and every rejection rule passing;
  - the hint and dry-day properties above, per bank entry;
  - the upright layout test extended to every bank case in both mirrors, with its wall;
  - level 4's wall unchanged after moving into `QUARTERS`;
  - level 1–4 counts unchanged.
- One filtered scripted play of level 5 (`watercommissioner` suite): a one-spring round and a two-spring round, one wrong opening and one hint.
- One upright phone screenshot (390 × 844) of a two-spring slope.
- `fingerdemo` at level 5.
- `npm run game-docs`.

## Level 6, *A knoll on the new slope* (seeded knoll slopes)

Defined 2026-12-08 from the *More cases* open decision below ([PR #3010](https://github.com/rjdunlap/neo/pull/3010), branch `claude/define-water-commissioner-knoll-slopes`). **Claimed 2026-12-08** on branch `agy/water-commissioner-6` (expected files: `src/games/water-commissioner/{logic.ts, logic.test.ts, upright.test.ts, game.ts, voice.ts, howto.ts}`, `scripts/browser-check.mjs`, docs).

**What changes.** Level 5's generator gains a third shape, `knoll`: a one-spring slope with one more fountain, **FX, on a knoll above the spring**, like level 3's. Every round is a new town again, so the commissioner meets level 3's lesson without a remembered answer: read the numerals, see which fountain the spring can never reach, **hang its dry sign**, and lay the fewest channels for everything else. The rules, screen, tags, accounting, hints and explanations are levels 3 and 5's unchanged. The new things are the shape's draw order, a changed rejection rule and its own bank.

### The generator, `slope(seed, 'knoll')`

Steps 3–5 of [level 5's generator](#the-generator-slopeseed-shape) are unchanged. `one` and `two` keep their draw order exactly, so level 5's bank is untouched. For `knoll`, drawn through `Rng` in this order:

1. **Counts.** `nf = int(2, 3)` reachable fountains, `nh = int(1, 2)` houses, `nb = int(2, 4)` basins, and one bath, as for one spring.
2. **Placement**, with the same `place` (60 tries, 1.3 apart, half-unit columns, height `10 − y`), in this order, as rows / columns:
   - the knoll fountain FX: 0 / 0–6;
   - the spring: 1 / 1–5 (height 9, so FX at height 10 is always above it, and nothing else is);
   - each fountain: 2–6 / 0–6 (row 1 would be level with the spring, so never reachable);
   - the bath: 5–9 / 0–6;
   - each house: 6–9 / 0–6;
   - each basin: 2–8 / 0–6.
3. **Names.** As level 5, except that the knoll fountain is always named **FX**, as at level 3, and the reachable fountains are F1, F2, … in reading order. FX is not counted among them.

The case carries `slope: { seed, shape: 'knoll' }`, and `Shape` becomes `'one' | 'two' | 'knoll'`.

### The rejection rule

Level 5's rule, in its order, with these changes:

- **Unreachable** now rejects a slope where any outlet **other than FX** is unreachable. FX is unreachable by construction.
- **No knoll mark** (new, straight after *unreachable*): no slot touches FX. At least one must, so the knoll carries a trap like level 3's S–FX (uphill) or FX–C (falls, but FX is never wet).
- Every count below is taken **with the correct sign held fixed** (FX signed), as level 3's `least` and `verdict` do. Signs are free and are not counted as channels.
- *Same-size trap*, *stuck*, *no basin* and *layout* are as level 5's. The layout check now includes the dry-sign tags: every fountain's tag, at least 64 units, clear of every point, mark, button and the corners, at every `UPRIGHT_VIEWS` and landscape view, both mirrors.

### The bank and the replay slope

Seeds 1–2,751 scanned (26.7 s on this Mac), taking the first 16 accepted. Rejections: 1,539 unreachable, 759 too few slots, 331 unsolvable, 50 no knoll mark, 14 least size, 13 no basin, 13 layout, 9 tied least, 5 no same-size trap, 2 stuck. No seed was crowded. Each row is pinned by test, like level 5's.

| Seed | Points | Slots | Working | Least | Stuck | Same-size traps | Knoll marks | Least plan (water order) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 197 | 10 | 15 | 688 | 5 | 3 | 1 | FX–S, FX–F2 | S–F1, F1–F2, F2–C, C–H, C–B |
| 227 | 12 | 16 | 80 | 7 | 0 | 2 | FX–S, FX–A | S–F1, F1–F2, F2–F3, F3–D, F3–H2, D–H1, D–B |
| 241 | 10 | 15 | 504 | 5 | 0 | 2 | FX–S, FX–A | S–F1, F1–F2, F2–B, F2–E, E–H |
| 424 | 9 | 15 | 128 | 6 | 0 | 3 | FX–S, FX–A | S–F1, F1–F2, F2–C, F2–B, C–D, D–H |
| 484 | 9 | 16 | 48 | 6 | 0 | 31 | FX–S, FX–F1 | S–F1, F1–C, C–F2, F2–B, F2–D, D–H |
| 961 | 10 | 15 | 640 | 5 | 1 | 1 | FX–S, FX–F1, FX–A | S–F1, F1–F2, F2–B, F2–D, D–H |
| 1340 | 9 | 15 | 88 | 6 | 1 | 3 | FX–S, FX–F1 | S–A, A–F1, F1–F2, F2–F3, F3–B, F3–H |
| 1344 | 9 | 16 | 112 | 6 | 0 | 16 | FX–S, FX–F1 | S–F1, F1–A, A–F2, F2–D, D–H, D–B |
| 1538 | 10 | 16 | 512 | 6 | 0 | 1 | FX–S, FX–F1 | S–F1, F1–F2, F2–D, D–H1, D–H2, D–B |
| 1962 | 9 | 12 | 80 | 5 | 1 | 1 | FX–S, FX–F1 | S–F1, F1–F2, F2–H, F2–C, C–B |
| 1964 | 8 | 12 | 32 | 5 | 0 | 3 | FX–S | S–F1, F1–F2, F2–H, F2–A, A–B |
| 2059 | 8 | 13 | 88 | 5 | 2 | 3 | FX–S, FX–F1 | S–F1, F1–F2, F2–A, A–H, A–B |
| 2218 | 9 | 16 | 80 | 6 | 0 | 7 | FX–S, FX–F1 | S–F1, F1–F2, F2–C, F2–B, C–H1, C–H2 |
| 2361 | 10 | 15 | 32 | 7 | 0 | 22 | FX–S, FX–A | S–F1, F1–A, A–F2, F2–C, F2–E, C–B, E–H |
| 2608 | 9 | 15 | 320 | 5 | 0 | 1 | FX–S, FX–A | S–F1, F1–F2, F2–B, F2–D, D–H |
| 2751 | 8 | 13 | 88 | 5 | 1 | 1 | FX–S, FX–A | S–F1, F1–A, A–F2, F2–B, F2–H |

"Points" includes FX. "Knoll marks" are the slots touching FX: FX–S always runs uphill, and the rest fall from a fountain that is never wet. Every accepted slope has FX–S, the trap of a commissioner who thinks the top fountain must run first.

For every bank entry the scan also checked:
- the hint property, counted over channels ∪ signs as level 3 defines it, from four starts: the empty plan with no sign, every slot laid with no sign, the first same-size trap with no sign, and that trap with a sign wrongly hung on every reachable fountain. Each followed hint shrank the difference by exactly one, and the hints ended on the least plan with FX signed;
- that the first same-size trap opened **without** the sign faults `unsaid` (FX), since `fault` checks signs before `dry` and `first`, and **with** the sign faults `first`.

**Replay slope, seed 197:**

| Point | Kind | Height | (x, y) |
| --- | --- | --- | --- |
| FX | fountain | 10 | (6, 0) |
| S | spring | 9 | (3, 1) |
| F1 | fountain | 8 | (1, 2) |
| A | basin | 7 | (0, 3) |
| F2 | fountain | 7 | (3.5, 3) |
| C | basin | 5 | (4.5, 5) |
| D | basin | 4 | (1.5, 6) |
| H | house | 3 | (6, 7) |
| E | basin | 2 | (1.5, 8) |
| B | bath | 1 | (4.5, 9) |

Fifteen slots: FX–S, FX–F2, S–F1, S–F2, F1–F2, A–D, F2–C, F2–D, C–D, C–H, C–E, C–B, D–E, H–B, E–B. The least plan, with the sign on FX, is S–F1, F1–F2, F2–C, C–H, C–B. Its one same-size trap is **S–F2 in place of F1–F2** (`first` at F1). The other traps: FX–S runs uphill; FX–F2 falls from a fountain that is never wet; basin A has only A–D and is never wet either; H–B asks a house to pass water on.

If the build's generator does not reproduce seed 197 point for point, or any row above, the draw order differs. The build then fixes its order, or re-scans and pins its own bank under every rule above, and records which it did.

### Rounds, levels and voice

- **Level 6,** `grownup` 1–6 (`TOP = 6`). Every round is a knoll slope from this bank, picked with `ctx.rng`, never the previous round's slope (level 5's `nextSlope` with a third pool). `dress` mirrors it as level 5 does.
- **Tags** appear on every fountain, as at level 3, because `hasSigns` is true for every knoll slope.
- **The slope's name** in the footer: "Slope 197 · knoll", never spoken.
- **Voice lines** (new in `voice.ts`, unrendered like levels 3–5): the instruction the pet repeats, "A new slope with a knoll. Hang a sign on any fountain the spring can't reach, then the fewest channels." The `unsaid`, `signed`, sign hints and finish line are level 3's.
- **How-to card** level 6: "A new slope every round, with one fountain up on a knoll. Hang its dry sign, then lay the fewest channels for the rest." The card's ghost plays seed 197 cleanly: FX's tag, then the least plan in water order, then Open.
- **`describeLevel(6)`**: `"A knoll on the new slope: a seeded town where one fountain stands above the spring; hang its sign, then the fewest channels"`.
- **Ghost finger, level 6** (generic for any bank case):
  1. Lay the round's first same-size trap, with no sign.
  2. Open the spring: the `unsaid` miss at FX.
  3. Follow `channelHint` until it returns null: the sign first, then the channels.
  4. Open again to finish.

### Check tier (for the build)

New level on the existing interaction, plus a third shape in the generator.
- Typecheck.
- The game folder's unit tests:
  - seed 197 point for point;
  - every bank entry re-proved with FX signed: its row's counts, its knoll marks and every rejection rule passing;
  - the hint property from the four starts above, and the trap's `unsaid` and `first` faults, per bank entry;
  - the upright layout test extended to every knoll case in both mirrors, tags included;
  - level 5's bank and levels 1–4's counts unchanged.
- One filtered scripted play of level 6 (`watercommissioner` suite): the unsigned miss, a sign hint and a finish.
- One upright phone screenshot (390 × 844).
- `fingerdemo` at level 6.
- `npm run game-docs`.

## Open decisions

- **School access.** The default is `grownup` only. If the lands test and a read-through suggest level 1 is within reach of an older school child, the build may add `school` level 1, a one-line change, and say so.
- **More cases.** The spring too low for one fountain is defined as [level 3](#level-3-one-fountain-too-high-case-knoll), two springs as [level 4](#level-4-two-springs-case-quarters) and a seeded generator as [level 5](#level-5-a-new-slope-seeded-slopes). Level 5's generator leaves dry signs out (it rejects unreachable outlets); seeded knoll slopes with a sign to hang are defined as [level 6](#level-6-a-knoll-on-the-new-slope-seeded-knoll-slopes), a third shape on the same generator. **Mixed rounds** stay open: level 6 could alternate knoll slopes with level 5's one-spring slopes, tags shown on every round, so she must also decide whether any fountain is too high. That needs level 5's slopes laid out with tags and checked, and is left to a later rule.
- **The two-springs reading.** Level 4 takes the per-quarter reading, for the reasons given in its section. It is reversible before the build: the joint reading would need a different slope (this one has no working plan under it), and the per-spring reading would need a rule against a spring that feeds a house without passing any fountain.
- **The one historical line.** It is kept only if the build's source check supports it.
