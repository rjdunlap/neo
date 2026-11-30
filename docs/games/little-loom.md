# Little Loom

<!-- generated: from src/games/little-loom; edit the text below the end mark (npm run game-docs) -->

**ID:** `little-loom` · **Land:** Painted Canyon · **Ages:** toddler–school · **Challenge:** hands · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** over and under, free stripe choices, alternating lifts, weaving from a sample, planning lift cards, color-and-weave orders

| Band | Levels, easiest first |
| --- | --- |
| toddler | 1–2 |
| preschool | 2–3 |
| pre-K | 3–4 |
| school | 4–7 |

| Level | Plays like |
| --- | --- |
| 1 | Zoom the shuttle: eight rows with automatic lifts |
| 2 | Pick the yarn: freely choose each stripe |
| 3 | Two pedals: alternate lifts before each row |
| 4 | Checks: pick pedal and yarn to match a sample cloth |
| 5 | Diagonal: three pedals make a line climb like the sample |
| 6 | Lift cards: punch which threads lift in each row so the cloth matches a picture, under the loom's rules |
| 7 | Same cards, new yarns: choose the order of light and dark threads that turns a fixed weave into a target look |

<!-- end generated -->

**Starts as:** send yarn over and under threads to make an eight-row scarf

**Grows into:** levels 1–3: automatic shuttle; three free marked yarns; alternating latched pedals; **levels 4–5 (pre-K 4, school):** weave a cloth like a fixed sample, Checks (two pedals, light and dark yarn) then Diagonal (three pedals that lift every third thread), with an Undo row button; **levels 6–7 (school):** Lift cards (punch a card per row so the cloth weaves a picture on striped threads) then Same cards, new yarns (choose the light and dark order of the warp and the weft rack on a fixed plain or twill card), both judged only by a pressed Check. Retry slipped rows, capped support, optional rectangular cloth Keep on the shared picture board. Painted Canyon

## Design notes

*Over-under making; [definition](../definitions/little-loom.md).* Eight accepted rows make a six-thread scarf. **1 Zoom the shuttle:** tap the loom; lifts alternate and the beater packs automatically. **2 Pick the yarn:** choose any of three reusable marked yarn pots, then tap the fixed shuttle pad. Every stripe schedule is valid. **3 Two pedals:** latch either pedal, then send the shuttle; subsequent rows use the other lift. Pedal exploration and unselected shuttle cues are free. A repeated submitted lift slips back for one miss without losing rows or direction. Two slips glow the other pedal; manual/automatic help counts at most once per row. Replay stays free. Busy taps are ignored; cancellation before release weaves nothing.

Toddler 1–2, preschool 2–3, pre-K 3–4, school 4–7. **Levels 4–5:** each of three authored samples per level has exactly one accepted plan; rows are judged against the sample row at their index. A repeated or float-breaking row slips (one miss, not woven); an allowed but different row is woven, pulses the sample row and costs one miss, and Undo row (free) takes it back, restoring pedal and yarn. Two misses at one row index glow the pedal or yarn once per row; over a standing mismatch help pulses Undo and counts no hint. Eight rows finish only if all match. Keep stays today's 48 cells. The two-pedal restriction is the island toy's rule. No lap/school/grownup registration. Each completed scarf gets one sticker through the shell, even with help. Optional shell Keep saves exactly 48 palette indices on the shared picture board, with previous-picture undo, profile isolation and backup/restore. No wardrobe or unfinished draft. Three clean ghost-finger plans demonstrate the same taps. Take turns choosing yarn or pressing pedals and sending; find a stripe on your clothes together. Actual iPad speech/touch/over-under reading and child enjoyment remain untested.

**Levels 6–7** ([definition](../definitions/little-loom.md#little-loom-67)): rules in `cards.ts`, scene in `plans.ts` (levels 1–5 stay `game.ts`; both share `pads.ts`). **6 Lift cards:** three authored 6 × 8 targets (diamond, hourglass, zigzag) on a striped warp with a row-changing weft, so half the cells are forced and half are free and the holding rule decides between them; the tests re-derive 42,336, 29,529 and 458,325 valid card sets and the Picture Bytes overlap test (a color mask never weaves the target; free cells all down or all up break the rule). Six 100-unit holes 116 apart, joined to their threads by thin lines; a fresh card is the inverse of the row before. Weaving is free and unjudged, a refused card slips back free with its reason spoken, and Undo keeps each row's card. Check appears at eight rows; a differing cloth is one miss and glows the differing cells. After two wrong Checks (or Show a hint) Undo glows back to the row to fix, then that row's holes to change glow, counted once per row index; the glow comes from a search for a card set that can still finish, so it never points into a dead end. **7 Same cards, new yarns:** four targets (fine lines, thin stripes, little steps on plain weave; dashes on twill), each with exactly one accepted order over 64 warps and 16 or 8 racks. Six warp tiles and a weft rack of four (plain) or three (twill) toggle light and dark; the shuttle weaves all eight rows in one 2.4 s pass, a tile change clears the cloth, and Check misses once per wrong look. After two wrong Checks one wrong tile glows, counted once per tile. Upright on a phone the loom moves 10 left for the weft rack. Ghost finger: level 6 follows the closest valid card set from the prefilled card, level 7 the accepted order.

On a sideways screen the sample in levels 4–5 and the target in levels 6–7 sit below Help, with the whole six-by-eight grid visible.
