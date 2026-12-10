# Moon Window, levels 7–8: Notes and the model (definition)

Defined 2026-11-30 as slice 5 of the [space study](../deep-dives/subjects/space.md#build-slices-in-order), from its [first game's ladder](../deep-dives/subjects/space.md#a-first-games-ladder-moon-window) (the study's levels 6 *Mend the model* and 7 *What could it be?*). It follows the [levels 5–6 definition](moon-window-linked-views.md) and reuses its model, orbit picture and window. The same slice's chart-alignment test is [Observatory Files](observatory-files.md). Built 2026-11-30 ([PR #2584](https://github.com/rjdunlap/neo/pull/2584)).

**IDs.** The study numbered these 6 and 7. Level 4 is lap's *Big window* and the linked views took 5 and 6, so these take the next free IDs, **7** and **8**. No saved level or pin moves. The astronomy study's eclipse levels, written as "Moon Window 8–9" when the space ladder stopped at 7, become **9–10** ([astronomy study](../deep-dives/subjects/astronomy.md#deeper-models-what-each-extension-must-state), updated in the same change).

**Fun action and purpose.** Level 7: three Moons on the model's path each have a note saying how much of the Moon was lit; one Moon is in the wrong place, and she moves Moons until the model agrees with every note. Level 8: one note fits two places on the path; she says where the Moon could have been, says "can't tell yet" while two places still fit, opens the note that tells them apart, and then names the place. The learning purpose is **repairing a model so it agrees with the evidence** (level 7) and **keeping two explanations until an observation rules one out** (level 8), after the system-and-observer models of [MS-ESS1-1](https://www.nextgenscience.org/pe/ms-ess1-1-earths-place-universe) and the space study's [ladder](../deep-dives/subjects/space.md#proposed-levels-and-bands). A right answer proves it in this toy only, not that she understands phases.

## The note: an amount with no side

The evidence at both levels is a **note**: a rounded upright jar filled with moonlight from the bottom to the lit amount, with five soft marks (none, a little, half, most, all). It records only how much of the Moon was lit, never which side. This is what makes the levels honest:

- The window draws a Moon with the convention of levels 1–6: lit on the right as it fills, which is how it looks from the Northern Hemisphere. A note drawn as a Moon would show a side, so half-lit evidence would fit only one quarter place and "both still fit" would be false for anyone reading the side.
- A side-free note fits both mirror places (`k` and `8 − k`) equally. At level 7 both are right repairs, and at level 8 the two places are a real ambiguity.
- Touching a note says it: "This note says half of it was lit." The amounts reuse `AMOUNT_WORDS` (no light, a little light, half, most, all). Reading is never needed.

**Amending the levels 5–6 rule.** The [linked-views definition](moon-window-linked-views.md#later) held an eight-place board back until a level names its observer's hemisphere. That rule protected choices that hinged on the side: with picture targets, a mirror place would have looked wrong and been right, or been right and looked wrong. At levels 7–8 every judgment compares a place's lit amount with a side-free note, so both mirror places are right. All eight places on the path are therefore open at these levels. No level asks which side is lit; the how-to note about the south (levels 5–6) carries on.

## The model (`logic.ts`)

Unchanged: stops `k = 0..7`, `lit(k)`, `amountOf(k)`, `later(k)`, `moonShape`, `orbitPoint`, `mirrorOf`, `differsEnough`. The amounts by stop are 0 none, 1 slice, 2 half, 3 most, 4 full, 5 most, 6 half, 7 slice. Added: `fits(k, note) = amountOf(k) === note`, and `before(k) = (k + 7) % 8` beside `later`.

## Level 7, *Mend the model*

**What she sees.** The orbit picture of level 6 (Earth in the middle, sunlight from the right, the dashed path with all eight places as pale rings) with **three Moons** on it, each wearing a coloured tag that also has a shape: a red circle, a blue square and a yellow triangle. Below: the window and **three notes** in a row, each with the matching tag. Each Moon and its note are one separate snapshot. They are not in time order and the round never says they are.

**What she does.**

- Tapping a Moon or its note **selects** that pair: the Moon lifts, its note glows, the window shows the view from that place, and the pet says "From here it has {has}. The note says {note}." Free.
- With a Moon selected, tapping an empty place glides it forward along the path (counterclockwise, as at level 6) to that place, the window following. Free, any number of times, any Moon.
- **Check** (a tick over the three notes) asks whether the model agrees with every note.

**Rules.**

- A board has three Moons at three different places. Two agree with their notes. One, the **odd Moon**, does not, and its note differs from its place's lit amount by at least 0.3 (`differsEnough`), so the disagreement can be seen in the window.
- The odd Moon's note is never *none* ("make no Moon" is not asked, as at level 6).
- At least one empty place fits the odd Moon's note, so a one-move repair always exists.
- **Accepted:** every arrangement in which each Moon's place fits its note. Moving a Moon that already agreed to its own mirror place is still right. The checker is `agrees(places, notes)`; it never compares with an answer key.
- Two boards make a round. The two odd notes differ, and the odd Moon's tag is not the same on both.
- **The first round is authored.** Board 1: red at 1 (note slice), blue at 3 (note most), yellow at 4 with note half. Board 2: red at 2 (note half), blue at 6 with note full, yellow at 5 (note most).
- `hintFor(board)` returns the odd Moon and the lowest-numbered empty place that fits its note.

**Every accepted answer for the authored boards** (places in red, blue, yellow order):

| Board | One-move repairs | All accepted arrangements |
| --- | --- | --- |
| 1 | yellow to 2 or to 6 | (1,3,2) (1,3,6) (1,5,2) (1,5,6) (7,3,2) (7,3,6) (7,5,2) (7,5,6): 8 |
| 2 | blue to 4 (the only full place) | (2,4,3) (2,4,5) (6,4,3) (6,4,5): 4 |

**Free and never a miss.** Selecting, moving any Moon anywhere, touching a note, touching the Earth or sunlight (level 6's "The Sun lights half of the Moon all the time.").

**A miss** is Check while some Moon disagrees with its note. The first disagreeing pair (tag order) is selected, its note and the window glow together, and the pet says "The {tag} Moon has {has} from here. Its note says {note}." One miss per distinct arrangement; Check again unchanged is ignored. After two misses on a board the odd Moon and one place that fits its note glow, which counts **one hint**: there are several empty places, so unlike levels 5–6 this glow is real help. Show a hint before that does the same and counts one hint. At most one hint per board.

**Finish.** After the second board agrees, the three notes light one by one with their Moons and `ctx.finish({ misses, hints })`.

## Level 8, *What could it be?*

**What she sees.** The orbit picture with all eight places and small arrows along the path showing the way the Moon goes. Below: the window, the **first note**, two **claim cards** (a tick for "here", a magnifier with a question mark for *Can't tell*) and, from the second step, two sealed **envelopes**.

**What she does.** This reuses the claim and accounting rule of [Trackway Tales 3](trackway-tales.md) and [Photo Safari Field notes](photo-safari-field-notes.md#misses-and-hints): checking an explanation that fits while another also fits is free; claiming against the evidence is a miss.

1. **First** (`step: 'first'`). "Where could the Moon have been when we made this note?" Tapping a place **tries** it: the window shows the view from there and the pet says "This one fits." or "Not this one." A place that fits keeps a pebble. Trying is free and never a miss.
2. **Claims.** With a place tried, the tick claims "it was here"; the magnifier claims *Can't tell*.
   - While two places fit, *Can't tell* is **right**: "Right! Two places fit this note. Which note could tell them apart?" The envelopes appear (`step: 'hunt'`).
   - While two places fit, the tick on one of them is **free**: "It might have been here. It might have been there too. Can we tell yet?" It is neither a miss nor a finish.
   - The tick on a place that does not fit the note is **one miss**.
3. **Hunt.** Two envelopes, each touched first to hear what is inside: **"Another note from the same time"** and **"A note from some days before"** (or **"some days after"**). Opening either is free. The same-time note shows the same amount: "Half again. Both places still fit." The other note decides. Once it is open, trying a place also shows a small second window with the view one place behind it (`before(k)`) or ahead (`later(k)`), next to that note.
4. **Decided.** After the deciding note is open, the tick on the one place that fits both notes **finishes the case**. The tick on the other place is **one miss**, with the reason ("Some days before, this place had most. The note says a little."). *Can't tell* is also **one miss** ("This note tells us."). Before it is open, *Can't tell* stays right and free ("Still can't tell").

**Rules.**

- A case is a first note `n` in {slice, half, most}, so exactly two places fit (`k` and `8 − k`; 1 and 7, 2 and 6, 3 and 5), a direction (before or after) and the true place.
- The deciding note is the true place's neighbour in that direction, and it is never *none*. That drops slice-before with truth 1 and slice-after with truth 7. Ten cases remain.
- Two cases make a round, with different first notes.
- **The first round is authored.** Case 1: half, truth 2, envelopes "same time" and "some days before" (a little light). Case 2: most, truth 5, envelopes "same time" and "some days after" (half).
- `hintAction(state)`: the magnifier in `first`; the deciding envelope in `hunt` until it is open; then the true place and the tick.

**Every accepted answer.** The candidate set after each clue:

| First note | Fits | Deciding note: before | Deciding note: after |
| --- | --- | --- | --- |
| a little (slice) | 1, 7 | truth 7 only: 6 has half (truth 1 would need *none*, dropped) | truth 1 only: 2 has half (truth 7 would need *none*, dropped) |
| half | 2, 6 | 1 has a little, 5 has most | 3 has most, 7 has a little |
| most | 3, 5 | 2 has half, 4 has all | 4 has all, 6 has half |

After the first note, two places survive and *Can't tell* is the only right claim. The same-time note leaves both. The deciding note leaves exactly one, because the two neighbours always differ by at least 0.3.

**Hints.** After two misses in a case, the hint target glows: one hint. Show a hint before that glows the target and counts one hint. At most one hint per case, none while a glow is up. Adaptation is the shell's rule: a first-try round is smooth, and the level can be missed, so a step up means something.

**Finish.** After case 2, the true places from both cases light with their notes and `ctx.finish({ misses, hints })`.

## Words

New prefixes `moonwindow7.` and `moonwindow8.`. **Keep them out of `PREFIXES`** in `scripts/voice-clips/clips.mjs`, so device speech carries them and CI's clip test needs no rendering in the build slice. Two builds were held on 2026-11-30 because their new lines fell under rendered prefixes. (Built note, 2026-12-10: once the levels shipped, these prefixes joined `PREFIXES` and their slot-free lines were rendered as clips.)

- `moonwindow7.instruct` ("Move the Moons until every note agrees."), `moonwindow7.select` ("From here it has {has}. The note says {note}."), `moonwindow7.miss` ("The {tag} Moon has {has} from here. Its note says {note}."), `moonwindow7.right` ("Now the model agrees with every note!"), `moonwindow7.done`.
- `moonwindow8.instruct` ("Where could the Moon have been when we made this note?"), `moonwindow8.fits` / `moonwindow8.not` ("This one fits." / "Not this one."), `moonwindow8.canttell` ("Right! Two places fit this note. Which note could tell them apart?"), `moonwindow8.might`, `moonwindow8.still` ("Still can't tell."), `moonwindow8.same` ("{note} again. Both places still fit."), `moonwindow8.envelope.same`, `moonwindow8.envelope.before`, `moonwindow8.envelope.after`, `moonwindow8.miss.place` ("Some days {when}, this place had {has}. The note says {note}."), `moonwindow8.miss.canttell` ("This note tells us."), `moonwindow8.right`, `moonwindow8.done`.
- Notes say `moonwindow7.note` ("This note says {amount}."), used at both levels so it stays outside the rendered `moonwindow` prefix. Tag words: red, blue, yellow.

Allowed: Sun, Earth, note, place, fits. Still out: phase, waxing, waning, crescent, gibbous, orbit, because, and anything about the Earth's shadow.

## Bands and levels

| Level | Name | Bands | Round |
| --- | --- | --- | --- |
| 7 | **Mend the model** | school | Two boards |
| 8 | **What could it be?** | school | Two cases |

`LEVELS.school` becomes `{ min: 5, max: 8, order: [5, 6, 7, 8] }`; the other bands are unchanged. The 2026-10-23 decision puts the older Moon Window levels at the top of `school` for ages 9–12, with no middle band.

## Screen

Upright first: the 768 × 1024 design area, then the upright phone view at 390 × 844. `windowLayout(view, level)` grows level 7 and 8 shapes and returns null rather than shrinking.

- **Both levels:** the orbit picture in the top half as at level 6: path radius at least 170, so neighbouring places are 133 apart, and every place's hit box is at least 120. Moons, pebbles and rings sit on those boxes.
- **Level 7 upright:** the window (at least 220) at the left of a row with the three notes (each at least 120 × 170, gaps 16); Check (at least 140) under the notes. 220 + 3 × 120 + 4 × 16 = 644 fits in 768. Sideways: orbit left, window above the notes and Check on the right.
- **Level 8 upright:** the window (at least 220) and the first note (at least 120 × 170) side by side, the second note and its small window beside them once open (small window at least 120); a row below holds the tick and magnifier (at least 140 each); from `hunt`, the two envelopes (at least 160 × 120) take a row between the notes and the claim cards. Sideways: orbit left, the rest stacked right.
- Everything clears the home and help buttons and the guide's corner at the four `lands.test.ts` views and the upright phone view. If a row cannot fit at a size, it wraps; it never shrinks below these sizes.

## Rule tests (`logic.test.ts`)

- **Level 7, over 500 seeds:** three distinct places; exactly one disagreeing pair, with its note at least 0.3 from its place and never *none*; a fitting empty place exists; the two boards' odd notes and odd tags differ. `agrees` accepts exactly the arrangements a brute-force search over all places accepts; the authored boards give the 8 and 4 arrangements above. Moving the odd Moon to `hintFor`'s place agrees.
- **Level 8, all ten cases:** exactly two places fit the first note; the same-time note leaves both; the deciding note leaves exactly the true place; the deciding note is never *none*. Following `hintAction` from any reachable state finishes and never counts a miss.
- **Accounting:** level 7: Check twice on the same disagreeing arrangement is one miss; a second miss starts the glow and counts one hint; a later Show a hint adds nothing. Level 8: *Can't tell* in `first` is free; the tick on a fitting place before the deciding note is free and does not finish; the tick on a non-fitting place, the wrong place after the deciding note, and *Can't tell* after it each count one miss once.
- **Authored rounds** match the stories above. **Layout:** the new shapes at every view, sizes, no overlaps, corners clear.

## Ghost finger, how-to card, registration

- **Ghost finger:** level 7 taps the odd Moon, then a place that fits, then Check. Level 8 tries one fitting place, taps the magnifier, opens the same-time envelope (a note that does not decide), opens the deciding one, tries the true place and taps the tick.
- **How-to card** steps: "Tap a Moon to see it from Earth, then move it until every note agrees, and press the tick" `{ from: 7, to: 7 }`; "Try places on the path. Tap the magnifier while two places still fit" and "Open the note that tells them apart, then tap the tick on the right place" `{ from: 8, to: 8 }`. Notes: "A note says only how much was lit, not which side, so both places with that much light fit" `{ from: 7, to: 8 }`; "Can't tell is a good answer until a note tells them apart" `{ from: 8, to: 8 }`.
- **Descriptions:** level 7 "Mend the model: move the Moons until every note about how much was lit agrees, two boards"; level 8 "What could it be?: say can't tell while two places fit, then open the note that decides, two cases".
- **Co-play** (school): one person holds the notes and reads them aloud, the other moves the Moons. **Off-screen** stays as levels 1–3.
- **Art:** code-drawn in `art.ts`: the note jar, the three tags, pebbles, envelopes and the claim cards, paper cut-out with crayon outline ([ART-STYLE](../ART-STYLE.md)).

## Check tier

New levels with new interactions (level 7's moving several Moons and Check, level 8's claims and envelopes): typecheck, the rule tests above, one filtered scripted play at level 7 (one wrong Check) and level 8 (*Can't tell*, then a wrong tick after the deciding note), one upright phone screenshot of each, and `fingerdemo` at 7 and 8. `npm run build` only if shared files change (lands and how-to text do not need it).

## Later

The eclipse levels 9–10 are defined ([Eclipses](moon-window-9-10.md), 2026-12-01) from the [astronomy study](../deep-dives/subjects/astronomy.md#deeper-models-what-each-extension-must-state). A level that asks which side is lit still waits for a level that names its observer's hemisphere.
