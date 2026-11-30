# Food Web Workshop, level 4: Another food (definition)

**Built:** school level 4, *Another food* ([PR #2559](https://github.com/rjdunlap/neo/pull/2559)). [Meadow Plans](meadow-plans.md) is ready as level 6.

Defined 2026-11-30 as the first half of slice **F8** of the [ecosystems study](../deep-dives/subjects/ecosystems.md#build-slices-in-order), from its [proposed ladder](../deep-dives/subjects/ecosystems.md#first-games-proposed-ladder-food-web-workshop) row 4 (*One consumer has two observed food sources; a web is not only a chain. Include all provided records; either link order accepted*) and the [scientific boundary](../deep-dives/subjects/ecosystems.md#first-games-proposed-ladder-food-web-workshop) under it. Levels 1–3 ([definition](food-web-workshop.md)) are built and unchanged; see the [game page](../games/food-web-workshop.md). Level 5 (*What remains connected?*) stays out: it waits on the study's exploration-accounting decision.

**Fun action and purpose:** for the first time the meadow has **four** stations and **three** cards, and one creature on the board was seen eating **two different foods** ("We saw the bird eat a caterpillar." and "We saw the bird eat a snail."). She makes an arrow for every card, as before, and the picture stops being a line: two arrows come *in* to the same eater, while one of its foods has its own food arrow leading into it. Level 3 showed one food going out to two eaters; level 4 is the other half, one eater with two foods coming in. The learning goal is the one the ladder names, **a web is not only a chain** (NGSS 5-LS2-1's food-web model, kept to what the cards show; the [study's anchors](../deep-dives/subjects/ecosystems.md#anchors-and-evidence-limits)).

## The records: no new ones

Level 4 uses only the six records already reviewed for levels 1–3 ([record table](food-web-workshop.md#the-records-reviewer-checklist)), approved 2026-10-23 and source-checked by the build on 2026-10-24 (all six passed with no wording changed; [game page](../games/food-web-workshop.md)). The bird already has two recorded foods (`r2` caterpillar, `r4` snail) and so does the bunny (`r5` clover, `r6` dandelion leaves), so the level needs no new organism, no new card line, no new art and **no new source check**. The kinds stay generic ("the bird", "the snail"); no species is named. If a later level wants a new record, it goes through the same review and source check first.

**One pairing needed its own check (added 2026-11-30).** Cases A and B put `r2` and `r4` on the **same** bird, which claims one bird kind eats both caterpillars and snails. The 2026-10-24 check established them separately (bluebird and great tit for caterpillars, thrush for snails). The song thrush eats both: snails are a favourite it smashes on a stone, and it adds caterpillars in early summer and feeds them to its chicks ([Woodland Trust](https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/animals/birds/song-thrush/), [Discover Wildlife](https://www.discoverwildlife.com/animal-facts/birds/facts-about-song-thrush), read as search summaries). The pairing passes and "the bird" stays generic. The bunny's pair (`r5`, `r6`) came from the same rabbit sources, so cases C and D needed nothing more.

## The cases

Each round picks one case (seeded). Every case is four organisms and three records, all from the reviewed table. In each, exactly one organism is the eater of two records, and the three records form one connected picture with no loop.

| Case | Stations | Cards (shown in this order) | The eater with two foods | The rest of the web |
| --- | --- | --- | --- | --- |
| A | clover, caterpillar, snail, bird | `r2`, `r4`, `r1` | bird (caterpillar and snail) | the caterpillar's own food, clover |
| B | dandelion, snail, caterpillar, bird | `r4`, `r2`, `r3` | bird (snail and caterpillar) | the snail's own food, dandelion |
| C | clover, dandelion, bunny, caterpillar | `r5`, `r6`, `r1` | bunny (clover and dandelion) | clover also feeds the caterpillar |
| D | clover, dandelion, bunny, snail | `r5`, `r6`, `r3` | bunny (clover and dandelion) | dandelion also feeds the snail |

The two-foods cards come first, so the voice and the first two cards say the level's idea before the third card widens the picture. A and B hold a chain inside the web (clover → caterpillar → bird, and the snail beside it); C and D also branch from one plant, so the board shows "in" and "out" at once. What the model says is unchanged: an arrow means "a card showed this", and a pair with no card is only *not on our cards* (the bird and the clover in case A, for instance). The finish line still says it is a small model of what we saw.

## Rules: what changes and what does not

The level reuses the whole level 1–3 model in `src/games/food-web-workshop/logic.ts`. Only these change:

- **Shapes.** `WebCase.organisms` and `WebCase.records` widen from a three-tuple and a two-tuple to `readonly Organism[]` and `readonly RecordId[]` (three or four stations, two or three cards). `makeRound` already shuffles whatever it is given. The sticker keeps drawing a round from levels 1–3, because `webIcon` draws three organisms; the hub icon is unchanged.
- **Plan.** `PLANS` gains `{ level: 4, name: 'Another food: one eater with two foods, four on the board', cases: ANOTHER_FOOD, start: 'empty' }`. **Bands:** school `{ min: 1, max: 4 }`. Adaptation is the shell's ordinary rule, so two smooth rounds at 3 step up to 4 and two struggling rounds at 4 step back to 3. No grownup window.
- **Station placement without crossings.** The four stations sit on the corners of a diamond (see [Screen](#screen)). Of the six pairs, the two diagonals (top–bottom and left–right) cross. The seeded placement is drawn only from the arrangements in which **at most one** of the case's three record pairs is a diagonal, so the correct web never has two arrows crossing. Every case is a path of three pairs on four stations, so such arrangements always exist (for a path a–b–c–d, at least the order a, b, c, d round the diamond gives no diagonal at all). Arrows she draws that are not on the cards may cross; that is fine and is caught at Show our web as `extra`.
- **Either link order.** `check` already compares the set of arrows with the set of records, so the order she draws them in never matters, and the card order is only the order they are shown and spoken. Nothing else counts drawing order.
- **Accounting, unchanged.** Replays, naming taps, every drag (including one making an arrow on no card), turning, Undo and Start again are free. Only a Show our web that is not `ok` is a miss, one per check, with the same three lines (`reversed`, then `missing`, then `extra`) and that fault's card replaying. After two failed checks the next fault's card and stations glow. Show a hint mends the first fault and counts one hint; with nothing left it glows Show our web and counts nothing. An `ok` check plays the web (each arrow in turn, each eater bounces) and finishes once.
- **Hint bound.** Four stations have six pairs and each hint removes one fault without creating another, so repeated hints reach `ok` from any reachable state in at most **six** fixes (three for three stations, as before).
- **Ghost finger.** `demoNext` already walks the case's cards in order (replay, then drag) and ends on Show our web, so level 4's demo is three replays, three drags and the button.

## Screen

The design area and buttons are the level 1–3 ones ([screen and controls](food-web-workshop.md#screen-and-controls), with the built layout's deviation on the [game page](../games/food-web-workshop.md)). `layout(view, cards, stations)` takes the station count; with three stations it returns today's triangle unchanged (the sideways layout test pins it). With four:

- **Stations on a diamond**, radius 95, each with its 110 badge 68 units below its centre as now. Starting positions, to be tuned by the build under the layout tests: sideways, the top station at (`w / 2`, `0.36 h`), the two side stations at (`w / 2 ± 280`, `0.55 h`) and the bottom one at (`w / 2`, `0.74 h`); upright (768 wide, 1206–1662 tall on the upright views), the top at `0.36 h`, the sides at `w / 2 ± 200` and `0.53 h`, the bottom at `0.70 h`. Neighbouring stations are then about 290 to 320 units apart sideways and 285 upright, near the triangle's 293, so the existing nearest-station drop (`DROP_R` 170) still resolves every drop to the station it was let go on.
- **Three cards** at the usual 210×150, centres 230 apart (not 250), so the row spans 690 units and fits the upright width of 768. With three cards the row's top sits at least 12 units below Undo's bottom edge (Undo stays at (`w − 80`, 80), radius 54), because upright the right-hand card would otherwise sit under Undo. With two cards nothing moves.
- Show our web and Undo do not move. The bottom station's badge stays above Show our web's top edge, and the side stations stay clear of the pet's corner and of Home and `?`.

## Voice and how-to

Two new lines. `web` **is** a rendered clip prefix (`PREFIXES` in `scripts/voice-clips/clips.mjs`), and a cloud session cannot render clips, so both new lines carry the `{eater}` slot and stay on device speech ([clips test](../../scripts/voice-clips/clips.test.mjs)).

| ID | Line |
| --- | --- |
| `web.ask.two-foods` | The {eater} ate two foods. Make an arrow for every card. |
| `web.two-foods` | Two arrows come in: the {eater} ate two foods. |

`web.ask.two-foods` is level 4's instruction (`ASK[4]`), with `{eater}` filled from the round's case. `web.two-foods` is said once per round, the first time she has made both arrows into the two-foods eater (her own drag or a hint), with `{eater}` filled the same way ("bird", "bunny"); it is praise for the idea, never a check. Every other line (cards, names, `web.arrow`, misses, `web.hint`, `web.ready`, `web.done`) is reused.

How-to card (`howto.ts`): one new step, `{ from: 4, to: 4, text: 'One eater can have two foods: two arrows come in.' }`. The goal, finish and note stand; the note's "a pair with no card isn't wrong in nature" covers the new pairs too. Co-play and off-screen stand; the off-screen line gains nothing.

## Rule tests (`logic.test.ts`, `upright.test.ts`)

1. Level 4's cases: four distinct organisms, three records all from `RECORDS` (no new record id), every station is the food or eater of some record, exactly one organism is the eater of two records, and the records form no loop.
2. Seeds 0–199 at level 4: a valid case and station order, the same seed gives the same round, and at most one record pair is a diagonal of the diamond.
3. Either order: for every case and all six orders of its three records, connecting along them and checking is `ok` with 0 misses and 0 hints.
4. `hintAction` from any reachable level 4 state never alters an arrow matching a record and reaches `ok` in at most six fixes; existing level 1–3 bounds stay at three.
5. Faults, accounting and Undo hold with three arrows: the first fault follows the stated order, one failed check is one miss however many faults, Undo restores the exact previous arrows, and duplicate `ok` checks cannot finish twice.
6. `demoNext` finishes every level 4 case in three replays, three drags and one Show our web.
7. Layout, upright on every upright view and the short one, and sideways on the standard views: with four stations and three cards every target (cards, station pictures, badges, Show our web, Undo) is at least 100 units, apart, in view and clear of Home and the guide; three cards clear Undo; `dropTarget` at each station's centre returns that station. The three-station sideways layout stays exactly as pinned today.
8. Every new line exists in `voice.ts` and carries `{eater}` (so `clips.test.mjs` needs no new clip), and the how-to step's range is inside the school window.

## Check tier

The build is **new levels on an existing interaction** (the drag, check, hint and finish are unchanged; the board grows to four stations): typecheck, the game's `logic` and `upright` tests, the how-to, voice, registry and game-docs tests. Then one browser pass: `BROWSER_SUITE=foodweb` gains a level 4 case (one wrong check with an extra arrow, Undo, the three arrows in a different order from the cards, Show our web), and `BROWSER_SUITE=fingerdemo FINGER_ONLY=food-web-workshop` at level 4. One 390×844 phone screenshot of level 4 finished. No `npm run build` beyond CI, no world, couch or offline suite. Whether a child reads two incoming arrows as "two foods" stays with the parked person checks in [DEVICE-CHECKS](../DEVICE-CHECKS.md).

### Expected files

`src/games/food-web-workshop/{logic.ts, logic.test.ts, upright.test.ts, game.ts, voice.ts, howto.ts}` (`game.ts` for `ASK[4]`, the four-station layout call and the once-per-round two-foods line); at closeout the game page (generated table), this packet's status line, the ecosystems study's F8 row, READY, the verification entry and the coverage row.

## Open decisions

Each has a default; the build takes the defaults unless a check shows otherwise.

1. **Four stations, not three.** Default: four stations and three cards, so a web visibly holds a chain and a second food at once, and the board is the one level 5 will later need (a path that remains when one food is masked needs two paths into an eater). Alternative: the smallest reading of the ladder, three stations with two cards converging (clover and dandelion into the bunny, caterpillar and snail into the bird), which is only a mirror of level 3. Taken if the four-station layout cannot pass the upright tests without shrinking a target.
2. **Card order.** Default: fixed per case, two-foods cards first. Alternative: seeded card order, if play shows children copy the card order as a rule.
3. **The two-foods line.** Default: spoken once when both incoming arrows exist. Alternative: drop it and keep only `web.ask.two-foods`, if it talks over a drag in the browser pass.
4. **Placement rule.** Default: at most one record pair on a diagonal (the correct web never crosses itself). Alternative: none on a diagonal (a perfectly "round" web), which also always exists but makes the board look the same every round.
