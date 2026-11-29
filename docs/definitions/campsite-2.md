# Campsite, level 2: Big camp (definition)

**Built:** 2026-11-29, grown-up band, on top of [level 1](campsite.md). Campsite now lists `school` (level 1) and `grownup` (levels 1–2). The rules are in `src/games/campsite/logic.ts` (section "Level 2: big camps"), the layout in `campLayout(view, n)`; level 1 is unchanged.

## Why this rung

Campsite was school only, with one authored 4 × 4 board, so a grown-up never met it. The tents-and-trees puzzle scales well: a bigger camp keeps the same three rules and asks for the same reading, just more of it and in a chain. Level 2 is the grown-up rung.

## What you do

A 7 × 7 camp with **eight trees**, the row and column signs and the eight-tent supply. The rules are level 1's: a tent beside each tree (sharing an edge), every sign's count, no two tents touching, even at a corner. Check camp, the misses and the hints work as at level 1: a new full wrong camp is one miss; every second miss brings the hint; Hint shows the next tent to pitch or one to pack up.

## The camps

- **An audited bank** (`BIG_CAMPS`, six camps), each turned or mirrored by the seed: 48 camps. The bank came from a seeded search kept only when the camp has exactly one answer and the rule solver below finishes it; tests check every turn.
- **The rule solver** (`solveBig`) does only what a person does on paper. A square is ruled out when it is beside no tree, in a row or column whose count is already met (a zero line from the start), or touching a tent. A tent goes in when a row or column has exactly as many open squares as tents it still wants (and those squares do not touch), or when a tree with no tent beside it has one open square left. Across the bank all three reasons occur.
- **The answer's order** is the solver's, so help follows a reading a person could make.

## Help

`bigHint`: a tent outside the answer comes down first (with level 1's reason: zero line, no tree, or in the way); otherwise the solver's next tent she has not pitched glows, with the row sign, the column sign or the tree it leans on, and the pet says why:

- `campsite2.hint-row` / `campsite2.hint-col`: "This row has just as many open squares as the tents it still needs, so a tent goes here."
- `campsite2.hint-tree`: "This tree has only one open square left beside it, so its tent goes here."

## Screen

Upright, the big camp starts below the Home and help column, so it uses the full width: 93-unit squares on a 390 × 844 phone (47.2 CSS pixels; [thumb table](phone-portrait.md)). Sideways the squares are about 72 units. The supply's eight tents sit closer together. Level 1's layout is unchanged.

## Words

New lines under their own prefix `campsite2.` (device speech until clips are rendered): the instruction, "All eight tents are up", "More tents to pitch", and the three hint reasons. The how-to card adds a level 2 step and finish line.

## Checks

Rule tests: every bank camp in all eight turns is 7 × 7 with eight trees and exactly one answer (`solveAll`); the solver finishes each with eight steps, using row, column and tree steps across the bank; the eight turns differ; help reaches the answer from scrambled starts and is null when solved. Layout tests at 64 units on every upright view and sideways. Browser: `CAMPSITE_LEVELS=2 BROWSER_SUITE=campsite` and the level 2 finger demo.
