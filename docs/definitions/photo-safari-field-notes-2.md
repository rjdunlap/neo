# Photo Safari level 17: Field notes, both went in (definition)

**Status:** defined 2026-11-29; **built 2026-11-29** (level 17 in `logic.ts`, `field.ts`, `voice.ts`; tests in `field.test.ts` and `logic.test.ts`). Nothing further is queued from this definition; later cases join `FIELD_CASES` (see Left for later).

*Game `photo-safari` · school only · the second Field notes case, taken from [level 16's *Left for later*](photo-safari-field-notes.md#left-for-later) ("one where the honest final answer stays *Can't tell*"). Same packet and sources as [level 16](photo-safari-field-notes.md) (the life-science study's slice 3, the ecosystems study's F6); no new source was opened and nothing waits on the developer. Everything level 16 states and this page does not change stays as level 16 states it.*

**Fun action and purpose.** The same meadow, the same longbell with new seed pods, the same bee and butterfly, the same notebook, camera and three claim cards. This time the pet does **not** say that only one friend went into a longbell. She says *Can't tell* for the two given photos, photographs every spot in the meadow, and finds that **both** friends carry purple pollen: both went into a longbell, so either one could have brought the pollen. After every photo the honest answer is still *Can't tell*, and the round finishes when she says so with all four photos taken. Learning goal, added to level 16's: **looking more does not always settle a question; when every observation fits two explanations, "we can't tell" is the finding, not a failure** (the Royal Society of Chemistry observation/inference distinction that level 16 and [Trackway Tales](trackway-tales.md) 3 already cite: when two inferences fit the same observation, keeping both is the answer).

## Overlap and identity

Level 16's [overlap table](photo-safari-field-notes.md#overlap-and-identity) holds for this case. What is new is only relative to level 16: there a photo always decides, here none does. Trackway Tales 3 has a *Can't tell* case (`L3-pause`) beside a case the marks decide (`L3-switch`), so *Can't tell* is never an always-right button there; levels 16 and 17 give Photo Safari the same pair, and level 17's case draw (below) keeps the pair together at the top of the ladder. **Identity: a level of Photo Safari** and a second entry in the Field notes case pool, never a new registration.

## The case and its evidence table

One authored case, said as this meadow's story ("in this meadow").

- **The premise (spoken at the start, `fieldnotes.both.ask`):** "The longbell made seed pods: its pollen helped! In this meadow, pollen stays on a friend all day. Who brought it, the bee or the butterfly?" Level 16's second premise, *only one friend went into a longbell today*, is **not** said. "Pollen stays on" is kept on purpose: it is what makes purple pollen on a friend mean that friend went into a longbell today, so the bee's close-up is evidence for the bee rather than nothing.
- **Two plants, two visitors, two explanations:** as level 16 (the sunplate with yellow pollen, the longbell with purple pollen; the bee and the butterfly; **B** "the bee brought it", **F** "the butterfly brought it"). There is no true explanation to find: the case's `truth` is none. The question is which one, and the honest reading is that either could have, or both did; the cards never offer "both", because "can we tell which?" is the question and *Can't tell* answers it.

| Photo | What it shows | Fits B | Fits F | Informative |
| --- | --- | --- | --- | --- |
| G1 (given) | The bee on a sunplate, yellow pollen on its legs | yes | yes | no |
| G2 (given) | The butterfly on a sunplate, sipping | yes | yes | no |
| S, the sunplate up close | Yellow pollen on the flower | yes | yes | no |
| P, the longbell pods up close | The new seed pods | yes | yes | no |
| E, the bee up close | Yellow pollen **and purple pollen** on its back: it went into a longbell too | yes | yes (nothing says only one friend went in) | no |
| Y, the butterfly up close | Purple pollen on its head (level 16's photo) | yes | yes | no |

**What still fits** after any set of photos is {B, F}: no photo is informative, so no subset narrows to one idea and none is empty. The difference from level 16 is two cells: the bee close-up gains purple pollen, and without the one-friend premise the butterfly close-up no longer rules the bee out.

## The model (`logic.ts`)

Additions and one generalization; levels 1–16 keep their behaviour and tests.

- **One case shape, several cases.** Level 16's `FIELD_CASE` becomes one entry of `FIELD_CASES: Record<FieldCaseId, FieldCase>` with `type FieldCaseId = 'pollen' | 'both'` (`pollen` is level 16's case, unchanged) and `interface FieldCase { id; given: PhotoId[]; fits: Record<PhotoId, Idea[]>; truth: Idea | null; beePurple: boolean; ask: VoiceId }`. `informative`, `stillFits` and `decidingPhoto` take the case. `FieldPlay` gains `case: FieldCaseId`; `startField(caseId)` replaces `startField()`. One `shoot`, `claim`, `hintAction`, `requestHint` and `fieldBotMove` serve both cases; no level-17 fork.
- **Plans:** `FIELD_LEVELS = [16, 17]`, and level 17 is `{ mode: 'field', photos: 1, animals: 2, name }` in `PLANS_BY_ID`, the same mode as 16.
- **The case draw (`fieldCaseFor(level, rng)`):** level 16 is always `pollen`. Level 17 draws `both` or `pollen` with equal chance from `ctx.rng`, one draw per round. Why a draw: 17 is the top of school's ladder, two smooth rounds step up and a smooth round never steps down, so a player who reaches 17 stays there. A level that only held `both` would make the magnifier the answer to every round she plays from then on; with the draw, *Can't tell* stays right in one case and wrong at the end of the other, the property Trackway Tales tests. A round at 17 that draws `pollen` uses level 17's neutral first-step line (below), so the line never gives the case away; the spoken premise does differ, and it should: the premise is evidence she reasons from.
- **One general finish rule, added to `claim('cant-tell')`:** in `hunt`, while two ideas still fit, *Can't tell* **finishes** when every shot in `SHOTS` is in the notebook (outcome `{ kind: 'both' }`); before that it is level 16's free `still`. In `pollen` this can never trigger: the bee and butterfly close-ups are both informative, so the case is decided before the fourth shot is taken (rule test 2 proves it). The rule is written once, for every case.
- **Everything else is level 16's accounting:**
  - `claim('cant-tell')` in `first` is right and moves to `hunt` (outcome `cant`), counting nothing.
  - An idea card while both fit is free with the "might" line, in `first` and in `hunt`. In `both` both ideas fit at every step, so **no claim in `both` is ever a miss**, and *Can't tell* is never wrong there.
  - So in a `both` round the glow after two misses can never fire, the only possible hint is a requested one (at most one counted a round), and every round without a requested hint is smooth. That is deliberate: the round's teaching moment is the free "might" line, not a mistake. Misses at level 17 come only from rounds that draw `pollen`, exactly as at level 16.
- **Hint target `hintAction`:** in `first` the magnifier (both cases). In `hunt`, `pollen` keeps level 16's (the bee close-up until a deciding photo, then the butterfly card). In `both`, the first spot not yet photographed, in the order bee, butterfly, sunplate, pods, then the magnifier once all four are in.
- **Ghost finger (`fieldBotMove`):** in `pollen` unchanged. In `both`: the magnifier, then the sunplate, the bee, the butterfly and the pods, then the magnifier again.

### Rule tests

In `field.test.ts`, beside level 16's (which change only to pass `'pollen'`):

1. **The `both` table:** every photo fits both ideas, none is informative, and `stillFits` of every subset of {S, P, E, Y} with G1 and G2 is {B, F}.
2. **The finish rule:** in `both`, *Can't tell* in `hunt` returns `still` with three or fewer shots taken (every subset) and finishes with all four; in `pollen`, every order of shots reaches a deciding photo before the fourth shot, so *Can't tell* after all four is the existing miss and never the `both` finish.
3. In `both`, every idea card in every reachable state returns `might`, never a miss, and never finishes; `misses` stays 0 through any sequence of moves.
4. Following `hintAction` from the start of a `both` round finishes in six moves (the magnifier, four shots, the magnifier) and counts no miss; from any reachable `both` state it finishes in at most one claim plus the shots still missing.
5. `requestHint` in `both` counts one hint at most once a round and nothing while a glow is up; a taken spot's glow clears as level 16's does.
6. `fieldCaseFor(16, rng)` is `pollen` for every seed; `fieldCaseFor(17, rng)` gives both cases across seeds 1–100, each at least 30 times.
7. Level 16's plans, ranges, order and case data are unchanged; levels 1–15 are unchanged except school's `max` and `order`.
8. Every spoken line either case uses at level 17 exists in `voice.ts`.

## Bands and level ID

**17**, school only, appended after 16: school becomes `{ min: 4, max: 17, order: [4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16, 17] }`. No other band changes and no saved level or pin moves. `describeLevel(17)`: "Field notes: sometimes every photo still can't tell".

## A round, step by step (the `both` case)

1. The meadow, plants and visitors as level 16. The notebook holds G1 and G2. The pet says the premise (`ctx.instruct`, `fieldnotes.both.ask`) and reads the two pages (`fieldnotes.given`).
2. The claim cards rise; "Can we tell yet?" The spots are dimmed and a tap says "First: can we tell yet?", free.
3. **Can't tell** in `first`: the soft rise and `fieldnotes.look`, "Right! These photos fit both. Let's take more photos and look." (level 16's `fieldnotes.cant` says "find a photo that tells them apart", which would promise a decision; level 17 uses this neutral line in both cases). The spots brighten with their dashed rings.
4. **Photos:** as level 16. The bee close-up reads `fieldnotes.photo.bee.both`, "The bee has yellow pollen and purple pollen! It went into a longbell too." The butterfly, sunplate and pods read level 16's lines.
5. **An idea card** at any time: level 16's free "might" line (`fieldnotes.might.bee` or `.butterfly`).
6. **Can't tell before all four photos:** `fieldnotes.both.more`, "Still can't tell. Is there a spot we haven't photographed?", free; the untaken spots keep their rings.
7. **Can't tell with all four:** the six pages pulse in turn, then `fieldnotes.both.yes`, "Right! Both friends went into a longbell. Either one could have brought the pollen. We can't tell which, and that's a real answer." and `ctx.finish({ misses, hints })`.

A level-17 round that draws `pollen` plays level 16's steps with the step-3 line swapped for `fieldnotes.look`. One case is one round and one sticker. Nothing is kept or filed.

## Screen, controls and art

- **Layout:** unchanged. Two given pages and four shots make at most six pages, which level 16's strip already fits (one landscape row to x 950 at width 1024; upright two rows of three), and `fieldLayout(view)` takes no level, so `layout.ts` and `upright.test.ts` need no change.
- **Input:** level 16's `onTap` targets, glows and tweens, unchanged.
- **Art:** one change, from the case's `beePurple` flag: the bee (in the meadow and in its 2× close-up, which share the drawing) carries a few purple pollen dots on its back beside its yellow leg pollen. It is the existing bee drawing with an extra `pollen()` call in `purple.fill`, not a second drawing. Nothing is imported.

## Ghost finger, how-to card and voice

- **Ghost finger:** `fieldBotMove` as above; `autotouch()` at 17 plays whichever case the round drew.
- **How-to card:** level 16's step block widens to `from: 16, to: 17`, and one note is added `from: 17, to: 17`: "Sometimes every photo still can't tell: then Can't tell, after looking everywhere, is the answer."
- **Co-play and off-screen:** level 16's (the game's lines are global).

