# Little Helpers

<!-- generated: from src/games/little-helpers; edit the text below the end mark (npm run game-docs) -->

**ID:** `little-helpers` · **Land:** Counting Cove · **Ages:** lap–school · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** counting, one-to-one, number-sense, adding

| Band | Levels, easiest first |
| --- | --- |
| lap | 1–2 |
| toddler | 1, 2, 9 |
| preschool | 2, 9, 3, 4 |
| pre-K | 3–7 |
| school | 5–8 |

| Level | Plays like |
| --- | --- |
| 1 | Tap a fruit and a helper carries it home |
| 2 | Send one or two helpers (rings fill as they arrive); it lifts when there are enough |
| 3 | Send exactly 2 to 4 helpers, then blow the whistle (rings) |
| 4 | Send exactly the number shown, then blow the whistle |
| 5 | Some are already helping: how many more? |
| 6 | Equal groups: a bunch where every fruit needs the same team (2 twos, 3 twos, 2 threes) |
| 7 | Everyone helps: split the crowd between two fruits, then blow the whistle |
| 8 | Strong helpers: a big helper counts two; send any mix that makes the need |
| 9 | Whistle when it's full: fill every ring, then blow the whistle |

<!-- end generated -->

On upright phones the layout is a pure `layout.ts` (`helpersLayout`, `crowdHome`, `carryPitch`): the crowd stands in two rows hung up from the bottom edge (four at a 110 pitch above, level 8's big three at 130 below, 124-wide circles), the fruit centred above them at height - 430 with the ring badge and whistle 300 above it, and the destination at the bottom right, leaving sky at the top of a tall phone. Single-fruit carriers queue at a 100 pitch (was 58/66, with 100-unit taps; strong carriers' pitch shrinks to 104 so seven fit 768); team carriers keep their 50 step, since tapping a carried helper recalls it and recall taps overlap as before. The sideways plan is unchanged and pinned by `upright.test.ts`, which covers all nine levels, three seeds and five views.

**Starts as:** tap a fruit and a helper carries it home

**Grows into:** send enough helpers to lift it (rings fill as they arrive), exactly the number shown, "how many more?", a whistle when it is full, then equal groups she builds (tap a fruit to send each helper to its team), sharing a crowd between two fruits and strong helpers who count two

## Design notes

**Pet lesson at level 5 (2026-12-03, [pet lessons](../definitions/pet-lessons.md)).** The round's first fruit opens with the pet counting on from the helpers already holding on: they bob together, it sends the rest one by one as the count goes on ("4, 5"), says how many more that was, and the helpers walk back. School also sees the sum on a pill above the badge (3 + 2 = 5) and the pet sends the first helper before she finishes. Show me how replays it on the waiting fruit after her helpers walk back. A short whistle at 5 is a see-why: the holders bob, each empty ring is ringed as the pet counts on, and it names the gap (replacing `helpers.more.short`). Lines are `helperslesson.*`, device speech until rendered.

**Pet lessons at levels 6 and 8 (2026-12-05).** Level 6 opens with the pet sending a team of the same size to each fruit of the bunch; arrivals keep quiet and each finished team bobs as the count goes up by its size ("2, 4, 6"); school sees 2 + 2 + 2 = 6 and the pet sends the first team before she finishes. A wrong whistle at 6 rings each team's places in turn while counting by the team size, then says too heavy or too many. Level 8 (school) mixes at least one big and one little helper (`lessonMix`) to make the need, writes 2 + 2 + 1 = 5, and sends the first big helper before she finishes.

*lap–school (lap plays levels 1–2) · after Pikmin.* Tap a fruit (or pumpkin, watermelon, acorn, pinecone, blueberries, a toy boat) and a helper runs to carry it home; bigger things need more helpers, shown by a badge of hollow rings that fill as each helper arrives (at 4 and 5 a numeral sits over the rings; extras show as orange rings outside the frame). Each round is seeded into an orchard (basket), a beach (rowing boat) or the woods (bucket), and the same thing does not come twice running where the place has another. Needs never fall into a plain 1, 2, 1, 2 swap. Later levels wait for a whistle so the child sends exactly enough: too few cannot lift, extras walk back. The level before equal groups asks how many more are needed when some are already helping: the empty rings are the gap, and a short whistle says it ("3 are here. It needs 5. 2 more!"). **Level 9 *Whistle when it's full*** (toddler after 2, preschool after 2) is the gentlest whistle: four things needing 1–3, the whistle wiggles when every ring is full; an early whistle strains and blinks the empty rings, and a helper sent past full bounces off and walks back, all with no miss or hint. Level 6 (equal groups she builds): a bunch of two or three same-size fruits that each need the same team of two or three (2×2, 3×2, 2×3, each once before any repeats). She taps a fruit to send the next helper to that fruit's team (the nearest fruit to the tap); a full team hops and the pet says it is full (not a miss). The whistle lifts when every team is exactly the asked size; a short team strains. Badge rings fill per team. A wrong whistle counts by the team size ("2, 4, 6"), and each lift ends with "3 groups of 2 make 6". **Level 7 *Everyone helps*** (pre-K 3–7 and school): a crowd of 4–7 is split between two fruits with different needs (each total can be split in more than one way; four rounds alternate two totals), and the crowd is exactly the total, with extra helpers hidden. A wrong whistle makes a short team strain and an over-full team's extras walk back, and counts a miss; two misses ring both teams' places (one hint). Praise says the parts ("2 and 3 make 5"). **Level 8 *Strong helpers*** (school 5–8): a fruit needs 4–8; the crew is four small helpers and three big ones, and a big helper counts two (a "2" on its tummy). She taps the helper she wants, or the fruit for the nearest; any exact mix lifts, and the spoken count is the running power. A hint rings a valid mix and the helpers to send. Extras are trimmed. Pumpkin and watermelon now need 4–8. Windows: pre-K 3–7, school 5–8. Device speech and whether a child reads the team rings are unjudged. **Every touch answers.** At level 1 a touch anywhere (not only the fruit) sends a helper. While a fruit is dropping, lifting or being praised, any touch makes the nearest helper hop and squeak; at levels 2–6 a tap on the sky or grass makes the nearest waiting helper wave and chirp, and a tap on a waiting helper that cannot be sent home hops it. With no helpers left, a fruit tap makes the crowd shrug and the pet says "Everyone is busy helping!" (no boing, no miss). A whistle with nobody sent is a nudge ("Send some helpers first! Tap the fruit."), not a miss; from level 3 only a whistle with the wrong number counts. Every fruit of a bunch goes into the basket. Whether a small child notices the hop and wave is unjudged.
