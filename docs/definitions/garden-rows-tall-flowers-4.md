# Garden Rows level 13 — Four tall flowers

**Built:** level 13 (PR #2920, 2026-12-07). On 1024×768 sideways the side view and Ask the bee sit in a column left of the bed and the packets two by two; the bubble caption can overlap the bed's lower-left, level 11 is not measured there either, and the bubble has no width cap.

Defined 2026-12-07 for the 4×4 follow-up proposed under puzzle-pages PP4 ([recommendation row](../deep-dives/subjects/RECOMMENDATIONS.md#puzzle-pages-recommendations), [Garden Rows level 11](garden-rows-bee.md), and the Skyscrapers row in the [Garden Rows dive](../deep-dives/garden-rows.md#similar-games), which named "flowers of four heights" at 4×4). One school touch level in the existing Puzzle Peaks game (`garden-rows`), the school top after Two-flower beds. Append ID 13, give school the window 3–13 and the order `[3, 4, 5, 6, 7, 8, 9, 11, 12, 13]`. Pre-K stays 1–3 and preschool still opens at 10 (`order [10, 1]`). Couch play is not part of this slice. Levels 1–12 keep their plans, boards, layouts and lines.

## What she does

The same bee and gates as level 11, on a 4 by 4 bed with four flower heights: short, medium, tall and **giant**. She picks a height packet, taps a soil square, and plants one of each height in every row and every column. Each of the sixteen gates shows how many flower tops the bee wants to see from there. A flower is seen when it is taller than every flower in front of it. Tapping a gate highlights its line from the near end, says its goal and shows the side view, exactly as at level 11.

What is new is the longer line. With four flowers a gate of 4 means the heights rise in order, a gate of 1 means the giant flower is nearest, and a 2 or 3 leaves several orders that the opposite gate and the crossing rows narrow down. It is the next rung of the same spatial comparison ([Robertson Program Skyscrapers lesson](https://www.oise.utoronto.ca/robertson/lesson-plans/skyscrapers), as at level 11), and the UK Puzzle Association's [Skyscrapers guide](https://www.ukpuzzles.org/ukpl/library/Skyscrapers%20Puzzle%20Guide.pdf) starts beginners at 4×4.

She has already met the three-flower sample strip at level 11 (school plays 11 before 13), so level 13 has no sample strip. Its how-to card has its own steps (below), and the round starts on the bed.

## One bed per round

The round uses one of these two authored boards, picked with the scene RNG. A seed holds its board and clues for the round. All sixteen gate clues are present from the start, and no flower is planted: unlike level 11, neither board needs a fixed flower.

| Board | Finished rows, top to bottom | Top | Bottom | Left | Right | Teaching gate |
| --- | --- | --- | --- | --- | --- | --- |
| A | `1234 / 3421 / 2143 / 4312` | 3, 2, 2, 1 | 1, 2, 2, 3 | 4, 2, 2, 1 | 1, 3, 2, 3 | left of row 1 (a 4) |
| B | `1423 / 2314 / 3142 / 4231` | 4, 1, 2, 2 | 1, 3, 2, 3 | 2, 3, 2, 1 | 2, 1, 2, 3 | top of column 1 (a 4) |

Heights are 1 (short) to 4 (giant). Top and bottom clues run left to right, left and right clues top to bottom, and each clue counts from its own gate inward. In the code's flower IDs (0 to 3) and gate order (`SIDES` × index: top 0–3, bottom 4–7, left 8–11, right 12–15), board A's teaching gate is 8 and board B's is 0.

**Proved (scratch enumeration, Python, every 4×4 Latin square):**

- Each board's sixteen clues fit exactly one of the 576 Latin squares, so each has one solution with no fixed flower. Each stays unique with any single clue removed, so a misread gate never leaves two answers.
- Each board has exactly one gate of 4, which is the teaching gate, and it is not its own mirror image across the diagonal. The two boards' teaching lines lie in different directions (a row on A, a column on B).
- The existing hint order already works on both boards. Scan the teaching line from its gate, then the rest of the bed in row-major order, and take the **first** blank. On all 65,535 partial beds that agree with the solution (every subset of correct flowers short of the full bed), that blank is forced by one of the level 11 reasons, without needing the crossing-lines reason: the missing height in a row or column that has three flowers, or a single line whose two end clues and the flowers already planted (with row and column repeats) leave one height for the spot. Board A uses only row lines; board B uses rows and columns. So a child who follows hints always reaches the finished bed, and the step that is shown is always one she could have worked out.

The rule tests repeat these three facts against the real `logic.ts` (all 576 squares, the 65,535 partial beds per board through `beeHint`), and a test pins each board's clues to the sightline counts of its solution.

## Rules, accounting, hints

Everything is level 11's, at size 4:

- A planting whose height is already in its row (checked first) or column is refused with the existing gentle clash and counts one miss. Lifting her own flowers, choosing a packet, opening gates and replaying the hint are free.
- **Ask the bee** is enabled when the bed is full. A full bed whose views do not match focuses the first failing gate in top, bottom, left, right order and says `rows.bee-revise` ("I can see one. This gate asks for two"). It counts one miss per new arrangement; rechecking an arrangement already rejected this round explains again without a miss (the `rejected` set, as now).
- After two counted misses, or when asked through the guide, show one next action as at level 11: lift the first wrong flower (scanning the teaching line first, then row-major), else plant the first blank in that order. Reasons in the same priority: the teaching line (`four`), a gate of 1 whose nearest spot this is (`one`, the giant flower), the missing height in a row or column, one line with both end clues. The `cross` reason stays in the code for safety but the proof above says neither board reaches it. Count each newly shown action once per hint activation; keep it until acted on or invalidated (`beeHintValid`).
- The first valid check flies the bee around the bed and finishes the round through `ctx.finish` with one sticker.

## Code couplings the build must change

The bee code assumes size 3 in a few places. Make it size-aware without changing level 11's behaviour:

- `RowsPlan` row for ID 13: `{ name: 'Four tall flowers: plant four heights to match each gate’s view (4 by 4)', size: 4, rule: 'both', blanks: 16, beds: 1, bee: true }`. `makeBeds` calls `beePuzzle(size, board)` for `plan.bee`.
- `logic.ts`: `INDICES`, `SPOTS` and `PERMUTATIONS` become functions of the size (4! = 24 orders at 4). `gateLine` uses `n - 1 - i` for the far end. `hintReason` uses `2 * n + r` for a row's near gate and `+ n` for its opposite (level 11's `6 + r` and `+ 3`). The missing-height test is "the line has `n - 1` flowers". `HEIGHTS` gains `'giant'` as a fourth name that only level 13 reaches; the level 11 boards stay as they are, keyed by size.
- `bee-view.ts`: the side view's `HEIGHT` table is per size. Level 11 keeps `[23, 49, 75]`; level 13 uses four distinct heights inside the same 126-unit preview (for example `[18, 38, 58, 78]`), four stalks 66 units apart, and a fourth paper colour for the giant flower (a sunflower yellow with its darker crayon outline, per [ART-STYLE.md](../ART-STYLE.md)). Heights must stay distinguishable without colour: the stalk length carries the height, and the packets show the same drawing.
- `game.ts`: the planted-flower drawing and the packet loop read the plan's size; the sample strip is skipped when the plan is 4 by 4; the bee's celebration flight goes round the larger bed.

## Speech

Reuse `rows.bee` ("Plant one of each height in every row and column. Tap the gates to peek!") as the instruction, and `rows.bee-goal`, `rows.bee-revise`, `rows.bee-missing`, `rows.bee-line`, `rows.bee-cross`, `rows.bee-lift` and `rows.bee-solved` unchanged. Two lines are new because level 11's say "three" and "the tall flower":

- `rows.bee-four`: "To see all four, the heights go up in order. Plant the {flower} flower in the glowing spot."
- `rows.bee-one-giant`: "To see just one, put the {flower} flower closest to this gate." (spoken with `flower: 'giant'`).

Both carry a slot, so they play on device speech and need no rendered clip in a cloud session; check `clips.test.mjs` passes, and if it does not, ship them under an unrendered prefix and queue a Better voice line, as Down We Go level 5 did.

## How-to card

Scope level 11's step and note to `from: 11, to: 11` where they still say three. Level 13: steps "Plant one of each of the four heights in every row and column." and "Tap a gate to see its line from that end." Note: "A gate that says 4 needs the heights to go up in order. A gate that says 1 needs the giant flower right in front of it." The shared finish line stands. The ghost finger opens the teaching gate, plants the first two flowers of its line, and finishes with Ask the bee after the demo fills the bed by `beeHint`.

## Phone layout and build proof

Cells and gates stay 100 units, so the bed with its four gate lanes is a 600-unit square. Positions below were checked with a temporary Vitest probe through `uprightProblems` (all four `UPRIGHT_VIEWS`, level 11's extra short, small, sideways and rail views, and 1366 × 768), then deleted:

- **Upright** (views are 768 units wide): bed at `x = (w − 400) / 2`, `y = 250`, so its gates clear Home. Ask the bee (centre `w/2 − 148, 75`) and the side view (`w/2 + 112, 75`) sit in a row **above** the top gates, clear of Home at `x ≥ 139`. The four packets sit in a row centred on `w/2 + 34`, 134 units apart: at `board.y + 572` on strip-caption views, and at `view.h − 100` on bubble-caption views (the short phones), which puts them under the bubble band and clear of the guide. Every target passed, and the side view stays above the caption band on every view.
- **Sideways, 1231 units wide and up** (phone sideways, laptop): bed at `x = w − 504`, `y = 134`. Side view at (`board.x − 460`, 120), Ask the bee at (`board.x − 207`, 120), and the four packets in a row at `y = 290`, ending 74 units left of the left gate lane. Every target passed, and everything left of 640 units stays above the bubble caption's top at 423.
- **4:3 sideways (1024 × 768)** has no layout that keeps the bed's lower-left quarter clear of the bubble caption (the bed reaches 520 units from the left edge, inside the 640-unit bubble). Level 11 is not measured there either. The build keeps the level playable there with the probe's wide-sideways layout moved to fit, may cap that level's bubble width through `captionPlace`'s existing `bubbleWidth` parameter, and records what it chose in this definition and the game page. Robert's playtest devices are the phone and the laptop.

A rotation preserves the selected packet, open gate, shown hint, bed and accounting, as at level 11.

**Checks for the build:** typecheck; rule tests (the three proved facts, both boards' clue tables, gate orientation and the two directions of one 4-flower line, incomplete and complete checks, repeat-check accounting, hint convergence from every correct partial bed and lift-first from a wrong one); `bee.test.ts` layout cases at size 4 on the views above, with level 11's cases unchanged; `levelsInOrder` for school ends `11, 12, 13` and preschool still starts `[10, 1]`; one filtered `gardenrows` browser play of level 13 on board A with one clash, a wrong full bed checked twice (one miss), one hint, a revision and the sticker; `fingerdemo` filtered to Garden Rows 13; one 390 × 844 upright screenshot with a gate open.
