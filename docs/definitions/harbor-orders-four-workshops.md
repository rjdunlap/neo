# Harbor Orders, Four workshops: level 7 (definition)

**Status:** claimed on branch `agy/harbor-orders-7` (from defined 2026-12-08, Next ten line 2929, docs only) from the [levels 1–4 definition](harbor-orders.md#build-batches)'s later proposal "a fourth workshop, which needs its own layout check". It is one new grown-up level of `harbor-orders`, not a new game. Not built yet.

**Fun action and purpose:** the same jetty, planning board and order card, now with four workshops along the shore. Each one turns out crates or boats in a morning, and the player decides who makes what so that the order leaves in the fewest mornings. Levels 2–4 teach that being best at something is not the same as being the one who should do it. With four workshops that idea becomes a method. Line the workshops up by what each gives up: how many boats it would have made instead of its crates. The ones that give up least make crates, the ones that give up most make boats, and at most one in the middle splits its mornings. The fourth workshop is often the surprise: it is worse than another workshop at crates, yet it is the one that should make them, because it is even worse at boats.

## Identity, band and placement

- **Level ID 7, `grownup` only.** `LEVELS` becomes `{ school: { min: 5, max: 5 }, grownup: { min: 1, max: 7, order: [1, 2, 3, 4, 6, 7] } }`. Grown-ups step 6 → 7 and never land on the school form, and the school band is unchanged. Nothing is renumbered.
- **Same land, sticker, music and hub tile** (Lantern Lake). `describeLevel(7)`: "Four workshops: line them up by what each gives up, and give each the work it gives up least to do." `describeLevel`'s clamp moves from 6 to 7.
- **Two goods, no lanterns, no early boat.** Level 7 is level 3's board with a fourth row. The new step is the fourth workshop and the line-up; a third good or a second boat on top would make the board harder to read without teaching more, and the layout below is checked only for two goods.
- **Overlap.** Nothing new beyond the [levels 1–4 definition](harbor-orders.md#identity-and-overlap)'s list. There is still no money, price, wage, timer, ranking or saved plan.

## The fourth workshop

**The Wheel**: a ship's wheel on its sign, a ring with eight spokes whose ends poke out as handles. It is told apart from the oar, anchor and bell by shape. `WORKSHOPS` becomes `['Oar', 'Anchor', 'Bell', 'Wheel']`, and `art.ts` draws the sign in Pixi `Graphics` with palette colours. The rows stay in board order: Oar, Anchor, Bell, Wheel. The board never sorts them for the player, because lining them up is the player's job.

## The model and the generator (`logic.ts`)

The levels 1–4 model is unchanged. `fewest` already works for any number of workshops, and at four workshops, two goods and three mornings it walks at most 4⁴ = 256 full count-plans per morning count. `shape(7)` is `{ workshops: 4, goods: 2 }`.

**What a valid level 7 board is.** This is the rule list the generator redraws against and the rule tests check:

1. Each workshop's crate and boat rates are whole numbers from 1 to 5, and the two are not equal.
2. The four workshops have four different crate-to-boat ratios. So no two have the same rates, and none is a scaled copy of another (not 2·4 and 1·2). The line-up then has no ties.
3. The fewest mornings are exactly 3.
4. Between 1 and 4 fewest-morning plans use every square (`fullPlans`, as levels 3–4 count them).
5. *Most-of* fails: every workshop on the good it makes more of, every morning, does not fill the order in three mornings.
6. **The line-up holds**, meaning at least one of those plans follows it. In such a plan at most one workshop splits its mornings between crates and boats. Every workshop that makes crates also has a crate-to-boat ratio at least as high as every workshop that makes boats. This keeps the how-to card's advice true on every board the player sees. The prototype found boards where only a plan off the line-up reaches three mornings, because whole mornings make rounding matter. Those boards are left out.
7. **The balanced order** of levels 1–4 holds: each good is wanted at least 4 times, and the larger wanted number is at most three times the smaller.

The order is drawn as at levels 2–4. Fill a three-morning board with goods from the seed, take what it makes, and lower each good by 0 to 2. `LEVEL_RULES` gains entries so that `LEVEL_RULES[level - 1]` stays valid. Level 6 needs a placeholder row, because it draws authored cases, and level 7 gets `{ topRate: 5, mornings: [3, 3], cut: 2, maxPlans: 4 }`. The ratio rule and the line-up rule go in `bestMakerRule` (or a level 7 check beside it), and `planCap(7)` counts full plans.

**Draw budget.** These are measurements from a prototype on the developer's Mac, written with this packet as a scratch test on the real `logic.ts` and not committed. In two runs of 100,000 seeded draws, 308 and 317 boards were kept, about one draw in 320, and every kept board was different. The longest wait was 2,133 draws, and an earlier run of 80,000 draws under looser rules took about one second. So level 7 gets its own budget of 10,000 draws, which is still well under a tenth of a second on the Mac. It also gets a seventh `FALLBACKS` board, the worked example below. If the build's phone check shows round start stalling, it switches level 7 to a pool of kept boards, as level 6 uses authored cases. These are prototype numbers, not rule-test totals: the build's tests check the rules above on their own seeds.

Among the kept boards, the count of fewest-morning plans was spread across the cap: 1 plan in 60 boards, 2 in 143, 3 in 200 and 4 in 222. Every fewest-morning plan had a workshop that splits its mornings in 400 of the 625 boards. Every fewest-morning plan followed the line-up in only 64 boards, so the hint walk must not assume that it does (see below).

**Worked example (also the fallback).** Check this example by enumeration (a Python brute force over every arrangement of squares, run with this packet):

- **Rates:** the Oar makes 4 crates or 5 boats, the Anchor 5 or 3, the Bell 1 or 4, and the Wheel 2 or 1.
- **Order:** 25 crates and 20 boats.
- **Fewest mornings:** 3, and only one plan fills the order in three:
  - the Anchor and the Wheel make crates every morning (15 + 6);
  - the Bell makes boats every morning (12);
  - the Oar makes crates one morning (4) and boats two (10).

  That makes 25 crates and 22 boats.
- **Most-of fails:** the Oar on boats, the Anchor on crates, the Bell on boats and the Wheel on crates make only 21 crates.
- **The lesson:** the Wheel makes crates every morning although the Oar is twice as good at them. To make 2 crates, the Wheel gives up 1 boat. To make 4 crates, the Oar gives up 5. Lined up by what they give up (the Wheel, the Anchor, the Oar, the Bell), the crates go to the front, the boats to the back, and the Oar in the middle splits.

## Play, feedback and credit

Everything from levels 2–4 holds, with no exceptions. The round opens with one morning and empty squares, and **Add a morning** and **Take a morning away** are drawn. Square taps are free. **Send it** is drawn ready only when the order is full. A full plan sent with mornings to spare counts one miss for each distinct plan. The hint list, the two-miss assisted hint and the supported finish are unchanged.

- **Hints.** Keep the four kinds and their order. Kind 4 still aims at the reachable fewest-morning plan that agrees with the most rows on the board, which is not always a line-up plan. A hint names a true shortest plan either way, and the build need not change how a plan is chosen. The rule test walks sampled boards from sampled starting plans. It checks that following hints reaches a plan that fills in three mornings within four row hints plus the mornings to add or remove.
- **The finish** is unchanged: "Three mornings. No plan fills this order in two."

## Voice and how-to

**No new voice lines.** `voice.test.ts` requires a recorded clip for every line in `voice.ts`, and a feature build does not run Kokoro, so a line "The Wheel." would fail CI until a voice session renders it. A kind 4 hint on the Wheel's row speaks `harbor-orders.row` ("Set the lit workshop's mornings.") on its own. The ring around the row and the on-board note ("The Wheel: three mornings of crates.") name it. The other three rows keep their spoken names. Tapping the Wheel's sign gives the existing short cue, with its rates in the note. A spoken "The Wheel." is a later *Better voice* line, queued only if a playtest note asks for it. The instruction stays `harbor-orders.start`.

**How-to for level 7.** A card holds four steps, and the shared first step ("Each sign shows how many of each good its workshop makes in a morning.") stays. Level 7 adds three (`from: 7`):

- "Tap a square to pick crates or boats. Watch the order card fill."
- "Line the workshops up by what each gives up: the boats it would make instead of its crates. The front makes crates, the back makes boats, and one may split."
- "Tap Send it when both goods are ready."

Level 6's three steps, its finish line and its note, which today have no upper end, gain `to: 6`. Level 7's finish is "The boat leaves when the order is full and no shorter plan can fill it." (`from: 7`, the levels 1–5 wording). Its note (`from: 7`) is "A workshop that is worse at crates can still be the one to make them. Trying ideas is free, and Help shows a step."

**Ghost finger.** It adds mornings up to three, sets each row of the first line-up plan from the top, and taps **Send it**.

**Co-play and off-screen** are unchanged. The off-screen suggestion (who chops and who washes up) works with four people as well.

## Presentation

The board is level 3's board with a fourth row: a sign and up to six squares, 94 units apart upright, so every square is 89 units, over the grown-up minimum of 64. Landscape keeps 96 units, or less where the view is narrower.

**Layout check, 2026-12-08.** A throwaway scratch vitest, not committed, ran the real `layout(view, 4, 2)` and `uprightProblems` at 64 units on `UPRIGHT_VIEWS`, the 390 × 625 short view, the captioned 625 × 390 sideways view and the 1024 × 768 tablet. Everything passes but one thing:

- **The captioned small phone fails by one unit (`UPRIGHT_VIEWS.captioned`, the 375 × 667 phone less its caption strip).** The upright top is clamped at 106, the controls end at 782, and the caption band starts at 781.
- **The fix is to lower the clamp's minimum from 106 to 96.** In `layout.ts` that is `Math.max(96, Math.min(230, …))`. With it, the controls end at 772, and `uprightProblems` still finds nothing in the Home and "?" column or the guide's corner.
- **Levels 1–6 do not move.** The clamp only bites when the computed top falls below 106, and with three rows it comes out at about 185 on that view.

The remaining views:

- **Short view.** The four-row board ends at 793 against the band at 806.
- **Landscape.** The tablet and sideways views end at 518 and 520, and the jetty stays apart from the controls.
- **Uncaptioned phones.** They keep the 230 top.

The build's `upright.test.ts` adds `{ level: 7, workshops: 4, goods: 2 }` to its boards, and its 44 CSS px check covers four rows as well.

## Build slice

**`harbor-orders` level 7, *Four workshops*** (grown-up; new levels on an existing interaction, plus one sign's art and one layout constant). It covers:

- `shape(7)`;
- the Wheel in `WORKSHOPS` and `art.ts`;
- the level 7 rules, `LEVEL_RULES` entries, its draw budget and fallback;
- the ladder `order` and `describeLevel(7)`;
- the layout clamp;
- how-to steps and ghost finger.

It adds no new voice lines.

**Checks:**

- typecheck;
- the game's tests:
  - over sampled seeds, a level 7 board is found within its budget and meets every rule above: rates, distinct ratios, three fewest mornings, one to four full plans, *most-of* failing, the line-up holding and the balanced order;
  - the worked example's single plan, and that *most-of* makes 21 crates;
  - the hint walk with four rows;
  - levels 1–6 unchanged (their tests stay as they are);
  - the ladder steps 6 → 7 and never offers 5 to `grownup`;
  - voice coverage: every result and hint a level 7 board gives has an existing line, and a hint on the Wheel's row speaks `harbor-orders.row`;
  - how-to coverage;
  - the layout test with four rows, including the captioned phone.
- one filtered `harbororders` play at level 7: one send with a morning to spare, one hint, then the finish;
- `BROWSER_SUITE=fingerdemo FINGER_ONLY=harbor-orders` at level 7.

No build (no shared files or assets change), and no world, couch or offline suite.

**Expected files:** in `src/games/harbor-orders/`, `logic.ts`, `logic.test.ts`, `layout.ts`, `upright.test.ts`, `game.ts`, `art.ts`, `voice.test.ts` and `howto.ts`. Also the content barrels and the `harbororders` browser case. At closeout: `docs/games/harbor-orders.md` (with `npm run game-docs`), this packet's status line, the verification entry and coverage row.

## Source check

No new source. The levels 1–4 packet's specialization anchor (C3 D2.Eco.4.3-5) still covers who makes what. The line-up by what each maker gives up is the standard account of comparative advantage with more than two producers, recalled and not cited to a standard. The grown-ups' wording stays "Decide what each workshop makes each morning so that the order is filled in the fewest mornings." The rates, rules and example are game rules, checked by enumeration with this packet.
