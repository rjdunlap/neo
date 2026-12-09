# Toy Drawer

<!-- generated: from src/games/toy-drawer; edit the text below the end mark (npm run game-docs) -->

**ID:** `toy-drawer` · **Land:** Cozy Village · **Ages:** preschool–school · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** spatial-reasoning, area

| Band | Levels, easiest first |
| --- | --- |
| preschool | 1–2 |
| pre-K | 1–3 |
| school | 2–7 |

| Level | Plays like |
| --- | --- |
| 1 | A roomy 4 × 3 drawer, three toys: put each one somewhere it fits |
| 2 | A snug drawer, four or five toys: moving one makes room for another |
| 3 | The Turn button: a toy has to be turned to fit |
| 4 | Toys already in the drawer, one waiting: take one out and move it to make room |
| 5 | An odd-shaped drawer: a built-in box or wall, fit the toys around it |
| 6 | A rain boot shaped like an L: turn it and tuck a toy into its corner |
| 7 | A pair of rain boots: two corners to fill, and a boot can tuck into the other's corner |

<!-- end generated -->

**Starts as:** a pretend toy drawer is open and a tray of toys waits beside it (a long train, a big bear, a little ball): she drags each toy in, moves them around to make room, and taps the green check to close the drawer, learning that things of different sizes share a limited space.

**Grows into:** levels 1–3: a roomy 4 × 3 drawer with three toys and spare cells; a snug drawer (4 × 3 or 5 × 3) with four or five toys where the first toy placed can block a later one; then the Turn button, where at least one toy cannot fit unturned in any packing. Level 4, school only: three toys are already in a 4 × 3 or 4 × 4 drawer and the fourth waits in the tray with no place (turned or not), so she takes one out, moves it and fits the newcomer; the hand names the toy to take out, and Start over returns to the opening arrangement (nothing is ever counted as a miss). Level 5, *An odd-shaped drawer* (school top, [definition](../definitions/toy-drawer.md#level-5-an-odd-shaped-drawer-school)): one of five drawers with a built-in cubby, divider or post that takes two or four cells and never moves, and the toys fit around it with one or two cells spare; Turn is there, and only the L-shaped sock box forces a turn. Level 6, *A toy with a corner* (school, [definition](../definitions/toy-drawer.md#level-6-a-toy-with-a-corner-school)): a rain boot shaped like an L, with four ways to face, in one of five plain drawers with one cell spare, where another toy must tuck into the boot's corner in every packing; in two of them something must turn. Level 7, *A pair of boots* (school top, [definition](../definitions/toy-drawer.md#level-7-a-pair-of-boots-school)): the rain boot and its mirrored partner in one of five snug drawers with one cell spare, both corners filled in every packing; in the two three-toy drawers one boot always tucks into the other boot's corner.

## Design notes

*Levels 1–7 · [definition](../definitions/toy-drawer.md) · routines and self-care study follow-up.* There is no single right layout: every arrangement that keeps the toys inside the drawer without overlapping is accepted, and spare cells are expected. `logic.ts` holds the rules (cells, toys as rectangles or, for the boot, the cells in `TOY_CELLS`, `legal`, `turnToy`, an exhaustive backtracking `solve` that keeps as many current placements as it can, and `nextHint`); every authored case is proved solvable by the tests, and every level 3 case is proved unsolvable unturned.

**Misses and help.** Nothing is ever a miss: a toy that will not fit slides back with a gentle boing and the full cells flash, and Close drawer pressed early is a spoken nudge. The yellow hand shows a ghost where a toy fits when the layout can still be finished, or pulses the placed toy to take out when the layout blocks completion, never a ghost on a place that cannot be finished. Help counts once per round, however often it is asked for: the hand shows itself after two bounced drops of one toy at level 1 and three at later levels. One sticker per round, with or without help; nothing is saved.

**Input.** Drag a toy in (a green footprint shows the nearest legal place within one cell), or tap the toy and then tap the drawer. A toy comes out by dragging it to the tray or tapping it and then tapping the tray. Turn (levels 3–7) turns the toy picked up last, in the tray or in the drawer (it keeps its top-left cell, shifts by one cell if it must, and is refused gently if it cannot); Undo reverses any number of moves and Start over empties the drawer (at level 4 it returns to the opening arrangement; at level 5 the built-in part stays).

**Sizes.** The drawer's cells are 120 units, never shrunk. Toys waiting in the tray are drawn smaller (60 units a cell sideways, 70 upright) so a five-toy set fits the narrow sideways tray, but each keeps a touch area of at least 100 units and grows to full size when picked up; the layout test packs every case with every toy turned or not on the upright phone views and the sideways ones. Upright-ready.

**The built-in part (level 5).** A puzzle's `blocked` cells seed `covered()` in `logic.ts`, so placing, snapping, turning, solving and hints all avoid the fixture through one path, and `spareCells` leaves it out. It is drawn in `art.ts` as part of the drawer (darker wood, an inset lid and a knob, one piece across its cells) and has no hit area. A toy dropped where it cannot fit flashes the fixture's cells with any full ones. The rule tests enumerate every legal arrangement of each case: the packing counts match the definition (13, 32, 20, 64, 158), and repeated hints from every arrangement finish without a ghost over the fixture. Not established: whether a school-age player reads the fixture as furniture.

**The rain boot (level 6).** The boot's `TOY_SIZE` is its 2 × 3 bounding box, so tray slots, anchors and turning art work as for every toy; `TOY_CELLS` gives its four cells, and `footprint`, the cell counts (`cellCount`) and `turnChoices` (each distinct turn of the four, so the solver and hints try all of the boot's) start from them. It only turns, never flips. In the drawer and while carried its hit area, selection ring and hint pulse follow its cells through `outlinePoints`, so a tap on the toy in its corner reaches that toy (the browser suite checks this); in the tray its slot stays the hit area. The rule tests count every packing against the definition (10, 84, 40, 96, 40), check that every packing uses the corner and every turn appears, and run repeated hints from every legal arrangement to a full packing. Not established: whether a school-age player sees the corner as room.

**The pair of boots (level 7).** `pairBoot` is a data-only kind: the boot's mirror in `TOY_CELLS` (foot on the other side), drawn in the same teal with its cuff, pull loop and toe mirrored in `art.ts`. Turning never flips, so its four turns differ from all of the boot's. The instruction is `toy-drawer.pair` when a drawer holds two toys with `TOY_CELLS`. The rule tests count every packing against the definition (8, 8, 128, 52, 52), check every turn of both boots, that neither corner is ever left wholly empty (0 packings with either boot solid), that the two three-toy drawers always tuck one boot into the other, and run repeated hints from every legal arrangement to a full packing. The browser suite (`TOY_LEVELS=7` runs only this level) tucks one boot into the other and checks a tap on the inner boot's cell selects the inner boot. Not established: whether a school-age player sees that a boot can fill the other's corner.
