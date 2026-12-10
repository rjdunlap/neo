# Draw a Ramp

<!-- generated: from src/games/draw-a-ramp; edit the text below the end mark (npm run game-docs) -->

**ID:** `draw-a-ramp` · **Land:** Tinker Lab · **Ages:** preschool–school · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** cause-and-effect, prediction, planning, revision

| Band | Levels, easiest first |
| --- | --- |
| preschool | 1–2 |
| pre-K | 1–3 |
| school | 2–5 |

| Level | Plays like |
| --- | --- |
| 1 | Bridge the gap: draw one sloped ramp that rolls the marble to the star balloon |
| 2 | Over the block: draw one or two ramps that carry the marble over a wooden block to the balloon |
| 3 | Turn it around: send the marble past a shelf, then bank it back under the shelf to the balloon |
| 4 | Two marbles: one set of ramps that rolls an orange marble and a blue marble, one after the other, each to its own balloon |
| 5 | Up and over: dive into the pit and climb back up to the balloon on its post |

<!-- end generated -->

**Starts as:** draw a rainbow ramp with a finger, tap Go, and a marble rolls down it to pop a star balloon

**Grows into:** levels 1–3: one ramp across a gap, one or two ramps over a wooden block, then a ramp past a shelf and a second ramp that banks the marble back underneath it; at school, level 4 rolls an orange and a blue marble, one after the other, over one set of ramps to their own crossed balloons, and level 5 dives into a wooden pit and climbs back up to a balloon on a post

## Design notes

*After Physics Playground, Crayon Physics and Line Rider; Tinker Lab; levels 1–3 built ([definition](../definitions/draw-a-ramp.md)), levels 4–5 from the [deep dive](../deep-dives/draw-a-ramp.md).* A marble waits above a shelf, a star balloon floats across a meadow board, and she drags a line on the board to draw a ramp, then taps Go. A missed run is a free experiment: it leaves a faint dotted trail, the marble hops back to the chute, and the guide says where it went wrong. After two missed runs, or on Hint, a pulsing dashed ramp shows one that works (counted as one hint per puzzle). Nothing is a miss and one sticker follows both puzzles.

The rules are in `logic.ts`: a handwritten fixed-step (1/240 s) circle-against-capsule solver, with no physics library, serves both her ramps and the fixed wooden pieces. Each level has three authored layouts (at level 1 the balloon middling, high and near, or low and far; at level 2 the block in the middle, near the shelf or near the balloon; at level 3 the shelf on the left with the balloon under it, the shelf on the right half, or a high shelf with the balloon tucked under its far end by the wall); a round picks one layout and plays it and its mirror image, in an order the seed picks, so a replay is usually a new board. Reference ramps were found by a grid search and every layout and its mirror is tested to still pop the balloon when either end moves 15 units; strokes are thinned to one point every 20 units and clipped around the chute and balloon so she cannot wall either in. Undo and Clear cancel a roll without penalty; at level 1 a new stroke replaces the old one (Undo brings it back) so there is never a silent stroke limit.

Level 4, *Two marbles*, puts an orange marble on a shelf top-left and a blue one top-right, their colour-ringed balloons crossed with a low post between them; one set of up to three ramps has to carry both. Go rolls the orange marble, then the blue one, so they never meet (the solver has no marble-to-marble contact). A balloon one marble pops stays popped until she changes the ramps, a missed marble's trail is drawn in its own colour and the guide names it, and Hint shows the ramp of a marble that still misses. The one crossed layout and its mirror came from a grid search and pass the ±15 filter.

Level 5, *Up and over*, places one shelf top-left, a deep V wooden pit across the middle of the floor and the balloon on a post on the right at least 60 units below the start (three layouts and their mirrors). Up to two strokes carry the marble down into the dip and back up to the balloon; `simulate` caps speed after a contact so collision push-out never adds energy above the start, and a run that falls short on the way up and settles (or keeps rocking in a dip) plays `too-high`.

The board is a fixed 720 × 540 box that is never scaled, so it lays out the same sideways and upright (`rampLayout`); the Go, Undo, Clear and Hint buttons are 100+ units. The ghost finger draws the next reference ramp, then presses Go.
