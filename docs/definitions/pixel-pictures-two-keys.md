# Two keys, Pixel Pictures level 14 (definition)

**Built:** level 14 (2026-12-07); to build anything further, read “Open decisions” (all took their defaults).

**Defined 2026-12-07 (docs only).** The study's first later rung after [Picture Bytes](picture-bytes.md#later-rungs-not-defined-here) (levels 11–12, built), from the [how-computers-work study](../deep-dives/subjects/how-computers-work.md#picture-bytes-and-memory-desk-bounded-follow-ups): "later compare two explicitly shown palettes/keys so the same bits can mean different things", an authored toy key. It is a level of [Pixel Pictures](../games/pixel-pictures.md), not a new game, and takes the next free level ID, **14**. Levels 1–13 keep their IDs, plans and behaviour; nothing is renumbered. The other later rung (weights 4, 2, 1 beside three cards) was [decided not to define](picture-bytes.md#weights-4-2-1-decided-not-to-define) on 2026-12-09.

**Fun action and purpose:** the same four cards as level 11, flipped between 0 and 1, but now two key cards sit on the screen and one is lit. She writes each row through the lit key, and after a right row the cards are read again through the other key and make a different-looking row. Learning goal: ones and zeros mean nothing by themselves; the key says what they mean, so the same cards can make two different rows, and under one key a 0 is a coloured square, not an empty one. It is exposure to the idea of a representation, not arithmetic, as at levels 11–12.

**Framing.** As at levels 11–12, the game says "ones and zeros", "cards", "row" and "key", never *byte*, *binary*, *code*, *file* or *colour format*, and never says a real computer works this way. Both keys are always shown, so it is not secrecy or a cipher (the Decoder Ring seed owns those).

## The two keys

