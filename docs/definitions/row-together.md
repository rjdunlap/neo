# Row Together, levels 1–4 (definition)

**Built:** levels 1–4 ([PR #2714](https://github.com/rjdunlap/neo/pull/2714), [PR #2834](https://github.com/rjdunlap/neo/pull/2834)); the [game page](../games/row-together.md) records the shipped rules.

Defined 2026-12-03 for [chunk 16](../ROADMAP.md#chunks) (the family table), from its [IDEAS row](../IDEAS.md#candidates-for-two) and the family table's [suggested order](../IDEAS.md#order-and-decisions-for-the-family-table) (step 3: "Row Together's lap and toddler slice: she is about one, and a grown-up-led rowing song is the first thing here she can use"). Every call below follows a decision already recorded on [2026-10-23](../archive/DECISIONS-2026-10-23.md#decisions): where games for two live, the second seat's contract, and cooperative play by default. None needs the developer, a reviewer or a device. Game ID `row-together`; **upright-ready from its first build** (`upright: true`), since a river running up the screen is a tall scene.

**Fun action and purpose:** a little log raft carries a picnic basket across a river to a friend waiting on the far jetty. Two big oars sit on the banks at the bottom of the screen, one on each side. Each stroke dips an oar with a splash, the raft glides forward and the pet in the raft sings the next note of a rowing chant. A stroke on the **left** turns the raft a little to the **right**, and a stroke on the right turns it left, so rowing **together** goes straight. The learning goal grows in three steps: **cause and effect** (my touch makes the raft go and the song sing), **taking part together** (one oar each, in time), and **left and right** (row on the far side to turn toward the jetty). Nothing runs out, nothing sinks and no one waits on a clock: the river carries the raft to the friend whatever happens.

## What changed from the IDEAS row

- **Only the lap and toddler rungs.** The row's preschool and pre-K forks, lily pads, counted loads and loops are later slices, defined after these three are played. The couch's Raft Delivery stays a proposal.
- **The tune is a pentatonic chant of the same shape**, not "Row, Row, Row Your Boat": the traditional tune needs the fourth note, and the island's one test-guarded exception covers only Sing-Along Barn's known tunes. Sing-Along Barn's exception is not widened.
- **The land is Bubble Beach.** The 2026-10-23 decision sends games made for two to a Pal Plaza land only if it passes land-fit at every band and the map has room; otherwise to their best-fitting existing land. No Pal Plaza exists and one game does not justify a land, so Row Together joins Bubble Beach: water, and Bounce Back's play-together paddles are already there. If a Pal Plaza is built later, moving the game keeps its ID.
- **The second seat is anonymous.** As decided, only the round's misses and hints reach `difficulty.ts`; nobody's profile is credited for the other oar, and the pet takes the other oar when no grown-up does.

## References

| Reference | What it shows | What Row Together takes or rejects |
| --- | --- | --- |
| Super Mario Party's River Survival and Partner Party (Nintendo, 2018; [Wikipedia](https://en.wikipedia.org/wiki/Super_Mario_Party)) | Players each paddle one side of one raft; rowing on a side turns the raft away from it | Takes the shared raft and the turning rule. **Rejects** the timer, the minigames that earn time, competition and all names, characters and art. |
| Mario Party: Island Tour's Paddle Skedaddle ([IDEAS](../IDEAS.md#candidates-for-two)) | Paddling on a touch screen has a precedent | Takes only the evidence that a stroke on glass reads as paddling. |
| Soil Toil (DS; [IDEAS](../IDEAS.md#mario-party-and-the-family-table-2026-10-11)) | Each partner owns one wheel; matching speeds goes straight | Takes the idea that going straight is the reward for keeping time together. |
| "Row, Row, Row Your Boat" (traditional) | A rowing song sung while a grown-up rocks a child | Takes the shape (three repeated notes, a rise, a fall) as a pentatonic chant; the tune itself is not used. |
| [Bounce Back](../games/bounce-back.md) (built) | A grown-up takes the left paddle on the play-together level; the pet steps in when no second finger is there; lap levels where a touch anywhere is hers | Takes the seat rule (her side right, the grown-up's left, the pet after idle seconds), the touch layer's palm and cancel handling and the lap "touch anywhere" pattern. |

## Overlap

- **Bounce Back** (Bubble Beach) shares the two-sided seats, but its skill is tracking a ball; here nothing moves toward her and the question is which side to row.
- **Stop and Go**, **Owl Walk Home** and **Robot Path** steer a traveller by choices or commands, not by two sides of one boat.
- **Sing-Along Barn** and **Jelly Drums** make music from touches; here the chant is the raft's rhythm, not a tune to learn.

## The model (`logic.ts`)

A pure fixed-step function `step(state, strokes, plan, dt)` with `dt = 1/60` s, so a trip replays exactly. Lengths are in **river units**; the raft travels **up** the screen.

- **The river** is 600 wide and 500 long between the start dock (y 0) and the far end (y 500). The raft is 180 wide, so its centre stays within **x ±210** of the middle.
- **State:** `x` (sideways, 0 is the middle), `y` (distance travelled), heading `h` in degrees (positive turns toward +x, the right), and a forward `boost`.
- **The current** always carries the raft forward at **50 per second**. At levels 1–2 it also draws the raft back toward the middle (sideways pull `−0.8·x` per second). The heading relaxes toward straight with a time constant of 1.2 s; `boost` decays with 0.6 s.
- **A stroke on one side** adds 60 to `boost` and turns the raft **12° away from that side** (a left stroke turns toward the right), with the heading clamped to **±30°**. **A stroke on the other side within 0.4 s** of a one-side stroke makes the pair a **together** stroke: the second stroke undoes the first one's turn (the heading goes back to what it was just before the first stroke, relaxed for the time between them) and adds a further 30 instead of 60 (`boost` is capped at 150). Level 1's single touch counts as both oars at once (90, no turn).
- **Motion:** `x += (50 + boost)·sin(h)·dt` (less the pull at levels 1–2) and `y += (50 + boost)·cos(h)·dt`. Since the heading never passes 30°, forward speed is always at least 43, so **every stroke pattern, including none, reaches the far end**.
- **The banks:** at x ±210 the raft stops sideways, its heading turns 6° back toward the middle, and it bumps with a soft boing (at most once a second). Nothing is lost.
- **Arriving.** At levels 1–2 the far jetty spans the whole river end, so arriving is docking. At level 3 the jetty is a berth at one side: its centre at x **±170** and 220 wide (the raft docks when its centre is within 110 of the berth's), its side chosen per trip by the seeded `rng` with no side three times running. A raft that reaches the end outside the berth **drifts along the end to it** at 120 per second (strokes do nothing then): the river still delivers the basket.
- **The other oar** (`partner(plan, state, her strokes, grown-up strokes)`): her oar is the **right** one and a grown-up's the **left**, as on Bounce Back. At level 2, if the left oar has not been touched for **3 seconds**, the pet takes it and rows **0.25 s after each of her strokes**, so her rowing becomes together strokes; a grown-up's touch on the left takes the oar back at once. At level 3 there is no pet oar: a child alone may touch either oar, and a grown-up may share them.
- `logic.ts` holds `planFor(level)`, `newTrip(plan, rng)`, `step`, `isTogether`, `partner`, `arrived`, `outcome` (docked directly, or drifted to the berth), `farSide(trip)` (the oar that turns toward the berth, for the hint and the bot) and `riverLayout(view)`.

### Sampled estimates

From a throwaway script of the model above while writing this page (the build's rule tests replace them):

- **No strokes at all:** a trip ends in about **10.0 s** at every level (level 3 adds about 1.4 s drifting to the berth).
- **Level 1, a touch every 0.8 s:** about **4.4 s** a trip.
- **2,000 random stroke patterns** (each side or both, every 0.2–1.7 s, levels 1–3, either berth): the longest trip, including the drift, took **9.0 s**. The bound is 500 ÷ (50·cos 30°) ≈ 11.6 s plus at most 3.2 s of drift.
- **Together:** a left stroke and a right one 0.39 s later leave the heading where it was; 0.41 s apart they leave it about 3° off. At level 2, her stroke every second with the pet's 0.25 s after it keeps the raft within 6 of the middle.
- **Level 3, rowing only the far oar:** every period from 0.4 s to 2 s docks directly (4.3–7.4 s; at 3 s it falls short); **three strokes** 0.8 s apart are enough, two are not. Rowing only the near oar, or alternating the two in time, ends outside the berth and drifts.

## Screen and controls

- **The scene.** Bubble Beach's sky; a blue river running from a sandy start dock at the bottom to a wooden jetty at the top, reedy banks on both sides and slow ripples drifting down. The raft is four logs with a rope, the basket and the pet. A friend from `src/art/critter.ts` waits on the jetty and waves as the raft nears. Pixi `Graphics` only, colours from `palette.ts`.
- **The oars.** Two big oar pads, **200 × 200** logical units, below or beside the start dock (left and right; see Layout), each drawn as an oar handle in a ring. Touch-down dips the matching oar on the raft at once with a splash and a ring on the water, before the raft has moved. At level 1 there are no pads: the whole screen is one touch layer and any touch dips both oars.
- **Layout** (`riverLayout`, tested). The river scene (river, start dock, raft and jetty, about 600 × 800 river units) scales to fit, **never below 0.7**, so the raft stays at least 125 across; the pads are never scaled. Upright (768 wide, `UPRIGHT_VIEWS`): the jetty sits below the Home and "?" column, the river fills the middle, and the two pads share a strip **below** the start dock, left and right, clear of the guide's corner (the scene scales to about 0.8 to make room). Sideways (1024 × 768): the river is centred and the pads sit either side of its lower end. The jetty is always in view. A layout test asserts that at the upright views, the captioned view and 1024 × 768 both pads and the whole river are inside `view` and clear of the pet corner and shell buttons (`uprightProblems`).
- **Sound and music:** each stroke plays the next note of the chant, five pentatonic steps from `src/audio/notes.ts` in the order `0 0 0 1 2 · 2 1 2 3 4` (falling back to step 0 after the tenth); a together stroke plays its note with a second voice a step above. A splash per oar, a soft boing on a bank, a wooden knock when the raft docks. She makes the music, so the game sets `music: silenced(STYLES.bubbles)`.
- **Speech:** `ctx.instruct` from the corner pet repeats the level's instruction; at level 2 the pet says "I'll row with you!" when it takes the left oar, and "Together!" (at most every 5 s) on together strokes; at level 3 the pet says which side the friend is waiting on when the trip starts ("Bunny is over on the left!").

## Levels

| ID | Name (`describeLevel`) | What she does | Trips per round | Rule test |
| --- | --- | --- | --- | --- |
| 1 | Row, row | Touch anywhere: both oars row and the chant sings; the river carries the raft to the friend either way | 2 | Any pattern docks; a touch never turns the raft |
| 2 | One oar each | Her oar on the right, a grown-up's on the left, or the pet's after 3 s; one oar turns the raft, both in time go straight; the jetty spans the river | 2 | Any pattern docks; one-side strokes turn away from their side by the same amount on either side; the pet's oar makes together strokes |
| 3 | Row to the jetty | The friend waits at one side; row on the far side to turn toward the friend | 4 | Rowing only `farSide` docks directly for every stroke period from 0.4 s to 2 s and for any three or more strokes 0.8 s apart; rowing only the near side never does; every pattern arrives |

**Bands (`BandLevels`):** `lap: { min: 1, max: 2 }`, `toddler: { min: 2, max: 3 }`. No `order`. Level 2 at lap is the grown-up-led level the family table asked for: a grown-up takes the left oar and she pats the right one, or the pet joins her.

### First rounds

- **Level 1, trip 1:** "Row, row! Tap to row the raft to Duck." Any touch dips both oars, the raft glides and the chant sings its first note; with no touch the raft drifts there in about ten seconds. Duck takes the basket and quacks; trip 2 carries a second basket to Bunny.
- **Level 2, trip 1:** "One oar each! Row your oar." She pats the right pad: the raft turns a little left and drifts back to the middle. After three seconds with no left touch the pet hops to the left oar ("I'll row with you!"), and each of her strokes is followed by the pet's: "Together!"
- **Level 3, trip 1 (authored):** the jetty is on the right with Bunny. "Bunny is over on the right! Row on this side to turn the raft." Three strokes on the left pad turn the raft toward the right and it docks. Trips 2–4 seed the side.

## Accounting, help and finishing

- **Levels 1–2: never a miss and no hints.** Bumping a bank, rowing one side, rowing nothing: all fine. They move only by smooth rounds, as Bounce Back's lap levels do.
- **Level 3: a miss** is a trip that ends outside the berth **after she rowed at least once**, counted once per trip. The gentle response is a soft boing as the raft drifts along to the jetty and a spoken hint: "Nearly! To go right, row on the left." A trip she only watched is never a miss.
- **The glow after two misses** in a round: every later trip of the round starts with the far-side pad glowing and a ghost finger tapping it, and the pet says "Row on this side!". `hints++` once for each trip that starts glowing. She still rows herself. So a round of four trips can reach the step-down rule in `src/progress/difficulty.ts` (two misses, then two glowing trips, is two hints), and a round with at most one miss and no glow is smooth.
- **Finish:** after the last trip (the second at levels 1–2, the fourth at level 3) the friends wave from the jetty, the basket opens and a few bubbles rise, then `ctx.finish({ misses, hints })` gives one ordinary sticker, with or without help. Nothing is kept, filed or saved besides the shell's usual history.

## Rule tests (`logic.test.ts`)

- **Determinism:** the same plan, seed and stroke list give the same trip, frame for frame; nothing is NaN.
- **Symmetry:** mirroring a stroke list (left ↔ right) mirrors `x` and `h` exactly at every step, at every level.
- **Every pattern arrives:** over 500 seeded random stroke lists per level, every trip arrives within 11.6 s of river travel plus at most 3.2 s of drift; with no strokes it arrives too.
- **Turning:** a single left stroke turns the raft toward +x and a right stroke toward −x by 12°; a stroke on the other side 0.39 s later returns the heading to its relaxed value from before the pair, and 0.41 s later turns it the other way; the heading never passes 30°; a level 1 touch never turns it.
- **Banks:** the raft's centre never passes ±210 and a bump turns it back toward the middle.
- **Level 3's berth and accounting:** the properties in the levels table, for both berth sides; a scripted round of four trips with two misses then two glowing trips records 2 misses and 2 hints (a struggling round), and a trip she only watched records nothing.
- **The other oar:** at level 2 the pet takes the left oar after 3 s without a left touch, rows 0.25 s after each of her strokes, and gives it back on the first grown-up touch; at levels 1 and 3 it never rows.
- **Layout:** `riverLayout` at the upright views, the captioned view and 1024 × 768 keeps both pads at least 200 across, inside `view`, clear of the river and of the pet corner and shell buttons, the jetty in view and the river scale at least 0.7 (`upright.test.ts`).
- **Registry, lands and how-to tests** pass with the new game.

## Ghost finger, how-to card, voice and registration

- **Ghost finger:** `touchDemo: true`. `autotouch()` taps the middle of the screen every 0.8 s at level 1, the right pad every 0.8 s at level 2 (the pet's oar answers it), and `farSide`'s pad every 0.8 s at level 3. It never demonstrates a miss. The same bot drives the scripted play and `fingerdemo`.
- **How-to card** (`src/content/howto.ts`). Goal: "Row the raft across the river to the friend on the jetty."
  - Steps: "Tap anywhere to row" `{ from: 1, to: 1 }`; "Tap your oar on the right. A grown-up can row the left one" `{ from: 2, to: 3 }`; "Row together to go straight" `{ from: 2, to: 2 }`; "Row on the far side to turn toward the friend" `{ from: 3, to: 3 }`.
  - Finish: "The basket reaches the friend."
  - Note `{ from: 1, to: 2 }`: "The river always carries the raft to the friend; nothing she does is wrong." Note `{ from: 2, to: 2 }`: "The pet takes the left oar if no grown-up joins." Note `{ from: 3, to: 3 }`: "Four trips. A trip that ends away from the jetty after she rowed counts as a miss; after two, each later trip starts with the far oar glowing, which counts as a hint."
- **Voice lines** under `row-together.*`, a prefix the clip renderer does not list (as Lift Rounds' `lift-rounds.*` is not), so every line stays on device speech and no clip render is needed: `title` (the spoken title, `titleLine: 'row-together.title'`), `intro`, `instruct-tap` (1), `instruct-each` (2), `instruct-jetty` (3), `pet-joins`, `together`, `side` ("{friend} is over on the {side}!"), `nearly` ("Nearly! To go {side}, row on the {other}."), `glow`, `thanks` ("Thank you!" from the friend), `done`. Run `node scripts/content-barrels.mjs`. A line under a listed prefix such as `game.*` would fail `scripts/voice-clips/clips.test.mjs` until a clip render, so the build adds none.
- **Registration:** ID `row-together`, name "Row Together", spoken title `row-together.title`. Region `bubble-beach`; `challenge: 'hands'`. Skills `['cause-and-effect', 'turn-taking', 'rhythm', 'directions']`. Home land **Bubble Beach** (it pages), beside Bounce Back. `upright: true`. Hub icon: the raft with two oars and a basket. Sticker: the raft at the jetty with the friend holding the basket.
- **Co-play:** a grown-up takes the left oar and sings the chant while she rows; at level 3 the grown-up points at the friend and says "row on this side". **Off-screen:** sit facing each other holding hands and rock forward and back while singing a rowing song; lean together to one side to "turn the boat".
- **Couch:** none in this slice. **Rework couplings:** none; an owned creature could ride the raft where the rework's creatures-in-games lean applies.

## Build slices

1. **Built: levels 1–3 as a registered, upright-ready game** (new-game and new-interaction tier): `logic.ts` with the model, the other oar, the berth and the layout, its rule tests and `upright.test.ts`; the scene, oars, chant, voice lines, how-to card with ghost finger, registry and land, plus a `browser-check.mjs` case and its README row. The [verification entry](../verification/2026-12-03-row-together-levels-1-3.md) records the filtered play and ghost finger.

2. **Built: [Lily pads](#lily-pads-preschool-level-4), preschool level 4** ([PR #2834](https://github.com/rjdunlap/neo/pull/2834)): authored trips and swept leaf contact in `logic.ts`, the scene, dock arrows, level-4 how-to card and ghost finger, with a filtered browser play and `fingerdemo` run.

Later, as proposals only (each needs its own definition): pre-K forks where a picture clue says which way (Mail Carrier's map reading), a school counted load and a loop, and the couch's Raft Delivery reusing `step`. Two grown-ups' fingers on one oar, or a profile in the second seat, stay out under the 2026-10-23 seat contract.

## Lily pads (preschool level 4)

**Built** (level 4, [PR #2834](https://github.com/rjdunlap/neo/pull/2834); [verification entry](../verification/2026-12-05-row-together-level-4-lily-pads.md); shipped rules on the [game page](../games/row-together.md)). Spec as built: Preserve the lap and toddler windows and add `preschool: { min: 3, max: 4 }`. *Row to the jetty* introduces steering toward a friend. *Lily pads* asks her to look ahead, choose open water, and use the same two oars to steer around one floating leaf. Deliver four baskets to full-width jetties, with a friend waving at each arrival.

### Trips and steering

Use the built level-3 steering physics without the sideways pull and with no pet strokes. The full-width berth accepts every route. Both pads belong to the child in this rung, as in solo level 3. A grown-up may point to the opening or say “Row this way” while she chooses an oar. This rung has no second seat and adds no touch ownership, profile or co-play accounting.

The raft starts at `(0, 0)` each trip. Use these four authored pad centres in order. The sign reversals let her practise turning both ways. Keep the same order on replay so she can try the route again.

| Trip | Friend | Pad centre in river units | Open water | Steering oar |
| --- | --- | --- | --- | --- |
| 1 | Duck | (75, 260) | Left | Right |
| 2 | Bunny | (−75, 260) | Right | Left |
| 3 | Duck | (65, 310) | Left | Right |
| 4 | Bunny | (−65, 310) | Right | Left |

Use a round leaf with a notch and a visible 91-unit ripple boundary around its centre. Give the raft a contrasting water marker at its steering centre. The marker touching the ripple is contact. Check the segment between consecutive raft positions against the circle, including tangency. A contact rustles and folds the leaf aside, with the raft's heading, boost and position unchanged. Draw the next leaf only when its trip starts. Bank bumps keep their existing response and never count as leaf contacts.

Use the existing river layout and two 200-unit controls. Show the pad, water opening and dock together. Briefly trace the opening in the water before the raft sets out on the first trip, and say “See the lily pad? Row through the open water.” Keep the trip-one introduction separate from scored aid. At the dock, show a 100-unit arrow within the river for the next trip and use the same arrow to finish on the fourth. Waiting there stops progression until she taps. The first trip uses the existing instruction and departure sequence.

### Feedback, help and completion

Score one miss when a leaf first folds after an oar stroke, including a stroke on that frame. A leaf that folds while she only watches gets a quiet rustle with no miss. Later rowing on that trip leaves the recorded outcome alone. A miss plays the gentle boing and names the opening (“Open water is on the left. Try your right oar next time”). Every trip finishes at its jetty, even with a leaf contact or no strokes.

After two misses, each remaining trip starts with the opening traced and the steering oar glowing, plus “Try this oar to go around.” Count one hint per trip that presents this help. The oar remains hers to tap. The ordinary how-to card can replay the explanation without starting a trip. Docking for the fourth time and tapping the finish arrow calls `ctx.finish({ misses, hints })` once for one sticker. Replay starts the same four trips and clears the tally.

### Build and proof

Implement authored trip data and swept contact in `logic.ts` with the existing fixed step, and keep feedback and art in the scene. Use the built layout, pentatonic strokes and device-speech voice prefix. Add a level-4 how-to card and a ghost-finger run. The finger can clear every pad by tapping the named oar at 0.4, 1.2 and 2.0 seconds after departure, then tap the dock arrows.

The definition probe used the shipped fixed step with the full-width berth and level-3 current. It checked 60 three-stroke schedules (first taps at 0, 0.3, 0.6, 0.9 and 1.2 seconds, at 0.6, 0.8 and 1.0-second intervals) and eight watch/toward-pad schedules. The clean paths cleared the ripple by at least 20 river units. Watch and toward-pad routes touched the leaf and still docked. The build tests should also prove mirrored outcomes, tangency, one contact per trip, late-stroke and bank-bump accounting, two misses followed by two hints, and no interference with levels 1–3.

Use the new-interaction tier. Filter the Row Together browser play to preschool level 4 and cover a clean pass on each side, two contacts, the two assisted trips and one sticker. Include one portrait screenshot, the level-4 ghost finger, and layout assertions for the dock arrow, two oars and unobstructed leaf at upright, short captioned and sideways views. Verify that waiting at a dock keeps the next trip still.

## Phone playtest questions

Whether two 200-unit oar pads below the river are comfortable for two people holding one phone, whether ten seconds for an untouched trip feels too slow to a grown-up, and whether a one-year-old notices the chant answering her touch, and whether the 124-unit dock arrow reads as "go on" to a preschooler are for the [phone playtest](../OBSERVATIONS.md).
