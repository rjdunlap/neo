# Crossword level 7, *Read the clue* (definition)

Documentation packet, 2026-12-07, branch `claude/define-crossword-upper-school`, [PR #2889](https://github.com/rjdunlap/neo/pull/2889), source base `7ea468311`. From [Crossword's What comes next](crossword.md#what-comes-next) and the [puzzle-pages study](../deep-dives/subjects/puzzle-pages.md#crossword) ("upper school and grown-up: a fully checked American 5×5"). **Built 2026-12-07** on `claude/crossword-read-the-clue` ([PR #2904](https://github.com/rjdunlap/neo/pull/2904)); as built, see [the game page](../games/crossword.md). The build is one session ("new levels on an existing interaction", plus one new clue kind) and writes the clues itself.

The fun is the same as the mini's: a small full grid where every letter belongs to two words, so each word she finishes hands her letters for the next. The learning is reading a short written clue (or hearing it), spelling its answer, and using crossings to check a guess. It is the top of `school`, for the older end of the band (about 8–12), between level 4's spoken riddles and the grown-ups' typed minis.

## What it is

| | |
| --- | --- |
| Level | **7**, *Read the clue*. Levels 5 and 6 stay the grown-up rungs; no level is renumbered |
| Bands | `school` only, as its top: `LEVELS.school` becomes `{ min: 2, max: 7, order: [2, 3, 4, 7] }`. A plain `max: 7` would put the 64-unit keyboard levels 5–6 into school play. Pre-K and grown-up ranges are unchanged |
| Plan | `planFor(7)` returns a new plan: written clues, a frozen grid, every letter square blank, bank decoys as below. `planFor` clamps to `PLANS.length`, so the plan table gains a seventh entry |
| Scene | The children's drag scene (`game.ts`), not `grownup.ts`: tiles from a bank, 100-unit squares and tiles, the same per-word judging |
| Grid | One of six frozen, fully checked 5 by 5 grids, each 10 words of three to five letters, picked with the seeded RNG |
| Clue | A written clue in a clue bar, **read aloud automatically** whenever a word becomes active; a speaker key repeats it |
| Input | The active word's missing letters plus decoys, at most **6 tiles** (two decoys, or one when all five letters of a five-letter word are missing) |

## The grids

Six authored grids in `parseGrid`'s row format (`#` a block), in a table beside `MINIS` in `clues.ts` (for example `SCHOOL_MINIS`), each with a written clue for every across and down word. They are not level 6's minis: those use grown-up words (wage, boast, acre, ebb, gulf, apt, rye, gel), so the school grids are their own set.

**Feasibility (checked for this definition).** A fill search over the two staircase block patterns level 6 already uses (`##...` / `#....` / `.....` / `....#` / `...##` and its mirror) and the open-corner pattern (`#...#` / `.....` ×3 / `#...#`) used:

- 290 three-letter and 643 four-letter everyday words, listed by hand for this definition;
- 415 five-letter words: Word Code's hand-chosen `ANSWERS`, less about 180 that are abstract or adult for school (for example *debut*, *ratio*, *realm*, *civic*, *essay*, *mercy*, *tribe*);
- every word checked against `BLOCKED` forwards and backwards, no word used twice in a grid.

It found **260** fills of the first staircase, **42** of its mirror and **none** of the open-corner pattern. 28 fills use no word from a stricter list of short words a child would not clue easily (*the*, *nor*, *sod*, *orb*, *kin*, *ewe*, *dote* and similar); they are **14 distinct word sets** (a grid and its turned-over twin share one set). So six grids are comfortably available. The build picks them from this shortlist, which avoids repeating a centre word:

| Grid (rows, top to bottom) | Across and down words |
| --- | --- |
| `##ape` `#clay` `close` `aunt#` `bee##` | ape, clay, close, aunt, bee; cab, clue, alone, past, eye |
| `##sea` `#plan` `waist` `hide#` `one##` | sea, plan, waist, hide, one; who, pain, slide, ease, ant |
| `##two` `#soon` `shake` `hose#` `yet##` | two, soon, shake, hose, yet; shy, shoe, toast, woke, one |
| `##who` `#sail` `third` `rose#` `yet##` | who, sail, third, rose, yet; try, shoe, waist, hire, old |
| `act##` `dart#` `drain` `#dime` `##let` | act, dart, drain, dime, let; add, card, trail, time, net |
| `fed##` `oars#` `great` `#name` `##men` | fed, oars, great, name, men; fog, earn, dream, same, ten |
| *spares:* `##cry` `#shoe` `toast` `ease#` `ape##`; `toe##` `wall#` `orbit` `#sofa` `##web` | |

The build may swap a grid for another fill from the same search if a word proves hard to clue for a child. The search is reproducible from this description: a most-constrained-slot backtracking fill over the lists above, rejecting a crossing that completes a run not on the list.

**Clues.** Plain, family-friendly, one per word, **at most 40 characters** (so two lines fit the upright bar and three the landscape panel), never containing the answer or a word from it, and readable by a seven-year-old with help: concrete definitions ("Your mom's or dad's sister" for *aunt*, "A buzzing insect that makes honey" for *bee*), not crossword shorthand ("Brag", "Otherwise"). A fill-in-the-blank phrase is welcome where it is clearer ("Ready, steady, ___!"). Small words get a concrete clue too ("The number after nine" for *ten*).

## Screen and controls

- **Selecting.** Tap a square: its across word becomes active (outlined at once) and its clue is read; tap the same square again for the down word. In a fully checked grid every square has both, so the second tap always switches. Squares carry the small standard numbers (as levels 5–6). No previous/next arrows: the grid itself is the clue list.
- **Clue bar.** "3 Across: clue text" in the bar, with a speaker key (100 by 100) that repeats the clue through `cw.clue` (free, never required). The automatic reading on selection is free too.
- **Filling.** As levels 3–4: drag a bank tile into a square (`draggable`, riding above the finger), a tile dropped near a blank square snaps to the nearest one, a square's tile can be dragged back out, a tile dropped on a filled square sends the old one back. Each tile says its letter's name on touch-down. Letters already placed by a right crossing word stay and are locked.
- **Bank.** The active word's missing letters plus two decoys, capped at six tiles (one decoy when five letters are missing). Decoys never complete any word in the grid and are never a letter that a missing square of the active word needs.

**Layout plan** (logical units from `view`; the build proves it with a test like `upright.test.ts`, at every `UPRIGHT_VIEWS` entry plus the `short` 375 by 601 and `minimum` 768 by 1024 views, and at 1024 by 768):

- **Upright, minimum 768 by 1024:** clue bar x150–744, y110–210, right of the round buttons as in `phoneCrosswordLayout` (text x160–634, speaker x644–744); grid 5 × 100 with 4-unit gaps = 516, at x126–642, y226–742; bank two rows of three at the level-3 positions (centres x202/314/426, rows centred y800 and y908, so tiles span y750–958); Help 120 by 100 centred at x658, y854. The bank's second row reaches below `v.h - 114` (910), where the round's hear-again button starts on the lower left; the build reads that button's hit area and the guide's corner from the shell and keeps the bank (x ≥ 152) clear of both, which is the test's job, not this plan's. On a taller phone (390 by 844 is 768 by 1662) the spare height goes between bar, grid and bank, not into larger squares.
- **Landscape, 1024 by 768:** grid x180–696, y176–692 (clear of the pet corner x0–160, y548–768); a right panel x716–1016: clue text y150–220 (three lines), speaker x716–816 and Help x832–952 at y230–330, bank two columns of three at x812–912 and x920–1020, rows y346–450, 454–558, 562–666. Wider windows centre the grid in the left part.
- Nothing shrinks to fit; a view where this does not hold is a failing test, not a smaller square.

## Accounting, help and finishing

The children's rules (levels 1–4), not the grown-ups' whole-grid check:

- **Trying is free:** moving tiles in, out and between squares, selecting words, hearing clues.
- **A full word is judged** when its last blank fills. A right word sounds its letters and locks; a right crossing square is judged once even when it completes two words. A wrong full word is **one miss**: a soft boing, its wrong tiles hop back to the bank, right letters and locked crossings stay, and the pet says what it spelled and repeats the clue ("That spells *hike*. Listen again: …", one slotted line).
- **Two misses on the same word** glow its next right square and tile (automatic, not a hint, never blocking a touch).
- **Help** clears wrong tiles in the words through the selected square and places one right letter in the active word, preferring a crossing: one hint each, never a miss. Repeated Help finishes any word, so there is no way to be stuck.
- **Finishing:** the last right word calls `ctx.finish({ misses, hints })` once; one sticker, including with help. Ten words a round means misses add up toward the struggling threshold, which is intended: each judged word is an answer. Two struggling rounds step down to level 4.

## Speech, how-to and ghost finger

- **New slot-free line:** `cw.seven`, the instruction (`ctx.instruct`): "Tap a square to hear its clue, then fill in the word." `cw` is in `scripts/voice-clips/clips.mjs`'s `PREFIXES`, so it needs a rendered clip; the build shipped it as `cwclue.seven` on device speech, since scheduled runs cannot run the voice model, and Next ten line 2759 renames it back and renders the clip.
- **Slotted lines (device speech, no clip):** the clue reading reuses `cw.clue` (`{clue}`); the miss line is a new slotted line such as `cw.wrong.7` ("That spells {spelled}. Listen again: {clue}"). The build may add more slotted lines without a render.
- **How-to card (level 7):** tap a square to hear its clue; drag the letters in; every letter is in two words. **Ghost finger:** `autotouch()` taps a square, waits for the clue, then drags each right tile into the active word through the real controls; it never edits the grid or calls `finish`.
- **Grown-ups' page wording:** "reads short written clues and spells the answers, using crossing letters to check"; no school or brain claim.

## Rule tests

Each school grid is 5 by 5; every letter square is in an across and a down word of three to five letters (fully checked, no two-letter runs); blocks are symmetric when the grid turns half round; every run is a word with a clue; no word repeats within a grid; nothing on `BLOCKED` reads in any run forwards or backwards; no grid repeats a level-6 mini. Every clue is at most 40 characters and contains neither its answer nor the answer's letters as a word. The bank always holds the active word's missing letters, at most six tiles, and its decoys complete no word. A crossing is judged once. Help's letter is always right, prefers a crossing, and repeated Help finishes every word. `LEVELS.school.order` is `[2, 3, 4, 7]`, the grown-up range is still 5–6, and a saved school level 5 or 6 (from a pin or band change) lands on the nearest listed level as `difficulty.ts` already does. The layout test above.

## Check tier

New levels on an existing interaction, with one new clue kind: `npm run typecheck`, the crossword rule and upright tests, `content-barrels` and `game-docs`, one filtered browser play of level 7 (one wrong word, one Help, one portrait screenshot), `fingerdemo` at level 7, and the voice render. No build unless shared files change. Whether a seven-year-old can read the clues, and device speech of the clue reading, stay for a person.

## Defaults (October 23 standing rules)

1. **Level 7, school top**, `order: [2, 3, 4, 7]`; the grown-up levels keep their numbers.
2. **Letter bank, not a keyboard.** A 26-key keyboard at 100 units does not fit beside or under a 516-unit grid.
3. **Frozen grids** from the shortlist above, clued in the build.
4. **Clues read aloud on selection**, so reading is supported, never required.
5. **No new save field:** the round picks a grid by the seeded RNG, as level 6 does.
