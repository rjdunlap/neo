# Circuit Garden 4–6: lantern workshop (definition)

*Defined 2026-11-29 (`agy/docs-circuit-garden-workshop`, PR #2471) as slice **E4** of the [energy-and-waves study](../deep-dives/subjects/energy-waves.md#build-slices-in-order), extending [Circuit Garden 1–3](circuit-garden.md) (`circuit-garden` in Tinker Lab). **Docs only:** no code, voice lines or levels added yet.*

*Build slices: **E5a** (level 5, Build for either friend) first (**built 2026-11-29**, [game page](../games/circuit-garden.md)), then **E5b** (level 4, Two ways to switch) and **E5c** (level 6, Find a useful test*), keeping stable level IDs 1–6 without renumbering.*

## Experience, scope and bands

Circuit Garden stays one game (`circuit-garden`) in Tinker Lab (`region: 'tinker-lab'`), adding `bands: ['prek', 'school', 'grownup']`:

- **Levels 1–3** are unchanged; `prek` stays `{ min: 1, max: 3 }`.
- **Level 4 (*Two ways to switch*, `school` and `grownup`)**: compare two prebuilt two-switch boards (series vs. parallel) across the four `(A, B)` switch states and identify which matches the round's brief.
- **Level 5 (*Build for either friend*, `school` and `grownup`)**: place switches `A`, `B` and two plain connectors on a four-slot supply board so both switches open keep the lantern off, while `A` alone closed, `B` alone closed, or both closed light it.
- **Level 6 (*Find a useful test*, `grownup` only)**: given two disclosed candidate boards (series vs. parallel) and a covered box with switches `A` and `B`, run tests to tell which circuit is inside without contradicting recorded evidence.

**Build-order range rule (`BandLevels`):** preserve stable level IDs matching the study ladder (4 = contrast, 5 = build workshop, 6 = mystery box). When **E5a** (level 5) ships first, `planFor(level)` looks up by `p.level` (`PLANS.find((p) => p.level === level) ?? PLANS[0]`), `school` sets `{ min: 1, max: 5, order: [1, 2, 3, 5] }`, and `grownup` sets `{ min: 5, max: 5 }`. When **E5b** (level 4) lands, `school` becomes `{ min: 1, max: 5 }` (dropping `order`) and `grownup` becomes `{ min: 4, max: 5 }`. When **E5c** (level 6) lands, `school` stays `{ min: 1, max: 5 }` and `grownup` becomes `{ min: 4, max: 6 }`. Tinker Lab capacity already accommodates `circuit-garden`; adding `grownup` matches `wave-ribbon`, `measuring-post` and `example-express` without moving lands or introducing a new band.

**Model boundaries (inherited from [E1](circuit-garden.md#terminal-graph-and-admissible-boards)):** Boolean terminal-graph connectivity only—one ideal source (`P`, `N`), one nonpolar lamp (`L`–`R`), fixed return wire `R`–`N`, and authored supply-side socket slots between `P` and `L`. No brightness comparison, numerical voltage/current, shorts, battery depletion or practical household-wiring cards (real electrical cards retain their named-reviewer rule). Series/parallel switch behavior here makes no claim about two-lamp brightness or load sharing.

## Terminal graph and boards (levels 4–6)

All switch and connector slots sit strictly on the supply side between `P` and `L`, while `R`–`N` stays drawn as a fixed return wire. Therefore **no placement or switch state can ever create a `P`–`N` bypass without the lamp** (`bypass(edges)` is `false` identically across every board state).

### Supply-side two-branch board (levels 4 and 5)

Introduce supply branch midpoint terminals `T` (top branch) and `B` (bottom branch), giving four supply bridge slots:

| Slot ID | Edge | Visual branch |
| --- | --- | --- |
| `topLeft` | `['P', 'T']` | Top branch, battery side |
| `topRight` | `['T', 'L']` | Top branch, lamp side |
| `botLeft` | `['P', 'B']` | Bottom branch, battery side |
| `botRight` | `['B', 'L']` | Bottom branch, lamp side |

A fixed return edge `['R', 'N']` is always present. The truth-table evaluation order is fixed:

`STATES = [[false, false], [true, false], [false, true], [true, true]]` where `[a, b]` gives `[A closed, B closed]`.

### Level 4: Two ways to switch

Two prebuilt boards are shown (`board0`, `board1`, seeded order `seriesFirst: boolean`):

- **Series board:** `A` in `['P', 'T']`, `B` in `['T', 'L']`, `['R', 'N']` fixed (bottom branch absent). Conducts iff `A && B` (`[off, off, off, on]`).
- **Parallel board:** `A` in `['P', 'T']`, `W1` in `['T', 'L']`, `B` in `['P', 'B']`, `W2` in `['B', 'L']`, `['R', 'N']` fixed (split at `P`, rejoin at `L` visibly marked with junction dots). Conducts iff `A || B` (`[off, on, on, on]`).

Synchronized switches `A` and `B` toggle on both boards together so each `(A, B)` tap updates both lamps and marks that row in `seenStates: [boolean, boolean, boolean, boolean]`. Brief is seeded (`target: 'either' | 'both'`, defaulting `'either'` on the first round or seeded 50/50): *"Which lantern lights when either A or B is closed?"* (or *"only when both A and B are closed?"*).

### Level 5: Build for either friend

Four movable kit pieces wait in the tray: switch `A`, switch `B`, wire `W1`, wire `W2`. Each placed piece sits in one of `{ topLeft, topRight, botLeft, botRight }`:

- A wire (`W1`, `W2`) always conducts across its slot's terminals.
- A switch (`A`, `B`) conducts across its slot's terminals iff that switch is closed.
- Target truth table (`[A, B] -> lit`): `[false, false] -> false`, `[true, false] -> true`, `[false, true] -> true`, `[true, true] -> true`.

**Accepted alternatives:** any placement where one branch holds `A` and a wire (in either slot order) and the other branch holds `B` and the other wire (in either slot order)—all eight distinct switch-and-branch routings satisfy all four rows and pass Check.

**Deterministic failures:**

- **Series** (`A` and `B` on the same branch): passes `(false, false)` and `(true, true)`, fails first at `(true, false)` with the lamp off because the path stops at switch `B`.
- **Always on** (`W1` and `W2` on the same branch): fails first at `(false, false)` because the plain wires complete the loop even with both switches open.
- **Incomplete / missing switch**: fails at whichever single-switch row needs the unplaced or disconnected switch.

### Level 6: Find a useful test

Two disclosed candidate diagrams sit side by side (seeded order): **Series** (`P–A–T–B–L`, `R–N`) and **Parallel** (`P–A–T–W–L` and `P–B–B'–W–L`, `R–N`). A covered box in the center exposes toggles `A` and `B`, a **Test** control and a lamp (`secret: 'series' | 'parallel'`, seeded 50/50).

- Testing `(a, b)` records `(a, b) -> lit` in `observations` and lights/dims the box lamp accordingly.
- Pure consistency evaluator `consistentCandidates(observations)` filters `['series', 'parallel']` against every recorded observation.
- `isDistinguished(observations)` is `true` iff `consistentCandidates(observations).length === 1` (at least one of `(true, false)` or `(false, true)` was tested).

## Misses, help, accounting and finish

Free exploration never counts as a miss at any level: placing, moving or removing connectors/switches, Undo, Put back, flipping switches, tapping any row of the four-state table to preview `(A, B)`, changing a board/candidate selection, and running an uninformative test (`(false, false)` or `(true, true)`) at level 6 all pay 0 misses. Only a deliberate **Check** miss counts:

| Level | Check before evidence | Wrong Check (1 miss) | Automatic glow (`GLOW_AFTER = 2`) | Help (`Show me`, counted once per `HelpId` in `HelpTally`) |
| --- | --- | --- | --- | --- |
| **4** | If neither `(true, false)` nor `(false, true)` was seen: gentle nudge (*"Try closing just one switch to see how the two boards differ."*), 0 misses | Wrong board selected: boing, switches both boards to a distinguishing `(A, B)` state, highlights the mismatching board and explains locally | Glows the matching board | If no distinguishing state seen: sets `(true, false)` (`'see-diff'`); else glows the matching board (`'pick-board'`) |
| **5** | — | Evaluates all 4 rows in `STATES` order; switches the board to the first failing `(A, B)`, highlights that row, pulses the break (or always-on wire branch) and speaks the exact local reason | Computes `nextWorkshopEdit(placement)` toward a closest valid parallel routing and glows that piece/slot | Performs/glows one `nextWorkshopEdit(placement)` step (`'edit-1'`, `'edit-2'`, … without wiping valid pieces); if all 4 rows pass, points at Check or Done (`null`) |
| **6** | If no candidate chosen or `consistentCandidates.length === 2`: gentle nudge (*"Both circuits match your tests so far. Test one switch closed and one open."*), 0 misses | Chosen candidate contradicts `observations`: boing, highlights the contradicting row in the evidence log and explains why | Glows the surviving candidate | If `!isDistinguished`: sets `(true, false)` and glows Test (`'run-diff'`); else glows surviving candidate (`'pick-candidate'`) |

`Done` unlocks only after a passing Check (cleared by any edit at levels 4–6, as at level 3). Completion calls `ctx.finish({ misses, hints })` for one sticker with or without help.

## Layout and non-color cues (`layout.ts`)

Extend `src/games/circuit-garden/layout.ts` with pure layout functions (`workshopLayout`, `contrastLayout`, `mysteryLayout`) laid out from `view` and tested in `upright.test.ts` on `768×1024`, `768×1664`, `1024×768` and caption-reduced views:

- Reserve top shell/instruction zone (`y < 140` / reflowed caption) and `ctx.companion()` bottom-left (`x < 150` at the bottom).
- Keep **all touch targets at least 100 × 100** (with ≥ 16-unit gaps) across both `school` and `grownup` so upper-school and phone portrait play remain comfortable.
- **Level 5 board & checklist:** supply board shows two visibly separate parallel tracks splitting at `P` and rejoining at `L` with explicit junction dots; return wire `R–N` runs visibly below/beside it; four-row target table sits alongside/above the board with each row tappable (`≥ 100` tall or wide pill) to preview `(A, B)`; tray holds four `≥ 100×100` slots (`A`, `B`, `W1`, `W2`) plus `Undo`, `Put back`, `Help`, `Check`, `Done`.
- **Non-color cues:** switches show angled open gap vs. closed bar plus bold `A`/`B` badges; plain connectors are smooth bars distinct from switch blocks; lamp shows rays + bright fill when lit vs. plain outline when off; truth-table/evidence rows pair `✓` / `×` marks and open/closed switch glyphs with color.

## Speech, how-to card, `autotouch()` and co-play

- **Voice (`src/games/circuit-garden/voice.ts`):** add `circuitws.*` lines (`instruct.4`, `instruct.5`, `instruct.6`, `need-diff`, `either-fail`, `both-fail`, `always-on`, `missing-switch`, `series-break`, `uninformative`, `contradicts`, `solved.4`, `solved.5`, `solved.6`), using device speech until Kokoro clips are rendered; run `node scripts/content-barrels.mjs`.
- **How-to card (`src/games/circuit-garden/howto.ts`):** add level-scoped entries `{ from: 4, to: 4 }`, `{ from: 5, to: 5 }`, `{ from: 6, to: 6 }` describing testing states freely, Checking all four rows, and distinguishing tests, staying under the character limits tested by `npm test`.
- **Bot (`autotouch()` in `game.ts`):** extend `nextMove` so the ghost finger only uses public controls:
  - Level 4: flip switch `A` (`(closed, open)`), tap the matching board, tap Check, tap Done.
  - Level 5: place `A` (`topLeft`), `W1` (`topRight`), `B` (`botLeft`), `W2` (`botRight`), tap Check, tap Done.
  - Level 6: set `(A=closed, B=open)`, tap Test, tap the consistent candidate, tap Check, tap Done.
- **Co-play:** the existing `coplayHint` in `src/games/circuit-garden/index.ts` already covers taking turns wiring/flipping switches and checking the lantern.

## Rule tests, open notes and build slices

**Rule tests (`src/games/circuit-garden/logic.test.ts`):**

- Enumerate all legal placements of `{ A, B, W1, W2 }` across the four supply slots: assert `bypass` is always `false`, exactly the 8 parallel placements pass all 4 truth-table rows, all series/always-on/incomplete boards fail with the expected first counterexample row, and `nextWorkshopEdit` strictly reduces distance to a valid parallel topology without clearing valid pieces unnecessarily.
- Verify level 4 `seenStates`, brief variants (`either` vs. `both`) and wrong-board counterexample rows; verify level 6 `consistentCandidates` and `isDistinguished` across all 16 subsets of the 4 test inputs, confirming `(open, open)` and `(closed, closed)` never narrow candidates.
- Verify `HelpTally` single-counting, `GLOW_AFTER = 2`, editing clearing `checked`, and levels 1–3 remaining unchanged.

**Open notes:** recommended science-educator review of series/parallel switch wording remains noted in the study (`energy-waves.md`), not a gate on building the screen toy; real electrical cards remain deferred pending a named reviewer.

**Build slices (follow `circuit-garden` new-interaction tier each):**

1. **E5a — Level 5 (*Build for either friend*):** supply-side 2×2 board, `PLANS.find`, `order: [1, 2, 3, 5]` for `school`, `grownup` `5–5`, `nextWorkshopEdit`, `upright.test.ts` and filtered scripted play (one series wrong Check, one always-on wrong Check, two-miss glow, Help, valid solve) + `fingerdemo` at 5.
2. **E5b — Level 4 (*Two ways to switch*):** prebuilt contrast boards (`series` vs. `parallel`), `school` `1–5` (dropping `order`), `grownup` `4–5`, filtered scripted play + `fingerdemo` at 4.
3. **E5c — Level 6 (*Find a useful test*):** covered-box mystery for `grownup` `4–6`, uninformative test + contradiction Check + distinguishing Help, filtered scripted play + `fingerdemo` at 6.
