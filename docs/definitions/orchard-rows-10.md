# Orchard Rows, level 10: Most ways (definition)

**Built:** 2026-11-29, grown-up band. Orchard Rows now lists `school` (levels 1–9, unchanged) and `grownup` (level 10). The rules are in `src/games/orchard-rows/logic.ts` (`waysOf`, `MOST_SETS`, `mostOf`, `choosing`); the scene is levels 4–6's `BasketOrchard` (`baskets.ts`).

## Why this rung

Levels 4–6 deal a basket into equal rows: none left over, every way, only one long row (prime). A grown-up asks the next question about the same numbers: which basket can be planted the most ways? It is the count of factor pairs, and it rewards structure over size: 36 plants five orchards, 44 only three. Each set's winner is never the biggest basket.

## What you do

Three baskets of saplings, as at level 6. Tap a basket to deal it into rows; the arrows change the row count and the heading shows rows × each, plus any left over. Exploring is free. When you know which basket plants the most different equal orchards, load it and tap **Most ways** (three small orchards of different shapes on a yellow tile). Two sets make a round.

- 3 × 4 and 4 × 3 are one orchard; one long row counts as a way.
- The arrows run from 2 rows to half the basket, as at level 6, so every deal stays readable on a phone.

## The sets

`MOST_SETS` lists every three-basket set from 24 to 48 where every basket has at least three ways (no prime or prime square to dismiss at a glance), one basket has strictly the most ways, exactly one more than the next, and that basket is not the biggest number. A round picks two sets with different winners and shuffles each set's order by the seed.

## Misses and help

- Claiming a basket that doesn't plant the most is one miss: "30 plants 4 equal orchards. Another basket plants more." Claiming it again is free.
- A right claim grows the winner's squarest orchard and lists every way: "36 plants the most: 5 ways. 1 by 36, 2 by 18, 3 by 12, 4 by 9 and 6 by 6."
- The second miss in a set glows the winner's basket, then Most ways (one hint), as at level 6.

## Screen

Level 6's layout. The baskets and controls are 110 units high (55.9 CSS pixels on a 390 × 844 phone, [thumb table](phone-portrait.md)); the smallest deal cell is checked at or above `MIN_CELL` for every basket in the bank.

## Words

New lines use the `orchard10.` prefix (device speech until clips are rendered): `instruct`, `fewer`, `most`, `nextset`, `done`. The how-to card has level 10 steps, finish and note.

## Checks

`logic.test.ts` ("Orchard Rows level 10: most ways"), `grownup-thumbs`, `ORCHARD_LEVELS=10 BROWSER_SUITE=orchard` on a 390 × 844 touch phone, and `fingerdemo` at level 10.