### Voice

New lines in `src/games/photo-safari/voice.ts` under the existing **`fieldnotes.*`** prefix (no rendered clips, so device speech, and the clip test is not touched), then `node scripts/content-barrels.mjs`.

| ID | Line |
| --- | --- |
| `fieldnotes.both.ask` | The longbell made seed pods: its pollen helped! In this meadow, pollen stays on a friend all day. Who brought it, the bee or the butterfly? |
| `fieldnotes.look` | Right! These photos fit both. Let's take more photos and look. |
| `fieldnotes.photo.bee.both` | The bee has yellow pollen and purple pollen! It went into a longbell too. |
| `fieldnotes.both.more` | Still can't tell. Is there a spot we haven't photographed? |
| `fieldnotes.both.yes` | Right! Both friends went into a longbell. Either one could have brought the pollen. We can't tell which, and that's a real answer. |
| `fieldnotes.hint.spot` | Look at a spot we haven't photographed. |
| `fieldnotes.hint.done` | We have every photo. Can we tell? Tap the magnifier. |

Reused unchanged: `fieldnotes.given`, `.tell`, `.first`, `.might.bee`, `.might.butterfly`, `.photo.sunplate`, `.photo.pods`, `.photo.butterfly`, `.hint.cant`, and, for a `pollen` draw at 17, every level-16 line except `fieldnotes.cant`. Every line is under the 180-character caption limit.

