# Life Story Lab

<!-- generated: from src/games/life-story-lab; edit the text below the end mark (npm run game-docs) -->

**ID:** `life-story-lab` · **Land:** Rainbow Meadow · **Ages:** toddler–pre-K · **Challenge:** noticing · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** science, observation, living things, change over time

| Band | Levels, easiest first |
| --- | --- |
| toddler | 1 |
| preschool | 1–2 |
| pre-K | 2 |

| Level | Plays like |
| --- | --- |
| 1 | Watch it change: slide the ribbon through a butterfly’s life |
| 2 | Snapshot strip: stop at each stage and take its picture |

<!-- end generated -->

**Starts as:** slide a big time ribbon under a milkweed and watch one butterfly's life play out: an egg, a caterpillar that grows and sheds its skin, a chrysalis and a butterfly opening its wings. Each new stage is named once; nothing can be wrong.

**Grows into:** level 2 *Snapshot strip* (a camera snaps the current stage into one of four slots), then level 3 *What changed?*, which compares two snapshots, and the school band; see the [definition](../definitions/life-story-lab.md)).

## Design notes

- **Built:** levels 1–2 from the [definition](../definitions/life-story-lab.md): toddler {1,1}, preschool {1,2}, prek {2,2}; no school band yet. Upright-ready, ghost finger, place picture (a milkweed with chrysalis and butterfly) in `src/art/place-objects/meadow.ts`.
- **Level 1 *Watch it change*:** sliding the handle (or tapping the ribbon, which glides it) plays the life to that point. Each stage is named once on first arrival; sliding back says "Looking back" once per round and never animates un-hatching. A basket appears at the butterfly and ends the round.
- **Level 2 *Snapshot strip*:** the camera snaps the current stage into its slot across the top; a re-snap replaces the picture; the round ends when all four slots are filled.
- **Misses and hints:** no misses. A hint glides the handle to the next stage (and glows the camera at level 2), one hint per stage at most.
- **Speech:** `life.*` lines are unrendered, so they play as device speech. The moult line reads "It grew bigger and shed its skin." to match the opened source.
- **Source check not run:** the definition's source check was not run in the build session, so art and speech keep its defaults: no chewing animation, a plain green chrysalis without gold dots, no legs, no day counts. Level 3's build should run the check first.
- **Next:** level 3 *What changed?* plus the school band {3,3} and prek {2,3} is a queued READY line.
