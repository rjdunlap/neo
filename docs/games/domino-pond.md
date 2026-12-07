# Domino Pond

<!-- generated: from src/games/domino-pond; edit the text below the end mark (npm run game-docs) -->

**ID:** `domino-pond` · **Land:** Puzzle Peaks · **Ages:** pre-K–grown-up · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** Count dots, Add pairs, Compare totals

| Band | Levels, easiest first |
| --- | --- |
| pre-K | 1 |
| school | 2 |
| grown-up | 3–4 |

| Level | Plays like |
| --- | --- |
| 1 | Match the dots on both ends of two stepping stones. |
| 2 | Lay stones so each row adds up to its number. |
| 3 | Lay stones so each column meets its comparison sign. |
| 4 | Lay six stones so every row and every column meets its sign. |

<!-- end generated -->

**Starts as:** Turn and lay two stepping stones to match the dots on both ends.

**Grows into:** Fill rows to exact totals and build columns that meet fewer-than, equal-to and more-than clues, then (level 4, grown-up) lay six stones on a 3×4 pond where every row and every column has a sign.

## Design notes

- Puzzle Peaks has one round for each supported band. Pre-K matches ordered dot pairs. School makes two row totals and can span rows with a single stone. Grown-ups meet three column clues. The guide reads the grown-up thresholds aloud.
- **Level 4, *Rows and columns* (grown-up, added 2026-11-28):** a 3×4 pond, six different stones (dots 1 to 4), an exact sum beside each row and, above the four columns, two exact sums, one fewer-than and one more-than (off by 1 or 2). A pond is kept only when exactly one way of laying the stones meets every sign, so the hint always leads to the one answer. The 3×4 pond has about half a million plain layouts, so `solve` fills the first empty cell and prunes on the signs (each empty cell will hold 1 to 4) instead of listing tilings; it agrees with the tilings on levels 1–3 in the tests. About one dealt pond in 150 is kept, a few milliseconds each; an audited pond is the fallback. Rows and columns cross, so only a missed line is outlined. Upright the six stones sit in two rows of three under the pond; on a wide sideways view the stones and buttons go top left and the pond right, clear of the speech bubble. Its instruction is `dominogrid.instruct`, a prefix the clip renderer does not cover yet, so it uses device speech until rendered with Kokoro on the Mac.
- Select a tray stone, turn it with the curved arrow and tap a marked anchor cell. Tapping either half of a laid stone returns it to the tray. Undo restores the board before the last placement or lift.
- A legal placement with the wrong dots counts a miss on level 1. On levels 2–3 a full board counts a miss only when checked and the first unmet clue lights up. A second check needs a board edit. Out-of-bounds taps, blocked placements and trial moves are free.
- Help and every second miss show a useful placement or highlight a stone to lift. The solver keeps as many existing placements as it can. Any valid full tiling lets the duck cross and earns one sticker.
- All four levels open upright. The smallest targets are 100 logical units, or 50.8 CSS pixels at 390 × 844. The [definition](../definitions/domino-pond.md) records example boards and the generation rules.

**Pet lessons at levels 1 and 2 (2026-12-04, [pet lessons](../definitions/pet-lessons.md)).** Level 1 (pre-K) opens with the pet reading the dots on a ringed spot, picking the stone with that many on one end, turning it if it needs to, and laying it: "3 on 3, and 2 on 2. Both ends match!" Level 2 (school) opens with the pet laying one stone of an answer and adding the dots in each row it touches, saying what each row still needs. The pet's stone then goes back to the tray, turned back the way it was. Show me how replays it. See why: a level 1 mismatch names both counts ("This spot shows 3 dots, but this end has 2"), and a level 2 check adds the missed row out loud and says whether it needs more or fewer dots. The duck now waits above the pond on level 2, so it no longer hides the top row's sign. Lines are `dominolesson.*`, device speech until rendered.
