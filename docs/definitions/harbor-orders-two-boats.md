# Harbor Orders, Two boats: level 6 (definition)

**Status:** defined 2026-12-07 (READY line 2789, docs only) from the [levels 1–4 definition](harbor-orders.md#build-batches)'s later proposal "two orders that leave on different mornings, from the study's upper-school row, which makes the order of the mornings matter and needs its own model" (the [money and economy study](../deep-dives/subjects/money-economy.md)'s row M: "Harbor Orders with three workshops and two orders"). It is one new grown-up level of `harbor-orders`, not a new game. **Built 2026-12-07** ([PR #2961](https://github.com/rjdunlap/neo/pull/2961)): the twelve cases, rule tests that re-derive the table above, and the split card, deadline mark and two-boat finish. Build choices: a level 6 row's counts are one vector with two parts (`[...first, ...later]`, `splitCounts`), so the hint and credit code is shared with levels 1–5; `fewest` lists only rows that use every square at this level; the rule tests live in `two-boats.test.ts`; the how-to's second and third level 6 steps are one step ("The early boat takes what the first morning makes, the last boat the rest. Add or take away mornings."), since a card holds four steps; the browser case is `HARBOR_ONLY=6`.

**Fun action and purpose:** the same jetty, the same three workshops, the same planning board, and now two boats at the jetty. The **early boat** leaves after the first morning with a small order; the **last boat** leaves when the plan is done with the rest. Every good made in the first morning can go on the early boat, and anything it does not need waits for the last boat; a good made later can only go on the last boat. Levels 1–4 teach who should make what; this level adds **when**: a deadline can make the best plan give a workshop a different job in its first morning than in the rest, sometimes the job it is worst at. The plan still has to fill everything in the fewest mornings.

## Identity, band and placement

- **Level ID 6, `grownup` only.** `LEVELS` becomes `{ school: { min: 5, max: 5 }, grownup: { min: 1, max: 6, order: [1, 2, 3, 4, 6] } }`: grown-ups step 4 → 6 and never land on the school form, and the school band is unchanged. The `order` is needed because level 5 sits inside the grown-up range's numbers; nothing is renumbered.
- **Same land, sticker, music and hub tile** (Lantern Lake). `describeLevel(6)`: "Two boats: the early boat leaves after the first morning, so plan what each workshop makes first."
- **Overlap.** Village Planner (proposed) is the routines game where the order of jobs is the whole puzzle; here the order of mornings matters only through one fixed deadline on a production plan, and the question is still who makes what. Swap Meet, Lemonade Stand and Market Stall keep money and prices; this level adds none. Level 1–4's "Not here" list holds: no money, wages, prices, timers, rankings or saved plans.

## The model (`logic.ts`)

Extend the levels 1–4 model; do not fork it.

- **The order** gains an optional **early part**: `early: { wanted: Counts; after: 1 }`. `order.wanted` stays the **last boat's** order. The early boat always leaves after the first morning at this level (`after: 1`); a later `after` is left for a later packet.
- **What a plan delivers.** `first` = what the first morning's squares make; `all` = what every square makes (`totals` as now). The early boat takes `min(first, early)` of each good; the last boat gets the rest, `all − min(first, early)`. A plan **fills** when `first ≥ early` and `all ≥ early + last` for every good. Making more than either boat needs is allowed and not judged, as now.
- **Same plan.** Two plans are the same when they have the same number of mornings and every workshop spends the same number of mornings on each good **in the first morning and in the rest** (a row is two count vectors, not one). Swapping two later mornings in a row changes nothing; swapping the first morning with a later one can. `planKey` gains the first-morning counts, so miss counting, hints and tests all work on these.
- **`fewest`** enumerates, per workshop, the good of its first morning and the counts of the rest: at three workshops, two goods and four mornings that is 2 × 4 = 8 ways a row, 512 plans, smaller than level 4's enumeration. As at levels 3–4, the fewest-morning plans are those that use every square (a blank square never helps).
- **No generator: twelve authored cases.** The seed picks one. Each was found and checked by a scratch brute force (Python, not committed) over every plan, which the build's rule tests re-derive on the real `logic.ts`:
  - exactly **one** fewest-morning plan, in 3 or 4 mornings;
  - the early boat **bites**: at least one plan that fills both orders' totals in the fewest mornings cannot be arranged to fill the early boat, so a player who ignores the first morning can build a plan the card shows short;
  - the best plan has a workshop whose first morning makes a different good from all its later mornings;
  - *most-of* (every workshop on its better good every morning) never fills;
  - balanced: each good on the early boat is wanted at least 2 times, and over both boats the larger total is at most three times the smaller.

  In the scratch search, 400,000 random draws under these rules turned up found no board where the early boat costs an extra morning (the one plan always fits in the fewest mornings the totals alone would need), so every case teaches *what to make first*, never *add a morning for the deadline*. The build keeps that as a tested property of the twelve.

### The twelve cases

Rates are crates·boats per morning; orders are crates·boats. In the plan, C is a morning of crates and B of boats, the first morning before the bar.

| # | Rates (Oar, Anchor, Bell) | Early boat | Last boat | Mornings | The one best plan | First morning, all mornings | Fewest-morning total plans that miss the early boat |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2·1, 1·3, 3·1 | 3·4 | 16·6 | 4 | Oar B\|CCC; Anchor B\|CBB; Bell C\|CCC | 3·4, 19·10 | 1 of 2 |
| 2 | 3·4, 1·3, 5·4 | 6·4 | 9·12 | 3 | Oar B\|BB; Anchor C\|BB; Bell C\|CC | 6·4, 16·18 | 3 of 4 |
| 3 | 2·5, 3·5, 3·1 | 3·6 | 16·4 | 3 | Oar B\|CC; Anchor B\|CC; Bell C\|CC | 3·10, 19·10 | 1 of 2 |
| 4 | 2·4, 5·2, 2·5 | 6·5 | 11·16 | 3 | Oar C\|BB; Anchor C\|CC; Bell B\|BB | 7·5, 17·23 | 1 of 2 |
| 5 | 3·1, 2·1, 1·5 | 2·6 | 16·11 | 4 | Oar C\|CCC; Anchor B\|CCC; Bell B\|BBB | 3·6, 18·21 | 1 of 2 |
| 6 | 1·3, 4·5, 5·1 | 6·5 | 14·9 | 3 | Oar C\|BB; Anchor B\|CB; Bell C\|CC | 6·5, 20·16 | 1 of 2 |
| 7 | 2·5, 3·4, 3·2 | 2·6 | 14·8 | 3 | Oar B\|CB; Anchor B\|CC; Bell C\|CC | 3·9, 17·14 | 1 of 2 |
| 8 | 4·2, 2·3, 4·5 | 5·5 | 7·16 | 3 | Oar C\|CC; Anchor C\|BB; Bell B\|BB | 6·5, 14·21 | 2 of 3 |
| 9 | 5·4, 1·3, 4·2 | 6·3 | 6·16 | 3 | Oar C\|BB; Anchor B\|BB; Bell C\|CB | 9·3, 13·19 | 1 of 2 |
| 10 | 3·2, 1·2, 1·5 | 3·6 | 14·6 | 4 | Oar C\|CCC; Anchor B\|CCC; Bell B\|CCB | 3·7, 17·12 | 1 of 2 |
| 11 | 4·5, 1·4, 3·2 | 4·6 | 9·13 | 3 | Oar C\|CB; Anchor B\|BB; Bell B\|CC | 4·6, 14·19 | 1 of 2 |
| 12 | 4·1, 3·5, 1·5 | 3·6 | 16·8 | 3 | Oar C\|CC; Anchor B\|CC; Bell B\|CB | 4·10, 19·15 | 1 of 2 |

**Worked example (case 2).** The Oar makes 3 crates or 4 boats, the Anchor 1 or 3, the Bell 5 or 4. The early boat wants 6 crates and 4 boats; the last boat 9 crates and 12 boats; three mornings are enough. The Bell makes crates every morning (15) and the Oar boats every morning (12). That alone fills both boats' totals with the Anchor on boats too, but its first morning makes only 5 crates, one short of the early boat. So the Anchor, the worst crate maker on the shore, makes its one crate in the first morning and boats after: 6 crates and 4 boats leave early, and 16 crates and 18 boats in all fill the rest. Three of the four plans that fill the totals in three mornings miss the early boat.

## Play, feedback and credit

Everything from levels 2–4 holds unless named here: the round opens with one morning and empty squares, **Add a morning** and **Take a morning away**, free square taps, **Send it** drawn ready only when everything is full, a counted miss only for a full plan sent with mornings to spare (once per distinct plan), the hint list and the supported finish.

- **The board** marks the early boat's deadline: a dashed line after the first morning's column, with a small early-boat flag in the header row above it. It is a picture, not a target, and it is drawn from the first morning on, even before a second morning is added.
- **The order card** is two halves side by side, **Early boat** and **Last boat**, each with a line per good and the plan's tally against the order ("6 / 6", with a tick when full). The early half counts only the first morning; the last half counts `all − min(first, early)`, so a good the early boat does not need visibly moves to the last boat.
- **Send it before everything is full** is free, as now, and names the first shortfall, early boat first: "The early boat still needs 1 crate." (on-board note) with the existing spoken line `harbor-orders.short`, "The order is not full yet." In `logic.ts` this stays a `short` result with a `boat: 'early' | 'last'` field rather than a new `Send` kind, so the voice test's one-line-per-kind map needs no new line.
- **Finishing:** two boats leave in turn, the early one first, each with its goods carried down the jetty on pentatonic notes; the pet says the existing "The order is on its way." and "No plan fills it sooner.", and the on-board note reads "Both boats are on their way."
- **Hints** keep levels 2–4's four kinds and order. Kind 4 now names a row by its two parts: "The Anchor: crates in the first morning, then two mornings of boats." (on-board note), spoken as the workshop's name then `harbor-orders.row`. With one best plan, the hint walk always aims at it; the rule test checks it reaches the finish within three row hints plus the mornings to add or remove.
- **Miss accounting is unchanged:** an early-boat shortfall is shown on the card before sending, so it is never a miss; a full plan with a morning to spare is one miss per distinct plan (by the two-part counts).

## Voice and how-to

**No new voice lines.** `harbor-orders.*` is a rendered prefix (`scripts/voice-clips/clips.mjs`), and the game's `voice.test.ts` requires a recorded clip for every line in `voice.ts`, so a new line would fail CI until a Kokoro session renders it, which a feature build does not do. Level 6 reuses whole lines and carries the specifics in the on-board note, as levels 1–4 already do with every number ("The on-board note carries the whole working"): the instruction is the existing `harbor-orders.start`, with the note "Two boats today. The early boat leaves after the first morning and takes what that morning makes."; the early shortfall speaks `harbor-orders.short`; the finish speaks `harbor-orders.done` and `harbor-orders.shortest`. A spoken two-boat instruction ("Two boats today. The early boat leaves after the first morning.") is a later *Better voice* line, queued only if a playtest note asks for it.

`ctx.instruct` stays `harbor-orders.start`. How-to steps for level 6 (`from: 6`): "Tap a square to pick crates or boats. Watch both halves of the order card fill.", "The early boat takes what the first morning makes. The last boat takes the rest.", "Add or take away mornings. A workshop can make one good first and another after." and "Tap Send it when both boats are ready." The level 5 steps and note, which today have no upper end, gain `to: 5`; the shared first step (the signs) stays. The finish becomes level-scoped: today's line `to: 5`, and for level 6 "The boats leave when both orders are full and no shorter plan fills them." Note (`from: 6`): "Trying ideas is free. A full plan sent with extra mornings counts once per plan. Help shows a step." The ghost finger adds mornings up to the fewest, sets each row of the one best plan from the top, first morning first, and taps **Send it**.

## Presentation

Level 3's board (three workshops, two goods, up to six mornings) at its sizes. Upright, the order card keeps its 624 × 114 box, split into two halves of two lines each. In landscape the card grows by two lines, as a third good does (`layout(view, 3, 4)`: 148 + 2 × 44 = 236), and the notes and controls move down with it. Checked 2026-12-07 with a throwaway scratch vitest (not committed) running the real `layout` and `uprightProblems` at 64 units: no problems on `UPRIGHT_VIEWS` and the 390 × 625 view (everything ends above the caption band, 793 against 806 on the short view), and in landscape on the 1024 × 768 tablet and the captioned 625 × 390 sideways view, the controls end at 578, clear of the jetty. The build's `upright.test.ts` adds level 6 with these boxes.

## Build slice

**`harbor-orders` level 6, *Two boats*** (grown-up; new levels on an existing interaction, with a model extension): the early part of the order and its fill rule, two-part plan counts and `planKey`, `fewest` over first-morning and later counts, the twelve cases, the split order card, the deadline mark, the early-shortfall note, the two-boat finish, the hint wording, the ladder `order`, how-to and ghost finger (no new voice lines).

**Checks:** typecheck and the game's tests: every case has exactly one fewest-morning plan in 3 or 4 mornings, the early boat bites, *most-of* fails, the balanced rule, and the totals-alone fewest equals the case's mornings; `fills`, the delivery split and two-part `planKey` on hand-written plans, including a plan whose first and later mornings are swapped; `send` names the early shortfall first; the hint walk from sampled starting plans; levels 1–5 unchanged (their tests stay as they are); the ladder order steps 4 → 6 and never offers 5 to `grownup`; voice and how-to coverage; the layout test. Then one filtered `harbororders` play at level 6 (send once with the early boat short, once with a morning to spare, take one hint, finish) and `BROWSER_SUITE=fingerdemo FINGER_ONLY=harbor-orders` at level 6. No build (no shared files or assets change), no world, couch or offline suite.

**Expected files:** `src/games/harbor-orders/{logic.ts, logic.test.ts, layout.ts, upright.test.ts, game.ts, art.ts, voice.test.ts, howto.ts}` (`voice.test.ts` gains a level 6 case: every result and hint a level 6 case can give has an existing line), the content barrels, the `harbororders` browser case; at closeout `docs/games/harbor-orders.md` (with `npm run game-docs`), this packet's status line, the verification entry and coverage row.

## Source check

No new source. The study's row M names "Harbor Orders with three workshops and two orders" for upper school; the levels 1–4 packet's specialization anchor (C3 D2.Eco.4.3-5) still covers who makes what, and the deadline is a planning constraint, not an economics claim. The grown-ups' wording stays "Decide what each workshop makes each morning so that both orders are filled in the fewest mornings."
