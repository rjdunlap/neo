# Island Bridges, level 8: *Molecule seas* (definition)

Defined 2026-12-07 (docs only; branch `agy/docs-island-bridges-molecule-seas`, [PR #2905](https://github.com/rjdunlap/neo/pull/2905)); **built 2026-12-07** ([PR #2911](https://github.com/rjdunlap/neo/pull/2911)) as slice 5 of the [chemistry study](../deep-dives/subjects/chemistry.md#build-slices-in-order), following [Bond Beads](bond-beads.md#what-comes-next) and the [October 23 decisions](../archive/DECISIONS-2026-10-23.md#standing-rules) (the session's source check against PubChem stands in for a named chemistry educator).

**Fun action and purpose:** the familiar plank-bridge sea, now with **lettered atom islands** (`C` 4, `N` 3, `O` 2, `H` 1). Lay single or double plank bridges between facing islands with no crossing until every atom has its number of bonds and all islands join into one connected molecule — then the sea names the real molecule you built. The learning purpose is **atomic composition and bond counts in covalent molecules** (NGSS [MS-PS1-1](https://www.nextgenscience.org/pe/ms-ps1-1-matter-and-its-interactions): models of simple molecules), as a grown-up logic constraint puzzle. It is explicitly a **flat 2D puzzle model**: real molecules have 3D shapes and bond angles, and planks stand only for bond counts, not electrons, charges or reactions.

## Identity and overlap

Rechecked 2026-12-07 against [Island Bridges](../deep-dives/island-bridges.md#left-out-on-purpose), [Bond Beads](bond-beads.md), `src/games/island-bridges/` and `src/games/bond-beads/`:

- **Bond Beads** (`school` 1–7, `grownup` 8) owns free rearrangement of beads under a before/now conservation tally and reactions (two molecules becoming new ones from the same atoms). Island Bridges owns one connected grid puzzle with straight non-crossing bridges and a unique solution; no reaction seas are built here (the [chemistry study](../deep-dives/subjects/chemistry.md#candidates-and-recommended-order) requires one connected molecule with a unique Hashiwokakero solution).
- **Island Bridges levels 1–7 and couch courses** (`Island Hopping`, `Joined Seas`) stay untouched. Levels 1–7 keep their IDs, plans, `bycounting`/`byreasoning`/`maxPlanks` rules and saved pins; `school` keeps `[5, 1]`. Level 8 is `grownup` only (`13+`, Lantern Lake).

## Source check (this session, 2026-12-07)

Why new molecules beyond Bond Beads' six (`H₂`, `O₂`, `H₂O`, `NH₃`, `CH₄`, `CO₂`): all six of Bond Beads' small molecules are trees of two to five atoms whose valence degrees force a trivial grid puzzle with no choices. The three molecules below are common, non-aromatic molecules with isolated double bonds (`C=O`, `C=C`), so they avoid Kekulé resonance ambiguity while embedding on 9×9 and 11×11 grids with unique Hashiwokakero solutions matching their real structural formulas. Checked via web search of PubChem summaries on 2026-12-07; the building session opens the PubChem compound pages directly before shipping and records them in its verification entry.

| Sea | Molecule | PubChem CID | Formula | SMILES (PubChem) | Atoms in sea | Everyday note |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Glycine** | `750` | `C₂H₅NO₂` | `NCC(=O)O` | 2 C, 5 H, 1 N, 2 O (10) | Simplest amino acid; building block of proteins |
| 2 | **Maleic acid** | `444266` | `C₄H₄O₄` | `O=C(O)\C=C/C(=O)O` | 4 C, 4 H, 4 O (12) | Dicarboxylic acid with a `C=C` and two `C=O` double bonds |
| 3 | **Tartaric acid** | `875` (`444305` L-form) | `C₄H₆O₆` | `OC(C(O)C(O)=O)C(O)=O` | 4 C, 6 H, 6 O (16) | Fruit acid found in grapes and cream of tartar |

Every atom keeps its standard neutral covalent valence (`H = 1`, `O = 2`, `N = 3`, `C = 4`) as its island number, single bonds are 1 plank and double bonds are 2 planks (`MAX_PLANKS = 2`). No exotic valences, ions, charges or unnamed isomers appear; the unique Hashiwokakero solution of each sea equals that molecule's bond graph.

## The three authored seas (verified against `logic.ts`)

Every sea below was parsed and checked against `src/games/island-bridges/logic.ts` (`parsePuzzle`, `solve`, `bycounting`, `byreasoning`, `hintWalk`, `focusPath`, `isSolved`) using `node --experimental-strip-types` while authoring this packet. In each grid, `.` is water and `C`/`N`/`O`/`H` map to `4`/`3`/`2`/`1`.

### 1. Glycine (`9 × 9`, 10 islands, par 10)

```text
..H......
.........
H.N......
.........
H.C..C.O.
.........
..H..O...
.........
.....H...
```

- **Picture:** `["..1......",".........","1.3......",".........","1.4..4.2.",".........","..1..2...",".........",".....1..."]`
- **Bonds in unique solution:** `H(0,2)-N(2,2)` (1), `H(2,0)-N(2,2)` (1), `N(2,2)-C(4,2)` (1), `H(4,0)-C(4,2)` (1), `C(4,2)-H(6,2)` (1), `C(4,2)-C(4,5)` (1), `C(4,5)=O(4,7)` (2), `C(4,5)-O(6,5)` (1), `O(6,5)-H(8,5)` (1).
- **Verified properties:** `solve` finds **1** solution (exact match to `NCC(=O)O`); `bycounting` `false`, `byreasoning` `true`; `hintWalk(layout, solution, true)` finishes with `forced,forced,forced,forced,forced,forced,joined,forced,joined,forced` (zero `next` hints, two `joined` hints — `H(2,0)` faces `H(4,0)` across water as a decoy that would cut off `{H, H}`); `focusPath` reaches every island from `0`.

### 2. Maleic acid (`9 × 9`, 12 islands, par 14)

```text
..H...H..
.........
..C...C..
.........
O.C...C.O
.........
..O...O..
.........
..H...H..
```

- **Picture:** `["..1...1..",".........","..4...4..",".........","2.4...4.2",".........","..2...2..",".........","..1...1.."]`
- **Bonds in unique solution:** `H(0,2)-C(2,2)` (1), `H(0,6)-C(2,6)` (1), `C(2,2)=C(2,6)` (2), `C(2,2)-C(4,2)` (1), `C(2,6)-C(4,6)` (1), `O(4,0)=C(4,2)` (2), `C(4,2)-O(6,2)` (1), `C(4,6)=O(4,8)` (2), `C(4,6)-O(6,6)` (1), `O(6,2)-H(8,2)` (1), `O(6,6)-H(8,6)` (1). Note that `C(4,2)` and `C(4,6)` face each other across water with **0** planks in the solution — the player must deduce not to bridge them.
- **Verified properties:** `solve` finds **1** solution (exact match to `O=C(O)\C=C/C(=O)O`); `bycounting` `false`, `byreasoning` `true`; `hintWalk(layout, solution, true)` finishes with `forced` × 7, `joined`, `forced`, `joined`, `forced`, `joined`, `forced` × 2 (zero `next` hints, three `joined` hints); `focusPath` reaches every island from `0`.

### 3. Tartaric acid (`11 × 11`, 16 islands, par 17)

```text
......O....
...........
....H.C.O.H
...........
O.C.C.C.O.H
...........
..O.O.H....
...........
..H.H......
...........
...........
```

- **Picture:** `["......2....","...........","....1.4.2.1","...........","2.4.4.4.2.1","...........","..2.2.1....","...........","..1.1......","...........","..........."]`
- **Bonds in unique solution:** `C(4,2)=O(4,0)` (2), `C(4,2)-O(6,2)` (1), `O(6,2)-H(8,2)` (1), `C(4,2)-C(4,4)` (1), `C(4,4)-H(2,4)` (1), `C(4,4)-O(6,4)` (1), `O(6,4)-H(8,4)` (1), `C(4,4)-C(4,6)` (1), `C(4,6)-H(6,6)` (1), `C(4,6)-O(4,8)` (1), `O(4,8)-H(4,10)` (1), `C(4,6)-C(2,6)` (1), `C(2,6)=O(0,6)` (2), `C(2,6)-O(2,8)` (1), `O(2,8)-H(2,10)` (1). Decoy edges `H(2,4)-C(2,6)`, `O(2,8)-O(4,8)`, `H(2,10)-H(4,10)`, `O(6,2)-O(6,4)`, `O(6,4)-H(6,6)` and `H(8,2)-H(8,4)` are all resolved by connectivity and valences.
- **Verified properties:** `solve` finds **1** solution (exact match to `OC(C(O)C(O)=O)C(O)=O`); `bycounting` `false`, `byreasoning` `true`; `hintWalk(layout, solution, true)` finishes with `forced` × 4, `joined`, `forced`, `joined`, `forced` × 2, `joined`, `forced`, `joined`, `forced` × 2, `joined` × 2, `forced` (zero `next` hints, six `joined` hints); `focusPath` reaches every island from `0`.

## Rules in `logic.ts`

- **Level ID, order and bands:** append level **8** to `PLANS` (`name: 'Molecule seas: join lettered atoms into real molecules'`, `size: 11`, `islands: { min: 10, max: 16 }`, `counting: false`, `joined: true`, `puzzles: 1`, `molecules: true`). Append `8` to `LEVEL_ORDER = [5, 1, 2, 6, 7, 3, 4, 8]`. `LEVELS.grownup` becomes `{ min: 1, max: 8, order: [...LEVEL_ORDER] }`; `LEVELS.school` stays `{ min: 1, max: 5, order: [5, 1] }`. Existing level IDs 1–7, `COURSES`, and saved levels/pins do not change.
- **Authored sea pool (`MOLECULE_SEAS`):** `makePuzzles(plan, rng)` checks `plan.molecules` and returns `[moleculePuzzle(rng.pick(MOLECULE_SEAS))]` (with each entry carrying `id`, `name`, `formula`, `summary`, `size`, `symbols: ElementSymbol[]`, and `Puzzle` from `parsePuzzle`). A deterministic `ctx.demo` or `MOLECULE_SEAS[0]` (Glycine) may serve `headStart` / `autotouch`.
- **Hints and accounting:** reuse level 6's `joined` hint mode (`hintFor(..., joined = true)` when `plan.joined` is true), because all three molecule seas use `byreasoning` and have zero `next` hints under `joined: true`. Accounting is unchanged (extra planks are free exploration, only hints count as help; `excess` tracks planks above `par`).
- **Layout:** `resizeTouch` already reads `this.puzzle.size` (`9` or `11`), so `touchLayout` lays out Glycine and Maleic acid as `9 × 9` and Tartaric acid as `11 × 11` automatically, sliding in the phone window at `THUMB_CELL = 86` when needed and keeping at least `64` logical units on tablet/desktop.

## Skin, naming, screen, voice and how-to

- **Lettered atom skin (`game.ts`):** when `this.molecule` is set, each island circle shows both its element symbol (`C`, `N`, `O`, `H`) and its bond number (`4`, `3`, `2`, `1`) stacked vertically inside the circle (symbol above at `y - 0.14 * cell`, `fontSize = Math.round(cell * 0.24)`; number below at `y + 0.16 * cell`, `fontSize = Math.round(cell * 0.28)` — never side-by-side `C4`, which looks like a chemical subscript). Add a subtle element-coded outer accent or tint from `src/art/palette.ts` (following Bond Beads' ball-and-stick convention: `H` pale/white, `O` soft red tint, `N` soft blue tint, `C` warm slate tint) while keeping `DONE_FILL` green when full and red stroke on `trouble`, so colour is never the only cue and `ink` contrast stays readable at `cell = 64` and `cell = 86`.
- **Naming on completion:** in `joined()`, after the islands bob and stars burst, show a brief banner over the board naming the molecule and its formula (e.g., `"Glycine (C₂H₅NO₂) — simplest amino acid"`), matching `seaScore`'s banner style, and speak its naming line before `finale()`.
- **Voice (`voice.ts`):** use prefix `bridgesmol.*` (**outside `PREFIXES`** in `scripts/voice-clips/clips.mjs`, so device speech speaks them and `clips.test.mjs` stays valid without rendering clips):
  - `bridgesmol.go`: `"Each island is an atom with its bond number. Lay single or double planks with no crossing to join them into one molecule."`
  - `bridgesmol.go-slide`: `"Each island is an atom with its bond number. Lay single or double planks with no crossing to join them into one molecule. Drag the sea to slide it."`
  - `bridgesmol.glycine`: `"Glycine! Two carbons, five hydrogens, one nitrogen, and two oxygens."`
  - `bridgesmol.maleic`: `"Maleic acid! Four carbons, four hydrogens, and four oxygens."`
  - `bridgesmol.tartaric`: `"Tartaric acid! Four carbons, six hydrogens, and six oxygens."`
- **How-to card (`howto.ts`):** narrow the `{ from: 6, to: 7 }` step to `{ from: 6, to: 8 }` (all slide on an upright phone) and add `{ from: 8, to: 8 }` steps/note:
  - Step `{ from: 8, to: 8 }`: `"Each island is an atom (C 4, N 3, O 2, H 1). Lay single or double planks so every atom has its bonds and all atoms join into one molecule."`
  - Note `{ from: 8, to: 8 }`: `"A flat 2D puzzle model: real molecules have 3D shapes and angles, and planks stand only for bond counts, not electrons."` (Keep total card length under the how-to test's character cap.)
- **Ghost finger and controller:** `autotouch()` solves any dealt molecule sea identically using `hintFor(..., true)` + `waterOf` + `showEdge`. Controller `focusPath` is verified to reach every island on all three seas.
- **Registration:** `island-bridges` keeps its ID, `Lantern Lake` home, `puzzle-peaks` region, `space` challenge, sticker, and `school` `[5, 1]` range. Run `node scripts/content-barrels.mjs` and `npm run game-docs` at build time.

## Rule tests to add (`logic.test.ts`)

1. All three `MOLECULE_SEAS` parse cleanly via `parsePuzzle`, match their exact expected atom counts, symbol sequences and bond lists, have **1** unique solution even with `isolation = true`, have `bycounting === false` and `byreasoning === true`, and finish `hintWalk(..., true)` with `joined` hints and zero `'next'` hints.
2. `focusPath(layout, 0, i)` reaches every island on all three seas.
3. `makePuzzles(planFor(8), rng)` returns one of the three seas deterministically per seed, and across seeds 0–49 deals each of the three molecules at least once.
4. `LEVELS.grownup` is `1..8` with `LEVEL_ORDER = [5, 1, 2, 6, 7, 3, 4, 8]`, `LEVELS.school` stays `1..5` (`[5, 1]`), and `describeLevel(8)` is distinct. Update `PLANS` size array check and scope the `islands.min` climb check to the classic generated levels `1..7` so level 8 sits at the end cleanly.
5. `upright.test.ts` checks `touchLayout(9, ...)` and `touchLayout(11, ...)` for level 8 across upright and landscape views, verifying island symbol/number label fit at `cell = 64` and `cell = 86`.

## Check tier for the build

New skin and level on an existing touch and controller interaction:

- `npm run typecheck`, `island-bridges` unit tests (`logic.test.ts`, `upright.test.ts`, `barrels.test.ts`, `game-docs.test.ts`), `npm run format:check`, `npm run lint`.
- One filtered `island-bridges` browser play at level 8 (`grownup` band, upright phone `390 × 844`: tap a bridge, toggle Take off, request one `joined` hint, finish to the named molecule banner and sticker), `fingerdemo` at level 8, and one upright phone screenshot showing the lettered atom islands and a solved molecule banner.
- Re-open the three PubChem records (CIDs `750`, `444266`, `875`/`444305`) and record them in the build's verification entry. `npm run build` only if shared files or assets change (not needed if all changes stay in `src/games/island-bridges/` and `docs/`).

## Open decisions

Defaults the build uses; none blocks the build:

- **One sea per round vs all three in one round.** Default: `puzzles: 1` (deal one of the three authored seas per round, matching levels 1–7's one-sea-per-sticker pace). Alternative: `puzzles: 3` (play Glycine, Maleic acid and Tartaric acid in sequence as one longer round).
- **Placement in `LEVEL_ORDER`.** Default: `[5, 1, 2, 6, 7, 3, 4, 8]` (level 8 after level 4 as a culminating chemistry mode, keeping classic levels 1–7 in order). Alternative: place level 8 between 1 and 2 by island count (`10` islands).
- **"Fewest breaks" metric.** The early chemistry study mentioned a "fewest breaks" comparison; Island Bridges has no breaks and already tracks planks laid (`entries` vs `par`) without penalizing extra planks, so level 8 reuses `entries` and `par` as-is.
