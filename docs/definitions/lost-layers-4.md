# Lost Layers, level 4: a thick plain piece (definition)

**Built:** level 4 (PR #3121); no later level is defined, so to extend it read “What changes”.

**Status:** defined 2026-12-10 (docs only). Built 2026-12-10 (PR #3121). Adds level 4 after [levels 1–2](lost-layers.md) and [level 3](lost-layers-3.md), from the base definition's later cases ("a plain piece that is thick", appended above 3). School and grown-up bands run 1–4 (`LEVELS = { school: { min: 1, max: 4 }, grownup: { min: 1, max: 4 } }`). Levels 1–3 keep their cases, rules, looks, cliffs and lines untouched. The cliffs and creatures stay invented for the island, so no content reviewer is needed (the 2026-10-23 decision gates only real places, creatures or ages).

`describeLevel(4)`: `"A thick plain piece: a two-row mud piece leaves two fits, and sometimes both tell the same story"`.

## What changes

At level 4, Shell Cove's plain mud piece is **two layers thick** (`2 × ROW_H` = 200 logical units tall, covering two consecutive Gull Cliff rows `[r, r + 1]`), and Gull Cliff has **seven layers** (rows 1–7, bottom to top: `p1` on row 1, `p3` on row 7, and the lost creature `p2` on one of rows 2–6).

Why seven layers instead of six: on six layers, two pictured ends (`1` and `6`), two wavy gaps (at least one layer each) and a two-row middle piece total `1 + 1 + 2 + 1 + 1 = 6` layers, leaving only one valid placement `[1, 3, 6]`. On **seven** layers (`1..7`), **two placements still fit**:

- **`[1, 3, 7]`**: the thick mud piece covers **rows 3 and 4** (leaving row 2 in the lower gap and rows 5–6 in the upper gap).
- **`[1, 4, 7]`**: the thick mud piece covers **rows 4 and 5** (leaving rows 2–3 in the lower gap and row 6 in the upper gap).

Placing the thick mud on row 2 (`[1, 2, 7]`, covering 2–3) squeezes the lower wavy line; placing it on row 5 (`[1, 5, 7]`, covering 5–6) squeezes the upper wavy line because the piece's **top** reaches row 6 right beneath `p3` on row 7.

The new reasoning: **two placements fit on every round, yet they do not always mean "Can't tell."** Depending on where `p2` sits on Gull Cliff:

| `p2` row | `[1, 3, 7]` (mud covers 3–4) | `[1, 4, 7]` (mud covers 4–5) | Two cards stamped | Right answer |
| --- | --- | --- | --- | --- |
| **2** (`low-gap`) | `washed-away` | `washed-away` | Both `washed-away` | **Washed away** |
| **3** (`low-split`) | `in-the-mud` | `washed-away` | `in-the-mud` and `washed-away` | **Can't tell** |
| **4** (`middle-mud`) | `in-the-mud` | `in-the-mud` | Both `in-the-mud` | **In the mud** |
| **5** (`high-split`) | `washed-away` | `in-the-mud` | `washed-away` and `in-the-mud` | **Can't tell** |
| **6** (`high-gap`) | `washed-away` | `washed-away` | Both `washed-away` | **Washed away** |

Level 1 taught that two fits can make the answer **Can't tell**; level 4 teaches checking what each fit actually says. When `p2` is on row 4 (covered by the thick piece in *both* fits) or on row 2 or 6 (in a wavy gap in *both* fits), both fits tell the same story and the rocks **can** tell; when `p2` is on row 3 or 5, one fit puts `p2` in the thick mud and the other puts it in a gap, so **Can't tell** is right.

## The model (`logic.ts`)

Levels 1–3's five island rules hold without adding a new numbered rule: a piece spanning `span` rows occupies `[r, r + span - 1]`, so its top edge is `r + span - 1` (`r + 1` when `span = 2`), and both the order check and the wavy-gap check read from each piece's **top** row to the next piece's **bottom** row.

- **Rows and piece span:**
  - `rowCount(cOrLevel: Case | number): number` returns `7` when `level >= 4` and `6` for levels 1–3 (`ROWS = 6` stays exported for existing callers and tests).
  - `pieceSpan(c: Case, index: number): number` returns `2` when `c.level >= 4 && index === 1`, else `1`.
  - A placement `rows = [r0, r1, r2]` still stores each piece's **bottom** row (`1`-based). Piece `i` covers rows `r_i .. r_i + pieceSpan(c, i) - 1`.
- **A level-4 case:** `{ level: 4, pictures: [p1, p2, p3], layout: 'low-gap' | 'low-split' | 'middle-mud' | 'high-split' | 'high-gap', stripe: false, looks: [] }` (alternatively an explicit `p2Row?: number` on `Case`; `lostRow(c)` maps the five layouts to `2, 3, 4, 5, 6`). `makeCase(4, rng, first)` draws three distinct pictures from `PICTURES` and draws `layout` uniformly across the five rows `2..6`.
- **Gull Cliff (level 4):** `rowCount(c)` (7) layers, bottom to top: `p1` on row 1, `p2` on `lostRow(c)` (2–6), `p3` on row 7, the other four rows plain, no stripe.
- **Shell Cove (level 4):** `[p1, plain, p3]` with wavy lines above pieces 0 and 1 (`GAPS = [0, 1]`), where piece 1 has `pieceSpan(c, 1) === 2`.
- **`problems(c, rows, looked)`:**
  - Order (`i = 0, 1`): `top(i) = rows[i] + pieceSpan(c, i) - 1`; if `rows[i + 1] <= top(i)` -> `'out-of-order'`.
  - Twin rows (`p = cove(c)`): `p[0]` twin is row `1`; `p[2]` twin is row `rowCount(c)` (`7` at level 4); off its twin -> `'picture-off-twin'`.
  - Wavy lines (`g = 0, 1`): `top(g) = rows[g] + pieceSpan(c, g) - 1`; if `rows[g + 1] - top(g) < 2` -> `'wavy-squeezed'`.
- **`alignments(c)`:** enumerates `[a, b, d]` with `1 <= a <= N`, `1 <= b <= N - pieceSpan(c, 1) + 1`, `1 <= d <= N` (for `N = rowCount(c)`) where `valid(c, [a, b, d])` holds. For every level-4 case, `alignments(c)` is exactly `[[1, 3, 7], [1, 4, 7]]`.
- **`story(c, rows)`:** `'in-the-mud'` when `lostRow(c) >= rows[1] && lostRow(c) <= rows[1] + pieceSpan(c, 1) - 1`, else `'washed-away'`.
- **`ties(c, rows, looked)`:** bands use `rows[g + 1] - (rows[g] + pieceSpan(c, g) - 1) < 2`.

**Checked by enumeration:** a Node enumeration script over all 5 middle rows (`2..6`) and all `7 × 6 × 7 = 294` placements `[a, b, d]` (`a, d ∈ 1..7`, `b ∈ 1..6`) confirmed:
- `alignments(c)` is `[[1, 3, 7], [1, 4, 7]]` in all 5 `p2Row` positions;
- `valid(c, p) === allGreen(ties(c, p))` across all 294 placements (0 mismatches);
- row 4 produces `['in-the-mud', 'in-the-mud']` (`in-the-mud`), rows 2 and 6 produce `['washed-away', 'washed-away']` (`washed-away`), and rows 3 and 5 produce `['in-the-mud', 'washed-away']` / `['washed-away', 'in-the-mud']` (`cant-tell`).

## Screen and controls

Level 4 reuses **level 1's screen** (no look cards, no third cliff, no lens): **It fits**, two **story-card slots**, and **Can't tell**.

- **Layout (`layersLayout(view, 4)`):** uses `N = rowCount(level)` (7 at level 4, 6 at levels 1–3):
  - **Landscape (`1024 × 768` design area):** `bottom = (level >= 4 ? 50 : 80) + N * ROW_H` (`top = 50`, `bottom = 750` at level 4); `gullX = ox + 300`, `coveX = ox + 560`; right column (`action`, `cards`, `cantTell`) unchanged (`y0 = 145`). `"Gull Cliff"` and `"Shell Cove"` signs sit at `top - 8 = 42` (`y = 16..42`, inside `0..768`); columns end at `750 <= 768`.
  - **Portrait (`UPRIGHT_VIEWS`, `short`, `768 × 1024`):** `bottom = t1 - BTN_H / 2 - 30`, `top = bottom - N * ROW_H`, `gullX = mid + 40 - 80 - COL_W` (`164` on 768 wide), `coveX = mid + 40` (`424`). Checked across all 5 upright views (`phone`, `small`, `tall`, `short`, `captioned`): on the tightest view (`captioned`, `768 × 1206`), `bottom = 922` and `top = 222` (completely below `Home and help` `y1 = 210` and right of `x1 = 115`; buttons sit below `922` clear of the guide).
- **Thick piece (`pieceSpan === 2`) rendering and dragging:**
  - `drawPiece`: height is `span * ROW_H` (`200` for piece 1 at level 4, `100` otherwise), centered at `(0, 0)`, so the top wavy edge sits at `-(span * ROW_H) / 2` (`-100` for piece 1) and the bottom wavy edge sits at `+(span * ROW_H) / 2` (`+100` for piece 1).
  - `placePiece`: node center Y is `pieceY(L, rows[i], span) = L.bottom - (rows[i] - 1 + span / 2) * ROW_H` (`rowY(L, rows[i])` when `span = 1`; `L.bottom - rows[1] * ROW_H` when `span = 2`).
  - `hitArea`: `new Rectangle(-COL_W / 2, -(span * ROW_H) / 2, COL_W, span * ROW_H)` (`180 × 200` for the thick mud piece).
  - `nearestRow` / `dropPiece` / `freeRow`: dragging piece `i` maps center `y` to bottom row `Math.round((L.bottom - (y + (span - 1) * ROW_H / 2)) / ROW_H + 0.5)`, clamped to `1 .. N - span + 1`. `freeRow(piece, want)` checks interval overlap (`[r, r + span - 1]` against every other piece's `[r_j, r_j + span_j - 1]`) so no two pieces ever overlap.
- **Marks (`drawMarks`):**
  - Sea gaps fill rows strictly between `rows[i] + span(i) - 1` and `rows[i + 1]`.
  - Red squeezed wavy band draws between the top edge of piece `g` (`L.bottom - (rows[g] + span(g) - 1) * ROW_H`) and the bottom edge of piece `g + 1` (`L.bottom - (rows[g + 1] - 1) * ROW_H`) when `rows[g + 1] - (rows[g] + span(g) - 1) < 2`.
  - `storyArt` miniature: scales row height `rh = Math.floor(84 / rowCount(c))` (`14` for 6 rows, `12` for 7 rows) so 7 rows fit inside `CARD_H = 110`, and draws piece `i` with height `span(i) * rh` spanning `rows[i] .. rows[i] + span(i) - 1`.
  - `drawGlow`: for `kind === 'fit'`, draws the glowing outline `COL_W × span * ROW_H` centered at `pieceY(L, target.placement[1], 2)`; for `kind === 'claim'`, glows `cantTellBtn` when `target.claim === 'cant-tell'`, or glows every stamped card matching `target.claim` (both cards glow when both tell that same story).
- **Sound:** unchanged from level 1.

## Levels and first round

| Level | Name | Bands (default) | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 4 | **A thick plain piece** | school, grown-up | Every way the two-row plain piece fits, then whether both fits tell the same story or **Can't tell** | Both placements stamped and the supported answer (`in-the-mud`, `washed-away`, or `cant-tell`) claimed |

Steps reuse `arrange` -> `claim` (`currentStep(s)` returns `'arrange'` while `s.stamped.length < 2`, else `'claim'`). `roundState` starts at `rows: [1, 2, 7]` (with `thick-mud` covering rows 2–3, so the lower wavy band is already red, just like level 1).

### First round (`authored(4)`)

Pictures `curl` shell / `fan` fern / `ribbon` fish, `layout: 'middle-mud'` (`p2` on row 4).

Gull Cliff (rows 1–7): curl shell, plain, plain, **fan fern**, plain, plain, ribbon fish. Shell Cove: curl shell on row 1, two-row plain mud on rows 2–3, ribbon fish on row 7. The lower wavy band is red. The pet: `"Shell Cove's mud piece is two layers thick. Where can it fit? Leave room at the wavy lines."` She taps It fits on row 2: boing, lower band pulses, one miss. She slides the thick piece to row 3 (covering rows 3–4), It fits: card 1 stamps (`in-the-mud`), `"This fits! The thick mud covers fan-fern time."` She tries row 5 (covering rows 5–6): upper wavy band turns red (`rows[2] - (5 + 1) = 1 < 2`). She slides down to row 4 (covering rows 4–5), It fits: card 2 stamps (`in-the-mud`), `"This fits too! And the thick mud still covers fan-fern time."` Both cards say `in-the-mud`. If she taps **Can't tell**: boing, `"Two ways fit, and both put fan-fern time in the mud! So the rocks can tell."`, one miss. She taps either `in-the-mud` card: `"Yes! Because the mud is two layers thick, both fits cover fan-fern time."` Misses 2, hints 0.

## Accounting, help and finishing

- **Never a miss:** dragging pieces anywhere, `It fits` on an already-stamped placement (`already`), `Can't tell` with 1 card stamped (`maybe`: `"Maybe. Is there another way it fits? Try sliding the thick mud."`), tapping during feedback.
- **A miss:**
  - `It fits` with anything red (`red`, one miss on `arrange`).
  - Tapping a stamped story card with only 1 card stamped (`other-fits`, one miss on `claim`; shows and stamps the other placement with help, as at level 1).
  - With 2 cards stamped:
    - When `stories.size === 2` (`low-split` or `high-split`): tapping either story card is `both-fit` (one miss on `claim`).
    - When `stories.size === 1` (`middle-mud`, `low-gap`, or `high-gap`): tapping `Can't tell` is `same-story` (one miss on `claim`; the pet notes that both fits agree on the same story, so the rocks can tell).
- **Glow and hints:** after 2 misses on a step, its target glows and `hints++` once per step: an unstamped fit (`arrange`), or the right answer (`claim`: `cant-tell` when split, or the matching story cards when both agree). **Show a hint** does the same at most once per step; **Start again** keeps misses and hints.
- **Finish:** `ctx.finish({ misses, hints })` after the right claim, with or without help. Nothing saved.

## Rule tests (`logic.test.ts` and `upright.test.ts`)

- **Cases:** across 500 seeds for level 4, all four pictures appear in each of the three roles, all five `p2Row` layouts (`2..6`) occur, and `authored(4)` is `middle-mud` (`p2Row === 4`) and deterministic.
- **Columns and span:** Gull Cliff has `7` rows (`p1` on 1, `p3` on 7, `p2` on `2..6`); `pieceSpan(c, 1) === 2` at level 4 and `1` at levels 1–3.
- **Alignments & ties:** for every seed, `alignments(c)` is `[[1, 3, 7], [1, 4, 7]]`; `[1, 2, 7]` and `[1, 5, 7]` are invalid with reason `'wavy-squeezed'`; `valid(c, p) === allGreen(ties(c, p))` across all `7 × 6 × 7 = 294` placements.
- **Stories & outcomes:** `authored(4)` (`row 4`) has both fits `'in-the-mud'`; `low-gap`/`high-gap` (`rows 2, 6`) have both fits `'washed-away'`; `low-split`/`high-split` (`rows 3, 5`) have one of each.
- **Accounting:** scripted `authored(4)` round (`[1, 2, 7]` miss, `[1, 3, 7]` stamp, `[1, 4, 7]` stamp, `cant-tell` miss, `in-the-mud` win) gives `misses: 2, hints: 0, done: true`; `cant-tell` on `row 2/6` is `'same-story'` miss and `'washed-away'` wins; story card on `row 3/5` is `'both-fit'` miss and `'cant-tell'` wins; `glowTarget` walk finishes every level-4 case with `misses: 0`.
- **Levels 1–3 unchanged:** existing level 1–3 tests pass untouched (`makeCase(1|2|3, ...)` draws identically).
- **Layout (`logic.test.ts` and `upright.test.ts`):** `layersLayout(v, 4)` with `rowCount(4) = 7` passes across all four `VIEWS` and all `UPRIGHT_VIEWS` + `short`, keeping every piece and target at least 100 units, inside `view`, and clear of `petCorner` and `shellButtons`.

## Ghost finger, how-to card, voice and registration

- **Ghost finger (`autotouch()`):** at level 4, drag piece 1 to row 3, tap `It fits`, drag piece 1 to row 4, tap `It fits`, then tap `Can't tell` if the two stamped stories differ or tap a story card if both tell the same story. Never presses `It fits` on red or claims wrong; the scripted browser play adds one of each.
- **How-to card (`howto.ts`):**
  - Existing level 1–3 steps/notes stay scoped (`{ from: 1, to: 1 }`, etc.).
  - Level 4 (`{ from: 4, to: 4 }`):
    - Steps: `"Find both ways the thick mud piece fits between the wavy lines."` and `"Check both cards: if both tell the same story, tap it; if they disagree, tap Can't tell."`
    - Note: `"The thick mud covers two layers, so only two spots leave room at both wavy lines. Sliding is free; a squeezed line, claiming before both fits, or a wrong claim is a miss. The cliffs and rules are made up."`
- **Voice (`voice.ts`):** `lost-layers` is a rendered prefix in `scripts/voice-clips/clips.mjs`, so every new level-4 line carries a slot (or uses an unrendered prefix `ll4.*`) and stays on device speech without breaking `clips.test.mjs`:
  - `lost-layers.l4-intro`: `"Shell Cove's mud piece is two layers thick, {pet}. Where can it fit? Leave room at the wavy lines."`
  - `lost-layers.fits-thick-mud`: `"This fits! The thick mud covers {creature} time."`
  - `lost-layers.fits-thick-mud-2`: `"This fits too! And the thick mud still covers {creature} time."`
  - `lost-layers.same-story-mud`: `"Two ways fit, and both put {creature} time in the mud! So the rocks can tell."`
  - `lost-layers.same-story-gap`: `"Two ways fit, and both leave {creature} time in the gap! So the rocks can tell."`
  - `lost-layers.claim-right-thick-mud`: `"Yes! Because the mud is two layers thick, both fits cover {creature} time."`
  - `lost-layers.claim-right-thick-gap`: `"Yes! In both fits, {creature} time sits in the rock the sea took."`
  - Reuse `wavy-squeezed`, `already-stamped`, `maybe-another`, `both-still-fit`, `cant-tell-right`, `hint-slide`, `hint-claim`, `done`.
- **Registration:** `LEVELS` `school` and `grownup` max `4`; `PLANS` gains `{ id: 4, name: ... }` with `describeLevel(4)`. No new game ID, land, region or save field.

## Check tier

New levels on an existing interaction (with layout extension to 7 rows): `npm run typecheck`; unit tests (`src/games/lost-layers/logic.test.ts`, `upright.test.ts`, `src/content/howto.test.ts`, `src/content/game-docs.test.ts`, `scripts/voice-clips/clips.test.mjs`); one filtered `browser-check.mjs` run of Lost Layers at level 4 (`authored(4)` with one red `It fits` on row 5, one wrong `Can't tell`, one requested hint, then finish); `BROWSER_SUITE=fingerdemo FINGER_ONLY=lost-layers FINGER_LEVELS=4`; one portrait phone screenshot (`390 × 844`) at level 4 with both cards stamped; `npm run build` because `voice.ts` and `howto.ts` change.

## Open decisions

None block the build; each has a default.

1. **Distribution of `p2` rows.** Default: uniform across rows `2..6` (40% `cant-tell`, 40% `washed-away`, 20% `in-the-mud`), with `authored(4)` on row 4 (`in-the-mud`) so the first round shows the thick-piece surprise right away. Alternative: weight equally across the three outcomes (`in-the-mud`, `washed-away`, `cant-tell`) at 1/3 each.
2. **Dark stripe look on split rounds.** Default: no look cards at level 4, keeping level 4's focus cleanly on thickness changing placements and whether two fits agree. Alternative: add level 2's look cards only on split rounds in a later follow-up.
