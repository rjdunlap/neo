# Meadow Pens

<!-- generated: from src/games/meadow-pens; edit the text below the end mark (npm run game-docs) -->

**ID:** `meadow-pens` · **Land:** Rainbow Meadow · **Ages:** school–grown-up · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** area, perimeter, arrays, spatial-reasoning

| Band | Levels, easiest first |
| --- | --- |
| school | 1–7 |
| grown-up | 8 |

| Level | Plays like |
| --- | --- |
| 1 | Enough grass: paint a pen with as many squares as a friend asks (3 to 8), any shape |
| 2 | Rows of grass: count a fenced field by its rows and tap the card for the whole field |
| 3 | Same grass, new fence: six squares whose fence uses every piece on the stack (10, 12 or 14) |
| 4 | More grass, or more fence? Compare two pens, including equal counts |
| 5 | Two parts: count all the grass in a bent field made of two rectangles |
| 6 | How long is the side? Find a strip of grass's hidden length from its area and its rows |
| 7 | Fill the loft: find the bales in a hay loft from one tray and the layers |
| 8 | Most grass for the fence: around the rocks, the biggest pen whose fence uses the whole stack |

<!-- end generated -->

**Starts as:** a friend asks for a pen: paint squares of grass on a meadow grid and the fence builds itself around the biggest connected group (other squares are flowers, a ring of grass round a hole is a pond), then ring the bell to check

**Grows into:** level 1 asks for 3 to 8 squares of grass; level 2 fills each field row by row and she picks the total from three cards (rows times columns, the fence count, or rows plus columns); level 3 gives a stack of 10, 12 or 14 fence pieces and asks for six squares of grass using every piece; level 4 compares two pens for more grass or more fence, including the same; level 5 counts an L-shaped field in two rectangular parts; level 6 hides most of a strip of grass under a blanket and asks how many squares long it is from the total and the rows (a wrong card lifts the blanket column by column, adding the rows each time); level 7 asks how many bales fill a hay loft from one tray and its layers (a wrong card stacks the trays, the count rising by the whole floor each time); a wrong ring is one gentle miss (the squares or the fence pieces are counted aloud), an empty ring is free, and two misses or Show a hint glow a pen that works; levels 4–7 have five questions, free count replays and one hint per question, after which any answer card supports completion Level 8 (grown-ups): rocks on the meadow, and the most grass a stack of 12, 14 or 16 fence pieces can hold around them ([definition](../definitions/meadow-pens-8.md)).

## Design notes

*After unit-square area models and fence-and-field word problems; [definition](../definitions/meadow-pens.md).* A friend stands at the meadow gate and asks for a pen. She paints squares of grass on a 6 by 4 grid (drawn 4 by 6 on taller upright phones) and **the fence builds itself** around the biggest connected group of painted squares, one piece per grass edge. Painted squares that do not touch the pen are flowers that ask to join; a ring of grass around an empty square makes that square a pond. A heap or counted stack of fence pieces sits under the grid, topped up by a cart. She rings the bell to check: ringing an empty meadow is free. **Built: levels 1–5** (school 1–5).

**Levels.** Level 1 *Enough grass*: three pens; the first asks for 4 squares, then 3 to 8 in a seeded order without repeats; any connected shape with that many squares works, and the fence heap is free. Level 2 *Rows of grass*: five fenced fields from the card table (the first 2 by 3); the first row and column paint themselves with a count, any cell can be tapped to count on, and she picks the total from three cards: the right one (rows times columns), the fence count (perimeter), and rows plus columns or a row off. 4 by 4 is left out because its perimeter equals its area. Level 3 *Same grass, new fence*: six squares of grass using every piece of a counted stack of 10, then 12 and 14 in a seeded order; missing pieces show dashed. Level 4 *More grass, or more fence?*: five questions comparing two fixed pens, with two pen answer cards and a matching-piles same card; the authored opening compares a 1 by 6 and a 2 by 3 for grass, then fence. Both equality kinds and opposite grass/fence ordering occur. Level 5 *Two parts*: five L-shaped fields split into two disjoint rectangles; touch each part to count it, then choose the whole grass total from three cards (the correct total, a documented part/perimeter error, and a bounding-box or omitted-part error). Later rounds use seeded schedules.

**Misses and help.** A wrong ring or wrong card is one miss. At levels 1 and 3 the squares are counted aloud, or the fence ticks piece by piece, then says "{have} pieces. {k} are left on the stack" or "The fence needs {k} more pieces." At level 2 a wrong card fills the field row by row, counting each row's total. Two misses glow a pen that works (it keeps most of her squares) and count one hint; Show a hint does the same, counted once per pen; while the glow shows, ringing paints the glowing pen by itself, a supported finish. Start again clears the current pen at levels 1–3. At levels 4–5 only an incorrect answer card counts a miss; count/replay taps are free. Two wrong answers or Show a hint count one hint per question, reveal the count and glow the correct card; any answer card then gives a supported completion without another miss. Restart keeps the question index, support and round totals. An unaided correct answer opens the gate promptly, while the count stays replayable. At levels 1–3 the finale brings every friend of the round out to play with a bell tune; at 4–5 the visiting friend cheers with stars and a short thank-you that an answer-card tap can skip. The pet is `ctx.companion()`. **Ghost finger.** Paints the target pen square by square and rings the bell; at level 2 it taps the right card; at level 4 it demonstrates both opening comparisons and count replays, and at level 5 both parts, then answers all five questions. **Simplifications against the original levels 1–3 definition:** the wrong-ring fence count ticks piece by piece rather than being spoken per piece; the stack and cards sit under the grid in landscape too; the finale has no tap to skip and the friends play on the meadow rather than in kept pens; level 1's ghost finger taps squares rather than showing a drag and a free lift. Pre-K waits on a person check ([decision 6](../definitions/meadow-pens.md#open-decisions)).

**A right card or pen never holds the next question (U7 fix batch 16, 2026-11-12).** `meadow.in` or `field-in` starts and, after a short look, the next friend or question opens with input open; its ask waits for the line and is said at her first touch or by the guide. A tapped part's name and count at levels 4–5 play with input open, and a tap on the other part, a card or help takes over. The last question's line is still heard out.

**What the guide repeats.** Each friend's request, the field question and levels 4–5's question (`meadow.ask*`, `meadow.field-ask`) are instructions (`ctx.instruct`), so the guide repeats them and the caption keeps them. At level 4 the question is the only place "grass" or "fence" is said, so a reader with the sound off still sees which is asked after the line ends.

## Levels 6–7 build notes (2026-11-26)

Built in `factor.ts` (`FactorMeadow`) with its rules in `factor-logic.ts`; levels 1–5 are untouched. The strip and loft use the model grid, the level-2 card lane and the gate, so layout is the existing `meadowLayout`. In portrait the model transposes, so level 6's strip stands up and its "rows" read as columns; this follows the definition ("portrait transposes it") and is a point for the phone playtest, not a settled design. The how-to scopes touching the blanket, the tray and the layer marks as free counts. After a wrong card the blanket (or the stack) goes back, so the next try has to count again; a correct card leaves the answer showing while the friend says thanks.

**Pet lesson (2026-12-09).** Level 2 has a pet lesson: the pet counts the field a row at a time ([definition](../definitions/pet-lessons.md)).

**Pet lesson (2026-12-10).** Level 3 has a pet lesson: the fence goes round the outside, so four packed squares need a shorter fence than four in a line ([definition](../definitions/pet-lessons.md)).
