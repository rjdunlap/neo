# Fruit Sums, level 8: Join the fruit (definition)

**Built:** 2026-11-29, grown-up band. Fruit Sums now lists `school` (levels 1–7, unchanged) and `grownup` (levels 7–8). The rules are in `src/games/fruit-sums/logic.ts` (section "level 8: join the fruit"); the scene is the same `FruitSums` class with a `chain` mode in `index.ts`.

## Why this rung

Fruit Sums stopped at level 7: two fruit and a plus, take-away or times leaf, a number up to 24. That is a warm-up for a grown-up. The well-known four-number puzzle is the natural next step: the same fruit, boxes and leaves, but every fruit must be used, so the order of operations becomes the puzzle.

## What you do

The sign shows a number (24 most often; also 18, 20, 28, 30 or 36). Four numbered fruit hang below, with four leaves: plus, take away, times and divide.

1. Tap two fruit and a leaf, then the check. The two fruit **join**: the first fruit takes the number they make, the second leaves the tree, and the join is written under the sign ("9 + 11 = 20").
2. Keep joining. When one fruit is left, it is the tree's answer.
3. Two trees make a round. The second drops its fruit after the first is made.

A **tree button** (a small tree on a yellow tile, after the last fruit) puts every fruit back as the tree first grew them. It is free.

## Fair trees

- Four fruit from 1 to 12, at least three different numbers, and the two trees of a round never have the same four.
- Every tree can be made, and **never with plus and take away alone**, so times or divide is always part of it (`fairTree`).
- A take-away may not go below nothing, and a divide must come out whole. Either just says so (`fsums.below`, `fsums8.uneven`) and is not a miss.

## Misses and help

- A last fruit that is not the number is a **miss**: the pet says what it made ("The last fruit is 30. We need 24.") and the tree grows its fruit back.
- After two misses on a tree the glow comes on (one hint): it shows the next step of a join that still leads to the number (a fruit, its partner, the leaf, the check), starting from the fruit in the first box when it can. Times and divide lead. When the fruit left can no longer make the number, the tree button glows instead (`chainGlow`).
- The solver (`canMake`, `chainStep`) tries every join of the fruit left; tests follow the glow to the number on every tree of 300 seeds, and from a stuck tree.

## Screen

The layout is level 7's with a fourth leaf (leaves 140 units apart) and the tree button in a fifth place on the fruit row. Every target is 110 or 120 units: 55.9 CSS pixels on a 390 × 844 phone ([thumb table](phone-portrait.md)). A joined number of three digits is drawn smaller to fit the fruit.

## Words

New lines use the `fsums8.` prefix (device speech until the clips are rendered): `start`, `divide`, `join`, `uneven`, `wrong`, `regrow`, `right`, `next`, `done`. The how-to card has level 8 steps, finish and note.

## Checks

`logic.test.ts` ("level 8, Join the fruit"), the layout test at level 8, `grownup-thumbs`, and the `fruitsums` browser suite with `FROM_LEVEL=8` (a touch phone at 390 × 844).
