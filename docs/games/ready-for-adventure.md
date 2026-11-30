# Ready for Adventure

<!-- generated: from src/games/ready-for-adventure; edit the text below the end mark (npm run game-docs) -->

**ID:** `ready-for-adventure` · **Land:** Barnyard · **Ages:** toddler–school · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** planning, sequencing, prerequisites, everyday-life, revision

| Band | Levels, easiest first |
| --- | --- |
| toddler | 1 |
| preschool | 1–2 |
| pre-K | 2–3 |
| school | 4–5 |

| Level | Plays like |
| --- | --- |
| 1 | Pack the prop the card shows |
| 2 | Get one prop ready, then pack it |
| 3 | Get two props ready and packed, in any order |
| 4 | Pack, then repair the bag when the request changes |
| 5 | Get two props ready on one shared workbench, one at a time |

<!-- end generated -->

**Starts as:** get pretend parade props ready (ribbon on the pole, beater with the drum), pack them in the bag and watch the companion pull them in a parade

**Grows into:** level 1 packs the prop the card shows; level 2 makes a bare prop ready first; level 3 does two such jobs in any order; level 4 (school) packs for the card, taps Check, and then the card changes and the bag is repaired (take out what is not wanted, put in what is new) before a second Check; packing and unpacking are free, a Check that finds a difference is a miss; level 5 (school) gets the flag and the drum ready on one shared workbench, each needing two parts (ribbon and star, beater and strap) that only fit while that prop holds the bench, so one job is finished or parked before the other starts; a bare or wrong prop in the bag is a miss, two on one job light its next step and count a hint; tapping works as well as dragging

## Design notes

*After pretend parades and dress-up bags; [definition](../definitions/ready-for-adventure.md).* The companion is going to the island parade and a picture card shows what it wants to bring. On a broad bench lie the props, some not ready yet: a bare flagpole beside its ribbon, a drum beside its beater. She drags (or taps to lift, then taps the target) the ribbon onto the pole and it becomes a flag, then drags the finished prop into the bag; when the bag holds everything on the card it zips and the companion pulls a wagon across the screen using exactly what was packed (the flag waves, the drum booms a pentatonic beat, the bell rings; a tap skips to the end pose). Level 1, *Pack the flag*, has finished props only: pack the one the card shows (flag, drum or bell, against a ball or another finished prop, seeded). Level 2, *Make it ready*, starts the requested prop bare with its part loose on the bench (flag with ribbon or drum with beater): attach, then pack. Level 3, *Two useful jobs*, asks for both flag and drum, whose four actions (ribbon on, flag in, beater on, drum in) can happen in any of six valid orders, with a status rail that ticks as jobs finish.

Misses and hints: a bare prop or loose part into the bag, a part on the wrong prop (level 3) and the unshown prop at level 1 each count one miss and float back with a spoken reason; any other release, tapping the card, bag, a packed prop or the companion is free. Two misses on the same job glow that job's next action and count one hint (misses on different jobs never combine); Show a hint (pause sheet) glows the next action and counts one hint, and tapping a glowing object makes the companion do it, counting nothing. Packed is final at these levels. One shell sticker, with or without help; the how-to card says an assisted round is supported completion. Start again restarts the same bench.

Bands: toddler 1, preschool 1–2, pre-K 2–3, school 4–5 (level 3 left the school range when level 5 arrived, 2026-11-30). Home land Barnyard (Cozy Village at 12 games failed `village.test.ts` decor and Music Mountain failed `mountain.test.ts` at 7; Barnyard passed all scene tests); subject (region) Cozy Village. Known gaps (2026-10-23): no iPad or device speech check; whether a toddler prefers tap-select over dragging is unchecked.

**Level 5, One workbench** ([definition](../definitions/ready-for-adventure-5.md); `workbench.ts`, `bench-scene.ts`). Two props on a shelf, four parts in a tray, one workbench. A prop goes on the empty bench, its two parts go on it in either order, and it is packed; a half-built prop can go back to the shelf with its parts on to free the bench. An action strip under the card shows the four steps in two pairs: the pair of the prop on the bench is bright, the waiting pair dim, and a tap on a step says it or why it waits ("The star waits: {pet}'s drum is on the workbench."). Trying the busy bench, or a part on its own prop while that prop is on the shelf, is a **bench nudge**: it floats home, says what is in the way, and never counts or glows. A part on the other prop, a loose part into the bag and an unready prop into the bag each count one miss on that part's or prop's job; two on one job light its next step and count a hint, and a tap on the lit thing lets the companion do it (parking the other prop first when the lit one needs the bench). There is no Check, because the bag can never hold anything wrong. Following the hint from the start takes eight actions, and any of the eight shortest plans (either prop first, each prop's parts in either order) is accepted. The star and the strap are drawn only at level 5; levels 1–4 draw the flag and the drum as before. Every new voice line carries the `{pet}` slot (for example "Put {pet}'s flag on the workbench first."), so none needs a rendered clip.
