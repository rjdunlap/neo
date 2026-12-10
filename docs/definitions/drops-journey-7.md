# Drop's Journey, level 7: Rain on the leaves (definition)

**Defined 2026-12-09. Built 2026-12-09 ([PR #3072](https://github.com/rjdunlap/neo/pull/3072)); its voice lines play as rendered clips under `drop.leaves.` since [PR #3081](https://github.com/rjdunlap/neo/pull/3081).** School level 7, *Rain on the leaves*, from [Through a tree](drops-journey-6.md#open-decisions)' second open decision (rain caught by leaves, as a later rung with its own source check). Level 7 is the next free level ID; levels 1–6 are unchanged. The [game page](../games/drops-journey.md) records what ships.

## Why this rung

At level 6 the tree's water always comes up from the ground: rain on the hill soaks in, the roots take it in, and the leaves let it out as invisible vapour. Real rain also lands on a tree from above. Some of it sits on the outside of the leaves and dries back into the air without ever reaching the ground; some drips off onto the ground below. That water never goes inside the tree.

The learning is **rain that lands on leaves stays on the outside: it can dry back into the air or drip to the ground, and it is not the water the tree takes in through its roots.** The two ways back to the sky look alike from far away (both end as invisible vapour rising from a tree), so the level asks for one trip of each and shows them side by side. The skill is level 4's (find a second, different route) on level 6's tree.

## Overlap

Rechecked 2026-12-09 by searching GAMES.md, IDEAS.md, ROADMAP.md, the game pages and the weather-and-water study for canopy, interception and rain on leaves (no other game or idea covers it):

- **Drop's Journey level 6** owns the roots-to-leaves path. Level 7 keeps it unchanged and adds a separate place for water on the leaves, so the two are never mixed in the model, the art or the speech.
- **Drop's Journey level 4** owns "two different ways to the same place". Level 7 reuses its first-trip strip and flag, but the two ways must differ in *kind* (off the leaves, through the tree), not just in route.
- **Rain Garden** (Tinker Lab) owns where rain goes on ground she shapes. Its surfaces have no trees and no canopy, and nothing here is built or changed.
- **Garden Grow** levels 14–15 say roots take in water. Level 7 agrees and never says leaves take in water.

## The model (`logic.ts`)

- **A seventh place, `leaves`**: rain sitting on the outside of the tree's leaves. `HEIGHT.leaves = 3` (the crown, level with the tree), `STATE.leaves = 'liquid'`, `CANT.leaves = []`. It is offered, drawn and reachable **only at level 7**. `placesFor(7)` returns all seven places; `planFor` stops clamping at 6.
- **Three new processes**, in `LEAF_MOVES`, merged with `MOVES` and `TREE_MOVES` by `movesAt(place, 7)`:

  | From | To | Process | Driver |
  | --- | --- | --- | --- |
  | cloud | leaves | rain lands on the leaves and sits there (`catch`) | down |
  | leaves | cloud | the sun dries it off the leaf into the air as invisible vapour (`dryoff`) | warm |
  | leaves | ground | it drips off the leaves onto the ground (`drip`) | down |

  The ready line named this a `cloud → tree` move. The definition sends it to `leaves` instead, so "in the tree" keeps meaning only water the roots took in. There is **no** `leaves → tree` move: rain on the leaves never enters the tree in this game. Level 6's two tree moves stay as they are, and `cloud → ground` (rain on the hill) stays too.
- **The gravity rule is unchanged.** `catch` and `drip` are `down` moves to lower places (4 → 3, 3 → 2); `dryoff` is `warm` and ends in the cloud; `ground → tree` is still the one `plant` move.
- **The round: two ways back to the sky.** Every trip starts in the cloud. A trip is *home* when the drop reaches the cloud by `dryoff` (an **off-the-leaves** trip) or by `transpire` (a **through-the-tree** trip). A drip trip (`cloud → leaves → ground → tree → cloud`) is a through-the-tree trip: by the time it leaves, the water came in through the roots. Reaching the cloud any other way (`evaporate` from the sea or river, `sublimate` from the snow) is not home: the same trip continues. The first trip home of either kind is kept above the strip with level 4's flag, and the drop starts again in the cloud. The second trip must be the other kind; `canFinish7(first, trip)` is true when the two kinds differ.
- **Cards** are every lawful choice plus *Stay* (level 2's rule), with level 4's no-repeat rule by kind: on the second trip, the card that would bring it home the same way as the first is not offered. After an off-the-leaves first trip, the leaves offer *ground* (drip) and *Stay*, not the cloud. After a through-the-tree first trip, the ground does not offer the tree (inside it, the only way home would be the kind already found), and the leaves still offer the cloud. No card can lose the round or strand the drop, so `misses` stays 0. The most cards at any stop is six, at the cloud (sea, river, ground, snow, leaves and *Stay*), so `maxCards(7) = 6`, which the layout must hold (see below).
- **Starts.** Every round starts in the cloud; the authored first round and seeded rounds are the same board, since the starting place is not the puzzle. Shortest finish: off the leaves in two moves, through the tree in three, five moves in all.

## What she does

1. The tree from level 6 stands on the hill. A friend's postcard shows the tree with two badges, a raindrop on a leaf and a root. The pet says `drop.leaves.instruct`.
2. **Off the leaves.** From the cloud, the leaves card shows a leaf with a bead of water. Tapping it plays the catch: the drop falls and settles on the outside of one leaf, as a round bead sitting on the leaf's surface, not inside the outline. At the leaves, the cloud card plays the dry-off: the bead shrinks while level 1's ring of vapour dots rises from the leaf's top, the sun's rays brightening. The strip badges are the down arrow and the sun.
3. **Or a drip.** At the leaves, the ground card plays the drip: the bead slides to the leaf's tip and falls to the soil cutaway, joining the ground-water dots.
4. **Through the tree** is level 6's route: rain on the hill (or a drip), up the roots, out through the leaves.
5. When the first trip reaches the cloud, the pet says which way it went (`drop.leaves.next.through` or `drop.leaves.next.off`), the trip moves up beside the flag, and a fresh drop waits in the cloud.
6. When the second, other-kind trip reaches the cloud, the postcard flips into the leaf (Finish) and the pet says `drop.leaves.done`.

*Play my story* replays both trips with the long-form lines.

## Accounting, help and finishing

- **No misses.** Every offered card is lawful; a drip, a stay or a detour is exploring.
- **Hint** (Show a hint, or two idle cues in a row) points at the next card on a shortest route home of a kind still needed, searching over (place, first trip's kind). Before any trip is home it aims at the nearer kind (off the leaves). Each requested hint counts 1 hint. The spoken reason is the card's hint line: level 6's lines for the root and tree moves, the new `drop.leaves.hint.*` lines for the three leaf moves.
- **Repeat:** every fourth stop without a trip home, the pet repeats `drop.leaves.instruct`.
- **Comfortable stopping:** after the sixth move following the finish, the leaf glows with level 1's `drop.done` line. Counts nothing.
- **Finishing:** `ctx.finish({ misses: 0, hints })`, once. One sticker. Nothing new is saved.
- **Adaptation:** a hint-free round means she found both ways, not that she can explain the difference; the how-to note says so.

## Screen and controls (phone first)

- **The leaves place** is the outer top of the tree's crown, with its own ring (at least 120 units). At level 7 only, the tree's ring moves down to the trunk, so the crown's top (water on the outside) and the trunk (water inside) are two separate targets. Rain beads on the leaves are drawn on the outside edge of the crown, never inside the trunk, where level 6's uptake drops climb.
- **Layout:** `journeyLayout` gains the level 7 rings. The layout test adds level 7 at the four views the lands test uses, the 390 × 844 phone view, and the short and captioned upright views. Each must keep every target at least 100 units (cards at their 150 × 130 minimum, six cards wrapping to two rows if needed), the leaves and tree rings at least 100 units and apart from each other and every other ring, and the Home button, the guide's corner and the captions clear. If a view cannot fit, the layout returns null and the test fails rather than shrink.
- **Nothing is harmed:** the tree never sheds leaves, bends, wilts or changes over a round. The drip is a single drop, never a downpour.
- **Sound:** catch plays the rain plink, drip a single lower plink, dry-off the evaporate run. All from `src/audio/notes.ts`.

## Speech (`voice.ts`, new prefix `drop.leaves.`)

Instructions use `ctx.instruct`; results use `ctx.say`. Short form at the move, long form in *Play my story*. These lines are the level's whole scientific claim. The building session re-reads the sources below and records the check in its verification entry.

- `drop.leaves.instruct`: "Rain can go back to the sky from a tree two ways. Send one drop off the leaves, and one through the tree."
- `drop.leaves.catch`: "On the leaves!" / "The rain landed on a leaf and stayed on the outside of it."
- `drop.leaves.dryoff`: "Dried off the leaf!" / "The sun dried it off the leaf. It went into the air as invisible vapour and never reached the ground."
- `drop.leaves.drip`: "Drip!" / "It dripped off the leaf and down onto the ground."
- `drop.leaves.stay`: "It sits on the leaf for now."
- `drop.leaves.hint.catch`: "Rain can land on the tree's leaves."
- `drop.leaves.hint.dry`: "The sun can dry rain off the leaves, back into the air."
- `drop.leaves.hint.drip`: "Rain on the leaves can drip down to the ground."
- `drop.leaves.next.through`: "That drop dried off the leaves. Now send one through the tree, up its roots."
- `drop.leaves.next.off`: "That drop went through the tree. Now send one that dries off the leaves."
- `drop.leaves.done`: "Two ways back to the sky! One dried off the leaves, and one went through the tree. Tap the leaf when you're all done."

None of these says the tree drinks rain through its leaves, that rain on leaves goes inside the tree, how much rain leaves catch, that caught rain is wasted or lost, that trees stop rain or keep the ground dry, or that drying off a leaf is the same as the tree letting water out. The vapour is always called invisible.

**Source check (opened 2026-12-09):**

- [Link, Unsworth and Marks 2004, The dynamics of rainfall interception by a seasonal temperate rainforest](https://research.fs.usda.gov/treesearch/24791) (USDA Forest Service, Pacific Northwest Research Station; abstract): in an old-growth Douglas-fir and western hemlock forest, net canopy interception was about 23% and 25% of the rain in two years. Most of that loss was canopy drying after storms (47%) and evaporation during rain (33%). This supports the dry-off move: rain held on the canopy goes back to the air by evaporation.
- [Gavazzi and others 2016, Canopy rainfall interception measured over ten years in a coastal plain loblolly pine plantation](https://research.fs.usda.gov/treesearch/53581) (USDA Forest Service; abstract): canopy interception averaged 12% of rain a year, ranging from 2% to 17%, and it is counted as part of the forest's evapotranspiration. Together with Link 2004, this shows the amount varies widely between forests and years, so the game names no amount.
- [Helvey 1964, Rainfall interception by hardwood forest litter in the southern Appalachians](https://research.fs.usda.gov/treesearch/3151) (USDA Forest Service; abstract): canopy interception loss is the rain evaporated from the canopy, measured as rainfall minus throughfall (water falling through the crowns) and stemflow (water running down stems). That supports both other leaf moves: some rain reaches the ground through the crowns (the drip), and what the canopy keeps is evaporated, not taken in.
- The USGS [evapotranspiration](https://www.usgs.gov/water-science-school/science/evapotranspiration-and-water-cycle) and [precipitation](https://www.usgs.gov/water-science-school/science/precipitation-and-water-cycle) pages were reopened (the evapotranspiration page read only in part); the parts read do not mention interception, and neither page is cited for it. The evapotranspiration page still supports level 6's roots-to-leaves claim. The [USGS Liu model abstract](https://www.usgs.gov/publications/evaluation-liu-model-predicting-rainfall-interception-forests-world-wide) names evaporation from wet canopy surfaces during rain but gives no amount; it is a pointer, not a claim source.
- Not claimed either way: whether leaves take in rain directly. There is no `leaves → tree` move and no line about it.

## Rule tests

1. Levels 1–6 offer no `leaves` card, place or leaf move over 300 seeds per level (the existing enumeration, extended). Level 6's tree moves are unchanged.
2. `LEAF_MOVES` holds exactly the three moves above; the gravity rule holds; there is no `leaves → tree` and no `cloud → tree` move at any level.
3. From every reachable level 7 place, in either half of the round, at least two cards are offered and a trip home of the needed kind is reachable (BFS).
4. On the second trip, no offered card brings the drop home the same kind as the first.
5. A drip trip counts as through the tree; a trip that is home by `dryoff` counts as off the leaves; staying never brings a trip home.
6. Following the hint from any (place, first kind) state reaches the finish in the BFS distance, then points at the leaf. Shortest total is five moves.
7. `canFinish7` is false after one trip or two trips of the same kind, true after one of each; a second Finish is ignored; misses stay 0.
8. Layout at level 7 for every view listed above.

## How-to, bands and registration

- **Bands:** school `{ min: 2, max: 7 }`, after level 6. Preschool and pre-K unchanged. `describeLevel`: "Rain on the leaves: one drop dries off the leaves, one goes through the tree".
- **How-to card**, scoped `{ from: 7, to: 7 }`. Step: "Send one drop from the cloud onto the leaves and back up, and one through the tree; rain on the leaves stays outside the tree." Finish: "Tap the leaf; it appears when both kinds of trip are home." Note: "How much rain leaves catch varies a lot between trees and storms, so the game names no amount. Rounds without hints mean she found both ways, not that she can explain them."
- **Ghost finger:** `autotouch()` follows the hint's route: the off-the-leaves trip, then the through-the-tree trip, then the leaf, so `fingerdemo` proves level 7.
- **Co-play:** one picks the cards, the other says whether the drop is on the outside of the tree or inside it. **Off-screen** (looking only): "After rain, look at the drops sitting on a leaf. Look again when the sun is out: where did they go?"
- **Nothing else changes:** no save fields, journal entry, sticker art or region.

## Check tier and build line

New level on an existing interaction, plus one new place's art and a layout change. Run typecheck, the rule tests above and the existing Drop's Journey tests, the how-to and barrel tests, and `node scripts/content-barrels.mjs` after the voice and how-to change. Then one filtered browser play of level 7 (a requested hint, the off-the-leaves trip, then a drip into the through-the-tree trip, then the leaf), one 390 × 844 upright screenshot mid-dry-off, and `fingerdemo` at level 7. Build only if shared files change.

The eleven new voice lines need rendered clips (`scripts/voice-clips`), or the clips test fails CI. A building session that may not run the local voice model leaves the PR draft for that one step and does not reword the lines to dodge it.

## Open decisions

Each has a default; none waits on the developer.

1. **A separate place or a state of the tree.** Default: a separate `leaves` place with its own ring, so the outside and inside of the tree are two targets and the model keeps them apart. Alternative, if the phone layout cannot fit a seventh ring: one tree ring whose stop records how the drop arrived, with the leaf moves offered only after `catch`.
2. **Drip into the tree trip.** Default: a drip trip counts as through the tree, since the water entered by the roots. Alternative: count only trips that rain on the hill, if a playtest shows the drip confuses which kind a trip was.
3. **Stemflow.** Default: not modelled; the drip stands for all rain that gets through to the ground. Alternative: a later rung where rain runs down the trunk, with its own source check.
