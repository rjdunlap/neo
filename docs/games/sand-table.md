# Sand Table

<!-- generated: from src/games/sand-table; edit the text below the end mark (npm run game-docs) -->

**ID:** `sand-table` · **Land:** Rainbow Meadow · **Ages:** lap–school · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** cause-and-effect, spatial, materials, making

| Band | Levels, easiest first |
| --- | --- |
| lap | 1 |
| toddler | 1–2 |
| preschool | 2–3 |
| pre-K | 3 |
| school | 3, 4, 5, 7, 6 |

| Level | Plays like |
| --- | --- |
| 1 | Pour and scoop one sand heap |
| 2 | Build or lower two hills |
| 3 | Shape a landscape and show it |
| 4 | Watch the breeze and find where the sand landed |
| 5 | Blow the hill bare, then with a grass mat, and compare |
| 6 | Place two pieces to keep the path clear and build a dune |
| 7 | Blow the hill bare, then with a grass mat, and spot one fewer |

<!-- end generated -->

**Starts as:** tap the tray to pour dry sand into a heap, tap a scoop paddle to lift some back into the bucket, then plant the flag (at lap a touch anywhere pours and eight pours finish the round); level 2 adds a second bay, level 3 a pail for spills and a landscape to Show

**Grows into:** level 1 one heap, level 2 two hills, level 3 three bays from a seeded start with a pictured invitation (any landscape is finished: no misses, no hints); level 4 a breeze puff and a pad question, the game's first right answer, with real misses and hints; level 5 a fair test, the same hill blown bare and then with one grass mat, and which run blew fewer; level 6 two of four pieces (grass mats and sand fences) placed and tested against two goals, a clear path and a dune at the flag; level 7 level 5's fair test with a crest mat that blows just one fewer grain (two against three), read by matching the grains one to one

## Design notes

