# Mixing Room, level 3: Fill the order (definition)

**Defined:** 2026-12-10, one new `grownup` rung (`grownup: { min: 1, max: 3 }`). **Built:** 2026-12-10 in [PR #3108](https://github.com/rjdunlap/neo/pull/3108) ([game page](../games/mixing-room.md)). Level 3 is the second grown-up rung that [Mixing Room](mixing-room.md)'s Next ten line asked for, still slice 6 of the [ratio and proportion study](../deep-dives/subjects/ratio-proportion.md#build-slices-in-order). It keeps the workbench, the lettered jars, whole pours, Undo, Empty, Check, the drop meter, the guided glow and the phone layout of levels 1–2, and changes one thing: **the vat takes an order for an exact number of drops**, so the mix must keep the sample's proportions *and* come to exactly that size.

## Why this rung

Levels 1–2 accept any matching mix, so the smallest match always wins and size only ever limits. Level 3 makes size the question: the sample is 4 drops, the order is 12, so she has to make the same colour three times as big. That is the step from "these two mixes are the same colour" to "what does this colour look like at this size?", the part–whole reading of a ratio: England's KS3 programme asks pupils to "divide a given quantity into two parts in a given part:part or part:whole ratio", and Common Core 6.RP.A.3 and 7.RP.A.2 use tables of equivalent ratios to find missing amounts (both linked from the [parent definition](mixing-room.md#the-workbench)).

The shelf is built so that the obvious move is a trap that teaches. Each case has **one jar that is a copy of the sample**: it matches on its own, but it is a third of the order. Each case also has two **two-thirds mixes** (8 drops that match) that need exactly that sample jar to finish, and **one jar that is never needed**: it is in no finishing set, so pouring it first strands the vat, and the glow's first move is Undo. Both of the line's suggested twists (a jar that is never needed, and a choice of two routes) are inside one rule.

## The rule

- `Case` gains `order?: number`. A level 3 case sets `order` to the vat's capacity (12 in both cases), so the vat's line and the order are the same number, and overflow is refused exactly as at level 2 ("That jar needs four spaces. You have two."). Levels 1–2 leave `order` unset and behave exactly as now.
- **Finished** means `matches(target, totals)` **and**, when `order` is set, `drops === order`. This is a level 3 carve-out from the parent's "total volume is irrelevant to the ratio test": the ratio test itself is unchanged (whole-number cross-multiplication); the drop count is a second, separate condition.
- `smallestAddition`, `par`, `hintFor` and the `stuck` flag all search for a set of unused jars that makes the vat **finished**, within the room left (at most 64 subsets, as now). A vat that matches but is short is therefore not done: its glow is the next pour, never Check.
- `check` gains one verdict, `{ kind: 'short', drops, order, stuck }`, returned for a nonempty vat that matches but is below the order. A full vat that does not match, or a short vat that does not match, gets the existing `miss` verdict (one paint with a bigger or smaller share, or Undo when stuck).

## The two cases

Six jars, three paints, order 12, par 3. One is chosen per round with the seeded generator, as at levels 1–2. Every claim below was checked by enumerating all 63 nonempty subsets of each shelf.

| Case | Paints and sample | Jars (one count per paint) | Finishing sets (exactly 12, matching) | Short matches (refused, one miss) | Full but wrong (one miss) | Never needed |
| --- | --- | --- | --- | --- | --- | --- |
| **Peach** | red, yellow, white; `1:2:1` | A `(2,2,2)`, B `(1,1,3)`, C `(1,1,2)`, D `(1,1,0)`, E `(0,2,0)`, F `(1,2,1)` | A+E+F (par), C+D+E+F | F (4), A+E (8), C+D+E (8) | A+C+D, A+C+E, A+D+F | B |
| **Mint** | yellow, blue, white; `2:1:1` | A `(3,2,1)`, B `(1,1,1)`, C `(2,1,1)`, D `(1,0,1)`, E `(2,2,0)`, F `(2,1,0)` | A+C+D (par), B+C+D+F | C (4), A+D (8), B+D+F (8) | A+D+E, A+B+F, B+D+E+F | E |

Mint's paints and target are new to the game (level 2's vats are red/yellow/white `1:1:1` and red/blue/white `1:1:2`), so level 3 does not replay a level 2 colour. In both cases the sample-copy jar (Peach F, Mint C) is in both finishing sets, every short match can still be finished by adding unused jars, and the never-needed jar is in no finishing set, so a first pour of it is stranded from the start. The par is 3 jars; the four-jar set is the non-par finish.

