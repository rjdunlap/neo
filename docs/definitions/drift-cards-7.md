# Drift Cards, level 7: A wider fog (definition)

**Claimed by `codex/neo-ready-drift-cards-wider-fog`.** Level 7 rules and seeded cases, the shared planning screen and ghost finger, voice and how-to, and focused verification. Expected files: `src/games/drift-cards/`, `scripts/browser/`, the game page, READY and verification. Grown-up level 7, after grown-up level 4 *[Fewest cards](drift-cards-4.md)*; the build line is in [READY](../READY.md#next-ten). This is the grown-up Lantern Lake case named in [the first definition's What comes next](drift-cards.md#what-comes-next): a bigger case at the grown-up size, with a larger fog.

## Why this rung

Level 4 asks her to plan two drops so that three suspects land three different ways. With three suspects a grown-up can often find the pair by spotting the one boat that never reaches the fog and taking the other two. Level 7 makes the plan a real search: a wider sea with **four boats**, a **wider fog** (three cells across, two down) and **four suspect patches**, still only **two cards**. Six pairs are possible and exactly one tells all four suspects apart. Two cards can give at most a handful of landing pairs, so the pair has to split the suspects into four different outcomes, not just separate the odd one out.

The learning is level 4's, one step harder: **a good experiment gives every possible answer its own result.** It also shows a new thing: a pair can be good at telling *some* suspects apart and still fail, because two suspects that look the same to both cards stay mixed up. The sea is the same disclosed pretend sea as levels 1–6; nothing claims a real ocean.

## What you do

1. The sea is **7 × 4**, split bottom beach (the left four columns' beach is South-west, the right three South-east, by the existing `Math.ceil(cols / 2)` rule), with a **3 × 2 fog** in rows 1–2. **Four patch cards** (the suspects), each a 3 × 2 picture of arrows, wait under the sea. **Four boats** sit on the wall over columns 0, 2, 4 and 6, each holding a numbered card. The pet: "Four patches could be under the fog, and we only have two cards. Which two boats would tell all four apart?"
2. **Planning is free**, exactly as at level 4: lay any patch card into the fog (the last one laid lifts out), trace any cell two cells ahead, raise or lower a boat's card by tapping the boat; with two raised a third tap lowers the first one raised.
3. With two raised, **Drop** is the counted choice.
   - **The deciding pair:** any laid patch lifts out, both cards drift in the true sea (fading through the fog as at level 4), land, and their finders hold them up. The pet: "These two land a different way for every patch, so whatever they show tells us."
   - **Any other pair** is one miss and no card drops. The pet lays in the first two patches (in screen order) that the pair cannot tell apart and replays both raised cards through each, landing the same both times (level 4's `drift4.same`, with this level's patch letters). If one raised boat is the blind boat, the pet says level 4's `drift4.blind` first.
4. **Read the answer** on the same screen, as at level 4: lay the patch that fits and press **Check**; level 3's `fits`, `contradictedBy` and replays apply to the four options unchanged.
5. Finish after the replay, `ctx.finish({ misses, hints })`, once.

One case per round; the first round is the authored case below.

## The cases

A level-7 case is level 4's `PlanCase` with a wider fog: `at` is the fog's top-left cell, the fog is the 3 × 2 block from it, `options` holds **four** six-cell patches, and `boats` is `[0, 2, 4, 6]` (on a 7-wide sea there is no second boat set). The build generalises `patchCells`, `inPatch`, `filled` and `Patch` to a fog width (2 for levels 3–4, 3 here) rather than adding a second copy of each; `landings`, `confusedBy`, `decides`, `blind` and `planReturns` already work for any option count once `PLAN_PAIRS` comes from the boat count (all `n(n − 1) / 2` pairs) and the comparisons ask for as many outcomes as there are options.

**Guarantees per case** (rule tests over 300 seeds):

- every option keeps the sea valid (no east current beside a west one; every drift at most **12 cells**, see below) and the four options are distinct; the answer is the true sea's patch, and every wrong option differs from it in one or two of the six cells;
- **no single boat decides** (no boat lands four different ways across the options);
- **exactly one of the six pairs decides**, and both of its boats enter the fog in the true sea;
- **at most one boat is blind** (its card enters the fog under no option), so the plan cannot be read off by striking out two blind boats;
- **the outer pair (columns 0 and 6) gives at most two outcomes**, so "spread them as wide as you can" is answered by the sea with a miss;
- dropping the deciding pair gives returns under which exactly one option fits;
- every non-deciding pair has a `confusedBy` pair; the same seed gives the same case.

**Seeded cases** use `randomSea(rng, 7, 4, true)`, a fog corner at row 1 and a seeded column 0–4, wrong options drawn from every six-cell patch one or two cells from the answer that keeps the sea valid and moves at least one boat's landing, and the options shuffled. A seed that meets no guarantee within the try budget falls back to the authored case.

**Probe (2026-12-04, not committed).** A scratch vitest using `randomSea`, `driftFrom` and `drift` from `logic.ts` and the rules above (12-cell cap, four boats over 0, 2, 4, 6, four options, at most one blind boat, outer pair at most two outcomes) found a case for **298 of seeds 1–300** within 600 sea draws (about 120 draws on average, each draw searching triples among the first 60 wrong patches); the deciding pair was boats 2 + 3 in 132 seeds, 3 + 4 in 53, 1 + 2 in 48, 2 + 4 in 40 and 1 + 3 in 25, so the right pair moves around and is not always neighbours. Without the blind-boat and outer-pair rules, every case the probe printed had both outer boats blind, leaving only one pair to try, which is why those rules are guarantees. The two seeds that missed take the authored fallback; the build may raise the draw budget instead if a test shows it stays fast.

**Drift length.** `MAX_PATH` is 10 for the 6-wide seas. On a 7-wide sea a few valid currents need up to 12 cells, so `validSea` takes the cap from the plan (`maxPath: 12` on level 7's plan, 10 otherwise), and the drift's pace is unchanged (about 4 s for the longest card).

### The authored case

Boats over columns 0, 2, 4 and 6; the fog is rows 1–2, columns 2–4. The true sea, the fogged cells in brackets:

```
→  ↓  →  ↓  ↓  →  ↓
↓  → [↓  ↓  →] ↓  ←
←  ↓ [↓  →  →] →  →
→  ↓  ↓  ↓  →  →  ↓
```

Options (row 1 then row 2 of the fog; the letters are the test's names, the screen's order is seeded):

| Option | Fog row 1 | Fog row 2 | Boat 1 (col 0) | Boat 2 (col 2) | Boat 3 (col 4) | Boat 4 (col 6) |
| --- | --- | --- | --- | --- | --- | --- |
| A (the answer) | ↓ ↓ → | ↓ → → | South-west | East | East | East |
| B | ↓ ↓ → | ← ↓ → | South-west | South-west | East | East |
| C | ↓ ↓ ← | ↓ → ↓ | South-west | South-east | South-east | East |
| D | ↓ ↓ → | ← → ↓ | South-west | South-east | East | East |

Each wrong option differs from A in two cells.

| Pair | Landings for A, B, C, D | Decides? |
| --- | --- | --- |
| Boats 2 + 3 | (E, E), (SW, E), (SE, SE), (SE, E) | **yes** |
| Boats 1 + 2 | (SW, E), (SW, SW), (SW, SE), (SW, SE) | no: C and D look the same |
| Boats 2 + 4 | (E, E), (SW, E), (SE, E), (SE, E) | no: C and D look the same |
| Boats 1 + 3 | (SW, E), (SW, E), (SW, SE), (SW, E) | no: A, B and D look the same |
| Boats 3 + 4 | (E, E), (E, E), (SE, E), (E, E) | no: A, B and D look the same |
| Boats 1 + 4 | (SW, E) for all four | no: the outer pair says nothing |

Paths in the true sea: boat 1 (0,0) (0,1) (1,1) (1,2) (2,2) (3,2), South-west; boat 2 (0,2) (0,3) (1,3) (2,3) (2,4) (2,5) (2,6), East; boat 3 (0,4) (1,4) (1,5) (2,5) (2,6), East; boat 4 (0,6) (1,6) (1,5) (2,5) (2,6), East, never in the fog under any option, so boat 4 is the one blind boat. Boat 1's card enters the fog but lands South-west under every option, so boat 1 alone tells nothing either: the plan has to come from boats 2 and 3. The longest drift under any option is boat 2's or boat 3's under C, eight cells, and the sea's longest current is within the 12-cell cap.

After the right drop, card 2 comes back East and card 3 East: B is contradicted by card 2, C by both, D by card 2, so the read step has one answer, A. The tests pin these tables, the paths, the blind boat and the read step.

## Misses and help

Level 4's rules, unchanged: laying, tracing, raising and lowering and an unchanged Check are free; a Drop with a non-deciding pair is one miss; a contradicted patch at the read step is one miss; two misses on a step glow its answer (the deciding boats, or the right patch card), one hint for that step. **Show a hint** before the drop: with a non-deciding pair raised, the pet lays in and replays `confusedBy`'s two patches (no miss); otherwise the deciding boat with more different landings across the four patches glows (the left one on a tie; boat 2 in the authored case), with `drift7.hint`. After the drop, level 3's hint. Every step finishes through her own Drop and Check, with the ordinary one sticker.

## Screen

Level 4's patch-mode `driftLayout` with seven columns and four boats (110 × 110 boats two columns apart need cells of at least 55, so the cell minimum still rules). The probe of the layout arithmetic at the lands test's four views and `UPRIGHT_VIEWS`: a 7-wide board at 72-unit cells is 724 units wide and its stack (boats, wall, four rows, beach, card row) about 640 tall, so every view keeps cells at `MIN_CELL` 72 or more. The card row grows to **four patch cards at 140 × 140** plus Drop/Check (4 × 140 + 4 × 14 + 130 = 746, inside a 768-wide upright view); each card draws its 3 × 2 arrows at about 40 units, a picture, not a target. Targets stay at least 100 (grown-up games allow 64, but nothing here needs it), cells at least 72, nothing overlapping, the Home button and the pet's corner clear; the layout test adds level 7 at the four views and 390 × 844 upright. If a view fails at 72, the build lowers this level's cell floor to the grown-up 64, not the card size.

Ghost finger: lays each patch card in turn and traces boats 2 and 3 through it, raises boats 2 and 3, presses Drop, then plays level 3's demo (lay each patch, Check the first that fits).

## Words

Under a new unrendered prefix `drift7.` (device speech until a voice pass), plus level 4's lines reused:

- `drift7.instruct`: "Four patches could be under the fog, and we only have two cards. Which two boats would tell all four apart?"
- `drift7.drop`: "These two land a different way for every patch, so whatever they show tells us."
- `drift7.hint`: "Find a card that splits the patches into two groups. Then find one that splits each group again."
- Reused unchanged: `drift4.same`, `drift4.blind`, `drift4.read`, and level 3's read-step lines. `drift4.real` is not repeated.

**How-to card** (`howto.ts`): one step `{ from: 7, to: 7 }`, "Four patches, two cards: raise the two boats whose cards would land a different way for every patch, then Drop; then lay in the patch that fits and press Check"; level 4's note on what is free gains `to: 7` only if the card's level filter reads it for level 7 (the build keeps the step that names "two cards" from showing at level 3).

**Bands:** `grownup: { min: 3, max: 7, order: [3, 4, 7] }`; school unchanged. The game page's level table and the grown-up range note follow from `npm run game-docs`.

## Checks for the build

New level on an existing interaction, grown-up: typecheck; `logic.test.ts` with the authored tables, paths and read step above and the seeded guarantees over 300 seeds (including at most one blind boat and the outer pair's two outcomes); the 12-cell cap only on level 7 (levels 1–6 keep 10, and their existing seeded tests pass unchanged); the how-to, registry and lands tests; one filtered browser play of the authored case through the game's suite with a `DRIFT_LEVELS=7` branch (Drop with boats 1 + 2 for the miss and its C/D replay, Show a hint, then boats 2 + 3, a wrong patch at the read step, then A and the replay); a phone screenshot at 390 × 844 upright before and after the drop; `fingerdemo` at level 7; a build because voice and how-to change. Person checks stay open: whether a grown-up plans by laying the four patches in, or tries pairs until one works.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Four suspects, two cards.** Default: four options, four boats, two cards. Alternative: three cards from five boats; not chosen, because three cards make most pairs-plus-one decide and the choice stops mattering.
2. **No second boat set.** Default: the boats stay over 0, 2, 4, 6 every round; the fog's column, the sea and the options vary. Alternative: an 8-wide sea with two boat sets; not chosen, because 8 × 72 plus two beaches is 796, wider than an upright phone's 768.
3. **Lantern Lake look.** Default: the game keeps its own sea and land art; "Lantern Lake case" names the grown-up home, not a new scene. A lake-themed skin is art polish, not this level.
