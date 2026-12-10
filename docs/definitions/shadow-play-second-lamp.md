# Shadow Play, A second lamp: level 5 (definition)

**Built:** level 5 (PR #2861); no later level is defined here, so a later builder reads “Open decisions”.

**Status:** defined 2026-12-06 (docs only, branch `claude/nightly-define-shadow-play-second-lamp`, [PR #2859](https://github.com/rjdunlap/neo/pull/2859)) from the [levels 1–4 definition](shadow-play.md#build-batches)'s later proposal "a second lamp, or a lamp that slides". Built 2026-12-06 in [PR #2861](https://github.com/rjdunlap/neo/pull/2861).

**Fun action and purpose:** tonight the show has **two lamps** standing side by side at the end of the table. Every cut-out now throws **two shadows**, one from each lamp, and where they overlap the screen is fully dark; where only one lamp is blocked it is a paler half-shadow. The outline on the screen shows both: the dark core and the pale edge around it. She sets each cut-out's mark and turn as at level 3 and lights both lamps to check. The new thing to see is that **the nearer a cut-out stands to the lamps, the further apart its two shadows sit**: at mark 6 they nearly cover each other, at mark 2 they are ten squares apart. That is why a shadow is crisp when the thing is near the wall and blurred when it is near the light. The learning goal is **two lights make two shadows, and their split grows with the same ratio as the size** (straight-line light and similar triangles, as at levels 1–4).

## Why not a lamp that slides

The proposal named a sliding lamp too. A worked enumeration rules it out: with the screen 12 marks from the lamp and cut-outs at marks 2, 3, 4 and 6, moving the lamp further back by any whole number of marks leaves at most one mark with a whole-number scale, so the outlines would leave the grid's whole squares. Two lamps side by side keep every scale and add only a sideways shift, which is a whole number of squares at every mark (below). The sliding lamp stays a later proposal and would need its own marks.

## The light model (`logic.ts`)

Everything from [the levels 1–4 model](shadow-play.md#the-light-model) stands: the 12-mark table, marks 2, 3, 4 and 6, the 24 × 12 grid, spots at 6, 12 and 18, the twelve cut-outs, the turn and the part shapes.

- **The lamps.** Level 5 has two point lamps at table height, one square to the left and one square to the right of the single lamp's place. Each rail still runs from the lamps' midpoint to its spot.
- **The shift.** By similar triangles, a lamp 1 square to one side moves a cut-out's shadow 1 × (12 ÷ *d* − 1) squares to the *other* side. So at mark *d* the two shadows of a part are each shifted from the spot by *s* = 12 ÷ *d* − 1 squares, one each way:

  | Mark | Scale | Each shadow off the spot | The two shadows' centres apart |
  | --- | --- | --- | --- |
  | 2 | ×6 | 5 | 10 |
  | 3 | ×4 | 3 | 6 |
  | 4 | ×3 | 2 | 4 |
  | 6 | ×2 | 1 | 2 |

  Every shift is a whole number of squares, so every edge of both shadows stays on a grid line whenever the part itself does.
- **Each lamp's shadow.** For the right lamp, a part is the same shape and size as at levels 1–4 but centred at spot − *s*; for the left lamp at spot + *s*. Each lamp's whole shadow is, at each column, the tallest of its three parts there.
- **Dark and pale.** A point of the screen is **dark** when both lamps are blocked there and **pale** when exactly one is. Per column, with heights *a* and *b* for the two lamps' shadows, the dark region runs from the bottom line to min(*a*, *b*) and the pale region from there to max(*a*, *b*).
- **Two shadows are the same** when both lamps' shadows match column by column, compared as at levels 1–4 (96 quarter-square columns, four decimal places). The enumeration below also compared what the eye sees (the min and max per column) and found the same single answer for every pooled board, so the per-lamp comparison is safe to use. It lets `oneAnswer` keep its coverage-mask method, run once per lamp: a part may be used only if it stays inside both lamps' outlines, and the chosen parts must fill both.
- **Off the screen.** Columns are compared only on the screen, as now. The pool filter below keeps every pooled board's two shadows wholly on it.

## The level

**Numbering and bands.** ID 5, `grownup` only: `LEVELS` becomes `{ grownup: { min: 1, max: 5 } }`. No saved level or pin moves. `describeLevel` row: "A second lamp: two lamps make two shadows; set the marks and turns so the dark and pale shadow fills the outline".

**What she sets.** As at level 3: each cut-out stays on its own rail, and she sets its mark (2, 3, 4 or 6) and its turn. That is 512 arrangements per board.

**The pool.** A board is in the level-5 pool when:

1. it is a level-3 candidate: every part whole squares, at least one cut-out turned, and **joined** in the level-1–4 sense (each neighbouring pair of parts' widths adds to 12 or more);
2. both lamps' shadows lie wholly on the screen: for each part, spot − *s* − *W* ÷ 2 ≥ 0 and spot + *s* + *W* ÷ 2 ≤ 24;
3. it has **one answer** among its 512 arrangements under two lamps.

**Pool count: 17,928 boards.** A brute-force enumeration made for this definition found 17,928 boards passing filters 1 and 2, and every one of them passes filter 3, compared either per lamp or by dark and pale. The building session's rule test re-derives the count. Most of level 3's 52,056 joined boards leave the pool because a big part near the lamps (mark 2) throws a shadow off the screen's edge once it is doubled; that is expected and keeps the screen tidy.

**Round.** One board a round, sampled with `ctx.rng` by rejection as at levels 2–4, never repeating the previous board. Each cut-out starts face-on at a seeded mark that is not its solution mark, as now.

**Lamps out until Light.** As at levels 2–4, the lamps are out at the start, the outline is on the screen and no shadow shows. **Light** lights both lamps.

## Screen and controls

- **Unchanged:** the screen's place, the rails, handles, numbered marks, Help and Light from level 3. No new control and no new gesture: drag or tap a mark to slide, tap the handle to turn.
- **Two lamps** are drawn side by side where the single lamp stands, the same paper lamp twice with a small gap. On a phone, where each rail row has its own lamp end, draw the pair at each rail's lamp end.
- **The outline** has two lines: the outer edge of the whole shadow as now (dashed), and the edge of the dark core as a **dotted** line inside it. Where a part's two shadows do not overlap at all (for example a turned block at mark 3: two 4-wide shadows whose centres are 6 apart), the outline shows two pale shapes with no dark core between them.
- **The shadow when lit:** dark core a soft dark fill, the pale edge a lighter fill with **diagonal hatching**, so dark and pale read apart without colour. Wrong-lit feedback keeps the level-3 marks: upright strokes where shadow falls outside the outline and level strokes where the outline is left uncovered, judged on the outer edge and the core edge both.
- **Upright phone and sideways:** the screen keeps its 24 × 12 grid, so the existing layout and its layout test stand. The building session checks one 390 × 844 phone screenshot and one sideways frame for the second lamp's room at the rail ends.

## Accounting, help and finishing

All as at level 3, with nothing new:

- **Light on a wrong arrangement** lights both lamps, shows the real two-lamp shadow over the outline and names the first rail from the left whose part differs, with the level-3 fault (too tall, too short, too wide, too narrow). A part's height still fixes its mark and its width still fixes its turn, so the existing `partFault` comparison stands. One miss per distinct wrong arrangement; relighting is free.
- **Help** and the second counted miss give the level-3 hints, left to right, mark then turn, with the same working ("The middle outline is 8 tall. This tent is 2 tall. 8 is 4 times 2, and 12 divided by 4 is 3. Slide it to mark 3."). The height is read from either of the part's two shadows. The hint walk reaches the solution in at most 6 steps.
- **On acceptance** both lamps glow, the windows light as now, and the pet says one new line about the split (below). The round finishes through the normal shell with misses and hints, one sticker.

## Rule tests (`logic.test.ts`)

- the shift *s* at each mark (5, 3, 2, 1) and that each lamp's part is the level-3 part moved by ∓*s*;
- the pool count **17,928** by enumeration, and that every pooled board passes all three filters;
- for a sample of pooled boards, the solution is the only accepted arrangement among 512, and two arrangements that differ only by one rail's mark give different two-lamp shadows;
- the how-to board below is in the pool;
- the hint walk on sampled boards and arrangements finishes in at most 6 steps;
- miss counting per distinct arrangement;
- `describeLevel(5)` and the `grownup` range.

## Ghost finger, how-to card, voice and registration

**How-to card (level 5):** the board with a **block 2 wide and 1 tall, turned, at mark 3** on the left (two 4-wide shadows, 4 tall, centres 6 apart, so two separate pale shapes), a **tent 2 by 2 at mark 3** in the middle (two 8-tall shadows with a dark core between) and a **dome 2 by 2 at mark 4** on the right (two 6-tall shadows, 4 apart). It is in the pool and has one answer. The card shows the tent sliding from mark 6 to mark 3: its two shadows grow taller and move apart. How-to text says "two lamps" and never mentions other levels (`howto.test` refuses "later", "earlier" and "levels").

**Ghost finger:** as at level 3, following the hint order, then Light.

**Voice.** `shadow` is a rendered clip prefix, so the new lines use a new unrendered prefix, `shadowtwo.*`, and play on device speech:

- `shadowtwo.start`: "Two lamps tonight. Each cut-out makes two shadows. Set the marks and turns, then tap Light."
- `shadowtwo.done`: "The nearer a cut-out is to the lamps, the further apart its two shadows."

Everything else reuses existing, rendered `shadow.*` lines: sizes, `shadow.check.{rail}.{fault}`, the mark and turn hints, `shadow.hint.done`, `shadow.done`.

**Registration:** none new; the game is already on Lantern Lake. The game page's level table regenerates with `npm run game-docs`.

## Co-play and off-screen

**Co-play:** one person reads the outline's dark core and pale edge off the grid; the other sets the rails. **Off-screen:** hold a hand between two torches and a wall, move it toward the torches and watch its two shadows move apart; then hold it near the wall and see them merge into one sharp shadow.

## Source check

Nothing new was opened: the model is the levels 1–4 similar-triangles model applied once per lamp. A real lamp is not a point; two point lamps are the simplest case of the half-shadow (penumbra) a wide light makes, and the wording says "two shadows" and "half-shadow", never "penumbra" to the child and never that the game is a physics simulation. The pool count, the shift table and the how-to board come from a brute-force enumeration made while writing this definition; the building session's tests re-derive them.

## Check tier

**New level on an existing interaction** (a second lamp drawn, a two-lamp profile, two new lines): typecheck; `npx vitest run src/games/shadow-play src/content/howto.test.ts src/content/game-docs.test.ts scripts/voice-clips/clips.test.mjs src/games/upright-catch-up.test.ts`; the filtered `shadowplay` browser suite extended with one level-5 case (one wrong lighting, one hint, finish); `BROWSER_SUITE=fingerdemo FINGER_ONLY=shadow-play FINGER_LEVELS=5`; one 390 × 844 phone screenshot of the lit level-5 board.

### Expected files

`src/games/shadow-play/logic.ts` (`LEVELS`, description, lamp shift, per-lamp profiles, pool, demo board), `game.ts` (two lamps, dotted core line, hatched pale fill), `howto.ts`, `voice.ts`, `logic.test.ts`, `voice.test.ts`, the shadow-play browser suite, `docs/games/shadow-play.md`.

## Open decisions

None blocking. Later, not here: a lamp that slides (needs its own marks, above); two lamps at level 4's swap rung. Lamps that switch one at a time are **defined** as level 8, [*Lamps that take turns*](shadow-play-switching-lamps.md) (2026-12-10), played before this level.
