# Drift Cards, level 6: The wind changes (definition)

**Defined 2026-12-04, not built.** School level 6, *The wind changes*, from the [first definition](drift-cards.md#what-comes-next)'s *What comes next* ("two seasons' seas on one map, with cards landing differently"). Level 6 is the next free level ID ([level 4](drift-cards-4.md) is grown-up, [level 5](drift-cards-5.md) is school). The [game page](../games/drift-cards.md) records what levels 1–5 ship.

**Implementation claim:** `codex/neo-ready-drift-cards-wind` is building school level 6 from this packet.

## Why this rung

Levels 1, 2 and 5 treat the arrows as fixed, and every level's how-to note says so: "a pretend sea whose currents stay still". Level 3's spoken limit already tells her that real currents change with the wind. This rung lets her see that change happen on one map. The same boat drops a card in summer and again in winter. The wind has turned round, the sideways currents have turned with it, and the card washes up on a different beach.

The learning is **surface currents are pushed by the wind, so when the season's wind turns round, the currents turn too, and the same drop lands somewhere new.** The skill is still level 1's: follow the arrows to an ending. What is new is the reason to read them again. Last summer's landing is not a rule for this winter; the arrows in front of her are. The sea stays a disclosed pretend sea. The game never claims that a real sea turns round this neatly.

## The seasonal note, opened at its source

The first definition said the seasonal note still needed opening at its source. This session tried its two named sources again: the NOAA CoRIS records of the Barber's Point, Oahu drift-card study, at both the `faq` and `html` addresses, and the data.gov copy of the same record. All three failed: the two CoRIS pages returned 500 and the data.gov page returned 404. A search summary of the study says NOAA released a batch of cards about once a month and noted that winds and currents shift with the seasons. **No line in this definition rests on that summary.**

The rung rests on two sources that opened on 2026-12-04:

- NOAA Ocean Service, [What is a current?](https://oceanservice.noaa.gov/facts/current.html): "Winds drive currents that are at or near the ocean's surface."
- Zang, Sprintall, Ienny and Wang (2021), [Seasonality of the Somali Current/Undercurrent system](https://repository.library.noaa.gov/view/noaa/59095) (NOAA Institutional Repository, Deep Sea Research Part II). The abstract says "The SC is driven principally by the seasonal monsoon winds". It flows south-westward in the winter monsoon, then "reverses to northeastward in the summer monsoon (June–September)".

Together they support the one new explanation line, `drift6.real`: in some seas the wind turns round with the seasons, and the currents near the surface turn round with it. The line says *some* seas. It does not name the Somali Current, a monsoon or a real map. The building session opens both sources again and records the check in its verification entry (S1).

## What you do

One round has two seasons on level 2's 6 × 4 sea. The boats are over columns 1, 3 and 5, with the four coast beaches (West turtle, South-west frog, South-east duck, East penguin). There is no island.

1. **Summer.** A **wind flag** at the west end of the harbour wall, in the corner above the West beach, blows east, and a small sun sits on its pole. The three boats drop their cards one after another, left to right. Each card rides the summer arrows at level 3's replay pace, and its finder holds it up. She taps nothing yet, and tapping a beach does nothing. Tracing is free. Each card then stays on its beach as a **summer card**: a small faded copy of the numbered card with a sun on it, beside the finder.
2. **The wind changes.** The pet asks her to tap the flag. When she taps it, the flag swings round to blow west, the sun becomes a pale winter cloud, and the sea's colour cools a little. Then, in a wave from the flag's side, every sideways arrow turns half a circle (east becomes west, west becomes east) while every downward arrow stays as it is. The shimmer follows the new arrows. The flag turns once a round.
3. **Winter.** The same three boats each hold up a new card, numbered as before, one at a time from left to right. For each, **she taps the beach where it will wash up now.** Then the card rides the winter arrows. If it lands somewhere other than its summer card, the pet says so (`drift6.moved`). If it lands beside its summer card, the pet says that instead (`drift6.same`).
4. Finish after the third winter card is found, once, with `ctx.finish({ misses, hints })`.

One sea per round. The first round of a session uses the authored sea.

## The model (`logic.ts`)

`Sea` does not change. Winter is computed from summer.

- `turnWind(sea): Sea` swaps every `'e'` for `'w'` and every `'w'` for `'e'`, and keeps `'s'`. It is its own inverse.
- **The two-season facing rule.** No two neighbouring cells in a row point opposite ways sideways: no `e` just left of `w` (level 1's rule) and, new, no `w` just left of `e`. Then neither season has a pair that would bounce a card back and forth, because turning the wind makes a diverging pair face each other.
- `windSea(rng, plan = PLANS[5]): Sea` returns the summer sea. It is filled left to right like `randomSea`. Each cell is down with chance 0.4, east (downwind) with chance 0.4 and west with chance 0.2. A sideways cell that would point against a sideways left neighbour becomes the neighbour's direction or down, with even odds.

### Seeded seas

`windSea` draws seas until one meets every guarantee below:

- `validSea` holds for both summer and `turnWind(summer)`, which covers the two-season facing rule and drifts of at most `MAX_PATH` cells;
- in summer, at least two thirds of the sideways cells point east, so the flag explains the arrows;
- every drift has at least three cells, in both seasons;
- **exactly two of the three cards land somewhere different in winter**, and one lands on the same beach in both seasons. Turning the wind does not move every card, and "always a new beach" is not a rule she can learn instead of reading;
- **at least one card that moves does not land on the mirror of its summer beach** (West and East swapped, or South-west and South-east swapped), so "the opposite beach" is not a rule either;
- the three landings cover at least two beaches in each season;
- the same seed gives the same sea.

It tries 5,000 draws and then falls back to the authored sea.

**Probe (2026-12-04, not committed).** A scratch vitest over seeds 1–300, using this generator and the guarantees above with `drift`, `validSea` and `parseSea` from `logic.ts`, found a sea for every seed. The median was 46 draws and the longest 504. The card that stays was boat 1's in 129 seeds, boat 2's in 99 and boat 3's in 72, so "the middle card stays" is not a pattern either.

### The authored sea

Summer, by row with the top row first (→ east, ↓ south, ← west). Every sideways current runs east:

```
→ ↓ ↓ ↓ → ↓
→ ↓ → ↓ ↓ ↓
↓ → ↓ → → ↓
→ → ↓ ↓ ↓ ↓
```

Winter (`turnWind`) turns every → into ←:

```
← ↓ ↓ ↓ ← ↓
← ↓ ← ↓ ↓ ↓
↓ ← ↓ ← ← ↓
← ← ↓ ↓ ↓ ↓
```

| Card | Boat | Summer path (row, column) | Summer | Winter path | Winter |
| --- | --- | --- | --- | --- | --- |
| 1 | column 1 | (0,1) (1,1) (2,1) (2,2) (3,2) | South-west | (0,1) (1,1) (2,1) (2,0) (3,0) | West (not the mirror) |
| 2 | column 3 | (0,3) (1,3) (2,3) (2,4) (2,5) (3,5) | South-east | (0,3) (1,3) (2,3) (2,2) (3,2) | South-west |
| 3 | column 5 | (0,5) (1,5) (2,5) (3,5) | South-east | (0,5) (1,5) (2,5) (3,5) | South-east (same path) |

Card 3 rides only downward currents, so the wind does not move it, and the authored round says so (`drift6.same`). Card 2 crosses the middle of the bottom edge, so it changes side. Card 1 turns west at (2,1) and then at (3,0), so it reaches the West beach, not South-east, the mirror of its summer South-west. The probe checked these paths and both seasons' validity.

## Misses and help

Level 1's rules, applied to the winter cards:

- **Summer counts nothing.** There are no taps to make, and tracing is free. The flag tap is not counted either. If she has not tapped it after the instruction, the pet repeats it as any instruction is repeated.
- The **first winter card is a free guess.** It rides, and if she was wrong, `drift.first` plays. Her first winter guess is the experimental prediction "will it go where it went in summer?", so it is never a miss.
- A later **wrong beach is one miss.** The card stays, its first two winter cells are traced and spoken (`drift.wrong.1`). If her wrong beach is where that card's summer card lies, `drift6.wrong` plays instead: "That's where it went in summer. The arrows have turned. Follow them now." The first two cells are traced the same way.
- **Two misses on a card** glow the right beach (one hint). **Show me** (pause sheet) traces the whole winter drift (one hint, one per card).
- One sticker per round, assisted or not. **Start again** replays from summer with the same sea, keeping misses and hints, as now.

## Screen

The screen is level 2's `driftLayout` in predict mode, plus the **flag's target**: a box at least 100 × 100 in the corner where the harbour wall meets the West beach, left of column 0 and level with the boats. It is not over column 0, because boat 1's 110-unit box spills past its own column: measured on 2026-12-04 with level 5's layout, a 100-unit box centred over column 0 overlaps boat 1 by 5 units at 1024 × 768 and by 15 at 390 × 844 upright. The corner is the West beach's width (at least 110) to the left of the sea, so it clears boat 1 at every view. The flag box must not overlap a boat, a beach plate, the Home button or the pet's corner. If the layout test finds Home in the way at some view, the flag takes the matching corner above the East beach instead, to the right of boat 3's box. The layout test adds level 6 at the four views the lands test uses and at 390 × 844 upright. Every target is at least 100 (the four beaches and the flag), cells are at least 72, and the layout returns null rather than shrink.

Art (`art.ts`):

- `windFlagArt(season)`: a cut-paper pennant on a pole with a crayon outline, per [ART-STYLE](../ART-STYLE.md). In summer it streams east with a small sun at the pole's top; in winter it streams west with a pale cloud. The swing between seasons takes about 0.6 s, through `ctx.tw`.
- **Summer cards**: the card art at about 60% size and 60% alpha with a small sun, placed beside the finder so the winter card's landing never covers it.
- **The arrow turn**: each sideways chevron rotates 180° over about 0.4 s. Columns start 0.08 s apart from the flag's side, and down chevrons do not move. The sea's tint eases toward a cooler blue from `src/art/palette.ts`. No storm, rain or snow is drawn.
- **Sound**: a soft rising whoosh (filtered noise) when the flag swings, and one pentatonic step per column as the arrows turn. No wind howl.

**Ghost finger** (`autotouch()` reads the sea from the scene): it waits for summer to finish, taps the flag, then plays each winter card as at level 1: trace two cells from the boat, tap the right beach, let it ride.

## Words

The new lines use a new unrendered prefix, `drift6.`, and stay on device speech until a voice pass.

- `drift6.summer` (`ctx.instruct`, at the round's start): "In summer the wind blows this way. Watch where the cards wash up."
- `drift6.flag` (`ctx.instruct`, after the third summer card is found): "Now it's winter, and the wind turns round. Tap the flag."
- `drift6.instruct` (`ctx.instruct`, after the arrows have turned): "The currents turned with the wind. Where will each card wash up now? Tap a beach."
- `drift6.moved` (after a winter card lands somewhere other than its summer card): "Same boat, new beach! The wind turned the current."
- `drift6.same` (after a winter card lands beside its summer card): "Same beach as in summer. This card only rode the currents going down." When a card reaches the same beach by a path with a sideways step, the line is "Same beach as in summer, by a different way." (`drift6.same.2`)
- `drift6.wrong`: "That's where it went in summer. The arrows have turned. Follow them now."
- `drift6.real` (once per session, after the first level 6 finish, in place of `drift.real` that time): "In some seas the wind turns round with the seasons, and the currents near the top of the water turn round with it."

`drift.landed`, `drift.first`, `drift.wrong.1`, `drift.hint.1` and `drift.done` are reused. Nothing names a real sea, a storm, a danger or a monsoon. "Pushed by the wind" is the only cause the game gives, and only for the sideways currents it shows turning.

**How-to card** (`howto.ts`):

- one step `{ from: 6, to: 6 }`: "Watch where the summer cards wash up, tap the flag to make it winter, then tap where each card will wash up now."
- one note `{ from: 6, to: 6 }`: "In winter the wind turns round, and every sideways current turns with it; currents going down stay. Summer counts nothing. The first winter card is a free guess, and misses and hints then count as at level 1."
- The all-levels note "A pretend sea whose currents stay still…" becomes `{ from: 1, to: 5 }` (levels 1–5), because level 6's currents change. Level 6 gets the sentence "A pretend sea with two seasons. Some real currents turn round with the seasonal wind, though rarely this neatly." The how-to card test's character limit applies; shorten rather than split if it fails.

## Registration

- `Plan` gains `wind?: boolean`. Add `PLANS[5]`: level 6, mode `'predict'`, name "The wind changes: watch summer's cards, turn the wind, then tap where each card washes up now", 6 × 4, boats `[1, 3, 5]`, split, wind.
- `BAND_LEVELS.school` becomes `{ min: 1, max: 6, order: [1, 2, 5, 6, 3] }`. Level 6 is prediction, like levels 1 and 5, so it comes before level 3's inference. `grownup` stays `{ min: 3, max: 4 }`.
- `predictRound` for level 6 uses `AUTHORED_6` first, then `windSea`. The scene keeps the summer sea and computes the winter one with `turnWind`.
- `describeLevel` and the game page's level table gain level 6 through `npm run game-docs`.

## Checks for the build

This is a new level on an existing interaction (school), with one new tap target.

- `npm run typecheck`.
- `logic.test.ts`: the authored table above (both seasons' paths and landings); `turnWind` swaps only sideways arrows and undoes itself; the two-season facing rule rejects `w` just left of `e`; and, over 300 seeds, every guarantee in *Seeded seas*, including the same sea for the same seed.
- The how-to, registry and lands tests, with the school `order` list.
- One filtered browser play of the authored sea through the game's existing suite. In it, summer rides three cards and a beach tap before the flag counts nothing; she taps the flag; winter card 1 is a free guess on South-west (wrong, so `drift.first`); card 2 is a wrong tap on South-east, its summer beach, so `drift6.wrong` and one miss, then South-west; card 3 uses Show me, then South-east, so `drift6.same`.
- A phone screenshot at 390 × 844 upright after the arrows turn, with the flag, the summer cards and one winter card landed.
- `fingerdemo` at level 6.

The person check stays open, parked as [device checks](../DEVICE-CHECKS.md) are: whether she reads the turned arrows afresh or answers from the summer cards.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Summer is shown, not predicted.** Default: summer's three cards ride on their own, so the round stays three predictions long and the summer cards serve as the comparison. Alternative: predict summer too (six predictions); not chosen, because that doubles the round and makes summer level 2's prediction over again.
2. **The wind turns every sideways current.** Default: one visible rule, sideways currents reverse and down currents stay, which the two-season facing rule keeps loop-free. Alternative: an independently drawn winter sea; not chosen, because then the flag would explain nothing and the two maps would just be two puzzles.
3. **The flag turns once a round.** Default: once, so the arrows on screen always match the cards she is predicting. Alternative: a free back-and-forth flag for comparing seasons; left for after the person check, since flipping back during winter predictions would show the wrong arrows.
4. **Summer and winter, not monsoon names.** Default: two familiar season words and pictures (sun and cloud), with no claim about which real seasons do this. Alternative: "dry season" and "wet season"; not chosen for a school child on a pretend sea.
