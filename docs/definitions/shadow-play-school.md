# Shadow Play, levels 6–7: the school opening with the lamp lit (definition)

**Status:** defined 2026-12-08 (READY line 2969, docs only, branch `claude/define-shadow-play-school`, [PR #2971](https://github.com/rjdunlap/neo/pull/2971)) from the [levels 1–4 definition](shadow-play.md#build-batches)'s later proposal "a school opening at the top of `school`, with whole-number scales only and the lamp lit". **Built** 2026-12-08 (branch `claude/shadow-play-school`, [PR #2978](https://github.com/rjdunlap/neo/pull/2978)); the build slice is at the end.

**Fun action and purpose:** the same Lantern Night shadow show, opened to the top of `school`. The lamp stays lit, so the shadow moves while she slides each cut-out along its rail, and the skyline finishes by itself when the shadow fills the outline. Level 6 *Near and far* deals skylines whose three parts stand apart; level 7 *Joined skyline* deals skylines whose parts touch or overlap, so she reads where one shadow hides the next. The learning is the first idea of the game: a cut-out nearer the lamp casts a bigger shadow, and the size goes by whole times (×2 at mark 6, ×3 at mark 4, ×4 at mark 3, ×6 at mark 2). There is no turning, no Light check and no counted miss.

## What "whole-number scales only, the lamp lit" means

Every mark already gives a whole scale: a cut-out at mark *d* casts a shadow 12 ÷ *d* times its size, which is 6, 4, 3 or 2 ([the light model](shadow-play.md#the-light-model)). The only factor that is not a whole number is the **turn**, which halves a shadow's width (so a turned cut-out at mark 4 is ×1.5 across). The school levels therefore keep every cut-out **face-on**. "The lamp lit" is level 1's lamp: the shadow follows every slide, there is no Light button, and nothing can be a miss.

## Why new levels and a school layout, not level 1 opened as it is

The first reading of the proposal is to add `school` to level 1's bands. It fails the target rule. AGENTS sets **100 logical units** for every target in every band but `grownup` (64). Measured with `shadowLayout` on the upright test's views (layout probe 2026-12-08, `src/games/shadow-play/layout.ts` on `origin/main`):

| View | Row (the whole rail row takes a tap) | Handle (drag and tap) | Chip | Marks 2, 3, 4, 6 from the lamp | Help |
| --- | --- | --- | --- | --- | --- |
| Upright phone 390 × 844, small, tall, captioned 375 × 667, short 390 × 625 (all 768 wide) | 744 × 108 | **96** × 100 | 100 | 101, 152, 203, 304 (apart 51, 51, 101) | 250 × 100 |
| Sideways phone 625 × 390 (1,231 × 768) and sideways tablet 1024 × 768 | 362 × 164 | **64** × 156 | 64 | 48, 72, 96, 144 (apart 24, 24, 48) | 168 × 100 |

The rows and Help pass. The handle does not: 96 units wide upright and 64 sideways. A tap on the row moves the cut-out to the **nearest mark**, and those zones are as narrow as the marks are apart (51 upright, 24 sideways). That precision is the drawn-to-scale rail, which is the lesson, so it stays. It does not count as a 100-unit target: a row tap is a shortcut, like dragging, and every mark must also be reachable through a target that is 100 units in both directions.

**The school layout** (`shadowLayout(view, school)`; the grown-up layout does not change):

- **The handle is 100 wide** in both orientations (upright 100 × 100, sideways 100 × 156).
- **Tap the handle to step it.** At levels 6–7 a tap on the handle moves its cut-out **one mark nearer the lamp** (6 → 4 → 3 → 2), and from mark 2 back to mark 6. Four taps at most reach any mark through a 100-unit target. A 100-wide handle covers its neighbouring marks (sideways a handle at mark 3 spans 25–125, over marks 2 and 4), so at levels 6–7 **any tap inside the handle steps it**, even one over a neighbouring mark; only a row tap outside the handle goes to the nearest mark. Built, a tap on the handle goes to the nearest mark under the finger (`nearestMark(downX)` in `game.ts`); the school levels replace that with the step. At the grown-up levels the same tap re-says the size (levels 1–2) or turns (3–5), as built.
- **Sideways, the chip shrinks to 52 with no gap before the lamp.** Chips are only tapped at level 4, so at levels 6–7 the chip is a label, not a target. The rail then spans 300 units (lamp at the row's left + 56, screen at + 356): marks at 50, 75, 100 and 150, at least **25** apart (the built test's floor is 24); a handle at mark 2 starts exactly at the chip's right edge; a handle at mark 6 ends at + 256, inside the 362-unit row. The chip's size label keeps its 21-unit font, and the builder checks it still fits the 52-unit chip on the sideways phone screenshot; if it does not, the size stays on the handle (where it is already drawn as squares) and the chip shows only the cut-out.
- **Upright needs only the wider handle.** With the handle 100 wide, a handle at mark 2 starts at the lamp + 51, clear of the chip (which ends 26 units before the lamp), and at mark 6 ends at the lamp + 354, inside the row.
- **No Light button** at levels 6–7 (as at level 1), so Help is the only button below the rails; it stays where it is.

The upright test gains a school case on every view above: rows, handles and Help at least **100** in both directions (`uprightProblems(view, targets, 100)` with the handles added to the targets), clear of the shell and of the caption bubble as now; marks at least 24 apart, the handle at mark 2 clear of the chip, the handle at mark 6 inside the row.

## Identity, bands and placement

- **New level IDs 6 and 7, `school` only.** `LEVELS` becomes `{ school: { min: 6, max: 7 }, grownup: { min: 1, max: 5 } }`; `index.ts` changes `bands` to `['school', 'grownup']` and adds `entryLevels: [6, 7]`, so a birthday or pin that carries 6 or 7 into `grownup` starts that band at level 1 (`landing` in `src/progress/difficulty.ts`), not at the top. Two smooth rounds at 6 step to 7; two struggling rounds at 7 step back to 6. Grown-ups never play 6–7, and no saved level or pin moves.
- **Top of `school`, no gate.** Under standing rule S2 ([decision record](../archive/DECISIONS-2026-10-23.md#standing-rules)) older content sits at the top of `school` with an age note and no gate. The [theatre and puppetry study](../deep-dives/subjects/theatre-puppetry.md#candidates-and-recommended-order) lists Shadow Play (TP6) for audiences G and M (11–14); the game page, README row and how-to `note` say **"about 11 and up"**.
- **Home stays Lantern Lake.** Add Shadow Play to the `lantern-lake` comment in `src/content/lands.ts` that lists the grown-up puzzles opening levels to school (Island Bridges, Lantern Lights, Pond Conga, Word Search, Observatory Files, Truth Bridge, Fence the Field). Wonder Woods lists it by subject, as it does the others; the region stays Tinker Lab and the challenge Space.
- **Overlap.** Light Lab (`light-lab`, Tinker Lab, school) bounces a beam off mirrors and has no shadows or sizes. Size Parade orders things by size but has no light. Nothing in `school` scales a shape by its distance from a lamp. The notebook's younger [Shadow Stage](../IDEAS.md#candidates) stays a separate later proposal.

## The levels

The light model, the cut-outs, the marks, the whole-squares filter and the two words *apart* and *joined* are unchanged from [the light model](shadow-play.md#the-light-model).

| Level | Lamp | She sets | Pool | Boards | Boards a round |
| --- | --- | --- | --- | --- | --- |
| 6 · *Near and far* | Lit | Each rail's mark | Level 1's: face-on, apart | **44,496** | 2 |
| 7 · *Joined skyline* | Lit | Each rail's mark | Level 2's: face-on, joined, one answer among the 64 face-on arrangements | **30,516** | 2 |

Both counts are the ones `logic.test.ts` already asserts for levels 1 and 2 (`near: 44496`, `dark: 30516`); the school levels reuse those pools and need no new enumeration. Level 7 keeps the one-answer filter even though the lamp is lit, so a skyline finishes only on its solution and the hints always name one mark. As at level 1, each cut-out starts face-on on its own rail at a seeded mark that is not its solution mark; each round samples with `ctx.rng` and never repeats the previous round's board; resize and rotation keep the board and the arrangement.

**What each level asks.** Level 6 teaches the rule by play: nearer is bigger, and the shadow at mark 3 is twice the shadow at mark 6. Level 7 adds reading a joined outline back into its parts. A part's hidden edge shows itself as she slides, because the lamp is lit; the hint says the working from the part's visible height.

## Moves, finishing, help and credit

- **Slide, tap a mark, tap the handle.** Dragging a handle along its rail and tapping the row (nearest mark) work as at level 1; tapping the handle steps it (above). The first touch of each cut-out in a board says its size ("A tent, 2 wide and 2 tall."); a tap that steps does not repeat it, because the size is drawn on the handle as squares.
- **Finishing.** The shadow follows every move and the board finishes by itself when the shadow fills the outline, then the second board of the round. Nothing can be a miss: there is no Light, no boing and no counted miss.
- **Help** gives the level-1/2 mark hint for the first rail from the left whose mark differs: it highlights the rail and its part of the outline and says the working ("The middle outline is 6 tall. This tent is 2 tall. 6 is 3 times 2, and 12 divided by 3 is 4. Slide it to mark 4."). Repeating the current hint with no change replays it, free; each new hint counts once. Following hints reaches the solution in at most three hints (`valuesAt` 3), and the rule test's hint walk runs on both school pools.
- **Credit.** Misses are always 0, hints count, and the round finishes through the shell with one sticker. A round with two hints counts as struggling, so a school player who leans on Help at level 7 steps back to 6.

## Wording check (school, about 11 and up)

Every string reachable at levels 6–7, from `voice.ts`, `game.ts`, `howto.ts` and `describeLevel`:

| Where | Words | Check |
| --- | --- | --- |
| Instruction (new `shadow.start.school`) | "Slide each cut-out, or tap it to move it one mark nearer the lamp, until the shadow fills the outline." | One sentence, the whole rule. "Cut-out", "mark", "lamp" and "outline" are all pictured and labelled |
| Sizes (built, twelve lines) | "A dome, 2 wide and 1 tall." | Literal; the same squares are drawn on the handle |
| Hints (built `shadow.hint.<rail>.mark.*`) | "The left outline is 4 tall. This dome is 1 tall. 4 is 4 times 1, and 12 divided by 4 is 3. Slide it to mark 3." | Times tables to 6 and dividing 12 by 2, 3, 4 or 6, which an 11-year-old knows; the lit lamp lets her check each step by eye |
| Between boards (built) | "One more skyline. Nearer the lamp is bigger." | States the lesson |
| Finish (built) | "The shadow fills the outline. The show begins!" | Praise for the result, not a score |
| `describeLevel` 6 | "Near and far (school): the lamp is lit; slide three cut-outs until their shadows fill a skyline with gaps" | For grown-ups |
| `describeLevel` 7 | "Joined skyline (school): the lamp is lit; slide the cut-outs until the shadow fills a skyline whose parts touch" | For grown-ups |
| Never at 6–7 | Light, the miss lines (`shadow.miss.*`, `shadow.check.*`), the turn and swap hints, `shadow.hint.done`, the two-lamp lines | No Light button, no turn, no swap, one lamp; a finished arrangement wins before `hint.done` could be said |

No word is above an 11-year-old's everyday reading. The one rule in numbers ("12 divided by its mark") is said only in a hint and in the how-to goal, both after she has seen it happen.

**Voice.** `shadow.*` lines play on device speech unless the Kokoro clip list already renders them; the one new line is `shadowschool.start` as built (2026-12-08): `shadow` is a rendered clip prefix, so a `shadow.*` line without a clip fails the clip test, and the line takes an unrendered prefix as level 5's `shadowtwo.*` did (run `node scripts/content-barrels.mjs`; no Kokoro render during the feature slice). The voice pass (2026-12-08) renamed it to `shadow.start.school` and rendered its Kokoro clip, so it now plays the clip. The voice test adds it and checks that every line the two school pools and their hint walks produce has a voice line.

## How-to card, ghost finger, layout of the card

- **How-to (`howto.ts`).** Add:
  - a step `{ from: 6, to: 7, text: 'The lamp is lit, so the shadow follows every slide. Tap a cut-out to move it one mark nearer the lamp; from mark 2 it goes back to mark 6.' }`;
  - a step `{ from: 7, to: 7, text: 'The parts of the skyline touch. Slide until each part of the shadow is as tall as its part of the outline.' }`;
  - a finish `{ from: 6, to: 7, text: 'Each of the two skylines finishes by itself when the shadow fills the outline.' }`;
  - a note `{ from: 6, to: 7, text: 'Sliding is always free. Help works out one rail’s mark. At school (about 11 and up): the lamp stays lit and nothing turns.' }`.

  The built ranged lines (`1–1`, `1–2`, `2–2`, `2–5`, `3–5`, `4–4`, `5–5`) do not reach 6 or 7. The two unranged steps do: "The first touch of a cut-out says its size." stays, but "Drag a cut-out along its rail or tap a numbered mark." contradicts the stepping handle, so the build ranges it to `from: 1, to: 5` and adds `{ from: 6, to: 7, text: 'Drag a cut-out along its rail, or tap it to step it one mark nearer the lamp.' }`. The card stays under `howto.test.ts`'s 840 characters at both levels and avoids its forbidden words.
- **Demonstration.** Level 6 shows level 1's demo (a tent slid from mark 6 to mark 3 while its shadow doubles); level 7 shows level 2's demo board, slid into place with the lamp lit, finishing by itself.
- **Ghost finger.** `autotouch` drags the hinted handle as at level 1 and taps nothing else (there is no Light at 6–7).

## Build slice

**`shadow-play 4`, levels 6–7, the school opening:** after this definition merges.

- **Rules by level, not by number.** The built code reads the level number directly in many places, and 6 and 7 would fall into the grown-up branches. Add two helpers in `logic.ts` and use them at each site:
  - `rulesOf(level)`: 6 → 1, 7 → 2, otherwise the level. Use it in `turns()` (`level >= 3` would turn on turning at 6), `poolCandidate` (`level < 3 && turned`, `level === 1 → apart`), `cutoutOrders`, `startFor`, `boardFor`'s `turned` (`level >= 3`), `valuesAt`, `missLine`, `demoBoard` and the hint helpers.
  - `litAt(level)`: true at 1, 6 and 7. Use it in `game.ts` where the lamp and finishing key off `=== 1` (the initial `lit` and the reset after a move and after resize, the live redraw while dragging, the auto-finish, the guard that keeps Light from running, `lightButton.node.visible`, the instruction choice and `autotouch`'s Light tap) and in `boardsPerRound` (2 at 1, 6 and 7).
  - The handle tap (`drag.tapped`): at 6–7 step one mark nearer the lamp; at 3–5 turn; at 1–2 re-say the size, as built. `chip.visible` stays level 4 only, and the `level >= 3` drawing branches (turn face, diagnostic) do not apply at 6–7.
- **Changes:** `logic.ts` (`LEVELS`, the two helpers, the descriptions), `layout.ts` (the school layout above), `game.ts` (the helpers and the handle step), `voice.ts` (`shadowschool.start`, since renamed `shadow.start.school`), `howto.ts` (the lines above and the range on the drag step), `index.ts` (`bands`, `entryLevels`), `src/content/lands.ts` (comment), `upright.test.ts`, `logic.test.ts`, `voice.test.ts`, `docs/games/shadow-play.md` and `npm run game-docs`.
- **Checks (new levels plus one new gesture on an existing game):** `npm run typecheck`; `npx vitest run src/games/shadow-play src/games/registry.test.ts src/content/lands.test.ts src/content/howto.test.ts src/content/game-docs.test.ts src/content/barrels.test.ts`, with new cases: the school pools are levels 1 and 2's (counts 44,496 and 30,516; every pooled board face-on), no turn is open at 6–7, two boards a round, the handle step cycles 6 → 4 → 3 → 2 → 6, a tap on the handle over a neighbouring mark steps it and does not jump to that mark, the hint walk on both school pools in at most three hints, voice coverage, the school layout on every view at **100** units, and the grown-up tests unchanged. **Browser:** extend `BROWSER_SUITE=shadowplay` with one `school` play at 390 × 625 with captions: at level 6 finish both boards by sliding and by handle taps, then at level 7 follow Help once, rotate, and finish with one sticker; one upright screenshot at level 7 and one sideways screenshot showing the 52-unit chip. `BROWSER_SUITE=fingerdemo FINGER_ONLY=shadow-play FINGER_BAND=school FINGER_LEVELS=7`. `npm run build` only if shared files change (the lands comment does not count).

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **One school level or two.** Default: two (6 apart, 7 joined), so school has a step up and a step back. Alternative: level 6 alone, with joined skylines left to the grown-ups.
2. **The age note.** Default: "about 11 and up", the study's M audience and Fence the Field's school note. Alternative: "about 9 and up", since the lit lamp lets a player solve by eye and the arithmetic is times tables to 6; not chosen, because the hints' "12 divided by 3 is 4" working is the level's learning and reads best a little older.
3. **How a school player reaches every mark through a 100-unit target.** Default: tapping the handle steps it one mark nearer the lamp, wrapping from 2 to 6. Alternatives: two step buttons per rail (no room sideways, where the column is 362 wide with three rails); or only marks 3 and 6 (×4 and ×2), which still leaves them 75 apart sideways, under 100.

## Source check

Nothing new was opened. The light model's source check stands as recorded in [levels 1–4](shadow-play.md#source-check). The target sizes, mark positions and caption bands above were read from `layout.ts`, `upright.test.ts` and `caption-layout.ts` on `origin/main` (a temporary probe test, not committed); the pool counts are the ones `logic.test.ts` asserts.
