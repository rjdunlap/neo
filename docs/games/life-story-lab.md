# Life Story Lab

<!-- generated: from src/games/life-story-lab; edit the text below the end mark (npm run game-docs) -->

**ID:** `life-story-lab` · **Land:** Rainbow Meadow · **Ages:** toddler–school · **Challenge:** noticing · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** science, observation, living things, change over time

| Band | Levels, easiest first |
| --- | --- |
| toddler | 1 |
| preschool | 1–2 |
| pre-K | 2–3 |
| school | 3–4 |

| Level | Plays like |
| --- | --- |
| 1 | Watch it change: slide the ribbon through a butterfly’s life |
| 2 | Snapshot strip: stop at each stage and take its picture |
| 3 | What changed? Two snapshots side by side: tap what is new |
| 4 | Two kinds of growing: watch a grasshopper and compare its three stages with a butterfly’s |

<!-- end generated -->

**Starts as:** slide a big time ribbon under a milkweed and watch one butterfly's life play out: an egg, a caterpillar that grows and sheds its skin, a chrysalis and a butterfly opening its wings. Each new stage is named once; nothing can be wrong.

**Grows into:** level 2 *Snapshot strip* (a camera snaps the current stage into one of four slots), then level 3 *What changed?*, which sets two snapshots side by side to tap what changed, at pre-K and school; then level 4 *Two kinds of growing* at school, a grasshopper's three stages compared with the butterfly's four; see the [definition](../definitions/life-story-lab.md) and [level 4's](../definitions/life-story-lab-4.md).

## Design notes

- **Built:** levels 1–3 from the [definition](../definitions/life-story-lab.md): toddler {1,1}, preschool {1,2}, prek {2,3}, school {3,3}. Upright-ready, ghost finger, place picture (a milkweed with chrysalis and butterfly) in `src/art/place-objects/meadow.ts`.
- **Level 1 *Watch it change*:** sliding the handle (or tapping the ribbon, which glides it) plays the life to that point. Each stage is named once on first arrival; sliding back says "Looking back" once per round and never animates un-hatching. A basket appears at the butterfly and ends the round.
- **Level 2 *Snapshot strip*:** the camera snaps the current stage into its slot across the top; a re-snap replaces the picture; the round ends when all four slots are filled.
- **Level 3 *What changed?*:** two snapshots, side by side in landscape and stacked upright, above a smaller live scene; the ribbon stays to look again. Two pairs a round: caterpillar → butterfly first (wings, a whole new shape), then egg → caterpillar (bigger, a head) or caterpillar → chrysalis (it stays still, a new shape) by the seeded pick. Each change has the same box on both pictures (`CASES` in `logic.ts`), so a tap on either picture lights both; only true changes are targets, and legs and feelers never are. A pair settles at two lit changes. The question names the later picture ("What is new on the caterpillar?"), two lines the definition's one butterfly line did not cover.
- **Level 4 *Two kinds of growing* (school):** its own scene (`hopper.ts` rules, `hopper-game.ts`, `hopper-art.ts`). A meadow grasshopper on the same ribbon in three stages (eggs hidden in the soil, shown in a magnifying ring; a wingless nymph that grows and leaves two pale shed skins; a winged adult), snapped into three slots. Then nymph → adult side by side: the wings (raised above the adult's back in the snapshot so they have their own box) and the size; the body keeps its shape. Last, the monarch's four cards above the grasshopper's three: tap the chrysalis (only the butterfly makes one), then the young insect already shaped like its grown-up (the nymph). Other cards wobble and bring a spoken nudge; two in a row say "Look closely at both rows". The rows phase drops the live ribbon so every card stays 156 × 140.
- **Misses and hints:** no misses at any level. At levels 1–2 a hint glides the handle to the next stage (and glows the camera at level 2), one hint per stage at most. At level 3 the eye button (Show me) and the pause sheet's hint light one unfound change and count one hint per pair at most; two taps in a row on nothing that changed say "Look closely at the two pictures" for free. At level 4 the ribbon's hint works as at level 2, and Show me (or the pause sheet's hint) lights one change on the pair (one hint) and settles each row question (one hint each).
- **Speech:** `life.*` lines are unrendered, so they play as device speech. The moult line reads "It grew bigger and shed its skin." to match the opened source.
- **Source check:** run in level 3's build (2026-12-02; the [definition](../definitions/life-story-lab.md#sources-and-species-content) lists the pages). It confirmed milkweed feeding, five instars, the green chrysalis with gold spots, wing pumping and drying, nectar and about 30 days egg to adult; the art and speech still keep the earlier defaults (no chewing, plain green chrysalis, no legs, no day count) until a later slice adds them.
