# Harbor Orders, Three mornings: the school form, level 5 (definition)

**Built:** level 5 (branch claude/nightly-harbor-orders-5).

**Status:** defined 2026-12-06 (READY line 2259, docs only) from the [levels 1–4 definition](harbor-orders.md#build-batches)'s later proposal "a school form at the top of `school` with two workshops, small rates and the mornings always given, which needs its own wording check". It is one new level of `harbor-orders`, not a new game. Not built yet: see [Build slice](#build-slice).

**Fun action and purpose:** the same jetty on Lantern Lake, a smaller order. Two workshops, the Oar and the Anchor, each with a sign that shows what it makes in one morning: never more than 3 crates or 3 boats. The order card asks for so many crates and so many boats, and the board always has three mornings. Tap each square to choose crates or boats, watch the order card fill, and send the boat. The catch is that the plan a player reaches for first, each workshop making what it makes most of, never fills the order: one workshop has to make the good it is worse at, or split its mornings. The learning is the grown-up levels' idea at a size a top-of-school player can hold: who should make what, when one workshop cannot do everything. The game does the arithmetic on the order card; the player's work is the plan.

## Identity, band and placement

- **Level ID 5, `school` only.** `LEVELS` becomes `{ school: { min: 5, max: 5 }, grownup: { min: 1, max: 4 } }` and the module's `bands` becomes `['school', 'grownup']`. Grown-ups keep levels 1–4 unchanged; a school player plays level 5 only. A school-only level beside grown-up ones has precedent ([Jar Clues level 5](jar-clues-school.md): school 5, grown-up 1–4; Measuring Post; Orchard Rows). Level 5 has one rung, so the two-smooth-rounds step has nowhere to go, as in Jar Clues 5.
- **Top of `school`, no gate.** As standing rule S2 says for [Picnic Pantry](picnic-pantry.md) ("older content sits at the top of `school` with a note and no gate"), the grown-ups' page line says "about 9 and up", and nothing hides it.
- **Home stays Lantern Lake.** Its land comment already covers a grown-up puzzle that opens its smallest level to school. Opening `school` puts Harbor Orders on Lantern Lake's school side beside Jar Clues. A full side pages and never shrinks a target, so the build only reruns the lands and paging tests; no capacity decision is owed.
- **Overlap.** Swap Meet trades what creatures hold, and Lemonade Stand and Market Stall own prices and coins; none asks who should make what. Village Planner orders jobs in time; here the order of the mornings never matters. Nothing at school asks a player to share work between two makers.

## The board, the order and the generator

Everything in levels 1–4's [workshops, order and plan](harbor-orders.md#the-workshops-the-order-and-the-plan) holds: goods, rates, fills, counts rather than arrangement, and `fewest`. Level 5 changes only the level's rules:

| Level | Workshops | Goods | Top rate | Mornings | Fewest-morning plans | Also required |
| --- | --- | --- | --- | --- | --- | --- |
| 5 · *Three mornings* (school) | 2 (Oar, Anchor) | Crates, boats | 3 | Always 3, printed on the order card, fixed columns | Any number | *Most-of* fails. No best-maker rule |

The **balanced order** stays: each good is wanted at least 4 times and the largest wanted number is at most three times the smallest. With rates of 1 to 3 and three mornings, no workshop makes more than 9 of a good and no order asks for more than 18.

**The generator** is the same loop with level 5's row in `LEVEL_RULES` (`topRate: 3`, `mornings: [3, 3]`, `cut: 1`, `maxPlans: Infinity`): draw rates from 1 to 3, redraw a workshop whose rates are equal or two matching workshops, fill a three-morning board from the seed, lower each wanted number by 0 or 1, then keep the board only when the order is balanced, `fewest` is exactly 3 and *most-of* fails. `bestMakerRule` returns true at level 5. A fallback board (the first example below) is held to the same rules by test.

**Settled by enumeration** (scratch node scripts, not committed; the four examples below were also run through the real `fewest`, `mostOfFills` and `fullPlans` in a throwaway vitest probe):

- Every pair of rate rows from 1 to 3 and every order from 4 to 20 of each good gives **268 valid three-morning boards** over 30 rate pairs.
- The generator over 20,000 seeded draws kept 1,555 boards (about 13 draws per board, longest wait 78 draws) and reached **141 different boards**; runs of 5,000 kept boards on three seeds reached 125, 131 and 142 (the cut of 0 or 1 leaves some of the 268 out of reach). On kept boards, one workshop is **better at both** goods on 436, each workshop is best at a **different good** on 362 (so the order is lopsided and one must split), and they share or tie a best on 757. Fewest-morning plans that use every morning number 1 to 5.

Examples (Oar first):

- **Better at both.** The Oar makes 1 crate or 2 boats; the Anchor 2 crates or 3 boats. The order is 6 crates and 4 boats. The Anchor makes most as boats, and with both on boats no crate is made. The Anchor on crates (6) and the Oar on boats (6) fills it.
- **Each best at one, but lopsided.** The Oar makes 3 crates or 1 boat; the Anchor 1 crate or 3 boats. The order is 10 crates and 6 boats. Each on its best good makes 9 crates and 9 boats: one crate short. The only full plan: the Oar on crates every morning (9) and the Anchor one morning of crates and two of boats (1 and 6).
- **The same best.** The Oar makes 2 crates or 1 boat; the Anchor 2 crates or 3 boats. The order is 7 crates and 6 boats. The only full plan: the Oar on crates (6) and the Anchor one morning of crates and two of boats (2 and 6).
- **Fallback.** The Oar makes 3 crates or 2 boats; the Anchor 3 crates or 1 boat. The order is 5 crates and 6 boats. Both make most as crates, which makes no boats. The Oar on boats (6) and the Anchor on crates (9) fills it; so do two others.

## Play, feedback and credit

Level 5 plays as level 1 does in [Planning, sending, feedback and credit](harbor-orders.md#planning-sending-feedback-and-credit): the board opens at three morning columns with every square a closed door, **Add a morning** and **Take a morning away** are not drawn, tapping squares and signs and the order card is free, **Send it** before the order is full is free and names the first short good, and sending a full plan finishes the round. Because the columns are always the fewest mornings, every full plan is a fewest-morning plan, so level 5 can never count a miss (a test checks this, as it does for level 1). **Help** gives the first hint that applies: "This plan fills the order. Send it." (free) or the lit workshop row ("The Anchor: one morning of crates and two of boats."); following row hints reaches a full plan in at most two hints. The finish line "No plan fills it sooner." is true, since the generator keeps only boards whose fewest is 3. The game code's `ctx.level === 1` checks (columns fixed at the fewest, no morning buttons, no misses) become one `givenMornings(level)` helper that is true at levels 1 and 5.

## Wording check (school)

Every word a level 5 player can meet, checked against what a child at the top of `school` has met:

| Where | Words | Check |
| --- | --- | --- |
| Signs | "3 crates or 2 boats" | Numerals beside drawn goods, each good its own shape; spoken on a tap of the sign |
| Order card | "6 / 4" with a tick on a full good | Comparing numbers to 18 is grade 1 work (1.NBT.B.3 compares two-digit numbers). The game adds the tallies, so no sum is the player's |
| Instruction | "Choose what each workshop makes each morning, and fill the order as soon as it can be filled." | Kept, because it is a rendered clip. "Workshop" is shown by the drawn workshops and the ghost finger; "as soon as it can" is true here since the mornings are the fewest |
| Short and hint notes | "The order still needs 3 boats.", "The Anchor: one morning of crates and two of boats.", "This plan fills the order. Send it." | Short sentences with the row lit; the spoken lines are the existing `harbor-orders.short`, `.row`, `.send` and workshop-name clips |
| Finish | "The order is on its way." "No plan fills it sooner." | Existing clips |
| Never at level 5 | "Add a morning", "Take a morning away", "fewer mornings are enough", the spare-mornings note, the Bell, lanterns | Not reachable: fixed columns, two workshops, two goods. A unit test checks that no level 5 board can produce a spare or add/remove result |

The C3 Framework places specialization at grades 3–5 (D2.Eco.4.3-5, "Explain why individuals and businesses specialize and trade", as the [levels 1–4 source check](harbor-orders.md#source-check) records it), which is the top of `school`. The reading load is grade 1–2; what is hard is the plan, which is the point.

## Presentation

- **Targets at school are 100 units.** At level 5 squares are 110 square (step 115), signs 156 × 110, and the row step 115; **Help** and **Send it** are at least 100 high (levels 1–4 keep their sizes). Only Help and Send it are drawn in the control row, so they take the two right-hand places at 220 × 100 upright and 143 × 100 sideways. The note is not a target.
- **Upright** (390 × 844, and 390 × 625 with the caption bubble): order card, note, the morning headers, two rows of a sign and three squares (156 + 5 + 3 × 115 = 506 of 768 across, centred), the button row, the jetty. A layout test at the upright views and the short view asserts 100-unit squares, signs and buttons with `uprightProblems(view, targets, 100)` and everything above the caption bubble.
- **Sideways:** board on the left, order card, note and buttons on the right as at levels 1–4, with the level 5 step of 115 (three columns fit easily). The same test runs at the sideways and tablet views.
- **Art:** nothing new: the Oar and Anchor workshops, crates, boats, order card and jetty. No new hub icon.
- **Voice:** no new lines. Every line level 5 can speak is an existing `harbor-orders.*` clip (start, order, short, send, row, oar, anchor, done, shortest), so the build needs no Kokoro render. `voice.test.ts` gains a case that every result and hint a level 5 board can produce has its line.
- **How-to card** (avoid "later", "earlier" and "levels", which `howto.test` forbids): level 5 shows the level 1 steps and the note "The mornings are given. Each workshop's best good alone is not enough: one has to help with the other." The level 1 steps (`to: 3` crates-or-boats tap, `to: 3` Send it) need a `from: 5` copy, since step ranges are contiguous; the level 2, 3 and 4 steps stay off level 5.
- **`describeLevel(5)`:** "Three mornings: two workshops with small numbers; give each one the work that fills the order." `describeLevel` stops clamping at 4.
- **Ghost finger:** sets each row of the first fewest-morning plan from the top and taps **Send it**, as at level 1.

## Build slice

**`harbor-orders 3`, level 5 *Three mornings*** (school). `LEVEL_RULES`, `FALLBACKS` and `DESCRIPTIONS` gain a fifth entry; `shape(5)` is two workshops and two goods; `bestMakerRule` returns true at 5; `givenMornings(level)` replaces the `level === 1` checks; the layout takes a minimum target (100 at school) and a column count; `bands` and `LEVELS` change as above.

**Checks:** typecheck; unit tests for level 5 (over sampled seeds a valid board within 3,000 draws, rates 1–3, `fewest` exactly 3, *most-of* fails, balanced order; the fallback meets the same rules; the generator reaches at least 100 different boards over 5,000 seeds; no miss can be counted; no spare, add or remove result; the hint walk reaches a full plan in at most two row hints), the layout test above, voice coverage, howto, registry and lands paging with `school`; one filtered `harbororders` browser play at school level 5 (Send it while short, one Help, rotate, finish with one sticker); one 390 × 844 phone screenshot mid-plan; `fingerdemo` at level 5; a build.

## Source check

Nothing new was opened for this packet. The C3 indicator stands as the [levels 1–4 source check](harbor-orders.md#source-check) records it (opened by that packet's study), and CCSS 1.NBT.B.3 was opened by the Domino Pond session. The rates, orders, fixed mornings and validity rules are game rules; the workshops and goods are invented. The counts on this page come from the enumeration above. Completing a round shows that the player found a plan that fills this order in three mornings; it is not evidence about planning or money in general.
