# Photo Safari Field notes: The bee was right (definition)

**Status:** defined 2026-12-11; not built. The build line is in [READY](../READY.md)'s Next ten.

*Game `photo-safari` · school only · a third Field notes case, taken from [level 16's *Left for later*](photo-safari-field-notes.md#left-for-later) ("a mirrored case where the bee is right") and placed by [level 17's *Left for later*](photo-safari-field-notes-2.md#left-for-later): further cases "join `FIELD_CASES` and the level-17 draw rather than take a new level, unless it needs a new interaction". It needs none, so **no new level ID**: levels 16 and 17 keep their IDs, bands, plans and how-to card, and only level 17's case draw gains a third case. Same packet and sources as [level 16](photo-safari-field-notes.md) (the life-science study's slice 3, the ecosystems study's F6); no new source was opened and nothing waits on the developer. Everything levels 16 and 17 state and this page does not change stays as they state it.*

**Fun action and purpose.** The same meadow, longbell pods, bee, butterfly, notebook, camera and three claim cards, and the same spoken premise as level 16 (only one friend went into a longbell today; pollen stays on a friend all day). This time the **bee** went in: its close-up shows purple pollen on its back, and the butterfly's close-up shows only yellow pollen. She says *Can't tell* for the two given photos, finds a deciding photo, and taps the bee card. Learning goal, added to levels 16–17: **the answer comes from the photo, not from last time.** At level 16 the butterfly is always right, so a child who has played it can tap the butterfly from memory; at level 17 the premise she hears no longer tells her which way a decidable case goes, so she has to read the close-up. It also corrects a picture level 16 could leave, that tube flowers are for butterflies: many real bees crawl right into tube flowers (level 17's content review already says so).

## Overlap and identity

Level 16's [overlap table](photo-safari-field-notes.md#overlap-and-identity) holds. Relative to levels 16 and 17: 16 decides for the butterfly, 17's `both` case never decides, and this case decides for the bee with the same two kinds of evidence (a close-up with purple pollen, a close-up with none). Trackway Tales 3 draws its cases so no card is always right; this gives Photo Safari's top level the same property for the two idea cards, as 17 already gave it for the magnifier. **Identity: a third entry in the Field notes case pool, drawn at level 17**, never a new level or registration.

## The case and its evidence table

Case id **`bee-right`**. The premise is level 16's `fieldnotes.ask`, word for word, so hearing it never tells `pollen` from `bee-right`. Plants, visitors and the explanations **B** "the bee brought it" and **F** "the butterfly brought it" are level 16's. **B is true.**

| Photo | What it shows | Fits B | Fits F | Informative |
| --- | --- | --- | --- | --- |
| G1 (given) | The bee on a sunplate, yellow pollen on its legs | yes | yes | no |
| G2 (given) | The butterfly on a sunplate, sipping | yes | yes | no |
| S, the sunplate up close | Yellow pollen on the flower | yes | yes | no |
| P, the longbell pods up close | The new seed pods | yes | yes | no |
| E, the bee up close | Yellow pollen **and purple pollen** on its back (level 17's drawing) | yes | **no** (the bee went into a longbell, and only one friend did) | yes |
| Y, the butterfly up close | **Only yellow pollen** on its head, no purple | yes | **no** (pollen stays on, so it never went into a longbell) | yes |

It is level 16's table with B and F swapped in the two close-up rows. **What still fits** after any set of photos is {B, F} for sets of S and P only, and {B} for any set holding E or Y; no set is empty, and two different photos decide it, as at level 16.

## The model (`logic.ts`)

Additions to the Field notes code; level 16's rounds, and every `pollen` and `both` round, behave as now.

- **`FieldCaseId`** gains `'bee-right'`, and `FIELD_CASES['bee-right']` is the table above: `given: ['g1', 'g2']`, `truth: 'bee'`, `beePurple: true`, `ask: 'fieldnotes.ask'`.
- **`FieldCase` gains `butterflyPurple: boolean`**: `true` for `pollen` and `both` (their butterfly carries purple pollen, unchanged), `false` for `bee-right`.
- **The case draw (`fieldCaseFor`)**: level 16 stays `pollen`. Level 17 keeps its first draw, `rng.chance(0.5)` for `both`, and only when that draw says no, a second `rng.chance(0.5)` picks `bee-right` over `pollen`. So a level-17 round is `both` half the time and `pollen` or `bee-right` a quarter each: *Can't tell* is the finish in half the rounds as now, and in the decidable half neither idea card is always right. A seed that drew `both` still does; a seed that drew `pollen` may now draw `bee-right`, so a fixed-seed level-17 test or browser case that needs `pollen` picks its seed again.
- **No new accounting.** `claim`, `shoot`, `stillFits`, `decidingPhoto`, `requestHint` and the two-miss glow already read the case (`fc.truth`, `fc.fits`), so `bee-right` plays through them unchanged: an idea card while both fit is the free "might" line, *Can't tell* in `first` moves to `hunt`, *Can't tell* or the butterfly card after a deciding photo is one miss with that photo, and the second miss glows the bee card and counts one hint.
- **Hint target (`hintAction`)**: unchanged. In a decidable case it is the bee close-up until a photo decides, then the `truth` card; the bee close-up is informative in both `pollen` and `bee-right`, so it is the right first look in each.
- **Ghost finger (`fieldBotMove`)**: unchanged: the magnifier, the sunplate, the bee close-up, then the bee card.

### Rule tests

In `field.test.ts`, beside the existing ones:

1. **The `bee-right` table:** exactly E and Y are informative, and `stillFits` of every subset of {S, P, E, Y} with G1 and G2 is {B, F}, or {B} exactly when it holds E or Y.
2. **The mirror:** for every photo, `bee-right`'s fits are `pollen`'s with bee and butterfly swapped; `pollen` and `both` data are unchanged, and `butterflyPurple` is true for both.
3. **Claims:** in `bee-right` after E or Y, the bee card finishes (`yes`, `by` the first deciding page), and the butterfly card and *Can't tell* each add one miss and never finish; before a deciding photo every claim is free; *Can't tell* after all four photos is a miss, never the `both` finish.
4. Following `hintAction` from any reachable `bee-right` state finishes with no miss; `fieldBotMove` finishes a fresh round in four moves.
5. **The draw:** `fieldCaseFor(16, rng)` is `pollen` for every seed; over seeds 1–400, `fieldCaseFor(17, rng)` gives `both` 160–240 times and `pollen` and `bee-right` each 70–130 times; every seed that drew `both` before this change still draws `both` (compare against the first `chance(0.5)` alone).
6. Every line a `bee-right` round can say exists in `voice.ts`.

## A round, step by step (level 17 drawing `bee-right`)

1. Level 16's opening: the premise (`fieldnotes.ask`), the two given pages (`fieldnotes.given`), "Can we tell yet?".
2. **Can't tell** in `first`: level 17's neutral `fieldnotes.look`, as for every level-17 round.
3. **Photos:** the bee close-up reads the new `fieldnotes.photo.bee.purple` (level 17's `fieldnotes.photo.bee.both` says "too", which is wrong here); the butterfly close-up reads the new `fieldnotes.photo.butterfly.yellow`; the sunplate and pods read level 16's lines.
4. **An idea card before a deciding photo:** level 16's free "might" line.
5. **A miss:** the deciding page pulses with level 16's boing. The butterfly card says `fieldnotes.not.butterfly` when the butterfly close-up is in the notebook, else `fieldnotes.not.butterfly.only` (the bee close-up decided it); *Can't tell* says level 16's `fieldnotes.not.cant`.
6. **The bee card after a deciding photo:** the deciding page pulses, `fieldnotes.yes.bee`, then `ctx.finish({ misses, hints })`.

Help lines are level 16's (`fieldnotes.hint.cant`, `fieldnotes.hint.photo` "Look at the bee up close.", `fieldnotes.hint.claim` "Look at your new photo. Who has purple pollen?"); each is true in this case.

## Screen, controls and art

- **Layout and input:** unchanged (`fieldLayout`, `onTap`, glows and tweens).
- **Art:** the bee uses level 17's purple-pollen drawing (`beePurple`). The butterfly, in the meadow and in its 2× close-up (they share the drawing), takes `butterflyPurple`: when false, its head dots are drawn in the sunplate's `sunPollen` yellow instead of `purple.fill`, the same `pollen()` call in another colour. Nothing is imported and no other drawing changes.

## Ghost finger, how-to card and voice

- **Ghost finger:** as above; `autotouch()` at 17 plays whichever case the round drew.
- **How-to card:** unchanged. Level 16–17's steps and level 17's note ("Sometimes every photo still can't tell…") hold for this case.
- **Co-play and off-screen:** level 16's.

### Voice

New lines in `src/games/photo-safari/voice.ts` under the existing **`fieldnotes.*`** prefix (device speech, like levels 16 and 17; slot them the way the build-time clip test asks, and add a voice-clip READY line if the prefix is ever rendered), then `node scripts/content-barrels.mjs`. Add them to a `FIELD_BEE_LINES` list beside `FIELD_BOTH_LINES`.

| ID | Line |
| --- | --- |
| `fieldnotes.photo.bee.purple` | The bee has purple pollen on its back! It went into a longbell. |
| `fieldnotes.photo.butterfly.yellow` | The butterfly has only yellow pollen. No purple. |
| `fieldnotes.not.butterfly` | The butterfly has no purple pollen, so it never went into a longbell. |
| `fieldnotes.not.butterfly.only` | The bee went into a longbell, and only one friend did. So it wasn't the butterfly. |
| `fieldnotes.yes.bee` | Yes! The purple pollen tells us. In this meadow, the bee brought the longbell pollen. It crawled right inside. |

Reused unchanged: `fieldnotes.ask`, `.given`, `.tell`, `.first`, `.look`, `.still`, `.might.bee`, `.might.butterfly`, `.photo.sunplate`, `.photo.pods`, `.not.cant`, `.hint.cant`, `.hint.photo`, `.hint.claim`. Every line is under the 180-character caption limit. `field.ts` picks the photo, miss and finish lines from the case (`fc.truth`, `fc.beePurple`, `fc.butterflyPurple`, the deciding page) rather than from the level, so no line names the wrong friend.

## Content review

Reviewed by the assistant on the same delegation as levels 16 and 17, in the same terms.

- **Said, as this meadow's story:** a bee can crawl into a tube flower and come out dusted with its pollen; carried pollen shows which flowers a visitor touched. Both are true of many real bees and tube flowers (bumblebees in foxgloves are the familiar case) and neither is stated as universal.
- **What this case balances:** level 16's finish line says the butterfly's long tongue reaches inside; a child who plays only level 16 might conclude that only butterflies use tube flowers. This case says a bee went in, and level 17's `both` case says both can.
- **Fictional on purpose:** as levels 16 and 17 (the plants, pollen colours as markers, "pollen stays on a friend all day", "only one friend went into a longbell today"). The finish names only who brought the pollen in this meadow, never which visitor is the better pollinator.
- **Not said:** any species name, that pollen is food, or that flowers choose visitors. Nothing invites touching insects; level 16's off-screen line stands.

## Left for later

Drawing `bee-right` at level 16 too (so the butterfly is not always right there), more than two visitors, and a grown-up placement stay separate proposals. Level 16 stays the one fixed case on purpose for now: it is the first Field notes round a child meets, and its `fieldnotes.cant` line promises that a photo will decide.

## Build checks

**Tier: new levels on an existing interaction** (case data, one art flag, a two-step draw, new lines): `npm run typecheck`, `npx vitest run src/games/photo-safari src/content/barrels.test.ts src/content/game-docs.test.ts` plus the how-to and clip tests; one filtered browser play of level 17 on a seed that draws `bee-right` (`BROWSER_SUITE=batch BATCH_ONLY=safari SAFARI_LEVELS=17`, extended: the magnifier, the butterfly close-up, the butterfly card as one miss, the bee card to finish), with the suite's existing `both` play re-seeded if its seed moved; `BROWSER_SUITE=fingerdemo FINGER_ONLY=photo-safari FINGER_LEVELS=17`. A phone screenshot of the butterfly's yellow-pollen close-up in the notebook. `npm run build` because the voice barrel is shared.

**Expected files:** `src/games/photo-safari/{logic.ts, field.ts, field.test.ts, voice.ts}`, the regenerated content barrels, the Photo Safari case in `scripts/browser/suites/batch.mjs`; at closeout `docs/games/photo-safari.md` (`npm run game-docs`), this page's status line, levels 16–17's *Left for later* links, the dive's build slices and a verification entry.
