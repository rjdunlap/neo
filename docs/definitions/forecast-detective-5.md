# Forecast Detective, level 5: Three islands (definition)

Defined 2026-12-01, docs only, and **built 2026-12-02** ([PR #2646](https://github.com/rjdunlap/neo/pull/2646)), as the **third island** that [levels 1–2](forecast-detective.md#what-comes-next) and [level 4](forecast-detective-4.md#still-later) list. A third island, **Windmill Isle**, sits north of the harbour town, so the wind can blow from three ways and there are three postcards. A friend still sends three flaps, as at level 4. Level 5 reuses the level 3–4 machinery in `src/games/forecast-detective/` (the budget, stamps, mailbags, dead end, `check3`, `budgetClue`, the reveal) and adds one island, one flap and a five-flap layout. One build batch, `forecast-detective 4`.

## Why this rung

Levels 3 and 4 each have one island that matters and one that does not, so "the postcard the wind names" is a choice between two. Level 5 makes it one of three, and mixes the two kinds of case that levels 3 and 4 kept apart:

- **The upwind sky is sun or cloud** (108 of 162 worlds): the wind and its postcard decide with two flaps, and she can Check straight away. Two postcards stay shut and do not matter.
- **Rain is upwind** (54 of 162): the wind, its postcard and the thermometer are the only three that decide, as at level 4.

The learning purpose is the next step of the [weather and water study](../deep-dives/subjects/weather-water.md#build-slices-in-order)'s evidence case: **the wind tells you which one of several sources to read, and most of the evidence on the board can stay unread**. With three postcards, opening "both postcards" stops being a near-miss and becomes a dead end that leaves all four weathers. It is still a deduction inside the disclosed pretend rule and claims nothing about real forecasts.

Why not the other options the queued line named: mixing level 3's and level 4's worlds without a new island adds no decision a level 4 player lacks (the level 4 route decides all 36 worlds), so a smooth round would mean nothing new; the [level 4 definition](forecast-detective-4.md#open-decisions) left that only as a response to play evidence, and there is none yet. The grown-up Lantern Lake case (three rules, several days) is still listed under [Still later](#still-later); it needs more than one build batch.

## What she does

The same harbour town, rule card, weather cards and Check. The authored round opens with `forecast.north` ("A third island! {island} is to the north, so the wind can blow from three ways now.") before `forecast.instruct.3` at `{count}` three. Five flaps now: the wind vane, Hill Isle, Windmill Isle, Lighthouse Isle and the thermometer, the postcards in map order. She opens flaps one at a time; three stamps show how many the friend can still send.

- **The open clues decide** (after two or three flaps): she picks the one weather left and presses Check. A right Check with two open plays the reveal and lifts the unopened flaps, as at level 3.
- **Three open clues do not decide:** the dead end of level 4: the flaps wobble, the pet says why, they close, the stamps come back, same case, one miss.

The sure route is **the wind, then the postcard from the island it names, then the thermometer only if that postcard shows rain**. The wind, its postcard and the thermometer decide all 162 worlds, so the level 4 habit still works; what is new is choosing the one postcard out of three, and noticing when two flaps are already enough.

## The model (changes to `logic.ts`)

Levels 1–4 keep their two-island model and all their counts. Level 5 adds the north island beside it rather than reshaping it:

- **`Side`** gains `'north'`; **`World.north?: Sky`** is present only in level 5 worlds; **`ClueId`** gains `'north'`.
- **`WORLDS3`**: 3 winds × 3 × 3 × 3 skies × 2 temperatures = **162 worlds**. `CLUES3` is `['wind', 'west', 'north', 'east', 'temp']`, the noticeboard's order.
- **`possible(c, open)`** enumerates `WORLDS3` when `c.north` is set and `WORLDS` otherwise, so a level 5 case is never judged against two-island worlds. `subsets` and `decidingSets` take the case's clue list the same way.
- **`clueOrder(c)`** becomes the wind, the upwind island, the thermometer, then the other islands in map order (west, north, east). At levels 1–4 it is unchanged.
- **`budgetClue`** gains one guard: **`null` once the open flaps already decide**, so a hint never asks for a third flap when two decide. At levels 3–4 the guard never fires before the budget is reached (no single clue decides, and no level 4 world has a deciding pair), so level 3–4 hints are unchanged. The route is the first three clues of `clueOrder` (wind, upwind postcard, thermometer).

Computed over the 162 worlds with the two pretend rules (enumerated before writing this, using the level 4 model as a check: it reproduces level 4's 12 rain-upwind worlds with a deciding three):

| | Worlds |
| --- | --- |
| No single clue decides | 162 |
| A pair decides (always and only wind + upwind postcard) | 108, the upwind sky is sun or cloud |
| No pair decides | 54, rain upwind |
| Some three decides | 162 |
| Wind + upwind postcard + thermometer decides | 162 |
| Three postcards and no wind decide | 12 (all three postcards the same sun or cloud) |

Deciding threes, by role:

| Worlds | Deciding threes |
| --- | --- |
| 54 rain upwind | wind + upwind postcard + thermometer only |
| 96 sun or cloud upwind | any three that hold wind + upwind postcard (with the thermometer or either other postcard) |
| 12 sun or cloud upwind, all three postcards alike | those, **or** the three postcards |

What a first flap can lead to, within three (*can be completed* means some deciding three holds it):

| Open | Sun or cloud upwind (108) | Rain upwind (54) |
| --- | --- | --- |
| wind, upwind postcard, thermometer | all | all |
| one of the other two postcards | 108 of 216 openings (only with the wind and the upwind postcard) | **none** |
| wind + one other postcard | 108 of 216 (add the upwind postcard) | none |

### Hints

`budgetClue(c, open, 3)` with the guard, checked by enumeration from every state with up to two flaps open in all 162 worlds:

- it reaches a decision in **at most three hints** from any state, never needs a fourth flap and never names a postcard other than the upwind one (it may name the upwind postcard before the wind in the 12 all-alike worlds when two other postcards are open, which completes the three-postcard set);
- a restart closes only postcards off the route: **one or two** other postcards, never the wind or the thermometer. Two are closed when both other postcards are open in a world they cannot complete.

### The authored case

**Wind from Windmill Isle (north); Hill Isle rain; Windmill Isle cloud; Lighthouse Isle sun; warm.** Tomorrow: cloudy. The rain on Hill Isle is the tempting postcard and does not matter. Every set she can open, from the enumeration:

| Open clues | Still possible | At level 5 |
| --- | --- | --- |
| any one flap | four (the thermometer: sunny, cloudy, rainy) | Hill Isle, Lighthouse Isle alone can be completed only with the wind and Windmill Isle |
| **wind + Windmill Isle** | **cloudy** | decides; she can Check |
| wind + Hill Isle, wind + Lighthouse Isle | four | can be completed (Windmill Isle) |
| wind + thermometer, Windmill Isle + thermometer | sunny, cloudy, rainy | can be completed |
| Hill Isle + Lighthouse Isle, Hill Isle + thermometer, Lighthouse Isle + thermometer | three or four | cannot be completed |
| wind + Windmill Isle + any third | cloudy | decides |
| wind + Hill Isle + Lighthouse Isle | four | dead end |
| wind + Hill Isle + thermometer, wind + Lighthouse Isle + thermometer | sunny, cloudy, rainy | dead end |
| the three postcards; any two postcards + thermometer | three or four | dead end |

### A rain-upwind fixture (rule tests, not authored as a round)

**Wind from Hill Isle (west); Hill Isle rain; Windmill Isle sun; Lighthouse Isle rain; freezing.** Tomorrow: snowy. Only wind + Hill Isle + thermometer decides; wind + Hill Isle + Lighthouse Isle leaves rainy and snowy (`forecast.deadend.snow`).

## Levels

| Level | Name (`describeLevel`) | Bands | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 5 | **Three islands**: "Three islands: the wind can blow from three ways, and your friend sends three flaps" | school, grown-up | Which of five flaps to open, one at a time, and when the open ones already decide | A right Check with deciding flaps open (two or three) |

- `LEVELS` becomes school `{ min: 1, max: 5 }` and grown-up `{ min: 1, max: 5 }`; levels 1–4 keep their numbers, so no saved level or pin is renumbered. `Plan.level` widens to `1 | … | 5`, `planFor` clamps to 5, `budgetFor(5)` is 3, `AUTHORED` gains the level 5 case, and `answersFor(5)` returns the four weathers.
- **Rounds:** the authored case first; later rounds are seeded from `WORLDS3` with `ctx.rng`, with **rain upwind at least one round in three**, using level 1's `History.sinceRain` rule (rain upwind is a third of `WORLDS3` already, so the rule only stops a long dry run). The same seed gives the same round.

## Screen and controls

Five 150-unit flaps do not fit either board as it stands, so level 5 gets its own flap arrangement; cards, Check and the scene are unchanged. Checked against the layout test's views before writing this:

- **Sideways** (`forecastLayout`, narrowest view 1024 wide): the rule card plus five flaps is 940 wide, but only 869 fits right of the Home column. The **five flaps take the noticeboard row** (814 wide, centred in the room right of Home), and the **rule card drops below the first flap**, at the top-left of the scene (in the 1024 × 768 view: flaps from x 162, rule card centred near x 217, y 239, clear of Home's 120 × 215 corner). Wider views keep that arrangement.
- **Upright** (`uprightForecast`, 768 wide): five flaps in a row are 814 wide and do not fit, so they take **two rows**: the three postcards on top in map order (482 wide), and below them the wind vane, the rule card and the thermometer (442 wide). The block is 316 tall instead of 276; on the shortest upright view (768 × 1024) its top lands at y 68, clear of Home (the top row starts at x 143).
- **Scene:** Windmill Isle sits on the horizon behind the town, centred (`l.windmill`, about `scene.y - 0.32 scene.h`), drawn small with a windmill, from palette colours like the other islands. The wind vane gains a north arrow; the reveal's sky slides down from the north island.
- Every flap and the rule card stay at least 100 units; the stamps sit on the last flap (the thermometer) as at level 4.

## Accounting, help and ending

As at level 4, with these level 5 notes:

- **Free:** opening a flap, the rule card, a locked-flap tap, a `not-yet` Check with one or two flaps open, a repeated Check, and **opening a third flap after two already decide** (any third keeps the case decided, so it can never become a dead end).
- **A miss:** a dead end (three open flaps that do not decide) or a ruled-out Check. One blind postcard still leaves a round smooth.
- **Two misses:** the one glow hint, following `budgetClue` as at levels 3–4 (`forecast.glow.budget`), closing only off-route postcards.
- **Show a hint:** follows `budgetClue`; with deciding flaps open it crosses out the ruled-out cards (`forecast.hint.cross`). A restart that closes two postcards says `forecast.hint.restart.5`.
- **Assisted ending:** at most three hints reach a decision, then the glow marks the answer: one ordinary sticker.
- **Adaptation:** two smooth rounds at level 5 mean she picked the postcard the wind names out of three, inside the valley's rule. They do not show that she can forecast real weather, and the how-to card says so.

## Speech (`voice.ts`)

Island names come from `ISLAND`, which gains `north: 'Windmill Isle'`. Every new line has a slot, so all play with device speech and no clip is required (the clips test requires a clip for each slot-free line, as level 4's build notes found).

| Line | Level 5 use |
| --- | --- |
| `forecast.wind`, `forecast.postcard`, clue, rule, `forecast.ruledout.wind`, `forecast.real` | Reused with the new island name |
| `forecast.instruct.3`, `forecast.locked`, `forecast.notyet.3`, `forecast.deadend`, `forecast.deadend.snow` | Reused with `{count}` three; the snow line when three open flaps leave exactly rainy and snowy |
| `forecast.hint.*`, `forecast.hint.restart.4`, `forecast.glow.budget` | Reused; the restart line when one postcard closes |
| `forecast.north` (new) | "A third island! {island} is to the north, so the wind can blow from three ways now." Once, at the start of the authored round |
| `forecast.ruledout.islands3` (new) | "{a} has {skyA}, {b} has {skyB} and {c} has {skyC}, so it can't be {weather}." For a weather the three postcards rule out with the wind shut; `forecast.ruledout.islands` names only Hill and Lighthouse Isle and would be false |
| `forecast.hint.restart.5` (new) | "Those {count} postcards won't help this time, so I put them back." When a restart closes two (`{count}` two) |
| `forecast.right.5` (new) | "Yes! The wind came from {island}, so its sky was the one to read: {weather}." True in every level 5 case |

## Rule tests (`logic.test.ts`)

1. **World tables:** `WORLDS3` has 162 worlds; no single clue decides any; the deciding pairs are exactly wind + upwind postcard in the 108 sun-or-cloud-upwind worlds; every world has a deciding three, wind + upwind postcard + thermometer decides all 162; the 54 rain-upwind worlds have only that three; the three postcards decide exactly the 12 alike worlds.
2. **Levels 1–4 unchanged:** `possible`, `decidingSets`, `clueOrder` and `budgetClue` give the same results as before on every level 1–4 world and state (the guard never fires below the budget there).
3. **The authored table**, row for row, and the rain-upwind fixture.
4. **`check3` at level 5:** with wind + upwind postcard open in a sun-or-cloud world, the one weather left is `right`; a ruled-out weather names an open clue in `ruledOutBy`; `pairOutcome` is the dead end exactly when three open flaps leave more than one weather; a third flap after a deciding pair always still decides.
5. **Hints lead somewhere:** from every state with up to two flaps open in all 162 worlds, following `budgetClue` decides within three hints, never opens a fourth flap, returns null once decided, names no postcard but the upwind one, and every restart closes only one or two non-upwind postcards.
6. **Accounting:** as level 4's item 6, plus a third flap after a deciding pair counts nothing.
7. **Seeded rounds:** the first level 5 round is the authored case; over 300 seeds every round is from `WORLDS3` and no three in a row are without rain upwind.
8. **Layout:** sideways and upright at level 5 pass the existing view sets with five flaps (targets at least 100, inside, apart, clear of Home and the guide, upright hung from the bottom), and levels 1–4 layouts are unchanged.

## Ghost finger and how-to card

- **`autotouch()`** opens the wind, the postcard it names and, only when that shows rain, the thermometer, then picks the one weather left and Checks; it must learn the north flap. `fingerdemo` at level 5 proves the finish.
- **How-to card** (`howto.ts`; the card's 840-character limit applies):
  - step `{ from: 5, to: 5 }`: "Five flaps, three islands. The wind names one island; open its postcard. Three flaps come, but two can be enough. Pick the weather and press Check."
  - note `{ from: 5, to: 5 }`: "The wind can blow from three islands now, so most postcards don't matter. Three clues that can't decide, or a ruled-out weather, is a miss; two misses or Show a hint light the flaps to open (one hint). Moving up means she chose clues with the valley's pretend rule, not that she can forecast real weather."
  - The first step ("a postcard from each island") stays true.
- **Game page:** the level row comes from `describeLevel`; the build adds level 5 to the Grows into line.

## Check tier

New level with a new layout on an existing interaction:

- typecheck and the game's rule tests (above), the layout and upright tests at level 5, and the registry, lands, how-to and game-docs tests;
- one filtered scripted play by extending the `forecastdetective` case at level 5 on the authored case: the wind and Hill Isle and Lighthouse Isle (a dead end, 1 miss); then the thermometer and the wind, a *snowy* Check (ruled out by the warm thermometer, the second miss, so the glow lights Windmill Isle, one hint); Windmill Isle, then *cloudy* to the reveal (2 misses, 1 hint). A second, fresh authored round checks the two-flap finish: the wind and Windmill Isle, then *cloudy* to the reveal with three flaps still shut. One upright screenshot of the two-row flaps;
- `fingerdemo` at level 5 (`FINGER_ONLY=forecast-detective FINGER_LEVELS=5`);
- `npm run build`, because the voice and how-to barrels change.

Whether a school-age child reads the wind before reaching for the rainy postcard is a person check, [parked](../DEVICE-CHECKS.md) under the phone focus.

## Still later

The **grown-up Lantern Lake case** (three rules, several days) that [levels 1–2](forecast-detective.md#what-comes-next) list is [defined as level 6](forecast-detective-6.md). Mixing level 3 and level 4 worlds without a new island stays a response to play evidence, as level 4's [open decision 1](forecast-detective-4.md#open-decisions) says.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Budget of three, or open all five?** Default: three, so the dead end of wind + the two wrong postcards teaches that most postcards do not matter. Open-all would let her read every postcard and skip the choice.
2. **Name and landmark of the north island.** Default: Windmill Isle, a windmill, easy to draw with `Graphics` and to say. Any short, sayable name works; keep it distinct from Hill and Lighthouse.
3. **Rule card placement sideways.** Default: below the first flap, at the top-left of the scene. If the build finds it crowds Hill Isle's drawing, move Hill Isle's drawing right rather than shrinking a flap.
