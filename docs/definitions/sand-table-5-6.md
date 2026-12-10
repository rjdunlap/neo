# Sand Table, levels 5–6: Same breeze, one change and Keep a path, build a dune (definition)

Defined 2026-11-29 as part of slice **E8** of the [earth-materials study](../deep-dives/subjects/earth-materials.md#build-slices-in-order), from its rungs [5 and 6](../deep-dives/subjects/earth-materials.md#first-games-proposed-ladder-sand-table), the built [levels 1–3](sand-table.md) and the built [level 4](sand-table-sediment.md). Docs only: no code, voice line or art exists for these levels yet.

**Status: level 5 built 2026-11-29 ([PR #2522](https://github.com/rjdunlap/neo/pull/2522)); level 6 built 2026-11-30 ([PR #2532](https://github.com/rjdunlap/neo/pull/2532)).** The level 6 rules in `logic.ts` (fences in `blow`, `runDune`, `toggleSpot`, `duneCheck`, `duneHint`, `nearestSuccess`, the bot) reproduce all eleven plans from both walls with no change to the tables below. Two build choices: a plan is keyed by its unordered pair, so A + C and C + A are the same plan; and because a third piece is refused, the glow lights **both** the pad to take off and the pad to place (`nearestSuccess` returns both), so following it never meets a refused tap. The scene added three: `DuneResult` keeps each puff (`puffs`) so the two play back to back; with an untested pair placed, Show a hint wiggles Test breeze rather than running it (running it would be the Check and could count a miss); and after only one-piece tests the swap hint places C + D. School is `{ min: 3, max: 6 }`. The level 5 build reproduced the frozen table exactly and recorded three changes: after a mat run the cards' paddles hold the answer pads, so **trying the other mat** is a round button in the flag's place (the same free retry); Replay replays the latest mat run; the voice lines are keyed `sand.fair.*` (level 4 already owns `sand.wrong.same`), and the counting hint uses the shared `count` line. School is `{ min: 3, max: 5 }` until level 6 lands. **Was: ready to build.** Every number below comes from a scratch simulation of the built `logic.ts` rules plus the two new pieces defined here. The building session reproduces each table in `logic.test.ts` before writing the scene, and records any change here. Every open call has a default ([open decisions](#open-decisions)).

**Fun action and purpose:**

- **Level 5, *Same breeze, one change*:** she blows the authored hill bare, then lays a grass mat on the same hill and blows again. Each run's blown grains drop into its own little cup, and she says which run blew fewer away. The learning is the **fair test**: the same hill, the same breeze and one change, so the change explains any difference (NGSS 3-5 practices, planning and carrying out fair tests; 4-ESS2-1, wind erosion).
- **Level 6, *Keep a path, build a dune*:** a little path runs along the downwind wall, and a flag marks where the friends want a dune. She places two pieces from four (grass mats and sand fences), then tests them with the breeze, revising as often as she likes. The learning is **designing against two goals at once** with an evidence trace (K-2-ETS1 / 3-5-ETS1, compare solutions against criteria; 4-ESS3-2, reduce the effect of a natural process on people).

Neither level claims a real wind speed, how much sand real grass or fences hold, or how long a real dune takes to grow.

## Identity and overlap

- **Levels 1–4** stay as built. Levels 5 and 6 reuse the tray, `COLS = 12`, `RIM = 6`, the 48 grains, the settle and spill, and level 4's breeze rule. Each adds exactly one model rule: the **grass mat** at 5, and the **sand fence** at 6 (which also uses the mat).
- **Water games** (Rain Garden, Water Paths, Puddle Pipes) keep water. Nothing here is wet.
- **Machine and route builders** (for example Marble Run–style contraptions and Relay Woods) place pieces to reach one goal. Level 6 is different: the pieces change a natural process and two goals pull against each other, so a piece that helps one can spoil the other.

## Source check

Opened 2026-11-29 (search result pages, not yet re-read in full; the building session opens each once and records any change):

| Source | What it supports | What the toy borrows |
| --- | --- | --- |
| [US National Park Service, "Sand fencing"](https://home.nps.gov/articles/sand-fencing.htm) | Sand fences slow the wind, the sand drops and piles up at the fence, and effective fences become buried; they also starve the dune behind them | A fence **catches** a hopping grain that would cross it, and the grain drops at the fence |
| [FAO, dune fixation (*Sand dune fixation*, chapter on mechanical and biological fixation)](https://www.fao.org/4/x5309e/x5309e06.htm) | After mechanical stabilisation, a permanent plant cover fixes dune sand in place | Sand under a **grass mat does not lift** |
| Level 4's [Geological Society and HiRISE sources](sand-table-sediment.md#source-check) | Wind lifts grains from the side facing it and the top; they land where there is shelter | Unchanged |

**Invented and disclosed:** that a mat stops lifting completely, that a fence stops every hop that crosses it and nothing else, the two puffs at level 6, every position and every number. Real grass slows sand rather than freezing it, and real fences trap sand on both sides. The how-to card names both pieces made-up toy rules.

## The two new pieces

Both are added to `logic.ts` beside `blow`. They are written for a breeze from the left. A breeze from the right is, as at level 4, **reverse the heights, mirror the pieces** (a mat on columns `a…b` becomes `11−b…11−a`; a fence at `f` becomes `11−f`), **run the left-hand rule, reverse back**, events mirrored.

- **Grass mat** on a set of columns `G`: a column in `G` is **never lifted**. Lifting is otherwise decided on the unchanged heights, exactly as at level 4 (`h[i] ≥ 2` and `h[i] ≥ h[i−1]`). A mat changes nothing else: grains may land on it and slide on and off it.
- **Sand fence** at column `f`: a hop from column `i < f` whose landing column `j` (found by level 4's rule) is **beyond** `f` lands at `f` instead. With several fences, the first one past `i` catches it. A hop that would land at `f` anyway, or that starts at or past `f`, is unchanged. Fences never stop lifting or settling.
- **Hops are the transported grains.** Every comparison at level 5 and every "blown" tally counts hops only. Settle slides are the sand shifting where it fell and are never counted as blown.

**Properties the tests prove:** a mat only removes columns from the lifted set, so a run with a mat never blows more grains than the same run without one; a fence moves a landing upwind but still strictly downwind of its source, so every hop stays in the tray; conservation (`bucket + tray + pail = 48`), heights within 0–6 and neighbours within one after settling all hold as at level 4.

## Level 5: Same breeze, one change

### The round

1. **The plain run.** The authored hill sits in the tray with its shimmering grains (level 4's six setups: three hills, two directions, chosen by the seed). Two **mat cards** wait below the tray but cannot be placed yet ("First, let's see the breeze on the bare hill."). She taps **Breeze**. The puff runs exactly as level 4. Each hopping grain also drops a tinted twin into the **plain cup**, beside the tray on the upwind side.
2. **Same hill again.** When the trace ends the tray smooths back to the identical authored hill (the built restart, without its sheet). The plain cup keeps its grains, and stays for the rest of the round.
3. **One change.** She taps one mat card. Its mat lies on the tray over its columns. Tapping the other card moves the mat there instead; a mat can be lifted off again by tapping its card. Breeze waits until a mat lies on the tray ("Lay one mat, then blow again.").
4. **The mat run.** She taps Breeze. The puff runs with the mat, and its hopped grains drop into the **mat cup**, on the downwind side.
5. **The question.** "Which run blew away fewer grains?" Three pads appear: the plain cup's picture, the mat cup's picture, and a **same** pad (two equal cups).

**Trying the other mat is free.** After the mat run and before a right answer, tapping a mat card resets the tray to the authored hill, empties the mat cup and lets her lay that mat and blow again. The question always compares the plain run with the latest mat run.

### Frozen table

Breeze from the left; each right-hand setup is the exact mirror. The plain run is level 4's trace, three hops in every setup. The **top mat** covers the hill's top column and the column below it on the breeze side; the **lee mat** covers two columns on the sheltered side, where nothing lifts.

| Hill | Top mat | Mat-run hops | After (top mat) | Lee mat | Mat-run hops | Accepted answer (top / lee) |
| --- | --- | --- | --- | --- | --- | --- |
| Hill on the left | columns 2–3 | 1: `1→4` | `1 2 3 3 3 2 2 1 1 1 1 1` | columns 6–7 | 3, the plain trace | mat cup / **same** |
| Hill and hollow | columns 2–3 | 1: `1→4` | `1 2 2 3 2 1 1 0 1 1 1 1` | columns 8–9 | 3, the plain trace | mat cup / **same** |
| Hill in the middle | columns 5–6 | 1: `4→7` | `1 1 1 1 2 3 3 3 2 2 1 1` | columns 9–10 | 3, the plain trace | mat cup / **same** |

No setup spills. Each mat lies within one level-3 bay. Which card is on the left is chosen by the seed, so the top mat is not always in the same place.

### The answer

- **Accepted:** compare hop counts, `fewerRun(plainHops, matHops)`: the mat cup when the mat run hopped fewer, **same** when they are equal. The plain cup is never accepted (the property above), and a test holds it.
- **Wrong, with a reason from the trace:**
  - the plain cup: "The bare hill blew more. Look how full its cup is." (and both cups wiggle);
  - **same** when the mat run blew fewer: "The mat cup has fewer. The grass held some sand down.";
  - the mat cup when they tie: "They blew the same. This mat lies where the breeze lifts nothing."
- **Right lines:** "Yes! Same hill, same breeze, and the mat held the top grains down." / "Yes, the same! The breeze lifts sand from the top, not from back there."

### Accounting and help

- **Misses:** a wrong pad is one miss, with its boing and line; the pads stay. Breeze, laying, moving or removing a mat, trying the other mat, Replay and tray taps never count.
- **Glow after two misses:** the accepted pad glows and the pet says, "Count the grains in each cup." One hint, once per round.
- **Show a hint** (pause sheet): before the plain run, the ghost finger taps Breeze (free); before the mat run, the ghost finger lays the top mat (free, since running the experiment is free); after the mat run, first request: the pet counts each cup aloud, one grain lighting at a time, **one hint**; after that, the glow, counted only if it has not counted.
- **At most two hints** a round. **Finish:** the accepted pad chimes, the right line plays, then `ctx.finish({ misses, hints })` once.

## Level 6: Keep a path, build a dune

### The setup

One authored setup, the **hill on the left** (`1 2 3 4 3 2 1 1 1 1 1 1`), with the breeze from either wall (two setups, chosen by the seed; the right-hand one is the exact mirror).

- **The path:** the two columns against the downwind wall (10–11), drawn as stepping stones. Kept means **no column of the path is higher after the test than before**.
- **The dune flag:** column 6, in the hill's lee, with a dashed line at height 3. Built means column 6 **gains at least two grains** (1 → 3 or more).
- **Two puffs per test.** The level-4 packet froze one puff because three puffs on its hills carried nearly all the sand to the far wall, leaving nothing to observe. That was a reason about the observation, not about the model. Here one puff never creates a puzzle that needs two pieces (a scratch search of five authored hills, every two-column path, every flag column and every mat and fence position found none), while two puffs make the path and the dune pull against each other. Three puffs were not needed. The two puffs play back to back as one test, with a short gap and a second whoosh.
- **Four piece spots,** one in each quarter of the tray, so every spot's pad is a separate target:

| Spot | Piece | Columns |
| --- | --- | --- |
| A | grass mat | 1–2 |
| B | grass mat | 4–5 |
| C | sand fence | 6 (at the flag) |
| D | sand fence | 9 (just before the path) |

### The plain test

With no pieces, the two puffs give: puff 1 hops `3→5, 2→6, 1→6`, slide `6→7` (level 4's trace); puff 2 lifts columns 2, 3, 4, 5 and 7 and hops `7→11, 5→7, 4→8, 3→9, 2→10`. After: `1 1 1 2 2 2 2 2 2 2 2 2`. The path is buried (both columns rise) and the flag gained only one grain. This is the problem she sees first.

### Every plan

She may place up to two pieces. All eleven plans, breeze from the left (the right-hand setup's eleven mirror these exactly; a scratch run checked it):

| Pieces | After | Path | Dune (gain) | Result |
| --- | --- | --- | --- | --- |
| none | `1 1 1 2 2 2 2 2 2 2 2 2` | buried (10, 11) | +1 | both missed |
| A | `1 2 3 2 2 2 2 2 1 1 1 2` | buried (11) | +1 | both missed |
| B | `1 1 1 2 3 3 3 2 1 1 1 2` | buried (11) | +2 | path missed |
| C | `1 1 1 2 2 3 3 2 2 1 1 2` | buried (11) | +2 | path missed |
| D | `1 1 1 2 2 2 2 2 3 2 2 1` | buried (10) | +1 | both missed |
| A + B | `1 2 3 2 3 2 2 1 1 1 1 2` | buried (11) | +1 | both missed |
| A + C | `1 2 3 2 2 2 2 2 1 1 1 2` | buried (11) | +1 | both missed |
| A + D | `1 2 3 2 2 2 2 2 1 2 1 1` | kept | +1 | dune missed |
| B + C | `1 1 1 2 3 3 3 2 1 1 1 2` | buried (11) | +2 | path missed |
| **B + D** | `1 1 1 2 3 3 3 2 1 2 1 1` | kept | +2 | **both met** |
| **C + D** | `1 1 1 2 2 3 3 2 2 2 1 1` | kept | +2 | **both met** |

- **Two plans succeed and both are accepted.** No single piece succeeds, so the round needs two. There is no least-pieces or best-plan gate.
- **Every failing two-piece plan is one change from a success** (A+B and A+C: swap A for D; A+D: swap A for B or C; B+C: swap C for D). This is what makes the help below useful, and a test holds it.
- **The story the trace tells:** in puff 2 a grain lifts from column 7, behind the flag, and hops all the way to the path. Fence D catches it. The flag fills either from fence C catching the hops at the dune, or from mat B holding the grains that puff 1 dropped there.

### The round

1. "The friends want a dune by the flag, and a clear path to the water." The plain test can be run first with no pieces; it is free.
2. She taps a spot's pad to place its piece, and taps again to take it off. A third piece is refused with a soft tick and "Two pieces. Take one off to move it."
3. **Test breeze** runs the two puffs from the authored hill. The dashed before-outline stays drawn, path stones that get sand turn sandy, and the flag's line fills as grains arrive.
4. If both goals are met, the round finishes. Otherwise the pet says what the trace shows, the tray smooths back to the authored hill with her pieces still in place, and she revises.

### The answer and accounting

- **A test with two pieces is the Check.** A test with no piece or one piece is a free experiment. Re-running a plan she has already tested is a free Replay.
- **Misses:** the first failed test of each distinct two-piece plan is one miss: a gentle boing and the trace's line:
  - **path missed:** "A grain hopped all the way to the path." The replay draws a dotted path for the first hop or slide that raised a path column;
  - **dune missed:** "The flag only got one grain. The sand went somewhere else.";
  - **both missed:** the path line, then "and the flag needs more."
- **Glow after two misses:** the pad of the one piece to change glows, from the nearest success to her last two-piece plan (the success that keeps one of her pieces; on a tie, C + D first). One hint, once per round.
- **Show a hint** (pause sheet): before any test, the ghost finger taps Test breeze (free); after a failed test, first request: the replay with the dotted path of the grain that broke a goal, and the pet names it, **one hint**; after that, the ghost finger swaps in the one piece of the nearest success (the same help as the glow, counted only if it has not counted). At most two hints a round.
- **Finish:** a test meeting both goals chimes, the pet says "The path is clear and the dune is growing! The fence caught the hopping grain." (with "and the grass held the sand" for B + D), then `ctx.finish({ misses, hints })` once.

## Screen and controls

The level-3/4 screen and `sandLayout`, with these roles. The building session extends the built upright and layout tests to levels 5 and 6.

- **Level 5:** the two mat cards take paddles 1 and 3 until the mat run; then the three answer pads take paddles 1–3. Breeze takes the flag's rectangle, Replay the pail's once a mat run exists. The two cups are drawn (not targets) above the tray's upwind and downwind ends, clear of the bucket and the Home column.
- **Level 6:** four spot pads in a row under the tray, one centred under each quarter, each at least `trayW / 4 − 24` wide and 100 tall, with an upward pointer to its spot on the tray. This is a new `sandLayout(view, 4)`-style row and needs the built layout and upright tests at 6. Test breeze takes the flag's rectangle; Replay the pail's after a test.
- **Taps are never silent:** a tray tap at 5 before the plain run wiggles Breeze; a pad or card tap while grains move gives a tick and does nothing; a tray tap at 6 lights the pad of the nearest spot.
- **Start again** (pause sheet) restores the authored hill, empties the cups at 5 and lifts the pieces at 6. Counted misses and hints stay.

## Levels

| Level | Name | Bands (default) | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 5 | **Same breeze, one change** | school | Which run blew fewer, after one change | The accepted pad |
| 6 | **Keep a path, build a dune** | school | Which two pieces keep the path and build the dune | A test meeting both goals |

`BandLevels`: school `{ min: 3, max: 6 }`, others unchanged ([decision 1](#open-decisions)). `describeLevel` 5: "Blow the hill bare, then with a grass mat, and compare". 6: "Place two pieces to keep the path clear and build a dune". Adaptation is the shell's ordinary rule; a helped round is not independent mastery.

## Rule tests (`logic.test.ts`)

- **Frozen traces:** level 5's six plain runs and twelve mat runs (table above, mirrored), level 6's two plain tests and twenty-two plans (table above, mirrored).
- **Mat property:** for 2,000 seeded settled trays, both directions and every two-column mat, the mat run's lifted set is a subset of the plain run's, so it never hops more.
- **Fence property:** on the same trays with every fence column, every hop lands strictly downwind of its source and no further than the first fence past it.
- **Invariants:** conservation, heights 0–6, neighbours within one after settling, for every level 5–6 run and for the random trays.
- **Answers:** level 5's accepted pad for every setup and mat; the plain cup never accepted; each wrong pad's line from the trace. Level 6: exactly B + D and C + D succeed; no single piece succeeds; every failing two-piece plan has a one-change repair; the nearest-success choice and its tie order.
- **Accounting:** level 5, two wrong pads, the glow and the counting hint give misses 2 and hints 2, and a further request counts nothing; level 6, a repeated failed plan, a one-piece test and the plain test count nothing; two distinct failed plans give the glow.
- **Determinism and mirror:** the same seed gives the same setup, card order and traces, including after Start again; every right-hand trace equals reverse, mirrored pieces, left-hand rule, reverse.

## Ghost finger, how-to card and voice

- **Ghost finger:** at 5, Breeze, the top mat, Breeze, the mat-cup pad; at 6, spot C, spot D, Test breeze. The scripted play uses the same bot with one wrong pad (5) or one failed plan, A + C, first (6).
- **How-to cards:**
  - `{ from: 5, to: 5 }`: goal "Blow the bare hill, then the same hill with a grass mat, and compare." Steps "Tap the breeze"; "Lay a grass mat and blow again"; "Tap the run that blew fewer grains, or the same". Note: "Grass that stops all sand is a made-up toy rule; real grass slows blowing sand."
  - `{ from: 6, to: 6 }`: goal "Keep the path clear and build a dune at the flag." Steps "Tap two spots to place a fence or grass"; "Tap Test breeze"; "Change a piece and test again". Note: "The fences and grass follow made-up toy rules. Real sand fences do trap sand and build dunes."
  - The level 1–4 cards stay; the "no wrong actions" lines already end at level 3.
- **Voice lines** under `sand.`: `instruct.5`, `plain.first`, `mat.lay`, `ask.fewer`, `wrong.plain`, `wrong.same`, `wrong.tie`, `right.mat`, `right.same`, `hint.count`, `hint.glow5`; `instruct.6`, `pieces.two`, `test.path`, `test.dune`, `test.both`, `hint.path6`, `right.fence`, `right.grass`. `{pet}` is optional. Run `node scripts/content-barrels.mjs`.
- **Art** in `art.ts`, palette colours, Graphics only: the grass mat (tufts on a strip), the sand fence (slatted posts), the two cups with tinted grains, the same-cups pad, the path stones (sandy when buried), the dune flag and its dashed line, the spot pads with pointers.
- **Grown-ups' card:** 5 "Blows the same hill twice, changing one thing, and compares"; 6 "Places two pieces to meet two goals, tests and revises". No claim about real erosion control.
- **Co-play:** at 5, one chooses the mat and the other predicts the cups before the breeze; at 6, each places one piece. **Off-screen:** none; real sand and fences wait for the practical reviewer.

## Check tier

The build is the **new-interaction tier** at both levels: typecheck and unit tests (the properties above, registry, lands, how-to and the extended layout and upright tests); one filtered scripted play of 5 and of 6 (one wrong pad or failed plan, one hint, then the finish, asserting misses 1 and hints 1); `fingerdemo` at 5 and 6; one portrait screenshot of 6 after a test; `npm run build`, because voice, how-to and art change. It may be built as one batch (`sand-table 3`) or as 5 then 6.

## Open decisions

Each has a default the build uses. None blocks it.

1. **Bands.** Default: school `{ min: 3, max: 6 }`. Alternatives: add grownup `{ min: 4, max: 6 }` (the study marks rung 6 for older players), or school stopping at 5 with 6 grown-up only.
2. **Misses at level 6.** Default: the first failed test of each distinct two-piece plan is one miss. Alternative: every test is free and only requested help counts, which makes most rounds read as smooth.
3. **More level 6 setups.** Default: the one hill, both directions. A new setup must pass the same search: no single piece succeeds, at least one two-piece plan does, every failing pair has a one-change repair, every spot in its own quarter and none on the path.
4. **A partial mat at 5.** Default: top and lee mats (one hop or a tie). The mat giving two hops is defined as its own level instead, leaving level 5 unchanged: [level 7, *Just one fewer*](sand-table-7.md) (2026-12-10).
