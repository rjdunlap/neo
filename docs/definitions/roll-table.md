# Roll Table, levels 1–3 (definition)

Defined 2026-12-01 for [chunk 27](../ROADMAP.md#chunks) (physics games), from [PHYSICS-GAMES](../PHYSICS-GAMES.md) and the Roll Table row in the [idea notebook](../IDEAS.md#candidates) (bowling, curling and pool on one rolling simulation). **Built (levels 1–3) 2026-12-01; the page [docs/games/roll-table.md](../games/roll-table.md) records the pocket size and cut angles that differ from the model below.** Was ready to build: every call below has a default the build uses under the [October 23 standing rules](../archive/DECISIONS-2026-10-23.md#standing-rules) (S4: a small deterministic handwritten solver in each game's `logic.ts`, no physics library; S8: identity, land, band and accounting). None needs a content reviewer or the developer. Proposed game ID `roll-table`.

**Fun action and purpose:** a ball waits at the near end of a wooden table seen from above. She puts her finger on it, pulls back like a slingshot, and lets go: the ball rolls, slows on the felt and clacks into what is waiting. Level 1 knocks over a rack of skittles, level 2 slides a curling stone to rest in a painted ring, level 3 bumps a coloured ball into a pocket. The learning goal is **pushes and their results (K-PS2 as the [physics plan](../PHYSICS-GAMES.md#what-the-research-says) states it): the direction of a push sets where a ball goes, a harder push sends it farther, and a ball that hits another passes its motion on at an angle.** Each level adds one idea, as the plan's *one new idea per chapter* row asks: aim (level 1), strength (level 2), the angle of a hit (level 3). Every roll is a free experiment: no score, par, frames, fouls, opponent, timer or lives, and a ball never falls off anything for good.

## What changed from the idea row

- **One player, island play first.** The row's "turns" and "bumpers on or off for each player as the handicap" belong to a later grown-up and couch slice. Here the bumpers are always on and there is nobody to beat.
- **Three short games on one table, not a sport.** No frames, no tenth-frame rules, no curling ends and no pool fouls or scratches. A potted white ball just rolls home.
- **Its own solver.** Pond Merge's [definition](pond-merge.md#what-changed-from-the-idea-row) said Roll Table might share its circle-pile solver. It does not (decision 1).

## References

| Reference | What it shows | What Roll Table takes or rejects |
| --- | --- | --- |
| Ten-pin and candlepin bowling; children's bumper lanes | Roll a ball at a rack of pins; bumpers keep a small child's ball on the lane | Takes the rack and the bumpers. **Rejects** frames, scores and the gutter. |
| Curling | Slide a stone so it comes to rest in the house; *weight* is the word for how hard | Takes resting in a ring and the idea of weight. **Rejects** ends, sweeping and opponents' stones. |
| Pool and bar billiards | A white ball hits a coloured ball into a pocket at an angle | Takes the pocket and the angled hit. **Rejects** the cue stick (the slingshot pull is the island's existing gesture), fouls and turn order. |
| [Bouncy Launch](../games/bouncy-launch.md) (built) | Pull back and let go; a bigger pull goes farther; the last flight stays as a faint trail | Reuses the pull-back gesture, its short-pull nudge, and the faded last path. Bouncy Launch is a side-view flight under gravity; this is a top-down roll with friction and collisions. |
| [Orbit Garden](orbit-garden.md) (built) and [Draw a Ramp](draw-a-ramp.md) (defined) | Every toss or run is a free trial with a spoken "which way to change"; a counted hint shows a working attempt | Reuses free-trial accounting (`misses` always 0), directional feedback and the counted ghost hint. |
| [Pond Merge](pond-merge.md) (built) | A fixed-step `1/120` s deterministic circle solver in `logic.ts`; an unscaled board; `upright: true` | Reuses the step, the id-order pair loop, the unscaled board and the layout views. Not its gravity, resting damping or merge pass. |

## Overlap

- **Bouncy Launch** is the nearest game: the same pull, but a flight to a cloud. Roll Table adds aiming in two dimensions and things that collide.
- **Peg Garden** and **Bumper Garden** drop or bounce a ball off fixed pegs; nothing is aimed by strength and nothing moves another ball.
- **Domino Run** is a chain of causes in one dimension, set up by placing, not by a push.
- **Mini Putt** (idea, grown-up) is a top-down roll round walls to a hole; if it is built later it should reuse this solver, which is when it moves to a shared file.
- **Pin Roll** (idea notebook, after Wii Sports Bowling, Counting Cove) is a counting game for younger players: how many fell, how many are left. It is not built or defined. Roll Table's level 1 rack is where it could later live as a counting mode, but this slice asks no counting question.
- No couch or island game bowls, curls or pots today (searched `src/games` and `src/couch` code and [GAMES.md](../GAMES.md) for bowling, curling, billiards and skittles on 2026-12-01; the only hits were fruit bowls).

## The model (`logic.ts`)

All lengths are in **table units**. The table is a fixed **400 × 600** box placed inside `view` and **never scaled**, so table units equal logical screen units sideways and upright. `y` grows downward, the near end is at the bottom, and time is in seconds. **The launch spot is `(200, 540)`**, 60 units from the near end. Upright, the table is drawn as it is; sideways it is drawn turned a quarter turn, the far end on the left and the near end on the right, so the pull always has room behind the ball (see `tableLayout`). The rotation is only drawing and input mapping: the model never knows which way the screen is held.

- **Bodies:** each is a circle `{ id, kind, x, y, vx, vy, r }` with mass `r²`. Kinds and radii: `ball` 24 (level 1), `pin` 14, `stone` 26, `cue` 20 and `target` 20 (level 3).
- **Constants:** `STEP = 1/120` s; `MAX_PULL = 220`, `MIN_PULL = 24` (pull units, measured on the table); `SPEED_PER_PULL = 4` (so the fastest roll is `880` units/s); `STOP_SPEED = 6` units/s; `ROLL_CAP = 8` s.
- **Friction per level** (a constant slowing, `FRICTION` units/s², applied against the velocity and never reversing it): lane `150` (level 1), ice `560` (level 2), cloth `240` (level 3). A roll of speed `v` stops after `v² / (2 · FRICTION)` units on open table, which is the rule the hint search, the strength feedback and the tests all use.
- **Restitution:** ball–pin and pin–pin `0.9`, stone–stone `0.8`, cue–target `0.95`; any body against a cushion or bumper `0.6`.
- **No pass-through:** the fastest body moves `880 · STEP ≈ 7.3` units per step, less than the smallest radius (`14`), so no contact can be stepped over. A test asserts `SPEED_PER_PULL · MAX_PULL · STEP < min radius`; if a later level wants faster rolls, the build sub-steps instead of raising the speed.
- **Pins down:** a pin is **down** once it has moved more than `PIN_DOWN = 6` units from its spot during a roll; it keeps colliding until the roll ends, then is swept away. A pin that moved less stays standing and slides back to its spot between rolls, so every standing pin is always on an authored spot. Scoring, feedback, the progress strip and the tests all use this one rule.
- **Step (fixed order, no randomness):**
  1. Move every body by its velocity, in id order, and apply the level's friction; a body slower than `STOP_SPEED` stops.
  2. For `2` passes, resolve every overlapping pair `(i, j)` with `i < j` in id order: push apart along the normal in inverse proportion to mass, then exchange normal velocity with the pair's restitution if they are closing. Then the cushions and bumpers the same way.
  3. Pockets (level 3) and the pit (level 1) take any body whose centre enters them, with an event.
  4. Record events: `hit` (first contact of a pair this roll), `pin-down`, `stone-home`, `pot`, `cushion`, `rest`.
- **A roll** is `shoot(table, angle, pull)`: the launch body leaves its spot at `angle` (radians from straight up, clamped to `±70°`) with speed `SPEED_PER_PULL · pull`, `pull` clamped to `[MIN_PULL, MAX_PULL]`. `play(table, maxSeconds = ROLL_CAP)` steps until every body has stopped or the cap is reached, then stops anything still moving, and returns the roll's events and outcome. A round is `(plan, seed, shots: { angle, pull }[])`; replaying it gives the same table bit for bit, which is how the hint check and `autotouch()` work.
- **Public pure API:**
  - `planFor(level)` → `{ level, name, friction, goal }`; `describeLevel(level)`.
  - `makeRound(plan, rng)` → the seeded layout (below).
  - `startTable(round)`, `shoot`, `step`, `play`, and `progress(table)` (pins down, stones home, balls potted).
  - `hintShot(table)` → the `{ angle, pull }` the ghost finger shows (below).
  - `tableLayout(view)` → the table's placement and turn, the launch spot on screen, the **pull envelope** (the back half-disc of radius `MAX_PULL` around the launch spot, `±70°` about straight back), the **Hint** button (at least 100 units) and the progress strip, for `1024 × 768`, `768 × 1024`, `390 × 844` and `375 × 601`. Upright (768 wide): the table spans about `x 184–584`, `y 150–750`, the launch spot is near `(384, 690)`, the envelope reaches `y 910`, and Hint sits right of the table near `(700, 850)`, outside the envelope. Sideways (1024 × 768): the table spans about `x 150–750`, `y 184–584` turned, the launch spot is near `(690, 384)`, the envelope reaches `x 910`, and Hint sits left of the far end near `(75, 384)`, above the pet's corner. The build may move these, but the layout test below holds them.

### Hint search

A full grid of angles and pulls would be about 7,000 simulated rolls per hint, seconds on a phone and hours in tests, so `hintShot(table)` starts from a computed first guess and refines it locally, within a **budget of 100 simulated rolls**:

- **Level 2:** aim at the ring's centre and set `pull = √(2 · FRICTION · d) / SPEED_PER_PULL`, where `d` is the distance to it. The ice is empty, so this is exact; one simulated roll confirms it.
- **Level 3:** for each pocket, aim at the *ghost-ball point* (the white's centre when it just touches the target on the line from the pocket through the target), try pulls `120`, `160`, `200` and `220`, keep the best, then refine over `±3°` in `1°` steps and `±2` pull steps of `4`.
- **Level 1:** for each standing pin, aim at its centre and at half a radius to each side, with pulls `140` and `200`; keep the roll that knocks the most pins, then refine over `±2°` and `±2` pull steps.

Scores: level 1, pins down; level 2, a stone home, then the stop nearest the ring's centre; level 3, the target potted. Among equal scores it prefers the shot whose `±1°` and `±4`-pull neighbours score the same (a forgiving shot), then the one nearest straight, then the smaller pull, in a fixed candidate order, so the hint is deterministic. On a finished table it returns `null`.

## Screen and controls

- **The scene:** a warm wooden table edged with soft round bumpers, felt in a colour per level (lane honey, ice pale blue, cloth green), drawn from above with Pixi `Graphics` and `palette.ts` colours. The launch body sits on a painted spot at the near end. A small progress strip shows what the round asks for as pictures: six pins, three stones, three coloured balls, each filling in when done. Bodies differ in shape as well as colour (pins have a white head ring, stones a handle, targets a stripe), so nothing depends on colour alone.
- **The pull:** press on the launch body (a hit circle of radius `70`, so a target of `140` units) and drag back; a stretchy band and a short aim line show the direction, and the band grows with the pull. The aim line is a fixed `120` units long whatever the pull, so it shows direction only, never the path; strength is the thing she judges. Let go to roll. A pull shorter than `MIN_PULL` rolls nothing and gets a spoken nudge ("pull back farther"), never counted. A cancelled pointer or a finger leaving the screen puts the body back with nothing rolled (`src/engine/drag.ts`, palm rejection kept).
- **After a roll:** the path stays as a faint dotted trail until the next roll, as in Bouncy Launch. Then the table resets for the next roll: the launch body glides back to its spot (a potted white ball pops up on it), knocked pins tip and are swept to the side, a stone home sinks into the ring as a glow, a potted target fills its picture in the strip. Nothing is ever taken away from what she has done.
- **Help:** a **Hint** button (lightbulb, at least 100 units) shows a ghost finger making the hint shot's pull, once, with its aim line. Nothing waits on a timer.
- **Sound:** a soft roll whose pitch follows speed, a wooden clack on a hit (one pentatonic step per pin down in a roll, `src/audio/notes.ts`), a hollow knock on a bumper, a deep clunk into a pocket, and a little chord when a stone settles in the ring. With sound off, every event is also a picture: a tipping pin, a glowing ring, a filled strip.

## Levels

| ID | Name (`describeLevel`) | Table | Round | The one new idea |
| --- | --- | --- | --- | --- |
| 1 | Knock the pins down | Lane, bumpers both sides, a soft pit at the far end | Knock all six pins down, in as many rolls as she likes | Aim: the push goes where you point it |
| 2 | Stop in the ring | Ice, a painted ring (radius `90`) | Bring three stones to rest in the ring | Strength: a harder push goes farther |
| 3 | Bump it in | Cloth, four corner pockets (capture radius `40`) | Pot three coloured balls, one at a time, by hitting each with the white | Angle: a hit sends the other ball off at an angle |

**Seeded layouts (`makeRound`):**

- **Level 1:** one of four authored racks of six pins (a triangle 1-2-3, two rows of three, a wedge 3-2-1 and a diamond 1-2-2-1 trimmed to six), shifted across the lane by `−40`, `0` or `40`, with the front pin `300`, `330` or `360` units from the launch spot: 36 authored starts in all. Knocked pins are swept between rolls; standing pins stay on their spots, so later rolls aim at what is left. The bumpers send any ball that misses back toward the pins, so no roll is wasted.
- **Level 2:** the ring's centre is seeded among six authored spots `330` to `450` units up the ice and up to `60` across, chosen again for each of the three stones so every stone needs its own weight. A stone that stops outside the ring slides gently back to the start; a stone that rests with its centre inside the ring sinks in as a glow and fills one picture, so a later stone can never knock it out. The ice has no other stones in slice 1.
- **Level 3:** the white ball starts on its spot every roll. Each of the three coloured balls appears alone, one at a time, on one of eight authored spots in the upper two thirds of the table; the first is always on a near-straight line to a corner pocket, the second and third need a cut of `15°` to `40°`. A potted white ball, a ball that misses, and a target that stops elsewhere all just reset: the target rolls back to its spot.

**Bands (`BandLevels`):** `prek: { min: 1, max: 1 }`, `school: { min: 1, max: 3 }`. No `order`. No lap, toddler or preschool level in this slice: the pull is already a preschool gesture in Bouncy Launch, but aiming one ball at a small target is a pre-K ask, and a younger entry waits on a [phone playtest](../OBSERVATIONS.md) of the pull here. No grown-up level in this slice (decision 6).

### First rounds

- **Level 1:** a triangle rack straight ahead; any firm roll roughly up the lane knocks some pins, and the bumpers make even a crooked roll clack into something. The last pin or two teach aiming.
- **Level 2:** the first ring sits midway; the first stone usually stops short or slides past, and the spoken line and the faint trail say which.
- **Level 3:** the first coloured ball sits in front of a pocket; rolling the white straight through it sinks it. The second needs a hit on its side.

## Accounting, help and finishing

- **Every roll is a free trial (`misses` always 0).** A roll that knocks nothing, a stone that stops short or long, a target that misses its pocket and a potted white ball get no boing and no miss. Each gets one spoken line that says what happened and which way to change, chosen from the outcome: level 1 "a little to the left" or "to the right" (from the ball's `x` as it crossed the front standing pin's `y`, compared with the nearest standing pin's `x`); level 2 "a softer push" or "a harder push" (from whether the stone passed the ring's centre); level 3 "hit it on the other side" or "a softer push" (the target's miss side, or the white ball potted). This follows AGENTS (experimental predictions are never wrong answers) and the precedent of Orbit Garden and Draw a Ramp.
- **No separate Check button.** The Next ten line asked for free trials and an explicit Check or help. In a rolling toy the roll is its own check: what a Check would commit (a shot) is exactly what a trial does, so a second button would only make her press twice. The explicit part is the help, below.
- **Hints (`hints++`):** one per press of **Hint**. After three rolls in a row with no progress (no pin down, no stone home, nothing potted), the ghost finger shows the hint shot on its own and the Hint button glows; that counts one hint, once per round. An assisted completion is not independent mastery (`src/progress/coach.ts`).
- **Finish:** when the strip is full, the table sparkles and `ctx.finish({ misses: 0, hints })` awards one ordinary sticker, with or without help. No creation or discovery entry is filed.
- **Difficulty:** two smooth rounds (no hints) step up; two rounds with at least two hints step down, within the band's range, as for other games.

## Rule tests (`logic.test.ts`)

- **Determinism:** the same `(plan, seed, shots)` gives a bit-identical table and events across repeated runs and after `JSON` round-tripping the shots.
- **No pass-through:** `SPEED_PER_PULL · MAX_PULL · STEP` is less than the smallest radius; and a maximum-strength roll straight at a single pin always records a `hit`.
- **Everything rests:** for 500 seeds and one random shot each at each level (single rolls, so cheap), `play` ends with every body stopped within `ROLL_CAP`, with no `NaN`, no body outside the table except in a pocket or the pit, and no overlap of `2` units or more.
- **Friction rule:** on an empty table, a straight roll's stopping distance is within `2` units of `v² / (2 · FRICTION)` at five pulls for each level's friction.
- **Every authored layout is solvable** (each checked once, not by sampling seeds: 36 level 1 starts, 6 rings, 8 target spots): a greedy player that always takes `hintShot` finishes the round: level 1 within `MAX_ROLLS` (set at build from the measured worst seed plus a margin; about `6` is expected), level 2 in exactly `3`, level 3 in exactly `3`. Zero rolls never finishes.
- **Forgiveness:** every level 2 ring has a working window of at least `30` pull units around its hint shot, and every level 3 target spot's hint shot still pots at its `±1°` and `±4`-pull neighbours. If a spot fails, the build widens the ring or pocket or drops the spot; it never ships a spot the test cannot pass.
- **Hint quality and cost:** `hintShot` simulates at most 100 rolls; its outcome is never worse than a straight roll at pull `160`; a level 2 hint lands the stone home in one roll; a hint on a finished table is `null`.
- **Pins down:** a pin moved `PIN_DOWN` or less is standing and returns to its spot; one moved more is down and swept.
- **Feedback truth:** for level 2, the spoken "harder" or "softer" matches whether the stone stopped short of or past the ring's centre in every simulated miss; for level 1, "left" or "right" matches the side.
- **Layout:** `tableLayout(view)` at the four views keeps the table, the launch hit circle, the whole pull envelope and the Hint button inside `view`; the envelope and the Hint button do not overlap each other; all of them are clear of the pet corner and the shell buttons; the Hint button is at least `100` units.
- **Registry, lands, upright and how-to tests** pass with `roll-table`.

## Ghost finger, how-to card, voice and registration

- **Ghost finger:** `touchDemo: true`. `autotouch()` presses the launch body, drags back along the hint shot's pull and lets go; it returns `null` while anything is still rolling.
- **How-to card** (`howto.ts`): goal `"Pull back the ball and let go to roll it."`; steps `"Point the pull the other way from where you want it to go"` `{ from: 1, to: 3 }`, `"A bigger pull rolls farther"` `{ from: 2, to: 2 }`, `"Hit the coloured ball so it rolls into a pocket"` `{ from: 3, to: 3 }`; finish `"Fill the row of pictures to finish."`; note `"Every roll is a try. Nothing is lost when a ball misses."`
- **Voice lines** (`voice.ts`, `roll-table.*`): `intro`, `instruct-1` to `instruct-3`, `pull-more`, `left`, `right`, `softer`, `harder`, `other-side`, `pin`, `home`, `pot`, `white-home`, `hint`, `done`. The title line is slotted (`'Roll table, {name}!'`, as Pond Merge does), so no voice clip has to be rendered for the build; the other lines fall back to device speech until a later voice batch renders them.
- **Registration:** ID `roll-table`, name `"Roll Table"`, spoken title `game.roll-table`. Challenge `'space'`. Skills `['forces', 'aiming', 'cause-and-effect']`. `upright: true`, `touchDemo: true`. Home land **Tinker Lab** beside Pond Merge; it holds about nine games, and a full land pages rather than shrinks, so no fallback land is needed. Hub icon: a ball rolling at three pins on a wooden table. Sticker: a seeded skittle, stone or striped ball.
- **Co-play:** `"Take turns: one of you points where the ball should go, the other pulls."` **Off-screen:** `"Roll a ball at a row of empty plastic bottles on the floor, then try from farther away."`

## Build slices

1. **Levels 1–3 as a registered game (new-game tier, `batch roll-table 1`):** `logic.ts` (solver, layouts, hint search, layout), `logic.test.ts`, `index.ts` (scene, pull input, Hint, trails, sound, `autotouch()`), `voice.ts`, `howto.ts`, registry and land entry, browser-check case, game page and README tables. If it outgrows one run, levels 1–2 land first (level 3's pockets and cut shots are the separable part) and level 3 follows as its own slice.

## Check tier

- **Slice 1:** typecheck, the game's unit tests plus registry, lands, upright and how-to tests, one filtered scripted play (levels 1 and 3, one roll that misses and one hint), `fingerdemo` at levels 1 and 3, one upright phone screenshot, and `npm run build` (registration and lands change). Not claimed: how the pull feels on a phone to a child ([parked](../DEVICE-CHECKS.md)).

## Decisions (defaults the build uses)

1. **Solver:** a handwritten fixed-step top-down solver in `src/games/roll-table/logic.ts`; no library; `src/engine/` and Pond Merge unchanged. Pond Merge's contact code is built for a pile under gravity (resting damping, a minimum give per overlap, low restitution, a merge pass and alternating sweeps), none of which a flat table wants, and a table needs friction and pockets that the pond lacks. Sharing would put Pond Merge's replay and greedy-bot results at risk for a handful of shared lines. If Mini Putt or a third circle game is built, the common pair contact moves to a shared file then, as its own line.
2. **Free trials:** `misses` always 0; help is the counted Hint and the once-per-round auto-ghost; no Check button (above).
3. **Bands:** `prek: 1`, `school: 1–3`; younger entries wait on a phone playtest of the pull.
4. **Gesture:** the Bouncy Launch pull-back, with direction from the pull and strength from its length; the aim line shows direction only. Sideways the table is drawn turned a quarter so a full pull fits behind the ball; the model is the same either way.
5. **Home land:** Tinker Lab, upright from slice 1.
6. **Grown-up and couch:** not in this slice. The idea row's turns and per-player bumpers, a ten-pin rack and a full pool rack are a later grown-up slice on the same solver, defined separately.