## What you do

1. The sample card shows the recipe as now. The note reads "Fill an order of 12 drops that matches the sample." The vat’s meter is drawn as at level 2 with the line at the top, labelled "Order: {drops} of 12 drops" instead of "Room left".
2. She pours whole jars (tap), takes back the last (Undo) or all (Empty), exactly as at level 2. A jar that would overflow stays on the shelf with the level 2 line; that is free.
3. She taps Check. An empty vat: "Pour a jar first", no miss. Finished: the round ends. A short match: one miss, a gentle boing, the meter’s empty part pulses and "That’s the right colour, but the order is 12 drops. You have 4." Anything else: one miss and the existing share line. Whenever no fitting addition can finish the vat, the existing "Nothing left fits to fix it. Try Undo." is said in place of the short or share line, as levels 1–2 already do.
4. The finish says the jar count and the par, informational only: "You filled the order in 3 jars, the fewest for this order." or "You filled the order in 4 jars. Fewest for this order is 3." Same sticker either way, and with help.

### First round, played

Peach. She taps F, the sample copy: the vat shows 1 red, 2 yellow, 1 white, 4 of 12. She taps Check: boing, "That’s the right colour, but the order is 12 drops. You have 4." One miss. She pours B: 2 red, 3 yellow, 4 white, now 9 of 12. Check: boing, "Nothing left fits to fix it. Try Undo." (B is in no finishing set, so no addition can reach the order.) Second miss, so the guided sequence starts and counts one hint, and Undo glows. She undoes; the glow moves to A (the smallest finishing addition to F is A+E, lowest letters first). She pours A, then E as it glows: 3, 6, 3 and 12 of 12, and Check glows: "That matches. Tap Check." Finish: "You filled the order in 3 jars, the fewest for this order." Two misses, one hint, one sticker.

## Accounting and help

Unchanged from levels 1–2 except the new verdict: pours, Undo, Empty, spent and overflowing jars, the sample card and an empty Check are free; each Check of an unfinished nonempty vat, short match included, counts one miss; the second miss on the case starts the guided sequence and counts one hint; Help starts it sooner for one hint, and further presses replay the prompt free. The glow is recomputed after every edit: Check on a finished vat, otherwise the first jar of the smallest finishing addition (ties by the ordered letters), otherwise Undo. Following the glow from any legal pour history reaches a finish. Misses and hints go to `ctx.finish` through the shared coach.

## Voice, how-to and layout

New lines in `voice.ts`, all under the unrendered `mixing-room.*` prefix with every count slotted, so they stay on device speech:

| ID | Line |
| --- | --- |
| `mixing-room.start.order` | "Pour whole jars to match the sample. Fill the order: exactly {order} drops. Tap Check when you’re ready." |
| `mixing-room.short` | "That’s the right colour, but the order is {order} drops. You have {drops}." |
| `mixing-room.order.best` | "You filled the order in {n} jars, the fewest for this order." |
| `mixing-room.order.more-jars` | "You filled the order in {n} jars. Fewest for this order is {par}." |

The how-to card gains `{ from: 3, text: 'The order says how many drops: Check needs the sample’s proportions and exactly that many.' }`; the ghost finger keeps following the glow, so at level 3 it pours a finishing set and Checks only when the order is full. The level 3 name is "Fill the order" and its description "Six jars, three paints and an order for an exact number of drops: match the sample at three times its size." (`describeLevel` joins them) The `skills` list gains "Scale a recipe to an exact size". The layout is level 2’s, unchanged (six jars in two rows of three upright, the meter in the vat panel); only the meter’s label and the note text differ, and the upright test runs at level 3 as well.

## Build proof

New level on an existing interaction: `npm run typecheck`, the game's rule tests, one filtered browser play of level 3 and `BROWSER_SUITE=fingerdemo FINGER_ONLY=mixing-room FINGER_LEVELS=3`. The rule tests cover, for both cases: every subset (the finishing sets above and no others, par 3, the short matches returning `short`, the full-but-wrong sets returning `miss`), the never-needed jar in no finishing set and a first pour of it giving `hintFor` Undo, overflow refused without a state change, order independence of a finishing set, seeded choice of both cases over 500 seeds, and the glow followed from every legal pour history reaching a finished vat with Check never lit on a short match. Levels 1–2's existing tests stay unchanged and green. The `autotouch()` bot already follows `hintFor`, so it fills the order without change; the browser play includes the short-match Check (one miss), the guided Undo after the never-needed jar, the non-par four-jar finish and sticker accounting.
