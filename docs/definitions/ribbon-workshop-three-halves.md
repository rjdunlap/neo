# Ribbon Workshop, Three halves: level 4 (definition)

**Status:** defined 2026-12-05 (docs only, branch `claude/nightly-define-ribbon-three-halves`) as the fractions study's ladder row 5, *make three halves*, in the ID 4 that the [levels 1–3 definition](ribbon-workshop.md#levels) reserved for it. **Built** 2026-12-05 (PR #2841, branch `claude/nightly-ribbon-three-halves`): nothing in this definition is unbuilt. As-built notes are in the game's [design notes](../games/ribbon-workshop.md#design-notes).

Defined from the [fractions study's proposed ladder](../deep-dives/subjects/fractions.md#first-games-proposed-ladder-ribbon-workshop) (row 5: "Make three halves on a 0–2 rail. Label both complete wholes and remaining part; do not cap answer at 1. Mixed/improper names refer to same rational value; no hidden whole change.") and its [anchors](../deep-dives/subjects/fractions.md#anchors-and-evidence-limits). It is one new level of `ribbon-workshop` in Counting Cove, not a new game.

**Fun action and purpose:** the first gift's tag says **3⁄2**, *three halves*. She taps pieces onto the bench as at levels 1–3, but now the ribbon has to run **past the end of the 1-whole spool**: the dashed outline goes on for another half. A ribbon that stops at the spool's end is the tempting answer, and Check says *not long enough yet*. When it is right, the ribbon is labelled **1 whole** over its first part and **½** over the rest, and the pet says both names. The second gift's tag says **1½**, *one and a half*, the same length under its other name, and its tray has a **whole** card for the first time, so *one whole and a half* can be built literally. The learning goal is **a fraction can be more than one whole, and three halves and one and a half are the same length** (CCSS 3.NF.A.2 and 3.NF.A.3c, fractions as numbers including those not between 0 and 1; 4.NF.B.3b–c, decomposing a fraction in more than one way and replacing a mixed number with an equivalent fraction).

## References and source check

Opened 2026-12-05: the Common Core [grade 3 fractions page](https://www.thecorestandards.org/Math/Content/3/NF/) (3.NF.A.2 "Understand a fraction as a number on the number line"; 3.NF.A.3c "Express whole numbers as fractions"; grade 3 denominators are 2, 3, 4, 6 and 8, so halves and quarters are in range) and the [grade 4 fractions page](https://www.thecorestandards.org/Math/Content/4/NF/) (4.NF.B.3b "Decompose a fraction into a sum of fractions with the same denominator in more than one way"; 4.NF.B.3c "Add and subtract mixed numbers with like denominators, e.g., by replacing each mixed number with an equivalent fraction"). The study's [similar-games table](../deep-dives/subjects/fractions.md#similar-games-and-tools) applies as for levels 1–3: a same-size whole stays visible as the reference.

**Wording rule (from the study):** the whole never changes. Every line says the length against the one spool ("one whole and a half more"), never "one and a half spools" in a way that could read as a new whole. *Three halves* and *one and a half* are always said together once the gift is made.

## Overlap

| Game | What it already owns | Why this level is different |
| --- | --- | --- |
| Ribbon Workshop levels 1–3 | Composing a whole, a half, a quarter and three quarters, all inside one whole | Every target there is at most one whole. Here the target is past it, and the bench is used to its full length |
| Ribbon Workshop level 7, *Ribbon Cases* | A whole and a half made across **two** ribbons from one tray | Two separate ribbons; nobody names one ribbon longer than a whole |
| Ribbon Workshop level 8, *How Many Pieces Fit?* | The answer `1½` as a count of half-spool pieces | Measurement division with a changed unit. Level 4 keeps the spool as the only unit |
| Frog Hop levels 9–10, *Fraction Landings* | Positions past 1 on a number line (mixed numbers, R3) | Positions reached by hops. Level 4 composes a length from pieces and names it two ways |

**Identity:** level 4 of `ribbon-workshop`, reusing the gift scene (`game.ts`), its tray, bench, bow, undo, tag and two-gifts-one-sticker round. No new scene file.

## The model (`logic.ts`)

Ticks stay **4 to a whole** and `UNIT = 140`, so no scale changes. The bench's capacity is already **6 ticks**, one and a half wholes, so three halves fill it exactly and the bench, the outline and the spool keep their sizes.

- `Size` gains `WHOLE = 4` (a whole card). Only level 4 stocks one.
- `RibbonPlan` gains an optional `tags?: { first: string; second: string }` naming the instruction and written tag for each gift (`threeHalves` → `3⁄2`, `oneAndHalf` → `1½`). Levels 1–3 leave it out and keep `AMOUNTS`/`WRITTEN`.
- `PLANS[4]`: `name: 'Three halves'`, `snip: false` (no scissors: a snip never helps reach an even target, and the level is about going past one whole), and:

| Gift | Tag | Cases (target ← tray) | Accepted multisets |
| --- | --- | --- | --- |
| 1 (one of three, seeded) | `3⁄2`, *three halves* | 6 ← {½, ½, ½, ½} | ½+½+½ |
| | | 6 ← {½, ½, ½, ¼, ¼} | ½+½+½; ½+½+¼+¼ |
| | | 6 ← {½, ½, ¼, ¼, ¼, ¼} | ½+½+¼+¼; ½+¼+¼+¼+¼ |
| 2 (always this case) | `1½`, *one and a half* | 6 ← {1, ½, ¼, ¼} | 1+½; 1+¼+¼ |

Enumerated by hand from the trays (every sub-multiset summing to 6; the bench refuses anything past 6). Each tray's total is 8 ticks at most, so first-fit `trayLayout` at `ROW_TICKS = 4` keeps **two rows**: gift 2's whole card fills one row alone (560 units) and ½, ¼, ¼ share the other.

**The tempting stop.** Every case has a sub-multiset worth exactly one whole (two halves, or the whole card), so a ribbon that stops at the spool's end is always buildable and is a *short* miss. The fourth half in the first case is refused with the ordinary "no more room" line (free, not a miss), which shows the bench is exactly as long as the tag.

The solver, `hintAction`, accounting and seeding are unchanged: they already work on any `GiftCase`.

## The level

**Numbering and bands.** ID 4, `school` only, inserted in play order after level 3: `LEVEL_IDS` becomes `[1, 2, 3, 4, 6, 7, 8]` and `school` `{ min: 1, max: 8, order: [1, 2, 3, 4, 6, 7, 8] }`. `grownup` stays `[6, 7, 8]`. No saved level or pin moves; ID 5 (*Five sixths*) stays reserved. `describeLevel` row: "Three halves: a ribbon past one whole, then the same length as one and a half".

### First round

The tag shows a mini spool with one whole plus half again, and `3⁄2`. The bench's dashed outline runs the whole bench, with a small `1` mark under it where the spool ends. She taps two halves: the ribbon reaches the mark. She taps the bow: "Not long enough yet. See the gap?" and the last half of the outline flashes. She taps a third half, then the bow. The ribbon is bracketed **1 whole** and **½**, the bow ties, and: "Three halves! One whole and a half more." Gift 2's tag says `1½`; she taps the whole card, then the half, then the bow: "One whole and a half. That is three halves too!"

## Screen and controls

The gift scene as at levels 1–3, sideways and upright (`frameFor`), with three additions:

- **The `1` mark:** a short crayon tick and a small `1` label under the bench rail at `x0 + 4 × UNIT`, drawn at level 4 only. Not tappable.
- **The brackets:** on a made gift, a paper bracket labelled `1 whole` over `x0 … x0 + 560` and one labelled `½` over `x0 + 560 … x0 + 840`, above the fused ribbon, for the rest of that gift.
- **The whole card:** a `560 × 110` tray card labelled `1`, in a different paper colour from the halves. Its hit area is its drawn rectangle.

**The gift's place.** The gift box sits at the outline's end (`x0 + 840`), as at every level. If it overlaps the right-hand buttons or the view's right edge in either frame, it sits **above** the bench end instead (`BENCH_Y − 150`), with a short string to the end mark. The building session checks this on a 390 × 844 phone and sideways.

**Input:** ordinary taps, no drag; every target is at least 120 × 110 as at levels 1–3.

## Accounting, help and finishing

Unchanged from [levels 1–3](ribbon-workshop.md#accounting-help-and-finishing): placing, returning, undo, the tag and a refused place are free; a wrong non-empty Check is one miss; the glow after the second miss counts one hint; two gifts, one sticker, also with help.

## Rule tests (`logic.test.ts`)

1. Every level-4 case is solvable, and the solver's path ends on an exact match.
2. The accepted multisets for each case equal a brute-force enumeration of the tray's sub-multisets summing to 6, and match the table above.
3. **Not capped at one:** every level-4 case has a sub-multiset worth exactly 4 (one whole) and none of those is accepted.
4. **Two names:** gift 1 always uses the `threeHalves` tag and gift 2 the `oneAndHalf` tag with the whole card; seeds 0–199 give valid rounds with two different cases.
5. Every tray lays out in at most two rows with `trayLayout`.
6. From every reachable state, `hintAction` lowers the solver distance by one (the existing property, run over level 4's cases).
7. `LEVELS.school.order` is `[1, 2, 3, 4, 6, 7, 8]` and `grownup` is unchanged.
8. Every accepted multiset at level 4 has a made line, and every level-4 line says both "three halves" and "one and a half" or "one whole and a half".

## Ghost finger, how-to card, voice and registration

- **Ghost finger:** follows `hintAction` as at levels 1–3; one gift fills the demonstration window.
- **How-to card:** goal for level 4 (in `howto.ts`'s level text, no words like "later" or "levels"): "Make a ribbon longer than one whole: three halves, then one and a half." Steps: "Tap a piece and it joins the ribbon." "Tap a piece on the ribbon to take it back." "Tap the bow to check."
- **Co-play:** the grown-up holds up a paper strip one whole long and asks for "three halves"; she lays three folded halves past its end. **Off-screen:** fold two paper strips in half, cut one, and lay one whole and one half end to end; count the halves.

### Voice

New lines use the **unrendered prefix `ribbonlong.*`** (the `ribbon` prefix needs rendered clips, as level 8's `ribbonfit.*` found). Reused as they are: `ribbon.piece.half`, `ribbon.piece.quarter`, `ribbon.short`, `ribbon.long`, `ribbon.empty`, `ribbon.full`, `ribbon.hint`, `ribbon.next`.

| ID | Line |
| --- | --- |
| `ribbonlong.ask.threeHalves` | This tag says three halves. Make a ribbon three halves long. It goes past the end of the spool. Tap pieces, then tap the bow. |
| `ribbonlong.ask.oneAndHalf` | This tag says one and a half. Make a ribbon one whole and a half long. Tap pieces, then tap the bow. |
| `ribbonlong.piece.whole` | One whole. |
| `ribbonlong.made.hhh` | Three halves! One whole and a half more. |
| `ribbonlong.made.hhqq` | Two halves and two quarters make three halves. One whole and a half! |
| `ribbonlong.made.hqqqq` | A half and four quarters make three halves. One whole and a half! |
| `ribbonlong.made.wh` | One whole and a half. That is three halves too! |
| `ribbonlong.made.wqq` | One whole and two quarters. One and a half, and that is three halves too! |
| `ribbonlong.both` | Three halves and one and a half. Same length, two names. |

`ribbonlong.both` plays once after the second gift, before the sticker. `game.ribbon-workshop` and the title are unchanged.

## Check tier

**New level on an existing interaction** (one new piece size, two drawn labels): typecheck; `npx vitest run src/games/ribbon-workshop src/content/howto.test.ts src/content/game-docs.test.ts scripts/voice-clips/clips.test.mjs src/games/upright-catch-up.test.ts`; the `ribbon` browser suite extended with one level-4 case (stop at one whole and see the short miss, finish both gifts); `BROWSER_SUITE=fingerdemo FINGER_ONLY=ribbon-workshop FINGER_LEVELS=4`; one 390 × 844 phone screenshot of a made gift 1 with its brackets, and one of gift 2's tray with the whole card. No build needed unless shared files change.

### Expected files

`src/games/ribbon-workshop/{logic.ts, logic.test.ts, game.ts, art.ts, voice.ts, howto.ts, index.ts}`, `scripts/browser-check.mjs`; at closeout `docs/games/ribbon-workshop.md` (`npm run game-docs`), this file's status line, `ribbon-workshop.md`'s reserved-ID notes, the fractions study's ladder row, READY and a verification entry.

## Open decisions

Each has a default the build uses. None waits on the developer.

1. **Capacity.** Default: keep 6 ticks, so the outline fills the bench and a fourth half is refused (free). The alternative, a two-whole bench at a smaller scale so a too-long ribbon is a real miss, needs quarters drawn under 140 units, which breaks the inherited 100-unit hit rule on an upright phone.
2. **Written improper fraction.** Default: `3⁄2` on gift 1's tag (grade 3 includes fractions as numbers past 1 and whole numbers as fractions). The alternative is the words *three halves* on the tag; pick it only if a playtest shows the slash confusing.
3. **Scissors.** Default: none at level 4 (a snip never helps an even target). Snipping returns at *Five sixths* (level 5), which needs its own definition.
4. **Bands.** Default: `school` only, between levels 3 and 6. Not added to `grownup`, whose ladder starts at Whole Switch.
