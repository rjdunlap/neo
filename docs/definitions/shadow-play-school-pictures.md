# Shadow Play, school Shadow pictures: level 10 (definition)

**Status:** defined 2026-12-11 (READY line 5025, docs only, branch `claude/nightly-define-shadow-play-school-pictures`, [PR #3170](https://github.com/rjdunlap/neo/pull/3170)) from [Shadow pictures](shadow-play-pictures.md#open-decisions)' "Later, not here": "a school form with the lamp lit and face-on pieces only". Built 2026-12-11 (branch `claude/shadow-play-10-school-pictures`, [PR #3180](https://github.com/rjdunlap/neo/pull/3180)); its two new lines use the `shadowpicschool` prefix, on device speech until a voice pass renders them.

**Fun action and purpose:** the grown-up picture level, opened to the top of `school` the way levels 6–7 opened the skylines. The outline on the screen is a boat, a duck, a whale, a snail or a camel, and each rail holds one of that picture's own pieces. The lamp stays lit, so the shadow follows every slide, and the picture **comes alive by itself** (the boat rocks and sails, the duck bobs and quacks) the moment the shadow fills it. Every piece stays face-on: there is no turn, no Light and no miss. The learning is levels 6–7's rule (nearer the lamp is bigger, by whole times: ×2 at mark 6, ×3 at mark 4, ×4 at mark 3, ×6 at mark 2), now read on pieces that are not symmetric: the ramp and the slope are tallest at one edge, so the height that gives the mark is read off that edge. The picture also makes the sizes matter: a duck whose head is smaller than its body does not look like a duck.

## Identity and overlap

- **Levels 6–7** (school) deal skylines of the twelve block, tent and dome cut-outs. Level 10 keeps their screen, school layout, stepping handle, lit lamp and accounting, and changes only the cut-out sets and the reward.
- **Level 9** (grown-up) deals the same five pictures with the lamp dark, turns and a Light check. Level 10 deals only level 9's **face-on** boards and plays them lit.
- **Tangram Town** (`tangram-town`) fills picture outlines with pieces placed on the outline; here nothing is placed, and the outline is filled by choosing each piece's distance from the lamp.
- **Not here:** turning (the one factor that is not a whole number); a dark-lamp school level; new pictures or pieces; a free "make your own creature" stage.

## Where it sits

Level 10, `school` only, the next free ID. It plays **after level 7**, the top of the school rung: its outlines are joined like level 7's, and reading a ramp or slope at its tall edge is one step more than reading a tent or dome at its middle.

```ts
export const LEVELS: BandLevels = {
  school: { min: 6, max: 10, order: [6, 7, 10] },
  grownup: { min: 1, max: 9, order: [1, 2, 3, 9, 4, 8, 5] },
};
```

Two smooth rounds at 7 step up to 10; two struggling rounds at 10 step back to 7. No saved level or pin is renumbered, and grown-ups never play 10. `index.ts` adds 10 to `entryLevels` (`[6, 7, 10]`), so a school 10 carried into `grownup` by a birthday or a pin starts that band at level 1 through `landing` (`src/progress/difficulty.ts`), as a 6 or 7 does now. `describeLevel(10)`: "Shadow pictures (school): the lamp is lit; slide each piece until the shadow fills a picture of an animal or a boat, then watch it come alive". The age note stays levels 6–7's "about 11 and up".

## The pool

Level 9's five pictures and pieces, unchanged ([the pictures](shadow-play-pictures.md#the-pictures)): every arrangement passes whole squares, joined, reads as the picture, every piece shows (strictly tallest in at least 8 of the 96 columns) and one answer. Level 10 keeps **only the face-on boards** of those pools:

| Picture | Face-on boards | Solution marks (left, middle, right rail) |
| --- | --- | --- |
| boat | 10 | 222, 232, 323, 333, 343, 424, 434, 444, 626, 636 |
| duck | 14 | 222, 223, 322, 323, 332, 333, 422, 423, 432, 433, 622, 623, 632, 633 |
| whale | 18 | 322, 323, 324, 326, 422, 423, 424, 426, 433, 434, 436, 622, 623, 624, 626, 633, 634, 636 |
| snail | 17 | 222, 223, 322, 323, 324, 332, 333, 422, 423, 424, 432, 433, 622, 623, 624, 632, 633 |
| camel | 19 | 222, 223, 232, 233, 242, 322, 323, 332, 333, 342, 422, 423, 432, 433, 442, 622, 623, 632, 633 |

**78 boards** in all, the face-on counts level 9's definition recorded (10, 14, 18, 17, 19). Each was checked twice while writing this definition, with a throwaway vitest file over the built `logic.ts` on `origin/main` (not committed): every face-on board that passes filters 1–4 is also alone among the **64 face-on** arrangements of its picture (`sameShadow`), so with the lamp lit no other face-on arrangement can finish the board, and only the solution makes the picture come alive. In the boat, the stern and the bow always share a mark, because the picture needs them equally tall and both are 1 tall.

**Round.** Two boards a round, as at levels 6–7. The seeded RNG picks a picture other than the previous board's (the built `lastBoard[level]` already passes the last key on, and `pictureOfKey` reads the picture from it), so the two pictures of a round always differ and a round never opens on the picture the last round ended with. A board is drawn from that picture's face-on pool by rejection. Each piece starts face-on at a seeded mark that is not its solution mark (`startFor`). Resize and rotation keep the board and the arrangement.

## Routing in code

- `rulesOf(10)` returns **2**: no turns (`turns()`), the single rail order, level-2 start positions, `valuesAt` 3 (one mark hint per rail). `litAt(10)` and `steppingAt(10)` are **true**; `picturesAt(10)` is **true**; `takingTurnsAt(10)` false; `lampsAt(10)` the single lamp. `boardsPerRound(10)` is 2 through `litAt`.
- **The picture board.** `pictureBoardFor` deals `turned: false` for every piece when the level has no turns (`rulesOf(level) < 3`), and the pool test is unchanged (`inPicturePool`), so level 10 samples exactly the 78 face-on boards. `pictureDemoBoard` takes the level, so level 10's card board says level 10.
- **Raw checks in `game.ts`.** The instruction chain tests `this.school` first, so level 10 needs a picture branch inside it: `shadowpic.start.school` when the board has a picture, else `shadow.start.school`. The picture name is said after the instruction, as at level 9. `win()`'s picture branch finishes the round at once; at level 10 it plays the coming-alive and the done line, then, when a second board is left, moves to it like the skyline branch (`this.at++`, start arrangement, `lit` stays on, `busy` off), says `shadowpic.next` and then the second picture's name; after the second picture it finishes through the shell. The chip stays hidden (level 4 only), and the turn face and the Light button stay off as at levels 6–7.
- **Handles.** The school layout (`shadowLayout(view, true)`) and the stepping handle apply unchanged: a tap inside the 100-wide handle steps its piece one mark nearer the lamp, from 2 back to 6. Each handle draws its piece's outline as level 9 does. Sideways, the 52-unit chip is a label: the builder checks the piece's outline still reads on it in the sideways screenshot; if it does not, the chip shows only the piece, as levels 6–7 already allow for the size label.

## Moves, finishing, help and credit

As at levels 6–7, with the picture's own words:

- **Slide, tap a mark, tap the handle.** Dragging along the rail and tapping the row (nearest mark) work as now; a tap on the handle steps it. The first touch of each piece in a board says its picture size line (`shadowpic.size.{picture}.{piece}`, "The boat's sail: a tent, 2 wide and 2 tall."); a stepping tap does not repeat it.
- **Finishing.** The shadow follows every move. When it fills the picture, the picture comes alive (level 9's animation, about three seconds, run on `ctx.tw`, never a condition of finishing), the pet says the picture's done line, then the second picture. Nothing can be a miss: no Light, no boing, no counted miss.
- **Help** gives level 9's mark hint for the first rail from the left whose mark differs (`shadowpic.hint.{picture}.{piece}.{mark}`): "The bow's outline is 6 tall at its tall edge. The bow is 1 tall. 6 is 6 times 1, and 12 divided by 6 is 2. Slide it to mark 2." Repeating it with no change replays it free; each new hint counts once. From every start the walk needs at most **3** hints (checked over every pooled board and every start with each piece off its mark, in the same throwaway test).
- **Credit.** Misses are always 0, hints count, one sticker. Two hints in a round count as struggling, so a school player leaning on Help at 10 steps back to 7.

## Wording check (school, about 11 and up)

| Where | Words | Check |
| --- | --- | --- |
| Instruction (new `shadowpic.start.school`) | "Tonight the shadow makes a picture. Slide each piece, or tap it to move it one mark nearer the lamp, until the shadow fills the picture." | Levels 6–7's instruction with "piece" and "picture"; every word is on screen |
| Picture name (built, 5) | "Tonight's picture is a boat." | Literal |
| Between pictures (new `shadowpic.next`) | "One more picture. Nearer the lamp is bigger." | States the lesson, like `shadow.next` |
| Sizes (built, 15) | "The whale's tail: a slope, 2 wide and 2 tall." | "Ramp" and "slope" are drawn on the handle and named in the how-to |
| Hints (built, 60; level 10 reaches those of its 78 boards' marks) | "The sail's outline is 8 tall. The sail is 2 tall. 8 is 4 times 2, and 12 divided by 4 is 3. Slide it to mark 3." | Times tables to 6 and 12 ÷ 2, 3, 4 or 6, as at levels 6–7 |
| Done (built, 5) | "The boat sails away!" | Praise for the picture, not a score |
| `describeLevel` 10 | above | For grown-ups |
| Never at 10 | Light, the miss and check lines, the turn and swap hints, `shadowpic.start` (it says "tap Light"), the two-lamp lines | No Light, no turn, no swap, one lamp |

**Voice.** Two new slot-free lines under the `shadowpic` prefix (`shadowpic.start.school`, `shadowpic.next`). That prefix has had rendered clips since 2026-12-11 ([PR #3174](https://github.com/rjdunlap/neo/pull/3174)), so the clip test (`scripts/voice-clips/clips.test.mjs`) fails until the build renders these two lines too: run `node render.mjs` in `scripts/voice-clips` on a Mac in the same PR. The voice test checks that every line the 78 boards and their hint walks produce exists.

## How-to card, demo and ghost finger

- **How-to (`howto.ts`).** Level 10 reads, in order: the 6–7 drag step widened to `from: 6, to: 10` would also reach 8–9, so add a separate `{ from: 10, to: 10, text: 'Drag a piece along its rail, or tap it to step it one mark nearer the lamp.' }`; the unranged "Read sizes from the grid…" step; `{ from: 10, to: 10, text: 'The lamp is lit, so the shadow follows every slide. Each rail holds one piece of the picture. A ramp or slope is tallest at one edge: read its height there.' }`; finish `{ from: 10, to: 10, text: 'Each of the two pictures comes alive by itself when the shadow fills it.' }`; note `{ from: 10, to: 10, text: 'Sliding is always free. Help works out one piece’s mark. At school (about 11 and up): the lamp stays lit and nothing turns.' }`. The card stays under `howto.test.ts`'s 840 characters and avoids "later", "earlier" and "levels".
- **Demonstration.** Level 9's card board: the boat face-on at mark 3 (stern 8 × 4, sail 8 × 8, bow 8 × 4; marks 333 are in the face-on pool), the sail sliding from mark 6 to mark 3 while its shadow doubles, then the boat rocking with no Light tap.
- **Ghost finger.** `autotouch` drags the hinted handle (as at levels 6–7) and taps nothing else.

## Rule tests (`logic.test.ts` or `logic9.test.ts`)

- level 10's face-on pool counts per picture (10, 14, 18, 17, 19; 78 in all), every board face-on and in `inPicturePool`, and alone among its picture's 64 face-on arrangements;
- `boardFor(10)` deals only face-on boards, never the previous board's picture, and two boards a round differ in picture;
- `rulesOf(10)` 2, `litAt(10)`, `steppingAt(10)` and `picturesAt(10)` true, `boardsPerRound(10)` 2, `turns` off;
- `LEVELS.school.order` is [6, 7, 10]; stepping up from 7 reaches 10 and down from 10 reaches 7; a 10 carried into `grownup` lands on level 1; the grown-up order is unchanged;
- the hint walk on every level-10 board from every start finishes in at most 3 hints, each a `shadowpic.hint.*` key in `voice.ts`;
- the level-10 how-to board is in the boat's face-on pool; `describeLevel(10)`; level 9's counts (35, 32, 36, 38, 48) still pass.

## Check tier

**New level on an existing interaction** (a new pool filter over built pools, the two-board picture round, two new lines): `npm run typecheck`; `npx vitest run src/games/shadow-play src/content/howto.test.ts src/content/game-docs.test.ts src/games/registry.test.ts src/games/upright-catch-up.test.ts`; the filtered `shadowplay` browser suite with one level-10 case at 390 × 625 with captions (finish the first picture by handle taps and watch it come alive, follow Help once on the second, rotate, finish with one sticker); `BROWSER_SUITE=fingerdemo FINGER_ONLY=shadow-play FINGER_BAND=school FINGER_LEVELS=10`; one upright 390 × 844 screenshot of a picture finished and one sideways screenshot showing the 52-unit chips.

### Expected files

`src/games/shadow-play/logic.ts` (`LEVELS`, `rulesOf`, `litAt`, `steppingAt`, `picturesAt`, face-on dealing in `pictureBoardFor`, `pictureDemoBoard(level)`, description), `game.ts` (school picture instruction, two-picture `win()`), `index.ts` (`entryLevels`), `howto.ts`, `voice.ts`, the rule and voice tests, the shadow-play browser suite, `docs/games/shadow-play.md` and `npm run game-docs`, READY line 5035's count.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **One picture a round or two.** Default: two, as at the lit levels 6–7, since a lit picture finishes quickly and the coming-alive is the reward. Alternative: one, like level 9.
2. **Where it sits.** Default: after 7, the top of school. Alternative: between 6 and 7; not chosen, because every picture is a joined outline like level 7's and adds the tall-edge reading.

## Source check

Nothing new was opened. The light model and the pictures are [level 9's](shadow-play-pictures.md#source-check); the counts above were re-derived from the built code on `origin/main` (commit `aeb0c2a65`), not taken from level 9's definition.
