# Workshop Cases (definition)

**Built:** levels 1–3 (PR #2628); every level here is built.

Defined 2026-12-01 as slice **I4** (slice 6) of the [inventions study](../deep-dives/subjects/inventions.md#build-slices-in-order) ([packet](../deep-dives/subjects/RECOMMENDATIONS.md#inventions-recommendations), [older case](../deep-dives/subjects/inventions.md#workshop-cases-the-older-and-family-case)). Docs only: no code, no registration, no save field. Game ID `workshop-cases`; grown-up name *Workshop Cases*; spoken title "Workshop Cases".

**Fun action and purpose.** Three island neighbors bring tested prototype carts to the bench, each with a pictured results row across four conditions (for example: bump ✓, puddle ✗, rain ✓, dark ✗). She reads the table, taps any prototype to inspect its parts, and builds one cart from the workshop tray that passes every condition. **Every case has a built-in conflict** so that simply copying the winning part for each condition fails—two winners need the same socket, or a low garden gate rules out a tall winner—so she must combine features and swap in a part that handles two conditions or fits under the gate. The learning is the study's older engineering-design step ([NGSS MS-ETS1-2, MS-ETS1-3](https://www.nextgenscience.org/topic-arrangement/msengineering-design)): evaluate competing prototypes against criteria and constraints, identify why a feature succeeded or failed, and combine the strongest features into one working design.

## Identity, overlap and placement

- **Workshop Detective** (`workshop-detective`, Lantern Lake) is the inquiry study's bench-lamp game: two levers, two records and choosing a test that tells two hypotheses apart. Workshop Cases has no hidden rule to induce—every part's behaviour is visible on the prototypes and bench—and the task is design synthesis under socket and constraint conflicts.
- **Gadget Bench** (`gadget-bench`, Painted Canyon, `preschool`–`school`) builds or edits one neighbor's cart along a 1–2 condition path (or swaps for a gate or two sequential friends). Workshop Cases is a separate Lantern Lake puzzle centered on reading a **multi-prototype results table** (MS-ETS1-3), with one rich case per round rather than three-round sequences, leaving the younger child's game uncluttered.
- **Welcome Ways** (`welcome-ways`, Tinker Lab) designs one shared entrance for several fictional creature bodies; Workshop Cases builds one cart from three tested prototypes.
- **Placement and bands.** `bands: ['school', 'grownup']`, `levels`: `school` `{ min: 1, max: 2 }` (with an "about 10 and up" note in `docs/games/workshop-cases.md` and `howto.ts`, no gate), `grownup` `{ min: 1, max: 3 }`. Home land **Lantern Lake** (`src/content/lands.ts`, appended after `observatory-files`), `region: 'tinker-lab'`, `challenge: 'logic'`, `upright: true`. Registration, Lantern Lake paging and `upright: true` for new grown-up games are settled under the [2026-10-23 standing rules](../archive/DECISIONS-2026-10-23.md#standing-rules) (S2, S8) and [2026-11-17 decisions](../archive/DECISIONS-2026-11-17.md#phone-play). No real inventions, inventors, dates, timers, scores or kept creations.

## The model (`logic.ts`)

Reuses Gadget Bench's three-socket cart geometry and deterministic rule check (`runPath`-style evaluation), without importing Gadget Bench's round state.

- **Sockets:** `under`, `top`, `front`. A cart is `{ under?: PartId; top?: PartId; front?: PartId }`. Any tray part may be placed in any socket (experiments are free), and a part handles its terrain conditions only when placed in its `socket`.
- **Conditions:** `bump`, `puddle`, `rain`, `dark`, and `gate` (a height limit: fails if any placed part has `tall: true`, regardless of socket).
- **Parts:** reuses Gadget Bench's familiar shapes plus three workshop swap parts (`skids`, `stormhood`, `prow`):

| Part ID | Right socket | Fixes | `tall` | Spoken name |
| --- | --- | --- | --- | --- |
| `wheels` | `under` | `bump` | `true` | the big wheels |
| `float` | `under` | `puddle` | `false` | the float |
| `rollers` | `under` | `bump` | `false` | the roller belt |
| `paddles` | `under` | `bump`, `puddle` | `true` | the paddle wheels |
| `skids` | `under` | `bump`, `puddle` | `false` | the float skids |
| `umbrella` | `top` | `rain` | `true` | the umbrella |
| `lid` | `top` | `rain` | `false` | the flat lid |
| `glowstones` | `top` | `dark` | `false` | the glow stones |
| `stormhood` | `top` | `rain`, `dark` | `false` | the storm hood |
| `lantern` | `front` | `dark` | `false` | the lantern |
| `prow` | `front` | `puddle` | `false` | the splash prow |
| `flag` | `null` (decoy) | none | `true` | the flag |

- **Evaluation (`evalCase(gadget, conditions)`):** returns `{ [c]: boolean }` for all four conditions in `conditions`, and `passesAll` is true iff all four are true. Prototype rows in the results table are **derived directly** by `evalCase(proto.gadget, case.conditions)`, never stored separately, so the table and the test track can never disagree.
- **Naive assembly check (`naiveAssemblies(prototypes, conditions)`):** for each prototype and each socket `s`, collect every part `p` placed in `s` on a prototype that passed at least one non-`gate` condition handled by `p` in `s`. Forming every cart by choosing one collected winner per socket (trying every choice when two winners collide on the same socket) must **always fail** at least one condition (`passesAll === false`) in every case.
- **Passing set (`passingDesigns(tray, conditions)`):** enumerates every cart over `{ under, top, front }` using distinct parts from `tray` (sockets may stay empty) where `passesAll` holds.

### Authored cases (6 cases, 2 per level)

Verified by exhaustive enumeration across all tray placements and naive winner combinations:

| Case | Level | Conditions (`[4]`) | Prototype gadgets (`under / top / front`) | Derived table (`✓` / `✗`) | Workshop tray (6 parts) | Passing assemblies (`naiveOk = false` for all) |
| --- | --- | --- | --- | --- | --- | --- |
| **1a** (*Two jobs underneath*) | 1 | `bump, puddle, rain, dark` | P1: `wheels, umbrella, —`<br>P2: `float, —, lantern`<br>P3: `—, flag, lantern` | P1: `✓ ✗ ✓ ✗`<br>P2: `✗ ✓ ✗ ✓`<br>P3: `✗ ✗ ✗ ✓` | `wheels, float, paddles, umbrella, lantern, flag` | `{ under: paddles, top: umbrella, front: lantern }` (3 parts; 1 passing design) |
| **1b** (*Two jobs on top*) | 1 | `bump, rain, dark, puddle` | P1: `wheels, umbrella, —`<br>P2: `float, glowstones, —`<br>P3: `wheels, —, prow` | P1: `✓ ✓ ✗ ✗`<br>P2: `✗ ✗ ✓ ✓`<br>P3: `✓ ✗ ✗ ✓` | `wheels, float, umbrella, glowstones, stormhood, prow` | `{ under: wheels, top: stormhood, front: prow }` (3 parts; 1 passing design) |
| **2a** (*Too tall for the gate*) | 2 | `bump, rain, dark, gate` | P1: `wheels, umbrella, —`<br>P2: `float, umbrella, lantern`<br>P3: `rollers, —, lantern` | P1: `✓ ✓ ✗ ✗`<br>P2: `✗ ✓ ✓ ✗`<br>P3: `✓ ✗ ✓ ✓` | `wheels, rollers, umbrella, lid, lantern, float` | `{ under: rollers, top: lid, front: lantern }` (3 parts; 1 passing design) |
| **2b** (*Gate and puddle*) | 2 | `bump, puddle, rain, gate` | P1: `paddles, umbrella, —`<br>P2: `wheels, lid, —`<br>P3: `float, lid, —` | P1: `✓ ✓ ✓ ✗`<br>P2: `✓ ✗ ✓ ✗`<br>P3: `✗ ✓ ✓ ✓` | `paddles, skids, wheels, float, umbrella, lid` | `{ under: skids, top: lid }` (2 parts) or `{ under: skids, top: lid, front: float }` (3 parts) |
| **3a** (*Fewest parts, four jobs*) | 3 | `bump, puddle, rain, dark` | P1: `wheels, umbrella, —`<br>P2: `float, glowstones, —`<br>P3: `wheels, —, lantern` | P1: `✓ ✗ ✓ ✗`<br>P2: `✗ ✓ ✗ ✓`<br>P3: `✓ ✗ ✗ ✓` | `wheels, float, paddles, umbrella, stormhood, lantern` | 2 parts: `{ under: paddles, top: stormhood }`. 3 parts: `{ under: paddles, top: umbrella, front: lantern }` (plus redundant-front variants); `minParts = 2` |
| **3b** (*Fewest parts under the gate*) | 3 | `bump, rain, dark, gate` | P1: `wheels, umbrella, —`<br>P2: `rollers, glowstones, —`<br>P3: `float, —, lantern` | P1: `✓ ✓ ✗ ✗`<br>P2: `✓ ✗ ✓ ✓`<br>P3: `✗ ✗ ✓ ✓` | `wheels, rollers, umbrella, lid, stormhood, lantern` | 2 parts: `{ under: rollers, top: stormhood }`. 3 parts: `{ under: rollers, top: lid, front: lantern }` (plus redundant-front variants); `minParts = 2` |

- **Seeding:** each round picks one case at that level (authored `a` case on round 1 so the how-to card's ghost finger matches; `ctx.rng` picks `a` or `b` on later rounds), assigns three distinct neighbors from `NEIGHBORS` (Bunny, Duck, Cat, Bear) and shuffles the prototype row order and tray order. The rule graph never changes with the seed.

## Levels, bands and completion

| Level | Name (`describeLevel`) | Bands | What changes |
| --- | --- | --- | --- |
| 1 | *Socket clash*: combine three prototypes when two winners need the same socket | `school`, `grownup` | Read the table, spot the socket collision (`under` or `top`), swap in a two-job part. |
| 2 | *Low gate*: combine prototypes and swap out any part too tall for the gate | `school`, `grownup` | `gate` rejects tall winners (`wheels`, `umbrella`, `paddles`); swap in low twins (`rollers`, `lid`, `skids`). |
| 3 | *Fewest parts*: combine features under conflicts where a two-part bench design exists | `grownup` | Every passing design succeeds; after a passing Give, an optional comparison shows whether it used the fewest parts (2) or 3 parts ("Works in 3 parts — 2 parts can do it too!"). |

One case completes one round.

## Screen, controls and upright phone layout

- **Targets and sizes:** `upright: true`. Every interactive target (prototype rows, sockets, tray tiles, **Try**, **Hint**, **Give**) is at least **64** logical units (`grownup` minimum) and targets at least **90–100** logical units where layout permits, clear of the bottom-left guide corner and caption band. `casesLayout(view)` computes every rectangle from `view` (`UPRIGHT_VIEWS` plus the four landscape views) and a test records the smallest CSS pixel target at `390 × 844` (≥ 44 px, per [2026-11-17 decision 6](../archive/DECISIONS-2026-11-17.md#phone-play)).
- **Upright phone (768 × 1024+):** stacked top to bottom below the caption band:
  1. **Results table** (3 prototype rows, each ≥ 64 units tall: neighbor badge + 4 condition headers with `✓` / `✗` icons). Tapping a prototype row selects it and shows its parts on a small preview card (or directly on a dimmed ghost overlay in the inspector strip) and speaks what it carries; tapping again closes the preview.
  2. **4-condition track** + **Bench cart** (with its 3 large sockets `top`, `front`, `under`, ≥ 100×100 each) + selected prototype summary strip.
  3. **6-part workshop tray** (6 tiles in a row or 3×2 grid, ≥ 96×96 each, clear of the bottom-left pet corner).
  4. **Try**, **Hint**, and **Give** row (≥ 100×80 each).
- **Landscape (1024 × 768):** results table and prototype inspector on the left; bench cart, 4-condition track, tray and Try/Hint/Give on the right.
- **Controls:**
  - Tap a tray part (lifts/selects on touch-down), then tap a socket to place or swap; OR drag (`src/engine/drag.ts`, `pointercancel` / off-socket drop returns cleanly). Tap an occupied socket to return its part to the tray.
  - **Try:** runs the current bench cart across the 4-condition track tile by tile (rising pentatonic notes on passes, stops with a wobble at the first failed condition and pulses the responsible socket or tall part). Free and unlimited.
  - **Give:** commits the cart as the solution check.
  - **Keys/pad:** arrow keys move a focus ring over prototype rows, sockets, tray parts and buttons; Enter selects/places/activates; Esc goes through `App.escape()`.
- **Accessibility & sound-off:** `✓` green tick with check shape vs `✗` coral cross shape (never color alone); tall parts carry a small height-arch badge at levels 2–3; captions stay on for `grownup` (and `school` with words on). Keep Lantern Lake's music (`not silenced`).

## Accounting, help and ending

- **Free:** inspecting any prototype, placing/swapping/removing parts, **Try** runs (including failing runs), repeating the instruction, and **Start again** (clears the bench, keeps misses/hints).
- **Misses:** only a failing **Give** counts a miss, and only **once per distinct failing gadget** (re-giving the exact same failing gadget replays the spoken cause free, using `coach.ts`).
- **Hints:**
  - After **2 counted misses**, the socket of the first unmet condition glows and the part from the nearest passing design (preserving as many already-right sockets as possible; at Level 3 preferring a minimal 2-part target only if none is closer, or any passing design) pulses in the tray (`hints++` once).
  - **Hint** button (or Pause sheet **Show a hint**) installs the next helpful part into its socket (`hints++` each time it changes the bench). After the glow, one more failing Give installs the next helpful part (supported finish).
- **Finish:** a passing **Give** celebrates the cart crossing all 4 conditions, displays the non-blocking part-count comparison at Level 3 ("2 parts — fewest on this bench!" or "Built in 3 parts — 2 parts can do it too!"), and calls `ctx.finish({ misses, hints })` once. One sticker per completed round, with or without help.

## Spoken support (`voice.ts`), how-to card (`howto.ts`) and ghost finger

- **Voice (`voice.ts`):** whole lines (no slots) for `ctx.instruct` per level ("Read the table, inspect the prototypes, and build a cart that passes all four." / "Watch out for the low gate!" / "Build one that passes—can you do it in two parts?"), prototype inspect summaries, failure causes ("Big wheels and a float both go underneath." / "Too tall for the low gate!"), hint lines, and finish lines. Run `node scripts/content-barrels.mjs` when built.
- **How-to card (`howto.ts`):** level-scoped lines (`from`/`to`), under the 840-character cap: goal ("Combine parts from tested prototypes to pass all four conditions"), steps (inspect prototypes, place parts, Try free, Give to check), finish ("Pass all four conditions when you tap Give"), note ("Try is free; only a failing Give counts").
- **Ghost finger (`autotouch()`):** plays round 1 (`1a`, `2a`, `3a`) cleanly: taps prototype row 1 to inspect, places the winning parts (including the combo/low swap part), taps **Try**, then taps **Give**.

## Rule tests and build tier

Build slice **`workshop-cases 1` (levels 1–3, new game tier)**:

- **`logic.test.ts`:**
  - For every case (1a–3b), prototype table rows match `evalCase(proto.gadget, conditions)`.
  - For every case, `naiveAssemblies(prototypes, conditions)` is non-empty and **every** naive assembly fails at least one condition (`naiveOk === false`).
  - For every case, `passingDesigns(tray, conditions)` is non-empty; for 3a and 3b, `minParts === 2` and at least one 3-part passing assembly also exists.
  - Hint solver (`nextHintStep`) never suggests a placement that moves away from every passing design, never stalls, and reaches a passing assembly in at most 3 steps from any cart.
  - Miss accounting: distinct failing gadgets count 1 each; re-giving the same failing gadget counts 0; Try never counts.
- **Layout & shell tests:** `casesLayout` passes all 4 landscape views and `UPRIGHT_VIEWS`, smallest target ≥ 64 logical units and ≥ 44 CSS px at `390 × 844`; registry, `lands.ts` (Lantern Lake paging), `howto.test.ts`, `game-docs` pass.
- **Browser / build:** `npm run typecheck`, `npm test`, `npm run build` (shared registry, lands, barrels), one filtered scripted play (`workshopcases`: level 1 and level 3, including one prototype inspect, one free failing Try, one failing Give miss, one hint, and passing Give), `fingerdemo` at level 1 and 3, and one portrait screenshot.

## Open decisions

None. Registration (`school` 1–2, `grownup` 1–3, Lantern Lake, `region: 'tinker-lab'`, `upright: true`) is settled under [2026-10-23 standing rules](../archive/DECISIONS-2026-10-23.md#standing-rules) and [2026-11-17 decisions](../archive/DECISIONS-2026-11-17.md#phone-play).
