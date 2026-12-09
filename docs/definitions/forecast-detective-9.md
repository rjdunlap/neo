# Forecast Detective, level 9: Three days of turning wind (definition)

Defined 2026-12-09, docs only, as the open alternative in [The wind turns overnight](forecast-detective-8.md#open-decisions): a turning wind over three days, with [level 7](forecast-detective-7.md)'s outer islands. It is a `grownup`-only rung after level 8, and the game stays in Tinker Lab. One same-game build batch with three subtasks: the model and its tests, the board (with its phone layout) and reveal, then the voice, how-to card, bot and play. Built 2026-12-09 ([PR #3076](https://github.com/rjdunlap/neo/pull/3076)); differences are on the [game page](../games/forecast-detective.md#three-days-of-turning-wind-level-9).

## Why this rung

Level 7 taught a grown-up to read three postcards on one wind's side. Level 8 took away "same wind for two days" and gave each day its own vane. Level 9 puts the two together: **three days, three wind vanes, one per night**, and the six islands of level 7. Each day reads its own vane and its own island:

- **tomorrow** brings the **near** island's sky from the side **tonight's** wind (one moon) blows from;
- **the day after** brings the **far** island's sky, one step wetter, from the side **tomorrow night's** wind (two moons) blows from;
- **the third day** brings the **outer** island's sky along its sandbar and across the lake, one step wetter, from the side **the third night's** wind (three moons) blows from.

Both earlier habits are now traps. Level 7's "one wind, its three postcards" reads the wrong island whenever a later night turns. Level 8's "two vanes" leaves the third day open, and assuming the third night keeps tomorrow night's wind reads the wrong outer island half the time. The friend sends **seven of ten** flaps, and the sure route is **the three vanes, the near postcard on tonight's side, the far postcard on tomorrow night's side, the outer postcard on the third night's side, then the thermometer**.

It is still a deduction inside a disclosed pretend rule card. In the pretend picture each island's sky waits by its island until a wind blows it to town: a near sky takes one night, a far sky two and an outer sky three, and whichever way that last night's wind blows is the side it comes from. No line uses real forecast language (fronts, pressure, wind shifts), and any step toward it needs its own sourced definition.

## What she does

Level 7's lakeside town with its six islands (Fern Isle, Pine Isle and Reed Isle to the west; Bell Isle, Owl Isle and Gull Isle to the east). Ten flaps: **tonight's vane**, **tomorrow night's vane**, **the third night's vane**, the six postcards in map order, and the thermometer. Below the scene are level 7's three rows of four weather cards (one, two and three moons) and Check.

The authored round opens with `forecast.lake.turn3`, then `forecast.instruct.7` at `{count}` seven. She opens flaps one at a time, seven stamps show how many the friend can still send, she picks one card in each row, then presses Check.

- **The open clues decide all three days** (after six or seven flaps): a right Check plays the reveal and lifts the unopened flaps.
- **Seven open clues that do not decide** give the dead end of levels 3–8: the flaps wobble, the pet says why, the flaps close and the stamps come back. Same case, one miss.

## The model (in `lake.ts`)

Levels 6–8 are unchanged. Level 9 is a fourth sibling at the bottom of `lake.ts`:

- **`Turn3World`**: level 7's `Lake3World` plus `turn` (tomorrow night's wind) and `third` (the third night's), both `LakeSide`; `wind` stays tonight's. **`TURN3_WORLDS`**: 2³ winds × 3⁶ skies × 2 temperatures = **11,664 worlds**. In 8,748 at least one night turns; in 5,832 the third night's wind differs from tomorrow night's.
- **`TURN3_CLUES`**: `'wind' | 'turn' | 'third' | 'outerWest' | 'farWest' | 'nearWest' | 'nearEast' | 'farEast' | 'outerEast' | 'temp'`. The board shows the postcards on the top row and the three vanes, rule card and thermometer below ([Screen and controls](#screen-and-controls)).
- **`forecastTurn3(w)`** returns `[day1, day2, day3]`: `weatherOf(near island on w.wind's side, temp)`, `weatherOf(wetter(far island on w.turn's side), temp)` and `weatherOf(wetter(outer island on w.third's side), temp)`. When all three winds match it equals `forecast3`. `possibleTurn3(c, open)` gives the day triples over the agreeing worlds; level 7's `dayOf3` reads the per-day sets.
- **`turn3Order(c)`**: `wind`, `turn`, `third`, the three postcards they name (near, far, outer), `temp`, then the other three postcards in map order.
- **`turn3Clue(c, open)`** calls the existing `budgetStep` with `turn3Order` and a budget of seven, over the deciding seven-flap sets (cached per world, as `decidingTurnFives` does).

Computed over all 11,664 worlds before writing this (a scratch enumeration, not committed):

| | Worlds |
| --- | --- |
| Some set of five or fewer flaps decides | none |
| Some six decides (always including the route's first six: the three vanes and the three postcards they name) | 864: tonight's near sky not rain, tomorrow night's far sky sun, the third night's outer sky sun (648 of them with a turn) |
| The route (three vanes + the three postcards they name + thermometer) decides | all 11,664 |
| Number of deciding sevens per world: 1, 2, 4, 7, 8, 12, 20 | 1,280; 4,224; 4,384; 384; 1,168; 192; 32 |
| Number of deciding sixes in the 864 six-flap worlds: 1, 2, 4, 8 | 256; 384; 192; 32 |

So **every world, and therefore every seeded case, is decidable within seven**, by the route. The other deciding sets swap a vane for a second postcard: when both near skies match, tonight's vane is not needed, and likewise for the far and outer pairs. That is honest deduction, and the Check accepts it. The route's first six (the three vanes and the three postcards they name) decide every one of the 864 six-flap worlds; other sixes can too, by dropping a vane whose two postcards match, and any deciding six is accepted.

The same 22 day triples occur as at level 7. The 42 that never occur have a sunny day after or third day (the lake rule) or rain on one day and snow on another (one thermometer). Each day reads its own vane and island, so a triple whose cards are each possible is ruled out jointly **only** by the thermometer.

### Hints

`turn3Clue` was checked by enumeration from every state with up to six flaps open, in all 11,664 worlds (9,891,072 states):

- following it reaches a decision in **at most seven hints** from any state, never opens an eighth flap, and returns null once the open flaps decide;
- a restart closes **only the three postcards off the route** (one, two or three of them), never a vane, the thermometer or a route postcard.

### The Check for three days

As at level 7, with these changes:

- **Ruled out, one day's card:** the first day (in order) whose card is not possible. Tomorrow's: the first removing clue in `turn3Order`. The day after's or the third day's: the lake rule for sunny, otherwise the first removing clue. A vane alone never removes a card, so the removing clue is always a postcard or the thermometer. When that day's vane is shut, the reason is `forecast.ruledout.postcards` (`{when}` that day), as at level 8.
- **Ruled out together:** only triples mixing rainy and snowy, said with the new `forecast.ruledout.thermo3`. Level 7's `forecast.ruledout.all3` names one wind and is not used.
- **Not yet (free):** `forecast.notyet.days` names the settled days. Every mix of settled and open days occurs except all three settled without a right answer.
- Each ruled-out reason occurs (a postcard or the thermometer for each day, the lake rule for the day after and the third day, and the shared thermometer), and no pickable triple is left without one. Checked over every seventh world, every open set of up to seven flaps and all 64 triples (103,273,984 verdicts): the verdict is total and a joint rule-out is always rainy with snowy. A rule test enforces the same on a sample.
- An empty row says `forecast.pick.both` with `{when}` the first empty day; the same Check again counts nothing.

### The authored case

**Tonight's wind from the east; tomorrow night's from the west; the third night's from the east (it turns twice). Fern Isle sun; Pine Isle sun; Reed Isle rain; Bell Isle cloud; Owl Isle rain; Gull Isle cloud; freezing.** Cloudy (Bell Isle's cloud), cloudy (Pine Isle's sun gains a cloud on the lake), then snowy (Gull Isle's cloud crosses as rain and freezes). Reed Isle's rain looks like a snowy tomorrow; Owl Isle's rain is level 7's habit (one east wind) and gives a snowy day after; Fern Isle's sun is level 8's habit (the third night keeps tomorrow night's west wind) and gives a cloudy third day. None matters. From the enumeration:

| Open clues | Triples still possible | At level 9 |
| --- | --- | --- |
| tonight's vane alone | all 22 | |
| the thermometer alone (freezing) | 12: no rain on any day | |
| tonight's vane + Bell Isle | 7: cloudy, then any | |
| **tonight's vane + Bell + Owl + Gull + thermometer** (the level 7 route) | cloudy, then cloudy or snowy, then cloudy or snowy (4) | not decided |
| the same + tomorrow night's and the third night's vanes | cloudy, cloudy or snowy, snowy (2) | a dead end (Pine Isle is shut) |
| tonight's and tomorrow night's vanes + Bell + Pine + Fern + thermometer (level 8's habit) | cloudy, cloudy, then cloudy or snowy | not decided; the third vane makes it a dead end |
| all three vanes + Bell + Pine + Gull | cloudy, cloudy, then rainy or snowy | the thermometer decides |
| all three vanes + Bell + Pine + thermometer | cloudy, cloudy, then cloudy or snowy | Gull Isle decides |
| all three vanes + Bell + Gull + thermometer | cloudy, then cloudy or snowy, then snowy | Pine Isle decides |
| all three vanes + Pine + Gull + thermometer | sunny, cloudy or snowy, then cloudy, snowy | Bell Isle decides |
| any set holding Fern, Reed or Owl Isle | | cannot be completed within seven |
| **all three vanes + Bell + Pine + Gull + thermometer** | **cloudy, cloudy, snowy** | the only deciding seven |

### A six-flap fixture (rule tests, not authored)

**Tonight's wind from the west; tomorrow night's from the west; the third night's from the east. Fern Isle rain; Pine Isle sun; Reed Isle cloud; Bell Isle sun; Owl Isle cloud; Gull Isle sun; warm.** Cloudy, cloudy, cloudy. Only the three vanes + Pine + Reed + Gull decide in six; its four deciding sevens are that six with Fern Isle, Bell Isle, Owl Isle or the thermometer.

## Levels

| Level | Name (`describeLevel`) | Bands | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 9 | **Three turning nights**: "Three days of turning wind: three days, three wind vanes, and your friend sends seven flaps" | grown-up | Which seven of ten flaps to open; which postcard each vane names; when six are enough; a weather for each day | A right Check with all three days decided |

- `LEVELS` grown-up becomes `{ min: 1, max: 9 }`; school stays 1–5. No saved level is renumbered. `planFor` clamps to 9, `budgetFor(9)` is 7, `TURN3_AUTHORED` is the case above, and `lake-game.ts` gains a fourth `LakeModel` (`TURNING3`, `level: 9`, `days: 3`).
- **Rounds:** the authored case first, then seeded from `TURN3_WORLDS` with `ctx.rng`, with **a six-flap world at least one round in three** (`History.sinceMatch`, as levels 6–8) and **the third night's wind differing from tomorrow night's at least one round in two** (`History.sinceTurn`, which level 8 already keeps; at level 9 it counts rounds since the third night turned, so the third vane is never a formality). When both are due, pick from the 432 six-flap worlds whose third night turns. A 300-seed simulation of this rule never went three rounds without a six-flap world or two without a third-night turn. The same seed gives the same round.

## Screen and controls

Level 7's board with a second row of five. Every flap is **92 units** (46.7 CSS pixels on a 390 × 844 phone held upright), and cards (110 × 104) and Check (130) are level 7's, all well above the 64-unit grown-up floor. A scratch layout built on `lakeLayout(view, 3)` passed `uprightProblems` (64-unit floor) on every upright view the game is checked at (`phone`, `small`, `tall`, `captioned` and 768 × 1024) and sideways at 1024 × 768, 1366 × 768 and an 844 × 390 phone on its side, with 24 targets each: six postcards, three vanes, the rule card, the thermometer, twelve cards and Check.

- **Upright (the phone layout):** the top row is level 7's six postcards in map order (92 with 10 gaps, from x 143). The second row is **tonight's vane, tomorrow night's vane, the third night's vane, the rule card and the thermometer**: 5 × 92 + 4 × 16 = 524 wide, centred under the postcards (x 182 to 706), clear of the Home column and the guide corner. Below it, as at level 7: the scene (180 at 768 × 1024, up to 300 on taller phones), the three card rows and Check alone at the 24 floor. Every height matches level 7's, so the block fits 768 × 1024 as level 7 does (top row from y 122), and a 390 × 844 phone (768 × 1662) hangs it from the bottom with the scene at 300.
- **Sideways:** the same two rows, right of Home: the six postcards at y 72 (gap 14), and the vanes, rule card and thermometer below them at y 178. The scene starts under the second row and is 168 tall at 768 high (level 7's 92-unit flaps and 104-tall cards unchanged). Ten flaps do not fit one row beside Home at 92 (920 against 869), and smaller flaps would cost the phone.
- **The vanes:** level 8's paper vanes, under one, two and three moons. Shut, each shows a blank card; open, its arrow points from the side its wind comes from. A small curved arrow appears between two open neighbouring vanes that point opposite ways.
- **Reveal:** three nights and mornings: each night's vane swings before its sky sets off (as level 8 built it); the near sky slides in, the far sky crosses one step wetter, then the outer sky walks its sandbar and crosses the same way (snow on a freezing day). A tap skips it.
- All `Graphics` in palette colours, paper cut-out with crayon outline ([art style](../ART-STYLE.md)). The seven stamps sit centred under the thermometer, as levels 6–8 place theirs.

## Accounting, help and ending

As at levels 7–8, with a budget of seven:

- **Free:** any flap, the rule card, a locked-flap tap, a not-yet Check, a Check with a row empty, a repeated Check, and a seventh flap after six already decide.
- **A miss:** a dead end (seven open flaps that do not decide), or a ruled-out Check.
- **Two misses:** the one glow hint, following `turn3Clue`, closing only the off-route postcards.
- **Show a hint:** follows `turn3Clue`. With deciding flaps open, it crosses out the ruled-out cards in all three rows. A restart closing one postcard says `forecast.hint.restart.4`; two or three say `forecast.hint.restart.5` with `{count}`.
- **Assisted ending:** at most seven hints reach a decision, then the glow marks one card in each row. One ordinary sticker.
- **Adaptation:** level 9 is the new grown-up top; two struggling rounds step down to 8. A smooth round means she applied the card's pretend rules, not that she can forecast real weather.

## Speech (`voice.ts`)

`LAKE_ISLAND` and `{when}` ("tomorrow", "the day after", "the third day") are unchanged. **Every new line has a slot**, so all play on device speech and no clip render is needed for the build.

| Line | Level 9 use |
| --- | --- |
| `forecast.instruct.7`, `forecast.postcard`, the temperature lines, `forecast.real`, `forecast.locked`, `forecast.deadend`, `forecast.deadend.snow`, `forecast.glow.budget`, `forecast.hint.*`, `forecast.ruledout.near`, `forecast.ruledout.far3`, `forecast.ruledout.lake3`, `forecast.ruledout.postcards`, `forecast.pick.both`, `forecast.notyet.days`, `forecast.reveal.6`, `forecast.wind.tonight`, `forecast.wind.turns`, `forecast.wind.holds` | Reused (`{count}` seven where counted, three for the reveal). `forecast.ruledout.far3` names the island, so it is true for any vane |
| `forecast.lake.turn3` (new) | "Back at Lantern Lake, the wind can turn every night. Forecast {count} days." `{count}` three |
| `forecast.rules.turn3` (new) | "The wind can turn every night, so there are {count} wind vanes. Tonight's wind brings its near island's sky tomorrow. Tomorrow night's wind brings its far island's sky across the lake the day after. The third night's wind brings its outer island's sky along the sandbar and across the lake on the third day. Crossing the lake makes a sky one step wetter: sun to cloud, cloud to rain. Freezing turns rain to snow." `{count}` three. On the rule card at level 9 |
| `forecast.wind.third.turns` (new) | "On the third night the wind turns. It blows from the {side}, from {outer}." When `third` differs from an open `turn` |
| `forecast.wind.third.holds` (new) | "On the third night the wind blows from the {side}, from {outer}." When it matches, or tomorrow night's vane is shut |
| `forecast.ruledout.thermo3` (new) | "All {count} days share one thermometer, so it can't be {first}, {second}, then {third}." `{count}` three |
| `forecast.right.9` (new) | "Yes! Each night's wind brought its own island's sky: {near}, then {far}, then {outer}. {first}, {second}, {third}." |

## Rule tests (`lake9.test.ts`)

1. `TURN3_WORLDS` has 11,664 worlds; no set of five or fewer flaps decides any; the 864 six-flap worlds are exactly those named above, and the route's first six decide each; the route decides every world; the deciding-seven and deciding-six counts are as tabled.
2. `forecastTurn3` equals `forecast3` whenever all three winds match; the same 22 triples occur; the day after and the third day are never sunny; no world rains one day and snows another.
3. Levels 6–8 unchanged: their forecasts, clues and Checks give the same results as before (the existing `lake.test.ts`, `lake3.test.ts` and `lake8.test.ts` pass untouched).
4. The authored table row for row (including the level 7 route left undecided, the dead end after both later vanes, and level 8's habit), and the six-flap fixture.
5. The verdict is total over all 64 triples on a sample of worlds and every open set of up to seven flaps; each ruled-out reason occurs; a jointly ruled-out triple always mixes rainy and snowy; a not-yet names exactly the settled days. (The full sweep took about four minutes in plain JavaScript; sample every 97th world or so.)
6. Hints: from every state with up to six flaps open on a sample of worlds (the full 9.9 million states took eight seconds in plain JavaScript; the vitest run may sample), `turn3Clue` decides within seven, never opens an eighth flap, returns null once decided, and restarts close only off-route postcards.
7. Accounting: a dead end and a ruled-out Check are one miss each; an empty-row Check, a repeated Check and a seventh flap after a deciding six count nothing.
8. Seeded rounds: the first is the authored case; over 300 seeds no three rounds in a row lack a six-flap world and no two in a row lack a third-night turn.
9. Layout at level 9 (`upright.test.ts`), on every upright view and sideways at 1024 × 768 and 1366 × 768: ten flaps, the rule card, twelve cards and Check, every target at least 90, inside, apart, clear of Home and the guide, Check at the upright floor, and the scene at least 160 (168 sideways at 768 high, 180 or more upright; level 7's sideways floor of 180 does not apply to level 9); levels 6–8's layouts unchanged.

## Ghost finger and how-to card

- **`autotouch()`** opens the three vanes, then the near, far and outer postcards they name, then the thermometer unless the six already decide, picks the one card left in each row and presses Check. `fingerdemo` at level 9 proves the finish.
- **How-to card** (840-character limit): step `{ from: 9, to: 9 }`: "Ten flaps, three days, three wind vanes. Each night's vane names the side its sky comes from: tonight's the near island for tomorrow, tomorrow night's the far island for the day after, the third night's the outer island for the third day. The wind can turn every night. Open up to seven flaps, pick a weather in each row and press Check." Reveal step `{ from: 9, to: 9 }`: "A right Check shows all three nights' winds and the skies they bring." Note `{ from: 9, to: 9 }`: "Grown-ups only. Read each day's postcard from that day's vane. The thermometer is needed whenever any day could bring rain. The rules are pretend."

## Check tier

A new level on level 7's interaction with level 8's vanes, and a new phone row:

- typecheck, `lake9.test.ts` and the game's rule tests, layout and upright tests at level 9, and the registry, lands, how-to, clips and game-docs tests;
- one filtered scripted play (`forecastdetective`, grown-up, level 9, authored case): (1) open tonight's vane, Bell, Owl, Gull and the thermometer, Check cloudy, cloudy, cloudy: not yet (tomorrow settled), free; (2) open tomorrow night's and the third night's vanes: a dead end, one miss; (3) open the three vanes, Bell, Pine and Gull, Check cloudy, sunny, snowy: ruled out by the lake rule, second miss, the glow lights the thermometer; (4) open the thermometer, Check cloudy, cloudy, snowy: the reveal; then one upright phone screenshot (390 × 844);
- `fingerdemo` at level 9 (`FINGER_ONLY=forecast-detective FINGER_LEVELS=9`, grown-up band);
- `npm run build`.

If the batch cannot finish in one run, the model and tests land first as a draft checkpoint, and the board and reveal follow.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Budget seven, or six?** Default: seven. With six only the 864 six-flap worlds could be solved, so most rounds would be impossible.
2. **Postcards on top, or vanes on top?** Default: postcards on top in map order, in both orientations, so the top row matches the islands in the scene and the phone keeps level 7's first row unchanged.
3. **What counts as a turn for the seeded rule.** Default: the third night differing from tomorrow night, because a pool where three rounds in four already turn somewhere would make "any turn" a formality and leave the new third vane matching the second.
4. **Further days.** A fourth day would need a fourth island on each side and would not fit the phone's top row at 92; it is not proposed.
