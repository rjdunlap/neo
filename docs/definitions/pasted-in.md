# Photo Safari level 20: Pasted in (definition)

**Status:** built 2026-12-02 (PR #2670) as level 20, after [*Outside the frame*](outside-the-frame.md) (level 19). Built as defined, except that only the fish stands at the pond: the apple, balloon and extra friend always stand on dry ground, so every spoken clue (no shadow on the ground) can be seen. The layout also differs from the numbers below: each photo is level 19's 640-wide meadow picture cut to a 300-tall band (not a 580 × 290 window); upright, the cards are up to 680 wide and the pair is centred in the height above the guide; sideways, the card height follows from its width, and below 1,324 units wide (no caption rail) the cards sit above the caption bubble. `pastedLayout` and `pasted.test.ts` hold the built numbers. The scene is `pasted-scene.ts` and the rules `pasted.ts`.

*Game `photo-safari` · school only (top of school, about 9 and up) · the second half of the [media-literacy study's ML5](../deep-dives/subjects/media-literacy.md#candidates-and-recommended-order) hand-off ("two friends' photos of one moment from two sides; one has something stuck on, a giant fish with no reflection; find it by comparing, as level 8 does").*

**Fun action and purpose.** Two visiting friends stood on opposite sides of the meadow and photographed the very same moment. Both photos sit on screen together: the same two friends in the same places, seen from opposite sides so left and right swap. On **one** of the two photos, something silly has been cut out and **pasted in**—a giant fish leaping out of the pond with no reflection, a giant apple with no shadow, a floating balloon with no string, or an extra friend who isn't in the other photo at all. She compares the two photos and taps the pasted-in thing; it peels off with a pop, and the mended photo flies into the album. The purpose is the study's techniques-and-omissions lesson (NAMLE's *techniques* strand): **comparing two views of one moment—and checking shadows, reflections, and context—shows when something was added to a picture.** The friend made a playful collage; nobody is called a liar or a faker.

## Overlap and identity

Checked against `origin/main` at `69dfc39ec` (`logic.ts`, `game.ts`, `layout.ts`, `common.ts`, `upright.test.ts`, `howto.ts`, `voice.ts`, `docs/games/photo-safari.md`, the media-literacy study, [Outside the frame](outside-the-frame.md), and the Photo Safari dive).

- **Level 8, *What changed?*** owns comparing a whole-meadow photo with the live meadow after one friend moves or changes action. Level 20 uses the same visual-comparison act on **two photos of one moment from opposite sides**, where the difference is an added cutout rather than a real friend moving. Same comparison act, same game, as the study says.
- **Level 19, *Outside the frame*** (ML5's first half, built) owns widening a cropped single photo and judging a spoken claim with thumbs. Level 20 has no thumbs and no spoken claim to judge true or false: every round has one pasted-in item to find.
- **Notice Board 4, *What did it leave out?*** compares a village poster with the real stall; **Photo Safari 16–17, *Field notes*** own *Can't tell*. Level 20 always resolves to one pasted-in item.

## Bands and level ID

The next free ID after *Outside the frame* (level 19) is **20** (levels 1–18 are built; level 19 is defined with its build queued). Level 20 is **school only** (younger bands never list it) and sits at the end of the school order, after level 19:

| Band | Range after this level |
| --- | --- |
| school | `{ min: 4, max: 20, order: [4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16, 17, 19, 20] }` |
| lap, toddler, preschool, pre-K | unchanged (level 20 is never listed) |

Build **after** *Outside the frame* (19) so 19 stays 19 and 20 stays 20; if it must land earlier, keep `PASTED_LEVEL = 20` and leave 19 out of the order until level 19 lands, never renumbering saved levels or pins.

## The model (`logic.ts` / `pasted.ts`)

Keep `SafariMode` extended with `'pasted'` and `PASTED_LEVEL = 20` in `logic.ts` (if `logic.ts` or `game.ts` grows past comfort, keep the pure rules in `pasted.ts` and the scene rendering in a small helper module imported by `game.ts`, following the split pattern of `night.ts` and `field.ts`):

- `PASTED_PLAN: SafariPlan = { mode: 'pasted', photos: 4, animals: 2, name: 'Pasted in: compare two photos of the same moment and tap what was stuck onto one' }`.
- `export type PastedKind = 'fish' | 'apple' | 'balloon' | 'friend';`
- `export interface PastedRound`:
  - `photographers: [Animal, Animal]` — two distinct animals who took the two photos (corners show their face badges).
  - `spots: [Spot, Spot, Spot]` — three distinct meadow spots from `SPOTS`, ordered left-to-right for photo `0` and reversed (`[spots[2], spots[1], spots[0]]`) for photo `1` ("from the other side"). Whenever `pasted.kind === 'fish'`, `'pond'` is always included in `spots` and assigned to the pasted item's slot.
  - `sightings: [Sighting, Sighting]` — two distinct real meadow friends at two of the three spots, doing valid actions for their spots (`actionsAt(spot)`). Their spots and actions match identically in both photos (drawn facing right in photo `0` and mirrored `scale.x = -SCALE` in photo `1`).
  - `pastedPhoto: 0 | 1` — which photo card has the pasted-in item (`0` = first/top/left, `1` = second/bottom/right).
  - `pasted: { kind: PastedKind; spot: Spot; animal?: Animal }` — placed at the third `spots` entry (never sharing a spot with a real friend, so targets never collide). When `kind === 'friend'`, `pasted.animal` is an `Animal` distinct from both `photographers` and both `sightings`.
- `pastedRounds(rng): PastedRound[]` returns **4 rounds**:
  - `pastedPhoto` is `rng.shuffle([0, 0, 1, 1])` so exactly two rounds put the pasted item in photo `0` and two in photo `1`.
  - `kind` is `rng.shuffle<PastedKind>(['fish', 'apple', 'balloon', 'friend'])` so every 4-round game shows all four pasted-in kinds once, in seeded order.
  - Across every round, the 4 (or 5 when `kind === 'friend'`) animals on screen (`photographers`, `sightings`, and optional `pasted.animal`) are all distinct (`ANIMALS` has 6, so this always succeeds on the first try).
- `pastedSlotIndex(round, photoIndex, spot)`: returns `round.spots.indexOf(spot)` for `photoIndex === 0` and `2 - round.spots.indexOf(spot)` for `photoIndex === 1` (the mirrored opposite-side order).

### Layout (`layout.ts`)

Add a pure `pastedLayout(v: Pick<View, 'w' | 'h'>)` function to `src/games/photo-safari/layout.ts`, covered by `upright.test.ts`:

- **Upright (`v.h > v.w`):** two stacked photo cards centred horizontally (`cardW = 620`, `cardH = 350`), with the top card at `y = 215..565` (centre `y = 390`, strictly below Home and Help's `y = 210` keep-out) and the bottom card at `y = 595..945` (centre `y = 770`, strictly above the guide's `v.h - 170` keep-out even on the smallest `captioned` view `768 × 1206` and `short` `768 × 1231`). Inside each card's `580 × 290` picture window, the 3 horizontal slot centres sit at `0.20`, `0.50`, `0.80` of picture width (`174` units apart), each with a `120 × 120` tap target (`>= 100` units, `54` units clear of neighbours).
- **Wide (`v.w >= v.h`):** two side-by-side photo cards starting right of the guide/Home column (`leftEdge >= 152` on `1024 × 768` so `x0 > 150`), `cardW = Math.min(520, (v.w - 190) / 2)` (`417` on `1024 × 768`), `cardH = 340`, `20` units apart, vertically centred around `y = Math.min(v.h * 0.52, v.h - 210)`. Inside each card's `cardW - 24` picture window, the 3 horizontal slot centres sit at `0.18`, `0.50`, `0.82` of picture width (`>= 125` units apart on `1024 × 768`), each with a `108 × 108` tap target (`>= 100` units, `>= 17` units clear of neighbours).
- **Hit testing (`pastedTapAt`):** checks the 5 active subject targets (the 2 real friends in photo `0`, the 2 real friends in photo `1`, and the 1 pasted item in `pastedPhoto`) and returns `{ photo: 0 | 1; subject: 'real' | 'pasted'; index: number } | null` for the nearest target within its box/radius; taps on empty sky, ground, frame or empty spot return `null` (free).

### Rule tests

- `pastedRounds(rng)` returns 4 rounds; across 50 seeds:
  - Exactly two rounds have `pastedPhoto === 0` and two have `pastedPhoto === 1`.
  - Every round uses a distinct `PastedKind` (`fish`, `apple`, `balloon`, `friend`).
  - Whenever `pasted.kind === 'fish'`, `pasted.spot === 'pond'`.
  - All `photographers`, `sightings`, and `pasted.animal` in a round are pairwise distinct `Animal`s; all three `spots` in a round are distinct; `pasted.spot` is never occupied by either `sighting`.
  - Every `sighting` uses a spot-valid action from `actionsAt(spot)`.
  - For every round, photo `0` and photo `1` slot orders are exact reversals (`pastedSlotIndex(r, 0, s) + pastedSlotIndex(r, 1, s) === 2`).
- `uprightProblems(v, targets)` returns `[]` for `pastedLayout(v)` on every `UPRIGHT_VIEWS` entry, `short` (`375 × 601`), `1024 × 768`, `1366 × 768`, and `844 × 390` sideways.
- `LEVELS.school` matches `{ min: 4, max: 20, order: [..., 19, 20] }`; `planFor(20)` is `PASTED_PLAN`; levels `1..19` plan identically to before.

## A round, step by step

1. The meadow backdrop clears to the two large polaroid-style photo cards side by side (wide) or stacked (upright), each carrying a small corner badge showing which friend took it (`photographers[0]` / `photographers[1]`). Each photo draws the same meadow horizon, the three `spots` in its left-to-right or mirrored order, the two real friends with soft ground shadows (or water reflection at `'pond'`), and—on `pastedPhoto` only—the pasted-in cutout with its crisp white sticker edge and no reflection or shadow.
2. The pet asks `pasted.ask` ("Two friends took photos from opposite sides! One photo has something silly pasted in. Tap what doesn't belong!"). Caption matches.
3. She compares the two photos and taps a subject:
   - **Pasted-in item tapped:** sparkle + `safari.click` (and soft pop), the white-rimmed sticker peels/pops off with a brief upward tween so both photos now match the real moment, and the pet speaks `pasted.found.<kind>` naming both clues (absent from the other photo + missing reflection/shadow/support). A clean polaroid flies into the album strip, and the next round loads while the voice finishes (U7 rule: `said` carries over; the 4th round's line is heard out before `safari.done` and the full album view).
   - **Real friend tapped (in either photo):** see *Misses and hints*.
   - **Empty area / frame tapped:** free; if the opening ask was waiting on an earlier line (`askNow()`), tapping reveals it immediately without a miss.
4. After four rounds, `safari.done` and the album open as in all other levels.

## Misses and hints

- **Tapping a real friend** (in either photo `0` or photo `1`) is **1 miss**: gentle boing, that real friend pulses in **both** photos simultaneously (showing it really was there), and the pet speaks `pasted.both` (`"Both photos show the {animal}! Look for something that is only in one photo."`). Never "wrong" or "silly".
- After **2 misses** in a round, the pasted-in item lights up with Photo Safari's yellow glow ring and counts **1 hint**.
- Tapping the pause sheet's **"show a hint"** (`askForHint`): if the pasted-in item is not yet glowing, glows it, speaks `pasted.hint`, and counts **1 hint**; if already glowing, repeats `pasted.hint` without counting again.
- Nothing files in the discovery journal (like Field notes 16–17 and Night Safari 18, these are comparisons of friends' photos rather than her own action snapshots).

## Art

Reuses `Critter` (`SCALE * 0.85` inside cards so friends fit cleanly inside `580 × 290` / `393 × 280` frames), `prop('apple', 'red')`, `prop('balloon', 'purple')`, `MEADOW_SKY` palette colours, and Photo Safari's tree/bush/rock/pond graphics scaled to each photo card:

- **Grounding clues:** every real friend (and real pond swimmer) draws a soft translucent ground shadow (`ellipse`, `0x4c7c3f`, alpha `0.32`) or water reflection ripple (`ellipse`, `0x5aa9e0`, alpha `0.45`) underneath; the pasted-in item draws **none** and is wrapped in a slightly tilted (`~0.06` rad) white paper-sticker border (`stroke` `6`, `0xffffff`, soft drop rim `0xb9b2a6`) so it looks literally cut out and stuck onto that photo.
- **Giant orange fish (`kind === 'fish'`):** drawn simply with `Graphics` (`swatch.orange`, fin, tail, eye, crayon outline) inside the cutout rim, leaping above the pond with zero reflection in the water beneath it.
- **Textures:** if rendered to textures via `renderer.generateTexture` (or drawn directly inside masked photo `Container`s), free every card/texture in `destroy()` and between rounds just as `clearPinned()` and `this.textures` do now.

## Ghost finger, how-to card and voice

- **Ghost finger:** `autotouch()` returns `{ tap: pastedCenter, receiver: ... }` targeting the pasted-in item's centre in `pastedPhoto`, verified by a rule/layout check.
- **How-to card:** keep concise so `howto.test.ts`'s `MAX_CARD_CHARS = 840` check passes comfortably:
  - `steps`: `{ from: 20, to: 20, text: 'Two friends took photos from opposite sides. Compare both pictures and tap the thing that was pasted into only one photo.' }` (128 chars).
  - `note`: `{ from: 20, to: 20, text: 'These photos file nothing in the journal.' }` (43 chars).
- **Voice:** new prefix `pasted.*` in `src/games/photo-safari/voice.ts`, **device speech only** (not added to `PREFIXES` in `scripts/voice-clips/clips.mjs`, matching `fieldnotes.*` and `frame.*`), then `node scripts/content-barrels.mjs`:

| Line id | Text |
| --- | --- |
| `pasted.ask` | `Two friends took photos from opposite sides! One photo has something pasted in. Tap what doesn't belong!` |
| `pasted.both` | `Both photos show the {animal}! Look for something that is only in one photo.` |
| `pasted.hint` | `Compare both photos side by side. Look for the thing with no shadow or reflection!` |
| `pasted.found.fish` | `You spotted the giant fish! It isn't in the other photo, and it has no reflection in the pond.` |
| `pasted.found.apple` | `You spotted the giant apple! It isn't in the other photo, and it has no shadow on the ground.` |
| `pasted.found.balloon` | `You spotted the floating balloon! It isn't in the other photo, and nothing is holding it.` |
| `pasted.found.friend` | `You spotted the extra {animal}! The {animal} isn't in the other photo, and it has no shadow.` |

## Content review

Grounded in the [media-literacy study](../deep-dives/subjects/media-literacy.md) (NAMLE *techniques* and *content* questions: how pictures can be altered and what comparison reveals). Everything is closed-world and fictional (island friends, `Critter`s, `prop`s); no real photos, brands, news, deepfakes, or claims of spotting "fake news" or deception.

## Build checks

New level on an existing visual-comparison interaction (`batch` suite, `BATCH_ONLY=safari SAFARI_LEVELS=20`):

- `npm run typecheck`, `photo-safari` unit tests (`logic.test.ts`, `upright.test.ts`, plus new `pasted` rule tests), `howto.test.ts`, `game-docs` + `content-barrels`.
- One filtered scripted upright touch-phone play (`390 × 844`) of level 20 covering one real-friend miss (twin pulse), one hint, all 4 rounds finishing to the album; `fingerdemo` at level 20 (`FINGER_ONLY=photo-safari FINGER_LEVELS=20`); one upright and one wide screenshot.
