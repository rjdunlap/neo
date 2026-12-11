# Trackway Tales, level 5: Two creatures (definition)

**Built:** level 5 (PR #3176); nothing left to build here.

**As built:** pair captions are two short lines (the big walker's line, then the little one's); the little walker in replays stands above the gray walker's head rather than at the center line so the two never hide each other; tapping a column half with no print falls back to the nearest print. The pet's lines were built as the unrendered `tracktwo.*` keys and renamed `trackway-tales.*` with clips in the voice pass (PR #3184).

**Defined:** 2026-12-11, school top (and the grown-up window). **Built 2026-12-11.** Level 5 is the second of the [deep-time study](../deep-dives/subjects/deep-time.md)'s later cases that [Trackway Tales](trackway-tales.md#levels) names as appending above level 3 ("a turn, two creatures, a real reviewed trace"): two creatures. It keeps the mud strip, the practice strip, the cards, the magnifier, Check and Can't tell of levels 3–4, and adds one thing: a second, smaller walker whose prints are mixed into the same mud. [Level 4](trackway-tales-4.md) (the turn) is unchanged and stays one walker.

## Why this rung

Levels 1–4 read one trail. When two animals cross the same ground, the marks arrive mixed, and the first job of anyone reading them is to sort them: which prints belong to which maker, told apart by a feature that stays the same along a trail (here, size). Only then can each trail be read on its own, with the toes and the gait as before. Level 5 makes that sorting the new step. Every card proposes what *both* walkers did, so a card that reads the mixed marks as one trail, or gives the big walker the little one's way, never fits.

The two cases keep the level 3–4 pattern: in one the marks tell, and Can't tell is a miss; in the other a puddle over the far end hides where the little walker's gait could have changed, two cards leave the same visible marks, and Can't tell is right.

Nothing new is claimed about real animals. Several makers crossing one surface is a real thing trackway readers sort out, but the two walkers, their sizes and the gait model stay invented, and the how-to card keeps saying so. **Who went first** (one print pressed over another) is a real clue too, and is deliberately not here: see [Later, not here](#later-not-here).

## What you do

1. The mud strip shows **two sizes of prints** mixed along the same eight columns: the gray mud walker's big pads, as at levels 1–3, and the **little walker's** smaller, sandier pads nearer the strip's center line. The pet: "Two walkers crossed this mud, a big one and a little one. Look at the sizes. What did each one do? Tap Play on each card."
2. Tapping a print opens the magnifier as before, and now also **sorts the mud**: every print of that size gets a soft outline and the other size dims, until the lens closes. Each column has a big and a little print in the same half, so the first tap on a column half shows its big print and a second tap on the same place switches to the little one (and back); she never has to hit the small print itself. The lens says "big foot" or "little foot" and which way its toes point. Looking is free.
3. Each card shows two short rows of prints, big on top and little below, and tapping Play runs **both ghosts** along the practice strip at once (the gray walker and a little sandy one), each from its own start, stamping ghost prints of its own size.
4. She lifts a card onto the study board and Checks, as before. Ghost prints slide onto the mud and light green, the big walker's in its own order first, then the little walker's in its own order.
5. A wrong card stops at the first print that differs; the orange flash rings that print, and the pet first says whose feet to look at ("Look at the little feet.") and then names the difference with the existing extra, missing or toe line.

## Rules (`logic.ts`)

- **Makers.** A `Mark` gains `maker: 0 | 1` (0 the gray mud walker, 1 the little walker). Levels 1–4 use maker 0 only, so every existing stamp, key and test is unchanged. The mark key becomes `maker:lane:col:row:heading`. A `Spot` gains `maker` the same way (default 0). Level 5 uses lane 0 only: nobody turns.
- **Pair cards.** A new `PairId` names one existing movement for each walker; `PAIRS: Record<PairId, { big: MoveId; little: MoveId }>`. `stampPair(p, cols)` is `stamp(big)` with maker 0 followed by `stamp(little)` with maker 1; `fits`, `columnDiff`, `firstMismatch` and `orderedSpots` take a pair the same way they take a movement (a level 1–4 movement is a pair with no little walker, so one code path serves both). No new movement is added. The six pairs and their spoken names:

  | `PairId` | `big` | `little` | Spoken name |
  | --- | --- | --- | --- |
  | `walk+walk-back` | `walk` | `walk-back` | "the big one walked this way, the little one walked back" |
  | `walk-back+walk` | `walk-back` | `walk` | "the big one walked back, the little one walked this way" |
  | `walk+hop-back` | `walk` | `hop-back` | "the big one walked, the little one hopped back" |
  | `hop+walk-then-hop` | `hop` | `walk-then-hop` | "the big one hopped, the little one walked, then hopped" |
  | `hop+walk` | `hop` | `walk` | "the big one hopped, the little one walked" |
  | `walk+walk-then-hop` | `walk` | `walk-then-hop` | "the big one walked, the little one walked, then hopped" |

- **Path order.** `orderedSpots(pair, o)` visits maker 0's columns in the big walker's heading, then maker 1's columns in the little walker's heading, skipping puddle columns. For a level 1–4 movement it visits exactly what it does today. `informativeSpot` takes spots in a fixed order (maker 0 left to right, then maker 1 left to right), as it now uses `walk`'s order.
- **The two cases** (verified with an enumeration prototype against the built `stamp` model on 2026-12-11; the build's tests assert them):

  | Case | `observedFrom` | `puddle` | `cards` | `accepted` | First mismatch of each wrong card |
  | --- | --- | --- | --- | --- | --- |
  | `L5-cross` | `walk+walk-back` | none | `walk+walk-back`, `walk-back+walk`, `walk+hop-back`, Can't tell | `walk+walk-back` | `walk-back+walk`: toe, big walker, column 7 (the same pads, but every big toe points the other way: the card gave the big walker the little one's way). `walk+hop-back`: extra mark, little walker, column 7 |
  | `L5-hidden` | `hop+walk-then-hop` | columns 3–7 | `hop+walk-then-hop`, `hop+walk`, `walk+walk-then-hop`, Can't tell | `hop+walk-then-hop`, `hop+walk` → **Can't tell** | `walk+walk-then-hop`: missing mark, big walker, column 0 (the big walker's two feet together there) |

  Why `L5-cross` tells: 16 marks, one big and one little in every column. The two walkers press the same rows column by column, so position alone does not sort them, but size does, and then the toes say who went which way. Why `L5-hidden` cannot: the little walker's visible marks are L0 R1 L2, one foot then the other, and whether it went on walking or started hopping happens under the puddle (7 visible marks either way). With no puddle, `hop+walk` fails at the little walker's column 3 (the test asserts it), so the ambiguity is *because of* the puddle, as at levels 3–4. Can't tell is right in exactly one level-5 case and wrong in the other.
- **Rounds.** One of the two cases by seed, cards shuffled with Can't tell last; the session's first round is authored: `L5-cross` with cards `walk-back+walk`, `walk+hop-back`, `walk+walk-back`, and the magnifier starting on the little walker's column 0 mark, so the sorting outline is shown once ("Little feet. Its toes point left."). At level 5 `makeRound`'s pre-magnified mark is always a maker 1 mark.
- **Accounting** is levels 3–4's, unchanged: a non-fitting card is a miss; Can't tell with one fit is a miss; Checking a fitting card while another fits is never a miss (the pet replays the other fit and Can't tell wiggles, with `trackway-tales.both-fit-two`); two misses light the glow and count one hint; Show a hint plays the lowest informative spot, counted once per round. Sorting by tapping prints is looking and is never counted.

## Ranges and saved levels

`PLANS` gains `{ id: 5, name: 'Two creatures: big and little prints mixed in the same mud; sort them by size, then say what each did' }`. `COLS[5] = 8`. `LEVELS` becomes `{ school: { min: 1, max: 5 }, grownup: { min: 2, max: 5 } }`. No `order`. Saved progress needs no migration: level 5 is new at the top of both bands. `src/games/registry.test.ts` lists the game; grep it for pinned ranges when changing `LEVELS`.

## Code touchpoints (`game.ts`, art)

- **Strip.** Same `STRIP_H` (160) and column widths as level 3, one lane (no dashed divider). `drawPad` at scale 1 is about 70 units long and 39 across (an 18-unit ellipse plus toe dots at ±13). At level 5 the big rows move out from ±40 to **±52** from the center line (a pad then spans 32–72 units from it, inside the strip's 80-unit half), and the little pads are drawn at **scale 0.6** (about 42 long and 23 across, never smaller, so size still reads at a glance) at **±16** (spanning 4–28 units), leaving a clear gap between the sizes and between the two little rows. The little fill is a lighter sand tone from `src/art/palette.ts` with the same crayon outline ([ART-STYLE](../ART-STYLE.md)). Size is the sorting clue; the tint only supports it, so the level reads the same without color. The upright layout keeps the same strip height, so these offsets hold there too.
- **Sorting look.** The tap target is a whole column half (one column wide, 80 units tall, the area a mark tap already uses), never a single pad. The first tap on a column half opens the lens on that half's big print; a second tap on the same half switches it to the little print, and a third back. Opening the lens on a print outlines every print of its maker (a 3-unit pale outline) and drops the other maker's prints to half alpha; closing the lens restores them. No new control.
- **Cards.** Each card shows two little rows of prints, big above and little below, each row drawn as at levels 1–2 (zigzag for a walk, pairs for a hop, toes for the heading). Captions use the card caption size the 2026-12-11 device check settled on; the spoken name is said on Play, so the caption is never required.
- **Replay and scrub.** Both ghosts move together over about two and a half seconds, the little ghost about half the big one's height and offset toward the center line. Scrubbing maps the finger's x to the big walker's column; the little walker's position follows the same fraction of its own path, so dragging replays both.
- **Check sweep** lights the big walker's marks in its order, then the little walker's; the orange flash rings the first differing print and its maker.

## Voice and how-to

Nine new lines, built under the unrendered prefix `tracktwo.*` on device speech, then renamed into `trackway-tales.*` with clips in the voice pass (PR #3184), as level 4 was:

- `instruct-two`: "Two walkers crossed this mud, a big one and a little one. Look at the sizes. What did each one do? Tap Play on each card."
- `big-feet`: "Big feet. Every big print is the gray walker's."
- `little-feet`: "Little feet. Every little print is the little walker's."
- `look-big`: "Look at the big feet."
- `look-little`: "Look at the little feet."
- `fits-two`: "Big feet one way, little feet the other. Every mark fits!"
- `both-fit-two`: "This one fits. But look, this one fits too. The puddle hides what the little one did. Can we tell which?"
- `cant-tell-wrong-two`: "Look at each size on its own. Only one card leaves these marks, so the marks can tell."
- `fits-cant-tell-two`: "The little one went into the puddle walking. What it did under the water, we can't tell, and that's a real answer."

## Rule tests (`logic.test.ts`, `upright.test.ts`)

- Levels 1–4 cases, stamps, mismatches and rounds are unchanged (existing tests pass untouched; any test that loops over all cases asserting maker-0-only facts is scoped to levels 1–4).
- `stampPair` of every pair is its big stamp with maker 0 followed by its little stamp with maker 1; no level 5 key collides between makers.
- `accepted(L5-cross)` is exactly `walk+walk-back`; `accepted(L5-hidden)` is exactly `hop+walk-then-hop`, `hop+walk`; `answer` is `walk+walk-back` and `cant-tell`; each wrong card's `firstMismatch` is the maker, column and kind in the table, never in the puddle.
- `L5-cross` is not decidable by position alone: with makers ignored, `walk-back+walk` and `walk+walk-back` leave the same rows in every column (the test asserts it), so the size is the needed clue.
- `L5-hidden` is ambiguous *because of* the puddle: with no puddle, `hop+walk` fails at the little walker's column 3.
- Rounds over 500 seeds: both cases appear, cards are a permutation with Can't tell last, the pre-magnified mark is a visible maker 1 mark; the authored first round matches the table.
- Accounting: at `L5-hidden`, `hop+walk`, Check, then Can't tell, Check gives misses 0; at `L5-cross`, Can't tell, Check gives misses 1; three wrong Checks then the glowing card gives hints 1.
- `upright.test.ts` and the landscape layout test run `[1, 2, 3, 4, 5]`; at level 5 the big pads (±52, scale 1) and little pads (±16, scale 0.6) leave a gap of at least 4 units at every view, and the little pad is never drawn below scale 0.6. The 390×844 phone screenshots in the check tier confirm the two sizes can be told apart at a glance.

## Check tier

Level tier on a built game: typecheck, the Trackway Tales rule and upright tests, registry, lands, how-to, voice and game-docs tests, one filtered browser play of level 5 (one wrong card at `L5-cross`, one wrong Can't tell, a sorting tap on each size, a hint), `fingerdemo` at level 5 (the bot plays the fitting card or Can't tell), and a 390×844 phone screenshot of each case. `npm run build` because the voice and how-to files change.

## Open decisions

Each has a default the build uses; none blocks it.

1. **The sorting clue.** Default size, with tint as support. Alternative: a different toe count per walker, rejected because the toes already carry the heading and two meanings on one mark is harder to read on a phone.
2. **Sorting as a judged step.** Default: sorting is free looking through the magnifier, and the card choice judges it. Alternative: a separate "tap every little print" step before the cards, rejected because it would be a count-the-dots task without a hypothesis.

## Later, not here

- **Who went first.** Where one print presses over another, the top one is later; where no prints touch, the order cannot be told. That is a real reading of crossing trails and a natural level 6 (*Who went first?*), with order cards and Can't tell, but it needs its own definition: an overlap drawing, an order axis on cards and its own cases.
- **A real reviewed trace** stays the study's third later case, gated on a cited source check.
