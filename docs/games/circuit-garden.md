# Circuit Garden

<!-- generated: from src/games/circuit-garden; edit the text below the end mark (npm run game-docs) -->

**ID:** `circuit-garden` · **Land:** Tinker Lab · **Ages:** pre-K–school · **Challenge:** noticing · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** complete-circuit, cause-and-effect, observation

| Band | Levels, easiest first |
| --- | --- |
| pre-K | 1–3 |
| school | 1–3 |

| Level | Plays like |
| --- | --- |
| 1 | A way back: join the return gap |
| 2 | A switch changes it: see the lantern on and off |
| 3 | Mend the lantern: fill both gaps, then check it lights |

<!-- end generated -->

**Starts as:** drag a broad connector into the gap in a toy flower lantern's wire and watch the lantern light

**Grows into:** a switch that turns the lantern on and off (level 2); a lantern with both gaps to fill and then check (level 3)

## Design notes

*Levels 1–3 · [definition](../definitions/circuit-garden.md) · energy/waves slice E2.* A toy flower lantern sits on a toy battery. Level 1 "A way back": the supply wire is drawn but the way back has a gap; she drags (or taps, then taps) one broad connector into it and the lantern lights; Undo takes back one step, Put back returns a piece to the tray, and Done is there once a lit state has been seen. Level 2 "A switch changes it": she taps the switch and watches the light go off and on; Done appears once both states have been seen, and she may finish on either. Level 3 "Mend the lantern": two empty bridges (supply P–L, return R–N) and two tray connectors; a magnifier Check button sits between Help and Done, and Done appears only after a correct Check of the current board (any real edit, Undo or removal clears it); an early Done points at Check. The lantern is plainly a manufactured toy, never a claim that a living flower runs on a battery.

Rules (`src/games/circuit-garden/logic.ts`): a terminal graph where the lamp lights when the positive side reaches one lamp terminal and the negative side the other with the lamp itself removed, and any positive-to-negative bypass is rejected. Ranges pre-K and school {1,3}.

Misses and help: no misses at levels 1–2. At level 3 a wrong Check is one miss each, with a boing, "There is a break…" and the named break (supply first) plus a red pulsing outline on that bridge; after two wrong Checks that bridge glows and counts as its help identity once. Show me (the hand button, also the pause sheet's hint) counts one hint per help identity (return, show-on, show-off); at level 3 it fills supply then return, then points at Check or Done without a new hint; with nothing new it only points at Done. Touch demonstration on the how-to card (`touchDemo`); challenge `noticing`; no off-screen suggestion, since practical electrical cards need a named reviewer. In Tinker Lab.

Deviations from the definition: level 3 *Mend the lantern* (two gaps, Check, misses, automatic glow) is the definition's E3 and is not built.

**Upright on a phone (2026-11-19).** `layout.ts` holds the placing as pure functions (`layoutFor`, `boardBottom`, `HALF`). The board is no longer fixed at y 235–545: `boardBottom(v)` = clamp(`v.h` − 530, 545, 1000), so on a tall phone it stretches down (the lamp end up to y 1,000) to meet the tray instead of floating above a gap. `upright.test.ts` covers levels 1–3, both board mirrorings and four views (phone, small, tall, captioned). Sideways is unchanged.

**Pet lesson (level 1; [pet lessons](../definitions/pet-lessons.md)).** Level 1 is the first level for both bands and where the loop idea starts, so its first round opens with her pet running a light round the real board (`loopPath` and `joinedOf` in `logic.ts`): out of the battery, along the wire, through the lantern, and stuck at the gap ("no way back, so the lantern stays off"); the pet carries the connector in and the light goes all the way round and back (lit), then it takes the piece out (off again). Pre-K (`guided`): "Now you! Give the lantern a way back", she drags (or taps, then taps) the piece into the gap, and the light runs round once more; a quiet board glows the gap. School (`explain`): the pet first names the rule (a loop out of one end of the battery, through the lantern and back to the other; any break stops it) and she finishes the loop. While it plays nothing is seen, ticked or counted (`started` is off), Undo, Put back, Help, Check, Done and the ghost finger wait, and the board goes back to empty for her turn. No new see-why: level 1 has no misses, and level 3's wrong Check already names and flashes the break. The `circuitlesson.*` lines use device speech until rendered.
