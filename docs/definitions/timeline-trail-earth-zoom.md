# Timeline Trail, level 10: All of Earth's story (definition)

Defined 2026-12-08 from the [Deep Time Window definition](deep-time-window.md#later)'s Later note and the [deep-time study](../deep-dives/subjects/deep-time.md#build-slices-in-order)'s *Deep Time Window* row ("zoom a dated picture strip while an overview stays visible; see why recent history occupies a small part of a much longer scale"). It builds on [Timeline Trail](../games/timeline-trail.md) levels 8 ([The long line](deep-time-window.md)) and 9 ([A second long line](timeline-trail-second-long-line.md)), and reuses their `LongLine` scene. Not built.

**ID.** Timeline Trail's `PLANS` run 1–9 and `LEVELS.school` is `{ min: 2, max: 9 }` on `origin/main` (checked 2026-12-08 in `src/games/timeline-trail/logic.ts`; no open pull request or branch adds a level), so this is level **10**. No saved level or pin moves.

**Fun action and purpose.** The long line now starts where Earth starts: its top (or left) post is a warm paper ball for *Earth begins, about 4,500 million years ago*, its other post is *now*, and big marks stand every 1,000 million years. Two painted cards wait in the tray: a trilobite and level 8's Stegosaurus, each with its dates. Neither card can hang yet, because at this scale each one's place is a sliver. So she picks up a paper **looking frame**, lays it over a stretch of the line, and the line stretches: that stretch now fills the whole line, with new marks every 250 million years, while a thin copy of the whole line stays beside it with the frame drawn on it. The trilobite hangs here. Stegosaurus is still too thin, so she lays a smaller frame over the bottom of this line and it stretches again, into level 8's 200-million-year line, where Stegosaurus hangs. Then the whole thing zooms back out by itself, and both cards shrink to two dots near the *now* end of Earth's line. The learning purpose is **reading a time scale at more than one size**: a number line can be re-scaled to see a part of it, and on Earth's whole line, every animal she has hung sits in the last small part ([MS-ESS1-4](https://www.nextgenscience.org/pe/ms-ess1-4-earths-place-universe)'s dated time scale, for the school top; [4.NBT.A.2](https://www.thecorestandards.org/Math/Content/4/NBT/) for comparing the numbers; [2.MD.B.6](https://www.thecorestandards.org/Math/Content/2/MD/) for numbers as lengths on a line).

## Who owns it: Timeline Trail, not a new game

The study's rule was "use Timeline Trail unless zoom or reframing itself becomes the meaningful action." Here zooming is needed for the first time (no card can hang on Earth's whole line), so the question is real. **Decision: Timeline Trail owns it as level 10.**

- **The counted action is still hanging a card** at its dates, exactly as at levels 8–9. Laying a frame is a look, and the study's [decision 5](../deep-dives/subjects/deep-time.md#decisions-for-the-developer) makes looks free, so the frame is never judged. A game whose only counted act is the host's own would copy its line, drag, pegs, reasons, ropes and finish.
- **One level is not a ladder.** A new registration costs a land slot, an icon, a how-to set and its own adaptive range for a single round. Timeline Trail's school top already holds the scaled lines (8, 9) with the "about 10 and up" note.
- **When to split.** Deep Time Window earns its own registration only if a later definition makes choosing the frame itself the checked act (for example, "frame the stretch where no animals with shells are known yet", judged on Check) with at least two levels of its own. Anything with people still waits for the study's [decision 6](../deep-dives/subjects/deep-time.md#decisions-for-the-developer).

## Dates and where they come from

| Thing | Dates used | First source (opened 2026-12-08) | Second source (opened 2026-12-08) |
| --- | --- | --- | --- |
| Earth begins (top post) | about 4,500 million years ago | [USGS, *Age of the Earth*](https://pubs.usgs.gov/gip/geotime/age.html): an age for the Earth and meteorites of 4.54 billion years, uncertain by under 1 percent | [The Planetary Society, *How old is the Earth?*](https://www.planetary.org/articles/how-old-is-the-earth): "about 4.54 billion years old" |
| Trilobite | 521 to 251 million years ago | [Oxford University Museum of Natural History, *What were trilobites?*](https://oumnh.ox.ac.uk/node/328611): "first appeared around 521 million years ago"; "died out at the end of the Permian, 251 million years ago" | [NHM, *How trilobites conquered prehistoric oceans*](https://www.nhm.ac.uk/discover/how-trilobites-conquered-prehistoric-oceans.html): the first known "from around 520 million years ago", and they "lasted for more than 250 million years" |
| Stegosaurus | 152 to 145 million years ago | level 8's [NHM Dino Directory](deep-time-window.md#the-interval-and-where-its-dates-come-from) | level 8's [verification entry](../verification/2026-12-01-timeline-trail-level-8-the-long-line.md) |

**Rounding.** The post says *about* 4,500 (4.54 billion rounded to the nearest 500 million, so the marks fall on round thousands). "Four and a half thousand million" is hard to hear, so the voice says "**Earth begins, a very, very long time ago: about four thousand five hundred million years.**" The two trilobite sources agree within 1 million years at the old end; the NHM page gives no end date, and "more than 250 million years" is consistent with 521 to 251. The card's window ([below](#scale-frames-and-windows)) is 12 million years wider at each end, so neither rounding moves a right drop.

**What is left out, on purpose.** No first-life date, no "first animals" date and no claim that there were no animals before the trilobites: those dates are argued over and none is needed, because the lesson comes from the two cards' own dates against Earth's. No extinction wording: the trilobite card says when it lived, and nothing says it died out (study [decision 3](../deep-dives/subjects/deep-time.md#decisions-for-the-developer); a school line may say "no longer living today" but this level does not need it). No person or human tool (decision 6). The *now* post keeps level 8's bird.

## Scale, frames and windows

The line keeps level 8's lengths: **800 units** upright (`768 × 1024`, y = 130 to 930) and **860 units** landscape (x = 82 to 942). On a phone upright view the line keeps 800 units, as level 9 does. Three views, one at a time:

| View | Span shown | Units per million years (upright / landscape) | Marks | What can hang |
| --- | --- | --- | --- | --- |
| **A, Earth's line** | 4,500 → now | 0.178 / 0.191 | 4,000, 3,000, 2,000, 1,000 | nothing |
| **B, a 1,000 stretch** | the frame's 1,000 million years | 0.8 / 0.86 | every 250 | the trilobite (window 294 million years = 235 / 253 units) |
| **C, a 200 stretch** | the small frame's 200 million years | 4 / 4.3 | every 50 (level 8's marks when it is 200 → now) | Stegosaurus (window 31 million years = 124 / 133 units) |

- **Windows.** Each card's accepted window is its range widened by 12 million years at each end, as at level 8: trilobite 533–239, Stegosaurus 164–133. A card **can hang on a view** when its hang point (its range's middle: 386 and 148.5) is inside the view and its window is at least 100 units long there. That gives: trilobite on B only, Stegosaurus on C only. On A, the trilobite's window is 52 units and Stegosaurus's 6; on B, Stegosaurus's is 25.
- **The big frame** (view A) is a paper frame 1,000 million years long: 178 units upright, 191 landscape, and at least 150 units across, so it is a big drag target. It snaps so its young end sits on a 500 mark: eight places, 0–1,000 up to 3,500–4,500. **The small frame** (view B) is 200 million years long (160 / 172 units) and snaps to its view's 200 marks: five places.
- **Dropping a frame** on the line's band (the line plus 120 units either side) snaps it and stretches the view over 600 ms (the marks slide apart and new marks fade in), never counted. Dropped off the band, it floats home, nothing said.
- **The overview strip.** While B or C shows, a thin copy of view A (20 units wide, the full 800 / 860 long, with its four marks) runs beside the line, on the far side from the tray (upright: x ≈ 40; landscape: along the bottom at y ≈ 730), with the current frame drawn on it as a bright bracket. On C, a second thin strip shows B with the small frame's bracket. The overview never leaves the screen (the study's "an overview stays visible"). The strips are pictures, not targets.
- **Going back out.** A **zoom-out button** (a paper frame with an arrow, 120 × 120, at the tray's far end, clear of the pet and pause corners) steps back one view, free. Laying a frame on a stretch with nothing in it is allowed and free; the pet says what it shows ("This part is from 3,000 to 2,000 million years ago.") so empty stretches are informative, never wrong.
- **Layout.** Upright: line at x ≈ 230 with numbers left of it, tray column right (x ≈ 600–750) holding, top to bottom, the two cards, the frame waiting for this view (only one frame shows at a time: the big frame on A, the small frame on B, none on C) and the zoom-out button; hung cards right of the line. Landscape: line across at y ≈ 310, tray above it (y ≈ 90–240), hung cards below, overview strips along the bottom. A rule test checks that no card, frame, button, mark number or strip overlaps another on the landscape, upright and phone views.

## The round

1. **The guess** (free, never wrong). View A with both cards and the big frame in the tray. The pet asks: "Earth's story is this whole line. Where do you think the dinosaurs go? Tap the line." A tap on the line's band drops a paper pin there that stays for the round; tapping again moves it. Not tapping is fine: once a card or frame is picked up, the question waits for the finish.
2. **Looking closer.** A card dropped on a view where it cannot hang (on A for both, on B for Stegosaurus) floats home and the pet says "**Too small to hang here. Lay the frame on the line to look closer.**", the waiting frame wiggles. Free, said at most once every three seconds.
3. **Hanging.** On a view where the card can hang, level 8's drop rule holds: inside the window it hangs on a peg at its middle with its range bracket and a rising marimba note; on the line outside the window it slides back with a reason built from the nearest mark on that view ("Trilobites lived 521 to 251 million years ago. That is older than the 250 mark."), which is a miss. If the view is a stretch that does not hold the card's dates at all (say B is 2,000–1,000), the reason names the view's young or old end ("... That is nearer now than this whole part of the line."), also a miss. Same card, same side of the same mark again counts nothing more. The cards can be hung in either order; zooming out and in keeps hung cards on their pegs (shown wherever their view is shown).
4. **The answer.** When both hang, the view zooms out by itself, C to B to A (600 ms each, with a pause between). The pegs shrink to two coloured dots near the *now* end of Earth's line, with a bright bracket from the trilobite's dot to *now*: 386 million years, 69 units of the 800. Her pin, if she tapped, glows. The pet says "**Everything we hung fits in this last little part of Earth's story!**", then "You guessed it!" if her pin was in the bottom 1,000 million years (the big frame's first place) or "A surprise, isn't it? Earth's story is very long." otherwise (never "wrong"), then level 8's bird line. Then the shell's celebration and one sticker.

**Help.** After two misses on one card, its window glows on the view where it hangs and `hints` goes up (at most once per card). The pause sheet's Show a hint shows the next useful step: on a view where the next waiting card cannot hang, the frame place that leads to it glows (on A, the 0–1,000 place; on B showing 0–1,000, the 0–200 place; on a stretch that holds neither card, the zoom-out button); otherwise the card's window glows. Each card gets one counted hint at most, so `hints` never exceeds 2.

**Accounting** through `ctx.finish({ misses, hints })`, as at levels 8–9. The guess, the frames, empty stretches, zooming out and "too small" drops are free (decision 5). Two smooth rounds at the top stay at 10; two struggling rounds step down to 9.

## Cards and art

Paper cut-out with crayon outline ([ART-STYLE](../ART-STYLE.md)), code-drawn `Graphics`, palette colours only. The **trilobite** card is new: a top view of an oval three-lobed body (head shield, ribbed middle, tail shield), flat on a little stand, in a fossil-stone brown with a darker outline, dates printed under it in large numerals ("521–251 million years ago"). Stegosaurus reuses level 8's drawing. The **Earth begins** post is a round paper ball in warm orange and red with a darker swirl, no face. The **frames** are a paper picture-frame cut-out (four strips, slightly crooked) with a little handle tab; the small frame is the same in a second colour.

## Words (`voice.ts`)

New lines use `deeptime3.*` (device speech, outside the rendered prefixes like `deeptime.*` and `deeptime2.*`; slot names where clips.test asks), and reuse `deeptime.guessed`, `deeptime.birds` and `deeptime.help`:

- `deeptime3.instruct`: "Hang each animal where its dates go. Use the frame to look closer."
- `deeptime3.ask`: "Earth's story is this whole line. Where do you think the dinosaurs go? Tap the line."
- `deeptime3.earth`: "Earth begins, a very, very long time ago: about four thousand five hundred million years." (on a tap on the top post, and once at the start).
- `deeptime3.card`: "{name}, {dates}."
- `deeptime3.small`: "Too small to hang here. Lay the frame on the line to look closer."
- `deeptime3.part`: "This part is from {old} to {young} million years ago." (on each frame drop; *now* said as "now").
- `deeptime3.nearer` / `deeptime3.older`: "{name} lived {dates}. That is nearer now than the {mark} mark." / "... older than the {mark} mark."; `deeptime3.nearerPart` / `deeptime3.olderPart`: "... That is nearer now than this whole part of the line." / "... older than this whole part of the line."
- `deeptime3.answer`: "Everything we hung fits in this last little part of Earth's story!"; `deeptime3.surprise`: "A surprise, isn't it? Earth's story is very long."

No line says anything died out, and no line names a first-life or first-animal date.

## Bands, levels and how-to

`PLANS` gains `{ level: 10, name: 'All of Earth\'s story', cards: 2, hungAtStart: 0 }`; `LEVELS.school` becomes `{ min: 2, max: 10 }`; preschool and pre-K are unchanged, nothing is renumbered, no `order` is needed. The `DeepPlan` for 10 adds a `views` list (span, marks, frame length and snap step per view) in place of one span; levels 8 and 9 are one-view plans, so their behaviour is unchanged and a rule test pins it. The how-to card at level 10 (`from: 10, to: 10`) shows the big frame gliding onto the bottom of the line and the line stretching, then the trilobite gliding to its place; its grown-up line: "About 10 and up. Dates from the USGS, the Oxford University Museum of Natural History and the Natural History Museum."

## Rule tests (`deep-time.test.ts`)

1. On every view of every layout (landscape, upright, phone), the "can hang" rule gives exactly: trilobite on B (when B holds 386), Stegosaurus on C (when C holds 148.5), nothing on A; every window that can hang is at least 100 units, every one that cannot is under 100.
2. The big frame's eight places and the small frame's five places cover their view exactly, each frame is at least 150 units across and at least 100 along the line, and both strips' brackets match the current frames.
3. Drop rules across the whole span on each view: inside the window hangs; on a hang-able view outside the window misses with a true reason naming the nearest mark or the part's end; on a too-small view it is free and says `small`; off the band it is free; the same side of the same mark again counts once.
4. Frame drops, empty stretches, zoom-out and the guess never change `misses` or `hints`; two misses on a card add one hint, and `hints` never exceeds 2.
5. The hint walk: from every reachable state (view, frame places, hung cards), Show a hint names a step that brings the next card closer to a view where it hangs, and following hints alone finishes the round with no miss.
6. The finish: the trilobite-to-*now* bracket on A is 386 million years, both dots are inside the bottom 1,000 million years, and "You guessed it!" is said exactly when the pin is in that bottom stretch.
7. No card, frame, button, mark number, post picture or strip overlaps another on the landscape, upright and phone views; everything stays inside `view`.
8. Levels 8 and 9 behave as before (one view, their own spans and windows, unchanged drop outcomes over their spans).
9. `rangeFor(LEVELS, 'school')` is 2..10; preschool and pre-K exclude 10; every `deeptime3.*` key is in `SCRIPT`.
10. The ghost finger (`autotouch()`) lays the big frame at 0–1,000, hangs the trilobite, lays the small frame at 0–200 and hangs Stegosaurus with no miss.

## Check tier for the build

New interaction on a built scene (the frames, the stretching views and the strips are new; the line, cards, pegs, reasons and finish are not): typecheck, the game's rule tests plus `src/content/{howto,game-docs}.test.ts`, one filtered scripted play of level 10 in portrait with one "too small" drop, one wrong-stretch miss and one hint, phone screenshots of views A, B and C and the zoomed-out finish, and `fingerdemo` at 10. `npm run build` only if shared files change. The verification entry repeats the source table and records any date a building session's own re-check changes.

## Later

A checked-frame level (choosing the stretch is the judged act) would be the trigger to split Deep Time Window into its own game ([above](#who-owns-it-timeline-trail-not-a-new-game)). Anything with people waits for the study's deferred human-history research.
