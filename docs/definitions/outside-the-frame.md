# Photo Safari level 19: Outside the frame (definition)

**Built:** school level 19 (PR #2664). For level 20, read [*Pasted in*](pasted-in.md).

The shipped photos use the pond for both place claims so only the widened view reveals whether it is shared. The 190 × 255 crop fits the frozen action poses.

*Game `photo-safari` · school only (about 6–8) · the first half of the [media-literacy study's ML5](../deep-dives/subjects/media-literacy.md#candidates-and-recommended-order) hand-off ("a friend holds up a cropped photo and says 'Duck is all alone!'; she widens it and judges with the thumbs, as level 9 does"). The second half, *Pasted in*, is a separate definition in [READY](../READY.md) and takes the next free ID (20).*

**Fun action and purpose.** A visiting friend runs up with a photo from their walk in the meadow and holds it out: it shows only the duck in the pond. "The duck is all alone in the pond!" She taps the photo and it opens out to the whole picture. Sometimes another friend was paddling right beside the duck, just outside the edge; sometimes the duck really was alone. She judges the friend's words with level 9's thumbs. The purpose is the study's framing lesson (NAMLE's *techniques* strand, the [hand-frame](../deep-dives/subjects/media-literacy.md#candidates-and-recommended-order) co-play idea in game form): **what a photo leaves out can change what is true, so look at more before you decide.** The friend is not lying on purpose and is never called a liar; the photo simply showed too little.

## Overlap and identity

Checked against `origin/main` at `57faacb2c` (`logic.ts`, `game.ts`, `howto.ts`, `voice.ts`, the game page, the media-literacy study and the Photo Safari dive).

- **Level 9, *Is it true?*** owns "check a claim against a photo you took". Level 19 keeps its thumbs, its judgement accounting and its lines for the result, but the claim is about **what the photo leaves out**, and she widens a photo she did not take instead of photographing the meadow. Same act (judge a claim against evidence), new evidence step, so it is a level here, not a new game, as the study says.
- **Level 8, *What changed?*** owns comparing two moments; **Notice Board 4** owns comparing a poster with the real thing. Level 19 compares a part with the whole of one picture.
- **ML4, the hand-frame co-play role** (built as Notice Board's `coplayHint`) is the off-screen form of the same idea; this level adds no co-play line of its own.
- **Field notes (16–17)** own *Can't tell*. Level 19 always resolves: the whole photo settles every claim, so there is no third answer.

## Bands and level ID

The next free ID is **19**: levels 1–17 are built and Night Safari holds 18 (defined, build queued). Level 19 is **school only**, because younger players never hear a false claim (the dive's decision 3), and it is appended at the end of the school order, after the Field notes cases, because it asks for the most: a claim, a hidden part and a judgement.

| Band | Range after this level |
| --- | --- |
| school | `{ min: 4, max: 19, order: [4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16, 17, 19] }` |
| lap, toddler, preschool, pre-K | unchanged (Night Safari's orders; 19 is never listed) |

A band with an `order` plays only the IDs it lists (`levelsInOrder` in `src/progress/difficulty.ts`), so raising school's `max` to 19 does not put Night Safari (18) into school. Build it **after** Night Safari so 18 is taken first; if it must land first, it still takes 19 and leaves 18 to Night Safari, never renumbering.

## The model (`logic.ts`)

- `FRAME_LEVEL = 19`, a plan `{ mode: 'frame', photos: 4, animals: 3, name: 'Outside the frame: open the friend's photo to see all of it, then thumbs up or down: is what they said still true?' }`.
- `type FrameClaim = 'alone' | 'only'`:
  - **alone** (a place claim): "the duck is all alone in the pond" (`the {animal} is all alone {PLACE_WORDS[spot]}`). True when no other friend in the photo is at the target's place.
  - **only** (a doing claim): "the cat is the only one dancing" (`the {animal} is the only one {action}`). True when no other friend in the photo is doing the target's action.
- `frameRounds(rng): FrameRound[]` returns four rounds. Rounds 1–2 use one claim kind and rounds 3–4 the other (which kind comes first is seeded); within each pair one claim is true and one is false, in a seeded order. So every level has exactly **two true and two false** claims, as level 9 does (`claimTruths`), and thumbs-down is never always right.
- A round is three friends (three different animals, so "the bear" names one friend) with places and actions:
  - **alone, true:** the target is in the pond and the other two friends are at two different places.
  - **alone, false:** the target and one **peer** share the target's pond; the third friend is at another place. The peer does a different action from the target, so the only difference the whole photo shows is *who else is there*.
  - **only, true:** three different places and three different actions.
  - **only, false:** three different places; exactly one other friend does the target's action. The target's action is never swimming (it would force a shared pond), so it is picked from `actionsAt('tree')`.
- **The cropped photo** always shows exactly the target and its place, nothing else, in every round, true or false. So the crop alone never decides: every claim is consistent with what the crop shows.

### The photo's layout (fixed, not the screen)

The friend's photo is drawn off screen at a fixed size, **640 × 400**, so the crop is the same on every phone and both orientations (level 8's whole-meadow photo is laid out from `view` and would crop differently on a 390-wide phone).

- Three **slots** at x = 0.17, 0.5 and 0.83 of the width (109, 320, 531; 211 apart), feet on a ground line at 0.75 of the height. Every friend stands in a slot.
- Places are drawn under the slots. A place with one friend is drawn under its slot; a **shared place spans two adjacent slots** (a pond wide enough for two swimmers), so both friends are visibly *in the pond*.
- The friends are the game's `Critter` art at `SCALE`, in their actions (frozen pose; no animation in a photo).
- **The crop** is a 190 × 255 window centred horizontally on the target's slot. Its texture is the same photo with a mask, not a separate drawing, so widening shows the very same picture growing.

### Rule tests

- Every level has four rounds; rounds 1–2 share a claim kind and 3–4 have the other; each pair holds one true and one false claim; two true and two false in all.
- Each round's three animals are different; the claim names the target's animal.
- `alone` rounds: the claim is true exactly when no other friend shares the target's place; a false one has exactly one peer, doing a different action.
- `only` rounds: the claim is true exactly when no other friend does the target's action; a false one has exactly one other, at a different place; no target swims.
- The crop never decides: in every round the target stands at the place the claim names (alone rounds) or does the action it names (only rounds), so the cropped part of the claim is always true.
- **No other friend's body falls inside the crop**: for every slot pair, the distance between slots (211) is at least half the crop width (95) plus the widest friend's half-width at `SCALE` (`FRAME_BODY_HALF = 95`; the browser test measures the frozen poses and fails if one exceeds 95).
- `LEVELS.school` matches the table above; `planFor(19)` is the frame plan; levels 1–18 plan as before (same seeds, same scenes).

## A round, step by step

1. The meadow is empty of friends (they are out of the picture, on the friend's walk); the visitor (level 14's visiting-friend art) stands right of centre holding the **cropped photo** out, big: about 250 × 300 on screen, upright and sideways, so the whole card is one target well over 100 units.
2. The visitor says the claim and the pet asks her to look (`frame.claim`, below). Caption the same.
3. **She taps the photo.** the shutter sound, and the crop's mask and the card grow together until the whole 640 × 400 photo shows, fitted to the width less 20 on each side (about 350 wide on a 390 phone, so each friend is about 55 px tall), centred in the upper half. The target stays where it was at the start of the tween and slides with the picture, so she sees it is the same photo. Taps elsewhere before widening do nothing; **widening is never a miss** and never counts.
4. The thumbs appear only now (level 9's two buttons, 150 × 120, bottom centre) and the pet asks `frame.judge`.
5. She judges:
   - **Right, false claim:** sparkle; `frame.left-out` names the friend the crop left out ("The photo left out the bear. The bear is in the pond too!" or "…The dog is dancing too!"); the peer or the other doer pulses once.
   - **Right, true claim:** sparkle; `frame.still-true` ("Yes! Even the whole photo shows it: the duck is all alone in the pond.").
   - Then the whole photo flies to the album as a polaroid (level 9's `toAlbum`), and the next round's visitor photo arrives while the line plays (the U7 rule: a judgement carries over the next scene; the last one is heard out).
6. After four photos: `safari.done` and the album, as other levels finish.

## Misses and hints

- A **wrong thumb** is a miss, as level 9: boing, the whole photo pulses, and `frame.look` says what it shows about the claim ("Look at the whole photo. The bear is in the pond too." for a false claim; "Look at the whole photo. Nobody else is in the pond." for a true one). Never "wrong" or "silly".
- After **two wrong thumbs** in a round the right thumb glows (one hint), level 9's rule and accounting.
- Widening, and taps on the meadow or the visitor, are never misses.
- Nothing is filed in the journal: the photos are the friend's, and she took no photo of an action (the journal files actions only from her own successful photos).

## Screen and controls

- **Upright (the phone):** the held crop centred at 40% of the height; after widening, the whole photo in the upper half and the thumbs at the bottom as level 9 places them (`v.h - 72`); the album strip unchanged; the pet's bottom-left corner kept clear.
- **Sideways:** the crop held left of centre, the visitor right; the whole photo fitted to 60% of the width; thumbs as on level 9.
- Reduced motion: the widen is a 0.2 s crossfade from crop to whole photo instead of the growing mask.
- The photo's texture and its mask are owned by the round and freed with the album sprites on destroy, as slice 1 made level 9's photos.

## Ghost finger, how-to card and voice

- **Ghost finger:** `autotouch()` taps the held photo, waits for the thumbs, then taps the right thumb. A test asserts the bot's thumb matches the round's truth.
- **How-to card:** one level-scoped step, short because `howto.test.ts` caps a level's card in characters (if the card is over with it, shorten this step, not another level's): `{ from: 19, to: 19, text: "A friend's photo shows only part of the meadow. Tap it to see all of it, then thumbs up if what they said is still true." }`
- **Voice:** a new prefix `frame.*` in `voice.ts`, **device speech only** (the prefix is not in `PREFIXES` in `scripts/voice-clips/clips.mjs`, as Field notes' `fieldnotes.*`), so no clips are rendered and no build session needs Kokoro. Then `node scripts/content-barrels.mjs`.

| Line id | Text |
| --- | --- |
| `frame.claim` | `Look at my photo: {claim}! Tap the photo to see all of it.` |
| `frame.judge` | `Now you can see the whole photo. Is it true that {claim}? Thumbs up for true, thumbs down for not true.` |
| `frame.left-out` | `Right! The photo left out the {other}. {shows}!` |
| `frame.still-true` | `Yes! Even the whole photo shows it: {claim}.` |
| `frame.look` | `Look at the whole photo. {shows}.` |

`{shows}` is "the bear is in the pond too" (alone, false), "the dog is dancing too" (only, false), "nobody else is in the pond" (alone, true) or "nobody else is dancing" (only, true), from one `frameShows(round)` function in `logic.ts` with a test for each case. The level's name in the parent pages comes from the plan's `name`.

## Content review

The framing lesson is the study's (NAMLE's *techniques* key question, "what is left out?", cited there and not reopened this session). No real photographs, no real people or media, no claim that the child learns to "spot fake news"; the friend is mistaken, never deceitful. Every place word and action is one the game already speaks and draws.

## Left for later

- [*Pasted in*](pasted-in.md) (ML5's second half), defined 2026-12-02 as level 20.
- A round where widening reveals the *place* is different (a "pond" that is a puddle by the road): needs new backdrop art and a different kind of claim; not now.
- A spoken off-screen line (frame a toy with your hands, say what you see, lift your hands) is ML4's, already built.

## Build checks

New level on an existing interaction (the thumbs) plus one new step (the widen): typecheck, the rule tests above (the existing Photo Safari tests unchanged), one filtered browser play of 19 upright on a touch phone with one wrong thumb and one hint, `fingerdemo` at 19, and a 390 × 844 phone screenshot of a held crop and of a widened photo.