## Content review

Reviewed by the assistant on the same delegation as level 16, in the same terms.

- **Said, as this meadow's story:** several visitors can go into the same kind of flower; a bee can crawl into a tube flower as a butterfly reaches into it with its tongue; carried pollen shows which flowers a visitor touched; when evidence fits two explanations, scientists say they cannot tell yet. Each is true of many real flowers and visitors, and none is stated as universal.
- **What this case corrects:** level 16 never said bees cannot visit tube flowers, but a child who plays only level 16 might conclude it. Here the bee goes into the longbell, which is true of many real bees and tube flowers.
- **Fictional on purpose:** the plants, the pollen colours as markers, and the premise that pollen stays on a friend all day (real visitors groom pollen off, so a real dusted visitor is suggestive, not proof). The ending does not claim both friends pollinated the longbell, only that either could have, which is the honest reading of the photos.
- **Not said:** that either visitor is the better pollinator, that pollen is food, that flowers choose visitors, or any species name. Nothing invites touching insects; level 16's off-screen line stands.

## Left for later

A mirrored case where the bee is right (level 16's other *Left for later* item; now [defined](photo-safari-field-notes-3.md) as a third case in this level's draw), more than two visitors, and any case where a claim that fits is still a miss are separate proposals; each would join `FIELD_CASES` and the level-17 draw rather than take a new level, unless it needs a new interaction.

## Build checks

**Tier: new levels on an existing interaction** (level 16's notebook, cards and spots; new case data, one finish rule, one art flag, new lines): `npm run typecheck`, `npx vitest run src/games/photo-safari src/content/barrels.test.ts src/content/game-docs.test.ts` plus the registry, lands and how-to tests; one filtered browser play of level 17 on a seed that draws `both` (`BROWSER_SUITE=batch BATCH_ONLY=safari SAFARI_LEVELS=17`: the magnifier, a free bee claim, the sunplate and bee photos, *Can't tell* again (free), one requested hint, the last two photos, the magnifier to finish), with level 16 unchanged; `BROWSER_SUITE=fingerdemo FINGER_ONLY=photo-safari FINGER_LEVELS=17`. `npm run build` because the voice and how-to barrels are shared.

**Expected files:** `src/games/photo-safari/{logic.ts, field.test.ts, logic.test.ts, field.ts, game.ts, index.ts, voice.ts, howto.ts}`, the regenerated content barrels, the Photo Safari case in `scripts/browser/suites/batch.mjs`; at closeout `docs/games/photo-safari.md` (`npm run game-docs`), this page's status line, the dive's build slices and a verification entry.
