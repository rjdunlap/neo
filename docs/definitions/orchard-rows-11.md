# Orchard Rows, level 11: Side by side (definition)

**Status: defined 2026-12-03, grown-up band; built 2026-12-06 ([verification](../verification/2026-12-06-orchard-rows-level-11-side-by-side.md)).** The bank is the 20 pairs the rules below give, not the 14 listed under [The pairs](#the-pairs): the six more (20 & 25, 20 & 35, 25 & 30, 25 & 35, 28 & 35 and 30 & 35) meet every rule, with answers 5 or 7. The build makes Orchard Rows list `school` (levels 1–9, unchanged) and `grownup` (levels 10–11). It reuses levels 4–6's `BasketOrchard` scene (`baskets.ts`) and its controls; the new rules go in `src/games/orchard-rows/logic.ts` beside level 10's.

## Why this rung

Level 10 asks how many ways one basket can be planted (its factor pairs). The next question a grown-up meets with the same numbers is what two baskets have in common: two orchards planted side by side, with the same number of rows and nothing left over in either. The most rows that works for both is the greatest common factor. It rewards the same structure as level 10, read across two numbers at once: 24 and 30 both plant in 3 or 6 rows, and 8 or 12 rows suits only 24.

## What you do

Two baskets of saplings stand in the top strip (pictures, not buttons). Below them the bed holds both orchards at once, dealt into the same number of rows. The arrows change that shared row count, and both orchards redeal together; the heading shows each one, such as "24: 6 rows of 4 · 30: 6 rows of 5", with "1 left over" under an orchard whose last row is short (as levels 4–5 show it). Exploring is free. When the rows match with nothing left over and she thinks no bigger row count does, she taps **Side by side** (the act button: two small orchards of the same height on a yellow tile). Two pairs make a round.

- The arrows run from 3 rows to half the smaller basket, so every orchard has at least two trees a row and every deal stays readable on a phone. The answer is always inside that range.
- In a wide view the two orchards stand side by side and their rows line up across the bed; in a tall view one stands above the other, each the full width of the bed.

## The pairs

`SIDE_PAIRS` lists every pair of baskets from 18 to 36 where:

- the greatest common factor is at least 4 and at most half the smaller basket (so it is inside the arrows' range and neither basket divides the other);
- some row count above the answer, inside the range, fits exactly one of the two baskets (a near miss she can find by exploring: for 20 and 24, 5 rows suits 20 and 6 rows suits 24).

That gives 14 pairs with answers 4, 6, 8 and 9: 18 & 24, 18 & 30, 20 & 24, 20 & 28, 20 & 32, 20 & 36, 24 & 28, 24 & 30, 24 & 32, 27 & 36, 28 & 32, 28 & 36, 30 & 36 and 32 & 36. A round picks two pairs with different answers and puts the smaller basket first or second by the seed. Baskets above 36 are left out on purpose: at 3 rows a 40 or 48 side by side with another orchard falls under `MIN_CELL` in the 1024 × 768 view.

## Misses and help

- Tapping **Side by side** while either orchard has a short row is one miss that names it: "28 leaves 1 over in 3 rows. Both need full rows." Claiming the same row count again is free.
- Tapping it on a row count that fits both but isn't the most is one miss: "3 rows fit both. Can they share more rows?" (only possible for pairs with a smaller common count, such as 3 rows for 18 & 24).
- A right claim grows both orchards and says the shared rows: "6 rows: 24 is 6 rows of 4 and 30 is 6 rows of 5. That's the most rows they can share." Then the next pair: "Two new baskets. What's the most rows they can share?"
- The second miss on a pair glows the arrow toward the answer until the row count reaches it, then Side by side (one hint), as at level 10.
- The bot and the ghost finger take the arrows to the answer and tap Side by side; the guide's hint is the same glow.

## Screen

Levels 4–6's layout with a two-basket strip (each basket picture 140 × 110 at the level 6 positions of the first and third basket, so nothing new enters the pet's corner or the top strip). The controls are unchanged: fewer and more rows, the card, and the act button, each at least 100 units (55.9 CSS pixels on a 390 × 844 phone, [thumb table](phone-portrait.md)). The bed is split in two with a 30-unit gap; every pair at every row count in range keeps its cell at or above `MIN_CELL` (18) in the 768 × 1365, 1024 × 768, 1024 × 1365 and 1365 × 768 views (the tightest is 20 and 36 at 3 rows in 1024 × 768, about 20 units).

## Words

New lines use the `orchard11.` prefix (device speech until clips are rendered): `instruct` ("What's the most rows both baskets can share, with no sapling left over?"), `leftover`, `fewer`, `most`, `nextpair`, `done`. The how-to card gets level 11 steps, a finish line and a note that a short row in either orchard means that row count doesn't work.

## Checks

`logic.test.ts` ("Orchard Rows level 11: side by side"): every pair's answer is its greatest common factor, inside the arrows' range, with a one-basket near miss above it; a round's two answers differ; a claim with a short row and a smaller common count are misses, the answer finishes the pair; the hint walks the arrows to the answer; the bot finishes every pair. A layout test for the split bed's `MIN_CELL` in the four views above. `grownup-thumbs`, the band and registry tests, `ORCHARD_LEVELS=11 BROWSER_SUITE=orchard` on a 390 × 844 touch phone, and `fingerdemo` at level 11.
