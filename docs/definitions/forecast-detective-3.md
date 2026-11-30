# Forecast Detective, level 3: Fewest clues (definition)

Defined 2026-11-29, docs only, as the first follow-up named in [levels 1–2](forecast-detective.md#what-comes-next). **Built 2026-11-29** ([PR #2516](https://github.com/rjdunlap/neo/pull/2516)), with three choices the definition left open, recorded under [Build notes](#build-notes). Level 3 reuses the level 1–2 model in `src/games/forecast-detective/logic.ts` (36 worlds, `possible`, `tomorrow`, the two pretend rules), the scene, the flaps, the four weather cards and the reveal. One build batch, `forecast-detective 2`.

## Why this rung

At levels 1–2 she may open every flap, so she never has to judge which clues matter. Level 1 just lets her over-collect, and level 2 takes one clue away at random. Level 3 makes choosing the clues the decision: **a friend can send only two flaps.** The learning purpose is the one the [study](../deep-dives/subjects/weather-water.md#build-slices-in-order) named for this case, narrowed to its next step: **some clues decide and some do not, and you can pick the clue that will decide before you look** (NGSS [MS-ESS2-5](https://www.nextgenscience.org/pe/ms-ess2-5-earths-systems) as the far horizon, as at levels 1–2). It is still a deduction inside the disclosed pretend rule, and it never claims anything about real forecasts.

## What she does

The same harbour town, islands, noticeboard and rule card. The pet opens with `forecast.instruct.3`: "Your friend can send only two clues. Pick them one at a time, then pick the weather." Two little stamps on the noticeboard's corner (drawn, not a target) show how many clues the friend can still send. She opens one flap, sees and hears its clue, then opens a second. Once two are open, the other two flaps show an empty mailbag on their covers.

- **The two open clues decide:** she picks the one weather left and presses Check. A right Check plays the reveal.
- **The two open clues do not decide:** the pet says why at once (`forecast.deadend`: "These two can't decide. Your friend will send two more."), the two flaps close after about 1.5 s, both stamps come back, and she chooses again on the **same case**. This counts **one miss** (see [Accounting](#accounting-help-and-ending)).

She picks **one flap at a time, seeing each before the next.** That rule matters. If she had to choose both blind, no pair would work in every case: wind plus a postcard decides only when that postcard is from the island upwind, and she cannot know which island is upwind until the vane is open. Picked one at a time, there is always a sure route: **open the wind vane first, then the postcard from the island it names.** That route decides every level 3 case (24 of 24, below), and it is what the level teaches.

The *Can't tell yet* card is **not on the board** at level 3. Every level 3 case can be decided with two clues, so it would never be right. With it on the board, any two flaps followed by *Can't tell yet* would end the round without the choice the level is about. Without it, the board keeps level 1's four cards and its upright layout, which already passes on phones.

## The model (additions to `logic.ts`)

- **Pairs.** The six unordered pairs of `CLUES`. `decidingPairs(w)` lists the pairs `p` with `possible(w, p).size === 1`.
- **Which worlds can be level 3 cases.** Over the 36 worlds (computed from `possible`, and a rule test):

  | Deciding pairs | Worlds | Which |
  | --- | --- | --- |
  | wind + upwind postcard only | 16 | the upwind sky is sun or cloud, and the two postcards differ |
  | wind + upwind postcard, **or** both postcards | 8 | both islands show the same sun or the same cloud |
  | none | 12 | rain upwind: the thermometer is needed as well, so three clues |

  `LEVEL3_WORLDS` is the 24 worlds with a deciding pair. The 12 rain-upwind worlds are **excluded**, because two flaps can never decide them. That means the thermometer is never part of a deciding pair at level 3 (0 of 24). It is the clue that does not help here, though she cannot know that before she looks, and it says something true about it (warm rules out snow).
- **What a first pick leaves** (computed over the 24 worlds): opening the wind first can always be completed (24 of 24); a postcard first can be completed in 16 of 24 (when it is the upwind one, or when the postcards match); the thermometer first never can (0 of 24). A first flap that cannot be completed is not announced: she finds out when the second flap opens, as she would with a real friend.
- **`pairOutcome(c, open)`** with exactly two open: `'decides'` when `decided(c, open)`, else `'dead-end'`.
- **`check3(c, open, answer)`**, the level 3 check, reusing `check` with the budget as the limit:
  - one flap open: as `check` (a weather the open clue rules out is `ruled-out`; one still possible is `not-yet`, which is free);
  - two open and deciding: `right` for the one weather left, `ruled-out` (with `ruledOutBy`) for any other;
  - two open and not deciding never reaches Check, because the dead end closes the flaps first. If a Check races the 1.5 s close, it is ignored.

  `check`'s own "every available clue is open" test is not changed for levels 1–2.
- **`pairClue(c, open)`**, the level 3 hint. `usefulClue` cannot be reused: with nothing open it picks the thermometer (warm or freezing leaves three weathers, the wind alone still leaves four), and the thermometer is a dead end here.
  - nothing open: `'wind'`;
  - one open and part of a deciding pair of `c`: the partner. For the wind, that is the upwind postcard. For the upwind postcard, it is the wind. For the downwind postcard when the postcards match, it is the other postcard;
  - one open that is in no deciding pair of `c` (the thermometer, a rain postcard, or the downwind postcard when the postcards differ): `'restart'`, meaning close it and open the wind;
  - two open (deciding): `null`, and Show a hint crosses out the ruled-out cards as at levels 1–2.

### The authored case

**Wind from Lighthouse Isle (east); Hill Isle (west) rain; Lighthouse Isle sun; freezing.** Tomorrow: sunny. The rain postcard and the freezing thermometer are the tempting dead ends, because together they look like snow. Its one deciding pair is wind + east. Every first pick and every pair, from `possible` (the order she opens them does not matter for the set):

| Open clues | Still possible | At level 3 |
| --- | --- | --- |
| wind | sunny, cloudy, rainy, snowy | can be completed (east) |
| west | sunny, cloudy, rainy, snowy | cannot be completed |
| east | sunny, cloudy, rainy, snowy | can be completed (wind) |
| temp | sunny, cloudy, snowy | cannot be completed |
| wind + west | sunny, cloudy, rainy, snowy | dead end |
| **wind + east** | **sunny** | decides |
| wind + temp | sunny, cloudy, snowy | dead end |
| west + east | sunny, rainy, snowy | dead end |
| west + temp | sunny, cloudy, snowy | dead end |
| east + temp | sunny, cloudy, snowy | dead end |

### The two-pair example (a rule-test fixture, not authored as a round)

**Wind from Hill Isle (west); both islands cloud; warm.** Tomorrow: cloudy. Deciding pairs: wind + west, **and** west + east. Wind + east leaves all four weathers, and every pair with the thermometer leaves sunny, cloudy and rainy. This shows that **any deciding pair is accepted**, including one without the wind.

## Levels

| Level | Name (`describeLevel`) | Bands | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 3 | **Fewest clues**: "Fewest clues: your friend sends only two flaps, so pick the two that tell" | school, grown-up | Which two flaps to open, one at a time, and the weather they leave | A right Check with two flaps open |

- `LEVELS` becomes school `{ min: 1, max: 3 }` and grown-up `{ min: 1, max: 3 }`; levels 1–2 keep their numbers, so no saved level or pin is renumbered. `Plan.level` widens to `1 | 2 | 3`, `planFor` clamps to 3, and `AUTHORED` gains a level 3 case. `answersFor(3)` returns the four weathers, as level 1 does.
- **Rounds:** the authored case first. Later rounds are seeded from `LEVEL3_WORLDS` with `ctx.rng`, with a matching-postcards world (the 8) at least one round in three, so that she meets the second accepted pair. `History` gains `sinceMatch`. The same seed gives the same round.

## Screen and controls

The level 1 board and layout: four flaps, the rule card, four cards and Check, sideways and upright. `forecastLayout(view, 3)` equals `forecastLayout(view, 1)`, and the layout and upright tests add level 3.

- **Stamps:** two small stamps drawn at the right end of the noticeboard row, inside the existing flap row's box and not a target. Opening a flap fades one stamp, and a dead end brings both back.
- **Locked flaps:** after two flaps are open, the closed flaps show an empty mailbag. Tapping one says `forecast.locked` ("Your friend could only send two. Pick the weather from these.") and counts nothing. Opening a flap that is already open repeats its line, as at levels 1–2.
- **Dead end:** the two open flaps wobble once, the line plays, and they close together; both stamps return. Taps on flaps are ignored for the 1.5 s close.
- **Reveal:** after a right Check, the two unopened flaps lift too (the thermometer often shows freezing, which did not matter), then the night-and-morning reveal as at level 1. The pet adds `forecast.right.3`: "Yes! Just two clues, and only {weather} fits."
- **Pause sheet:** Start again (the same case, flaps closed, keeping misses and hints) and Show a hint, as at levels 1–2.

## Accounting, help and ending

- **Free:** opening a flap, the rule card, tapping a locked flap, selecting a card, a `not-yet` Check with one flap open (`forecast.notyet.3`: "Your friend can send one more. Which clue would tell?"), and repeating a Check with nothing changed.
- **A miss** (a gentle `boing` and a spoken reason):
  - a **dead end**: two open flaps that do not decide, followed by `forecast.deadend`;
  - a **ruled-out Check**: with one flap open, or with a deciding pair, a weather the open clues rule out, followed by the level 1–2 `forecast.ruledout.*` line.

  A dead end counts because choosing the clues is the decision level 3 asks for. A blind first postcard can be unlucky, but one miss still counts as a smooth round, and the sure route never misses.
- **Two misses** in a round: the shell's one glow hint, once per round. The open flaps close, the wind vane glows; once it is opened, the upwind postcard glows; once both are open, the right card glows.
- **Show a hint** (1 hint each) follows `pairClue`: it opens the named flap with its reason (`forecast.hint.wind`, or `forecast.hint.pair`: "The {island} postcard: the wind says its sky is coming."). On `'restart'` it closes the open flap without counting a miss and opens the wind (`forecast.hint.restart`: "That clue can't decide with any other. Let's start with the wind."). With a deciding pair open, it crosses out the ruled-out cards (`forecast.hint.cross`).
- **Assisted ending:** at most two hints from any state reach a deciding pair: a restart plus the wind, or the wind then its postcard. The glow then marks the answer, so the round always ends with a right Check, earning the one ordinary sticker.
- **Finishing:** `ctx.finish({ misses, hints })` once, after the reveal.
- **Adaptation:** two smooth rounds at level 3 mean she picked clues that decide inside the valley's rule. They do not show that she can forecast real weather, and the how-to card says so.

## Speech (`voice.ts`)

New lines only; the clue, rule, ruled-out, reveal and `forecast.real` lines are reused unchanged. Every new line is about the pretend valley and the friend's two clues, and none claims anything about real weather, so no new source check is needed beyond the [levels 1–2 sources](forecast-detective.md#speech-voice-scriptts).

- `forecast.instruct.3`: "Your friend can send only two clues. Pick them one at a time, then pick the weather."
- `forecast.notyet.3`: "Your friend can send one more. Which clue would tell?"
- `forecast.deadend`: "These two can't decide. Your friend will send two more."
- `forecast.locked`: "Your friend could only send two. Pick the weather from these."
- `forecast.hint.pair`: "The {island} postcard: the wind says its sky is coming."
- `forecast.hint.restart`: "That clue can't decide with any other. Let's start with the wind."
- `forecast.right.3`: "Yes! Just two clues, and only {weather} fits."

## Rule tests (`logic.test.ts`)

1. **Pair table:** `decidingPairs` over all 36 worlds matches the three-row table above (16, 8 and 12). `LEVEL3_WORLDS` has 24 worlds, none with rain upwind, and the thermometer is in no deciding pair.
2. **The sure route:** in every level 3 world, wind plus the upwind postcard decides. First-pick counts are 24 for the wind, 16 for each postcard and 0 for the thermometer.
3. **The authored table**, row for row, and the two-pair example's pairs.
4. **`check3`:** one flap open gives `not-yet` or `ruled-out` exactly as `check` does. With a deciding pair, the one weather left is `right` and every other weather is `ruled-out`, with `ruledOutBy` naming an open clue. `pairOutcome` is `'dead-end'` exactly when two open flaps leave more than one weather.
5. **Hints lead somewhere:** from every reachable state of every level 3 world (nothing open, any one flap, any deciding pair), following `pairClue` reaches a deciding pair within two hints and never opens a third flap. With nothing open it never names the thermometer.
6. **Accounting:** a dead end and a ruled-out Check count one miss each. A `not-yet` Check, a locked-flap tap and a repeated Check count nothing. Two misses give exactly one glow hint per round, and a restart hint is not a miss.
7. **Seeded rounds:** the first level 3 round is the authored case. Over 300 seeds, every round is from `LEVEL3_WORLDS` and at least one round in three has matching postcards.
8. **Layout:** `forecastLayout` and `uprightForecast` at level 3 pass the existing view sets.

## Ghost finger and how-to card

- **`autotouch()` at level 3:** open the wind, then the upwind postcard, select the one weather left, Check. `fingerdemo` at level 3 proves the finish.
- **How-to card** (`howto.ts`). The card is level-scoped entry by entry, and level 3 adds its own entries:
  - step `{ from: 3, to: 3 }`: "Your friend sends only two flaps: open one, look, then choose the second. If the two can't decide, your friend sends two more. Pick the weather and press Check."
  - note `{ from: 3, to: 3 }`: "Opening the wind vane first always works; a postcard first works sometimes, the thermometer never. Two clues that can't decide, or a ruled-out weather, is a miss; two misses or Show a hint light the flaps to open (one hint). A pretend valley rule: real forecasts use many measurements and are still sometimes wrong. Moving up means she chose clues with the valley's rule, not that she can forecast real weather."

  The two unscoped steps (the flaps and the valley's rule) and the finish line apply unchanged. The goal line widens to "Work out tomorrow's weather from clues, say when the clues can't tell, or pick the clues that will."
- **Game page:** the level row comes from `describeLevel`, and the build adds level 3 to the Grows into line.

## Check tier

New-interaction tier, because the flap budget, the dead end and the restart hint are new behaviour on an existing board:

- typecheck and the game's rule tests (above), the layout and upright tests at level 3, and the registry, lands, how-to and game-docs tests;
- one filtered scripted play by extending the `forecastdetective` case (`BROWSER_SUITE=forecastdetective`) at level 3, on the authored case: the thermometer then the Hill Isle postcard (a dead end, 1 miss), a locked-flap tap, then the wind and Lighthouse Isle, a ruled-out *snowy* Check (the second miss, so the glow, one hint), then *sunny* to the reveal (2 misses, 1 hint). The locked-flap tap comes after the deciding pair is open, because taps during the dead end's close are ignored;
- `fingerdemo` at level 3 (`FINGER_ONLY=forecast-detective FINGER_LEVELS=3`);
- one portrait screenshot at level 3 with two flaps open and the mailbags showing;
- `npm run build`, because the voice and how-to barrels change.

Not established by any of these: whether a school-age child picks the wind on purpose or by luck, and whether a dead end feels fair. Those are person checks, [parked](../DEVICE-CHECKS.md) under the phone focus.

## Still later

The other two follow-ups in [levels 1–2](forecast-detective.md#what-comes-next) remain undefined: **a third island** and a **grown-up Lantern Lake case**. A level where the thermometer matters with a budget of **three** would be a natural fourth rung (the 12 rain-upwind worlds), but it needs its own definition (queued in [Next ten](../ready/next/) 2026-11-30).

## Build notes

- **The glow keeps the sure route open.** Two misses close only open flaps that are off the route (anything but the wind and the upwind postcard), so a deciding wind + upwind pair stays open and the answer card glows at once. Closing it, as the accounting line above first read, would only make her reopen the same two flaps.
- **A glow line of its own,** `forecast.glow.3`: "Follow the glow: the wind first, then the {island} postcard." The level 1–2 line says cards were crossed out, which the level 3 glow does not do.
- **Slotted lines, device speech.** `forecast` lines are rendered as voice clips, and this run did not run the voice model, so the six new lines without a slot each carry one: the flap count (`{count}`, `{left}`), the upwind island, and the restart hint names the clue it closes ("The {clue} can't decide with any other clue."). Slotted lines play with device speech, as the clip rules intend.
- **The stamps** sit inside the last flap's lower-right corner. On a phone held upright the flap row is at the top edge, so a corner above the row would be off the screen. The how-to step and note were shortened to fit the card's 840-character limit.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Is a dead end a miss?** Default: yes, one miss, because choosing the clues is the level's decision, and one miss still counts as smooth. Alternative: free, with only the glow after two. Not chosen, because a player who keeps opening the thermometer would then always count as smooth.
2. **Announce a first pick that cannot be completed?** Default: no; the dead end shows after the second flap. Alternative: the pet warns after the first flap. Not chosen, because that gives away the choice the level asks for, and Show a hint already offers it on request.
3. ***Can't tell yet* on the board?** Default: off, as above. Alternative: on, as a right answer after a dead end. Not chosen, because it would end rounds without a decision, and it would bring in level 2's five-card upright layout for no gain.
