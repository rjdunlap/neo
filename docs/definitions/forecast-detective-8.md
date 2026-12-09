# Forecast Detective, level 8: The wind turns overnight (definition)

Defined 2026-12-07, docs only, as the turning wind that [level 6's *Still later*](forecast-detective-6.md#still-later) says needs its own definition. It is a `grownup`-only rung after [A third day](forecast-detective-7.md), and the game stays in Tinker Lab. One same-game build batch with three subtasks: the model and its tests, the board and reveal, then the voice, how-to card, bot and play. Built 2026-12-07 ([PR #2932](https://github.com/rjdunlap/neo/pull/2932)); differences are on the [game page](../games/forecast-detective.md#the-wind-turns-overnight-level-8).

## Why this rung

Level 6 asks a grown-up to read the wind, then the near and far postcards on its side. That habit rests on the card's first rule, "same wind for two days". Level 8 removes that one rule and keeps the other three word for word (near island tomorrow, far island the day after across the lake one step wetter, freezing turns rain to snow):

- **two wind vanes.** One for **tonight** (one moon) and one for **tomorrow night** (two moons). Tonight's wind picks the side whose **near** island's sky comes tomorrow. Tomorrow night's wind picks the side whose **far** island's sky crosses the lake the day after. In half the worlds the two vanes point opposite ways.
- **the level 6 habit is now a trap.** Wind, both postcards on its side and the thermometer leave the day after open whenever the wind could turn. A fifth flap then cannot rescue it, because the far postcard on the other side is still shut.
- **a budget of five of seven.** The sure route is **tonight's vane, tomorrow night's vane, the near postcard on tonight's side, the far postcard on tomorrow night's side, then the thermometer**. A grown-up has to read each day's rule with its own vane.

It is still a deduction inside a disclosed pretend rule card. In the pretend picture each island's sky waits by its island until a wind blows it to town: a near sky takes one night, a far sky two. No line uses real forecast language (fronts, pressure, wind shifts), and any step toward it still needs its own sourced definition.

## What she does

Level 6's lakeside town, jetty and four islands (Pine Isle far west, Reed Isle near west, Bell Isle near east, Owl Isle far east). Seven flaps: **tonight's vane**, **tomorrow night's vane**, the four postcards in map order, and the thermometer. The rule card holds the turning-wind rules. Below the scene are level 6's two rows of four weather cards (tomorrow, one moon; the day after, two moons) and Check.

The authored round opens with `forecast.lake.turn`, then `forecast.instruct.7` at `{count}` five. She opens flaps one at a time, five stamps show how many the friend can still send, she picks one card in each row, then presses Check.

- **The open clues decide both days** (after four or five flaps): a right Check plays the reveal and lifts the unopened flaps.
- **Five open clues that do not decide** give the dead end of levels 3–7: the flaps wobble, the pet says why, the flaps close and the stamps come back. Same case, one miss.

## The model (in `lake.ts`)

Levels 6 and 7 are unchanged. Level 8 is a third sibling at the bottom of `lake.ts`:

- **`TurnWorld`**: level 6's `LakeWorld` plus `turn: 'west' | 'east'` (tomorrow night's wind; `wind` stays tonight's). **`TURN_WORLDS`**: 2 × 2 winds × 3⁴ skies × 2 temperatures = **648 worlds**, 324 with the wind turned.
- **`TURN_CLUES`**: `'wind' | 'turn' | 'farWest' | 'nearWest' | 'nearEast' | 'farEast' | 'temp'`. The board's order puts the two vanes first.
- **`forecastTurn(w)`** returns `[day1, day2]`: `weatherOf(near island on w.wind's side, temp)`, then `weatherOf(wetter(far island on w.turn's side), temp)`. When `turn === wind` it equals `forecast2`. `possibleTurn(c, open)` gives the day pairs over the agreeing worlds.
- **`turnOrder(c)`**: `wind`, `turn`, the near postcard on `c.wind`'s side, the far postcard on `c.turn`'s side, `temp`, then the other two postcards in map order.
- **`turnClue(c, open)`** calls the existing `budgetStep` with `turnOrder` and a budget of five, over the deciding five-flap sets.

Computed over the 648 worlds before writing this (a scratch enumeration, not committed):

| | Worlds |
| --- | --- |
| Some set of three or fewer flaps decides | none |
| Some four decides (always including the route's first four: both vanes, tonight's near, tomorrow night's far) | 144: that near sky not rain, that far sky sun (72 of them turned) |
| The route (both vanes + the two postcards they name + thermometer) decides | 648 |
| The route is the only deciding five | 128 |
| Two, three, four, five or eight deciding fives | 272, 64, 104, 64, 16 |

The other deciding fives swap a vane for a second postcard: when both near skies match, tonight's vane is not needed; when both far skies match, tomorrow night's is not. That is honest deduction, and the Check accepts it.

The same ten day pairs as level 6 occur. The six that never occur are the sunny day after (the lake rule) and rain on one day with snow on the other (one thermometer). Because the two days now read **different vanes and different islands**, a pair whose cards are each possible is ruled out jointly **only** by the thermometer (rainy and snowy), never by a shared wind.

### Hints

`turnClue` was checked by enumeration from every state with up to four flaps open, in all 648 worlds (64,152 states):

- following it reaches a decision in **at most five hints** from any state, never opens a sixth flap, and returns null once the open flaps decide;
- a restart closes **only the two postcards off the route** (one or two of them), never a vane, the thermometer or a route postcard.

### The Check for two days

As at level 6, with these changes:

- **Ruled out, tomorrow's card:** the first open clue in `turnOrder` whose addition removed it. If tonight's vane is shut, the reason is `forecast.ruledout.postcards` (`{when}` tomorrow), as level 6 does when its one vane is shut.
- **Ruled out, the day after's card:** the lake rule for sunny; otherwise the first removing clue in `turnOrder`, with `forecast.ruledout.postcards` (`{when}` the day after) when tomorrow night's vane is shut.
- **Ruled out together:** only rainy then snowy or snowy then rainy, said with the new `forecast.ruledout.thermo` (one thermometer for both days). Level 6's `forecast.ruledout.both` names one wind and is not used.
- **Not yet (free):** `forecast.notyet.day` names a settled day. Over the scratch check (120 sampled worlds, every open set of up to five flaps, all 16 pairs): only tomorrow settled, only the day after settled and neither all occur; both settled never occurs without a right answer.
- Each ruled-out reason occurs (tomorrow's clue, the day after's clue, the lake rule, the thermometer), and no pickable pair is left without one. A rule test enforces that the verdict is total over every world.
- An empty row says `forecast.pick.both`; the same Check again counts nothing.

### The authored case

**Tonight's wind from the west; tomorrow night's from the east (turned); Pine Isle sun; Reed Isle cloud; Bell Isle rain; Owl Isle cloud; warm.** Cloudy (Reed Isle's cloud), then rainy (Owl Isle's cloud crosses the lake as rain). Pine Isle's sun is the level 6 habit's answer (a cloudy day after) and Bell Isle's rain looks like a rainy tomorrow; neither matters. From the enumeration:

| Open clues | Pairs still possible | At level 8 |
| --- | --- | --- |
| tonight's vane alone, or tomorrow night's alone | all 10 | |
| the thermometer alone (warm) | 6: no snow | |
| tonight's vane + Reed Isle | cloudy, then cloudy, rainy or snowy | |
| **tonight's vane + Reed + Pine + thermometer** (the level 6 route) | cloudy, then **cloudy or rainy** | not decided: a fifth flap cannot finish it |
| the same + tomorrow night's vane | cloudy, then cloudy or rainy | a dead end (Owl Isle is shut) |
| both vanes + Reed + Owl | cloudy, then rainy or snowy | the thermometer decides |
| both vanes + Reed + thermometer | cloudy, then cloudy or rainy | Owl Isle decides |
| both vanes + Owl + thermometer | sunny, cloudy or rainy, then **rainy** | the day after is settled; Reed Isle decides |
| any set holding Pine Isle or Bell Isle | | cannot be completed within five |
| **both vanes + Reed + Owl + thermometer** | **cloudy, then rainy** | the only deciding five |

### A four-flap fixture (rule tests, not authored)

**Tonight's wind from the east; tomorrow night's from the west (turned); Pine Isle sun; Reed Isle rain; Bell Isle sun; Owl Isle rain; freezing.** Sunny, then cloudy. Only both vanes + Bell Isle + Pine Isle decide in four; its deciding fives are those four with the thermometer, Reed Isle or Owl Isle.

## Levels

| Level | Name (`describeLevel`) | Bands | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 8 | **The wind turns**: "The wind turns overnight: two days, two wind vanes, and your friend sends five flaps" | grown-up | Which five of seven flaps to open; which postcard each vane names; when four are enough; a weather for each day | A right Check with both days decided |

- `LEVELS` grown-up becomes `{ min: 1, max: 8 }`; school stays 1–5. No saved level is renumbered. `planFor` clamps to 8, `budgetFor(8)` is 5, `TURN_AUTHORED` is the case above, and `lake-game.ts` gains a third `LakeModel` (`TURNING`, `days: 2`).
- **Rounds:** the authored case first, then seeded from `TURN_WORLDS` with `ctx.rng`, with **a four-flap world at least one round in three** (`History.sinceMatch`, as levels 6–7) and **a turned wind at least one round in two** (a new `History.sinceTurn`, 0 in `freshHistory`). When both are due, pick from the 72 turned four-flap worlds. The same seed gives the same round.

## Screen and controls

Level 6's two-row board, with one more flap. Every target stays at least 90, well above the 64-unit grown-up floor; the build's layout test is the proof.

- **Sideways** (1024 × 768 and wider): seven flaps in one row. At level 6's 110 with 12 gaps that is 842 wide against level 7's 869 of room right of Home; if the layout test finds it too tight beside the rule card, use level 7's 92 flaps (694 wide). Cards and Check as at level 6.
- **Upright** (768 wide): the four postcards on the top row as at level 6; the row below holds tonight's vane, tomorrow night's vane, the rule card and the thermometer (4 × 110 + 3 × 12 = 476 wide, centred, starting near x 146, clear of the Home column). Heights are level 6's, so the block fits 768 × 1024 as level 6 does.
- **The vanes:** two paper wind vanes on posts, one under a single moon and one under two moons. Shut, each shows a blank card; open, its arrow points from the side the wind comes from. When the two point opposite ways, a small curved arrow between them shows the turn.
- **Reveal:** two nights and mornings, as level 6: the first vane swings and the near sky slides in; then the second vane swings (turning round if the wind turned) and the far sky crosses the lake one step wetter, as snow on a freezing day. A tap skips it.
- All `Graphics` in palette colours, paper cut-out with crayon outline ([art style](../ART-STYLE.md)). The stamps sit on the thermometer flap.

## Accounting, help and ending

As at levels 6–7, with a budget of five:

- **Free:** any flap, the rule card, a locked-flap tap, a not-yet Check, a Check with a row empty, a repeated Check, and a fifth flap after four already decide.
- **A miss:** a dead end (five open flaps that do not decide), or a ruled-out Check.
- **Two misses:** the one glow hint, following `turnClue`, closing only the off-route postcards.
- **Show a hint:** follows `turnClue`. With deciding flaps open, it crosses out the ruled-out cards in both rows. A restart closing one postcard says `forecast.hint.restart.4`; two say `forecast.hint.restart.5` with `{count}`.
- **Assisted ending:** at most five hints reach a decision, then the glow marks one card in each row. One ordinary sticker.
- **Adaptation:** level 8 is the new grown-up top. A smooth round means she applied the card's pretend rules, not that she can forecast real weather.

## Speech (`voice.ts`)

`LAKE_ISLAND` and `{when}` are unchanged. **Every new line has a slot**, so all play on device speech and no clip render is needed.

| Line | Level 8 use |
| --- | --- |
| `forecast.instruct.7`, `forecast.postcard`, the temperature lines, `forecast.real`, `forecast.locked`, `forecast.deadend`, `forecast.deadend.snow`, `forecast.glow.budget`, `forecast.hint.*`, `forecast.ruledout.near`, `forecast.ruledout.far`, `forecast.ruledout.lake`, `forecast.ruledout.postcards`, `forecast.pick.both`, `forecast.notyet.day`, `forecast.reveal.6` | Reused (`{count}` five where counted, two for the reveal). `forecast.ruledout.far` already names the island, so it is true for a turned wind |
| `forecast.lake.turn` (new) | "Back at Lantern Lake, the wind can turn in the night. Forecast {count} days." `{count}` two |
| `forecast.rules.turn` (new) | "The wind can turn in the night, so there are {count} wind vanes. Tonight's wind brings its near island's sky tomorrow. Tomorrow night's wind brings its far island's sky across the lake, one step wetter: sun to cloud, cloud to rain. Freezing turns rain to snow." `{count}` two. Replaces `forecast.rules.lake` on the rule card at level 8 |
| `forecast.wind.tonight` (new) | "Tonight the wind blows from the {side}, past {near}." |
| `forecast.wind.turns` (new) | "Tomorrow night the wind turns. It blows from the {side}, from {far}." When `turn` differs from an open `wind` |
| `forecast.wind.holds` (new) | "Tomorrow night the wind blows from the {side}, from {far}." When it matches, or tonight's vane is shut |
| `forecast.ruledout.thermo` (new) | "Both days share one thermometer, so it can't be {first} and then {second}." |
| `forecast.right.8` (new) | "Yes! Tonight's wind brings {near}'s sky, and tomorrow night's brings {far}'s across the lake. {first}, then {second}." |

## Rule tests (`lake8.test.ts`)

1. `TURN_WORLDS` has 648 worlds, 324 turned; no set of three or fewer flaps decides any; the 144 four-flap worlds are exactly tonight's near not rain and tomorrow night's far sun, and the route's first four decides each; the route decides all; the deciding-five counts are as tabled.
2. `forecastTurn` equals `forecast2` whenever `turn === wind`; the same ten pairs occur; the day after is never sunny; no world rains one day and snows the other.
3. Levels 6 and 7 unchanged: `forecast2`, `possible2`, `lakeClue`, `forecast3`, `lake3Clue` and their Checks give the same results as before.
4. The authored table row for row (including the level 6 route left undecided and the dead end with tomorrow night's vane added), and the four-flap fixture.
5. The verdict is total over all 16 pairs, every world and every open set of up to five flaps; each ruled-out reason occurs; a jointly ruled-out pair is always rainy and snowy; a not-yet names exactly the settled day.
6. Hints: from every state with up to four flaps open, `turnClue` decides within five, never opens a sixth flap, returns null once decided, and restarts close only off-route postcards. (A sampled sweep is fine if the full one is slow, as `lake3.test.ts` notes.)
7. Accounting: a dead end and a ruled-out Check are one miss each; an empty-row Check, a repeated Check and a fifth flap after a deciding four count nothing.
8. Seeded rounds: the first is the authored case; over 300 seeds no three rounds in a row lack a four-flap world and no two in a row lack a turned wind.
9. Layout at level 8, sideways and upright (including 768 × 1024): seven flaps, eight cards and Check, targets at least 90, inside, apart, clear of Home and the guide. Levels 6–7's layouts are unchanged.

## Ghost finger and how-to card

- **`autotouch()`** opens both vanes, the near postcard on tonight's side, the far postcard on tomorrow night's side, and the thermometer unless the first four decide, picks the one card left in each row and presses Check. `fingerdemo` at level 8 proves the finish.
- **How-to card** (840-character limit): step `{ from: 8, to: 8 }`: "Seven flaps, two days, two wind vanes. Tonight's vane names the side whose near island's sky comes tomorrow. Tomorrow night's vane names the side whose far island's sky crosses the lake the day after, one step wetter. The wind can turn. Open up to five flaps, pick a weather in each row and press Check." Reveal step `{ from: 8, to: 8 }`: "A right Check shows both nights' winds and the skies they bring." Note `{ from: 8, to: 8 }`: "Grown-ups only. Read each day's postcard from that day's vane. The thermometer is needed whenever either day could bring rain. The rules are pretend."

## Check tier

A new level on level 6's interaction, with one more flap:

- typecheck, `lake8.test.ts` and the game's rule tests, layout and upright tests at level 8, and the registry, lands, how-to, clips and game-docs tests;
- one filtered scripted play (`forecastdetective`, grown-up, level 8, authored case): (1) open tonight's vane, Reed, Pine and the thermometer, Check cloudy, cloudy: not yet, free; (2) open tomorrow night's vane: a dead end, one miss; (3) open both vanes, Reed and Owl, Check cloudy, sunny: ruled out by the lake rule, second miss, the glow lights the thermometer; (4) open the thermometer, Check cloudy, rainy: the reveal; then one upright 2x screenshot;
- `fingerdemo` at level 8 (`FINGER_ONLY=forecast-detective FINGER_LEVELS=8`, grown-up band);
- `npm run build`.

If the batch cannot finish in one run, the model and tests land first as a draft checkpoint, and the board and reveal follow.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Two vane flaps, or one vane that shows both nights?** Default: two flaps, so skipping tomorrow night's vane (when both far skies match) is a real choice and costs a stamp like any clue.
2. **Budget five, or four?** Default: five. With four, only the 144 four-flap worlds could be solved, so most rounds would be impossible.
3. **How often the wind turns.** Default: at least one round in two, from a pool where half the worlds turn anyway. Always turning would make tomorrow night's vane a formality.
4. **Two days, or three with level 7's outer islands?** Default: two. A turning wind over three days (three vanes, ten flaps, a new phone row) is now defined as level 9 in [forecast-detective-9.md](forecast-detective-9.md).
