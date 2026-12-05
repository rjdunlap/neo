# Forecast Detective, level 7: A third day at Lantern Lake (definition)

**Built:** levels 1–7, level 7 *A third day at Lantern Lake* built 2026-12-05 ([PR #2815](https://github.com/rjdunlap/neo/pull/2815), [game page](../games/forecast-detective.md#a-third-day-at-lantern-lake-level-7)). Further cases need their own definition. Build choices that differ from the defaults above: all eight flaps are 92 units in both orientations, cards are 110×104, and upright the lake takes spare height up to 300 (minimum 180).

Defined 2026-12-04, docs only, as the **third day** that [level 6's *Still later*](forecast-detective-6.md#still-later) lists: a second far island on each side and eight flaps. It is a `grownup`-only rung after [Lantern Lake](forecast-detective-6.md), and the game stays in Tinker Lab. One same-game build batch with three subtasks: the model and its tests, the board and reveal, then the voice, how-to card, bot and play. Not built yet.

## Why this rung

Level 6 asks a grown-up to read two postcards on the wind's side, apply three rules for the day after, and notice when the thermometer can be skipped. Level 7 keeps **the same rule card, word for word**, and adds one more island on each side, so the habit has to stretch:

- **a third day.** Skies still move one island a day, so the third day brings the **outer** upwind island's sky. The outer island sits beyond the far island, joined to it by a sandbar, so its sky crosses the open lake **once**, like the far island's, and gets one step wetter. No new rule is needed, and no rule changes.
- **a longer route.** The friend sends **five of eight** flaps: the wind, the three postcards on its side, and the thermometer. Three postcards on the wrong side are three dead ends.
- **a rarer skip.** The thermometer can be skipped only when no day can bring rain: the near sky is not rain and both far skies are sun. That is 216 of the 2,916 worlds (one in thirteen, against level 6's one in four and a half), so a grown-up has to look for it rather than expect it.

It is still a deduction inside a disclosed pretend rule card and claims nothing about real forecasts. Any step toward real forecast language still needs its own sourced definition.

## What she does

The level 6 lakeside town, wider. On each side, from the town outward: the **near island** (reed beds), the **far island** (across open water), and the **outer island** (beyond the far island along a sandbar). Eight flaps: the wind vane, the six postcards in map order, and the thermometer. Below the scene are **three rows** of four weather cards, one each for **tomorrow** (one moon), **the day after** (two moons) and **the third day** (three moons), and Check.

The authored round opens with `forecast.lake3`, then `forecast.instruct.7` at `{count}` five. She opens flaps one at a time, five stamps show how many the friend can still send, she picks one card in each row, then presses Check.

- **The open clues decide all three days** (after four or five flaps): a right Check plays the reveal and lifts the unopened flaps.
- **Five open clues that do not decide** give the dead end of levels 3–6: the flaps wobble, the pet says why, the flaps close and the stamps come back. Same case, one miss.

The sure route is **the wind, then the near, far and outer postcards on its side, then the thermometer**. Those five decide all 2,916 worlds.

## The model (in `lake.ts`)

Level 6's model gains a three-day sibling; level 6 is unchanged.

- **`Lake3World`**: level 6's world plus `outerWest`, `outerEast: Sky`. **`LAKE3_WORLDS`**: 2 winds × 3⁶ skies × 2 temperatures = **2,916 worlds**.
- **`LAKE3_CLUES`**: `'wind' | 'outerWest' | 'farWest' | 'nearWest' | 'nearEast' | 'farEast' | 'outerEast' | 'temp'`, the noticeboard's order.
- **`forecast3(w)`** returns `[day1, day2, day3]`: the near upwind sky, then `wetter` of the far and of the outer upwind skies, each through `weatherOf(sky, temp)`. `possible3(c, open)` gives the day triples over the agreeing worlds, and `dayOf(d)` the per-day sets.
- **`lake3Order(c)`**: the wind, the upwind near, far and outer postcards, the thermometer, then the other side's near, far and outer postcards.
- **`lake3Clue(c, open)`** calls the existing `budgetStep` with `lake3Order` and a budget of five.

Computed over the 2,916 worlds before writing this (a scratch enumeration, not committed):

| | Worlds |
| --- | --- |
| Some set of three or fewer flaps decides | none |
| Some four decides (always and only the wind + the three upwind postcards) | 216: near sky not rain, far and outer skies sun |
| The route (wind + three upwind postcards + thermometer) decides | 2,916 |
| The route is the only deciding five | 2,700 |
| Four deciding fives (the deciding four with any fifth) | 216 |

Twenty-two of the 64 day triples occur. The other 42 have a sunny day after or third day (the lake rule), or rain on one day and snow on another (one thermometer).

### Hints

`lake3Clue` was checked by enumeration from every state with up to four flaps open in all 2,916 worlds (475,308 states):

- following it reaches a decision in **at most five hints** from any state, never opens a sixth flap, and returns null once the open flaps decide;
- a restart closes **only the other side's postcards** (one, two or three of them), never the wind, the thermometer or an upwind postcard.

### The Check for three days

A Check needs one card in each row. With a row empty, Check plays `forecast.pick.both` with `{when}` the first empty day and counts nothing. Otherwise, as at level 6:

- **Right:** the triple is the only one left.
- **Not yet (free):** the triple is still possible but others are too. When one or two days are settled, the pet names them (`forecast.notyet.days`, `{when}` such as "tomorrow" or "tomorrow and the third day"). Every mix of settled and open days occurs except all three settled.
- **Ruled out (one miss however many rows are wrong):** the first reason in this order: tomorrow's card is not possible (its first ruling clue in `lake3Order`); the day after's or the third day's card is not possible (that clue, or the **lake rule** for sunny); otherwise **one wind and one thermometer for all three days**. Each reason occurs (counted over every world, every open set of up to five flaps and all 64 triples).
- The same Check again counts nothing.

`ruledOut3` is total, and a rule test enforces it.

### The authored case

**Wind from the east; Fern Isle (outer west) sun; Pine Isle (far west) rain; Reed Isle (near west) cloud; Bell Isle (near east) cloud; Owl Isle (far east) sun; Gull Isle (outer east) cloud; freezing.** Cloudy, then cloudy (Owl Isle's sun gains a cloud on the lake), then snowy (Gull Isle's cloud crosses as rain and freezes). Pine Isle's rain with the freezing thermometer looks like snow, and Fern Isle's sun looks like a sunny day; neither matters. From the enumeration:

| Open clues | Triples still possible | At level 7 |
| --- | --- | --- |
| any one flap but the thermometer | 22 | |
| the thermometer alone (freezing) | 12: no rain on any day | |
| wind + Bell Isle | 7: cloudy, then any | |
| wind + Bell + Owl | cloudy, cloudy, then cloudy, rainy or snowy | |
| wind + Bell + Owl + Gull | cloudy, cloudy, then rainy or snowy | the thermometer decides |
| wind + Bell + Owl + thermometer | cloudy, cloudy, then cloudy or snowy | Gull Isle decides |
| wind + Bell + Gull + thermometer | cloudy, then cloudy or snowy, then **snowy** | the third day is settled; Owl Isle decides |
| wind + Owl + Gull + thermometer | sunny, cloudy or snowy, then cloudy, snowy | Bell Isle decides |
| any set holding a west postcard | | cannot be completed within five |
| **wind + Bell + Owl + Gull + thermometer** | **cloudy, cloudy, snowy** | the only deciding five |

### A four-flap fixture (rule tests, not authored)

**Wind from the west; Fern Isle sun; Pine Isle sun; Reed Isle cloud; Bell Isle rain; Owl Isle rain; Gull Isle cloud; warm.** Cloudy, cloudy, cloudy. Only the wind + Fern + Pine + Reed decides in four; any fifth keeps it decided, so its deciding fives are those four with the thermometer or any east postcard.

## Levels

| Level | Name (`describeLevel`) | Bands | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 7 | **A third day**: "A third day at Lantern Lake: three days, the same three rules, and your friend sends five flaps" | grown-up | Which five of eight flaps to open; when four are enough; a weather for each day | A right Check with all three days decided |

- `LEVELS` grown-up becomes `{ min: 1, max: 7 }`; school stays 1–5. No saved level is renumbered. `planFor` clamps to 7, `budgetFor(7)` is 5, `LAKE3_AUTHORED` is the case above.
- **Rounds:** the authored case first, then seeded from `LAKE3_WORLDS` with `ctx.rng`, with **a four-flap world at least one round in three** (kept in `History.sinceMatch`, as level 6 keeps its three-flap worlds). The same seed gives the same round.

## Screen and controls

Level 6's `lake-layout.ts` takes a day count and a flap size. Every target stays at least 90, well above the 64-unit grown-up floor. Sizes below come from level 6's constants (`CHECK` 130, `UPRIGHT_FLOOR` 24, card row 566 wide); the build's layout test is the proof.

- **Sideways** (1024 × 768 and wider): eight 96 flaps with 12 gaps are 852 wide against 869 of room right of Home; the rule card drops below the first flap, as at levels 5–6. Three card rows of 110 × 104 with 10 gaps (332 tall) sit from y 416 to the 20 margin, Check beside them, so the scene keeps about 262 between the flaps and the cards.
- **Upright** (768 wide): the six postcards take the top row in map order at 90 with 12 gaps (600 wide, from x 144, clear of the Home column); the wind vane, the rule card and the thermometer take the row below at 110. From the bottom up: Check alone (bottom at the 24 floor), the three card rows (332 tall), a 180-tall scene. On 768 × 1024 the block is 90 + 16 + 110 + 12 + 180 + 12 + 332 + 12 + 130 = 894 tall plus the floor, so the top row starts near y 106. Taller views hang the same block from the bottom.
- **Scene:** level 6's jetty and lanterns; Fern Isle and Gull Isle sit at the far edges, each joined to its far island by a pale sandbar. All `Graphics` in palette colours, paper cut-out with crayon outline.
- **Reveal:** three nights and mornings: the near sky slides in, then the far sky crosses one step wetter, then the outer sky walks the sandbar and crosses the same way (and turns to snow on a freezing day). A tap skips it.
- The stamps sit on the thermometer flap.

## Accounting, help and ending

As at level 6, with five for four:

- **Free:** any flap, the rule card, a locked-flap tap, a not-yet Check, a Check with a row empty, a repeated Check, and a fifth flap after four already decide.
- **A miss:** a dead end (five open flaps that do not decide), or a ruled-out Check.
- **Two misses:** the one glow hint, following `lake3Clue`, closing only the other side's postcards.
- **Show a hint:** follows `lake3Clue`. With deciding flaps open, it crosses out the ruled-out cards in all three rows. A restart closing one postcard says `forecast.hint.restart.4`; two or three say `forecast.hint.restart.5` with `{count}`.
- **Assisted ending:** at most five hints reach a decision, then the glow marks one card in each row. One ordinary sticker.
- **Adaptation:** level 7 is the new grown-up top. Two struggling rounds step down to 6. A smooth round means she applied the card's three pretend rules, not that she can forecast real weather.

## Speech (`voice.ts`)

`LAKE_ISLAND` gains `outerWest: 'Fern Isle'` and `outerEast: 'Gull Isle'` (short, sayable, distinct from the other seven islands). `{when}` gains "the third day". **Every new line has a slot**, so all play on device speech and no clip render is needed.

| Line | Level 7 use |
| --- | --- |
| `forecast.rules.lake`, `forecast.postcard`, the temperature lines, `forecast.real`, `forecast.locked`, `forecast.deadend`, `forecast.deadend.snow`, `forecast.glow.budget`, `forecast.hint.*`, `forecast.ruledout.near`, `forecast.ruledout.postcards`, `forecast.pick.both` | Reused (`{count}` five where counted). The rule card line stays true: it says the far island's sky crosses the lake, and the outer island's does the same one day later |
| `forecast.lake3` (new) | "Welcome back to Lantern Lake! Now you forecast {count} days, with the same three rules." `{count}` three |
| `forecast.rules.lake3` (new) | "The outer islands are one more day away. Their skies walk the sandbar, then cross the lake one step wetter, {count} days from now." `{count}` three. Plays after `forecast.rules.lake` on the rule card at level 7 |
| `forecast.instruct.7` (new) | "Your friend can send {count} clues. Pick a weather for each day, then press Check." |
| `forecast.wind.lake3` (new) | "The wind is blowing from the {side}, past {near}, from {far} and {outer}." |
| `forecast.notyet.days` (new) | "The clues settle {when}. Another day could still be more than one weather." |
| `forecast.ruledout.far3` (new) | "The {when} brings {island}'s {sky} across the lake, one step wetter, so it can't be {weather}." For the day after and the third day |
| `forecast.ruledout.lake3` (new) | "The {when} can't be {weather}. Its sky crosses the open lake and gets one step wetter." |
| `forecast.ruledout.all3` (new) | "All {count} days share one wind and one thermometer, so it can't be {first}, {second}, then {third}." |
| `forecast.right.7` (new) | "Yes! {near}, then {far}, then {outer}: {first}, {second}, {third}." |
| `forecast.reveal.6` | Reused with `{count}` three |

## Rule tests (`lake.test.ts`)

1. `LAKE3_WORLDS` has 2,916 worlds; no set of three or fewer flaps decides any; the 216 four-flap worlds are exactly near-not-rain, far-and-outer-sun, and that four is the wind + the three upwind postcards; the route decides all; deciding-five counts are 2,700 / 216 as tabled.
2. Exactly 22 triples occur; neither later day is ever sunny; no world rains one day and snows another.
3. Level 6 unchanged: `forecast2`, `possible2`, `lakeClue` and the level 6 Check give the same results as before.
4. The authored table row for row, and the four-flap fixture.
5. `ruledOut3` is total over all 64 triples, every world and every open set of up to five flaps; each reason occurs; a not-yet names exactly the settled days.
6. Hints: from every state with up to four flaps open, `lake3Clue` decides within five, never opens a sixth flap, returns null once decided, and restarts close only the other side's postcards.
7. Accounting: a dead end and a ruled-out Check are one miss each; an empty-row Check, a repeated Check and a fifth flap after a deciding four count nothing.
8. Seeded rounds: the first is the authored case; over 300 seeds no three rounds in a row lack a four-flap world.
9. Layout at level 7, sideways and upright (including 768 × 1024): eight flaps, twelve cards and Check, targets at least 90, inside, apart, clear of Home and the guide, upright hung from the bottom. Level 6's layout is unchanged.

## Ghost finger and how-to card

- **`autotouch()`** opens the wind, the three upwind postcards and the thermometer unless the first four decide, picks the one card left in each row and presses Check. `fingerdemo` at level 7 proves the finish.
- **How-to card** (840-character limit): step `{ from: 7, to: 7 }`: "Eight flaps, three days. The wind names a side: its near island's sky comes tomorrow, its far island's the day after, its outer island's the third day; the far and outer skies cross the lake one step wetter. Five flaps come." Note `{ from: 7, to: 7 }`: "Grown-ups only. The thermometer is needed whenever any day could bring rain. Moving up means she applied the card's three pretend rules, not that she can forecast real weather."

## Check tier

A new level on level 6's interaction, with a third row:

- typecheck, `lake.test.ts` and the game's rule tests, layout and upright tests at level 7, and the registry, lands, how-to and game-docs tests;
- one filtered scripted play (`forecastdetective`, grown-up, level 7, authored case): (1) open the wind, Bell, Owl, Gull and Reed: a dead end, one miss; (2) open the wind, Bell, Owl and Gull, then Check cloudy, sunny, snowy: ruled out by the lake rule, second miss, the glow lights the thermometer; (3) open the thermometer, Check cloudy, cloudy, snowy: the reveal; then one upright 2x screenshot;
- `fingerdemo` at level 7 (`FINGER_ONLY=forecast-detective FINGER_LEVELS=7`, grown-up band);
- `npm run build`.

If the batch cannot finish in one run, the model and tests land first as a draft checkpoint, and the board and reveal follow.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Budget five, or six?** Default: five, so every wrong-side postcard is a dead end and the four-flap skip is a real choice.
2. **Outer islands' sky: one lake crossing or two?** Default: one (the sandbar route). Two crossings would make the third day always rain or snow, so the outer postcard would never matter.
3. **Island names.** Default: Fern Isle and Gull Isle. Any two short, sayable names distinct from the other seven work.
