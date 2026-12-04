# Drift Cards, level 4: Fewest cards (definition)

**Defined:** 2026-12-04, grown-up band, docs only. Level 4 is the second grown-up rung, after [level 3](drift-cards.md#levels) *Find the hidden current*, and the *fewest cards* item in the first definition's [What comes next](drift-cards.md#what-comes-next). The build makes the `grownup` range 3–4; `school` stays 1–3. No saved level or pin moves.

## Why this rung

Level 3 hands her the returns and asks which patch they fit. Real drift-card studies start one step earlier: someone decides **where to drop the cards** so that whatever comes back answers the question. Level 4 is that step, the experiment-design move: before any card is dropped, pick the two boats whose cards would land somewhere different for every patch that might be under the fog. Then the cards go in, come back, and she reads the answer off them as at level 3.

The learning is **an experiment is good when every possible answer would give a different result.** A card that never enters the fog tells nothing, and two cards that each split only part of the suspects can still fail together. The model is the same disclosed pretend sea as levels 1–3; nothing here claims a real ocean.

## What you do

1. The sea is level 3's 6 × 4 sea, split bottom beach, with a 2 × 2 fog in rows 1–2. Three **patch cards** (the suspects) wait beside the sea, face up, as at level 3. **Three boats** sit on the wall, over columns 0, 2 and 4 (or 1, 3 and 5 in seeded rounds), each holding up a numbered card. The pet: "We only have two cards. Which two boats would tell us which patch is under the fog?"
2. **Planning is free.** She can lay any patch card into the fog (it lifts out when another goes in, as at level 3), trace any cell (two cells ahead, as everywhere), and **raise a boat's card** by tapping the boat (tap again to lower it). With two raised, a third tap lowers the first one raised. Nothing so far counts.
3. With two cards raised, **Drop** (level 3's Check rectangle, a large green button with a falling-card icon) is active. Pressing it is the counted choice.
   - **A deciding pair:** the patch card in the fog (if any) lifts out, the fog stays, and both cards drop and drift in the **true** sea. Inside the fog the card fades and reappears where it leaves the fog; it lands, and its finder holds it up with the boat's number, as level 3's returns. The pet: "These two land somewhere different for every patch, so whatever they show tells us."
   - **A pair that does not decide** is one miss; no card drops. The pet lays in the two patch cards that the pair cannot tell apart, one after the other, and replays both raised cards' drifts through each, landing in the same places both times: "With patch {a} or patch {b}, both cards land in the same places, so we still couldn't tell." When one raised boat's card never enters the fog under any patch, the pet says that first ("This boat's card never goes into the fog"). The two cards stay raised for her to change.
4. **Read the answer.** The returns now stand as at level 3, and the level-3 step follows on the same screen: lay the patch that fits and press **Check** (Drop's button becomes Check). Level 3's rules apply unchanged: `fits`, `contradictedBy`, the contradicting return replayed through her patch, the replay of both returns on a right Check.
5. Finish after the replay, `ctx.finish({ misses, hints })`, once.

One case per round; the first round is the authored case.

## The cases

A **plan case** is level 3's `PatchCase` shape (the true sea, the patch's corner `at`, three `options`, `answer`) plus `boats: number[]` (three columns) and no `returns` until the drop. `returns` are computed from the true sea for the chosen pair. Its helpers, beside level 3's:

- `landings(pc, option)`: each boat's beach with that option in the fog, in boat order.
- `decides(pc, pair)`: the three options give three different (beach, beach) landings for the pair.
- `confusedBy(pc, pair)`: for a pair that does not decide, the first two options (in option order) whose landings for the pair match; the miss line names and replays them.
- `blind(pc, boat)`: the boat's card enters the fog under no option.

**Guarantees per plan case** (rule tests over 300 seeds): every option keeps the no-cycle rules and the three are distinct; the answer is the true sea's patch; **no single boat decides** (each boat's card lands on the same beach under at least two options); **exactly one of the three pairs decides**; dropping that pair gives returns under which exactly one option fits (level 3's `validCase` holds for it, except its boats-two-apart rule, which the fixed boat columns already meet); every pair that does not decide has a `confusedBy` pair; the case is the same for the same seed.

**Seeded cases** reuse `randomSea(6, 4, split)`, a fog corner in row 1 at a seeded column 0–4, the answer read from the sea, wrong options from level 3's pool (every patch one or two cells from the answer that keeps the sea valid), the boat set seeded from {0, 2, 4} and {1, 3, 5}, and the options shuffled. A seed that meets no guarantee within the try budget falls back to the authored case, as level 3 does.

**Probe (2026-12-04, not committed).** A scratch vitest over seeds 1–300 with these rules, using `randomSea`, `validSea`, `filled`, `drift` and `inPatch` from `logic.ts` unchanged: every seed yielded a case within 200 draws, for both boat sets. The deciding pair was boats 1 + 2 in 154 and boats 2 + 3 in 146 (set 0, 2, 4), 169 and 131 for boats 1 + 2 and 2 + 3 (set 1, 3, 5). Asked for the **outer pair** (boats 1 + 3) as the only decider, the same search found 3 in 300 and 0 in 300: the no-crossing property squeezes the outer boats' cards round the edges of the fog, so they rarely split the middle. The rung keeps that as it is, so "spread the cards as far apart as possible" is a habit the sea answers with a miss, and the tests ask that both neighbouring pairs decide across the seeds, not the outer one.

### The authored case

Boats over columns 0, 2 and 4; the fog is rows 1–2, columns 1–2. The true sea (→ east, ↓ south, ← west), the fogged cells in brackets:

```
→  ↓  ↓  ↓  ↓  →
↓ [↓  ←] ↓  ←  ↓
→ [↓  ←] →  →  ↓
←  ↓  ←  ←  →  ↓
```

| Option (cells (1,1) (1,2) / (2,1) (2,2)) | Boat 1 (column 0) | Boat 2 (column 2) | Boat 3 (column 4) |
| --- | --- | --- | --- |
| A: ↓ ← / ↓ ← (the answer) | South-west | South-west | South-east |
| B: ↓ → / ↓ ↓ | South-west | South-east | South-east |
| C: → → / ↓ ← | South-east | South-east | South-east |

| Pair | Landings for A, B, C | Decides? |
| --- | --- | --- |
| Boats 1 + 2 | (SW, SW), (SW, SE), (SE, SE) | **yes** |
| Boats 1 + 3 | (SW, SE), (SW, SE), (SE, SE) | no: A and B look the same |
| Boats 2 + 3 | (SW, SE), (SE, SE), (SE, SE) | no: B and C look the same |

Paths in the true sea: boat 1 (0,0) (0,1) (1,1) (2,1) (3,1), South-west; boat 2 (0,2) (1,2) (1,1) (2,1) (3,1), South-west; boat 3 (0,4) (1,4) (1,3) (2,3) (2,4) (2,5) (3,5), South-east, never touching the fog under any option, so boat 3 is the blind boat. Under C, boat 1's card runs (0,0) (0,1) (1,1) (1,2) (1,3) (2,3) (2,4) (2,5) (3,5), nine cells, inside the 10-cell cap. Each wrong option differs from the answer in two cells. On screen the options' order is seeded; the table's letters are the test's names, not the screen's.

After the right drop, both cards return South-west: B is contradicted by card 2 and C by both, so the level-3 step has one answer, A.

## Misses and help

- **Free:** laying patch cards, tracing, raising and lowering boats, pressing Check again with nothing changed.
- **Counted:** a Drop with a pair that does not decide (one miss); at the level-3 step, a patch a return contradicts (one miss), exactly as level 3. The two steps are two turns (level 3's `Turn` and `PatchTurn`), so each gets its own glow.
- **Two misses on the drop** glow the two deciding boats (one hint for that turn). **Two misses on the patch** glow the right patch card, as level 3.
- **Show a hint** (pause sheet), one hint per turn however often pressed: before the drop, with two boats raised that do not decide, the pet lays in and replays `confusedBy`'s two patches for them (the miss explanation, without the miss); with fewer raised, or a deciding pair raised, the deciding boat that is not blind glows ("Start with this boat. Which other card splits the patches it can't?"). After the drop, level 3's hint unchanged.
- **Assisted ending:** every turn finishes through her own Drop and Check after the glow, with the ordinary one sticker.

## Screen

Level 3's `driftLayout` in patch mode, with three boats on the wall at level 1's boat size (110 × 110, at least two columns apart, so they never overlap) and the Drop/Check rectangle where level 3's Check is. A raised card shows as the card lifted above its boat with a soft outline; the free toggle needs no other control. The layout test adds level 4 at the four views the lands test uses and at 390 × 844 upright, as for level 3: targets at least 100, cells at least 72, no overlap, the Home button and the pet's corner clear.

Ghost finger (`autotouch()` reads the case from the scene): it lays each patch card in turn and traces each boat's card through it, raises the deciding pair, presses Drop, then plays level 3's demo (lay each patch, trace each return, Check the first that fits).

## Words

Under a new unrendered prefix `drift4.` (device speech until a voice pass), each line slotted so `clips.test.mjs` passes:

- `drift4.instruct`: "We only have two cards. Which two boats would tell us which patch is under the fog?"
- `drift4.drop`: "These two land somewhere different for every patch, so whatever they show tells us."
- `drift4.same`: "With patch {a} or patch {b}, both cards land in the same places, so we still couldn't tell."
- `drift4.blind`: "This boat's card never goes into the fog."
- `drift4.hint`: "Start with this boat. Which other card splits the patches it can't?"
- `drift4.read`: "The cards came back. Which patch sends both where they were found?"
- `drift4.real` (once per session, after the first finish at level 4): "Scientists plan where to drop their cards, so the cards that come back can answer their question."

`drift4.real` is the only explanation line; the building session checks it under S1 against the sources in the [first definition](drift-cards.md#speech-voice-scriptts) and rewords or cuts it if no source supports it. The level-3 lines (`drift.wrong.3`, `drift.hint.3`, `drift.right.3`, `drift.limits`) are reused unchanged for the read step. Patch names in `drift4.same` are the cards' on-screen letters.

**How-to card** (the game's `howto.ts`): one step `{ from: 4, to: 4 }`, "Tap two boats, then Drop: pick the pair whose cards would land somewhere different for every patch; then lay in the patch that fits and press Check"; one note `{ from: 4, to: 4 }`, "Laying patches in and tracing are free; only Drop and Check count". The level-3 step's range stays `{ from: 3, to: 3 }`.

## Checks for the build

New levels on an existing interaction, grown-up: typecheck; `src/games/drift-cards/logic.test.ts` with the authored tables above and the seeded guarantees (both neighbouring pairs decide across the 300 seeds; the outer pair never is asserted to decide); the how-to, registry and lands tests; one filtered browser play of the authored case (a Drop with boats 1 + 3 for the miss and its replay, Show a hint, then boats 1 + 2, then a wrong patch at the read step, then A and the replay), through the game's existing suite with a `DRIFT_LEVELS=4` style branch; a phone screenshot at 390 × 844 upright before the drop and after it; `fingerdemo` at level 4; a build if voice or shared files change. Person checks stay open: whether a grown-up plans by laying patches in or guesses by spreading the boats, and whether the replay of two look-alike patches makes the reason plain.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Two cards from three boats.** Default: three boats, two cards, one deciding pair. Alternative: four boats on a 7-wide sea (six pairs); not chosen, because a seventh column squeezes the upright phone layout toward the 72-unit cell minimum and three pairs already make the choice real.
2. **Free trial drifts.** Default: none; planning uses the patch cards and the two-cell trace only, so the counted hint keeps meaning. Alternative: a free full drift of a raised card under a laid patch; not chosen, because it turns the plan into trying every combination on screen.
3. **The read step stays.** Default: after the drop she still picks the patch, as level 3, so the plan's payoff is visible. Alternative: the fog clears by itself after the drop; not chosen, because then the returns are never used.
