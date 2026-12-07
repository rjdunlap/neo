# Gear Garden

<!-- generated: from src/games/gear-garden; edit the text below the end mark (npm run game-docs) -->

**ID:** `gear-garden` · **Land:** Painted Canyon · **Ages:** lap–school · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** cause-and-effect, simple-machines, gears, direction

| Band | Levels, easiest first |
| --- | --- |
| lap | 1 |
| toddler | 1 |
| preschool | 1–2 |
| pre-K | 2–4 |
| school | 3–4 |

| Level | Plays like |
| --- | --- |
| 1 | Turn a flower: tap two gears until the flower blooms |
| 2 | Bridge the gap: put the missing gear in, then turn |
| 3 | Two machines: pick one, mend it and see which way the flower turns |
| 4 | Turn this way: mend a machine and turn the flower the way its arrow asks |

<!-- end generated -->

**Starts as:** tap a machine of equal gears to spin a flower, drop the loose gear into a gap, then choose one of two broken machines, mend it and turn it, hearing whether the last flower turns the same way or the other way

**Grows into:** level 1 tap the machine to turn three flowers (two gears each); level 2 a gap to bridge; level 3 two machines of three or four gears, where three keep the handle's direction and four reverse it; level 4 the same pair with a purple sign under the flower asking which way, so she mends either machine and picks the control (the machine or the round arrow) that turns the flower that way; a Turn-back button, no misses, one gentle hint per machine; taps or drags, in Painted Canyon

## Design notes

*After gear toys and the researched [machines-and-tools ladder](../deep-dives/subjects/machines-tools.md#gear-garden-first-games-proposed-ladder); [definition](../definitions/gear-garden.md).* A handle turns a row of equal gears and a flower at the far end. Level 1 *Turn a flower* (two gears, three flowers): a tap on the machine, or on the garden anywhere around it, spins every gear and the flower blooms; a touch while a flower blooms or during the finale rings a bell and puffs stars and counts nothing. Level 2 *Bridge the gap*: one gear is loose in a tray; she drops it into the gap (a short drop glides home) and the machine turns. Level 3 *Two machines*: two broken machines of three or four gears, she opens one, mends it and turns it, and hears whether the last flower turns the same way as the handle (three gears) or the other way (four). A Turn-back button reverses any machine at every level. Code-drawn art, a Kokoro clip for the title "Gear garden!" and no real-world words yet (bikes and clocks wait on the mechanism reviewer; levels 4-5 are the study's slice 5).

Misses: always 0, since turning a broken machine, a drop off the gap, pulling a gear out and opening the other machine are experiments. Help is at most one hint per machine (at level 1 Show a hint turns the handle and counts no hint): Show a hint, then the gap's glow after two still trials, then the gear going in by itself after two more; the round then finishes normally. Bands: lap 1, toddler 1, preschool 1-2, pre-K 2-3, school 3. Region `tinker-lab` (the subject), but the home land is Painted Canyon, since Tinker Lab is full at 14 games. A resize in the middle of a turn, hint or bloom waits for it; the gear is locked while it flies in. A ghost-finger bot plays levels 1 and 3. Co-play: ask which way the last flower will turn before the turn. Off-screen: line up chairs or cups and pass a clap along, asking whether the last one faces the same way.

**What the guide repeats.** At level 3 the first pick of each pair of machines makes "A gear is missing. Put it in the gap, then turn!" an instruction (`ctx.instruct`), so the guide repeats it and the caption keeps it instead of "Pick a machine to fix!" while the opened machine waits for its gear; switching to the other machine keeps it.

**Turn this way (level 4; [definition](../definitions/gear-garden.md#level-4-turn-this-way)).** Each of three cases asks for a direction with a still purple arrow on a signpost under the flower, shown on the choice panels too; the blue arrow after a connected turn shows where the flower really went. The first case is authored (clockwise, the three-gear panel first, the four-gear gap second); the second asks anticlockwise and the third is seeded, as are panel order, tilt, mirror and gap position. After mending, either machine can answer either sign: for a clockwise sign three gears take the machine face and four take the round arrow, reversed for anticlockwise (`controlFor`). Only matching quarter turns grow the bloom. A connected turn the other way is a free try with "The flower went this way. Try the other turn arrow" (once per machine); each one is its own trial (`GearTally.opposite`), so two of them glow the control that reaches the sign and two more turn it once by itself, all within the one counted hint per case. Show a hint follows the same order as before: wiggle both panels, place the gear, then turn with the right control. The new lines use the `gearway` prefix, which has no rendered clips yet, so device speech says them until a voice batch adds it. Level 5, *Big and small*, is still to build; school plays 3–4 until it lands.

**Pet lesson (level 3; [pet lessons](../definitions/pet-lessons.md)).** Level 3 is where the flower's way first depends on the gears, so its first round opens with her pet turning whole machines of its own (no gap; `GEAR_LESSON` and `lessonSpec` in `logic.ts`) with an arrow on every gear, blue one way and orange the other, so each touching gear is seen going the other way. Pre-K (`guided`): the pet turns two gears ("the gear it touches goes the other way"), then she turns three and the pet reads the arrows ("this way, that way, this way: the same way as the handle"); a quiet board glows the handle. School (`explain`): the pet says why (each gear pushes the next the other way), turns two and three, then starts four ("the second the other way, the third the same way...") and she turns it to finish; it names the rule (an even number of gears turns the flower the other way, an odd number the same way). The machine in play comes back as it was; Start again, Show a hint and the ghost finger wait, and nothing counts. Level 2 (gears must touch) has no lesson: its own "something isn't touching" line and the gap's glow already show why. No new see-why: the level has no misses. The `gearlesson.*` lines use device speech until rendered.
