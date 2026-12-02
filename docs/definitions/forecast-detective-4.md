# Forecast Detective, level 4: Rain or snow (definition)

Defined 2026-11-30, docs only, and **built 2026-11-30** ([PR #2566](https://github.com/rjdunlap/neo/pull/2566)), as the rung [level 3](forecast-detective-3.md#still-later) names: a friend can send **three** flaps, and every case has rain on the wind, so the thermometer matters. Level 4 reuses the level 1–3 model in `src/games/forecast-detective/logic.ts` (36 worlds, `possible`, `tomorrow`, the two pretend rules), the scene, the flaps, the four weather cards, the stamps, the mailbags, the dead end and the reveal. One build batch, `forecast-detective 3`.

## Why this rung

Level 3 teaches that some clues decide and some do not, and there the thermometer never helps (0 of its 24 worlds). Level 4 turns that around. **Rain is coming from the upwind island in every case**, so the wind and its postcard leave two weathers, rain or snow, and only the thermometer can tell which. A friend sends three flaps, one at a time. The learning purpose is the next step of the [study](../deep-dives/subjects/weather-water.md#build-slices-in-order)'s evidence case: **a clue that did not matter last time can be the one that decides this time, because which clues matter depends on what the others showed** (NGSS [MS-ESS2-5](https://www.nextgenscience.org/pe/ms-ess2-5-earths-systems) stays the far horizon). It is still a deduction inside the disclosed pretend rule and claims nothing about real forecasts.

What changes from level 3, in short:

| By role, not by island | Level 3 (two flaps) | Level 4 (three flaps) |
| --- | --- | --- |
| Worlds | 24: the upwind sky is sun or cloud | 12: rain upwind |
| Thermometer first can be completed | 0 of 24 | **12 of 12** |
| Wind first | 24 of 24 | 12 of 12 |
| Upwind postcard first | 24 of 24 | 12 of 12 |
| Downwind postcard first | 8 of 24 (matching postcards) | 4 of 12 (both rain) |
| The one order rule | open the wind, then the postcard it names | **open a postcard only after the wind**; the thermometer can come at any point |

## What she does

The same harbour town, islands, noticeboard and rule card. The pet opens with `forecast.instruct.3` at `{count}` three: "Your friend can send only three clues. Pick them one at a time, then pick the weather." Three stamps show how many clues the friend can still send. She opens flaps one at a time, seeing and hearing each clue before the next. Once three are open, the last flap shows the empty mailbag.

- **The three open clues decide:** she picks the one weather left and presses Check. A right Check plays the reveal.
- **The three do not decide:** the three flaps wobble, the pet says why, they close after about 1.5 s, the three stamps come back, and she chooses again on the **same case** (one miss, as at level 3).

A first flap or pair that cannot be completed is not announced, as at level 3: she finds out when the third flap opens. The sure route is **the wind, then the postcard from the island it names, with the thermometer before, between or after them.** It decides all 12 cases. The tempting dead end is the one level 3 trained: the wind and both postcards, skipping the thermometer, which leaves rain or snow.

The *Can't tell yet* card is **not on the board**, for level 3's reasons: three clues always can decide, so it would never be right, and the four-card board keeps level 1's upright layout. Knowing that rain always comes at this level does not shorten a round: a Check is right only with a deciding set open, and with fewer clues the right weather is still a free `not-yet`.

## The model (additions to `logic.ts`)

Generalize level 3's two-flap code by budget rather than forking it:

- **`budgetFor(level)`**: 2 at level 3, 3 at level 4. It replaces the `BUDGET` constant in `game.ts`, including `budgeted` (now `level >= 3`), the stamps, the mailbags, `openBudgeted`, the dead end and the locked tap.
- **`decidingSets(w, n)`**: the `n`-clue sets of `CLUES` that leave one weather. `decidingPairs(w)` becomes `decidingSets(w, 2)`, and the four triples are wind+west+east, wind+west+temp, wind+east+temp and west+east+temp.
- **`LEVEL4_WORLDS`**: `WORLDS.filter(rainUpwind)`, the 12 worlds. Computed over all 36 worlds with the shipped `possible`, these are exactly the worlds with no deciding pair, and every one has a deciding triple:

  | Deciding triples | Worlds | Which |
  | --- | --- | --- |
  | wind + upwind postcard + thermometer only | 8 | rain upwind; the downwind island shows sun or cloud |
  | that, **or** both postcards + thermometer | 4 | both islands show rain (whichever way the wind blows, rain comes) |

  The thermometer is in every deciding triple (12 of 12), and wind + both postcards decides none: it always leaves rainy and snowy.
- **What a first pick or pair leaves** (over the 12 worlds; *can be completed* means some deciding triple contains the open flaps):

  | Open | Can be completed | Weathers left |
  | --- | --- | --- |
  | wind, upwind postcard, or downwind postcard | 12, 12, 4 | four |
  | thermometer | 12 | three (warm rules out snow, freezing rules out rain) |
  | wind + upwind postcard | 12 | rainy, snowy |
  | wind + thermometer | 12 | three |
  | upwind postcard + thermometer | 12 | three |
  | upwind + downwind postcards | 4 (both rain) | two or three |
  | downwind postcard + thermometer | 4 (both rain) | three |
  | wind + downwind postcard | **0** | four |
- **`pairOutcome`** already works for any number open (`decided`); the build renames it `budgetOutcome` or keeps the name, and the game calls it when the open count reaches `budgetFor(level)`.
- **`check3`** is already budget-agnostic and is reused unchanged: a weather the open clues rule out is `ruled-out`; one still possible is `right` when it is the only one and a free `not-yet` otherwise. A non-deciding three never reaches Check, because the dead end closes the flaps first.
- **`budgetClue(c, open, budget)`**, the hint, generalizing `pairClue`. The *route* is the first `budget` clues of `clueOrder(c)`: wind and upwind postcard at level 3, plus the thermometer at level 4.
  - nothing open: `'wind'`;
  - the open flaps are inside some deciding set of size `budget`: take that set, preferring the one that holds the whole route, and name its first closed clue in `clueOrder`;
  - otherwise `restart`: close the open flaps that are off the route and name the first closed route clue. At level 4 this always closes exactly **the downwind postcard** (computed: the only flap a restart closes in any reachable state) and keeps the wind and the thermometer;
  - the open count has reached `budget`: `null`, and Show a hint crosses out the ruled-out cards as before.

  Checked by enumeration before writing this: `budgetClue(c, open, 2)` equals the shipped `pairClue` on every level 3 state (the 24 worlds, nothing or one flap open), so `pairClue` can become a call to it. At level 4 it never names the downwind postcard, never needs a fourth flap, and reaches a deciding triple in **at most three hints from any state** (three from nothing open). The return value for a restart carries which flaps to close as well as which to open, because at level 4 a restart can keep flaps.

### The authored case

**Wind from Lighthouse Isle (east); Hill Isle (west) sun; Lighthouse Isle rain; freezing.** Tomorrow: snowy. It mirrors level 3's authored case (there the rain was downwind and did not matter; here it is upwind and does). Its one deciding triple is wind + east + temp. Every set she can open, from `possible`:

| Open clues | Still possible | At level 4 |
| --- | --- | --- |
| wind | sunny, cloudy, rainy, snowy | can be completed |
| west | sunny, cloudy, rainy, snowy | cannot be completed |
| east | sunny, cloudy, rainy, snowy | can be completed |
| temp | sunny, cloudy, snowy | can be completed |
| wind + west | sunny, cloudy, rainy, snowy | cannot be completed |
| wind + east | rainy, snowy | can be completed (temp) |
| wind + temp | sunny, cloudy, snowy | can be completed (east) |
| west + east | sunny, rainy, snowy | cannot be completed |
| west + temp | sunny, cloudy, snowy | cannot be completed |
| east + temp | sunny, cloudy, snowy | can be completed (wind) |
| wind + west + east | rainy, snowy | dead end (rain or snow) |
| wind + west + temp | sunny, cloudy, snowy | dead end |
| **wind + east + temp** | **snowy** | decides |
| west + east + temp | sunny, snowy | dead end |

### The both-rain example (a rule-test fixture, not authored as a round)

**Wind from Hill Isle (west); both islands rain; warm.** Tomorrow: rainy. Deciding triples: wind + west + temp, **and** west + east + temp. Wind + west + east leaves rainy and snowy, and wind + east + temp leaves sunny, cloudy and rainy. Any deciding triple is accepted, including one without the wind.

## Levels

| Level | Name (`describeLevel`) | Bands | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 4 | **Rain or snow**: "Rain or snow: your friend sends three flaps, and the thermometer matters" | school, grown-up | Which three flaps to open, one at a time, and the weather they leave | A right Check with a deciding three open |

- `LEVELS` becomes school `{ min: 1, max: 4 }` and grown-up `{ min: 1, max: 4 }`; levels 1–3 keep their numbers, so no saved level or pin is renumbered. `Plan.level` widens to `1 | 2 | 3 | 4`, `planFor` clamps to 4, `AUTHORED` gains the level 4 case, and `answersFor(4)` returns the four weathers.
- **Rounds:** the authored case first. Later rounds are seeded from `LEVEL4_WORLDS` with `ctx.rng`, with a both-rain world (the 4) at least one round in three, so that she meets the second accepted triple. At level 4 `postcardsMatch` always means both rain, so `History.sinceMatch` and the level 3 pool rule carry over unchanged. The same seed gives the same round.

## Screen and controls

The level 1 board and layout, sideways and upright: `forecastLayout(view, 4)` equals `forecastLayout(view, 1)`, and the layout and upright tests add level 4.

- **Stamps:** three, in the corner of the last flap where level 3 draws two, sized down if three do not fit inside that 150-unit flap; still drawn, not a target. Opening a flap fades one, and a dead end brings all three back.
- **Locked flap, dead end and reveal** as at level 3, with three flaps: the closed flap shows the mailbag after three are open, and tapping it says `forecast.locked` at `{count}` three and counts nothing; taps on flaps are ignored during the dead end's close; after a right Check the unopened flap lifts too, then the reveal and `forecast.right.4`.
- **Pause sheet:** Start again (the same case, flaps closed, keeping misses and hints) and Show a hint.

## Accounting, help and ending

- **Free:** opening a flap, the rule card, tapping a locked flap, selecting a card, a `not-yet` Check with one or two flaps open (`forecast.notyet.3` with `{left}` the number actually left: two after one flap, one after two), and repeating a Check with nothing changed.
- **A miss** (a gentle `boing` and a spoken reason): a **dead end** (three open flaps that do not decide), or a **ruled-out Check** with the level 1–2 `forecast.ruledout.*` line. A dead end counts for level 3's reason: choosing the clues is the level's decision. One unlucky blind postcard still leaves the round smooth.
- **Two misses** in a round: the shell's one glow hint, once per round. The glow **follows `budgetClue`**, so the glow and Show a hint never disagree: it closes only what a restart would close (the downwind postcard, when the open flaps cannot be completed), then lights the next clue it names, in turn, then the right card. In a both-rain world with the downwind postcard already open, the glow keeps it and lights the other postcard. Level 3's glow, which closes every flap off the route, is not changed by this batch.
- **Show a hint** (1 hint each) follows `budgetClue`: it opens the named flap with its line. A restart closes the downwind postcard without counting a miss, says `forecast.hint.restart.4`, and then opens the next clue with that clue's own line. With three open it crosses out the ruled-out cards (`forecast.hint.cross`).
- **A hint line names only what is open.** `forecast.hint.pair` ("the wind says its sky is coming") is said only when the wind is open; a postcard named before the wind is open, as in a both-rain world with the downwind postcard open, gets `forecast.hint.postcard`.
- **Assisted ending:** at most three hints from any state reach a deciding three, and the glow then marks the answer, so the round always ends with a right Check and the one ordinary sticker.
- **Finishing:** `ctx.finish({ misses, hints })` once, after the reveal.
- **Adaptation:** two smooth rounds at level 4 mean she chose clues that decide inside the valley's rule when rain is coming. They do not show that she can forecast real weather, and the how-to card says so.

## Speech (`voice.ts`)

Level 3's lines say "two" or describe the two-flap route, so several cannot be reused as they stand. The clue, rule, ruled-out, reveal and `forecast.real` lines are reused unchanged, and nothing new claims anything about real weather, so no source check is needed beyond the [levels 1–2 sources](forecast-detective.md#speech-voice-scriptts).

| Line | Level 4 use |
| --- | --- |
| `forecast.instruct.3`, `forecast.locked` | Reused with `{count}` three |
| `forecast.notyet.3` | Reused; the build passes `{left}` as the number actually left (today `game.ts` passes a constant and says the instruction again after two flaps) |
| `forecast.deadend` | Reworded to "These {count} can't decide. Your friend will send {count} more.", which reads the same at level 3 |
| `forecast.deadend.snow` (new) | "Rain is coming, but rain or snow? These three can't tell. Your friend will send three more." Said instead of `forecast.deadend` when the three leave exactly rainy and snowy (the wind and both postcards) |
| `forecast.hint.wind`, `forecast.hint.temp`, `forecast.hint.postcard`, `forecast.hint.pair` | Reused as above; `hint.pair` only with the wind open |
| `forecast.hint.restart.4` (new) | "The {island} postcard won't help this time, so I put it back." Level 3's line says the clue "can't decide with any other" and to start with the wind, both false here: the downwind postcard does decide in the both-rain worlds, and the wind is often already open |
| `forecast.glow.4` (new) | "Follow the glow, one flap at a time, then pick the weather." Level 3's glow line names only the wind and a postcard |
| `forecast.right.4` (new) | "Yes! Rain was coming, and the thermometer told rain from snow: {weather}." True in every level 4 case |

Slotted lines play with device speech, as level 3's build notes describe; the two new slot-free lines can take clips in a later voice batch.

## Rule tests (`logic.test.ts`)

1. **Triple table:** over the 36 worlds, `decidingSets(w, 3)` is non-empty for all; `LEVEL4_WORLDS` is the 12 rain-upwind worlds, exactly those with no deciding pair; 8 have only the route triple and 4 (both rain) also west + east + temp; and over `LEVEL4_WORLDS`, the thermometer is in every deciding triple and wind + west + east decides none (in the other 24 worlds both can differ).
2. **The sure route:** in every level 4 world, wind + upwind postcard + thermometer decides. First-pick and pair counts match the table above (wind + downwind postcard: 0 of 12).
3. **The authored table**, row for row, and the both-rain example's triples.
4. **`check3` at three:** with a deciding three, the one weather left is `right` and every other is `ruled-out` with `ruledOutBy` naming an open clue; with one or two open, a possible weather is `not-yet`. `pairOutcome` is the dead end exactly when three open flaps leave more than one weather.
5. **Hints lead somewhere:** `budgetClue(c, open, 2)` equals `pairClue` on every level 3 state. At level 4, from every state with up to two flaps open in every world, following `budgetClue` reaches a deciding three within three hints, never has four flaps open, never names the downwind postcard, and every restart closes exactly the downwind postcard.
6. **Accounting:** a dead end and a ruled-out Check count one miss each; a `not-yet` Check, a locked-flap tap and a repeated Check count nothing; two misses give exactly one glow hint per round; a restart hint is not a miss.
7. **Seeded rounds:** the first level 4 round is the authored case; over 300 seeds every round is from `LEVEL4_WORLDS` and at least one in three is both rain.
8. **Layout:** `forecastLayout` and `uprightForecast` at level 4 pass the existing view sets.

## Ghost finger and how-to card

- **`autotouch()`** already opens the wind, the upwind postcard and the thermometer whenever rain is upwind, then picks the one weather left and Checks, so it plays level 4 unchanged; `fingerdemo` at level 4 proves the finish.
- **How-to card** (`howto.ts`), level-scoped entries for level 4, which must fit the card's 840-character limit (the how-to test checks it; shorten as level 3's build did if needed):
  - step `{ from: 4, to: 4 }`: "Three flaps come: open one, look, then choose the next. Three that can't decide close again. Pick the weather and press Check."
  - note `{ from: 4, to: 4 }`: "Rain is coming every time, so the thermometer matters: open a postcard only after the wind. Three clues that can't decide, or a ruled-out weather, is a miss; two misses or Show a hint light the flaps to open (one hint). Moving up means she chose clues with the valley's pretend rule, not that she can forecast real weather."
  - The goal line is unchanged.
- **Game page:** the level row comes from `describeLevel`, and the build adds level 4 to the Grows into line.

## Check tier

New levels on an existing interaction (the budgeted flaps, dead end and restart hint are level 3's, generalized):

- typecheck and the game's rule tests (above), the layout and upright tests at level 4, and the registry, lands, how-to and game-docs tests;
- one filtered scripted play by extending the `forecastdetective` case (`BROWSER_SUITE=forecastdetective`) at level 4 on the authored case: the wind, Hill Isle and Lighthouse Isle (a dead end with the rain-or-snow line, 1 miss); then the wind and Lighthouse Isle, a *rainy* Check (a free not-yet), a *sunny* Check (ruled out, the second miss, so the glow lights the thermometer, one hint); the thermometer, a locked-flap tap on Hill Isle, then *snowy* to the reveal (2 misses, 1 hint);
- `fingerdemo` at level 4 (`FINGER_ONLY=forecast-detective FINGER_LEVELS=4`);
- `npm run build`, because the voice and how-to barrels change.

Not established by any of these: whether a school-age child reaches for the thermometer on purpose after level 3 taught that it never helped, and whether a three-flap dead end feels fair. Those are person checks, [parked](../DEVICE-CHECKS.md) under the phone focus.

## Build notes

- **The two new slot-free lines took a `{count}` slot** (three at this level): `forecast.deadend.snow` says "These {count} can't tell. Your friend will send {count} more." and `forecast.glow.4` begins "Your friend can send {count}:". Every new level 4 line is then slotted and plays with device speech, as this definition intended, rather than needing rendered clips (the clips test requires a clip for every slot-free line).
- **The hint-line rule applies at level 3 too:** a postcard named before the wind is open gets `forecast.hint.postcard` at both levels.
- **Level 3's glow** is unchanged, as open decision 3 says; making it follow `budgetClue` is queued in Next ten.

## Still later

**A third island** is [defined as level 5](forecast-detective-5.md) (2026-12-01). The **grown-up Lantern Lake case** remains undefined, as [levels 1–2](forecast-detective.md#what-comes-next) list it.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Mix in two-clue worlds at level 4?** Default: no, only the 12 rain-upwind worlds, as the queued line set. Alternative: also draw level 3's 24 worlds, where two of the three flaps already decide and she may Check early, so the choice becomes whether the thermometer is needed. Not chosen now because it changes what a smooth round means; it is a natural level 5 if play shows level 4 is learned by habit.
2. **Announce a pair that cannot be completed?** Default: no, as at level 3; the dead end shows after the third flap, and Show a hint offers the restart on request.
3. **Level 3's glow:** left as built in this batch; since [PR #2573](https://github.com/rjdunlap/neo/pull/2573) it follows `budgetClue(c, open, 2)` as level 4's does, and the two levels share one glow line, `forecast.glow.budget` (was `forecast.glow.4`; level 3's `forecast.glow.3` is gone).
