# Monster Munch level 14: Lunch boxes (definition)

**Status:** defined 2026-12-01 (docs only); built 2026-12-02 (see the [game page](../games/monster-munch.md)).

*Game `monster-munch` · top of `school`, about 9 and up · from the [number-structure study](../deep-dives/subjects/number-structure.md#candidates-and-recommended-order) NS2, handed to the [Monster Munch dive](../deep-dives/monster-munch.md#build-slices-in-order); home settled by the study's decision 4 (lean: Monster Munch, not Pet Kitchen).*

**Fun action and purpose.** A basket of cookies is going on a picnic. She taps the stack of empty lunch boxes and four cookies hop into a box, one at a time, and its lid snaps shut. She keeps packing until fewer than four are left. Then the pet asks one of three questions about the same packed table: **how many boxes do we need so no cookie is left out**, **how many friends get a full box**, or **how many cookies are left for the pet**. The three number pads always show exactly those three readings, so the pick depends on what the question needs, not on the arithmetic. The purpose is interpreting a remainder in context: round up, round down, or use the leftover itself ([CCSS 4.OA.A.3](https://www.thecorestandards.org/Math/Content/4/OA/), opened by the study). As the study requires, the leftover is always cookies on screen that go somewhere (into one more box, back to the basket, or to the pet), never a number after an "r".

## Overlap and identity

Checked against `origin/main` at `57faacb2c` (the game's page, `logic.ts`, `howto.ts`, `voice.ts`, GAMES.md and the number-structure study).

- **Monster Munch 8 and 11** already make groups with a leftover: level 8 shares (*how many each*), and level 11 makes groups of two or three (*how many friends*, *how many left*). Both answer the leftover only as a count. Lunch boxes keeps level 11's grouping act and its cave and seats. What is new is the decision about **what the leftover means**, so it is a new level on level 11's interaction, not a new game.
- **Orchard Rows** (NS1) deals saplings into equal rows with a leftover in the basket, and asks which row count works. It never asks what to do with the leftover.
- **Little Helpers 6** makes equal teams. Nothing there rounds up or down.
- **Pet Kitchen** keeps fractions and recipes (the study's decision 4).

## Bands and level ID

The next free ID is **14** (levels 1–13 are built). It is appended at the top of the school order and is not an entry level, so no saved level or pin is renumbered:

| Band | Order after this level |
| --- | --- |
| school | `[6, 7, 12, 8, 11, 13, 14]` (`max` 13 → 14) |
| lap, toddler, preschool, pre-K | unchanged (14 is not listed) |

`describeLevel(14)` gives the plan's name; the game page's *about 9 and up* note goes on the level's row.

## The model (`logic.ts`)

- A plan `{ mode: 'boxes', rounds: 3, min: 4, max: 4, name: 'Lunch boxes: pack four to a box, then say how many boxes, how many full boxes, or how many cookies for the pet' }` appended to `MUNCH_PLANS` as entry 14. `MunchMode` gains `'boxes'`.
- **Box size is always four** (the sign shows a box with four cookie places, said once: "Four cookies fit in a box"). The food is always cookies (`pool` unset), so the box picture stays the same.
- **Cookie counts** come from `LUNCH_COUNTS = [9, 13, 14, 17, 18, 19]`. These are the counts from 9 to 19 where, with `q` full boxes and `r` left over, `r` is 1 to 3 and the three readings `q + 1` (boxes needed), `q` (full boxes) and `r` (for the pet) are **three different numbers**. A remainder of zero is left out on purpose: with nothing left over, all three questions would have the same answer (level 11 already covers zero).
- **Questions:** `type LunchQuestion = 'pet' | 'need' | 'full'`. Each level plays all three once. Round 1 is always `pet`, the reading she already knows from levels 8 and 11, and rounds 2–3 are `need` and `full` in a seeded order. Each round draws a different count from `LUNCH_COUNTS`.
- `lunchAnswer(cookies, q)`: `need` → `ceil(cookies / 4)`, `full` → `floor(cookies / 4)`, `pet` → `cookies % 4`.
- **Pads:** `lunchPads(cookies, rng)` returns the shuffled `[q + 1, q, r]`. Unlike `numberChoices`, the wrong pads are never near-misses. They are the other two readings, so every wrong pad is a misreading the pet can name.
- `MunchRound` carries `cookies` and `question`. `MunchTable` gains `packed` (how many boxes are closed) and `basket` (cookies not yet packed). `MunchQuestion` gains `'need' | 'full' | 'pet'`, answered by `munchAnswer` through `lunchAnswer`.
- **Packing:** `canPack(t)` is `t.basket >= 4`. A pack moves four cookies from the basket into a new box. When `canPack` becomes false, packing ends by itself and the question is asked: there is no bell.

### Rule tests

- `LUNCH_COUNTS` is exactly the set of counts from 9 to 19 with `1 ≤ r ≤ 3` and `r ∉ {q, q + 1}` (computed in the test, not copied).
- Each level has three rounds: round 1 is `pet`, rounds 2–3 are `need` and `full` once each, and the three counts are all different.
- `lunchPads` always holds three distinct numbers, from 1 to 5, including the right answer for each question.
- `lunchAnswer` gives ceiling, floor and remainder; for every count, `need = full + 1` and `full × 4 + pet = cookies`.
- `canPack` allows exactly `floor(cookies / 4)` packs; the cookies packed plus the basket always equal the round's count.
- `munchTouch` for `boxes` returns `'pack'` while `canPack`, then the right pad; `munchHint` returns `'pack'` while packing is open (never needed, since a pack is never wrong) and `'pad'` after.
- `LEVELS.school` is the order above, `munchPlan(14)` is the boxes plan, and levels 1–13 plan as before (same seeds, same rounds).

## A round, step by step

1. The basket of cookies sits on the tray; beside it, the stack of empty lunch boxes; the sign shows one box with four cookie places. The pet says `munch.lunch` ("Lunch boxes for the picnic! Four cookies fit in a box. Tap the boxes to pack them!").
2. **Packing.** She taps the box stack (or the basket: both pack). Touch-down lifts the stack at once. An open box slides out, four cookies hop in one after another, the lid shuts and the box joins the row of packed boxes; the pet counts the boxes (`munch.box`, "Box {n}!"). Taps during the hop are ignored, never missed.
3. **Packing ends by itself** once fewer than four cookies are left: the leftover cookies stay in the basket, and the stack dims. The pet says `munch.box-short` ("Only {r} left. Not enough for a full box!").
4. **The question**, by round:
   - `pet`: `munch.lunch-pet` ("The cookies that can't fill a box go to the pet. How many cookies for the pet?"). Right: the leftover cookies hop to the pet, who munches, and the existing `munch.left-yes` ("{n} left over! Those go to the pet. Yum!").
   - `need`: `munch.lunch-need` ("Every cookie comes to the picnic! How many boxes do we need?"). Right: one more box slides out, the leftover cookies hop into it and the lid shuts with empty places showing; `munch.lunch-need-yes` ("Yes! {n} boxes. The last one isn't full, but no cookie is left out!").
   - `full`: `munch.lunch-full` ("Each friend gets a full box of four. How many friends get a box?"). Right: friends come out of level 11's cave, one to each full box (at most four, which fits level 11's four seats), and the leftover cookies roll back into the basket; `munch.lunch-full-yes` ("Yes! {n} friends get a full box!").
5. The pads' ask waits for its line and is said at her first pad tap, as level 11's pads do (`Game.sayWaitingAsk`). After three rounds, `munch.done` and the usual finish.

## Misses and hints

- **Packing is never a miss.** A tap on the dimmed stack after packing ends repeats `munch.box-short`.
- **A wrong pad is one miss**, and the pet names the reading she picked and shows what it would mean; then the question stays open:
  - `need`, she picked the full-box count: the leftover cookies wobble in the basket; `munch.lunch-left-out` ("With {n} boxes, {r} cookies are left out! They need a box too.").
  - `full`, she picked the boxes-needed count: the leftover cookies wobble; `munch.lunch-not-full` ("One box would have only {r}. A friend gets a full box of four!").
  - `need` or `full`, she picked the leftover count: the packed boxes pulse; `munch.lunch-count-boxes` ("{r} is the cookies left over. Count the boxes!").
  - `pet`, she picked either box count: the leftover cookies glow briefly; `munch.lunch-count-left` ("That's how many boxes. How many cookies are left over?").
- **After two wrong pads in a round** the right pad glows with the existing `munch.hint.pad` ("Try the glowing number!"): one hint.
- **Accounting:** misses are wrong pads; hints are pad glows. Packing has no misses, so the difficulty step reads only the questions. A round won with the glow counts as helped, not as independent mastery.

## Screen and controls

- **Targets:** the box stack is at least 150 × 130 and the basket at least 220 × 130, both tappable for packing. The pads reuse level 11's (150 pitch, 120 across). Packed boxes, cookies inside them and the leftover cookies are not targets.
- **Cookies in the basket** are drawn smaller than level 11's tray foods (they are not targets), in rows of five, up to four rows for 19.
- **Upright (the phone):** the basket hangs from the bottom edge beside the guide's corner where level 11's tray is, the box stack takes the cave's place, and the packed row (up to five boxes, 120 × 100 at 140 pitch, each showing a 2 × 2 grid of cookie places) runs across the full width above it; the pads hang above the row where level 11's do. Friends at the `full` answer use level 11's seats.
- **Sideways:** level 11's layout, with the packed row above the tray and the stack at the cave.
- `upright.test.ts` gains level 14 at 390 × 844 and 844 × 390: the stack, basket and pads keep their sizes, clear the pet's corner and do not overlap; five packed boxes and the leftover fit on screen.

## Ghost finger, how-to card and voice

- **Ghost finger:** `munchTouch` returns `'pack'` (the box stack) until packing ends, then `{ pad: answer }`.
- **How-to card:** one level-scoped step and finish line, short because `howto.test.ts` caps a card's total characters:
  - step `{ from: 14, to: 14, text: 'Tap the boxes to pack four cookies at a time. When fewer than four are left, listen to the question: boxes needed so no cookie is left out, full boxes for friends, or cookies for the pet. Tap that number.' }`
  - finish `{ from: 14, to: 14, text: 'The round ends when the question is answered.' }`
- **Voice:** new lines in `voice.ts`: `munch.lunch`, `munch.box`, `munch.box-short`, `munch.lunch-pet`, `munch.lunch-need`, `munch.lunch-full`, `munch.lunch-need-yes`, `munch.lunch-full-yes`, `munch.lunch-left-out`, `munch.lunch-not-full`, `munch.lunch-count-boxes`, `munch.lunch-count-left` (wording above). The pet's answer reuses `munch.left-yes`; the glow reuses `munch.hint.pad`. Run `node scripts/content-barrels.mjs`. The new lines use device speech until the clips are next rendered (the build does not render them).

## Content review

The arithmetic is checked by the rule tests. Rounding up for boxes, rounding down for full boxes, and the remainder as the leftover are the three readings of a remainder in CCSS 4.OA.A.3, which the study opened. The NAEP bus item and Silver, Shapiro and Deutsch (1993), which the study marks as recalled and not opened, are **left out**: no line or note claims what they found. The level makes no claim beyond what she does.

## Left for later

- Box sizes other than four (three to a box gives fewer distinct counts under the rule above), and other foods in the boxes.
- A round where she chooses which reading a picture scene needs before any question is spoken.
- **Device check (for DEVICE-CHECKS once built, parked while the focus is the phone):** does a nine-year-old pick by the question's meaning, or learn the pads' positions?

## Build checks

New level on level 11's interaction, with a new act (packing) and new pads: typecheck, the rule tests above (with the existing Monster Munch tests unchanged), `upright.test.ts`, one filtered browser play of 14 upright on a touch phone with one wrong pad and one glow, `fingerdemo` at 14, and a 390 × 844 phone screenshot after packing.
