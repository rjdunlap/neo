# Meadow Pens, level 8: Most grass for the fence (definition)

**Built:** 2026-11-29, grown-up band. Meadow Pens now lists `school` (levels 1–7, unchanged) and `grownup` (level 8). The rules are in `src/games/meadow-pens/logic.ts` (`MOST_MEADOWS`, `mostTasks`, the `most` request in `check`); the scene is level 3's `MeadowPens` with rocks.

## Why this rung

Level 3 asks for six squares whose fence uses the whole stack. A grown-up turns that round: the fence is fixed, so how much grass can it hold? Without obstacles the answer is the near-square rectangle, which most adults know. Two or three rocks on the meadow block that rectangle, so the question becomes real: where does the biggest pen fit, and which shapes keep the fence count? A corner cut off a rectangle keeps its fence, and a pen bent round a rock usually costs pieces.

## What you do

A friend asks for **the most grass you can, with all 12 (then 14, then 16) fence pieces**. The bubble shows a big square of grass with a question mark, and the stack's pieces. Paint grass as at levels 1–3, but a rock takes no grass. Ring the bell.

- The fence must use exactly the stack, as at level 3.
- The pen must hold the most grass any pen with that fence can hold around the rocks. That number is never said or shown.

## The meadows

`MOST_MEADOWS` holds eleven meadows: three with 12 pieces, four with 14 and four with 16. Each has two or three rocks, its `best` (the most grass) and one `answer` pen. The bank came from a seeded search over every connected set on the 6 × 4 grid. A meadow was kept only when its best is below the rock-free best (9, 12, 16) and at most three pens tie. A seed mirrors each meadow left to right and top to bottom. Tests re-run the search for every banked meadow, and check every mirror.

A round is one meadow per stack: 12, then 14, then 16.

## Misses and help

- A ring with the wrong fence count is a miss, and the fence counts itself as at level 3.
- A ring with the whole stack but less grass than the most is a miss: "Every piece is used, and the pen holds 7 squares. Another pen with the same fence holds more grass." (`meadow8.more`).
- Painting a rock is free and says so (`meadow8.rock`).
- Two misses (or Show a hint) glow the banked answer. Ringing then paints it and completes the pen, as at level 3.

## Screen

Level 3's layout with the counted stack; the meadow squares are 100 units (50.8 CSS pixels on a 390 × 844 phone, [thumb table](phone-portrait.md)). Rocks are grey stones drawn on meadow squares.

## Words

New lines use the `meadow8.` prefix (device speech until clips are rendered): `instruct`, `ask`, `rock`, `more`. The how-to card has level 8 steps, finish and note.

## Checks

`logic.test.ts` ("level 8, most grass for the fence"), the layout and upright tests at level 8, `grownup-thumbs`, `MEADOW_LEVELS=8 BROWSER_SUITE=meadow` on a 390 × 844 touch phone, and `fingerdemo` at level 8.
