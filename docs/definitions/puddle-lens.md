# Puddle Lens, levels 1–4 (definition)

**Built:** levels 1–11 (levels 9, 10 and 11, SF1, SF2 and SF3, PR #1733, #1736 and #1739); Slide Files is complete. To change level 11, read “As built (SF3, level 11, 2026-11-17)”, then the matching parts of “Slide Files, levels 9–11 (definition, 2026-11-16)”.

**Slide Files (levels 9–11, `grownup`) is defined 2026-11-16 ([below](#slide-files-levels-911-definition-2026-11-16)); levels 9 (SF1), 10 (SF2) and 11 (SF3) are built.** **Levels 7–8 are defined 2026-11-06 ([below](#levels-78-definition-2026-11-06)) and built 2026-11-06 (PR #1327; no small cup is drawn beside the green water, since a cup beside only that drop would give the answer away at stop 1, so open item 2 still stands).** **Levels 5–6 are defined below ([2026-11-05](#levels-56-definition-2026-11-05)) and built 2026-11-05 ([PR #1281](https://github.com/rjdunlap/neo/pull/1281)).** Known gaps against the definition: the level-5 co-play pointing and off-screen tip are not built (the game has one co-play and one off-screen string for all levels, so the existing strings stay); "no two copies of a sample" was read as no pair twice at level 5, since pairs A and B share the swimmer.

Defined 2026-10-22 as slice 1 of the [cells-and-microbes study](../deep-dives/subjects/cells-microbes.md#build-slices-in-order), from its [proposed ladder](../deep-dives/subjects/cells-microbes.md#a-first-games-ladder-puddle-lens) and the [recommendation row](../deep-dives/subjects/RECOMMENDATIONS.md#cells-and-microbes-recommendations). Docs only: no game, ID registration, voice line, save field or band exists yet.


**Status: built 2026-10-24 (levels 1–4, [PR #935](https://github.com/rjdunlap/neo/pull/935)).** Known gaps against this definition: no visitor critter is drawn, and the dial is the brass ring with a pointer and stop marks around the lens rather than a separate knob. Stop order and feature windows were source-checked (decision 3): a ~10× hand lens shows leaf trichomes; plant cells and chloroplasts show under a light microscope at ~100–400× ([HHMI](https://www.hhmi.org/beautifulbiology/media-detail/stars-plains), [Microscope World](https://www.microscopeworld.com/blog/plant-research-under-the-microscope-imaging-trichomes-stomata-and-leaf-microstructures/)); paramecium-like swimmers are found at 40–100× and their cilia show near 400×, brightfield's limit ([Berdan](https://canadiannaturephotographer.com/rberdan_protozoa.html), [iNaturalist](https://spain.inaturalist.org/identifications/joswan12)). No line names a cell, microbe or germ. The original status text follows.

**Status: defined. The build (the study's slice 2) waits on the developer.** The [Waiting row](../WAITING-ON-DEVELOPER.md) "Cells and microbes: Puddle Lens identity, review and framing" asks for three things before registration. The first is identity (a new game, not Zoom Walk content), which this packet supports with the level-4 table ([decision 1](#open-decisions)). The second is the home land, measured below ([decision 2](#open-decisions)). The third is how levels 1–2 count ([decision 4](#open-decisions)). The existing science-and-scale-facts reviewer row ([Waiting, "Who reviews content?"](../WAITING-ON-DEVELOPER.md)) also covers the stop order and the drawings of the feature table, and it must read the [feature table](#the-model-logicts) and the level 3–4 lines before the build merges. Nothing here names a microbe, germ or illness. Levels 5–8 and Slide Files need a biology/microbiology educator and are not defined here.

**Fun action and purpose:** a big round lens hangs over a slide on a little puddle-side table: a leaf, a drop from the puddle, or a pinch of sand. She taps the lens and the leaf swells into view with a chime. Later she slides the lens over three things, and they look bigger while the companion's paw beside them stays its size. Then she turns a four-stop dial on a drop that looks empty until tiny swimmers appear. At the top she sets the dial to just the view the companion asks for: not so far that it is too small to see, not so close that it no longer fits. The learning purpose is **what you can see, and so what you can tell, depends on how close you look**. At levels 1–2 the claim is only "it looks bigger; it isn't bigger" (no microbe claim). At level 3 the claim is that some things are too small to see without a lens. At level 4 she chooses *how much* magnification a question needs. That answers the study's L, T, P and K rows ([audiences](../deep-dives/subjects/cells-microbes.md#an-answer-for-every-audience)).

## Identity and overlap

- **Zoom Walk** (notebook proposal) owns the slider tour across many sizes and its unscored "which is bigger?". Puddle Lens keeps **one fixed sample per question** and a decision about **how close is enough**. Level 4's table ([below](#level-4-questions)) gives a decision with real misses on both sides, so the identity test passes ([decision 1](#open-decisions)). If the developer folds it into Zoom Walk instead, the feature tables carry over as its small end.
- **Photo Safari** keeps "photograph the clue"; nothing here is photographed. **Sink or Float** keeps unpenalized predictions; Puddle Lens has no prediction step at levels 1–4. **Particle Lens** (matter proposal) shows particles, never organisms; no particle is drawn here. **Sense Detective** (queued) chooses a sense, not a scale.
- **Teddy Doctor** is unchanged: no hygiene, germ, illness or cleaning content anywhere in this game ([study](../deep-dives/subjects/cells-microbes.md#what-fits)).

## The model (`logic.ts`)

- **Stops, not numbers.** Four ordered stops, `1` *eyes*, `2` *hand lens*, `3` *microscope*, `4` *closer microscope*. No magnification number, unit or scale bar is drawn or spoken at levels 1–4.
- **Samples** (three, fixed): `leaf`, `drop`, `sand`. Level 3 also uses `drop-empty` (the same drop with grains but no swimmers). A sample's **feature table** maps each feature to an inclusive **window** `[first, last]`: it is drawn whole from `first`, and above `last` it no longer fits (it is drawn cropped past the view's edge, never removed). Below `first` it is not drawn at all.

| Sample | Feature (spoken name) | Window | Drawn as |
| --- | --- | --- | --- |
| leaf | the whole leaf | 1–2 | outline, stem and big veins; at stop 2 it nearly fills the view |
| leaf | the tiny hairs on its edge | 2–3 | soft spikes along the rim |
| leaf | the little boxes | 3–4 | a brick-like grid of cell walls |
| leaf | the green beads inside a box | 4–4 | green ovals inside each box |
| drop | the whole drop | 1–2 | a round dome on the slide |
| drop | the specks in the drop | 2–3 | small grains scattered inside |
| drop | the swimmers | 3–4 | two or three faceless oval swimmers (see below) |
| drop | the swimmer's tiny hairs | 4–4 | a fringe around each swimmer |
| sand | the whole pinch of sand | 1–1 | a small heap |
| sand | the separate grains | 2–3 | rounded grains of several palette colours |
| sand | the bumps and cracks on one grain | 3–4 | one grain filling the view, with bumps and cracks |
| drop-empty | (level 3 only) the drop's rows without the two swimmer rows, plus: one speck up close | 4–4 | a single speck filling the middle of the view, so stop 4 still shows something |

- **Totality:** `visibleAt(sample, stop)` lists the features drawn whole at that stop. It is defined for every sample at every stop 1–4, and every stop shows at least one feature of every sample. `fits(sample, feature, stop)` is true inside the window, `tooSmall` below it and `tooClose` above it.
- **One fixed sample.** The slide never changes while the dial turns; only the view does. Each stop's view is one pre-drawn layer per sample (four `Graphics` layers, `src/games/puddle-lens/art.ts`), cross-faded over 0.3 s, never a continuous zoom.
- **Swimmers** (drop, stops 3–4) are faceless science drawings ([decision 6](#open-decisions)): a rounded oval with a darker centre spot and, at stop 4, a fringe of hairs. They drift by themselves at no more than 30 units a second, turn gently at seeded random times and stay inside the drop. They **stop drifting while any finger is on the screen** and are never steered, chased or timed. Positions come from a seeded path, so a round replays exactly.
- **Size rule.** A tappable feature is drawn at least 100 units across at every stop where it can be tapped (only swimmers are tapped, at levels 3; at stop 3 each swimmer is about 130 units long, at stop 4 about 240).
- **The paw reference.** At levels 2–4 the companion's paw rests on the table edge **outside** the lens view, drawn at one fixed size that never changes with the dial. Under the lens at level 2 the paw also looks bigger, and when the lens moves off it is the same paw (honest optics).
- **Level 3 judging** (`judgeSwimmers(drop, stop, answer)`): the deciding stop is `3` (the swimmers' `first`). A tap on a swimmer is accepted at stops 3–4 on a populated drop. **No swimmers** is accepted at stops 3–4 on an empty drop. Before the deciding stop, **No swimmers** and taps on the drop are a free prompt (`'look-closer'`), never a miss, because the claim cannot be judged from that view. At stops 3–4, **No swimmers** on a populated drop is a miss (`'look-again'`). A tap off every swimmer at stops 3–4 resolves to the nearest swimmer within 90 units of its centre; if none is in range it is free (`'find-one'`).
- **Level 4 judging** (`judgeView(question, stop)`): `'ok'` when `fits`, `'too-small'` below the window, `'too-close'` above it.
- **Hint:** `helpFor(state)` returns the stop to turn to. At level 3 that is stop 3. At level 4 it is the window's lowest stop. At level 1 it returns "tap the lens"; at level 2 it returns the nearest thing not yet looked at.
- **Variety:** seeded from `ctx.rng`: question order, which drop is empty at level 3, swimmer count (2–3), shapes (round, long, bean) and paths, leaf kind (round, long, maple-like; the same window table), sand colours and the visitor who comes to look (`CRITTERS`). Each level's first round is authored (below), so the how-to card and demonstration open on the same story.

### Level 4 questions

Every question asks for one feature of one sample. **Accepted set** is the window. **Too small** and **too close** list the stops that miss each way.

| # | Sample | Question (spoken) | Accepted | Too small | Too close |
| --- | --- | --- | --- | --- | --- |
| 1 | leaf | "Show me the whole leaf." | 1, 2 | — | 3, 4 |
| 2 | leaf | "Show me the tiny hairs on its edge." | 2, 3 | 1 | 4 |
| 3 | leaf | "Show me the little boxes." | 3, 4 | 1, 2 | — |
| 4 | leaf | "Show me the green beads inside a box." | 4 | 1, 2, 3 | — |
| 5 | drop | "Show me the whole drop." | 1, 2 | — | 3, 4 |
| 6 | drop | "Show me the specks in the drop." | 2, 3 | 1 | 4 |
| 7 | drop | "Show me the swimmers." | 3, 4 | 1, 2 | — |
| 8 | drop | "Show me a swimmer's tiny hairs." | 4 | 1, 2, 3 | — |
| 9 | sand | "Show me the whole pinch of sand." | 1 | — | 2, 3, 4 |
| 10 | sand | "Show me the separate grains." | 2, 3 | 1 | 4 |
| 11 | sand | "Show me the bumps on one grain." | 3, 4 | 1, 2 | — |

No accepted set is empty or all four stops. Six questions (1, 2, 5, 6, 9, 10) can be **too close** and eight (2–4, 6–8, 10, 11) can be **too small**. A level-4 round is **three questions on one sample** (the slide stays put; [first round](#first-rounds)). Each round must include one question that can be too close and one with a window starting at stop 3 or above. All three samples meet that rule.

## Screen and controls

- **The lens view** is a large circle (the microscope's eyepiece at levels 3–4; the hand lens's glass at 1–2) showing the current stop's layer, centred in the room left by the controls. Its diameter is `min(room) − 40`, at least 360 in every view.
- **The dial (levels 3–4)** is drawn as a big round brass knob with a pointer, but it is driven by **four stop buttons** arranged beside it, each at least 110×110. In landscape they form a column on the right; in portrait a row under the lens. Each shows its stop's picture (an eye, a hand lens, a microscope, a microscope with a bigger lens) and one to four dots, so no reading is needed. **There is no rotary drag** (no circular gesture, as in Gear Garden). Tapping a stop turns the knob there, stepping through any stops in between. Each step clicks and plays a rising pentatonic note (`src/audio/notes.ts`) as the view cross-fades. Touch-down brightens the button and the lens ring at once. Turning is always free and never counted.
- **Level 3's answer button:** **No swimmers**, at least 120×120, showing a drop with a small empty circle, at the bottom right (beside the stop row in portrait). **Level 4's answer button:** **Show**, at least 120×120, a big eye with a sparkle, in the same place.
- **Level 1:** only the lens, a big circle at least 300 across in the centre, and the current thing on the table under it. The dial and buttons are hidden.
- **Level 2:** the hand lens (glass at least 240 across, with a handle) rests on the table. The three things lie in a row (stacked in portrait) on the table, each at least 160 across and separated by at least 60, with the paw on the table edge. The lens is dragged with `src/engine/drag.ts` move callbacks, riding 40 units above the finger. It has no drop target: a release leaves it where it is, clamped inside the table. Under the glass the covered part of the table is drawn from the stop-2 layer through a circular mask.
- **Sizing:** `lensLayout(view, level)` places the lens view, the stop buttons, the answer button and (level 2) the table row clear of the home button (top left), the `?` button and the guide's bottom-left corner, inside `view`. It returns **null** rather than give any button under 110, the lens under 360, or a level-2 thing under 160; the test fails then.
- **Pause sheet:** Start again (the same seeded round from its first question, keeping hints) and Show a hint (`Scene.pauseActions`).
- **Music:** Bubble Beach's island style keeps playing (she is not making music); clicks and notes are synthesized.

## Levels

| Level | Name | Bands (default) | What she does | Round |
| --- | --- | --- | --- | --- |
| 1 | **Look closer** | lap, toddler | Taps the lens; the thing under it swells into view with a chime, holds, then shrinks back and the next thing slides in | Three things: leaf, drop, sand |
| 2 | **Lens over** | toddler, preschool | Drags the hand lens over three things on the table, in any order; each looks bigger under the glass, and the paw outside it stays its size | Three things looked at |
| 3 | **Anyone there?** | preschool, pre-K | Turns the dial up on a drop until swimmers appear and taps one, or presses No swimmers on a drop with none | Three drops (at least two populated, at most one empty) |
| 4 | **Just enough** | pre-K, school | The companion asks for a view; she sets the dial and presses Show | Three questions on one sample |

Ranges (a `BandLevels` table): lap `{1,1}`, toddler `{1,2}`, preschool `{2,3}`, prek `{3,4}`, school `{4,4}`. No `grownup` range and no `GROWNUP_GAMES` entry until Slide Files is defined. School gets levels 5–6 later (study slice 3).

### First rounds

- **Level 1 (authored):** a round green leaf lies under the lens. She taps: the leaf swells to the stop-2 view with a chime and a sparkle, and the companion says "Look how big it looks!". After 2 s it shrinks back by itself (a tap during the hold shrinks it early; free). The drop slides in, then the sand. The round finishes 1.5 s after the third swell has shrunk back.
- **Level 2 (authored):** leaf, drop and sand in a row, the paw at the right. She drags the lens onto the drop. When the glass's centre stays within 50 units of the drop's centre for 0.6 s, the drop chimes and gets a small tick, and the companion says "Bigger under the lens!". She drags it over the paw: the paw looks bigger too; she drags off: "Same paw!" (free, once per round). She looks at the leaf and the sand, and the round finishes.
- **Level 3 (authored):** drop one is populated (two round swimmers). At stop 1 she taps the drop: "I can't see anyone yet. Turn the dial!" (free). She taps stop 2: specks appear, no swimmers; she presses No swimmers: "We can't tell from here. Look closer!" (free). She taps stop 3: two swimmers drift into view, "Something's moving!". She taps one: it wiggles and chimes, and the visitor waves. Drop two is seeded populated; drop three is seeded (empty or populated). At an empty drop at stop 3 she presses No swimmers: "No swimmers in this drop. Just specks!" (correct).
- **Level 4 (authored):** the leaf. "Show me the little boxes." She taps stop 2 and presses Show: "Too small to see yet. Look closer!" (a miss). She taps stop 4 and presses Show: correct ("There are the little boxes!"). "Show me the whole leaf." At stop 4 Show is "Too close. The whole leaf doesn't fit!" (a miss); she taps stop 1 and presses Show: correct. The third question is seeded from the leaf's remaining features.

## Accounting, help and finishing

- **Levels 1–2: no misses, ever.** Nothing there can be wrong ([study](../deep-dives/subjects/cells-microbes.md#proposed-levels-and-bands)). **The shell has no exploratory round flag:** `RoundResult` carries only `misses` and `hints`, and `src/progress/difficulty.ts` steps up after two smooth rounds (at most one miss, no hints). With the ranges above, the shell therefore does two things. A **toddler** at level 1 moves to level 2 after two rounds without Show a hint. A **preschooler** at level 2 moves to level 3 the same way. Two rounds with two hints each step back. **Default, with no shell change:** accept both steps. Level 1 to 2 is toy to toy. Level 2 to 3 means she has dragged and looked, which is level 3's prerequisite, and level 3's early answers are free. The study wanted exploratory rounds that "do not move the level as if mastered" ([decision 4](#open-decisions)). The alternative is to narrow preschool to `{3,3}` (level 2 then reachable only by a grown-up's pin) or to add an exploratory flag to `RoundResult`. That flag would be new shell infrastructure, shared with Far Lights' and Space's identical decision, and would **gate this build**.
- **Level 3 misses:** only **No swimmers** pressed at stop 3 or 4 on a populated drop. Everything before stop 3 is free ([model](#the-model-logicts)). Each miss gets a gentle boing and "Look again. Something's moving!". After **two misses on one drop**, the stop-3 button glows; it is a standing glow and counts nothing extra.
- **Level 4 misses:** every wrong Show is one miss, with its named reason ("Too small to see yet. Look closer!" / "Too close. The whole … doesn't fit!"). Turning is free. After two misses on one question, the accepted stops' buttons glow (not an extra hint).
- **Hints** (at most **one per question**, drop or thing): **Show a hint** in the pause sheet. At level 1 the lens pulses and swells by itself. At level 2 the lens glides to the nearest thing not yet looked at. At level 3 the dial turns to stop 3 by itself. At level 4 it turns to the window's lowest stop, and she still presses Show. Every question can therefore finish with help.
- **Supported completion:** at level 3 the glow plus a hint leaves only a tap on a visible swimmer or No swimmers at a deciding stop. At level 4 the glow and hint leave only Show. Nothing times out.
- **Finish:** after the last question every feature waves once and `ctx.finish({ misses, hints })`; one ordinary sticker from the shell, with or without help. Nothing is kept, filed or saved; no `discoveries` and no journal entry ([decision 7](#open-decisions)).

## Speech (`voice-script.ts`)

Lines under `lens.*`: `intro`; `instruct.tap` ("Tap the lens to look closer!"); `instruct.over` ("Slide the lens over everything!"); `instruct.anyone` ("Is anyone in this drop? Turn the dial to look closer!"); `instruct.enough` ("Turn the dial to just the right look, then press Show!"); `bigger` ("Look how big it looks!"); `same-paw` ("Same paw! It only looks bigger."); `not-yet` ("I can't see anyone yet. Turn the dial!"); `cant-tell` ("We can't tell from here. Look closer!"); `moving` ("Something's moving!"); `found` ("You found a swimmer!"); `none` ("No swimmers in this drop. Just specks!"); `look-again` ("Look again. Something's moving!"); `too-small` ("Too small to see yet. Look closer!"); `too-close` ("Too close. The whole {thing} doesn't fit!"); `just-right` ("There {they are}!"); one `ask.<feature>` line per [level-4 question](#level-4-questions); `hint`; `done`.

Every line describes **this lens and this slide**. "Swimmers", "specks", "little boxes" and "green beads" are what is drawn. No line says cell, microbe, bacteria, germ, alive or dirty, and none tells her to look at real water ([decisions 3 and 6](#open-decisions)). The science-and-scale-facts reviewer reads these lines with the feature table before the build merges.

## Rule tests (`logic.test.ts`)

- **Feature tables:** every window lies in 1–4 with `first ≤ last`; `visibleAt` is total and non-empty for every sample at every stop; `drop-empty` equals `drop` minus the swimmer rows plus its stop-4 speck; the whole leaf leaves at stop 3, the whole drop at 3, the pinch at 2.
- **Level-4 table:** every question's accepted set is non-empty and never all four stops; `judgeView` gives `'too-small'` exactly below and `'too-close'` exactly above the window; the table matches the [questions](#level-4-questions) row for row; across 500 seeds every round is three questions on one sample with one that can be too close and one starting at stop 3 or above; the authored first round matches its story.
- **Level-3 judging:** for both drop kinds at every stop and every answer, `judgeSwimmers` gives free prompts below stop 3, accepts a swimmer tap or No swimmers only as the model says, and misses only for No swimmers on a populated drop at stops 3–4; across 500 seeds every round has 3 drops, at least two populated, at most one empty.
- **Swimmers:** across seeded paths every swimmer stays inside the drop, never exceeds 30 units a second, and is at least 100 units long at stops 3 and 4; the nearest-swimmer rule picks the closest within 90 units and none outside.
- **Help:** `helpFor` names a stop where the asked thing becomes visible (level 3: a swimmer or the empty drop's specks; level 4: inside the window). A scripted level-4 question (wrong Show, Show a hint, Show a hint again, Show) counts two misses and one hint. A level-3 drop with two wrong No swimmers lights stop 3.
- **Level 2:** a thing counts as looked at only after 0.6 s within 50 units; each counts once; three finish; the lens is clamped inside the table.
- **Layout:** `lensLayout` at the four views `lands.test.ts` uses (landscape, portrait, phone, notch) for every level gives buttons at least 110, the lens at least 360, level-2 things at least 160 and 60 apart, nothing overlapping the home button, the `?` button or the guide's corner, everything inside `view`, and null rather than smaller.
- **Registry, lands and how-to tests** pass with the new game, including Bubble Beach on one screen at every band.

## Ghost finger, how-to card, voice and registration

- **Ghost finger:** `touchDemo: true`; `autotouch()` follows `helpFor`. Level 1: three taps on the lens, each after the previous thing has slid in. Level 2: the real drag of the lens onto each thing in turn, holding 0.8 s on each. Level 3: taps on stop 2 then stop 3, then a tap on a swimmer at **its current position, read when the ghost finger comes down** (swimmers hold still while a finger is down, so the tap lands). Level 4: taps the window's lowest stop, then Show.
- **How-to card** (`src/content/howto.ts`). Goal: "Look closer and closer with a lens."
  - Steps: "Tap the lens; each thing looks bigger, then goes back" `{ from: 1, to: 1 }`; "Drag the lens over all three things; the paw outside it stays the same size" `{ from: 2, to: 2 }`; "Tap the dial's pictures to look closer; tap a swimmer, or No swimmers if the drop has none" `{ from: 3, to: 3 }`; "Tap the dial to just the view the friend asks for, then Show" `{ from: 4, to: 4 }`.
  - Finish: "Three things looked at" `{ from: 1, to: 2 }`; "Every drop checked" `{ from: 3, to: 3 }`; "All three views shown" `{ from: 4, to: 4 }`.
  - Notes: "The lens makes things look bigger; it doesn't make them bigger" (all levels); "Nothing here is ever wrong" `{ from: 1, to: 2 }`; "Saying 'No swimmers' before the closest views is never wrong; it only asks to look closer" `{ from: 3, to: 3 }`; "Too far and too close are both misses; turning the dial never is" `{ from: 4, to: 4 }`; "Show a hint turns the dial for her and counts as a hint, once per question" `{ from: 3, to: 4 }`.
- **Registration:** ID `puddle-lens`, name "Puddle Lens", spoken title `game.puddle-lens` ("Puddle lens"). Region (subject) `tinker-lab` (science), home land **Bubble Beach**. The two differ, as for Sink or Float and Lost Layers. Skills `['observation', 'magnification', 'scale', 'science']` (free strings; `magnification` and `scale` are new). Bands as above, child `GAMES` only. Hub icon: a round lens over a leaf. Sticker: a seeded view of a leaf's little boxes or a drop's swimmers in a lens ring.
- **Art:** code-drawn in `src/games/puddle-lens/art.ts` with `src/art/palette.ts`: the table, slides, lens, brass knob, stop pictures and every stop layer of every sample. The companion's paw comes from `ctx.companion()`, with visitors from `CRITTERS`. No imported art or audio.
- **Co-play:** "Slide and lens" from the study ([audiences](../deep-dives/subjects/cells-microbes.md#an-answer-for-every-audience)): at level 4 the grown-up asks for a view, she sets it and they check together. **Off-screen** (spoken tip, no equipment): "Look at a leaf with just your eyes. What would a lens show?" No hand-lens, microscope, water-collecting or sunlight instruction ([decision 5](#open-decisions)).
- **Couch:** none. **Rework couplings:** none required. A lens tool in the creature home and slides as permanent unlocks are later rework work, not part of this build.

## Home land and capacity

Measured 2026-10-22 with a throwaway `landLayout` probe at `5e136276`. The probe added Bubble Beach's current ten games plus probe games visible from lap (the first lap–school, the rest lap–pre-K), checked in the four `lands.test.ts` views, and was not committed:

| Games added to Bubble Beach | Total | Fails at |
| --- | --- | --- |
| +1 (Puddle Lens) | 11 | none |
| +2 | 12 | none |
| +3 | 13 | none |
| +4 | 14 | school, grown-up |

Default **Bubble Beach** (10 games today, 11 with Puddle Lens), the study's lean; the Waiting row's "lists 4 games" is out of date. Two places remain after it. Sand Table's queued build also defaults to Bubble Beach and would take one. The study's other choice, the rework's Explore places, is for later. `lands.test.ts` decides at build time.

## Check tier

New-game tier: typecheck and unit tests (above, plus registry, lands and how-to). Then one scripted play through a new `browser-check.mjs` case (and its README row): level 1 (three taps) and level 4 (one too-small Show, one too-close Show, Show a hint, finish). Also one portrait screenshot of level 4's dial and lens, `fingerdemo` at levels 1 and 3 (the swimmer tap) and 4, and `npm run build`, because the registry, lands, voice and how-to files change.

Device and person checks stay open: whether a lap child links her tap to the swelling; whether a toddler keeps the lens moving with one finger on an iPad; whether "too close" makes sense to a four-year-old; and how the iPad says "No swimmers". Browser automation establishes none of these.

## What comes next

**Puddle Lens 5–6** is [defined](#levels-56-definition-2026-11-05) (2026-11-05); built 2026-11-05. **Puddle Lens 7–8** is [defined](#levels-78-definition-2026-11-06) (2026-11-06); built 2026-11-06 (PR #1327). Slide Files (slice 5) is built: SF1 (level 9) 2026-11-16, SF2 (level 10) and SF3 (level 11) 2026-11-17.

## Open decisions

**Decided 2026-10-23 (on the developer's delegation):** Puddle Lens is a new game, home Bubble Beach (its 11th, within the measured 13), levels 1–2 on the ordinary rule with no shell change; levels 7–8 at the top of `school` and Slide Files on `grownup`; faceless science drawings only, with no germ, hygiene, illness or "bad microbe" content. The stop order, feature table and level 3–8 lines take the building session's check against cited sources instead of named reviewers; a hand-lens card takes the same check, and microscope, culturing, swab, body-sample, pond-collection or sunlight-through-lens instructions are not drafted.

1. **Identity (gates the build).** Default: a new game. Level 4's [table](#level-4-questions) has eleven questions with windows of one or two stops, six that can be too close and eight that can be too small, so "how close is enough" is a real decision on one fixed sample. Alternative: fold the feature tables into Zoom Walk's small end.
2. **Home land (gates the build).** Default Bubble Beach as measured, leaving two places (Sand Table defaults there too). Alternative: the rework's Explore places when they exist.
3. **Reviewer.** The science-and-scale-facts reviewer row covers the stop order, the feature windows and the level 3–4 lines; it reads them before the build merges. Until "Who reviews content?" is answered, no build merges.
4. **Levels 1–2 accounting (gates the build).** Default: no shell change, with the ranges above. Two smooth rounds step a toddler from 1 to 2 and a preschooler from 2 to 3 ([accounting](#accounting-help-and-finishing)). Alternatives: preschool `{3,3}`, or a new exploratory flag on `RoundResult` shared with Far Lights and Space. The flag would be shell work done first.
5. **Practical card.** None drafted. A hand-lens or microscope card needs a named reviewer; never culturing, swabs, body samples, pond collection or sunlight through a lens.
6. **Framing.** Faceless science drawings in the lens; the companion reacts beside them. No germ, hygiene, illness or "bad microbe" content.
7. **Journal.** Default: no journal entry or discoveries at levels 1–4. A "first swimmers seen" entry could join with a reviewed line later.

## Levels 5–6 (definition, 2026-11-05)

Defined 2026-11-05 as slice 3 of the [cells-and-microbes study](../deep-dives/subjects/cells-microbes.md#build-slices-in-order), from its [proposed levels](../deep-dives/subjects/cells-microbes.md#proposed-levels-and-bands). Docs only: no code, voice line or save field changes. It was written against the built game (`src/games/puddle-lens/logic.ts` at `e82d9cd3`), not only the 1–4 text above. The [October 23 decision](#open-decisions) applies: this session's source check (below) stands in for a named biology reviewer, and no reviewer gate remains.

**Fun action and purpose.** **Level 5, *Alive or can't tell yet*:** two specks share a drop and the companion rings one. She turns the dial and answers with one of three picture buttons: **alive**, **not alive** or **can't tell yet**. **Level 6, *One cell or many*:** one slide at a time sits under the lens. She turns the dial until she can see edges, then taps one of three trays: **one cell**, **many cells** or **not cells**. The purpose is the study's school claim ([NGSS MS-LS1-1](https://www.nextgenscience.org/pe/ms-ls1-1-molecules-organisms-structures-and-processes)): living things are made of cells, one or many, and **the scale you look at decides what you can tell**. Moving and being green are drawn but are never the evidence.

**Wording changes from levels 1–4.** These are the first lines in the game that say **alive** and **cell**. They still never say microbe, bacteria, germ, illness, dirty or clean, and they never name yeast (the study routes yeast to the cooking and food studies). Decision 6 stands: faceless science drawings only. **Stated simplification:** everything drawn in these fresh drops that shows a cell is alive. Dead cells, and things made of cells that are no longer alive, are left for Slide Files, and no line claims the opposite.

### Source check (this session)

| Claim the tables rely on | Source | How it was read |
| --- | --- | --- |
| Moving is not evidence of life: Brown and Brongniart "at first presumed a 'living' origin" for the jiggling, and "Brown subsequently showed that inorganic grains also demonstrated an irregular motion in suspension" | [Emory, *Brownian Motion* reading](https://faculty.college.emory.edu/sites/weeks/squishy/reading1.html) | Opened. Particle sizes are not given there, so specks are drawn drifting with the water, not as a size-specific jiggle |
| Air bubbles in a wet mount look like round things with a thick dark edge and a bright middle, and can be mistaken for structures | [microbehunter.com](https://www.microbehunter.com/what-are-the-effects-of-air-bubbles-under-the-cover-glass/) (opened: bubbles "cause some problems, especially for beginning microscopists"; it does not describe the look), [medicallabnotes.com](https://medicallabnotes.com/air-bubbles-microscopy-introduction-identification-and-keynotes/) (opened: "round, clear", "smooth borders", and recognising them prevents "misinterpretations") | The dark rim and bright centre are **known from search summaries only** (refractive-index explanations). The drawing uses a thick edge and an empty middle, which both opened pages fit |
| Spirogyra-like green threads are cells "rod shaped and attached end-to-end in long, filamentous chains", with "ribbon-like, spiral chloroplasts (visible inside each cell)", photographed at 100× | [Sierra College slide page](https://biosci.sierracollege.edu/resources/mslides-2016/mslides-bio4-pages2016/spirogyra.html) | Opened. The thread's boxes and spiral are drawn from stop 3 (the microscope stop the 1–4 status already ties to ~100×) |
| Onion skin cells form "a single layer" and "do not contain chloroplasts" | [Wikipedia, *Onion epidermal cell*](https://en.wikipedia.org/wiki/Onion_epidermal_cell) | Opened. That the walls show as long boxes under a light microscope comes from search summaries of school practical pages only. Level 7's *Wall clue* still has its own point (plant or animal by the wall, not the colour), so onion skin is used here only as "many cells" |
| A small round green alga (Chlorella-like) is one "spherical or ellipsoidal" cell, "2 to 12 µm", which "lack motility", with a cup-shaped chloroplast | [Freshwater Biodiversity of Bangladesh, *Chlorella vulgaris*](https://freshwaterbiodiversity.org.bd/?p=12292) | Opened (the Connecticut College key returned 403). At that size it is only a dot at stop 3 and shows its edge and green cup only at stop 4 |
| A paramecium-like swimmer is one cell, its outline shows near 100× and its hairs near 400× | Already cited in the [1–4 status](#puddle-lens-levels-14-definition) (Berdan; iNaturalist) | Not re-opened |

No size, number or species name is drawn or spoken. The drawings stay "a swimmer", "a green ball", "a green thread", "onion skin", "a leaf", "a grain of sand", "a mud speck" and "a bubble".

### The model, added to `logic.ts`

- **Evidence features, not every visible feature.** Each candidate has, per stop, a set of **evidence** marks: `edge` (an edge all round), `inside` (parts inside the edge), `hairs` (a fringe), `empty` (a thick edge with nothing inside), `ragged` (a rough edge with nothing inside), `boxes` (boxes side by side sharing walls) and `cracks` (bumps and cracks, no boxes). **Moving** and **colour** are drawn but are **never evidence**. This refines the study's rule test ("can't tell yet is accepted exactly when the two candidates share every *visible* feature"). Under that wording a swimmer and a drifting speck would differ by movement alone, which contradicts the study's own "movement alone never counts". It also keeps level 8's *Why green?* honest, since colour alone must never have decided anything earlier.
- **Level-5 candidates** (evidence by stop; nothing separate shows at stop 1, where the view is the whole drop):

| Candidate | Truth | Stop 2 | Stop 3 | Stop 4 | Moves | Colour |
| --- | --- | --- | --- | --- | --- | --- |
| `swimmer` (the built swimmer art) | alive | — (a speck) | edge, inside | edge, inside, hairs | swims and turns | pale |
| `green-ball` | alive | — (a speck) | — (a tiny dot) | edge, inside (a green cup) | still | green |
| `mud-speck` | not alive | — (a speck) | ragged | ragged | drifts with the water | brown |
| `silt` (a smaller speck) | not alive | — (a speck) | — (a tiny dot) | ragged | still | brown-green |
| `bubble` | not alive | — (a speck) | edge, empty | edge, empty | drifts with the water | clear |

- **Pairs are enumerated, never free.** A level-5 drop holds exactly one of three **reviewed pairs**, each one alive plus one not alive. Within every pair, **both move or both are still** (a test), so movement can never separate them. In pair C the colours differ but colour is not evidence.

| Pair | Candidates | Both | Deciding stop (lowest where evidence differs) |
| --- | --- | --- | --- |
| A | swimmer + mud speck | move | 3 |
| B | swimmer + bubble | move | 3 (the bubble's edge matches; *inside* versus *empty* decides) |
| C | green ball + silt | still | 4 |

- **`judgeLife(pair, ringed, stop, answer)`**, with `answer` one of `'alive' | 'not-alive' | 'cant-tell'`:
  - **Below the deciding stop** (the ringed and unringed candidates' evidence sets are equal): `'cant-tell'` gives `'right-for-now'` ("Right, we can't tell yet. What would show it?"). It is free and does not finish the speck. `'alive'` or `'not-alive'` gives `'could-be'`, free and **the same line for a true and a false guess** ("Could be. What would show it?"). So an early tap is never a free answer key, and nothing early counts.
  - **At or above the deciding stop:** the true answer is `'right'` and finishes the speck. `'cant-tell'` is a miss, `'can-tell-now'` ("We can tell now. Look at its edge and what's inside."). The false answer is a miss, `'look-at-it'`, with a line naming what the ringed thing's evidence shows, never the verdict: `look.inside` ("Look: it has parts inside its edge."), `look.empty` ("Look: just an edge, and nothing inside."), `look.ragged` ("Look: a rough edge, and nothing inside.").
  - **True answer:** `alive` exactly when the ringed candidate's evidence at that stop includes both `edge` and `inside`. A test checks this agrees with the table's Truth column at every deciding-or-higher stop.
- **Level-6 samples** (one slide at a time; the slide stays put while the dial turns). Each has a **class**, the evidence that shows it, and a **deciding stop** (the lowest stop where that evidence is drawn whole):

| Sample | Class | Evidence (from its deciding stop) | Deciding stop | Drawn below it |
| --- | --- | --- | --- | --- |
| `leaf` (built table, `boxes` 3–4) | many cells | boxes | 3 | the whole leaf, its edge hairs |
| `onion-skin` | many cells | boxes (long, no green; a faint dot in each from stop 4) | 3 | a thin clear piece (1–2) |
| `green-thread` | many cells | boxes end to end, each with a green spiral | 3 | a green wisp (1), a green thread (2) |
| `swimmer` | one cell | edge, inside | 3 | the drop, then a speck |
| `green-ball` | one cell | edge, inside | 4 | the drop, a speck, a tiny dot |
| `sand` (built table, `grain-bumps` 3–4) | not cells | cracks (irregular lines, never closed boxes) | 3 | the pinch, the separate grains |
| `bubble` | not cells | edge, empty | 3 | a speck |
| `mud-speck` | not cells | ragged | 3 | a speck |

  At stop 2 the sand's *separate grains* are many things but not many cells. Sorting there is the free prompt, which is part of the lesson.
- **`judgeSort(sample, stop, tray)`**: below the deciding stop, every tray gives `'look-closer'`, free and the same for every tray ("Could be. Turn the dial until you can see its edges."). At or above it, the right tray is `'right'` and the slide slides into the tray. A wrong tray is a miss with the line for what the view shows: `see.boxes` ("Look: lots of little boxes side by side."), `see.one` ("Look: one edge all round, with parts inside."), `see.empty`, `see.ragged` or `see.cracks` ("Look: bumps and cracks, but no boxes.").
- **Deviation from the study:** its level-6 round had "a clump of yeast-like cells" sorted as "one cell each". It is **dropped** because yeast belongs to the cooking and food studies. Also, telling loose separate cells from tissue that shares walls is a finer cue than these two levels teach, and putting a clump in the "one cell" tray contradicts the picture. The green ball is drawn alone, never clumped (the Chlorella source notes it can also occur "in irregular clumps"). A clump case can return with Slide Files.
- **Motion:** swimmers keep the built seeded paths (at most 30 units a second, turning gently, still while any finger is down). A drifting speck or bubble follows a slow seeded straight drift, also capped at 30 and also still while a finger is down. Still candidates do not move. Nothing is tapped on the drop at levels 5–6, so no target ever moves under a finger.
- **Variety:** seeded from `ctx.rng`: which pair each drop holds, which of the two is ringed, positions, swimmer shapes (round, long, bean), the leaf kind, and the sample order and choice at level 6.
- **Rounds:** **Level 5:** three drops. Across the three there is at least one pair decided at stop 3 (A or B) and pair C at least once, and the ringed speck is alive at least once and not alive at least once. **Level 6:** four slides with every class at least once and at least one sample decided at stop 4 (the green ball). Neither level draws two copies of a sample in one round.

### Screen and controls

- **Ringing:** the companion's ring (a soft dashed circle, at least 120 across at every stop, which follows its speck) marks which speck is asked about. **She never taps a speck**, so the specks' size at stop 2 does not matter for targets.
- **Level 5 buttons:** the four built stop buttons (110) plus three answer buttons, each at least 120 and picture-only. Each speaks its name on touch-down, so no reading is needed: **alive** (a sprouting seed), **not alive** (a pebble) and **can't tell yet** (a lens with a small "?" curl drawn, not lettered).
- **Level 6 trays:** three trays, each at least 120 and picture-only, speaking on touch-down: **one cell** (one round outline with a dot), **many cells** (a block of boxes) and **not cells** (a pebble). Each holds the slides sorted into it.
- **Layout:** `lensLayout(view, 5 | 6)` adds a three-button group. **Landscape:** two columns at the right, the stops (as now) and the three answers or trays beside them. That takes about 242 units of width, which at 1024×768 leaves a lens near 510. **Portrait:** the answer row runs along the bottom edge to the right of the guide's corner, with the stop row above it. That leaves a lens near 470 at 768×1024. A single row of seven does not fit portrait (about 872 units), and stacking the rows above the guide's corner leaves the lens under 360. Either way it **returns null rather than shrink** (buttons under 110 or 120, a lens under 360). The rule test runs it at the four `lands.test.ts` views (landscape, portrait, phone, notch) and fails on null. These widths are arithmetic from the built constants (`STOP_SIZE`, `ANSWER_SIZE`, `GAP`, the corners), not a probe.
- **Music, pause sheet:** as levels 3–4 (Start again replays the seeded round from its first question; Show a hint).

### Ranges

`school` changes from `{4,4}` to `{4,6}`. Every other band is unchanged (`prek` stays `{3,4}`), and nothing is renumbered, so saved levels and pins keep their meaning. Levels 7–8 later extend school to `{4,8}` (decision of 2026-10-23).

### First rounds (authored)

- **Level 5:** drop one holds pair A, with the swimmer ringed. The dial starts at stop 2: two specks drift. "Is this one alive?" She presses **alive** at stop 2: "Could be. What would show it?" (free). She presses **can't tell yet**: "Right, we can't tell yet. What would show it?" (free). She taps stop 3: an edge all round, with parts inside. She presses **not alive**: a boing and "Look: it has parts inside its edge." (one miss). She presses **alive**: "An edge all round and parts inside. It's alive!" Drop two is pair C with the silt ringed: at stop 3 both are tiny dots (one green, one brown), and **can't tell yet** is right-for-now. At stop 4 a ragged edge with nothing inside shows, and **not alive** is right. Drop three is seeded under the round rules.
- **Level 6:** the green thread, the swimmer, the sand and the green ball, in that order. Green thread: at stop 2 she taps **one cell** ("Could be. Turn the dial until you can see its edges.", free). At stop 3 the boxes appear, and **many cells** is right. Swimmer at stop 3: **many cells** is a miss ("Look: one edge all round, with parts inside."), then **one cell** is right. Sand at stop 3: **not cells**. Green ball: at stop 3 the tray taps are free. Show a hint turns the dial to 4, and **one cell** is right.

### Accounting, help and finishing

- **Misses:** only a committed answer at or above the deciding stop that is wrong (level 5: the false verdict or *can't tell yet*; level 6: a wrong tray). Turning the dial and every answer below the deciding stop are free. One miss per wrong press.
- **Glow:** after two misses on one speck or slide, the right button or tray glows. It is a standing glow and counts nothing extra.
- **Hints:** at most one per speck or slide, from Show a hint. It turns the dial to the deciding stop (`helpFor(5|6, …)` returns `{ do: 'turn', stop }`, reusing the built `Help` type), and the companion says the evidence line for what that stop shows (`look.*` / `see.*`). She still presses the answer, as at level 4. If the dial is already at or above the deciding stop, the hint only speaks the line.
- **Supported completion:** a hint plus the glow leave one press. Nothing times out; specks never leave the view.
- **Adaptation:** the shell's rule as built (two smooth rounds with at most one miss and no hints step up within school's `{4,6}`). Assisted finishes are not mastery; the hint counts.
- **Finish:** after the last speck or slide, everything waves once, then `ctx.finish({ misses, hints })`, and the shell gives one sticker. Still no journal entry or discoveries (decision 7). A "first living cell seen" entry needs its own line later.

### Speech (`voice-script.ts`)

New `lens.*` lines (the built keys keep their wording):
- `instruct.alive` ("Is this one alive? Look closer, then choose!")
- `instruct.cells` ("One cell, many cells, or not cells? Look closer, then choose!")
- the button names `say.alive`, `say.not-alive`, `say.cant-tell`, `say.one-cell`, `say.many-cells`, `say.not-cells`
- `could-be`, `right-for-now`, `can-tell-now`
- the evidence lines `look.inside`, `look.empty` and `look.ragged`
- `alive.yes` ("An edge all round and parts inside. It's alive!") and `alive.no` ("Nothing inside its edge. Not alive.")
- `look-closer-edges`
- the evidence lines `see.boxes`, `see.one`, `see.empty`, `see.ragged` and `see.cracks`
- the sorted lines `sorted.one` ("One cell, all by itself."), `sorted.many` ("Lots of cells, side by side.") and `sorted.not` ("No cells at all.")

None of them names a microbe, germ, species, size or number.

### Rule tests (`logic.test.ts`)

- **Candidates:** every evidence set is defined at stops 1–4. Evidence never shrinks as the stop rises, except where a feature leaves the view by the built windows; no level-5 or level-6 evidence leaves. Moving and colour are not in any evidence set.
- **Pairs:** exactly pairs A–C. Each has one alive and one not alive. Both members move or both are still. The deciding stop is the lowest stop where their evidence differs, it matches the table, and at stop 4 the pair always differs. `'cant-tell'` is `'right-for-now'` exactly below the deciding stop.
- **Judging:** at every stop and for every answer and ringed side, `judgeLife` gives the same verdict for `alive` and `not-alive` below the deciding stop (no oracle). At or above it, it misses only on the false verdict or *can't tell yet*, and the truth rule (`edge` and `inside`) agrees with the Truth column. `judgeSort` gives one identical free verdict for all trays below each sample's deciding stop and misses only on wrong trays above it. Each sample's class evidence is drawn at its deciding stop and at stop 4.
- **Rounds:** across 500 seeds, level 5 has three drops that satisfy the round rules, and level 6 has four distinct samples with every class and a stop-4 decider. The authored rounds match their stories.
- **Help:** `helpFor` names the deciding stop. A scripted speck (wrong verdict, Show a hint, Show a hint again, right verdict) counts one miss and one hint. Two wrong presses light the right button.
- **Motion:** drifting candidates stay inside the drop and under 30 units a second, and still candidates do not move.
- **Layout:** `lensLayout` at levels 5 and 6 at the four views gives buttons at least 110 or 120, the lens at least 360, no overlaps with the corners or each other, everything inside `view`, and null rather than smaller.
- **Registry, lands and how-to tests** pass with school `{4,6}`.

### Ghost finger and how-to card

- **Ghost finger:** `autotouch()` at levels 5–6 follows `helpFor`. It taps the deciding stop, then the right button or tray (the bot reads the truth from `logic.ts`), for each speck or slide in turn.
- **How-to card** (`src/content/howto.ts`, added to the existing card):
  - Steps: "Turn the dial until you can see the ringed speck's edge, then choose alive, not alive or can't tell yet" `{ from: 5, to: 5 }`; "Turn the dial until you can see the edges, then put the slide in one cell, many cells or not cells" `{ from: 6, to: 6 }`.
  - Finish: "Every ringed speck answered" `{ from: 5, to: 5 }`; "All four slides sorted" `{ from: 6, to: 6 }`.
  - Notes: "Moving or being green never proves something is alive; the edge and what's inside do" `{ from: 5, to: 6 }`; "Answering before the view can show it is never wrong; it only asks to look closer" `{ from: 5, to: 6 }`; extend the built Show-a-hint note's range from `{ from: 3, to: 4 }` to `{ from: 3, to: 6 }`.
- **Co-play:** "Slide and lens" at level 5: the grown-up rings a speck by pointing, and she says "alive", "not alive" or "can't tell yet" before each turn of the dial. **Off-screen** (spoken tip, no equipment): "Something moving isn't always alive. Leaves blow and bubbles float. What else moves but isn't alive?" Still no microscope, water-collecting, culturing or sunlight instruction (decision 5).
- **Couch:** none. **Rework couplings:** none.

### Check tier (the build)

New interaction on an existing game: typecheck, unit tests (above, plus registry, lands, how-to and voice), and one scripted play through the existing Puddle Lens `browser-check.mjs` case extended to levels 5 and 6. At level 5: one free early guess, one miss at the deciding stop, Show a hint, to the sticker. At level 6: one wrong tray and to the sticker. Also one portrait and one landscape screenshot of level 5's two button groups, `fingerdemo` at levels 5 and 6, and `npm run build` (voice and how-to change).

Device and person checks stay open: whether a six-year-old waits for the evidence or guesses, whether "can't tell yet" feels like a real answer, and how the iPad says the button names. Browser automation establishes none of these.

## Levels 7–8 (definition, 2026-11-06)

Defined 2026-11-06 as slice 4 of the [cells-and-microbes study](../deep-dives/subjects/cells-microbes.md#build-slices-in-order), from its [proposed levels](../deep-dives/subjects/cells-microbes.md#proposed-levels-and-bands) and the [recommendation row](../deep-dives/subjects/RECOMMENDATIONS.md#cells-and-microbes-recommendations). Docs only: no code, voice line or save field changes. It was written against the built game (`src/games/puddle-lens/logic.ts` at `f7424c88`: `CANDIDATES`, `judgeLife`, `SORT_SAMPLES`, `helpFor`, and `lensLayout`'s three-button group for `level >= 5`). The [October 23 decision](#open-decisions) applies: this session's source check (below) stands in for a named biology reviewer, and it places levels 7–8 at the top of `school`.

**Fun action and purpose.** **Level 7, *Wall clue*:** one slide at a time sits under the lens. She turns the dial and answers with one of three picture buttons: **plant cells**, **animal cells** or **can't tell yet**. **Level 8, *Why green?*:** a drop of green water sits under the lens. The companion asks "Why is this water green?", and she turns the dial and answers **tiny green living things**, **green all through the water** or **can't tell yet**. The purpose is the study's upper-school claim. Plant cells have a firm wall that keeps their shape, so **the wall is the plant clue, not the colour** (an onion's skin cells are plant cells with no green parts). For colour, **choose the view that decides** whether the green is in tiny living things or spread through the water itself. Colour stays drawn and is never evidence, as at levels 5–6.

**What these levels do not claim.** They never say microbe, bacteria, germ, illness, dirty or clean. They never name an alga, a species, a size or a number. The study's [level 5–6 simplification](#levels-56-definition-2026-11-05) stands: everything drawn in these fresh samples that shows a cell is alive. Level 8's "all through the water" answer claims only what the closest view shows. It shows **no edges anywhere, even this close**. It never claims nothing is alive there, because some living things are too small for the closest stop. Slide Files takes that limit.

### Source check (this session)

| Claim the tables rely on | Source | How it was read |
| --- | --- | --- |
| Onion skin cells are plant cells with no green parts (no chloroplasts) | [Wikipedia, *Onion epidermal cell*](https://en.wikipedia.org/wiki/Onion_epidermal_cell) | Opened in the [5–6 session](#source-check-this-session); not re-opened |
| The school comparison uses shape and the wall: onion cells are regular, joined together with a wall, while cheek cells are irregular, rounder and separate, with no wall; both show a nucleus | Search summaries of the [Cambridge International resource](https://learning.cambridgeinternational.org/classroom/mod/resource/view.php?id=137084), the [Eduqas practical sheet](https://resource.download.wjec.co.uk/vtc/2016-17/Eduqas%20roundup/Biology/teacher%20sheets/Examination%20of%20animal%20and%20plant%20cells%20using%20a%20light%20microscope.pdf) and school lab write-ups | **Known from search summaries only.** The Eduqas PDF was opened, but its text did not extract. The wording "regular / irregular" and "wall / no wall" is the common mark-scheme pair the summaries agree on |
| A thin water-plant leaf (Elodea) shows cell walls and chloroplasts under a school microscope | [Carolina LabSheets, Elodea](https://knowledge.carolina.com/?p=17486) | Opened: students "will see cell walls and chloroplasts". No magnification is given. The built leaf table (boxes from stop 3, green beads at 4) already fits |
| Green pond water is most often microscopic algae floating in the water, and the colour is in the cells. Natural *dissolved* colour (tannins from soaking leaves) is tea-brown, not green | Search summaries of [MSU Extension, *What is that color in my pond?*](https://canr.msu.edu/news/what-is-that-color-in-my-pond) and the [USGS colour page](https://www.usgs.gov/media/images/natural-water-never-really-clear-sediment-and-tannin-cause-color) (filtering removes suspended colour; dissolved colour stays) | **Known from search summaries only.** It decides the framing below: the "all through" green drop is coloured water, not a natural puddle |
| Spirogyra-like threads show boxes end to end, each with a green spiral, near 100×; a Chlorella-like green ball is only a dot until the closest stop | [Sierra College](https://biosci.sierracollege.edu/resources/mslides-2016/mslides-bio4-pages2016/spirogyra.html), [Freshwater Biodiversity of Bangladesh](https://freshwaterbiodiversity.org.bd/?p=12292) | Opened in the 5–6 session; not re-opened. Used at level 8 only as "tiny green living things", never as plant cells (below) |

### Who is in, who is out

- **Level 7 uses only true plant and animal cells.** The swimmer is neither a plant nor an animal. The green thread and the green ball are algae, which are not plants. Calling any of them "plant" or "animal" would be false, so **none of them appears at level 7**. They stay at levels 5, 6 and 8, where the claim is only "alive" or "living things".
- **The animal sample is cheek cells, as a prepared slide.** It is the school standard beside onion skin, and no other animal tissue was source-checked. Boundary (decision 5): it is drawn as a ready-made slide. No line, card or tip says where it came from, or mentions a mouth, a swab, scraping or how to make one. Its spoken name is never used (below), so the word "cheek" appears only on the grown-ups' how-to card. If the developer would rather no human sample appear, level 7 ships with plants only plus can't tell yet ([open item 1](#open-items-for-levels-78)).
- **Samples are never named aloud at levels 7–8.** "Onion skin" or "a leaf" would give away "plant". The companion asks "Plant cells or animal cells?" about "this slide", and the how-to card names the slides for the grown-up.

### The model, added to `logic.ts`

- **Two new evidence marks**, kept apart from level 6's `boxes`: `wall` (thick, straight edges that fit together like bricks and keep their shape) and `soft-edge` (a thin edge, a rounded uneven outline, each one lying on its own). `boxes` means "many cells sharing edges" at level 6. Accepting it as the plant proof would teach that many cells means plant, so level 7 judges `wall` against `soft-edge` only. `inside` (a dot inside each one) shows on both kinds and decides nothing at level 7. Colour and movement are never evidence (a test).
- **Level-7 slides** (one at a time; the slide stays put while the dial turns):

| Slide | Kind | Stop 1 | Stop 2 | Stop 3 | Stop 4 | Colour | Deciding stop |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `onion-skin` (built level-6 art) | plant | a thin clear piece | a thin clear piece | wall (long boxes) | wall, inside (a faint dot in each) | none | 3 |
| `leaf` (built level-1–6 tables) | plant | the whole leaf | the leaf, edge hairs | wall (the built boxes) | wall, green beads | green | 3 |
| `cheek-cells` (new art) | animal | a faint smear | a faint smear, a few specks | soft-edge, inside (flat rounded shapes, a dot in each, lying apart or overlapping) | soft-edge, inside, larger | pale (no stain is drawn or named) | 3 |

  Below stop 3 the wall cannot be judged, so that is the "can't tell at this power" range. At stop 2 the leaf is green and the others are not; a green-only answer there is still the free prompt.
- **`judgeWall(slide, stop, answer)`**, with `answer` one of `'plant' | 'animal' | 'cant-tell'`, mirrors `judgeLife`:
  - **Below the deciding stop:** `'cant-tell'` gives `'right-for-now'` (the built `lens.right-for-now`). `'plant'` or `'animal'` gives `'could-be'`, free and **the same line for a true and a false guess** (the built `lens.could-be`). An early answer is never an answer key.
  - **At or above it:** the true kind is `'right'` (`wall.yes.plant` or `wall.yes.animal`) and finishes the slide. `'cant-tell'` is a miss, `wall.can-tell-now` ("We can tell now. Look at the edges."). The false kind is a miss with the evidence line for what the view shows, never the verdict. On a plant slide that line is `wall.see.wall` ("Look: thick, straight walls, fitted together like bricks."). On the onion skin, which has no green, it is `wall.see.no-green` ("No green here. But look at the walls: thick and straight."). On the cheek cells it is `wall.see.soft` ("Look: thin, soft edges, and each one lies on its own.").
  - **Truth:** plant exactly when the evidence includes `wall`, and animal exactly when it includes `soft-edge`. A test checks this against the Kind column at every deciding-or-higher stop.
- **Level-8 drops** (one at a time; all three are the same green at stops 1–2, so colour can never separate them):

| Drop | Answer | Stop 1 | Stop 2 | Stop 3 | Stop 4 | Deciding stop |
| --- | --- | --- | --- | --- | --- | --- |
| `green-threads` (built level-6 green thread art, several threads) | living | an even green drop | thin green wisps in paler water | boxes end to end, each with a green spiral, clear water between | the same, larger | 3 |
| `green-balls` (built green-ball art, many) | living | an even green drop | an even green drop | tiny green dots in clearer water | green balls, each with an edge and parts inside, clear water between | 4 |
| `green-water` (coloured water; new art) | all through | an even green drop | an even green drop | an even pale green, nothing in it | an even pale green, no edges anywhere | 4 |

  **Evidence:** `edge`, `inside` and `boxes` (as built), plus a new `even` (colour spread evenly with no edges), drawn only at stop 4 on `green-water`. At stop 3, "no dots" on the green water is **not** evidence, because the green balls are only dots there and smaller things would show nothing. So stop 3 is free on two drops out of three.
  **Framing (from the source check):** natural dissolved puddle colour is tea-brown, not green. So the third drop is **green-coloured water**, drawn as a drop from a small cup on the table at stop 1. No line says how it was coloured, and no tip asks her to colour water ([open item 2](#open-items-for-levels-78)). The question is always "Why is this water green?", never "this puddle".
- **`judgeGreen(drop, stop, answer)`**, with `answer` one of `'living' | 'all-through' | 'cant-tell'`, mirrors `judgeLife`. Below the deciding stop, `'cant-tell'` is right-for-now and either verdict is the same free `lens.could-be`. At or above it, the true answer is `'right'`: `green.yes.living` ("Tiny green living things, lots of them!") or `green.yes.through` ("No edges, even this close. The green is all through the water."). `'cant-tell'` is a miss, `green.can-tell-now`. The false answer is a miss with an evidence line: `green.see.threads` ("Look: little boxes in a thread, each with green inside."), `green.see.balls` ("Look: little green balls, each with an edge and parts inside.") or `green.see.even` ("Look: no edges anywhere, even this close."). **Truth:** living exactly when the evidence shows cells (`boxes`, or `edge` and `inside`), and all through exactly when it shows `even`.
- **Coordination, not duplication.** **Dissolving** belongs to the matter study's proposed [Stir and See](../deep-dives/subjects/matter.md#candidates-and-recommended-order) (and chemistry's [study](../deep-dives/subjects/chemistry.md)). No `lens.*` line says dissolve, mix or particle, explains where the colour went, or draws particle dots (those belong to Particle Lens). **Producers** belong to the ecosystems study and [Food Web Workshop](food-web-workshop.md). Level 8 says only "tiny green living things", never food, sunlight, energy or a food-web role.
- **Motion:** nothing moves at level 7. At level 8 the threads and balls drift with the water under the built rule (at most 30 units a second, still while any finger is down). Nothing is tapped on the slide.
- **Variety:** seeded from `ctx.rng`: the slide or drop order, the leaf kind, cell outlines and overlaps on the cheek slide, thread and ball positions, and wall angles.
- **Rounds:** **Level 7:** three slides, one of each, in seeded order. **Level 8:** three drops, one of each, in seeded order. Neither level shows a sample twice. Both kinds of answer and a stop-4 decider (level 8) come up in every round, so there is no elimination shortcut inside a round beyond the last slide. That is accepted: the last slide still needs its deciding stop.

### Screen and controls

- **Buttons:** the four built stop buttons (110) and `lensLayout`'s three-button group (120 each, picture-only, speaking their name on touch-down). It already serves `level >= 5`, so no layout change is needed, and it stays null rather than shrink at the four views. **Level 7:** **plant cells** (a leaf drawn over a small brick grid), **animal cells** (the companion's paw print) and **can't tell yet** (the built lens with its "?" curl). **Level 8:** **tiny green living things** (three small green balls with a dot in each), **green all through the water** (a cup filled evenly green) and **can't tell yet**.
- **No ring** at levels 7–8: the question is about the whole slide or drop. The paw reference stays on the table edge as at levels 2–6.
- **Music, pause sheet:** as levels 5–6 (Start again replays the seeded round from its first slide; Show a hint).

### Ranges

`school` changes from `{4,6}` to `{4,8}` (the [October 23 decision](#open-decisions): no middle band, Slide Files on `grownup`). Every other band is unchanged, and nothing is renumbered, so saved levels and pins keep their meaning.

### First rounds (authored)

- **Level 7:** onion skin, cheek cells, then the leaf. Onion skin starts at stop 2: a thin clear piece. "Plant cells or animal cells?" She presses **animal** (no green): "Could be. What would show it?" (free). She turns to stop 3: long boxes with thick, straight walls. She presses **animal** again: a boing and "No green here. But look at the walls: thick and straight." (one miss). She presses **plant**: "Thick walls that keep their shape. Plant cells!" Cheek cells at stop 3: thin soft edges, each on its own. **Can't tell yet** is a miss ("We can tell now. Look at the edges."). **Animal**: "Thin, soft edges and no walls. Animal cells!" The leaf: Show a hint turns the dial to 3 and says the wall line, and **plant** is right.
- **Level 8:** green balls, the green water, then the threads. The green balls at stop 3 are tiny dots. She presses **living**: "Could be. What would show it?" (free). Then **can't tell yet**: "Right, we can't tell yet." She turns to 4: balls with edges and parts inside, and **living** is right. The green water at stop 4: she presses **living**, a miss ("Look: no edges anywhere, even this close."), then **all through** is right. The threads: at stop 3 **living** is right.

### Accounting, help and finishing

As levels 5–6, unchanged:
- **Misses:** only a committed wrong answer (or *can't tell yet*) at or above the deciding stop, one per press. Turning the dial and every answer below the deciding stop are free.
- **Glow:** after two misses on one slide or drop, the right button glows. It counts nothing extra.
- **Hints:** at most one per slide or drop, from Show a hint. `helpFor(7 | 8, { slide | drop })` returns `{ do: 'turn', stop }` at the deciding stop, and the companion says that stop's evidence line. She still presses the answer. If the dial is already there, the hint only speaks the line.
- **Supported completion, adaptation, finish:** a hint plus the glow leave one press; nothing times out. The shell's rule steps within `{4,8}`, and assisted finishes are not mastery. After the third slide or drop, `ctx.finish({ misses, hints })` gives one sticker. There is still no journal entry or discovery (decision 7).

### Speech (`voice-script.ts`)

New `lens.*` lines (the built keys keep their wording; `lens.could-be` and `lens.right-for-now` are reused):
- `instruct.wall` ("Plant cells or animal cells? Look closer, then choose!") and `instruct.green` ("Why is this water green? Look closer, then choose!")
- the button names `say.plant`, `say.animal`, `say.living` ("Tiny green living things") and `say.through` ("Green all through the water")
- level 7: `wall.can-tell-now`, `wall.see.wall`, `wall.see.no-green`, `wall.see.soft`, `wall.yes.plant` ("Thick walls that keep their shape. Plant cells!") and `wall.yes.animal` ("Thin, soft edges and no walls. Animal cells!")
- level 8: `green.can-tell-now`, `green.see.threads`, `green.see.balls`, `green.see.even`, `green.yes.living` and `green.yes.through`

None names a sample, microbe, germ, species, size or number, or says dissolve, mix, particle, food or sunlight.

### Rule tests (`logic.test.ts`)

- **Tables:** every level-7 slide and level-8 drop has evidence at stops 1–4, and evidence never shrinks as the stop rises. Colour and movement are in no evidence set. Level 7 holds no swimmer, green thread or green ball (the exclusion is a test). `boxes` is never what decides level 7.
- **No oracle:** at every stop below each deciding stop, `judgeWall` and `judgeGreen` give the same free verdict for both non-*can't-tell* answers, and `'cant-tell'` is right-for-now there and only there.
- **Colour never decides:** every way of answering level 7 by colour alone (green means plant, no green means animal) is free or a miss at some slide, never right on all three. At level 8 all three drops have identical evidence at stops 1–2.
- **Truth rules:** `wall` agrees with plant and `soft-edge` with animal at deciding-or-higher stops, and level 8's cells/`even` rule agrees with its Answer column. The deciding stop is the lowest stop where the truth rule holds.
- **Rounds:** across 500 seeds, both levels have three distinct samples, one of each. The authored rounds match their stories.
- **Help:** `helpFor` names each deciding stop. A scripted slide (wrong kind, Show a hint, Show a hint again, right kind) counts one miss and one hint. Two wrong presses light the right button.
- **Layout and registration:** `lensLayout` at levels 7 and 8 passes the four `lands.test.ts` views (as 5–6). Registry, lands, how-to and voice tests pass with school `{4,8}`.

### Ghost finger and how-to card

- **Ghost finger:** `autotouch()` at levels 7–8 follows `helpFor`. For each slide or drop in turn, it taps the deciding stop, then the right button (truth read from `logic.ts`).
- **How-to card** (added to the existing card):
  - Steps: "Turn the dial until the edges show, then choose plant cells, animal cells or can't tell yet. The slides are onion skin, a leaf and cheek cells" `{ from: 7, to: 7 }`; "Turn the dial until you can tell why the water is green: tiny green living things, or green all through the water. One drop is just coloured water" `{ from: 8, to: 8 }`.
  - Finish: "All three slides answered" `{ from: 7, to: 7 }`; "All three drops answered" `{ from: 8, to: 8 }`.
  - Notes: "The wall is the plant clue, not the colour: onion skin has no green" `{ from: 7, to: 7 }`; "No edges even at the closest look means the green is in the water itself. It doesn't prove nothing is alive there" `{ from: 8, to: 8 }`. Extend the built "Moving or being green never proves…", "Answering before the view can show it…" and Show-a-hint notes to `to: 8`.
- **Co-play:** "Guess first" at level 7: before each turn of the dial, the grown-up and she both say plant, animal or can't tell yet. **Off-screen** (spoken tip, no equipment): "Look at a leaf and a piece of lettuce. Which bends, and which stays stiff? Plants are stiff because of their walls." No microscope, water-collecting, colouring, culturing or body-sample instruction (decision 5).
- **Couch:** none. **Rework couplings:** none.

### Check tier (the build)

New interaction on an existing game (two new judge rules, three new drawings, new buttons in the built group): typecheck, unit tests (above, plus registry, lands, how-to and voice), and one scripted play through the existing Puddle Lens `browser-check.mjs` case extended to levels 7 and 8. At level 7: one free early answer, one miss at the deciding stop, Show a hint, to the sticker. At level 8: one wrong verdict at stop 4 and to the sticker. Also one portrait screenshot of the level-7 cheek slide and level-8 green water at stop 4, `fingerdemo` at levels 7 and 8, and `npm run build` (voice and how-to change).

Device and person checks stay open: whether an eight-to-ten-year-old uses the wall rather than the green, whether "green all through the water" reads as a real answer, and how the iPad says the button names. Browser automation establishes none of these.

### Open items for levels 7–8

Defaults are set so the build can proceed; each is a reversible content call, not a gate.

1. **Cheek cells.** Default: drawn as a prepared slide with no origin story, named only on the grown-ups' card. Alternative: plants only at level 7 (onion skin, leaf, and a can't-tell-yet slide), losing the animal half of the comparison.
2. **Coloured water.** Default: a drop from a small cup of green-coloured water, with no line about how it was coloured. Alternative: replace it with tea-brown leaf water and ask "Why is this water coloured?". That only works if a brown living case (for example diatoms) is source-checked, so that colour still never decides.
3. **A second animal sample**, a red-onion decoy or a dead-cell case: the red-onion decoy and the dead-cell case (cork) are [defined in Slide Files](#slide-files-levels-911-definition-2026-11-16) (2026-11-16); a second animal sample is still not defined.

## Slide Files, levels 9–11 (definition, 2026-11-16)

Defined 2026-11-16 as slice 5 of the [cells-and-microbes study](../deep-dives/subjects/cells-microbes.md#build-slices-in-order), from its [grown-up row](../deep-dives/subjects/cells-microbes.md#an-answer-for-every-audience) and the [recommendation row](../deep-dives/subjects/RECOMMENDATIONS.md#cells-and-microbes-recommendations). Docs only: no code, voice line, band or save field changes. It was written against the built game (`src/games/puddle-lens/logic.ts` at `531c92ef`: `Evidence`, `CANDIDATES`, `judgeLife`, `WALL_SLIDES`, `judgeWall`, `helpFor`, `LEVELS`, and `lensLayout`'s three-button group of 120-unit answers at a 12-unit gap). The [October 23 decision](#open-decisions) applies: this session's source check (below) stands in for a biology reader, and Slide Files sits on `grownup` (13 and up).

**Fun action and purpose.** A case folder lies beside the lens with an unknown slide. **Level 9, *Name the slide*:** three field-guide cards show what the slide might be; she turns the dial and taps the card that the view leaves standing, or **can't tell yet**. **Level 10, *Measure it*:** a scale bar sits in the view; she turns the dial until both ends of the thing show beside the bar, then chooses its length from three sizes ten times apart. **Level 11, *Open cases*:** the cases of level 9, except that some cannot be closed by any stop on this lens, and **not enough evidence** is then the right way to close the file. The purpose is the study's grown-up claim: **choose the view that decides, read size from the bar and not from how big it looks, and say so when the instrument cannot settle it.** Turning the dial is always free, and the fewest views earns nothing extra.

**What changes from levels 5–8, and what does not.**
- The [levels 5–6 simplification](#levels-56-definition-2026-11-05) ("everything drawn that shows a cell is alive") ends at level 11: the cork slide is walls with nothing inside, cells that are no longer alive.
- Level 8's limit is taken up, as that section promised: a thing can be too small for the closest stop to show an edge or an inside, and then this lens cannot say whether it is alive.
- Sizes are spoken and drawn for the first time, in micrometres, at level 10 only.
- Still never said or drawn: microbe, bacteria, germ, illness, dirty, clean, a species name, a magnification number, or where any slide came from. Decision 6 stands (faceless science drawings). The tiny living candidate is "a living thing too small to show its inside", never a named kind ([open item 1](#open-items-for-slide-files)).
- Colour and movement are drawn and are never evidence, as before.

### Source check (this session)

| Claim the tables rely on | Source | How it was read |
| --- | --- | --- |
| A light microscope cannot separate details closer than about 0.2 µm, and more magnification past that shows nothing new | [Wikipedia, *Optical microscope*](https://en.wikipedia.org/wiki/Optical_microscope) | Opened: "typically limited to around 200 nanometers"; "While larger magnifications are possible no additional details of the object are resolved" |
| The smallest living cells (0.4–10 µm) show their overall shape under a light microscope, but "their internal structures are too small to be resolved" | [Norton, *Microbiology: The Human Experience*, 3.1 Observing Microbes](https://nerd.wwnorton.com/ebooks/epub/michum3/EPUB/content/3.1-chapter03.xhtml) | Opened. This is the whole basis of the open cases: a dot about 1 µm across shows no edge detail and no inside. Whether such a dot shows at all at a school microscope's closest lens is disputed in search summaries (a Vanderbilt lesson says not at 400×); the drawing is a faint dot, and no line says how close stop 4 is |
| Clay grains are 2 µm and smaller; silt is about 2–63 µm; medium sand is 0.2–0.63 mm | [Wikipedia, *Grain size*](https://en.wikipedia.org/wiki/Grain_size) | Opened (the Wentworth table and the ISO 14688-1 table). A clay speck and the smallest living things are the same size, which is why the open case is honest |
| Jiggling is not evidence of life | [Emory, *Brownian Motion* reading](https://faculty.college.emory.edu/sites/weeks/squishy/reading1.html) | Opened in the [5–6 session](#source-check-this-session); not re-opened |
| A micrometre is a thousandth of a millimetre | [Wikipedia, *Micrometre*](https://en.wikipedia.org/wiki/Micrometre) | Opened 2026-11-17 (SF2): "one millionth of a metre (or one thousandth of a millimetre, 0.001 mm...)". Said on the level-10 instruction |
| A paramecium-like swimmer is 0.06–0.3 mm long | [Wikipedia, *Paramecium*](https://en.wikipedia.org/wiki/Paramecium) | Opened: "range in size from 0.06 mm to 0.3 mm in length". The swimmer is drawn at 200 µm |
| A small round green alga is one cell 2–12 µm across | [Freshwater Biodiversity of Bangladesh, *Chlorella vulgaris*](https://freshwaterbiodiversity.org.bd/?p=12292) | Opened in the 5–6 session; not re-opened. The green ball is drawn at 10 µm |
| A flattened cheek cell measures about 50 µm across | A worked eyepiece-scale example in the Cambridge International AS and A Level Biology coursebook (20 eyepiece units at 2.5 µm each) | **Known from a search summary only**; the book page was not opened. Not opened for SF2 either, so the cheek cell is left out of level 10 |
| Cork is dead at maturity and air-filled, and it is what Hooke looked at when he named the cell | [Wikipedia, *Cork cambium*](https://en.wikipedia.org/wiki/Cork_cambium) ("dead at maturity; air-filled"), [Wikipedia, *Cork (material)*](https://en.wikipedia.org/wiki/Cork_(material)) ("examined microscopically by Robert Hooke, which led to his discovery and naming of the cell"; "filled with a gas mixture similar to air") | Both opened |
| Onion skin cells have a wall, a nucleus and a large vacuole and no chloroplasts; red onion skin is "naturally pigmented" | [Wikipedia, *Onion epidermal cell*](https://en.wikipedia.org/wiki/Onion_epidermal_cell) | Opened. That the red is a pigment held in the vacuole comes from a search summary of [Collings 2019](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6963288/) only; no line says where in the cell the colour is |

**Not sourced, so not used:** the length of an onion skin cell (no opened page gives it; onion skin is never measured at level 10), and any green living thing too small for the closest stop (so level 8's green water is not reopened as an open case; [open item 3](#open-items-for-slide-files)).

### The model, added to `logic.ts`

- **One table for all three levels**, `FILE_SAMPLES`, row for row below. It restates the built evidence of the samples it reuses (a test checks each reused row against `CANDIDATES` and `WALL_SLIDES`) and adds three. Evidence is listed per stop, and nothing shows at stops 1–2 on any row, so those stops never decide.

| Sample | Field-guide card says | Stop 3 | Stop 4 | Drawn length | Motion | Art |
| --- | --- | --- | --- | --- | --- | --- |
| `swimmer` | a swimmer: one living cell | edge, inside | edge, inside, hairs | 200 µm | swims | built |
| `green-ball` | a green ball: one living cell | none (a dot) | edge, inside | 10 µm | still | built |
| `silt` | a grain of silt | none (a dot) | ragged | none used | still | built |
| `mud-speck` | a mud speck | ragged | ragged | none used | drifts | built |
| `bubble` | an air bubble | edge, empty | edge, empty | none used | drifts | built |
| `onion-skin` | living plant cells | wall | wall, inside | none used | still | built |
| `cheek-cells` | animal cells | soft-edge, inside | soft-edge, inside | 50 µm (one cell) | still | built |
| `sand-grain` | a grain of sand | cracks | cracks | 300 µm | still | built (the sand sample's single grain) |
| `cork` | cells no longer alive: walls only | wall | wall, empty | none used | still | **new**: small even boxes, thick walls, nothing in any box |
| `red-onion` | living plant cells (the card is the `onion-skin` card) | wall | wall, inside | none used | still | **new**: the onion-skin drawing filled purple |
| `tiny-living` | a living thing too small to show its inside | none | dot | 1 µm | drifts or jiggles | **new**: a faint dot, the same drawing as `tiny-clay` |
| `tiny-clay` | a speck of clay | none | dot | 1 µm | drifts or jiggles | **new**: the same faint dot |

- **One new evidence mark, `dot`:** something is there, with no edge detail and no inside to see even at the closest stop. `tiny-living` and `tiny-clay` have identical evidence, drawing and motion at every stop (a test), and the unknown in an open case is drawn from one shared "tiny dot" drawing with no hidden truth: **the model does not know which it is either.**
- **`empty` inside a `wall`** is this model's mark for a cell whose contents are gone. It is a stated simplification: real living cells can look empty in a poor view, so the line says "nothing inside any of them", about the whole slide.
- **Field-guide cards.** Each candidate card is an ink-line drawing with no colour: the candidate at stop 3 and at stop 4, side by side. The cards are how a player knows what a candidate would look like, so that ruling one out is reasoning and not a guess. Colour is left off the cards so that the purple of `red-onion` and the green of `green-ball` match nothing.
- **Cases** (enumerated; a case is an unknown and three candidates, one of which is the unknown's own row, except in open cases):

| Case | Level | Unknown | Candidates | Ruled out at stop 3 | Closes at | Right close |
| --- | --- | --- | --- | --- | --- | --- |
| N1 | 9 | `green-ball` | `green-ball`, `silt`, `bubble` | `bubble` | 4 | `green-ball` |
| N2 | 9 | `bubble` | `bubble`, `swimmer`, `mud-speck` | `swimmer`, `mud-speck` | 3 | `bubble` |
| N3 | 9 | `cheek-cells` | `cheek-cells`, `onion-skin`, `swimmer` | `onion-skin`, `swimmer` | 3 | `cheek-cells` |
| N4 | 9 | `onion-skin` | `onion-skin`, `cheek-cells`, `mud-speck` | `cheek-cells`, `mud-speck` | 3 | `onion-skin` |
| N5 | 9 | `silt` | `silt`, `green-ball`, `swimmer` | `swimmer` | 4 | `silt` |
| N6 | 9 | `swimmer` | `swimmer`, `bubble`, `green-ball` | `bubble`, `green-ball` | 3 | `swimmer` |
| O1 | 11 | the tiny dot, drifting | `tiny-living`, `tiny-clay`, `bubble` | `bubble` | 4 | **not enough evidence** |
| O2 | 11 | the tiny dot, jiggling | `tiny-living`, `tiny-clay`, `swimmer` | `swimmer` | 4 | **not enough evidence** |
| O3 | 11 | `cork` | `cork`, `onion-skin`, `cheek-cells` | `cheek-cells` | 4 | `cork` |
| O4 | 11 | `red-onion` | `onion-skin` (its card), `cork`, `cheek-cells` | `cheek-cells` | 4 | `onion-skin` card |
| O5 | 11 | `green-ball` | `green-ball`, `tiny-living`, `silt` | none | 4 | `green-ball` |

  O5 is the foil to O1 and O2: a dot at stop 3 that *does* resolve at stop 4. O2 is the foil to movement: it jiggles and still cannot be called alive.
- **`survivors(case, stop)`**: the candidates whose evidence at that stop equals the unknown's evidence at that stop. It never grows as the stop rises (a test), and at stops 1–2 it is all three.
- **`judgeCase(case, stop, answer)`**, with `answer` a candidate or `'cant-tell'`:
  - **A candidate the view has already ruled out** is a miss at any stop, with the evidence line for what the view shows (never the verdict): the built `lens.look.*`, `lens.see.*` and `lens.wall.see.*` lines, plus `file.see.only-dot` (the view shows no detail yet and the card would), `file.see.dot` and `file.see.walls-empty` below. No case lets a ruled-out card fit again at a higher stop (a test), so the stop-by-stop comparison is all the judge needs.
  - **A surviving candidate while more than one survives**, below stop 4: free, the built `lens.could-be`, the same line for a true and a false guess.
  - **`'cant-tell'` while more than one survives**, below stop 4: `'right-for-now'` (the built line). The file stays open.
  - **One survivor:** naming it is `'right'` and closes the file. `'cant-tell'` is a miss, `file.can-tell-now` ("We can tell now. Compare the view with the cards.").
  - **Stop 4 with more than one survivor (open cases only):** `'cant-tell'` is `'right'` and closes the file as **not enough evidence** (`file.yes.open`). Naming either survivor is a miss, `file.see.dot` ("Look: a dot, with no edge and nothing inside to see. Two of the cards look just like it."). At stop 4 the third button's picture changes from the lens with its "?" to a closed folder with a "?", and its spoken name from "can't tell yet" to "not enough evidence".
- **Level 10, `measure(sample, stop)`**. The measured samples are `swimmer` (200 µm), `green-ball` (10 µm), `sand-grain` (300 µm) and one `cheek-cells` cell (50 µm, if its source is opened).
  - **The bar.** From the stop where the sample first shows evidence, a white bar with dark ends sits under the view, labelled and spoken as one of **1 mm, 100 µm, 10 µm or 1 µm**. The built stops are separately drawn views, not one fixed magnification (stop 4 draws the swimmer 1.7 times its stop-3 size and the green ball far more), so the bar is computed per view: `unitsPerMicron(sample, stop)` is the drawn length in units divided by the table length, and the bar is the largest of the four values whose drawn length is between 60 and 240 units. The bar is what keeps each view honest, as on a printed micrograph, and the how-to card says so.
  - **The measuring stop** is the lowest stop where the sample shows evidence and fits whole in the view: 3 for the swimmer and the sand grain, 4 for the green ball, 3 for the cheek cell.
  - **Choices:** three lengths ten times apart, the table length in the middle or at an end by seed: for 200 µm, "20 µm", "200 µm" and "2 mm". A test checks that the right choice lies inside the sourced range and both wrong choices lie outside it.
  - **`judgeSize(sample, stop, choice)`**: below the measuring stop every choice is free, `file.need-ends` ("Could be. You need to see both ends beside the bar."). At or above it the right choice is `'right'` (`file.yes.size`, with the count: "About two bars, and each bar is a hundred micrometres: two hundred micrometres."). A wrong choice is a miss with `file.see.bars` ("Count the bars along it. Each bar is a hundred micrometres."), which names the bar and never the answer.
  - There is no can't-tell button at level 10: the three answers are the three lengths.
- **Motion:** as built (at most 30 units a second, still while a finger is down). The tiny dot's jiggle in O2 is a seeded wobble of at most 6 units about its drift path. Nothing on the slide is tapped.
- **Rounds.** Each level is three files. **Level 9:** three of N1–N6 with no unknown twice and at least one that closes at stop 4. **Level 10:** three of the measured samples. **Level 11:** three of O1–O5 with one or two open cases (never none, never all three), so the open close is neither automatic nor absent. Seeded from `ctx.rng`: the cases, their order, the order of the three cards, and positions.

### Screen and controls

- **Answers.** Levels 9 and 11 need four: three cards and the can't-tell button. `lensLayout` gains a four-answer group in the space the three 120-unit answers use today: four at 87 units with the built 12-unit gap (384 units either way), allowed because `grownup` targets may be 64 or more. It returns null rather than go below 64. Level 10 keeps the built three-button group at 120. The four stop buttons stay 110.
- **Cards speak.** Touch-down on a card speaks its field-guide name; nothing needs reading. The level-10 lengths are spoken in full ("two hundred micrometres"), with the label "200 µm" drawn.
- **The folder.** A closed file shows a small stamp on the folder at the table edge: the chosen card, the length, or "not enough evidence". It is decoration for this round only; nothing is saved.
- **No ring, the paw reference, music and the pause sheet:** as levels 7–8.

### Ranges and band

`bands` gains `'grownup'`, and `LEVELS` gains `grownup: { min: 9, max: 11 }`. Every other band is unchanged and nothing is renumbered, so saved levels and pins keep their meaning. A grown-up starts at level 9; levels 5–8 remain the school ladder ([open item 2](#open-items-for-slide-files)). The game stays in Bubble Beach; the lands test decides whether the land's `grownup` page still fits, and a full page pages rather than shrinks. `PLANS` gains three names: "Name the slide: look closer, then tap the card the view leaves standing", "Measure it: look closer, then read its length from the scale bar" and "Open cases: name the slide, or close the file as not enough evidence".

### First rounds (authored)

- **Level 9:** N2, N5, N3. The bubble file opens at stop 2 with nothing to compare. She taps **a swimmer**: "Could be. What would show it?" (free). At stop 3 the view shows a thick edge and an empty middle. She taps **a swimmer** again: a boing and "Look: a thick edge, and nothing inside." (one miss). **An air bubble** closes the file. The silt file: at stop 3 it is a dot; **a swimmer** is a miss (its card shows an edge and an inside at stop 3, and the view is only a dot: "Look: only a dot so far. That card would show more by now."), **can't tell yet** is right for now, and at stop 4 the ragged grain closes it as **a grain of silt**. The cheek file: Show a hint turns to stop 3 and says the soft-edge line; **animal cells** is right.
- **Level 10:** the swimmer, the green ball, the sand grain. The swimmer at stop 2: she taps "2 mm": "Could be. You need to see both ends beside the bar." (free). At stop 3 the bar says 100 µm and the swimmer is two bars long. "20 µm" is a miss ("Count the bars along it. Each bar is a hundred micrometres."); "200 µm" is right. The green ball needs stop 4, where the bar says 10 µm and the ball is one bar across. The sand grain at stop 3 is three 100 µm bars.
- **Level 11:** O3, O1, O5. Cork at stop 3 shows walls; **animal cells** is a miss; **can't tell yet** is right for now. At stop 4 every box is empty: **living plant cells** is a miss ("Look: walls, and nothing inside any of them."), and **walls only** closes it ("Walls, and nothing inside. These were cells once. They aren't alive now."). The tiny dot at stop 4 is still a dot. She taps **a living thing too small to show its inside**: a miss ("Look: a dot, with no edge and nothing inside to see. Two of the cards look just like it."). **Not enough evidence** closes it: "Right. Even this close, two cards fit. This lens can't settle it." The green ball: a dot at stop 3, and at stop 4 an edge and parts inside, so **a green ball** is right and not enough evidence would be a miss.

### Accounting, help and finishing

As levels 5–8, with one addition:
- **Misses:** a ruled-out card at any stop; **can't tell** when one card survives; a surviving card at stop 4 of an open case; a wrong length at or above the measuring stop. One per press. Turning the dial, a surviving card below the close, and every length below the measuring stop are free.
- **Views are never counted.** The fewest views earns nothing, and looking at every stop costs nothing.
- **Glow:** after two misses on one file, the right answer glows (at stop 4 of an open case, the folder button).
- **Hints:** at most one per file. `helpFor(9 | 10 | 11, file)` returns `{ do: 'turn', stop }` at the closing or measuring stop, and the companion says that stop's evidence line. On an open case the hint turns to stop 4 and says `file.see.dot`; she still presses the close.
- **Supported completion, adaptation, finish:** a hint and the glow leave one press; nothing times out. The shell's rule steps within `{9,11}`. After the third file, `ctx.finish({ misses, hints })` gives one sticker. No journal entry or discovery (decision 7).

### Speech (`voice-script.ts`)

New `lens.file.*` lines (built keys keep their wording and are reused where the table says so):
- `instruct.name` ("What is on this slide? Look closer, then choose a card."), `instruct.size` ("How long is it? Find the view that shows both ends beside the bar. A micrometre is a thousandth of a millimetre.") and `instruct.open` ("What is on this slide? If no view can settle it, close the file.")
- the card names in the table's second column, and `say.open` ("Not enough evidence")
- `can-tell-now`, `need-ends`, `see.bars` (one per bar value), `see.only-dot`, `see.dot`, `see.walls-empty`, `yes.size` (slotted with the count and the bar), `yes.cork`, `yes.open`, and one `yes.*` line per closing card ("An air bubble: a thick edge and nothing inside.")
- the bar values, spoken on touch-down of the bar: "one millimetre", "a hundred micrometres", "ten micrometres", "one micrometre"

None says microbe, bacteria, germ, a species, a magnification, or where a slide came from. The slotted `yes.size` line falls to device speech until slotted clips exist.

### Rule tests (`logic.test.ts`)

- **Table:** every row has evidence at stops 3–4 and none at 1–2; evidence never shrinks as the stop rises; reused rows equal the built tables; colour and motion are in no evidence set; `tiny-living` and `tiny-clay` are identical in evidence, drawing id and motion.
- **Cases:** `survivors` never grows with the stop. Each of N1–N6, O3, O4 and O5 has exactly one survivor at its closing stop and more than one just below it, and the survivor is the "Right close" column. O1 and O2 have exactly two survivors at stop 4, both tiny. Every "Ruled out at stop 3" cell matches `survivors`.
- **No oracle:** below a file's close, naming any surviving card gives the same free verdict, and `'cant-tell'` is right-for-now there and only there; on an open case `'cant-tell'` at stop 4 is `'right'` and on every other case it is a miss.
- **Movement and colour never decide:** answering O2 "alive because it moves", or O4 by its purple, is never right.
- **Measure:** for every measured sample and stop, the bar is one of the four values and 60–240 units long; the drawn length over `unitsPerMicron` equals the table length; the right choice is inside the sourced range and the wrong ones outside; below the measuring stop every choice is free.
- **Rounds:** across 500 seeds, level 9 has three distinct unknowns and a stop-4 close; level 11 has one or two open cases; the authored rounds match their stories.
- **Help and layout:** `helpFor` names each closing or measuring stop; a scripted file (ruled-out card, hint, hint again, right card) counts one miss and one hint; the four-answer group passes the four `lands.test.ts` views at 87 units and is null rather than under 64. Registry, lands, how-to and voice tests pass with `grownup: {9,11}`.

### Ghost finger and how-to card

- **Ghost finger:** `autotouch()` at levels 9–11 follows `helpFor`: for each file it taps the closing or measuring stop, then the right answer read from `logic.ts` (the folder button on an open case).
- **How-to card** (added to the existing card):
  - Steps: "Turn the dial, compare the view with the three cards, and tap the one still standing" `{ from: 9, to: 9 }`; "Turn the dial until both ends show beside the scale bar, then choose the length" `{ from: 10, to: 10 }`; "Name the slide, or at the closest view close the file as not enough evidence" `{ from: 11, to: 11 }`.
  - Finish: "All three files closed" `{ from: 9, to: 11 }`.
  - Notes: "Each card shows the thing at the two microscope stops. A card the view already contradicts is a miss; a card that still fits is free until only one is left" `{ from: 9, to: 11 }`; "The views are drawings, not one fixed magnification: trust the bar, not how big it looks. A micrometre (µm) is a thousandth of a millimetre" `{ from: 10, to: 10 }`; "Some things are too small for any view here to show an edge or an inside. Then nobody can say from this lens whether they are alive, and saying so is the right answer" `{ from: 11, to: 11 }`; "Looking at more views never costs anything" `{ from: 9, to: 11 }`.
- **Co-play:** "Second opinion": one person names a card and the stop that would prove it before the dial turns; the other turns and checks. **Off-screen** (spoken tip, no equipment): "Find a scale bar or a ruler in a photo, on a map or on a packet, and work out how big one thing in the picture really is." No microscope, collecting, culturing or body-sample instruction (decision 5).
- **Couch:** none. **Rework couplings:** none.

### Build slices and check tiers

One session each, in this order. Each widens `grownup` only as far as it builds, and each owes the source check for its own spoken lines.

1. **SF1, level 9 *Name the slide*** (built 2026-11-16, PR #1733; new-interaction tier with a band added): `FILE_SAMPLES` for the built samples, the N cases, `survivors`, `judgeCase`, the field-guide cards, the four-answer group, `bands` and `grownup: {9,9}`. Typecheck, unit tests (above, plus registry, lands, how-to and voice), one scripted play at 9 with one free card, one ruled-out card, Show a hint and the sticker, one portrait screenshot of a file at stop 3 with its cards, `fingerdemo` at 9, `npm run build`.
2. **SF2, level 10 *Measure it*** (built 2026-11-17, PR #1736; new-interaction tier): the bar, `unitsPerMicron`, `judgeSize`, the length buttons; `grownup: {9,10}`. Typecheck, rule tests, one scripted play at 10 with one free length and one wrong length, one portrait screenshot of the swimmer beside its bar, `fingerdemo` at 10, `npm run build`. Opens a source for the cheek-cell length or leaves the cheek cell out.
3. **SF3, level 11 *Open cases*** (built 2026-11-17, PR #1739; after SF1 and SF2; new-levels tier with three new drawings): `cork`, `red-onion`, the tiny dot, `dot`, the O cases and the folder button; `grownup` to `{9,11}` (SF2 has landed, so `{9,10}` widens to `{9,11}`). Typecheck, rule tests, one browser play at 11 with one named survivor on an open case and the not-enough-evidence close, one portrait screenshot of the tiny dot at stop 4, `fingerdemo` at 11, `npm run build`.

### As built (SF1, level 9, 2026-11-16)

Two departures from the text above, and the rest as built.

1. **Card size.** Cards are full-size 120-unit answers wherever four fit (they do on tablet landscape, tablet portrait, phone landscape and upright phone). `lensLayout` falls back to the defined 87 units (four in the space of three) only where four at 120 do not fit, and returns null rather than go under 87. Reason: at 87 the two ink views on each card were hard to read in the first screenshot.
2. **Name before verdict line.** On a free or missed card the card's spoken name is heard out before the line about the view (levels 5–8 let the verdict cut the name), because the name is the only non-visual way to know a card. The miss count and boing are immediate, input is never held, and the line is skipped if the dial has moved or anything else was said meanwhile. The closing card's own `yes` line names it.

Also as built: a ruled-out bubble's line is the built `lens.look.empty` ("Look: just an edge, and nothing inside."), not the paraphrase above. Eight sample rows exist (swimmer, green-ball, silt, mud-speck, bubble, onion-skin, cheek-cells, sand-grain), but sand-grain has no card or case at level 9. Cases N1–N6 are built; a round is three files (authored N2, N5, N3). The 16 `lens.file.*` voice lines restate claims already spoken at levels 5–8 and checked by this definition's source check; no new source was opened. The co-play and off-screen tips are unchanged in the module (the off-screen scale-bar tip belongs to level 10; `coplayHint` shows only at lap and toddler). The how-to notes are scoped `{9,9}` until levels 10–11 exist. Not built (SF2, SF3): `dot`, cork, red onion, the tiny dot, open cases, the folder button, the scale bar and length buttons.

### As built (SF2, level 10, 2026-11-17)

Seven departures from the text above, and the rest as built (`grownup` is now `{9,10}`; no other band moved).
1. **No cheek cell.** No source for its 50 µm length was opened, so level 10 measures three things (the swimmer 200 µm, the green ball 10 µm, a sand grain 300 µm), authored in that order, with the swimmer's buttons 20 µm, 200 µm and 2 mm. The cheek-cell source row stays "not opened".
2. **One fixed closing line per sample**, not a slotted line ("About two bars, and each bar is a hundred micrometres: two hundred micrometres."), so each gets a generated clip. A rule test checks that the bar count is the same at every stop that shows a bar.
3. **The 60–240 limit is in art units** (the lens view's radius is 200), not screen units.
4. **Drawings.** The sand grain has its own level-10 drawing, scaled to exactly 300 units at stop 3 and 660 (cropped) at stop 4, and lifted to clear the bar. The swimmer's path is drawn in to 0.6 of its level-9 reach so both ends stay in view at stop 4.
5. **Show a hint** turns to the measuring stop and says the count-the-bars line for the bar there (one counted hint per file).
6. **Name before verdict line**, as at level 9: a free or missed length's spoken name is heard out before the line about the view. The bar is silent while a file closes.
7. **Off-screen tip.** The scale-bar tip is now the module's `grownup` off-screen line.

Also as built: the bar is drawn from the first stop where the thing shows evidence (`MEASURED`, `unitsPerMicron`, `barAt`), and touching it speaks its value. The true length is in a seeded place, never the same place on all three files. Every length is free below the measuring stop (3 for the swimmer and the grain, 4 for the green ball) with `lens.file.need-ends`; at or above it a wrong length is a miss whose line names the bar and never the answer. Glow after two misses. The folder is stamped with each closed length (this round only, nothing saved); one sticker, no journal entry. 28 new `lens.*` voice lines. The instruction line says "A micrometre is a thousandth of a millimetre", from the source row above. **For SF3:** the how-to notes are scoped `{9,9}` or `{9,10}` by level, so SF3 widens or adds notes for level 11; the `grownup` off-screen line is the scale-bar tip and still fits; cork, red onion, the tiny dot, the O cases and the folder button are all still to build.

### As built (SF3, level 11, 2026-11-17)

Six departures from the text above, and the rest as built (`grownup` is now `{9,11}`; no other band moved, nothing renumbered). Plan name: "Open cases: name the slide, or close the file as not enough evidence".
1. **A walls-inside line.** `lens.file.see.walls-inside` ("Look: walls, and something inside each one.") is used where a cork card is on the table and the view is onion skin at stop 4 (O4), because the built wall line fits cork too.
2. **Red onion's own closing line.** `lens.file.yes.red-onion` ("Living plant cells: thick walls, and something inside each one. The colour was never the clue.") rather than the plain onion-skin line.
3. **The tiny dot is drawn** as a small speck at stop 3 (the table says "none") and a slightly larger faint dot at stop 4, nothing at the hand lens, so the built "only a dot so far" line is true at stop 3. Its evidence at stop 3 is still none.
4. **The jiggle (O2)** is at most 6 art units about the drift path and slow, so drift plus wobble stays under the built 30-units-a-second limit (a test checks it). It shows at the two microscope stops.
5. **Cork and red-onion slides** at stops 1–2 are a brown or purple piece seen whole (the onion-skin piece recoloured).
6. **How-to card.** Three level-11 notes (too small to tell; the folder button's rule; colour and movement never decide); the level-9 notes on cards, hints and free looking now run 9–11.

Model: new evidence mark `dot`; four new sample rows, `cork` (wall; wall and empty), `red-onion` (the same evidence as onion-skin), `tiny-living` and `tiny-clay` (identical: nothing, then `dot` at stop 4; both drift). Cases O1–O5 are as the table. `FILE_CASE_IDS` stays level 9's six; `OPEN_CASE_IDS` is level 11's five. The open unknown is its own id `tiny-dot`, which shows what both tiny rows show, so the model holds no hidden truth. Also `rightClose`, `isOpenCase`, `caseSeeLine`, `openRoundFor`, `jiggleAt`. `judgeCase`: at stop 4 with more than one card standing, the fourth answer is right (`lens.file.yes.open`) and naming either card is a miss (`lens.file.see.dot`); elsewhere unchanged.

Rounds are three of O1–O5 with one or two open cases (authored O3, O1, O5: cork, the drifting dot, the green ball). The screen and layout are level 9's, four answers. At stop 4 on every level-11 file the fourth button's picture changes from the lens with "?" to a closed folder with "?" and is spoken "Not enough evidence." (on every file, so the button never shows which files are open). The case folder is stamped with the closing card, or a question mark for not enough evidence (this round only, nothing saved). The glow after two misses lands on the folder button at stop 4 of an open case. Show a hint turns to stop 4 and says the view line (the dot line on an open case), one counted hint per file; the ghost finger turns to stop 4 and taps the right close. One sticker, no journal entry. Eleven new `lens.file.*` lines (`instruct.open`, `card.cork`, `card.tiny-living`, `card.tiny-clay`, `say.open`, `see.dot`, `see.walls-empty`, `see.walls-inside`, `yes.cork`, `yes.red-onion`, `yes.open`), all device speech; none says microbe, bacteria, germ, a species, a magnification or where a slide came from, and none says the dot is or is not alive (a test).

**Source check:** no new source was opened. The new lines restate rows already opened (cork, onion skin, the smallest cells, clay size).

Incidental, under the ownership rule: the question-curl drawing is one shared helper (the can't-tell icon, the folder button and the stamp); the card brick drawing is one helper shared by the onion and cork cards; the browser suite's `card` helper is shared by levels 9 and 11; `levels9.test.ts` and `levels10.test.ts` were adjusted to the widened types and range (behaviour unchanged).

### Open items for Slide Files

Defaults are set so the builds can proceed; each is a reversible content call, not a gate.

1. **Naming the smallest living things.** Default: "a living thing too small to show its inside", with no named kind, keeping decision 6's line well clear. Alternative: name them on the grown-ups' how-to card only.
2. **Where a grown-up starts.** Default: `grownup: {9,11}`. Alternative: `{7,11}` with `order` putting 9–11 first, so *Wall clue* and *Why green?* are reachable from Lantern Lodge play without a pin.
3. **Reopening the green water.** Not defined: "green all through" against "green living things too small for this lens" needs an opened source that such things exist and how they would look at the closest stop.
4. **Reference cards.** Default: cards show each candidate at stops 3 and 4. Whether that makes a file a picture match rather than a decision is a question for play; the alternative is cards that show only the closest view.
5. **A staged slide** (the study's "power and stage": moving the slide to another spot): **defined 2026-12-07 as [level 12, Move the slide](puddle-lens-staged-slide.md)** (three spots, the thing never in the middle, and the folder button a miss on plain water); not built. Levels 1–11 are each one fixed spot.
