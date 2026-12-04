# Drift Cards, level 5: An island in the sea (definition)

**Built:** school level 5, *An island in the sea* ([PR #2762](https://github.com/rjdunlap/neo/pull/2762)), between levels 2 and 3 in the school ladder; defined 2026-12-04 from the [first definition](drift-cards.md#what-comes-next)'s *What comes next*. The [game page](../games/drift-cards.md#design-notes) records the shipped rules and the one art change (a smaller platypus).

## Why this rung

Levels 1–2 teach that a card rides the arrows to the coast. The sea has nothing in it, so every drift ends on the mainland. Real drift cards and real floating things also wash up on islands, and an island changes the water around it: what flows straight at it stops on its shore, and the water beside it is turned to one side or the other.

The learning is **land in the sea splits a current: water that meets an island goes round it, and floating things that run into it wash up on its shore.** It is still level 1's skill, following arrows to an ending, with one new kind of ending and one new reason for a path to bend. The sea stays the disclosed pretend sea of levels 1–3; nothing claims a real island or ocean.

## What you do

1. Level 2's 6 × 4 sea with boats over columns 1, 3 and 5, the four coast beaches (West turtle, South-west frog, South-east duck, East penguin) and, new, **one island**: a single land cell in row 1 or 2, drawn as a paper island (a sand ring with a crayon outline and a small palm), with **the platypus** standing on it as its finder (`platypusArt` from `src/art/animals.ts`).
2. As at level 1, three cards drop one at a time from the boats, left to right. For each she **taps where it will wash up**: one of the four beaches **or the island**. Then the card rides the arrows. A card whose next step would enter the island stops on the island's shore, and the platypus holds it up.
3. Tracing is free, as everywhere (two cells ahead from a touched water cell). The island cell has no arrow and does not trace.
4. Finish after the third card is found, `ctx.finish({ misses, hints })`, once.

One sea per round; the first round of a session is the authored sea.

## The model

`Sea` gains an optional `land?: Cell` (one cell; never in row 0). Changes beside it, each a small edit in `logic.ts`:

- `Beach` gains `'I'` (the island). `COAST` does not list it: the island is not on the coast.
- `driftFrom`: after taking a step, if the new cell is `land`, the drift ends with `beach: 'I'` and the land cell is **not** in the path (the card stops on the shore of the cell it was in).
- `validSea`: the facing rule (no east current just left of a west one) skips pairs that include the land cell; every water cell's drift ends within `MAX_PATH` cells, as now. The land cell's stored direction is ignored (parse it from `X` as `'s'`).
- `nextStep` and `traceAhead` stop at the land cell.
- `FRIEND.I = 'the platypus'`, `BEACH_NAME.I = 'island'`.
- No crossing still holds (the island is one cell, so drifts that pass it on either side keep the boats' order); the existing no-crossing test runs on level 5 seas with island landings left out of the coast order.

### Seeded seas (`islandSea(rng)`)

`randomSea(rng, 6, 4, true)` and a land cell, under these guarantees per sea:

- the sea is valid (above);
- the three boats' landings are **three different places**, **exactly one is the island**, and of the other two **one is on the west side** (West or South-west) and **one on the east side** (South-east or East), so the island visibly splits the sea;
- every drift has at least three cells;
- at least one of the two coast cards **passes beside the island** (a path cell next to it, left, right, above or below), so one card visibly goes round it.

The boat whose card reaches the island is chosen from the seed first (any of the three), and the land cell is drawn in row 1 or 2 within one column of that boat, kept to columns 1–4. The search tries 5,000 draws for that boat, then 2,000 for any boat, then falls back to the authored sea.

**Probe (2026-12-04, not committed).** A scratch vitest over seeds 1–300 with these rules, using `randomSea` from `logic.ts` and a copy of `driftFrom` with the land step: with the island boat chosen from the seed, 298 of 300 seeds yielded a sea within 5,000 draws (the island boat came out 95, 104 and 89 times for boats 1, 2 and 3); with any boat allowed, all 300 yielded within 838 draws. Left free, the middle boat reaches the island in 243 of 300 seeds, so choosing the boat first keeps "the middle one goes to the island" from becoming the rule she learns. The island sits in row 2 more often than row 1 (about 4 in 5), since a row-1 island catches drifts early and often leaves too short a path.

### The authored sea

Boats over columns 1, 3 and 5; the island (`X`) at row 2, column 2. Arrows by row, top first (→ east, ↓ south, ← west):

```
→ ↓ ← ↓ ↓ ←
↓ ↓ ↓ ← ↓ ↓
← ← X ↓ ← ↓
↓ ↓ ↓ ↓ ↓ ↓
```

| Card | Boat | Path (row, column) | Washes up |
| --- | --- | --- | --- |
| 1 | column 1 | (0,1) (1,1) (2,1) (2,0) | West (goes round the island's west side) |
| 2 | column 3 | (0,3) (1,3) (1,2) | the island (its next step, (2,2), is land) |
| 3 | column 5 | (0,5) (0,4) (1,4) (2,4) (2,3) (3,3) | South-east (goes round the island's east side) |

The cell above the island, (1,2), flows into it; card 1 turns west beside it at (2,1) and card 3 turns down beside it at (2,3), so the island splits the sea into a west side and an east side. The probe checked these paths and the sea's validity.

## Misses and help

Level 1's rules, unchanged:

- The **first card of a round is a free guess**; it rides, and if she was wrong `drift.first` plays.
- A later **wrong place** (a beach or the island) is **one miss**: the card stays, the first two cells are traced and spoken (`drift.wrong.1`); a wrong tap on the island when the card goes to a beach uses the same line.
- **Two misses on a card** glow the right place (one hint). **Show me** (pause sheet) traces the whole drift (one hint, one per card).
- Tracing water is free; tapping the island before a card is dropped does nothing.
- One sticker per round, assisted or not.

## Screen

Level 2's `driftLayout` in predict mode, plus the island's target: the land cell's box grown to at least 100 × 100 about its centre (the cell itself may be as small as 72). Inside that box the island wins over a water trace. The layout test adds level 5 at the four views the lands test uses and at 390 × 844 upright: targets at least 100 (the four beaches and the island box), cells at least 72, the island box not overlapping a beach, a boat, the Home button or the pet's corner.

Art (`art.ts`): `islandArt(cell)`, a paper island filling about 80% of the cell: a sand-coloured blob with a darker crayon outline of its own colour, a thin pale ring of shallow water, and a two-leaf palm, per [ART-STYLE](../ART-STYLE.md). The platypus stands on it at about 70 units, smaller than the coast friends, and waves the card as they do.

Ghost finger (`autotouch()` reads the sea from the scene): for each card it traces two cells from the boat, taps the right place, then lets it ride, as at level 1.

## Words

Under a new unrendered prefix `drift5.` (device speech until a voice pass), each line slotted so `clips.test.mjs` passes:

- `drift5.instruct`: "There's an island in the sea, and {friend} lives on it. Where will the card wash up? Tap a beach or the island."
- `drift5.shore`: "It ran into the island! {friend} found it on the shore."
- `drift5.round`: "The island split the current. This card went round it on the {side}." (`{side}`: left or right; said once per round, after the first coast card whose path passes beside the island.)

`drift.landed`, `drift.first`, `drift.wrong.1`, `drift.hint.1` and `drift.done` are reused. There is no new explanation line about real islands, so no source check is needed; `drift.real` stays once a session as now.

**How-to card** (`howto.ts`): one step `{ from: 5, to: 5 }`, "Tap where each card will wash up: a beach, or the island if it runs into it"; one note `{ from: 5, to: 5 }`, "Water that meets the island goes round it; a card that runs straight into it lands on its shore". Level 1's step range stays as it is.

## Registration

- `PLANS[4]`: level 5, mode `'predict'`, name "An island in the sea: tap the beach, or the island, each card reaches", 6 × 4, boats `[1, 3, 5]`, split, island.
- `BAND_LEVELS.school` becomes `{ min: 1, max: 5, order: [1, 2, 5, 3] }`; `grownup` stays `{ min: 3, max: 4 }`. Level 4 is grown-up only and is left out of school's order.
- `predictRound` for level 5 uses `AUTHORED_5` first, then `islandSea`.

## Checks for the build

New level on an existing interaction, school: typecheck; `logic.test.ts` with the authored table above (paths and landings), the land step (a drift into the island ends with `'I'` and the land cell not in the path), `validSea` with land, and the seeded guarantees over 300 seeds (three different places, exactly one island, one west and one east coast card, a coast card beside the island, at least 3 cells each, no crossing among the coast cards, same sea for the same seed); the how-to, registry and lands tests (the school `order` list); one filtered browser play of the authored sea (card 1 free guess on the island, so `drift.first`; card 2 a wrong tap on West for the miss, then the island; card 3 Show me, then South-east) through the game's existing suite with a `DRIFT_LEVELS=5` style branch; a phone screenshot at 390 × 844 upright with the island and a card on its shore; `fingerdemo` at level 5. Person check stays open: whether she reads the island as a place a card can end, or only as an obstacle.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Predict, not send.** Default: level 1's prediction with five places. Alternative: level 2's "send it to the platypus"; not chosen, because the island's lesson is where things end up, and a send round on one sea would answer itself once one boat reaches the island.
2. **One land cell.** Default: one cell, so every path round it is short and visible on a phone. Alternative: a 2 × 1 island with two shores; left for a later rung with the Lantern Lake case.
3. **A school level between 2 and 3.** Default: ID 5, placed by `order: [1, 2, 5, 3]`. Alternative: renumber; not possible, since IDs are saved.