| Key | 1 | 0 |
| --- | --- | --- |
| **Key A**, filled or empty (level 11's key) | a square in the round's one colour | an empty square |
| **Key B**, two colours | a square in colour X | a square in colour Y |

- **Order** is level 11's: card 1 is the row's left square, card 4 its right square.
- **Key B's colour pairs** are authored, each checked against `src/art/palette.ts` for a contrast ratio of at least 1.8 between the two fills (measured 2026-12-07): purple and yellow (2.57), red and yellow (2.40), blue and yellow (1.88), purple and pink (1.84). A round draws one pair, and the seed also chooses which of the two colours is 1, so "the darker colour is one" is never a rule she can learn in place of reading the key.
- **Key A's colour** is drawn from the existing `BIT_COLORS` without either of key B's two colours, so a 1111 row never looks the same under both keys.
- **Every one of the 16 card states makes a different row under the two keys** (key B fills all four squares, key A leaves a square empty for every 0, and the 1111 rows differ in colour). Rule-tested.

## A round

Three rows, like level 11, with the lit key fixed in the order **B, A, B**: the new key first (introduced by the instruction), then the familiar key, so the switch is a real reading of the lit card, then the new key again.

- **Key B rows** are drawn from the 14 rows that have both a 0 and a 1, so both halves of the key are needed. **The key A row** is drawn from the 15 rows with at least one 1 (0000 is left out, as at level 11, because the cards already say it). The three rows of a round have three different card patterns.
- **The screen** is level 11's: the reference row ("make this row") drawn through the lit key, her own strip (empty until the arrow reads the cards), the four cards starting at 0000 for each row, the arrow and the check, and the shelf of finished rows with their digits. The key card's box now holds **two keys**, one above the other, each drawn as `1 → square` and `0 → square`. The lit key is at full strength with a thick outline and a pointer toward the reference row; the other is drawn paler with a thin outline, so which key is lit never rests on one cue. When the lit key changes, the pointer moves and the pet says `pixel.keys.switch`.
- **The arrow** reads the cards left to right through the lit key, exactly as level 11 (a 0 under key A shows a brief hollow outline; under key B it fills in colour Y). Free, any number of times.
- **The check** reads through the lit key, then compares, as level 11.
- **The other key's row.** After a right check the lit key's row stays a moment, then the pointer moves to the other key and the same cards are read again, card by card, in the same scene-owned run as the arrow, into her strip, which now shows the different row; the pet says `pixel.keys.same`. Then the row (as she made it, through the lit key) slides to the shelf with its digits, and the next row's lit key is pointed to. This run is a demonstration, never a tap target: a card flip during it ends it at once and moves straight to the next row, and no tap waits on it or on speech.
- **Finish** after the third row: `pixel.keys.done`, then the existing `finale`: one ordinary sticker through `ctx.finish({ misses, hints })`. No creation is passed: a strip is not a square picture, as at level 11, and no storage field is added.

## Accounting and help

As level 11, so the rules stay one set:

- **Never a miss:** flipping a card, pressing the arrow, the other-key run, repeating the instruction, opening the how-to.
- **One miss:** a check whose cards differ from the reference row through the lit key. The first differing card and its reference square wobble once and the pet names what that square wants: under key A level 11's `pixel.bits.differ.fill` or `pixel.bits.differ.empty`; under key B `pixel.keys.differ.one` or `pixel.keys.differ.zero`, which point at the lit key rather than name a colour (the colours vary by round and voice lines take no templates).
- **Hints:** every second failed check on a row is one hint: the first differing card glows; if it is still glowing and unflipped, the hint flips it (`pixel.bits.set`). Help never ends a row: her check does.
- **Adaptation:** the shell rule, with only failed checks as misses. The grown-up text calls the level a first look at two keys, not mastery.

## Bands and order

- **`school`** becomes `{ min: 3, max: 14, order: [3, 4, 5, 6, 7, 8, 11, 12, 14, 13, 10] }`: level 14 follows the ones-and-zeros levels it builds on, before Window Mosaic; level 10 stays last as the free level.
- **`preschool`** and **`prek`** are unchanged; no band, land or land-page change. `entryLevels` keeps `[9]` (rule-tested: school entry still lands on 3).
- **Plans.** `PLANS` gains position 14: `{ mode: 'bitsKeys', size: 4, colors: 2, pictures: 3, name: 'Two keys: the same ones and zeros make a different row with each key' }`. Saved levels and pins keep their IDs.

## Rules (`logic.ts`) and rule tests (`logic.test.ts`)

New, beside level 11's helpers: a `BitKey` (`{ kind: 'fill', color }` or `{ kind: 'two', one, zero }`), `decodeWith(bits, key)` (key A gives a colour letter or `.` per square; key B always a letter), `encodeWith(row, key)` (its inverse, `null` for a row the key cannot make), `KEY_PAIRS` (the four authored pairs above) and `makeKeyRound(rng)` (both keys and the three rows with their lit key). `firstDiffer` and `bitTouch` are reused unchanged, since they work on cards; `bitsLayout` accepts level 14 with level 11's rectangles.

- **Round trips:** `encodeWith(decodeWith(b, k), k)` is `b` for all 16 card states under each key; `decodeRow` and `decodeWith(b, fillKey)` agree, so level 11 is untouched.
- **Two keys, two rows:** for every round the seeds make and every card state, `decodeWith(b, keyA) !== decodeWith(b, keyB)`.
- **Colours:** every `KEY_PAIRS` pair has two different colours with a contrast ratio of at least 1.8 from the palette fills; key A's colour is neither of key B's; across seeds both orders of a pair occur (which colour is 1).
- **Round shape:** lit keys B, A, B; three different card patterns; key B rows contain both a 0 and a 1; the key A row is never 0000; the same seed gives the same round.
- **Check and help:** a check passes only when all four cards agree; help from each of the 16 card states reaches each valid target in at most four flips under both keys and never touches an agreeing card.
- **Ghost finger:** from 0000 it flips exactly the cards the lit key needs, left to right, then the arrow, then the check, and never makes a failing check.
- **Bands and plans:** `levelsInOrder(rangeFor(LEVELS, 'school'))` is the order above; the younger orders, plans 1–13 and the entry level are unchanged; `describeLevel` covers 14.
- **Layout:** `bitsLayout(14, view)` at every view the lands test uses and at the upright views: cards and buttons at least 100 units, inside the view, clear of the pet and corner buttons, in left-to-right order. The key box keeps level 11's size; each of the two keys gets half its height (a key is drawn, not touched, so it has no size floor, but its squares stay at least 28 units).

## Ghost finger, how-to card, voice and registration

- **Ghost finger** (`autotouch()`): level 11's, reading the lit key, through the real cards and buttons.
- **How-to card** (`howto.ts`, scoped `{ from: 14, to: 14 }`): "Two keys, the same cards. The lit key says what a 1 and a 0 make."; "Flip the cards to make the row with the lit key; the arrow shows it, and looking is never counted."; "Tap the green check when the row matches. Then watch the same cards make a different row with the other key."
- **Voice lines** (`voice.ts`, `pixel.keys.*`, no templates): `pixel.keys.row` (the instruction: "Two keys now. The lit key says what each card makes. Flip the cards to make this row with the lit key, press the arrow to see it, then tap the check."), `pixel.keys.switch` ("Now the other key is lit."), `pixel.keys.differ.one` ("Look at the lit key. This square's colour goes with one."), `pixel.keys.differ.zero` ("Look at the lit key. This square's colour goes with zero."), `pixel.keys.same` (two variants, such as "Same cards, the other key, a different row."), `pixel.keys.done` ("The same ones and zeros made different rows. The key says what they mean."). New lines use device speech until a clip run includes them.
- **Registration:** `PixelMode` gains `'bitsKeys'` (played by `bits.ts`), `MISS_LINE` its entry, `LEVELS.school` the order above. No new ID, land, band, hub icon, sticker or `SaveData` field. `coplayHint` gains one sentence: one person covers one key with a hand while the other flips the cards, then they guess the row the hidden key would make before uncovering it. The off-screen line is unchanged (the paper decoding card is still the study's slice H9, behind its named review). `node scripts/content-barrels.mjs` and `npm run game-docs` as usual.
- **Couch:** none.

## Overlap

- **Levels 11–12** own one key; this level adds only the second key and the other-key run, and reuses their cards, arrow, check, accounting and ghost finger.
- **Levels 4–6 and Picture Logic** read digits as run lengths; level 14 sits after 12, away from them, and shows no clue margins.
- **Level 6 (two-colour clues)** colours runs; here a colour belongs to one card's square through a shown key.
- **Little Loom levels 6–7** (built 2026-11-30) restated their [Picture Bytes overlap test](little-loom.md#little-loom-67) against levels 11–12: on a solid warp and a solid weft a lift card would be a ones-and-zeros key. Key B (1 one colour, 0 another, every square filled) is that solid-colour case exactly, so the loom's guard (a striped warp and a weft that changes by row, pinned by its tests) still keeps the loom distinct and must stay. Level 14 adds no loom mechanics: both keys stay on screen and the point is the same cards re-read through the other key.
- **Paint Mixer and the copy levels** pick colours freely; nothing here mixes or chooses a colour.
- **Decoder Ring** (a seed) owns ciphers and secrecy; both keys here are always on screen.

## Slice and check tier

One build slice, **level 14 *Two keys***: new rules on an existing interaction (level 11's cards and buttons) plus the second key drawing and the other-key run. Files: `src/games/pixel-pictures/logic.ts`, `logic.test.ts`, `bits.ts`, `game.ts` (`MISS_LINE`), `index.ts`, `voice.ts`, `howto.ts`, `docs/games/pixel-pictures.md`, the Pixel Pictures cases of the `woods` browser suite. Checks: typecheck; the rule tests above with the registry, lands and how-to tests; one filtered browser play of level 14 to its sticker with one failed check under key B and the glow; `fingerdemo` at 14; one upright screenshot at 390 × 844. `npm run build` only if shared files change.

Not run in this definition: everything but `node scripts/check-links.mjs` and `git diff --check`.

## Open decisions

Each has a default the build uses.

1. **Where level 14 sits for school.** Default: after 12, before 13. The alternative, after 13, keeps Window Mosaic's place unchanged but separates the two keys from the levels they build on.
2. **Lit-key order.** Default: fixed B, A, B. The alternative, a seeded order with both keys in every round, varies more but can start on the familiar key and hide the new one until row 2.
3. **The other key's row.** Default: a short scene-owned run in her own strip after each right row. The alternative, a second mini strip on the shelf, keeps both rows visible together but crowds the shelf at 264 units wide.
4. **An extra cue for key B's colours.** Default: none beyond the measured contrast and the key card. The alternative, a small dot on every 1 square under key B, adds a cue that does not rest on colour but also adds something key A's squares lack.
5. **Review.** The building session checks the spoken lines and the how-to card against the study's cited sources, under the [October 23 rules](../archive/DECISIONS-2026-10-23.md#standing-rules), in place of a named CS educator.
