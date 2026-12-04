# Forecast Detective, level 6: Lantern Lake (definition)

**Built:** level 6, Lantern Lake ([PR #2676](https://github.com/rjdunlap/neo/pull/2676), [game page](../games/forecast-detective.md#lantern-lake-level-6)). Further cases need their own definition.

Defined 2026-12-02, docs only, as the **grown-up Lantern Lake case** that [levels 1–2](forecast-detective.md#what-comes-next) and [level 5](forecast-detective-5.md#still-later) list: three rules, a forecast for two days, and a friend who sends four of six flaps. It is a `grownup`-only rung. Its scene is themed after Lantern Lake, the grown-ups' land, but the game stays in Tinker Lab (every game is in exactly one land). One same-game build batch with three subtasks: the model and its tests, the board, scene and reveal, then the voice, how-to card, bot and play.

## Why this rung

Levels 1–5 forecast one day from one rule chain: the wind names an island, and its sky arrives, as snow if it is freezing. A grown-up who has the level 5 habit (wind, its postcard, the thermometer if that shows rain) needs a case where that habit is not enough. Level 6 adds:

- **a second day**: the wind holds for both days, and skies travel one island a day, so tomorrow brings the **near** upwind island's sky and the day after brings the **far** one's;
- **a third rule**: a sky that crosses the open lake gets **one step wetter** (sun turns to cloud, cloud to rain, rain stays rain). Only the far islands lie across the open lake, so the rule changes only the day after. Freezing then turns rain to snow, so the far island's cloud arrives as snow on a freezing day.

The new decisions for a grown-up:

- **Read both postcards on the wind's side, and none on the other.** Four flaps are the whole budget, so a postcard from the wrong side is a dead end.
- **Apply the three rules in order for the day after.** The far island's sky crosses the lake, then freezing applies: a sunny far island means a cloudy day after, and the day after is **never sunny**.
- **Notice when the thermometer is not needed.** It can be skipped only when neither day can bring rain: the near sky is not rain and the far sky is sun. That is 72 of the 324 worlds, and in them three flaps decide.

It is still a deduction inside a disclosed pretend rule card, and claims nothing about real forecasts. The lake rule is a made-up rule for the game: it is not lake-effect snow, and no line names it so (any step toward real forecast language needs its own sourced definition, as [levels 1–2](forecast-detective.md#what-comes-next) say).

## What she does

A lakeside town on a jetty in the middle of Lantern Lake, with lanterns on posts. On each side a **near island** is joined to the town by reed beds, and a **far island** lies across open water. Six flaps: the wind vane, the four postcards in map order, and the thermometer. The rule card holds three rules. Below the scene are two rows of four weather cards, one row for **tomorrow** (one moon) and one for **the day after** (two moons), and Check.

The authored round opens with `forecast.lake`, then `forecast.instruct.6` at `{count}` four. She opens flaps one at a time, and four stamps show how many the friend can still send. She picks one card in each row, then presses Check.

- **The open clues decide both days** (after three or four flaps): a right Check plays the reveal and lifts the unopened flaps.
- **Four open clues that do not decide both days** give the dead end of levels 3–5: the flaps wobble, the pet says why, the flaps close and the stamps come back. Same case, one miss.

The sure route is **the wind, the near postcard on its side, the far postcard on its side, then the thermometer**. Those four decide all 324 worlds. The thermometer can be skipped only when tomorrow is not rain and the far island has sun.

## The model (a new `lake.ts`)

Levels 1–5 keep `logic.ts`'s worlds and all their counts. Level 6 has its own small model beside them, because its world, answer and Check differ:

- **`LakeWorld`**: `wind: 'west' | 'east'`; `farWest`, `nearWest`, `nearEast`, `farEast: Sky`; `temp: Temp`. **`LAKE_WORLDS`**: 2 winds × 3⁴ skies × 2 temperatures = **324 worlds**.
- **`LakeClue`**: `'wind' | 'farWest' | 'nearWest' | 'nearEast' | 'farEast' | 'temp'`. **`LAKE_CLUES`** is that list, the noticeboard's order.
- **`wetter(sky)`**: sun → cloud, cloud → rain, rain → rain. **`forecast2(w)`** returns `[day1, day2]`: `day1` is the near upwind sky, and `day2` is `wetter(far upwind sky)`, each turned into a weather by the existing freezing rule (`tomorrow`'s sky-to-weather step, factored out as `weatherOf(sky, temp)`).
- **`possible2(c, open)`**: the set of day pairs (`'sunny/snowy'` keys) over the worlds agreeing with the open clues. `day1Of` and `day2Of` give the per-day sets.
- **`lakeOrder(c)`**: the wind, the upwind near postcard, the upwind far postcard, the thermometer, then the other side's near and far postcards.
- **`budgetClue`** becomes generic: `budgetStep(order, decidingSets, decided, open, budget)` holds the levels 3–5 algorithm, unchanged; the existing `budgetClue(c, open, budget)` calls it with `clueOrder`, and `lakeClue(c, open)` calls it with `lakeOrder` and a budget of four. The guard (null once the open flaps decide) carries over.

Computed over the 324 worlds before writing this:

| | Worlds |
| --- | --- |
| Some set of one or two flaps decides | none |
| Some three decides (always and only wind + both upwind postcards) | 72: near sky not rain, far sky sun |
| Wind + both upwind postcards + thermometer decides | 324 |
| The route is the only deciding four | 252 |
| Three deciding fours (wind + both upwind postcards, with any fourth) | 64 |
| Four deciding fours (as above, or all four postcards with no wind) | 8 (near skies alike, not rain; far skies both sun) |

Ten of the sixteen day pairs occur. The six that never occur:

- **the day after sunny** (four pairs), because every far sky crosses the lake;
- **rainy one day and snowy the other** (two pairs), because one thermometer covers both days.

### Hints

`lakeClue` was checked by enumeration from every state with up to three flaps open, in all 324 worlds (13,608 states):

- it reaches a decision in **at most four hints** from any state, never needs a fifth flap, and returns null once the open flaps decide;
- a restart closes **only the other side's postcards** (one or two), never the wind, the thermometer or an upwind postcard.

### The Check for two days

A Check needs one card in each row. With a row empty, Check plays `forecast.pick.both` and counts nothing. Otherwise:

- **Right:** the pair is the only one left. Only reachable once the open flaps decide both days.
- **Not yet (free):** the pair is still possible but others are too. When one day is already settled, the pet says so (`forecast.notyet.day`, `{when}` the settled day). Each of the three cases occurs (counts over every world and open set of up to four flaps): only tomorrow settled, only the day after settled, and neither.
- **Ruled out (one miss, however many days are wrong):** the first reason in this order:
  1. **Tomorrow's card** is not in `day1Of`. The reason is the first open clue in `lakeOrder` whose addition removed it.
  2. **The day after's card** is not in `day2Of`. The reason is that clue, or the **lake rule** for sunny (no clue is needed: the rule card rules it out).
  3. **Each card is possible on its own day but not together.** The reason is **one wind and one thermometer for both days**. With the open clues fixed, the excluded pairs need a different wind on each day (6,272), a different temperature (13,936), or both (640). One line covers all three.
- The same Check again (same cards, same open flaps) counts nothing, as at levels 1–5.

`ruledOut2` is total: every pickable pair either agrees with some world or has one of these three reasons. A rule test enforces this (it is the gap that a non-null assertion would otherwise hide).

### The authored case

**Wind from the west; Pine Isle (far west) cloud; Reed Isle (near west) sun; Bell Isle (near east) rain; Owl Isle (far east) sun; freezing.** Tomorrow sunny; the day after snowy (Pine Isle's cloud crosses the lake as rain, and freezing makes it snow). Bell Isle's rain with the freezing thermometer looks like snow tomorrow, and Owl Isle's sun looks like a sunny day after; neither matters. From the enumeration:

| Open clues | Pairs still possible | At level 6 |
| --- | --- | --- |
| any one flap | 6 to 10 | Bell Isle or Owl Isle alone cannot be completed |
| wind + Reed Isle | sunny, then cloudy, rainy or snowy | can be completed |
| wind + Reed Isle + Pine Isle | sunny, then rainy or snowy | the thermometer decides |
| wind + Reed Isle + thermometer | sunny, then cloudy or snowy | Pine Isle decides |
| wind + Pine Isle + thermometer | sunny, cloudy or snowy, then **snowy** | the day after is settled; Reed Isle decides |
| any set holding Bell Isle or Owl Isle | — | cannot be completed within four |
| **wind + Reed Isle + Pine Isle + thermometer** | **sunny, then snowy** | the only deciding four |

### A three-flap fixture (rule tests, not authored as a round)

**Wind from the east; Pine Isle rain; Reed Isle rain; Bell Isle cloud; Owl Isle sun; warm.** Cloudy, then cloudy. Only wind + Bell Isle + Owl Isle decides in three. Any fourth flap keeps it decided, so the deciding fours are those three plus the thermometer, Reed Isle or Pine Isle.

## Levels

| Level | Name (`describeLevel`) | Bands | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 6 | **Lantern Lake**: "Lantern Lake: two days, three rules, and your friend sends four flaps" | grown-up | Which four of six flaps to open, one at a time; when three are enough; a weather for each day | A right Check with both days decided (three or four flaps open) |

- `LEVELS` becomes school `{ min: 1, max: 5 }` and grown-up `{ min: 1, max: 6 }`. Levels 1–5 keep their numbers, so no saved level or pin is renumbered. `Plan.level` widens to `1 | … | 6`, `planFor` clamps to 6, `budgetFor(6)` is 4, `AUTHORED` stays levels 1–5, and `LAKE_AUTHORED` is the case above. `answersFor(6)` returns the four weathers per row.
- **Rounds:** the authored case first. Later rounds are seeded from `LAKE_WORLDS` with `ctx.rng`, with **a three-flap world at least one round in three**, kept in `History.sinceMatch` the way levels 3–4 keep matching postcards. Three-flap worlds are 72 of 324, so without the rule they could vanish for many rounds. The same seed gives the same round.

## Screen and controls

The line asked for the 64-unit grown-up minimum. Checked against the layout test's views before writing this, the board fits with **flaps and the rule card at 110 and cards at 110 × 120**. Every target stays at least 100, so the 64-unit floor is not needed. Logical sizes checked: sideways 1024 × 768 (and wider), upright 768 × 1024, 768 × 1206, 768 × 1366 and 768 × 1498.

- **Sideways** (`forecastLayout`, narrowest view 1024 wide). Six 110 flaps with 16 gaps are 740 wide, in the noticeboard row right of Home (869 of room from x 135). As at level 5, the rule card drops below the first flap. The two card rows sit right of the pet's corner. Each row is a moon marker (70, not a target) and four cards (482), and Check (130) is beside the rows, 698 wide in all against 819 of room. The rows are 252 tall, so the scene keeps 348 between the flaps (bottom at y 128) and the cards (top at y 496).
- **Upright** (`uprightForecast`, 768 wide). The four postcards take the top row in map order (488 wide, starting at x 140, clear of the Home column). The wind vane, the rule card and the thermometer take the row below (362 wide). From the bottom up: Check alone in a centred row, the two card rows (552 wide against 563 of room right of the pet's corner) and the 240-tall scene. On 768 × 1024 the block is 394 + 12 + 240 + 12 + 236 = 894 tall, so the top row starts near y 106. Taller views hang the same block from the bottom edge.
- **Scene:** the town's jetty in the middle with three lanterns. Reed beds lead to Reed Isle (left) and Bell Isle (right), with open water beyond them to Pine Isle and Owl Isle at the edges. Everything is drawn with `Graphics` from palette colours. The wind vane points west or east.
- **Reveal:** night, then morning with the near sky sliding to the town; then a second night, in which the far sky crosses the water one step wetter (a sun gains a cloud, a cloud darkens and rains, and on a freezing day the rain turns to snow), then morning. A tap skips it, as at levels 1–5.
- The stamps sit on the thermometer flap, as at levels 4–5.

## Accounting, help and ending

As at level 5, with these level 6 notes:

- **Free:** opening a flap, the rule card, a locked-flap tap, a not-yet Check, a Check with a row empty, a repeated Check, and **a fourth flap after three already decide** (any fourth keeps the case decided).
- **A miss:** a dead end (four open flaps that do not decide both days), or a ruled-out Check (one miss even when both days are wrong).
- **Two misses:** the one glow hint, following `lakeClue` (`forecast.glow.budget`), closing only the other side's postcards.
- **Show a hint:** follows `lakeClue`. With deciding flaps open, it crosses out the ruled-out cards in both rows (`forecast.hint.cross`). A restart that closes one postcard says `forecast.hint.restart.4`, and one that closes two says `forecast.hint.restart.5`.
- **Assisted ending:** at most four hints reach a decision, then the glow marks one card in each row. One ordinary sticker.
- **Adaptation:** level 6 is the grown-up top, so two smooth rounds have no rung to step up to. Two struggling rounds step down to 5. A smooth round means she chose the clues and applied the rule card's three rules. It does not mean she can forecast real weather, and the how-to card says so.

## Speech (`voice.ts`)

Island names come from a new `LAKE_ISLAND` table: `farWest: 'Pine Isle'`, `nearWest: 'Reed Isle'`, `nearEast: 'Bell Isle'`, `farEast: 'Owl Isle'`. `{when}` is "tomorrow" or "the day after". **Every new line has a slot**, so all play on device speech and no clip is required: the clips test requires a clip for each slot-free line, and a feature run does not render clips.

| Line | Level 6 use |
| --- | --- |
| `forecast.postcard`, `forecast.freezing`, `forecast.warm`, `forecast.ruledout.warm`, `forecast.ruledout.freezing`, `forecast.real` | Reused: the temperature lines are true for both days |
| `forecast.locked`, `forecast.notyet.3`, `forecast.deadend`, `forecast.deadend.snow`, `forecast.glow.budget`, `forecast.hint.*`, `forecast.hint.restart.4`, `forecast.hint.restart.5` | Reused with `{count}` four. The snow line plays when the four open flaps leave only pairs that differ by rain and snow |
| `forecast.lake` (new) | "Welcome to Lantern Lake! Here you forecast {count} days, and the rule card has three rules." `{count}` two. Once, at the start of the authored round |
| `forecast.rules.lake` (new) | "At Lantern Lake the wind blows the same way for {count} days, and skies move one island a day: tomorrow brings the near island's sky, the day after the far island's. Freezing turns rain to snow. And a sky that crosses the open lake gets one step wetter: sun turns to cloud, and cloud to rain." `{count}` two. The rule card's line at level 6 |
| `forecast.instruct.6` (new) | "Your friend can send {count} clues. Pick a weather for tomorrow and one for the day after, then press Check." |
| `forecast.wind.lake` (new) | "The wind is blowing from the {side}, past {near}, from {far}." |
| `forecast.pick.both` (new) | "Pick a weather for {when} too." |
| `forecast.notyet.day` (new) | "{when} is settled. The other day could still be more than one weather." |
| `forecast.ruledout.near` (new) | "Tomorrow brings {island}'s sky, and {island} has {sky}, so tomorrow can't be {weather}." |
| `forecast.ruledout.far` (new) | "The day after brings {island}'s {sky} across the lake, one step wetter, so it can't be {weather}." |
| `forecast.ruledout.postcards` (new) | "Whichever way the wind blows, these postcards say {when} can't be {weather}." For a postcard reason with the wind shut |
| `forecast.ruledout.lake` (new) | "The day after can't be {weather}: every sky crosses the open lake and gets one step wetter." |
| `forecast.ruledout.both` (new) | "Both days share one wind and one thermometer, so it can't be {first} and then {second}." |
| `forecast.right.6` (new) | "Yes! {near}'s sky came tomorrow, and {far}'s crossed the lake the day after: {first}, then {second}." |
| `forecast.reveal.6` (new) | "Here come {count} days!" |

## Rule tests (`lake.test.ts`, and `logic.test.ts` for levels 1–5)

1. **World tables:** `LAKE_WORLDS` has 324 worlds. No set of one or two flaps decides any of them. The 72 worlds with a deciding three are exactly the near-not-rain, far-sun worlds, and that three is wind + both upwind postcards. The route decides all 324, and the deciding-four counts are 252 / 64 / 8 as tabled.
2. **Day pairs:** exactly ten pairs occur; the day after is never sunny, and no world rains one day and snows the other.
3. **Levels 1–5 unchanged:** `budgetClue` (now through `budgetStep`), `possible`, `decidingSets` and `clueOrder` give the same results as before on every level 1–5 world and state.
4. **The authored table**, row for row, and the three-flap fixture.
5. **The two-day Check:** `ruledOut2` is total over all 16 pairs, every world and every open set of up to four flaps. Each reason occurs: a tomorrow clue, a day-after clue, the lake rule, and one wind and one thermometer. A right Check needs both days decided. A not-yet names the settled day when one is. A fourth flap after a deciding three always still decides.
6. **Hints lead somewhere:** from every state with up to three flaps open in all 324 worlds, following `lakeClue` decides within four hints, never opens a fifth flap and returns null once decided. Every restart closes only the other side's postcards.
7. **Accounting:** a dead end is one miss; a ruled-out Check with both rows wrong is one miss; an empty-row Check, a repeated Check and a fourth flap after a deciding three count nothing.
8. **Seeded rounds:** the first level 6 round is the authored case. Over 300 seeds, every round is from `LAKE_WORLDS` and no three in a row lack a three-flap world.
9. **Layout:** sideways (`logic.test.ts` views) and upright (`upright.test.ts`, including 768 × 1024) at level 6, with six flaps, eight cards and Check: targets at least 100, inside, apart, clear of Home and the guide, and upright hung from the bottom. Levels 1–5 layouts are unchanged.

## Ghost finger and how-to card

- **`autotouch()`** opens the wind, the near and far postcards on its side, and the thermometer unless those three decide. It then picks the one card left in each row and presses Check. `fingerdemo` at level 6 proves the finish.
- **How-to card** (`howto.ts`; the card's 840-character limit applies):
  - step `{ from: 6, to: 6 }`: "Six flaps, two days. The wind names a side: its near island's sky comes tomorrow, its far island's crosses the lake the day after, one step wetter. Four flaps come. Pick a weather in each row and press Check."
  - note `{ from: 6, to: 6 }`: "Grown-ups only. The day after is never sunny, and the thermometer is needed whenever either day could bring rain. Four clues that can't decide, or a ruled-out pair, is a miss; two misses or Show a hint light the flaps to open (one hint). Moving up means she applied the card's three pretend rules, not that she can forecast real weather."
  - The second step ("Tomorrow's sky comes on the wind from one island; freezing turns rain to snow") stays true at level 6: tomorrow's sky is the near island's.
- **Game page:** the level row comes from `describeLevel`; the build adds level 6 to the Grows into line.

## Check tier

New level with a new layout and a two-day answer on an existing interaction:

- typecheck, `lake.test.ts` and the game's rule tests, the layout and upright tests at level 6, and the registry, lands, how-to and game-docs tests;
- one filtered scripted play, extending the `forecastdetective` case at level 6 (grown-up band) on the authored case:
  1. Open the wind, Reed Isle, Bell Isle and Owl Isle: a dead end, one miss.
  2. Open the wind, Reed Isle and Pine Isle, then Check sunny, then sunny: ruled out by the lake rule. That is the second miss, so the glow lights the thermometer (one hint).
  3. Open the thermometer, then Check sunny, then snowy: the reveal. The round ends with two misses and one hint.

  Then one upright screenshot of the two-row flaps and the two card rows;
- `fingerdemo` at level 6 (`FINGER_ONLY=forecast-detective FINGER_LEVELS=6`, grown-up band);
- `npm run build`, because the voice and how-to barrels change.

If the batch cannot finish in one run, the model and tests land first as a draft checkpoint (subtask 1), and the board and reveal follow.

## Still later

**Active definition claim:** *A third day at Lantern Lake*, grown-up level 7, on `claude/nightly-define-forecast-third-day` (levels scheduled task).

A third day (a second far island on each side, eight flaps) or a wind that turns overnight would each need its own definition. So would any real forecast language (fronts, pressure, lake-effect snow), with sources.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Show the day after's sunny card?** Default: yes, as a live card. Ruling it out from the rule card alone is part of the deduction, and its miss has a spoken reason. The alternative is to draw it crossed out from the start.
2. **Budget of four, or open all six?** Default: four, so a postcard from the wrong side is a dead end and the skippable thermometer is a real choice. Open-all would remove both decisions.
3. **One Check for both days, or one per day?** Default: one Check with a card in each row, so the shared wind and thermometer can rule out a pair. Per-day Checks would hide that reason.
4. **Island names.** Default: Pine Isle, Reed Isle, Bell Isle and Owl Isle: short, sayable, and distinct from Hill, Windmill and Lighthouse Isle. Any four such names work.
