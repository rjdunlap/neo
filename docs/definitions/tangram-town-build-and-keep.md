# Tangram Town, level 12: Build and keep (definition)

*Game `tangram-town` · school top · defined 2026-12-03 from [dive slice 7](../deep-dives/tangram-town.md#build-slices-in-order) and [decision 2 (2026-10-23)](../deep-dives/tangram-town.md#decisions-for-the-developer) · [PR #2708](https://github.com/rjdunlap/neo/pull/2708).* **Built 2026-12-03 ([PR #2710](https://github.com/rjdunlap/neo/pull/2710)); see the [game page](../games/tangram-town.md). Built as defined, except that the finish line reuses the rendered "Look at your picture!". The other three lines shipped on device speech as `tangrambuild.*` and got their clips under these names on 2026-12-07 ([PR #2914](https://github.com/rjdunlap/neo/pull/2914)).**

**Fun action and learning purpose.** She gets a blank board and a tray of colored shape stacks. She drags shapes onto the board, moves or removes placed shapes, quarter-turns and flips them freely, feels shapes snap gently along matching edges or corners when brought close, and taps the green arrow when she likes what she built—then may choose to hang it on the treehouse picture board. Learning purpose: open-ended spatial composition—combining, turning, mirroring, and aligning geometric shapes into a self-chosen figure without a prescribed template. Nothing she builds is wrong, and nothing is scored.

## Overlap, ID, and band placement

Checked against `origin/main` at `2f75b626b`.

- **Lives inside `tangram-town`** (`src/games/tangram-town/`, [game page](../games/tangram-town.md), Rainbow Meadow). No new game is registered and land capacity is unchanged.
- **Stable ID 12** (`PLANS[11]`, `planFor(12)`): the next free ID after toddler-only levels 10 (*One piece home*) and 11 (*Pick the missing piece*). Saved levels 1–11 and all grown-up pins remain untouched.
- **Bands (`LEVELS` in `logic.ts`):** `toddler` (`[10, 11, 1, 2]`), `preschool` (`2–4`), and `prek` (`3–6`) stay unchanged; `ENTRY_LEVELS` stays `[10, 11]`. `school` extends from `{ min: 5, max: 9 }` to **`{ min: 5, max: 12, order: [5, 6, 7, 8, 9, 12] }`** (explicit `order` is required so school never steps through toddler-only 10–11).
- **`describeLevel(12)`:** `"Build and keep: arrange shapes into your own picture on the board, then tap the green arrow"`.
- **Other games:** Stamp Studio (`StampPictureCreation`), Rainbow Fingers (`PaintingCreation`), Pixel Pictures (`PixelPictureCreation`), and Little Loom (`ClothCreation`) each keep their own medium on the shared treehouse picture board (`src/content/creations.ts`). `Tangram Town` adds the tangram medium for level 12 only; levels 1–11 never offer `creation`.

## First round

1. The board opens as a soft blank mat (`PICTURE_BOX`, no outlines or target shadow) with four colored shape stacks in the tray below: `pink` square, `teal` roof (isosceles triangle), `yellow` right triangle, and a `purple` fourth shape drawn from `['rectangle', 'hull', 'parallelogram']`.
2. She drags a square onto the board, then drags a roof close above its top edge: within 22 units of the square's top edge and 26 units of its horizontal center, the roof snaps flush onto the square's eave.
3. She drags another shape from a stack (a fresh shape stays ready in that stack until `TANGRAM_MAX_PIECES = 12` sit on the board), taps any placed shape to move the blue selection ring to it, turns it with the blue round arrow (`turn`) or mirrors it with the purple flip arrows (`flip`), or drags a placed shape down off the board to remove it.
4. She taps the green arrow (`arrowIcon(1)`, `swatch.green`): the shapes gently sparkle, the pet says `"Look at the picture you built!"`, and `ctx.finish({ misses: 0, hints: 0, creation })` awards the round's one sticker and lets `GameScene.celebrate` offer the optional treehouse keep button.

## The model and edge-snap rules (`logic.ts`)

Pure data and functions, zero Pixi dependencies. Existing `PICTURES`, `VERTICES`, `PLANS[0..10]`, `buildFor(1..11, rng)`, `makePieces`, `targetFor`, `isMiss`, `viableCovers`, and `makeRepair`/`makeFlipRepair` stay unchanged.

- **Plan flag:** `Plan` gains `freeBuild?: boolean`. `PLANS[11]` sets `{ pool: ['house'], rotate: true, outlines: false, freeBuild: true, name: 'Build and keep: arrange shapes into your own picture on the board, then tap the green arrow' }`.
- **Tray shapes (`buildFor(12, rng)`):** `Build` gains optional `trayShapes?: readonly Shape[]`. At level 12, `buildFor` sets `trayShapes: ['square', 'roof', 'triangle', rng.pick(['rectangle', 'hull', 'parallelogram'])]`.
- **Board bounds (`PICTURE_BOX`):** Reuse `PICTURE_BOX = { x: 210, top: -220, bottom: 200 }` (`420 × 420` centered around `(0, -10)`).
  - `pieceVertices(piece: Piece, x: number, y: number): { x: number; y: number }[]` applies mirror (`piece.flip ? -vx : vx`) then quarter turns (`piece.turns`, matching `look()`), plus `(x, y)`.
  - `clampToBoard(piece: Piece, x: number, y: number, box = PICTURE_BOX): { x: number; y: number }` shifts `(x, y)` minimally so every vertex of `pieceVertices` lies within `[-box.x, box.x] × [box.top, box.bottom]`.
- **Edge and vertex snapping (`SNAP_EDGE = 22`, `SNAP_VERTEX = 26`, `SNAP_TANGENT = 26`):**
  `snapPlacement(piece: Piece, x: number, y: number, others: readonly PlacedPiece[], box = PICTURE_BOX): { x: number; y: number; snapped: boolean }`
  1. Start from `base = clampToBoard(piece, x, y, box)`. If `others` is empty, return `{ ...base, snapped: false }`.
  2. For each `other` in `others` (excluding the piece being moved):
     - **Edge-to-edge flush candidates:** For every edge `(a1, a2)` of `pieceVertices(piece, base.x, base.y)` with outward unit normal `nA` and every edge `(b1, b2)` of `pieceVertices(other, other.x, other.y)` with outward unit normal `nB`:
       - Require facing parallel edges: `nA.x * nB.x + nA.y * nB.y <= -0.99`.
       - Compute perpendicular gap `perp = (b1.x - a1.x) * nA.x + (b1.y - a1.y) * nA.y` (so shifting `piece` by `nA * perp` makes edge `a` collinear with edge `b`). Require `Math.abs(perp) <= SNAP_EDGE` (`22`).
       - Let tangent `t = (-nA.y, nA.x)`. Project edge `a` and edge `b` onto `t`; require the projected intervals to overlap or come within `SNAP_TANGENT` (`26`) of touching.
       - Compute tangential alignment candidates along `t`: midpoint-to-midpoint (`midB - midA`) and endpoint-to-endpoint (`b_k - a_j`). Take the smallest-magnitude tangential shift `tan` with `Math.abs(tan) <= SNAP_TANGENT`, or `0` if none is within `SNAP_TANGENT`.
       - Candidate position: `p = { x: base.x + nA.x * perp + t.x * tan, y: base.y + nA.y * perp + t.y * tan }`.
     - **Vertex-to-vertex candidates:** For every vertex `v` of `pieceVertices(piece, base.x, base.y)` and `u` of `pieceVertices(other, other.x, other.y)`:
       - If `Math.hypot(u.x - v.x, u.y - v.y) <= SNAP_VERTEX` (`26`), candidate position `p = { x: base.x + (u.x - v.x), y: base.y + (u.y - v.y) }`.
  3. Discard any candidate whose vertices escape `box` (`clampToBoard(piece, p.x, p.y, box)` differs from `p` by more than `0.5`).
  4. Choose the candidate with minimum Euclidean shift `Math.hypot(p.x - base.x, p.y - base.y)` (tie-breaking edge-to-edge ahead of vertex-only, then earlier `other`). If no candidate passes, return `{ ...base, snapped: false }`.
  5. Overlapping / layered placements remain valid anywhere inside `box` when dropped away from an edge/vertex snap (or if the child intentionally overlaps two shapes like a window on a wall), so nothing on the board is ever bounced back as wrong.
- **Exporting to `TangramCreation` (`toCreation`):**
  - `toCreation(placed: readonly PlacedTangramPiece[], box = PICTURE_BOX): TangramCreation | null` returns `null` when `placed.length < TANGRAM_MIN_PIECES` (`2`).
  - Otherwise maps each item (up to `TANGRAM_MAX_PIECES = 12`) to `{ shape: p.shape, color: p.color, x: (p.x + box.x) / (2 * box.x), y: (p.y - box.top) / (box.bottom - box.top), turns: ((p.turns % 4) + 4) % 4, ...(p.flip ? { flip: true as const } : {}) }`, matching the normalized `[0, 1]` board coordinates.

## Gentle ending, accounting, and treehouse Keep (`creations.ts`, `creation-art.ts`)

- **No misses, no hints:** `misses` and `hints` stay `0`. There is no yellow help button (`help` is omitted at level 12; its column slot holds `flip`).
- **Tray capacity & removal:** At most `TANGRAM_MAX_PIECES = 12` shapes sit on the board at once. While `placed.length === 12`, tray stacks stay visible but slightly dimmed (`alpha = 0.5`) and tapping/dragging a stack speaks `tangram.build-full` without spawning a 13th piece. Dragging a placed shape off the board (`local.y > PICTURE_BOX.bottom + 40`) deletes it cleanly (`sfx.tick()`, updates selection to the last remaining board piece or `null`).
- **Gentle ending rule:**
  - If `placed.length < TANGRAM_MIN_PIECES` (`0` or `1` shape on the board): tapping the green arrow plays a soft `sfx.tick()`, speaks `tangram.build-more` (`"Put at least two shapes on the board to make your picture!"`), counts **0 misses** and **0 hints**, and keeps the round open.
  - If `placed.length >= TANGRAM_MIN_PIECES` (`2..12` shapes): tapping the green arrow sets `done = true`, freezes drags/buttons, plays `sfx.bell(7, 0.4)` + `sfx.sparkle()`, speaks `tangram.build-done`, pulses each placed shape gently, and calls `ctx.finish({ misses: 0, hints: 0, creation })`.
  - Leaving via Home saves nothing and keeps nothing; keeping happens only on explicit request through `GameScene.celebrate`'s treehouse button.

### Bounded & repaired creation slot (`src/content/creations.ts`)

Add `TangramCreation` to `PictureCreation` (keeping the existing two-slot `current` / `previous` ownership, `keepCreation`, `undoCreation`, `takeDownCreation`, profile isolation, backup/restore, and offline round-trip unchanged):

```ts
export const TANGRAM_SHAPES = ['square', 'roof', 'triangle', 'rectangle', 'hull', 'parallelogram'] as const;
export type TangramShapeId = (typeof TANGRAM_SHAPES)[number];
export const TANGRAM_COLORS = ['pink', 'teal', 'yellow', 'purple'] as const;
export type TangramColorName = (typeof TANGRAM_COLORS)[number];
export const TANGRAM_MIN_PIECES = 2;
export const TANGRAM_MAX_PIECES = 12;

export interface TangramPieceItem {
  shape: TangramShapeId;
  color: TangramColorName;
  /** Fractions of the board (0 to 1), so the picture draws uniformly on the treehouse board. */
  x: number;
  y: number;
  turns: number;
  /** Mirrored left to right before turning; omitted when false. */
  flip?: true;
}

export interface TangramCreation {
  kind: 'picture';
  medium: 'tangram';
  version: 1;
  pieces: TangramPieceItem[];
}
```

**Repair & bounds rules in `cleanPicture`:**
- Dispatch tagged media explicitly: `'medium' in raw || 'cells' in raw`:
  - `raw.medium === 'tangram'` routes only to `cleanTangramPicture(raw)` (never falling through to `stamps`, `marks`, or `pixels`).
  - `raw.medium === 'cloth'` (or legacy `'cells' in raw`) routes to the existing cloth validator.
  - Any unknown `medium` returns `null`.
- `cleanTangramPicture(raw)`:
  - Require `raw.kind === 'picture'`, `raw.medium === 'tangram'`, `raw.version === 1`, and `Array.isArray(raw.pieces)`.
  - For each element of `raw.pieces`: drop non-objects, drop invalid `shape` (not in `TANGRAM_SHAPES`), drop invalid `color` (not in `TANGRAM_COLORS`), drop missing/non-finite `x` or `y` (clamping valid finite values to `[0, 1]` via `fraction()`), normalize `turns` (`((Math.round(turns) % 4) + 4) % 4`, defaulting to `0` if non-finite/omitted), and keep `flip: true` only when `rawPiece.flip === true`.
  - Slice cleaned pieces to `TANGRAM_MAX_PIECES` (`12`).
  - Return `null` if fewer than `TANGRAM_MIN_PIECES` (`2`) valid pieces remain (so damaged saves become empty rather than a corrupt 1-piece picture, preserving `previous`).

### Rendering on the treehouse board (`src/ui/creation-art.ts`)

- In `pictureBoard(picture)`, check `'medium' in picture && picture.medium === 'tangram'` alongside `cloth`:
  - Compute uniform scale `s = Math.min((paperW - 16) / (2 * PICTURE_BOX.x), (paperH - 16) / (PICTURE_BOX.bottom - PICTURE_BOX.top))` (`420 × 420` board area -> `~0.37` inside `BOARD = { w: 260, h: 200 }`, keeping proportions exact so edge-snapped shapes stay flush).
  - For each `p` in `picture.pieces`, create `shape(p.shape, p.color)` (`src/games/tangram-town/common.ts`, which has zero scene/game dependencies), set `art.scale.set(s * (p.flip ? -1 : 1), s)`, `art.rotation = (p.turns * Math.PI) / 2`, `art.position.set((p.x - 0.5) * 420 * s, (p.y - 0.5) * 420 * s)`, and `art.eventMode = 'none'`.
- Leave `room.picture-empty` in `src/content/voice-script.ts` unchanged so existing shell clips stay valid.

## Screen, controls, and upright phone layout (`layout.ts`, `game.ts`, `upright.test.ts`)

`townLayout(v, 4)` lays out all four tray stacks (`PIECE_HIT = 75`, 150-unit touch circles) and the right-hand column (`BUTTON_R = 50`, 100-unit targets) with zero layout changes needed in `layout.ts`:

| Control / area | Slot in `townLayout(v, 4)` | Behavior at level 12 |
| --- | --- | --- |
| Tray stacks (4) | `l.tray[0..3]` | Each shows its shape in `['pink', 'teal', 'yellow', 'purple']`; dragging from a stack creates a draggable board piece (or tapping picks up/spawns onto center when below 12) |
| Board mat | `l.board`, `PICTURE_BOX` (`420 × 420`) | Soft cream-tinted framed mat with no shadows; placed shapes drag freely inside `PICTURE_BOX` and snap on drop (`snapPlacement`); dropping below `PICTURE_BOX.bottom + 40` removes the shape |
| Turn button (blue) | `l.turn` (`w - 85, 250`) | Quarter-turns the currently selected board piece (`sfx.tick()`) |
| Flip button (purple) | `l.help` (`w - 85, 390`) | Mirrors the currently selected board piece (`flip = !flip`, `sfx.tick()`); sits above the tray in landscape (`390 + 50 < 578`) and upright |
| Green arrow (finish) | `l.check` (`w - 85, 530`) | `arrowIcon(1)`, `swatch.green`; nudges if `< 2` shapes, finishes with `creation` if `2..12` |

- Note for `src/games/tangram-town/upright.test.ts`: level 12's targets are the 4 tray stacks (`l.tray`) plus `[l.turn, l.help (flip), l.check (green arrow)]`, which all pass `uprightProblems(v, t)` on every `UPRIGHT_VIEWS`, `tallest` (`360 × 800`), and `ipadShape` (`768 × 1024`), as well as `1024 × 768` landscape (`530 + 50 = 580 < 593` top of landscape tray pieces).
- Use `draggable` (`src/engine/drag.ts`, `Circle(0, 0, 75)`) and `RoundButton` (`src/ui/buttons.ts`); release drags and clear tweens/listeners in `destroy()`.

## Speech, how-to card, and ghost finger

- **Voice lines (`src/games/tangram-town/voice.ts`; rendered clips since 2026-12-07):**
  - `tangram.build`: `['Build any picture you like! Drag shapes onto the board, turn or flip them, then tap the green arrow.']`
  - `tangram.build-more`: `['Put at least two shapes on the board to make your picture!']`
  - `tangram.build-full`: `['Your board is full! Move or remove a shape, or tap the green arrow to finish.']`
  - `tangram.build-done`: `['Look at the picture you built!']`
- **How-to card (`src/games/tangram-town/howto.ts`, `{ from: 12, to: 12 }`):**
  - Steps:
    - `'Drag shapes from the tray onto the board to make your own picture. Shapes near each other snap neatly along their edges.'`
    - `'Tap a shape on the board, then use the blue arrow to turn it or the purple arrows to flip it. Drag a shape back to the tray to take it off.'`
  - Finish: `'Tap the green arrow once you have at least two shapes on the board. Nothing here is wrong.'`
- **Ghost finger (`autotouch()` & `showMove()`):**
  - While `< 2` shapes sit on the board: first drags stack 0 (`square`) onto `(0, 70)`, then drags stack 1 (`roof`) onto `(0, -60)` (demonstrating the edge-to-edge snap into a little house), then taps the green arrow (`done`) to finish cleanly.

## Tests and check tier for the build slice

- **Rule tests (`src/games/tangram-town/logic.test.ts`):**
  - `clampToBoard` keeps all vertices of every shape/turn/flip inside `PICTURE_BOX`.
  - `snapPlacement` snaps `roof` (`y = -50`) onto `square` (`(0, 70)`) flush at `(0, -60)` when within `SNAP_EDGE = 22` and `SNAP_TANGENT = 26`; snaps two right `triangle`s flush along legs or hypotenuse within tolerance; leaves pieces untouched (`snapped: false`) outside `SNAP_EDGE` / `SNAP_VERTEX`; never snaps a piece outside `PICTURE_BOX`.
  - `toCreation` returns `null` for `0` or `1` pieces, normalizes coordinates to `[0, 1]`, bounds to `12`, preserves `flip` only when `true`.
  - `LEVELS.school` has `min: 5, max: 12, order: [5, 6, 7, 8, 9, 12]`; `ENTRY_LEVELS` remains `[10, 11]`.
- **Creation & art tests (`src/content/creations.test.ts`, `src/ui/creation-art.test.ts`):**
  - `cleanPicture` accepts valid `TangramCreation`, clamps out-of-range `x`/`y`, normalizes `turns`, drops malformed pieces, rejects `< 2` remaining pieces (`null`), caps at `12`, rejects malformed `medium: 'tangram'` without falling through, and round-trips through `cleanCreations` / `keepCreation` / `undoCreation` / `takeDownCreation`.
  - `pictureBoard` draws a `TangramCreation` with uniform scale and mirror-before-turn transform (`flip: true` -> negative `scale.x`).
- **Layout, registry, voice, how-to tests:** `upright.test.ts`, `registry.test.ts`, `lands.test.ts`, `howto.test.ts`, `voice-script` tests.
- **Check tier (shell / shared-creations tier):** `npm run typecheck`, `npm test`, `npm run build`, `BROWSER_SUITE=creative CREATIVE_ONLY=tangram FROM_LEVEL=12 TO_LEVEL=12` (covering `< 2` green-arrow nudge, edge snap, turn/flip, removal, finish, and portrait screenshot `tangram-town-12-portrait`), `BROWSER_SUITE=creations` (verifying Keep offer, treehouse `pictureBoard` rendering, undo/take-down, reload persistence), and `fingerdemo` at level 12.

## Open decisions (none blocking)

Each has a settled default above; none waits on the developer:

1. **Tray shape set.** Default: four reusable stacks (`square`, `roof`, `triangle`, and one seeded from `['rectangle', 'hull', 'parallelogram']`), up to 12 pieces on the board, matching `townLayout(v, 4)` on every upright view. Alternative: a paging/cycling tray for all 6 shapes at once, adding another control.
2. **Minimum pieces to finish.** Default: `2` (`TANGRAM_MIN_PIECES = 2`) with a zero-miss prompt for `0–1`. Alternative: `1` piece, which would allow keeping a single lone shape.
3. **Layering vs. non-overlap on the board.** Default: layering allowed anywhere in `PICTURE_BOX`, with edge/vertex snapping when dropped near an existing edge or vertex. Alternative: blocking overlap would prevent placing a square window over a rectangle wall.
4. **Bands.** Default: `school` top (`[5, 6, 7, 8, 9, 12]`). Alternative: also include `prek` (`[3, 4, 5, 6, 12]`) if desired later.
