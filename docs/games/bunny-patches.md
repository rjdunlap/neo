# Bunny Patches

<!-- generated: from src/games/bunny-patches; edit the text below the end mark (npm run game-docs) -->

**ID:** `bunny-patches` · **Land:** Puzzle Peaks · **Ages:** pre-K–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** Ruling squares out: a bunny covers its row, column, patch and neighbours, so what is left shows where the next one goes

| Band | Levels, easiest first |
| --- | --- |
| pre-K | 1 |
| school | 2–3 |
| grown-up | 3–5 |

| Level | Plays like |
| --- | --- |
| 1 | A bunny for every patch: 4×4 meadow, one bunny already sitting, reach shown |
| 2 | Rule it out: 5×5 meadow, reach shown |
| 3 | Where is it forced?: 6×6 meadow, paw marks, reach lamp off until she turns it on |
| 4 | The big meadow: 7×7, seven patches, paw marks, reach lamp off |
| 5 | Big meadow par: twelve fixed 8×8 meadows with a hint par and a finished-meadow shelf |

<!-- end generated -->

**Starts as:** a 4×4 meadow of coloured patches with one bunny already sitting: she taps squares to put one bunny in every row, column and patch, and the shaded reach of each bunny shows what it rules out.

**Grows into:** a 5×5 meadow where the reach is shown, then a 6×6 meadow (school and grown-up) with paw marks to cross out squares and a reach "Lamp" that starts off and is hers to turn on, then *The big meadow* (level 4, grown-up), a 7×7 board with seven patches. [Big meadow par](../definitions/bunny-patches.md#big-meadow-par-level-5-grown-up) adds twelve fixed 8×8 puzzles, a reference hint count and a shelf for replaying completed meadows.

## Design notes

Built from [the definition](../definitions/bunny-patches.md), levels 1-3 (PR #1915), upright from the first slice.

- **Patches** are drawn by colour plus a pattern, never hue alone. Level 1 locks its given bunny (a flag on the board).
- **Misses and hints:** a wrong full board is one miss; judging the identical board again is free, and a changed wrong board counts again. Clashes wobble and ring free. A glow hint comes after every second miss (counted as a hint), and the Hint button counts once per press.
- **Level 3 marks:** a tap cycles empty, paw, bunny, empty. The reach Lamp is off by default and remembered per level in `localStorage`.
- **Layout:** `layout.ts` fits the board clear of the Home column and guide. Levels 1–3 keep 100-unit squares on upright views. The larger grown-up boards use the 64-unit floor, with 80-unit level 5 squares at 390×844.
- **Departures from the definition:**
  1. The definition gated levels 1-2 on a basic solver. Over 3000 seeded 5×5 attempts, 77 had a unique answer and none of them was finished by the basic rules alone (22 by the advanced rule). So levels 2 and 3 both use the advanced rule ("k patches inside k rows or columns") as the human gate; level 1 uses the basic rule only.
  2. The definition's sample 5×5 and 6×6 boards are not solvable by the human solver, so the audited fallbacks (`FALLBACK` in `logic.ts`) are two new balanced boards found by seeded search.
  3. Seeded generation at level 3 needs up to about 12000 bounded attempts (about 25 ms per round on the author's Mac).
- **Level 4, *The big meadow* (grown-up, added 2026-11-28):** a seeded search finds a unique, rule-solvable 7×7 meadow about once in 50,000 tries, too slow for a phone, so `BIG_MEADOWS` holds 24 audited boards and a round picks one and transposes, mirrors or flips it (192 meadows; the tests check all of them). Plays like level 3 (paw marks, Lamp off until turned on, remembered per level). Squares are 64 units or more on every upright view (the grown-up floor), and the how-to adds the "patch inside one line" tip.
- **Level 5, *Big meadow par* (grown-up):** start on Meadow 01, then choose the earliest unfinished meadow or replay a numbered board from Finished meadows. Each board has a fixed orientation and a par of two or three hints from its reference solve. A hint first points to any bunny that needs moving. A reserved-line hint outlines the lines, circles the candidate squares in their patches and crosses out squares ruled out by the deduction. Only shown hints count toward par. Finishing always earns a sticker and keeps the lower hint count for that board on the active profile. After all twelve, the shelf opens directly.
- **Checks:** the [levels 1–3 verification](../verification/2026-11-20-bunny-patches-levels-1-3.md) covers the opening ladder. The [level 5 verification](../verification/2026-12-05-bunny-patches-level-5-big-meadow-par.md) covers deduction, rotation, replay and offline backup and restore.