Level 5 *Same breeze, one change* (built 2026-11-29, PR #2522) follows the [definition](../definitions/sand-table-5-6.md): school {3,5}; level 4's six setups. She taps Breeze for the plain run (each hop drops a tinted twin into the plain cup, beside where the bucket hung, on the upwind side), the tray smooths back to the same hill, and two mat cards come up under it (the top mat and the lee mat, card order by seed). A laid mat lies on the tray and its columns stop shimmering; Breeze waits until one lies there. The mat run fills the mat cup (downwind), then three cup pads ask which blew fewer: the top mat blows one grain (the mat cup), the lee mat blows the same three (same). After a mat run, **the other mat** is a round button in the flag's place (the cards' paddles now hold the pads), a free retry from the authored hill with the mat cup emptied; Replay replays the latest mat run. A wrong pad is one miss with its line, a glow after two; Show a hint runs the experiment for free (Breeze, then the top mat), then counts each cup aloud with the shared `count` line (one hint), then the glow (once). The grass mat is an invented toy rule (it stops all lifting; real grass slows blowing sand). Level 5's lines each carry her name or the pet's, so they stay on device speech (no rendered clips yet).

Level 7 *Just one fewer* (built 2026-12-10, PR #3131) follows its [definition](../definitions/sand-table-7.md): school `{ min: 3, max: 7, order: [3, 4, 5, 7, 6] }`, so it comes after level 5 and before level 6's two-goal design. It is level 5's round on the same six setups with a plan flag `close`: the two cards are a **crest mat** (the top column and the one just past it, in the shelter, so only the top grain stays and the mat cup gets two against the plain cup's three) and level 5's lee mat (a tie). The crest mat sits in `FairTest.top`, so the ghost finger and the lay hint use it. A wrong Same after the crest run says "the mat cup has one fewer"; the crest finish says "just one fewer". Show a hint after the mat run **matches** instead of counting: one grain lights in each cup at a time with a dotted arc joining them, then the plain cup's leftover grain pulses under a ring and the pet asks which cup has fewer (after a tie: every grain has a partner). Its five new lines carry her name, so they stay on device speech, like level 5's.

Level 6 *Keep a path, build a dune* (built 2026-11-30, PR #2532) follows the same [definition](../definitions/sand-table-5-6.md): school {3,6}; the hill on the left with the breeze from either wall. Stepping stones mark the path against the downwind wall, a small flag and its dashed line mark the dune at column 6, and four spot pads under the tray's quarters place a piece at their spot (two grass mats upwind, a fence at the flag and a fence before the path), each with an arrow up to it. A third piece is refused with a tick and "Two pieces. Take one off to move it." Test breeze (in the flag's place) plays two puffs back to back from the authored hill; the result holds a moment, then the tray smooths back with the pieces kept, and Replay replays the latest test. Only C + D and B + D meet both goals. The first failed test of each distinct two-piece plan is one miss with the trace's line; tests with fewer pieces and repeats are free; the second miss lights the pads of the piece to take off and the piece to place. Show a hint: before a failed test, Test breeze (or, with an untested pair placed, a wiggle of Test breeze, since running it would be the Check); then the replay with the dotted path of the grain that broke the path (one hint); then the swap toward the nearest success, really made (counted with the glow, once). The fences and grass are invented toy rules.

Level 4 *Where did it go?* (built 2026-11-10, E4) follows the [E3 definition](../definitions/sand-table-sediment.md): school {3,4}; one breeze puff from a seeded side over one of three authored hills (six setups) hops the top grains over the crest; the old outline stays, grains landed in the lee settle by the built rule, and she taps the answer pad under the bay that gained. Replay re-runs the puff; Show a hint is the breeze (free), then a dotted hop path (counts one hint), then a glow behind the right pad (counts once); a glow also appears after two misses; the round finishes with the real misses and hints. Pads ignore taps (a tick) while grains move. The transport is an invented toy rule checked against the Geological Society and HiRISE dune pages.

*After sand trays and sandboxes; [definition](../definitions/sand-table.md).* A warm tray of dry sand sits under a bucket. Tap the tray and a shower of grains pours down, lands and slides into a heap; tap a scoop paddle and a scoopful lifts back into the bucket and the heap slumps. The grains follow an invented toy rule, not measured sand, and the how-to card says so. Any landscape is a finished one: planting the flag (level 3: **Show**, when the pet walks the landscape) ends the round with 0 misses and 0 hints, and nothing is kept. Pouring into an empty bucket or past the rim is never a miss; at level 3 spilled grains collect in the pail and can be tipped back. Show a hint (the pause sheet) is a real demonstration action that counts nothing, and Start again restarts the round. Home is Rainbow Meadow (Bubble Beach and Treehouse failed their scene decor tests).

**Levels.** Level 1 *Make a mound* (lap, toddler): one bay. At lap only (built 2026-11-13, PR #1609) it is a touch-anywhere version: a full-screen layer under the tray means a touch on the sky, the bucket or the wooden frame pours onto the one heap as the tray does, the scoop paddle and the flag are not shown, and the round finishes by itself 0.9 s after the eighth pour (`LAP_POURS = 8`; twelve pours would empty the bucket, so it never runs dry and the pail never comes up). The first heap is still greeted, and the lap instruction is "Tap anywhere to pour the sand!" (no rendered clip yet; device speech). Start again keeps the pours already made. The ghost finger taps the bucket, the sky and the sand in turn. Toddler's level 1 is unchanged. Level 2 *Two little hills* (toddler, preschool): two bays. Level 3 *A landscape to show* (preschool, pre-K): three bays and the pail, from a seeded start and a pictured invitation. Level 4 *Where did it go?* (school): a breeze moves sand, and she picks the bay that gained. Level 5 *Same breeze, one change* (school): a grass mat and a fair test. Level 6 *Keep a path, build a dune* (school): two pieces placed and tested against two goals. Level 7 *Just one fewer* (school, played between 5 and 6): the fair test with cups one grain apart.
