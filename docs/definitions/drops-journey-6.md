# Drop's Journey, level 6: Through a tree (definition)

**Defined 2026-12-06; built 2026-12-07 ([PR #2897](https://github.com/rjdunlap/neo/pull/2897)).** School level 6, *Through a tree*, from the [first definition](drops-journey.md#what-comes-next)'s *What comes next* (plants: water taken up by roots and given off by leaves). Level 6 is the next free level ID; levels 1–5 are unchanged. The [game page](../games/drops-journey.md) records what ships.

## Why this rung

Every trip so far passes only through places without life: sea, cloud, river, snow and ground. Real water also travels through living things. A tree's roots take water in from the ground, the tree draws it up to its leaves, and the leaves let it out into the air as invisible vapour. This rung adds one new place, a tree on the hill, and asks for a trip that goes *through* it.

The learning is **a plant is part of the water's path: roots take water in from the ground and leaves give it back to the air as invisible vapour** (the ESS2.C core idea on the [MS-ESS2-4](https://www.nextgenscience.org/pe/ms-ess2-4-earths-systems) page lists transpiration among the ways water cycles between land and air; [5-LS1-1](https://www.nextgenscience.org/pe/5-ls1-1-molecules-organisms-structures-and-processes), plants get what they need to grow chiefly from air and water, is the life-science neighbour). The skill is level 2's (plan a route to a place) with one more step. To get into the tree, the drop must first be in the ground, and getting into the ground takes rain on the hill. So she plans backwards from the roots.

## Overlap

Rechecked 2026-12-06 against the catalog:

- **Garden Grow** (Rainbow Meadow) owns growing plants. Its levels 14–15 (*Under the Soil*) show roots below a shoot, say that roots take in water, and compare root and shoot lengths. It never follows water out of the plant, never shows vapour, and has no route. In Drop's Journey nothing grows, nothing is planted and the tree never changes size. The tree is a stop on a water trip. Garden Grow's root claim and this level's uptake line agree, and that agreement is intended.
- **Sprout Shuffle** (Rainbow Meadow) is about inheritance: which looks two parent plants can pass on. It shares only the subject "plants". No action, model or claim overlaps.
- **Rain Garden** owns where rain goes on ground she changes. The ground here is fixed scenery, and no counters are added.
- Levels 1–5 of this game keep their five places. The tree appears only at level 6, so the earlier rule tests and level 3's uphill cards are untouched.

## The model (`logic.ts`)

- **A sixth place, `tree`**, is added to `PLACES`, with `HEIGHT.tree = 3` (on the hill's top, above the ground's 2) and `STATE.tree = 'liquid'`. `CANT.tree = []`. The tree is offered, drawn and reachable **only at level 6**: a `placesFor(level)` helper returns the five old places for levels 1–5 (level 1 keeps its three), and every card list, BFS and test filters by it.
- **Two new processes and one new driver.** `Process` gains `uptake` and `transpire`. `Driver` gains `plant` (the tree draws the water up). The new moves live in `TREE_MOVES`, merged into `MOVES` only through a `movesAt(place, level)` function:

  | From | To | Process | Driver |
  | --- | --- | --- | --- |
  | ground | tree | the roots take it in and the tree draws it up to its leaves (`uptake`) | plant |
  | tree | cloud | leaves let it out as invisible vapour, which rises and joins the cloud (`transpire`) | warm |

  Nothing else is added: no rain onto the tree, no tree-to-ground drip, no tree-to-river. Rain that lands on leaves and dries there is real, but it is a different path. A second way into the tree would blur the one idea of this level, which is that the tree's water comes up from the ground.
- **The gravity rule gains one named exception.** The rule tests now read: every `down` move goes lower; every move to a higher place is either `warm` and ends in `cloud`, or is the one `plant` move `ground → tree`. Level 3's reason line ("Water can't run uphill…") stays true. A tree does not let water *run* uphill; it draws it up through itself. Level 3 never offers the tree, and level 6 offers no can't-go cards.
- **Round plan.** `planFor` stops clamping at 4 and gains plan 6: all six places, every lawful choice plus *Stay* (level 2's card rule), the postcard asks for the drop to go through the tree. `canFinish` is true once the journey holds a `transpire` stop, meaning the drop has gone into the tree and out through its leaves. Stays are allowed and a detour is never a mistake.
- **Starts.** Authored first round: start `sea`. Later rounds are seeded from `ctx.rng` among `sea`, `river` and `snow`. Each start's shortest finishing route is four moves (start → cloud → ground → tree → cloud). The postcard friend is the same frog levels 2 and 4 draw. Starting in `ground` or `tree` is never used, because it would skip the planning.
- **Cards** at level 6 follow `maxCards` for level 2 (up to five: the cloud offers sea, river, ground, snow and *Stay*; the ground offers river, tree and *Stay*; the tree offers cloud and *Stay*). No board can fail. From every place at least two lawful cards are offered, and the finish is reachable.

## What she does

1. The tree stands on the hill with its roots drawn in the soil cutaway, reaching down among the ground-water dots. A friend's postcard (top right) shows the frog friend waiting under the tree. The pet says `drop.tree.instruct`.
2. She taps cards to move the drop, as at level 2. To reach the tree she must get the drop into the ground first. From the cloud, *ground* (rain on the hill) is the way in.
3. **Into the tree.** At the ground, the tree card shows the trunk and roots. Tapping it plays the uptake: the drop shrinks into the roots and a short row of drops climbs the trunk to the leaves (about 1.5 s with `ctx.tw`). The pet says the uptake line. The strip's badge is a small root.
4. **Out through the leaves.** At the tree, the cloud card plays the transpire: the drop leaves one leaf as level 1's ring of vapour dots, with the sun's rays brightening, and rises into the cloud. The pet says the transpire line. The badge is the sun, as for every warm move.
5. Once the drop has left the tree as vapour, the postcard flips into the leaf (Finish) and the pet says `drop.tree.done`. She can keep exploring or tap the leaf to finish.

*Play my story* replays the trip with the long-form lines, the two new ones included.

## Accounting, help and finishing

- **No misses.** Only lawful cards are offered, so every tap is a real move or a stay, and `misses: 0`. Wandering is exploring.
- **Hint** (Show a hint, or two idle cues in a row) points at the next card on a shortest route to a finished trip. The search runs over (place, has-been-in-the-tree). Before the tree, the route leads to the ground and then into the tree. After the tree, it leads out through the leaves. After the finish, the hint points at the leaf. Each requested hint counts 1 hint. The spoken reason is the card's hint line: the old `drop.hint.*` lines for the old moves, `drop.tree.hint.roots` for the uptake and `drop.tree.hint.leaves` for the transpire.
- **Repeat:** as at level 2, every fourth stop without the tree, the pet repeats `drop.tree.instruct`. Not a hint.
- **Comfortable stopping:** after the sixth move following the finish, the leaf glows with level 1's `drop.done` line. Counts nothing.
- **Finishing:** `ctx.finish({ misses: 0, hints })`, once. One sticker. Nothing new is saved.
- **Adaptation:** a hint-free round is smooth. That means she found a route through the tree, not that she understands transpiration, and the how-to note says so.

## Screen and controls (phone first)

- **The tree** stands on the hill's crest, beside the river's upper bend, with its own place ring (at least 120 units). Its roots run down into the existing soil cutaway, reaching the ground-water dots, so the ground and the tree read as joined. It has a round green crown and a brown trunk. It is never thirsty, wilted, bare or harmed, and never changes over a round.
- **The uptake** is drawn as small blue drops climbing *inside* the trunk's outline. It is not a pipe and not a pump. **The transpire** reuses level 1's vapour dots, starting at one leaf. No steam, no puff, no mist.
- **The postcard friend** (the frog) waits under the tree. The postcard shows the tree with a sun badge, meaning "through the tree and out into the air". At the finish, the postcard flips into the leaf as at level 2.
- **Layout:** `journeyLayout` gains the tree's ring for level 6 only. The layout test adds level 6 at the four views the lands test uses **and** the 390 × 844 phone view, plus the short upright and captioned upright views level 5 tests. Each must keep every target at least 100 units (cards at their 150 × 130 minimum), the tree ring at least 100 units, the rings apart, and the Home button, the guide's corner and the captions clear. In portrait the tree sits between the snow and the ground ring on the hill side. If it cannot fit, the layout returns null and the test fails rather than shrink.
- **Sound:** uptake plays a short soft rising pentatonic run (three notes, quieter than the evaporate run). Transpire plays the evaporate run. Both come from `src/audio/notes.ts`.

## Speech (`voice.ts`, new prefix `drop.tree.`)

Instructions use `ctx.instruct`; results use `ctx.say`. Short form at the move, long form in *Play my story*, as levels 1–2 do. These lines are the level's whole scientific claim. The building session re-reads the sources below and records the check in its verification entry (S1).

- `drop.tree.instruct`: "Our friend is waiting by the tree. Can you get the drop into the tree, and out through its leaves?"
- `drop.tree.uptake`: "Up the roots!" / "The tree's roots took in water from the ground, and the tree drew it up to its leaves."
- `drop.tree.transpire`: "Out of the leaves!" / "Tiny openings in the leaves let it out as invisible vapour, and it rose into the cloud."
- `drop.tree.stay`: "It stays in the tree for now."
- `drop.tree.hint.roots`: "The tree's roots can take in water from the ground."
- `drop.tree.hint.leaves`: "Leaves let water out into the air as invisible vapour."
- `drop.tree.done`: "It went through the tree and out of its leaves! Tap the leaf when you're all done."

None of these says the tree drinks, is thirsty, sweats or breathes water out, that the leaves pull the water up, how much of a tree's water leaves this way, how long water stays in a tree, or that plants make rain. The vapour is always called invisible.

**Source check (opened 2026-12-06):**

- [USGS, Evapotranspiration and the water cycle](https://www.usgs.gov/water-science-school/science/evapotranspiration-and-water-cycle): transpiration is the release of water vapour from plant leaves. Roots take up water from the soil, water moves through the plant and is drawn up into stems and leaves, and leaves release vapour through small openings (stomata). The page calls it almost invisible and shows it with a bag over leaves. It lists sunlight and temperature among the factors, which supports `transpire`'s `warm` driver. The page does not say that leaf evaporation pulls water up, gives no share of water that leaves this way and no time water stays in a plant. The lines above claim none of these.
- [USGS, The water cycle](https://www.usgs.gov/special-topics/water-science-school/water-cycle): energy from the sun and gravity drive water's movement, and evapotranspiration is a main path from land into the air. That supports placing the tree on the land's path back to the cloud.
- [NGSS MS-ESS2-4](https://www.nextgenscience.org/pe/ms-ess2-4-earths-systems): transpiration appears in the ESS2.C core idea on the page, not in the performance expectation or its clarification. Cite it as the core idea only. [5-LS1-1](https://www.nextgenscience.org/pe/5-ls1-1-molecules-organisms-structures-and-processes) is a neighbour, not a claim this level teaches.
- The USGS "water cycle for schools and kids" page returned not found and is not used.

## Rule tests

1. Levels 1–5 offer no tree card, no tree place and no `uptake` or `transpire` move, over 300 seeds per level (the existing enumeration, extended).
2. `TREE_MOVES` holds exactly the two moves above. The extended gravity rule holds, with `ground → tree` as its only `plant` move.
3. From every level 6 place, at least two lawful cards are offered and a finished trip is reachable (BFS).
4. Each seeded start's shortest finishing route is four moves, and the first round starts in the sea.
5. Following the hint from any (place, has-been-in-the-tree) state reaches a finish in the BFS distance, and then points at the leaf.
6. `canFinish` is false before a `transpire` stop and true after it. Staying in the tree does not finish. A second Finish is ignored. Misses stay 0.
7. Layout at level 6 for every view listed above.

## How-to, bands and registration

- **Bands:** school `{ min: 2, max: 6 }`, after level 5. Preschool and pre-K unchanged. A `describeLevel` entry: "Through a tree: roots take the drop in, leaves let it out as vapour".
- **How-to card**, scoped `{ from: 6, to: 6 }`. Step: "Get the drop into the tree and out through its leaves; a tree takes in water through its roots, from the ground, so rain on the hill comes first." Finish: "Tap the leaf; it appears when the drop leaves the tree as vapour." Note: "Real trees let out a lot of water this way. Rounds without hints mean she found the way through the tree, not that she can explain it."
- **Ghost finger:** `autotouch()` follows the hint's route from the start to a finish, then taps the leaf, so `fingerdemo` proves level 6.
- **Co-play:** one picks the cards, the other says which way the drop has to go to reach the roots. **Off-screen** (spoken tip, looking only, as the first definition requires): "On a warm day, look at a leafy tree. Water its roots took in is leaving its leaves, too small to see."
- **Nothing else changes:** no new save fields, journal entry, sticker art or region. The sticker's seeded stop may include the tree at level 6.

## Check tier and build line

New levels on an existing interaction, plus one new place's art and a layout change. Run typecheck, the rule tests above and the existing Drop's Journey tests, the how-to and barrel tests, and `node scripts/content-barrels.mjs` after the voice and how-to change. Then one filtered browser play of level 6 (a requested hint, then the route through the tree to the leaf), one 390 × 844 upright screenshot mid-uptake, and `fingerdemo` at level 6. Build only if shared files change.

The seven new voice lines need rendered clips (`scripts/voice-clips`, the Better voice step), or the clips test fails CI. A building session that may not run the local voice model should leave the PR draft for that one step. It should not reword the lines to dodge the clips.

## Open decisions

Each has a default; none waits on the developer (S1, S8).

1. **Bands.** Default: school only. Alternative: also pre-K (with an `order`), since "roots take in water" is already taught at toddler and up in Garden Grow; watch whether a pre-K child follows the plan-backwards route first.
2. **Rain into the tree.** Default: no `cloud → tree` move, so the tree's water always comes from the ground. Alternative: a later rung on rain caught by leaves, with its own source check; that rung is [level 7, *Rain on the leaves*](drops-journey-7.md) (defined 2026-12-09), which sends rain to a separate `leaves` place rather than into the tree.
3. **The tree's place on the earlier levels.** Default: drawn only at level 6, so levels 1–5 look and test exactly as now. Alternative: draw it as scenery at every level once the phone layout proves it fits.
