# Sum Crates

<!-- generated: from src/games/sum-crates; edit the text below the end mark (npm run game-docs) -->

**ID:** `sum-crates` · **Land:** Lantern Lake · **Ages:** pre-K–grown-up · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** Partitions of a number: which fruit pairs and triples make a sign, and using a crossing line to decide between them

| Band | Levels, easiest first |
| --- | --- |
| pre-K | 5–6 |
| school | 1–2 |
| grown-up | 3–4 |

| Level | Plays like |
| --- | --- |
| 1 | Two lines cross: four or five crates, every line two crates long, fruit 1 to 5 |
| 2 | A longer line: six or seven crates, lines of two or three, fruit 1 to 6 |
| 3 | Nine and no repeats: ten crates in a 5×5 stack, lines of two to four, fruit 1 to 9 |
| 4 | The big stack: thirteen or fourteen crates in up to a 6×6 stack, lines of up to five, fruit 1 to 9 |
| 5 | Little crates: three or four crates, two in every line, fruit 1 to 4, a dot on the sign for every one |
| 6 | Five two ways: four or five crates in a step or a zigzag, two in every line, fruit 1 to 4, and a 5 that can be made two ways |

<!-- end generated -->

**Starts as:** a small stack of wooden crates with a number sign at the start of each row and column: she taps a crate and then a numbered fruit (or drags one in) so every line adds up to its sign with no fruit twice in the same line; the board has exactly one answer, found by using the crossing line to choose between the pairs that make a sign.

**Grows into:** lines of up to three crates and fruit 1 to 6 (level 2), then ten crates in up to a 5×5 stack with lines of up to four and fruit 1 to 9 (level 3, the grown-up band's first level), then *The big stack*: thirteen or fourteen crates in up to a 6×6 stack with lines of up to five (level 4, grown-up). Pre-K opens with level 5 *Little crates* ([definition](../definitions/sum-crates-two-fruit.md)) — three or four crates in a 2×2 stack, fruit 1 to 4, big signs with a dot for every one that say their number when tapped, and words without row or column, where every sign (3, 4, 6 or 7) has only one pair — and then steps up to level 6 *Five two ways* ([definition](../definitions/sum-crates-five-two-ways.md)): four or five crates in a step or a zigzag (level 1's shapes), fruit 1 to 4, the same big dotted signs and younger words, and at least one 5 (which can be 1 and 4 or 2 and 3, so the crossing sign decides). A par and a "must contain" pencil mark are not defined.

## Design notes

- **Level 6, *Five two ways* (2026-12-09):** `SPECS[6]` uses level 1's 3×3 shapes (`crates: [4, 5], maxLine: 2`) with level 5's tray of fruit 1 to 4, adding two filters in `attempt`: `twoWay` (at least one line whose sign has more than one pair in the tray, so always a 5) and `oneSignPerSlot` (rejects the stair shape where two centred 100-unit signs share an empty corner). `LITTLE_LEVELS = [5, 6]` and `isLittle` replace `LITTLE`; `entryLevels` is `[5, 6]` so a saved 5 or 6 carried into school or grown-up lands on that band's easiest level. `FALLBACK[6]` is `#12 / 24#` (`rows: 2, cols: 3`). Hints on a 5 line play `sumlittle.twoways` (slotted device speech naming both pairs from `pairsFor`).
- **Level 5, the little crates (2026-12-08):** the signs are 100-unit badges centred on their line (off-axis, as on the older levels, two big badges would meet in the corner), so they can be tap targets clear of the crates; the older levels keep 50-unit badges and no sign tap. The hint names the pair ("7 is 3 and 4") from `pairOf`. A saved 5 carried into school or grown-up starts at that band's easiest level (`entryLevels`). Its instruction (`sumlittle.start`) plays as a Kokoro clip since 2026-12-08 ([PR #3024](https://github.com/rjdunlap/neo/pull/3024)); its four lines with a number slot stay on device speech, as every slotted line does.

Built from [the definition](../definitions/sum-crates.md), levels 1-3, upright from the first slice; level 4 added 2026-11-28 to give grown-ups a second level.

- **Boards** are generated in `logic.ts` from the seeded RNG: a connected shape of the level's crate count, a fruit for every crate with no repeat in a line, signs read off the fruit, kept only if an exhaustive search finds exactly one fill and a rule-only solver finishes it within a per-level cap on line eliminations (12, 24 and 40; a seeded sweep measured at most 7, 17 and 25). The solver is position-aware: for each line it keeps, in every crate, only the fruit that some way of making the sign with distinct fruit still allows. Its steps are the hints and the ghost finger's route. The stack is trimmed to its own bounding grid, so a level 1 board of four crates is a 2×2 and one of five is a 3×3.
- **Level 4, *The big stack* (grown-up):** a random search finds a unique, rule-solvable 13- or 14-crate stack about once in tens of thousands of tries, too slow for a phone, so `BIG_STACKS` holds twenty audited stacks (rule-only solver 17 to 28 eliminations, cap 36) and a round picks one and transposes or mirrors it by seed (80 stacks, same answers). The gated generator now runs the rule-only solver before the exhaustive count, since a board that solver finishes has one answer. Up to 6×6 upright at 64 units or more on every phone view; the how-to adds a tip for small and large signs.
- **Placing:** tap a crate (a ring shows) and then a fruit; tap a filled crate and its fruit goes back and the crate is chosen; a fruit tapped with no crate chosen chooses the first empty crate. Dragging a fruit onto a crate works the same and the dragged fruit always glides home, so the tray never runs out. Placing and removing are never judged.
- **Read-back:** a line that is full and wrong shows the number it made under its sign and says "this makes N, we need M" once; a repeated fruit wobbles and is ringed. Both are free.
- **Misses and hints:** a full stack with a wrong line is one miss; the identical stack judged again is free and a changed one counts again; after two misses the glow hint appears (counted as a hint) and the Hint button counts once per press. A fruit that is not in the answer is the hint's first target ("take it back").
- **Fruit art:** `fruit()` from Fruit Sums (exported, with a new `dots` option that shows the number as dots under a smaller numeral) with one colour for each number 1 to 9.
- **Layout:** `layout.ts` is pure. Upright, the heading, stack and tray stack from the top, Hint sits at the foot right clear of the guide, and when the caption comes as a bubble the stack and tray stay above it. Crates and tray fruit are 100 units or more at school; on the shortest captioned phone the grown-up level shrinks them together, never below 64. The thumbs table records 50.8 px for tray fruit and the button.
- **Finish:** the loaded crates hop in a wave, one sticker through `ctx.finish`. The definition's cart is not drawn.
- **Not built yet:** tapping a sign to hear it read ("seven across"): a sign is a 50-unit badge and a larger hit area would take taps from the crates beside it.
- **Checks:** the `sumcrates` browser suite (`SUMCRATES_ONLY=upright` for the 390×844 phone check, `SUMCRATES_ONLY=little` for level 5, `SUMCRATES_ONLY=twoways` for level 6) and the ghost-finger demo (`FINGER_ONLY=sum-crates`).
