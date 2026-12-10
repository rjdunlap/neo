# Lost Layers, level 3: a third cliff (definition)

**Built:** level 3 (2026-12-05, [#2831](https://github.com/rjdunlap/neo/pull/2831)); [level 4, *A thick plain piece*](lost-layers-4.md) is defined (2026-12-10), not built yet. Implementation naming differs from the text below: the cliff cards live in `case.looks` (`LookId` includes the `CliffId`s `cliff-both` Driftwood Point, `cliff-new` Kelp Ledge, `cliff-old` Pebble Bluff); the new creature and its row are `q` and `qRow` fields on the case, not a four-picture tuple; at landscape Shell Cove's `coveX` is `ox + 600`, not 580; Can't tell after Driftwood Point is laid is the `tied-now` result.

**Status:** defined 2026-12-05 (docs only). Adds level 3 after [levels 1–2](lost-layers.md), from that definition's later cases ("a third cliff", "a creature Gull Cliff lacks"). School and grown-up bands run 1–3 (`LEVELS = { school: { min: 1, max: 3 }, grownup: { min: 1, max: 3 } }`). Levels 1 and 2 keep their cases, rules, looks and lines. The cliffs and creatures stay invented for the island, so no content reviewer is needed (the 2026-10-23 decision gates only real places, creatures or ages).

`describeLevel(3)`: "A third cliff: a creature Gull Cliff never kept, and the cliff that can tie it in".

## What changes

At level 3, Shell Cove's middle piece is no longer plain mud. It carries a **fourth creature that Gull Cliff never kept** (call it `q`). Because Gull Cliff has no twin for it, the piece fits exactly like the plain mud did: two rows, two story cards. Then, instead of a closer look, she picks **one of three other cliffs** to lay beside Gull Cliff. Only one of them can tell where `q`'s time goes: the cliff that kept **both** `q` and a creature Gull Cliff also kept. A cliff with `q` and nothing shared floats free; a cliff that ties in but never kept `q` says nothing about it.

The learning is correlation across sites, the idea behind matching rocks by their fossils: no single cliff kept everything, and a record only helps if it shares something with the record you already trust. Level 1 taught that the rocks sometimes cannot tell; level 2 that a closer look can; level 3 that **another place** can, but only the right one.

One meaning per level, as before: the claim is about where `q`'s time sits in Gull Cliff, and "Can't tell" is right only while no laid cliff ties `q` in (it is never right as a final claim at level 3; see accounting).

## The model

Levels 1–2's four rules hold. Level 3 adds one, said by the pet and on the how-to card:

5. **No wavy line, no lost layers.** A cliff with no wavy line kept every layer, so its layers sit side by side with Gull Cliff's, row for row. (Gull Cliff itself already works this way.) This is the plain partner of rule 3 and is the island's simplification: the how-to's existing "real rocks can tilt, thin out and hide more than this" line covers it.

- **A level-3 case** is `{ level: 3, pictures: [p1, p2, p3, q], layout, qRow, cliffs }`. The seed shuffles all four pictures into the four roles (24 ways); `layout` is `early` (`p2` on row 2) or `late` (`p2` on row 5); `qRow` is 3 or 4; `cliffs` is the left-to-right order of the three cliff cards.
- **Gull Cliff (level 3):** `p1` on row 1, `p2` on row 2 (`early`) or row 5 (`late`), `p3` on row 6, the other three rows plain. No stripe. Rows 3 and 4 are always plain, so Gull Cliff alone never hints at `qRow`.
- **Shell Cove (level 3):** `[p1, q, p3]` with the same wavy lines above pieces 0 and 1 (`GAPS`). The `q` piece has no twin row, so `problems` treats it like the plain piece: it may sit on any row the wavy and order rules allow, and its tie is drawn only once a cliff ties `q` in.
- **The three cliff cards** (`CliffId`), each a short whole cliff with no wavy line:

  | `CliffId` | Name | Layers, bottom to top | Laid beside Gull Cliff |
  | --- | --- | --- | --- |
  | `cliff-both` | Driftwood Point | the run of rows from `min(p2Row, qRow)` to `max(p2Row, qRow)`: `p2` on its row, `q` on `qRow`, plain between | ties by `p2`, so `q` lands on `qRow`: **informative** |
  | `cliff-new` | Kelp Ledge | plain, `q`, plain | shares no creature with Gull Cliff, so it could sit anywhere: uninformative |
  | `cliff-old` | Pebble Bluff | plain, `p3` | ties by `p3` on rows 5–6, but never kept `q`: uninformative |

  Driftwood Point is two or three layers: `early` with `qRow` 3 gives `[p2, q]` (rows 2–3), with 4 gives `[p2, plain, q]` (rows 2–4); `late` with 4 gives `[q, p2]` (rows 4–5), with 3 gives `[q, plain, p2]` (rows 3–5). It never reaches rows 1 or 6, so it never covers `p1` or `p3` and never crowds the pet's corner.
- **`valid(case, placement, laid)`** at level 3: levels 1–2's order and wavy rules, `p1` and `p3` pieces on their twin rows, and, once `cliff-both` is laid, the `q` piece on `qRow`. **`alignments`** before any lay is exactly `[1, 3, 6]` and `[1, 4, 6]`; after `cliff-both`, exactly `[1, qRow, 6]`; `cliff-new` and `cliff-old` change nothing. **`informative(case, cliff)`** is true for `cliff-both` only.
- **Stories** at level 3 are rows, not mud or gap: `story3(case, placement)` is `row-3` or `row-4` (the `q` piece's row). Each stamped card is a small Gull Cliff with a ghost of `q` drawn on that row.

**Checked:** a scratch enumeration of all 96 cases (24 role orders × 2 layouts × 2 `qRow`) over the 20 placements confirmed: two alignments `136` and `146` before a lay, exactly `1·qRow·6` after Driftwood Point, Driftwood Point always 2–3 layers inside rows 2–5, and each story right in 48 cases.

## Screen and controls

Level 3 reuses level 2's screen and widgets. The look cards become **cliff cards** (same `LOOK_W × LOOK_H` 150×120, each a tiny drawn column of its layers with the cliff's name), the Look slot takes a cliff card, and the Look button reads **Lay it**. The lens is not used.

- **Laying a cliff:** the chosen cliff appears as a third, narrower column (120 wide, `ROW_H` rows) on Gull Cliff's left, with a 20-unit tie zone to Gull Cliff. It slides down from the top and settles: Driftwood Point and Pebble Bluff settle on their tie rows with green ties to their twins; Kelp Ledge bobs up and down with dashed grey ties that never settle. The third column is drawn only, never touched. Tapping anywhere closes an uninformative cliff and frees the slot (like closing the lens); Driftwood Point stays, and then a tie from its `q` layer reaches across Gull Cliff to Shell Cove's `q` piece: green when the piece is on `qRow`, red and slanted when not.
- **Landscape:** at level 3 the two main columns shift 40 right (`gullX = ox + 340`, `coveX = ox + 580`, so Shell Cove ends at 760, clear of the 800–1000 right column). The cliff cards wait at level 2's look-card spots on the left; the third column sits at `ox + 200` to `ox + 320`, clear of the pet's corner (`x < 200`) and the shell buttons, and only appears while the cards are hidden.
- **Portrait:** level 2's arrangement (columns pushed right, cards on the left at `x = 195`); the third column takes the cards' strip (`x` 160–280) only while the cards are hidden, and rows 2–5 sit well above the pet's corner.
- `layersLayout(view, 3)` returns the third column's rectangle; the layout test asserts it at the four views: inside `view`, outside `petCorner` and `shellButtons`, not overlapping Gull Cliff, every touch target still at least 100 units.
- **Sound:** a soft sand-slide when a cliff lays, the tie-green pair when Driftwood Point's `q` tie lands; otherwise level 2's sounds.

## Levels

| Level | Name | Bands (default) | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 3 | **A third cliff** | school, grown-up | Every row the new creature's piece fits; which other cliff could tie that creature to Gull Cliff; then the row it ties to | Driftwood Point laid and the surviving row's card claimed |

Steps reuse level 2's ids: `arrange` (both rows stamped, as at level 1), `look` (the cliff choice), `claim`. `roundState` at level 3 starts like level 1 (pieces on rows 1, 2, 6, no cards), so the lower wavy band is already red.

### First round (`authored(3)`)

Pictures curl shell / fan fern / ribbon fish, `q` dot snail; `layout: 'early'`, `qRow: 4`; cards Kelp Ledge, Driftwood Point, Pebble Bluff.

Gull Cliff: curl shell, fan fern, plain, plain, plain, ribbon fish. Shell Cove: curl shell, **dot snail**, ribbon fish, with the dot-snail piece on row 2. The pet: "Gull Cliff never kept a dot snail. Where can Shell Cove's dot snail go? Leave room at the wavy lines." She taps It fits: boing, the lower band pulses, one miss. Row 3, It fits: a card stamps, "This fits! Then dot snails lived in this layer's time." Row 4, It fits: the second card stamps. "Two fits, and Gull Cliff never kept a dot snail. Could another cliff tell?" The three cliff cards appear. Tapping Kelp Ledge previews it: "Kelp Ledge kept a dot snail," free. She drags Kelp Ledge to the slot and taps Lay it: it bobs beside Gull Cliff with dashed ties, "Kelp Ledge has a dot snail, but nothing it shares with Gull Cliff, so it could sit anywhere," one miss; tap closes. She lays Driftwood Point: it settles with fan fern beside fan fern on row 2 and its dot snail on row 4, "Driftwood Point kept fan ferns and dot snails. So dot-snail time is here." The dot-snail piece is already on row 4 and its tie goes green. She taps the row-4 card: "Yes. Driftwood Point ties dot-snail time to this layer." Misses 2, hints 0.

## Accounting, help and finishing

- **Never a miss:** everything free at levels 1–2, plus previewing a cliff card (tap), closing an uninformative cliff, and Can't tell before Driftwood Point is laid once both cards are stamped ("Not from these two cliffs. Could another cliff tell?"; with one card stamped, level 1's "Maybe. Is there another way it fits?").
- **A miss:** It fits with anything red; laying Kelp Ledge or Pebble Bluff (the cliff shows why it cannot help); after Driftwood Point, claiming the other row's card (the piece slides there and its red `q` tie pulses) or Can't tell ("Driftwood Point tied the {creature} in, so now we can tell").
- **Glow and hints:** after two misses on a step its target glows, `hints++` once per step: an unstamped fit (arrange), the Driftwood Point card (look), the `qRow` card (claim). Show a hint in the pause sheet does the same for the current step, at most once per step. Start again rebuilds the same seeded round, keeping misses and hints.
- **Finish:** `ctx.finish({ misses, hints })` after the right claim, helped or not. Nothing saved, as at levels 1–2.

## Rule tests (`logic.test.ts`)

- **Cases:** across 500 seeds, all four pictures appear in each of the four roles, both layouts and both `qRow` values occur, and every card order is a permutation of the three cliffs; `authored(3)` is the first round above; the same seed gives the same case.
- **Columns:** Gull Cliff at level 3 has `p2` on row 2 or 5, rows 3 and 4 plain, no stripe, and no `q`; Shell Cove is `[p1, q, p3]`; Driftwood Point is the contiguous run described above (2–3 layers, inside rows 2–5); Kelp Ledge has `q` and no Gull Cliff creature; Pebble Bluff has `p3` and no `q`.
- **Resolution:** for every seed, `alignments` before a lay is `[1, 3, 6]` and `[1, 4, 6]`; after `cliff-both`, exactly `[1, qRow, 6]`; `informative` is true for `cliff-both` only and the others leave `alignments` unchanged; the `q` piece on row 2 or 5 is invalid for the wavy-line reason, never `picture-off-twin`.
- **Ties:** before a lay the `q` piece has no tie; after Driftwood Point its tie is green exactly on `qRow`; every placement is valid exactly when nothing is red.
- **Accounting:** the scripted round above gives misses 2, hints 0; two uninformative lays then Driftwood Point gives misses 2, hints 1; Can't tell before the lay changes nothing; Can't tell after it is a miss.
- **Levels 1–2 unchanged:** their existing tests pass untouched, and `makeCase(1|2, …)` draws exactly as before (level 3 must not shift their random streams).
- **Layout:** `layersLayout` at the four views for level 3 as described under Screen.

## Ghost finger, how-to card, voice and registration

- **Ghost finger:** `autotouch()` at level 3: drag the `q` piece to row 3, It fits, row 4, It fits, drag `cliff-both` to the slot, Lay it, drag the piece to `qRow`, tap its card. It never presses a red It fits, lays an uninformative cliff or claims wrong; the scripted browser play adds one of each.
- **How-to card**, appended with `{ from: 3, to: 3 }`: steps "Find every row the new creature's piece fits" and "Pick the cliff that could tie the new creature to Gull Cliff, drag it into the slot and tap Lay it, then tap the row that still fits"; note "A cliff only helps if it shares a creature with Gull Cliff and kept the new one; a cliff with no wavy line kept every layer, row for row."
- **Voice:** `lost-layers` is a rendered prefix in `scripts/voice-clips/clips.mjs`, so every new line carries a slot and stays on device speech (no Kokoro render in a cloud build): `l3-intro`, `fits-row`, `cliff-intro`, `cliff-floats`, `cliff-no-new`, `cliff-ties`, `claim-right-row` and `not-yet-cliff` take `{creature}`; `preview-cliff` takes `{cliff}` and `{creatures}`; `hint-cliff` takes `{cliff}`. Existing lines are reused for the wavy-line miss, the already-stamped wiggle and `done`.
- **Registration:** `LEVELS` school and grown-up max 3; `PLANS` gains `{ id: 3, name: … }` with the `describeLevel` text above. No new game ID, land, region or save field.

## Check tier

New-levels tier: typecheck, the lost-layers unit tests (logic and upright), the how-to and clips tests, one filtered `browser-check.mjs` run of the Lost Layers case at level 3 (one red It fits, one uninformative lay, one requested hint), `fingerdemo` with `FINGER_ONLY=lost-layers FINGER_LEVELS=3`, and phone screenshots (390×844) of the start, the three cliff cards and Driftwood Point laid. `npm run build` because the how-to and voice files change.

Device check stays open: whether an eight- to eleven-year-old sees why Kelp Ledge "could sit anywhere" from the bobbing column and the line alone.

## Open decisions

None block the build; each has a default.

1. **Level 1's Can't tell before the cliffs.** Default: level 3 skips the Can't-tell claim after the two cards and goes straight to the cliff choice (level 1 already taught it). Alternative: ask Can't tell first, as level 1 does, if playtests show the jump is too quick.
2. **Bands.** Default school and grown-up, as levels 1–2. A Lantern Lake grown-up case with more cliffs stays its own later definition.
