# Outcrop Detective, levels 1–6 (definition)

**Built:** levels 1–2 (branch `claude/outcrop-detective-1`, [PR #2067](https://github.com/rjdunlap/neo/pull/2067)). Deviations and decisions are under “Build batch”. **Level 3, *Which rock came first?*,** is [built](#level-3-which-rock-came-first) (2026-11-29, grown-up only, branch `claude/project-thread-53xrdp`). Deviations: the pale rock's contacts sit in their own `pale` record beside level 1–2's `contacts` rather than keys like `AX`; the pale rock's colour is one of the two layer colours this round left unused; two lumps on the floor are drawn side by side rather than touching; level 3's top look says "Look where C lies over the two rocks"; `sfx.rumble` takes a `lift` for the pale rock's higher rumble. **Level 4, *Nothing to change*,** is [built](#level-4-nothing-to-change) (2026-12-05, grown-up only, branch `agy/outcrop-detective-4`, [PR #2846](https://github.com/rjdunlap/neo/pull/2846)). Deviation: the level-4 how-to step says `"second"` instead of `"later"` so `howto.test.ts` never flags it as a cross-level word. **Level 5, *Two sandy places*,** is [built](#level-5-two-sandy-places) (2026-12-07, grown-up only, branch `claude/outcrop-detective-5`, [PR #2939](https://github.com/rjdunlap/neo/pull/2939)). Deviations: `openingObs` and `openingSet` take one seed argument, the crossing at level 4 and the hidden rock at level 5; the record is built from `brushed` in `level5Obs` rather than through `afterLook`; at level 5 the rocks cross at 1.1 layers up (not 1.5) with a steeper pale slant, so the strip between the two drifts shows at 390 px; *where the dark rock meets A* says a level-5 line ("That doesn’t tell the stories apart"), since three stories fit at the first look. **Level 6, *No look can decide*,** is [built](#level-6-no-look-can-decide) (2026-12-09, grown-up only, branch `agy/outcrop-detective-6`, [PR #3055](https://github.com/rjdunlap/neo/pull/3055)). Deviations: `drawSection` places the two upright rocks at `0.22 * w` from centre (`0.28 * w` from each side) so they clear the A/B/C layer badges while keeping plain A and B between them; committed look cards are tracked in `State.looked`, and once all three are committed *One more look* dims and ignores taps; `look-gap`'s card label is *"Between the rocks"*.

Documentation packet, 2026-11-23, branch `claude/define-outcrop-detective`, [PR #2064](https://github.com/rjdunlap/neo/pull/2064). Earth-materials slice **E6** from the [study](../deep-dives/subjects/earth-materials.md#build-slices-in-order) and its [older and parent case](../deep-dives/subjects/earth-materials.md#outcrop-detective-one-older-and-parent-case). Proposed game `outcrop-detective`; nothing is registered or implemented. **Docs only.** One build batch follows below.

## What you do

A small cliff on the island shows three rock layers and a dark band of rock that pushed up through some of them. Under the cliff hang four big event cards in a row, the **story ribbon**: *lay A*, *lay B*, *dark rock pushes in* and *lay C*. Swap any two cards and press **Play**: a second, empty frame beside the cliff builds the cliff as that story would make it, one card at a time, with the pet saying what each step does. Press **Check** when the story's cliff matches the real one. Then answer one question: **do the rocks tell this order for sure?**

At level 1 every contact can be seen and exactly one story fits, so the answer is *yes, only this story*. At level 2 a drift of sand hides where the dark rock meets layer B. Two stories fit what can be seen, so the honest answer is *not enough to tell*; then she picks **one more look**, brushes the sand away, and fixes the ribbon if it no longer fits.

The learning is the study's older step (NGSS 4-ESS1-1, rock patterns as evidence of change, and the USGS point that layer relationships order events): read a cross-section as a record of events, use *lower is older* and *what cuts a layer came after it*, tell missing evidence from contradicting evidence, and choose the observation that would decide.

Use stable level IDs 1 and 2, bands `school` and `grownup`, both 1–2 (`levels(b)` is 1 to 2 for each; no `order`). Region `tinker-lab` (with Sand Table, Fossil Dig and Lost Layers), challenge `logic`. Home land **Lantern Lake**, like Island Bridges, Lantern Lights, Pond Conga and Word Search, the grown-up puzzles that open their smallest levels to school; Wonder Woods lists it by subject. Lantern Lake pages, and the [2026-11-17 record](../archive/DECISIONS-2026-11-17.md#games) made the lands tests its capacity test. Mark the game `upright: true` (a new `grownup` game ships upright, decision 7 of that record) and add it to the registry test's upright list. Classic round contract: level progress and one sticker; the ribbon, the looks and the answers are round state and nothing is saved.

`describeLevel`: 1 "Put four rock events in the order the cliff shows"; 2 "Two stories fit: find the look that tells them apart".

## The island's rock rules

The cliff is made up, and its rules are the island's, stated by the pet, on the how-to card and in a small sign by the cliff: **"Layers were laid flat, lower first. Nothing has been flipped. Dark rock cuts the layers that were already there."** A/B/C are pattern names (dotted, striped, pebbled), not minerals, and nothing has an age in years. Faults, tilting, erosion and fossils are outside this model; the how-to says so in one line ("Real cliffs can be bent or broken; this one is not.").

## The model

- **Cards:** `A`, `B`, `C` (deposits) and `X` (the dark rock). A **ribbon** is an ordering of the four; there are 24.
- **Preview rule** (the story's cliff), applied card by card: a deposit lays a flat layer on top of everything there; `X` cuts every layer that exists at that moment, up to the surface at that moment, and a later deposit lies across its top. So the dark rock never "knows" about a later layer: it cuts what is there and is covered by what comes after. `predict(ribbon)` gives the stack (the deposits bottom to top, in ribbon order) and, for each deposit, its contact with `X`: **cut** (laid before `X`) or **covers** (laid after `X`).
- **Edge previews** the renderer and voice must handle: `X` first (nothing to cut, so `X` is a dark lump on the floor and every layer covers it); `X` last (it cuts all three layers to the top); a reversed deposit order (the stack is drawn in that order and the cliff's order differs).
- **Observations:** the real cliff's stack and the visible contacts. **Level 1:** stack A, B, C; X cuts A, X cuts B, C covers X. **Level 2:** stack A, B, C; X cuts A; C covers X; the X/B contact is under a sand drift. The seed sets the hidden truth: **cut** (X reaches up through B to C's base) or **covers** (X stops flat under B), half the seeds each.
- **`fits(ribbon, obs)`:** the stack matches and every visible contact matches. Every contact the case shows is checked; a hidden one is never checked. No ribbon is rejected for disagreeing with a preferred story.

**Every accepted history** (the build's rule tests assert these counts over all 24 ribbons):

| Observations | Ribbons that fit |
| --- | --- |
| Level 1 | A→B→X→C only (1 of 24) |
| Level 2, sand in place | A→B→X→C and A→X→B→C (2 of 24) |
| Level 2, sand brushed off, X cuts B | A→B→X→C only |
| Level 2, sand brushed off, B covers X | A→X→B→C only |

So the hidden contact decides between the two stories either way, and the seed decides which story is true.

**The first broken rule** (for explanations): checked in a fixed order, the stack (A under B, B under C), then each visible cut (that layer before X), then each visible cover (X before that layer). `whyNot(ribbon, obs)` names the first broken one, in the pet's words: "In this story C is laid first, so C would be at the bottom." / "In this story the dark rock comes before B, so it couldn't cut B. Here it cuts B." / "In this story the dark rock comes last, so it would cut C too. Here C lies over it." Each wording is keyed to the rule, so all 23 wrong level-1 ribbons and all 22 wrong level-2 ones get a reason (rule test).

**Looks (level 2):** three look cards. `look-sand` (brush the sand off the X/B contact) is the only informative one: it reveals the hidden contact. `look-low` (look closely where the dark rock meets A) shows the cut already visible. `look-top` (look at the top of C) shows C's pebbles and nothing about X. `informative(case, look)` is true exactly when the look changes the set of fitting ribbons; only `look-sand`.

**A round** is seeded: the three layer patterns and colours (from the palette, three of five, never two alike), whether the dark rock sits left or right of centre, the cliff's outline, the opening ribbon, the order of the three look cards and, at level 2, the hidden truth. The rules and the four cards never vary. **Opening ribbon:** one of the 11 ribbons that need exactly two hints to reach a fitting one under the hint walk below (level 1; the corresponding set at level 2), so the round never opens solved or nearly solved.

## Screen and controls

- **Upright (768 wide, 1,024 or taller):** the **cliff** (300×340, with its sign) and the **story frame** (300×340) side by side at the top, 40 apart, from y 40; a **Play** button (200×100) under the story frame. Below them the **ribbon**: four event cards of 160×150 with 24 between (712 wide), from y 520, each a picture (a layer's pattern dropping in, or the dark rock pushing up) plus a short spoken label when touched. Below that, from y 700, a row for **Check** (200×110) on the right and the current step's buttons (the two answer buttons, 240×110 each, or the three look cards, 160×150 each, with **Look** 200×110 beside them) to its left, all right of the pet's 150-unit corner. Bottom of the last row ≤ 880, inside 1,024. Every target is at least 100 units, so the school band's minimum holds upright and the grown-up minimum of 64 is far exceeded. The lens (a 300-unit round inset over the cliff) opens on top of the cliff and closes with a tap anywhere.
- **Landscape (1024×768):** cliff and story frame at the left (two 300×340 frames), the ribbon under them (712 wide), the answer or look row and Check in a 220-wide column at the right.
- `outcropLayout(view, level, step)` returns every rectangle; the layout test asserts sizes and no overlaps at the four landscape views and at `UPRIGHT_VIEWS`, and the upright test records the smallest target in CSS pixels at 390 × 844 (decision 6 of the 2026-11-17 record).
- **Swapping:** tap one card (it lifts, with a soft stone click and a glow), tap another and the two swap; tapping the lifted card again drops it. A card can also be dragged onto another (`src/engine/drag.ts`) with the same swap; `pointercancel` or a release off the ribbon returns it. Nothing smaller than a card is a target.
- **Play:** builds the story's cliff in the story frame card by card (about 0.6 s a card, a soft pentatonic step per card and a low rumble for the dark rock) and the pet says each step ("A is laid down. B is laid on top. The dark rock pushes up through A and B. C is laid over it."). Free, as often as she likes. Swapping cards clears the story frame. Play is never a Check.
- **Sound and music:** stone click on lift, two-note pentatonic swap, rumble for the dark rock, chime on a fit, a glass ring when the lens opens; the land's music keeps playing (not `silenced`).

## Steps, answers and accounting

| Level | Step 1: **order** | Step 2: **for sure?** | Step 3: **look** (level 2) | Step 4: **order again** (level 2) |
| --- | --- | --- | --- | --- |
| 1 | Check a ribbon that fits | *Yes, only this story* is right | — | — |
| 2 | Check a ribbon that fits what can be seen (either one) | *Not enough to tell* is right | Commit `look-sand` | Check the one ribbon that still fits |

- **Check on a fitting ribbon:** chime, the story frame plays it if it has not been played, and the pet names why it fits. At level 2 step 1: "This story fits everything we can see."
- **Check on a ribbon that does not fit:** gentle boing, the first broken rule's contact pulses on both the cliff and the story frame, and the pet says `whyNot`. **One miss per distinct wrong ribbon per record state** (sand in place, or sand off); re-checking the same wrong ribbon is free and only repeats the reason.
- **For sure?** Level 1, *Not enough to tell*: one miss; the pet plays one other ribbon and shows where it breaks a contact: "Every other order breaks something the cliff shows. Only this one fits." The step then waits for *Yes*. Level 2, *Yes, only this story*: one miss; the ribbon swaps to the other fitting story, Play runs, "This story fits too! The sand hides the one place that would tell." The step then waits for *Not enough to tell*.
- **Look** (level 2): tapping a look card previews it (the lens icon hovers where it would look and the pet says what it can see), free. Commit a card with **Look**: `look-low` or `look-top` opens the lens on what it shows, boing, "That doesn't tell the two stories apart," one miss each, once. `look-sand` brushes the drift off: the lens shows the dark rock running up through B, or B lying across its flat top, and the cliff now shows that contact. The step passes.
- **Order again** (level 2): if her ribbon still fits, the pet says so and one Check closes it ("The stripes tell us: it was this story."); if not, the contact now visible pulses and she swaps. Wrong Checks count as in step 1, keyed to the sand-off state.
- **Never a miss:** swaps, drags, Play, previews of look cards, an incomplete action, tapping during feedback (ignored), repeating the instruction, closing the lens.
- **Glow and hints.** After two misses on a step, its target glows once (`hints++` once per step): in an order step, the card the hint walk would move next and its slot; in for-sure, the right button; in look, `look-sand`. **Show a hint** in the pause sheet (`Scene.pauseActions`) acts on the current step and counts one hint per press that changes something:
  - **order steps, the hint walk:** the target is the fitting ribbon that shares the longest opening run of cards with hers (ties: A→B→X→C first); the first card that differs swaps into place and the pet gives its reason ("A is at the bottom and the dark rock cuts it, so A came first."). The card is marked *helped*. From every one of the 24 ribbons, at most three hints reach a fitting ribbon (level 1: 1, 6, 11 and 6 ribbons need 0, 1, 2 and 3; level 2 with sand: 2, 9, 10, 3; each sand-off state: 1, 6, 11, 6). Before the look, the target is only one of the two fitting stories (the one nearer her ribbon), and the pet says "a story that fits", never "the story".
  - **for-sure:** the pet says what the evidence shows ("Is there a contact we can't see?") and the right button glows.
  - **look:** the pet points at the sand ("What is under the sand?") and `look-sand` glows.
  A further press after nothing is left to change only repeats the words. **Start again** rebuilds the same seeded round and keeps misses and hints.
- **Finish:** `ctx.finish({ misses, hints })` after the last step, helped or not: one ordinary sticker from the shell. Nothing is filed in the journal (the island's cliff is not an observation she could repeat outside the game).

## First rounds

- **Level 1 (dotted A, striped B, pebbled C; dark rock left of centre; opening A→X→C→B).** The pet: "This cliff tells a story. Lower is older, and dark rock cuts what was already there. Swap the cards until the story makes this cliff." She plays it: A is laid, the dark rock pushes up through A, C is laid over it, then B. She Checks anyway: boing, the top two layers pulse, "In this story C is laid before B, so C would be lower. Here B is lower," one miss. She swaps C and B (A→X→B→C) and Checks: boing, the dark rock's cut through B pulses, "In this story the dark rock comes before B, so it couldn't cut B. Here it cuts B," a second miss; the B card and the second slot glow (one hint). She swaps B and the dark rock: A→B→X→C, Play, Check: chime. "Do the rocks tell this order for sure?" She taps *Yes, only this story*: "Yes. Every other order breaks something the cliff shows." Finish: two misses, one hint.
- **Level 2 (hidden truth: covers; opening A→C→B→X).** The pet: "Some of this cliff is under sand. Make a story that fits what we can see." She swaps C and the dark rock: A→X→B→C, Check: "This story fits everything we can see." For sure? She taps *Yes*: one miss, the ribbon becomes A→B→X→C and plays: "This story fits too! The sand hides the one place that would tell." She taps *Not enough to tell*: "Right. Could one more look tell them apart?" She previews `look-top` (free), then commits `look-sand`: the lens shows B lying across the flat top of the dark rock, and the cliff now shows it. The ribbon on screen (A→B→X→C) no longer fits: the new contact pulses and the pet says "Now we can see B lies over the dark rock." She swaps B and the dark rock back, A→X→B→C, Check: "B came after the dark rock. It was this story." Finish: one miss, no hints.

## Voice, how-to and grown-ups' wording

- `voice.ts`: the instruction per level (above), the three rule lines, every `whyNot` reason, the Play narration lines (one per card kind and contact), the fit lines, both for-sure outcomes, three look previews and three look results (two for `look-sand`), the hint reasons, and the close. All `ctx.instruct` for the instruction (the pet repeats it), `ctx.say` otherwise.
- `howto.ts`: level 1 card shows a ghost finger swapping two cards, pressing Play, then Check; level 2 adds tapping *Not enough to tell* and the sand look. `autotouch()` plays a round through the real inputs: one wrong Check, one hint, the right ribbon, the right answer, and at level 2 the sand look.
- **Grown-ups' wording:** "Read a made-up cliff as a story: put events in order from what cuts what, and say when the rocks can't tell." No claim about scientific thinking in general, attention or school results.
- **Co-play:** one person swaps, the other plays the story and says where it breaks; the pet does it alone. **Off-screen:** draw three paper stripes and a dark band, cover one edge, and ask what can still be told (the study's paper card idea, wording only; no rocks, digging or field instructions).

## Identity and overlap

- **Lost Layers** (`lost-layers`, Bubble Beach) lays two cliffs side by side and slides one cliff's given pieces against the other: the order inside each cliff is never edited. Outcrop Detective has one cliff and the player builds its **history**, with a cutting relation Lost Layers does not have. The two share the honest *can't tell* answer and the "one more look" step; Lost Layers' lens drawing may be reused.
- **Timeline Trail** and **Story Steps** order authored pictures by what they show. Here the ribbon is not judged against an authored answer but against a cross-section the story itself builds; the preview is the interaction. If a later case reduces to ordering cards without a built preview, it belongs in Timeline Trail.
- **Workshop Detective** (defined today) chooses a test to separate two explanations of a lamp. Its separating-test step is the same kind of move as the look here; the evidence is a mechanism there and a record here.
- **Sand Table** and **Fossil Dig** own pouring sediment and uncovering one fossil; neither orders events.
- **Not here:** numerical ages, faults, folds, erosion surfaces, fossils, real place names, a timer or par, saved cliffs, typed answers, real rock identification or collecting advice.

## Build batch

1. **`outcrop-detective 1`, levels 1–2.** **Built** on `claude/outcrop-detective-1`. The new game: the cliff, the story frame and Play, the ribbon, Check, for-sure, the looks and lens, the hint walk and the close.

   **Checks:** typecheck and unit tests, which cover:
   - the preview rule: `predict` for all 24 ribbons (stack order, cut or covers per layer), including X first and X last;
   - the accepted-history table above, exactly, by enumerating all 24 ribbons in each of the four observation states;
   - `whyNot` gives a reason for every wrong ribbon in every state and names the first broken rule in the fixed order;
   - `informative`: only `look-sand`, and each sand-off outcome leaves exactly one fitting ribbon;
   - the hint walk: from every ribbon in every state at most three hints reach a fitting ribbon, with the counts above; before the look a hint's words never claim its target is the only story;
   - accounting: one miss per distinct wrong ribbon per record state, re-checks free, swaps, Play, previews and incomplete actions never counted; each for-sure and look miss as listed; glow once per step;
   - the seeded draw: patterns, side, opening ribbon (always in the two-hint set) and the hidden truth vary across seeds, and both hidden truths occur;
   - voice coverage, the layout test (four landscape views and `UPRIGHT_VIEWS`, every target ≥ 100), and registry, lands and paging.

   **As built, deviations from the sections above:**
   - The bottom row shows only the current step's controls, not every control at once.
   - The sideways layout puts the ribbon in two numbered rows of two in a right column. Both changes were forced by the caption bubble and the 768-wide upright screen.
   - Drag-to-swap was built later (2026-12-03, branch `claude/outcrop-drag-swap`), beside the tap-to-swap: a card dragged onto another swaps the two, and a release off the ribbon or a cancelled touch puts it back.

   **As built, decisions:**
   - At level 1 a wrong *Not enough to tell* plays the first ribbon in the fixed order, with the A, B, C stack that breaks a contact, and her ribbon stays as she left it.
   - At level 2 a second wrong *Yes* swaps back to the first story, free.

   **Model wording:** the building session checks the sign, the how-to line and the grown-ups' wording against reputable sources (a geological survey, a university or museum page), lists them in the study and records the check in its verification entry. The rules stay labelled as the island's.

   **Browser and build:** one filtered `outcropdetective` play at 390 × 625 with captions, reaching Lantern Lake through the grown-up route and its page: level 1 with one wrong Check and one Show a hint, then level 2 with *Yes* (a miss), *Not enough to tell*, one uninformative look and the sand look, finishing with one sticker. One upright screenshot of the cliff, the story frame and the ribbon at level 2, `fingerdemo` at level 2, and a build with the generated voice assets.

Later proposals, not in this batch: a wavy erosion surface, a fault, or a case where no look can decide (two rocks that never touch, so nothing on the cliff orders them; now [level 6](#level-6-no-look-can-decide)). Each needs its own definition; faults and erosion need the study's model reviewer first. The second dark rock is level 3, below, and the case where the hidden contact changes nothing is level 4, the case where two hidden contacts need two looks is level 5, and the case where no look can decide is level 6, below them.

## Level 3, *Which rock came first?*

Defined 2026-11-28 (branch `claude/define-outcrop-detective-3`, docs only). This is the proposal for a second dark rock, picked over the erosion surface and the fault because it needs only the cutting rule the island already states, so the study's model reviewer is not needed first. The fault and the erosion surface stay later proposals.

**What you do.** The cliff has the same three layers, A, B and C, and **two** rocks that pushed up through A and B: the **dark rock** and a **pale rock**. Both stop flat under C, and C lies across both of their tops. Partway up, in layer B, the two rocks cross, and whichever pushed in second cut through the other. A drift of sand covers that crossing. The ribbon has five cards: *lay A*, *lay B*, *lay C*, *dark rock pushes in* and *pale rock pushes in*. Everything she can see fits two stories, so the honest answer is *not enough to tell*. She then picks the one look that decides, brushes the sand off the crossing, and fixes the ribbon if it no longer fits.

The new reading is that **a rock that cuts another rock came after it**: the cutting rule from levels 1 and 2, applied between two rocks instead of between a rock and a layer. The step flow is level 2's, unchanged: order, for sure?, look, then order again. Stable level ID 3, **grown-up band only**: `LEVELS` becomes school 1–2 and grownup 1–3 (no `order`), and school stays 1–2 because five cards and two rocks are the step up. Two smooth grown-up rounds at level 2 step up to 3 by `src/progress/difficulty.ts`.

`describeLevel(3)`: "Two dark rocks: find which one pushed in first". The instruction: "Two rocks pushed into this cliff. The one that cuts the other came later. Make a story that fits what we can see."

**The island's rules at level 3.** The sign, the how-to line and the pet say: **"Layers were laid flat, lower first. Nothing has been flipped. A rock that pushes in cuts whatever was already there, even another rock."** Levels 1 and 2 keep their sign. The how-to line about real cliffs ("Real cliffs can be bent or broken; this one is not.") stays.

### The model at level 3

- **Cards:** `A`, `B`, `C`, `X` (the dark rock) and `Y` (the pale rock). A ribbon orders all five, so there are 120.
- **Preview rule**, card by card: a deposit lays a flat layer over everything there, including the tops of any rocks already there. A rock cuts every layer **and every rock** that exists at that moment, up to the surface at that moment. So `predict(ribbon)` gives the stack; for each deposit and each rock, **cut** (the deposit came first) or **covers** (the rock came first); and for the two rocks, which one cuts the other (the later one).
- **Edge previews** the renderer and the voice must handle, beyond level 2's: both rocks first (two lumps on the floor, and the later lump cuts the earlier one); one rock first and the other last (the last one cuts all three layers and the first rock); both rocks last (both reach the top, and the later one cuts the earlier).
- **The real cliff:** stack A, B, C. The dark rock cuts A and B, and C covers it. The pale rock cuts A and B, and C covers it. The crossing is under a sand drift. The seed sets the hidden truth, half the seeds each: **pale cuts dark** (the dark rock came first, so the story is A→B→X→Y→C) or **dark cuts pale** (A→B→Y→X→C).
- **`fits(ribbon, obs)`** works as at levels 1–2: the stack matches and every visible contact matches, the crossing included once it is visible. A hidden contact is never checked.

**Every accepted history** (the rule tests assert these counts over all 120 ribbons):

| Observations | Ribbons that fit |
| --- | --- |
| Level 3, sand in place | A→B→X→Y→C and A→B→Y→X→C (2 of 120) |
| Level 3, sand brushed off, pale cuts dark | A→B→X→Y→C only |
| Level 3, sand brushed off, dark cuts pale | A→B→Y→X→C only |

The crossing is the only evidence for which rock came first. Every other contact is the same in both stories, so the look decides, and the seed decides which story is true.

**The first broken rule** (fixed order): the stack (A under B, then B under C); then each visible cut, the dark rock's (A, B, C) before the pale rock's; then each visible cover in the same order; then the crossing. Of the 119 wrong ribbons in a sand-off state, 100 break the stack first, 14 a cut, 4 a cover and exactly one, the other story, the crossing. With the sand in place, 118 wrong ribbons get a reason and none is the crossing. New wordings (keyed to the rule, as at levels 1–2): "In this story the pale rock comes before B, so it couldn't cut B. Here it cuts B." / "In this story the pale rock comes last, so it would cut C too. Here C lies over it." / for the crossing, "In this story the pale rock pushed in first, so the dark rock would cut it. Here the pale rock cuts the dark rock." (and the same with the rocks swapped). The rule test asserts that every wrong ribbon in every level 3 state gets a reason and names the first broken rule in this order.

**Looks at level 3:** three look cards. `look-cross` (brush the sand off where the rocks cross) is the only informative one. `look-low` (look closely where the dark rock meets A) shows a cut that is already visible. `look-top` (look where C lies over the two rocks) shows that C covers both, which is already visible. `informative(obs, look)` is generalized to try every possible value of whatever the look would reveal: it is true exactly when some value changes the set of fitting ribbons. At level 3 that is only `look-cross`, and each of its two outcomes leaves exactly one fitting ribbon.

**The seeded round** adds to level 2's draw: which side the dark rock rises on (the pale rock slants up from the other side, so the two cross inside B), the pale rock's look (a light speckled band from the palette, never one of the three layer colours), the opening ribbon, the order of the three look cards, and the hidden truth. **Opening ribbon:** one of the **46** ribbons that need exactly two hints to reach a fitting one with the sand in place, so the round never opens solved or nearly solved. The sand drift is drawn wide enough to hide both rocks for a short length on each side of the crossing, so nothing at its edges gives the answer away.

### Hints that lead back to the evidence

- **The hint walk** works as at levels 1–2. The target is the fitting ribbon that shares the longest opening run of cards with hers; ties go to A→B→X→Y→C. The first card that differs swaps into place, and the pet gives that card's reason from the cliff ("The pale rock cuts B and C lies over it, so the pale rock came after B and before C."). With five cards, **at most four hints** reach a fitting ribbon from any of the 120 (sand in place: 2, 17, 46, 43 and 12 ribbons need 0, 1, 2, 3 and 4; each sand-off state: 1, 10, 35, 50, 24). Before the look, the target is only one of the two stories that fit, and the pet says "a story that fits", never "the story".
- **for sure?** The pet asks "Is there a place we can't see that would tell which rock came first?" and *Not enough to tell* glows.
- **look:** the pet points at the sand ("What is under the sand where the two rocks cross?") and `look-cross` glows.
- **order again:** if her ribbon no longer fits, the crossing, now visible, pulses on the cliff and in the story frame, and a hint swaps the two rock cards.

Accounting is level 2's, unchanged: one miss per distinct wrong ribbon per record state; a wrong *Yes* swaps the ribbon to the other story that fits, plays it and says "This story fits too! The sand hides where the two rocks cross." (one miss; a second wrong *Yes* swaps back, free); one miss for each uninformative look, once; a glow after two misses on a step; nothing is filed or saved, and one ordinary sticker comes from `ctx.finish({ misses, hints })`.

### What the build changes in `logic.ts`

- `Card` gains `Y`, and `Rock = 'X' | 'Y'`. `RIBBONS` becomes `ribbons(level)`: the 24 four-card ribbons for levels 1–2, unchanged, and the 120 five-card ones for level 3, with A→B→X→Y→C first.
- Contacts are keyed by deposit and rock (`AX`, `BY` and so on), and `Obs` gains an optional `cross` (`'pale-cuts-dark' | 'dark-cuts-pale'`). Levels 1–2 observations only use the `X` keys and never set `cross`, so their counts, reasons and hint walk are unchanged; the existing tests stay as they are.
- `Reason` gains the rock on `cut` and `cover`, and a `cross` rule naming which rock came later. `whyNot` checks the rules in the order above.
- `Truth` at level 3 is the crossing; `afterLook` for `look-cross` sets `cross`; `LookId` gains `look-cross`, and level 3's look set is `look-cross`, `look-low` and `look-top`.
- `Round.level` becomes `1 | 2 | 3`, and `openingSet(3)` is the 46 two-hint ribbons. `brokenNeighbour` is not used at level 3, since a wrong *Not enough to tell* cannot happen there.

### Screen, voice and how-to

- **Five cards, upright:** the ribbon row becomes five cards of 136 × 144 with 12 between, centred at −296, −148, 0, 148 and 296 from the middle (728 wide, inside 768). Everything else is level 2's upright layout. **Sideways:** the right column's ribbon becomes a row of three cards (112 × 120, at −124, 0 and 124 from the column's centre, y 80) and a row of two (at −62 and 62, y 215), still numbered 1–5 and still clear of the caption bubble, which covers the left 640 units below y 343. Every target stays at least 100 units at level 3, more than the grown-up minimum of 64. `outcropLayout` takes the card count, and the layout test runs it at five cards in the four landscape views and in `UPRIGHT_VIEWS`.
- **The cliff and the story frame** draw both rocks: the dark rock nearly upright, the pale rock slanting across it, both stopping under C. At the crossing, the later rock runs through unbroken and the earlier one is cut, with a thin gap on each side. Play's narration adds lines for the pale rock and for one rock cutting the other ("The pale rock pushes up through A, B and the dark rock."). Play adds a second low rumble, a step higher than the first.
- **The lens** shows the crossing when `look-cross` is committed: the pale rock running through a broken dark rock, or the reverse.
- **Voice:** the level 3 instruction and sign line; the new `whyNot` wordings above; the Play lines for the pale rock and for each crossing; the for-sure, look and hint lines above; three look previews and their results (two for `look-cross`); and the close ("The pale rock cuts the dark rock, so the dark rock came first." and the same reversed).
- **How-to card for level 3:** the ghost finger swaps the two rock cards, presses Play and Check, taps *Not enough to tell* and commits the crossing look. `autotouch()` at level 3 plays one wrong Check, one hint, a fitting ribbon, *Not enough to tell*, the crossing look and, if the ribbon no longer fits, the swap of the two rock cards.
- **Grown-ups' wording** gains nothing new; the game's sentence already covers "put events in order from what cuts what, and say when the rocks can't tell".

### Rule tests to add (`logic.test.ts`)

- `predict` over all 120 ribbons: the stack, each deposit's contact with each rock, and which rock cuts the other, including the three edge previews above.
- The accepted-history table above, exactly, in all three level 3 record states.
- `whyNot` gives a reason for every wrong ribbon in every level 3 state, in the fixed order, with exactly one crossing reason in each sand-off state and none with the sand in place.
- `informative` at level 3: only `look-cross`, and each of its outcomes leaves one fitting ribbon.
- The hint walk: from every ribbon in every level 3 state at most four hints reach a fitting ribbon, with the counts above; before the look no hint's words claim its target is the only story.
- The seeded draw at level 3: the opening is always in the 46-ribbon set, both truths occur across seeds, the pale rock's colour is never a layer's, and both sides occur.
- The levels 1–2 tests stay green and unchanged.

### Check tier for the build

New interaction (a fifth card, the crossing drawing and a new look): typecheck, unit tests, one filtered `outcropdetective` play at level 3 at 390 × 625 with captions (one wrong Check, one Show a hint, a wrong *Yes*, *Not enough to tell*, one uninformative look, the crossing look and the finish with one sticker), `fingerdemo` at level 3, and one upright screenshot showing the five-card ribbon and the sand on the crossing. `npm run build` only if shared files or assets change.

**Source check.** Nothing new was opened. The study recorded on 2026-11-24 that the USGS *Geologic Time, Then and Now* page states cross-cutting in general terms, and that covers one rock cutting another. The rule stays labelled as the island's. The counts in this section were enumerated over all 120 ribbons with the rules exactly as written here.

## Level 4, *Nothing to change*

Defined 2026-12-05 (branch `agy/docs-outcrop-detective-4`, READY line 2159, docs only). This is the later proposal where a hidden contact under the sand changes nothing, so the honest answer is *yes* even with sand on the cliff. It uses only the island's already-stated laying and cutting rules, so the study's model reviewer is not needed first (faults and erosion surfaces stay later).

**What you do.** The cliff looks like level 3 at first glance: the three layers A, B and C, both the **dark rock** and the **pale rock** pushing up through A and B, and the same drift of sand hiding where the two rocks cross inside layer B. The difference sits at layer C: one rock stops flat under C (`C` covers it), and the **other** rock cuts all the way through C to the top. Because C already lies over the earlier rock and the later rock cuts C, the visible contacts settle the order of all five cards without brushing the sand off. She swaps the five cards (`A`, `B`, `C`, `X`, `Y`) to build the cliff, Checks, and then answers **Yes, only this story** even though sand sits on the crossing.

Why this rung comes after level 3: levels 2 and 3 both have sand on the cliff and both answer *Not enough to tell*, so a player can fall into treating sand as an automatic *can't tell* cue. Level 4 tests whether she checks what the visible contacts already prove. Stable level ID 4, **grown-up band only**: `LEVELS` becomes `school: { min: 1, max: 2 }` and `grownup: { min: 1, max: 4 }` (natural order 1, 2, 3, 4; no `order`). Two smooth grown-up rounds at level 3 step up to 4 by `src/progress/difficulty.ts`.

`describeLevel(4)`: `"Sand on the cliff, one story fits: say when a hidden place changes nothing"`. The instruction (`outcrop4.start`): `"Two rocks pushed into this cliff, and sand hides where they cross. Can you still tell the one story from what shows?"`

**The island's rules at level 4.** Keep level 3's sign and rules verbatim: **"Layers were laid flat, lower first. Nothing has been flipped. A rock that pushes in cuts whatever was already there, even another rock."** Real cliffs can still be bent or broken (`howto.ts` note stays).

### The model at level 4

- **Cards & ribbons:** the same five cards (`A`, `B`, `C`, `X`, `Y`) and 120 ribbons (`RIBBONS5`) as level 3 (`ribbons(level)` stays `level >= 3 ? RIBBONS5 : RIBBONS`).
- **The real cliff and seeded truth (`cross`):** stack A, B, C. Both rocks cut A and B and cross inside B under the sand drift (`later: null` on the real cliff section, `sand: true`). The seed sets `cross`, half the seeds each:
  - `pale-cuts-dark` (pale rock cuts C): the dark rock stops flat under C (`dark: 2`: `X` cuts A and B, C covers `X`), and the pale rock cuts all three layers (`pale: 3`: `Y` cuts A, B and C). Visible record `LEVEL4_PALE_LAST = { contacts: { A: 'cut', B: 'cut', C: 'covers' }, pale: { A: 'cut', B: 'cut', C: 'cut' } }` (`cross` is never set on `obs`).
  - `dark-cuts-pale` (dark rock cuts C): the pale rock stops flat under C (`pale: 2`: `Y` cuts A and B, C covers `Y`), and the dark rock cuts all three layers (`dark: 3`: `X` cuts A, B and C). Visible record `LEVEL4_DARK_LAST = { contacts: { A: 'cut', B: 'cut', C: 'cut' }, pale: { A: 'cut', B: 'cut', C: 'covers' } }` (`cross` is never set on `obs`).
  - `level4Obs(cross: Cross): Obs` returns `LEVEL4_PALE_LAST` or `LEVEL4_DARK_LAST`; `obsOf(s)` returns `level4Obs(s.round.cross!)` when `s.round.level === 4`.

**Every accepted history** (the rule tests assert these counts over all 120 ribbons):

| Observations | Ribbons that fit |
| --- | --- |
| Level 4, pale cuts C (sand in place) | A→B→X→C→Y only (1 of 120) |
| Level 4, dark cuts C (sand in place) | A→B→Y→C→X only (1 of 120) |

Because `fitting(obsOf(s)).length === 1`, `rightAnswer(s)` returns `'yes'` (*Yes, only this story*) even with the sand in place.

**The first broken rule** (`whyNot`): uses the exact same fixed rule order as level 3 (`stack`, `cut` X then Y across A–C, `cover` X then Y across A–C, `cross`). Across the 119 wrong ribbons in either level-4 observation: 100 break `stack` (`AB`: 60, `BC`: 40), 17 break `cut` (14 on A/B and 3 on C — where the C-cutting rock sits before C), 2 break `cover` (both on C — where the covered rock sits after C), and 0 trigger `cross` (since `obs.cross` is undefined). Add `outcrop4.why.cut.C` and `outcrop4.why.pale.cut.C` in `voice.ts` (levels 1–3 never had a rock cut C; `outcrop.why.cover.C` and `outcrop3.why.cover.C` already exist).

**Steps, answers and accounting:**
- **Step 1 (`order`):** swap cards, Play, Check until the one fitting ribbon is checked. Moves to `step: 'sure'`. Fit speech reuses `outcrop.fit.sand` + `outcrop.sure` so the prompt never telegraphs *yes*.
- **Step 2 (`sure`):**
  - **Yes, only this story (`'yes'`):** right! `answer` moves directly to `'done'` (`level === 1 || level === 4 ? 'done' : 'look'`) with no `look` or `again` step, and closes with `outcrop4.close.pale` or `outcrop4.close.dark`, calling `ctx.finish({ misses, hints })` once for one sticker.
  - **Not enough to tell (`'unsure'`):** one miss (`sureMissed`, once). `brokenNeighbour(obs, level)` at level 4 returns the swapped-rocks ribbon (`A→B→Y→C→X` when `A→B→X→C→Y` fits; `A→B→X→C→Y` when `A→B→Y→C→X` fits). The pet plays that swapped ribbon in the story frame (`storyRibbon`, leaving her ribbon untouched), pulses the broken `C` cut in red (`whyNot` returns `{ rule: 'cut', layer: 'C', rock: 'Y' | 'X', first: false }`), and says `outcrop4.sure.wrong`.
- **The hint walk & opening ribbon:** from any of the 120 ribbons, `hintStep` reaches the fitting ribbon in at most 4 hints (`[1, 10, 35, 50, 24]` ribbons need 0, 1, 2, 3 and 4 hints in both level-4 observations). `openingSet(4, cross)` takes `cross` (using `level4Obs(cross)`) and returns the **35** two-hint ribbons; `makeRound(4, rng)` picks `cross` first, then draws `opening` from `openingSet(4, cross)`. No `looks` step opens at level 4.

### Screen, voice and how-to at level 4

- **Layout and drawing:** `outcropLayout(this.view, 5)` is unchanged. `sectionFor` at level 4 sets `layers: ['A', 'B', 'C']`, `dark: cross === 'dark-cuts-pale' ? 3 : 2`, `pale: cross === 'pale-cuts-dark' ? 3 : 2`, `later: null`, `sand: true`, `pulse: this.pulse`. `drawSection` in `common.ts` already draws `n = 3` rocks to the top of C and already draws `pulse` rings at `layer: 'C'` for both `cut` and `cover` on `X` and `Y`.
- **Voice (`voice.ts`, `outcrop4.*` prefix, device speech):**
  - `outcrop4.start`: `"Two rocks pushed into this cliff, and sand hides where they cross. Can you still tell the one story from what shows?"`
  - `outcrop4.why.cut.C`: `"In this story the dark rock comes before C, so it couldn’t cut C. Here it cuts C."`
  - `outcrop4.why.pale.cut.C`: `"In this story the pale rock comes before C, so it couldn’t cut C. Here it cuts C."`
  - `outcrop4.sure.wrong`: `"Watch what happens if the rocks swap places: that breaks how they meet C. Only one story fits, even with sand on the crossing."`
  - `outcrop4.hint.sure`: `"Even with sand on the crossing, look at C. Can only one story fit?"`
  - `outcrop4.hint.C.pale`: `"C lies over the dark rock, and the pale rock cuts C, so C came between them."`
  - `outcrop4.hint.C.dark`: `"C lies over the pale rock, and the dark rock cuts C, so C came between them."`
  - `outcrop4.hint.X.cuts-C`: `"The dark rock cuts C, so it came after C."`
  - `outcrop4.hint.Y.cuts-C`: `"The pale rock cuts C, so it came after C."`
  - `outcrop4.close.pale`: `"Case closed! Even with sand on the crossing, the pale rock cuts C while C covers the dark rock, so only this story fits."`
  - `outcrop4.close.dark`: `"Case closed! Even with sand on the crossing, the dark rock cuts C while C covers the pale rock, so only this story fits."`
  - `hintLine4(step, cross)` reuses `outcrop3.hint.A`, `outcrop.hint.B.after-A`, `outcrop3.hint.X.between` and `outcrop3.hint.Y.between` for slots 0–2, and uses the new `outcrop4.hint.C.*` and `outcrop4.hint.*.cuts-C` lines for slots 3–4 (never `outcrop3.hint.C`, which claims C came last).
- **How-to card (`howto.ts`) & `autotouch()`:** add a level-4 step (`from: 4, to: 4`: `"Sand still hides the crossing, but C shows which rock came later. Answer Yes when the visible layers already decide."`) and add `{ from: 4, to: 4, text: 'The case closes when the story fits and the answer is given.' }` to `finish`. `autotouch()` already handles level 4: one wrong Check, `hintStep` swaps, Play, Check, then *Yes, only this story* (`rightAnswer(s) === 'yes'`).

### Rule tests (`logic.test.ts`) and check tier for level 4 build

- **Rule tests:**
  - `fitting` over all 120 ribbons gives `['ABXCY']` for `LEVEL4_PALE_LAST` and `['ABYCX']` for `LEVEL4_DARK_LAST`.
  - `whyNot` gives a reason for all 119 wrong ribbons in both level-4 states (100 stack, 17 cut, 2 cover, 0 cross), exercising `cut` on layer C.
  - `hintsToFit` histogram `[1, 10, 35, 50, 24]` in both level-4 states; `openingSet(4, cross)` has 35 ribbons each needing 2 hints.
  - `rightAnswer` returns `'yes'` with sand on the cliff; `answer(s, 'yes')` reaches `'done'`; `answer(s, 'unsure')` counts one miss once, keeps `step === 'sure'`, and returns the swapped-rocks `brokenNeighbour` whose `whyNot` breaks `cut` on C.
  - `makeRound(4, rng)` draws `opening` from `openingSet(4, round.cross!)` and generates both `cross` truths across seeds; levels 1–3 tests remain green and unchanged.
- **Check tier:** new-level tier on the existing five-card interaction (`npm run typecheck`, `outcrop-detective` logic/voice/howto/game-docs tests, one filtered `outcropdetective` browser play at level 4 at `390 × 625` including one wrong Check, one wrong *Not enough to tell* showing the swapped story and red C ring, *Yes, only this story* and sticker, `fingerdemo` at level 4, and one upright screenshot).

## Level 5, *Two sandy places*

Defined 2026-12-07 (branch `claude/define-outcrop-detective-5`, READY line 2649, docs only). This is the later proposal where two hidden contacts need two looks. It uses only the island's stated laying and cutting rules, so the study's model reviewer is not needed first; faults and erosion surfaces stay later proposals.

**What you do.** The cliff is level 3's: layers A, B and C, and the dark rock and the pale rock both push up through A and B and cross inside B. This time sand hides **two** places. One drift covers the crossing, as at level 3. A second, taller drift, the **cap**, covers the top of one rock: from just below where B meets C, up through C to the cliff top. So she cannot see whether that rock stops under C or runs on up through it. The other rock is in full view, and C lies over it. Three stories fit what she can see, so the honest answer is *not enough to tell*. She brushes one drift off. Two stories still fit, so the answer is *not enough to tell* again. She brushes the second drift off, and now one story fits.

The new step is the second *for sure?*: one look made things clearer, but did it decide? Levels 2 and 3 teach that a look can decide; level 4 teaches that sand does not always matter; level 5 teaches that one look may not be enough. Stable level ID 5, **grown-up band only**: `LEVELS` becomes `school: { min: 1, max: 2 }` and `grownup: { min: 1, max: 5 }` (no `order`). Two smooth grown-up rounds at level 4 step up to 5 by `src/progress/difficulty.ts`.

`describeLevel(5)`: `"Sand hides two places: look twice before you are sure"`. The instruction (`outcrop5.start`): `"Sand hides two places on this cliff. Make a story that fits what we can see."`

**The island's rules at level 5.** Level 3's sign and rules, verbatim: **"Layers were laid flat, lower first. Nothing has been flipped. A rock that pushes in cuts whatever was already there, even another rock."** The how-to line about real cliffs stays.

### The case, and why its truth is fixed

Call the rock under the cap the **hidden rock** and the other one the **open rock**. The seed picks only which rock is hidden, half the seeds each: the dark rock (`hidden: 'X'`) or the pale rock (`hidden: 'Y'`).

- **The real cliff:** stack A, B, C. Both rocks cut A and B. C lies over the open rock, in view. The crossing is under the first drift; the hidden rock's contact with C is under the cap.
- **The truth is always A → B → open rock → hidden rock → C.** The hidden rock came later, so it cuts the open rock at the crossing, and C lies over the hidden rock's flat top.
- **Why only that truth.** With both drifts in place, three stories fit (table below). In the other two, one look decides alone: if the open rock came last of the two rocks, the crossing look settles it; if the hidden rock cut C, the cap look settles it. A seed that picked one of those would make the second look a pretence, so the truth is not a separate draw. The `cross` value is derived: `pale-cuts-dark` when the pale rock is hidden, `dark-cuts-pale` when the dark rock is hidden.
- **What the looks reveal:** `look-cross` shows the hidden rock running unbroken through the open rock (`obs.cross` set). `look-cap` shows C lying across the hidden rock's flat top (the hidden rock's `C: 'covers'` set). Each one, alone, leaves two stories.

**Every accepted history** (enumerated over all 120 ribbons with `whyNot` exactly as it is on `main`; the rule tests assert these):

| Hidden rock | Both drifts | Crossing brushed off | Cap brushed off | Both brushed off |
| --- | --- | --- | --- | --- |
| Dark (`X`) | A→B→X→Y→C, A→B→Y→X→C, A→B→Y→C→X | A→B→Y→X→C, A→B→Y→C→X | A→B→X→Y→C, A→B→Y→X→C | A→B→Y→X→C only |
| Pale (`Y`) | A→B→X→Y→C, A→B→Y→X→C, A→B→X→C→Y | A→B→X→Y→C, A→B→X→C→Y | A→B→X→Y→C, A→B→Y→X→C | A→B→X→Y→C only |

Either look can come first; after one, the other is the only informative look left, and it leaves one story. With the cap off, the record is level 3's sand record; with both off, it is level 3's sand-off record.

**The first broken rule** uses level 3's fixed order unchanged (stack, cuts dark then pale, covers dark then pale, crossing); no new `Reason` kind. With both drifts in place, 117 wrong ribbons in each case: 100 stack (60 A/B, 40 B/C), 14 cut (5 dark on A, 5 dark on B, 2 pale on A, 2 pale on B), 3 cover (the open rock on C), 0 crossing. Crossing brushed off: the same plus one crossing reason (118). Cap brushed off: 4 covers (3 on the hidden rock, 1 on the open rock), 118 in all. Both off: level 3's sand-off counts. Every reason has a wording already (`outcrop.why.*`, `outcrop3.why.*`); a hidden rock cutting C is never visible at level 5, so `outcrop4.why.*` lines never play.

### Steps, answers and accounting at level 5

The steps run order, for sure?, look, order again, for sure?, look, order again. The second half is the first half again with one drift gone.

- **Order** (three stories fit): Check any fitting ribbon. Fit line `outcrop.fit.sand` ("This story fits everything we can see."), then *for sure?*.
- **For sure?** *Not enough to tell* is right both times. A wrong *Yes* is one miss for that step, once. The ribbon becomes the first other fitting story in fixed ribbon order and Play runs. The pet says `outcrop5.sure.wrong.2` ("This story fits too! Sand hides two places that could tell.") the first time and, the second time, `outcrop5.sure.wrong.cap` ("This story fits too! The sand on top of the dark rock hides the place that would tell.", pale version too) or level 3's crossing line, by whichever drift is left. A second wrong *Yes* at the same step swaps again, free. `sureMissed` resets when the step comes round again. *Yes* is never right at level 5, so `brokenNeighbour` is not used.
- **Look:** three look cards: `look-cross`, `look-cap` ("Brush the sand off the top of the dark rock." or the pale rock) and `look-low` (where the dark rock meets A). A card already brushed is dimmed and is not a target. While either drift is in place, both sand cards are informative. `look-low` is one miss, once per round, as at levels 2–3 (`lookMissed` unchanged). Committing a sand card opens the lens on what it shows and moves to order again.
- **Order again:** if her ribbon still fits, one Check passes it. Then:
  - When two stories still fit, the step goes to *for sure?* with `outcrop5.fit.still` ("This story still fits everything we can see."). Never "it was this story" here.
  - When one story fits, the round closes with `outcrop5.close.X` ("Case closed! The dark rock cuts the pale rock, and C lies over the dark rock. So the pale rock, then the dark rock, then C.") or `outcrop5.close.Y`.
  - If her ribbon no longer fits, the newly seen contact pulses and she swaps; wrong Checks count as in order.
- **Wrong ribbons** count one miss per distinct ribbon per **set of brushed drifts** (none, crossing, cap, both), replacing the three record states as the key.
- **Glow and Show a hint** as at level 3, per step: the order steps use the hint walk below. The first *for sure?* says `outcrop5.hint.sure.1` ("Sand hides two places. Could either one change the story?") and the second says `outcrop5.hint.sure.2` ("There is still sand on the cliff. Could it tell these two stories apart?"); *Not enough to tell* glows. The first look glows both sand cards with `outcrop5.hint.look.1` ("What is under the sand? Either drift could tell."). The second look glows the one left with `outcrop5.hint.look.2` ("What is under the other drift?").
- Nothing is filed or saved; one ordinary sticker from `ctx.finish({ misses, hints })`.

### Hints that never outrun the evidence

**The hint walk** is level 3's: the target is the fitting ribbon sharing the longest opening run (ties: first in ribbon order). Ribbons needing 0, 1, 2, 3, 4 hints:

| Hidden rock | Both drifts | Crossing off | Cap off | Both off |
| --- | --- | --- | --- | --- |
| Dark (`X`) | 3, 23, 51, 31, 12 | 2, 18, 52, 48, 0 | 2, 17, 46, 43, 12 | 1, 10, 35, 50, 24 |
| Pale (`Y`) | 3, 24, 57, 36, 0 | 2, 18, 52, 48, 0 | 2, 17, 46, 43, 12 | 1, 10, 35, 50, 24 |

At most four hints from any ribbon in any state. **Opening ribbon:** one of the two-hint ribbons with both drifts in place: **51** when the dark rock is hidden, **57** when the pale rock is. `openingObs(5, hidden)` and `openingSet(5, hidden)` take the hidden rock; `makeRound(5, rng)` picks it first.

**Hint words** (`hintLine5`) are keyed to the moved card and to which drifts are off, so a hint never claims what the sand still hides, and never says "the story" while more than one fits:

- **A:** `outcrop3.hint.A`. **B:** `outcrop.hint.B.after-A`.
- **C:** with the cap in place, `outcrop5.hint.C.after.<open>` ("C lies over the pale rock, so C came after it."). `outcrop3.hint.C` ("C came last") is false here, because one fitting story has C before the hidden rock. Once the cap is off, `outcrop3.hint.C` is true and is used.
- **The open rock:** `outcrop3.hint.<open>.between`; once the crossing is off, `outcrop3.hint.earlier.<open>`.
- **The hidden rock:** with both drifts on, only "cuts B": `outcrop.hint.X.cut` or a new `outcrop5.hint.Y.cut` ("The pale rock cuts B, so it came after B."). With only the crossing off, `outcrop3.hint.later.<hidden>`. With only the cap off, `outcrop3.hint.<hidden>.between`. With both off, `outcrop3.hint.later.<hidden>`.

### What the build changes in `logic.ts`

- `Level` gains 5; `LEVELS.grownup.max` becomes 5; `ribbons(5)` is `RIBBONS5`.
- `Round` gains `hidden?: Rock` (level 5) and derives `cross` from it. `LookId` gains `look-cap`, and `LOOKS5` is `look-cross`, `look-cap`, `look-low` (shuffled per round).
- `State` gains `brushed: ('cross' | 'cap')[]`. `obsOf` at level 5 builds the record from `hidden` and `brushed`: the open rock `{ A: cut, B: cut, C: covers }`, the hidden rock `{ A: cut, B: cut }` plus `C: 'covers'` once the cap is brushed, and `cross` once the crossing is brushed. The wrong-ribbon key uses the brushed set at level 5.
- `afterLook` handles `look-cap` (sets the hidden rock's C contact to `covers`). `look()` at level 5 accepts either unbrushed sand card instead of one `decidingLook`, ignores a brushed card, and emits `look-cross` or a new `look-cap` event with `stillFits`.
- `check()` in `again` goes to `sure` while `fitting(obsOf(next)).length > 1` and to `done` at one (levels 2–3 always reach one, so they are unchanged). `answer()` sends a right *Not enough to tell* to `look` and resets `sureMissed` on entering `sure` again.

### Screen, voice and how-to at level 5

- **Layout:** level 3's five-card layout and three look cards, unchanged. A brushed look card is dimmed and drops out of hit-testing.
- **Drawing:** `drawSection` gains a `cap` drift for one rock, beside the existing crossing drift. The cap runs from just below the B/C contact to the cliff top and is wider than the rock, so its edges show only C and sky; if the hidden rock reached the top it would otherwise give the answer away. A visible strip of the hidden rock inside B must sit between the two drifts. It shows that the rock cuts B and keeps the two drifts reading as two places at 390 px.
- **Lens:** `look-cap` shows C lying flat across the hidden rock's top; `look-cross` shows the crossing as at level 3, with the hidden rock unbroken.
- **Voice (`outcrop5.*`):** the instruction; `outcrop5.preview.look-cap.X` / `.Y` and their results ("C lies across the top of the dark rock. It stopped under C." and the pale version); `outcrop5.fit.still`; `outcrop5.sure.wrong.2` and `.cap.X` / `.cap.Y`; the two sure hints and two look hints; `outcrop5.hint.C.after.X` / `.Y` and `outcrop5.hint.Y.cut`; `outcrop5.close.X` / `.Y`. Then `node scripts/content-barrels.mjs`.
- **How-to (`howto.ts`):** a level-5 step (`"Sand hides two places. After one look, ask again: can you tell yet?"`). `autotouch()` at level 5: one wrong Check, one hint, a fitting ribbon, *Not enough to tell*, the first sand card, fix the ribbon if needed, *Not enough to tell* again, the other sand card, the final Check.
- **Grown-ups' wording** gains nothing.

### Rule tests and check tier for the level 5 build

- **Rule tests (`logic5.test.ts`):** the accepted-history table, exactly, in all four brushed states for both hidden rocks; the `whyNot` counts above; the hint histograms and opening sets (51 and 57); from every seeded opening, each single look leaves exactly two fitting stories and both looks leave one; `makeRound(5, rng)` gives both hidden rocks across seeds and its truth is always the middle story; the step flow (order → sure → look → again → sure → look → again → done, either look first), a wrong *Yes* once per sure step, `look-low` once per round, a brushed card ignored, misses keyed by brushed set; `hintLine5` never uses `outcrop3.hint.C` with the cap in place and never claims the hidden rock's C contact before the cap is off. Levels 1–4 tests stay unchanged.
- **Check tier:** new interaction (a second drift, a second look and a repeated sure step): typecheck, unit tests, one filtered `outcropdetective` play at level 5 at 390 × 625 with captions (one wrong Check, one Show a hint, a wrong *Yes* at the first sure, `look-low`, both sand looks, the finish with one sticker), `fingerdemo` at level 5, and one upright screenshot showing both drifts. `npm run build` only if shared files or assets change.

**Source check.** Nothing new was opened; level 3's note stands (the USGS page states cross-cutting in general terms). All counts in this section were enumerated by a throwaway vitest file (deleted) over all 120 ribbons, both hidden rocks and all four brushed states, using `fitting`, `whyNot` and `hintsToFit` from `logic.ts` on `origin/main` as of 2026-12-07.

## Level 6, *No look can decide*

Defined 2026-12-09 (branch `claude/define-outcrop-detective-6`, READY line 3539, docs only). This is the later proposal where two rocks never touch, so nothing on the cliff orders them. It uses only the island's stated laying and cutting rules, so the study's model reviewer is not needed first; faults and erosion surfaces stay later proposals.

**What you do.** The cliff has the three layers A, B and C and both rocks, the **dark rock** and the **pale rock**. Each pushes up through A and B and stops flat under C, and C lies across both tops, as at level 3. But the two rocks rise far apart, one on each side of the cliff, and **never meet**. There is no sand anywhere. Two stories fit what she can see, A→B→dark→pale→C and A→B→pale→dark→C, and she can play both and watch them build the same cliff. The honest answer to *for sure?* is *not enough to tell*. Then comes the new question: **could one more look tell them apart?** Here the answer is *No look can tell*. Every place the rocks meet a layer is already in view, and there is no place where they meet each other.

This is the last of four honest answers. Levels 2 and 3 teach that a look can decide, level 4 that sand does not always matter, and level 5 that one look may not be enough. Level 6 teaches that sometimes no look at this cliff can decide. It also turns level 4 around: there, sand covered the cliff yet one story fitted; here, nothing is hidden, yet two stories fit. So neither "sand means can't tell" nor "nothing hidden means sure" works as a shortcut. Stable level ID 6, **grown-up band only**: `LEVELS` becomes `school: { min: 1, max: 2 }` and `grownup: { min: 1, max: 6 }` (no `order`). Two smooth grown-up rounds at level 5 step up to 6 by `src/progress/difficulty.ts`.

`describeLevel(6)`: `"Two rocks that never meet: say when no look can tell"`. The instruction (`outcrop6.start`): `"Two rocks pushed into this cliff. Make a story that fits what we can see."` It does not say that the rocks never meet; she sees that on the cliff.

**The island's rules at level 6.** Level 3's sign and rules, verbatim: **"Layers were laid flat, lower first. Nothing has been flipped. A rock that pushes in cuts whatever was already there, even another rock."** A rock cuts another only where the two meet, and these two never meet. The how-to line about real cliffs stays.

### The case, and why no look can decide

- **The real cliff:** stack A, B, C. The dark rock cuts A and B, and C covers it. The pale rock cuts A and B, and C covers it. The rocks stand apart, with plain A and B between them. The record is level 3's with nothing hidden and no crossing: `LEVEL6_OBS = { contacts: { A: 'cut', B: 'cut', C: 'covers' }, pale: { A: 'cut', B: 'cut', C: 'covers' } }`, the same values as `LEVEL3_OBS`, with `cross` never set. There is no seeded truth, and both stories are equally right.
- **Why no look can decide.** Every deposit–rock contact on the cliff (six of them) is in the record, so nothing is left to uncover. The two fitting stories differ only in which rock came later (`predict(r).later`), and that shows only where two rocks meet, which here is nowhere. So the two stories build the same cliff. The rule test states this directly: for the two fitting ribbons, `predict` gives the same stack and the same contact for every deposit and rock. It does not lean on `informative`, which is true for `look-cross` only because `afterLook` would invent a crossing that this cliff does not have.
- **The claim is scoped.** The pet and the how-to say that no look **at this cliff** can tell, under the island's rules. They never say the order cannot be known. The study's USGS anchor already says numerical ages need other evidence, and the game does not offer any.
- **Only one record.** A seeded variant with both rocks cutting C (fits A→B→C→dark→pale and A→B→C→pale→dark) was enumerated and left out. It teaches the same thing and needs new hint and reason wording. Variety comes from the draw below.

**Every accepted history** (enumerated over all 120 ribbons with `fitting` exactly as it is on `main`; the rule tests assert this):

| Observations | Ribbons that fit |
| --- | --- |
| Level 6, nothing hidden | A→B→X→Y→C and A→B→Y→X→C (2 of 120) |

**The first broken rule** uses level 3's fixed order unchanged. There is no crossing to check, so the `cross` rule never fires. The 118 wrong ribbons split into 100 stack (60 A/B, 40 B/C), 14 cut (5 dark on A, 5 dark on B, 2 pale on A, 2 pale on B), 4 cover (3 dark on C, 1 pale on C) and 0 crossing. Every reason already has a wording (`outcrop.why.*`, `outcrop3.why.*`), and no `outcrop4.why.*` line plays.

### Steps, answers and accounting at level 6

The steps run order, for sure?, **decide**, and the round closes. A new step `decide` sits where *look* sits at levels 2–5, and there is no order-again step.

- **Order:** check either fitting ribbon. Fit line `outcrop.fit.sand` ("This story fits everything we can see."), then *for sure?*. Wrong ribbons count one miss per distinct ribbon (there is one record state).
- **For sure?** *Not enough to tell* is right, and the pet says `outcrop.sure.right.2` ("Right. Could one more look tell them apart?"). A wrong *Yes* is one miss, once. The ribbon becomes the other fitting story and Play runs: the story frame builds the same cliff with the rocks' order swapped. The pet says `outcrop6.sure.wrong` ("This story fits too! Swap the two rocks, and the cliff looks just the same."). A second wrong *Yes* swaps back, free.
- **Decide:** the answer row's two buttons, in the boxes the *for sure?* answers use (`answers[0]` and `answers[1]`: 300 × 110 upright, 360 × 100 sideways, so no new boxes and every target stays at least 100 units). They are **One more look** (`outcrop6.answer.look`) and **No look can tell** (`outcrop6.answer.none`).
  - **No look can tell** is right. The round closes with `outcrop6.close` ("Case closed! The two rocks never meet, so nothing on this cliff shows which pushed in first. Both stories fit."). Her ribbon stays as she left it, and the close never says "it was this story".
  - **One more look** is **not a miss**. At levels 2–5 an uninformative look is a miss because a look that decides was on offer and she chose a different one. Here none decides, so looking is the honest way to make sure. The step changes to *look* with three look cards: `look-gap` ("Look between the two rocks."), `look-low` (level 3's "where the dark rock meets A") and `look-top` (level 3's "where C lies over the two rocks"). Previews are free as before. Committing a card opens the lens on that place and costs nothing. `look-gap` shows plain A and B running unbroken between the two rocks, and the pet says `outcrop6.result.look-gap` ("Plain A and B between them. The two rocks never meet."). `look-low` and `look-top` say `outcrop6.result.same` ("That looks the same in both stories."). When the lens closes, the step returns to *decide*. A card already committed is dimmed and no longer a target. After all three, only the decide buttons remain to answer. No look changes the record, and `fitting` still gives both stories.
  - So the only misses at level 6 are wrong ribbons and a wrong *Yes*, and the glow after two misses can only fire in *order* or *for sure?*.
- **Show a hint** at *decide* or *look*: the pet says `outcrop6.hint.decide` ("Do the two rocks meet anywhere? Is any place still hidden?"), the step returns to *decide* if it was on *look*, and **No look can tell** glows. That is one hint, and a further press only repeats the words. At *for sure?*: `outcrop6.hint.sure` ("Swap the two rock cards and press Play. Does the cliff change?"), and *Not enough to tell* glows.
- Nothing is filed or saved, and one ordinary sticker comes from `ctx.finish({ misses, hints })`. **Start again** rebuilds the same round and keeps misses and hints.

### Hints and the seeded round

**The hint walk** is level 3's with the sand in place: the target is the fitting ribbon sharing the longest opening run, with ties going to A→B→X→Y→C. The counts of ribbons needing 0, 1, 2, 3 and 4 hints are **2, 17, 46, 43 and 12**, so at most four hints are needed from any ribbon. The words are `hintLine3(step, null)`, which never claims an order between the rocks: `outcrop3.hint.A`, `outcrop.hint.B.after-A`, `outcrop3.hint.C` ("C is on top and lies over both rocks, so C came last.", true here) and `outcrop3.hint.<rock>.between`. They say "a story that fits", never "the story", for the whole round.

**The seeded round** draws:
- the three layer patterns and colours and the pale rock's look, as at level 3;
- which side the dark rock stands on, with the pale rock on the other side;
- the opening ribbon, one of the **46** two-hint ribbons (`openingSet(6)` uses `LEVEL6_OBS`);
- the order of the three look cards.

There is no truth to draw.

### What the build changes

- **`logic.ts`:**
  - `Level` gains 6, `LEVELS.grownup.max` becomes 6, and `ribbons(6)` is `RIBBONS5`. Add `LEVEL6_OBS`, and `obsOf` returns it at level 6.
  - `LookId` gains `look-gap`, and `LOOKS6` is `look-gap`, `look-low` and `look-top`. `afterLook` passes `look-gap` through unchanged.
  - `Step` gains `'decide'`, and a new `decide(s, choice: 'look' | 'none')` handles that step. `look()` at level 6 counts nothing, marks the card seen and returns to `decide`. `answer()` sends a right *Not enough to tell* at level 6 to `decide`.
  - `rightAnswer` already returns `'unsure'`, because two ribbons fit.
- **`layout.ts`:** `targets(l, 'decide')` returns the two answer boxes named *One more look* and *No look can tell*. `STEPS` gains `'decide'`, so the layout and upright tests cover it with no new boxes.
- **Drawing (`common.ts`, `game.ts`):** `drawSection` gains `apart`. The two rocks stand upright about a quarter of the frame's width in from each side, with at least one rock's width of plain layer between them, and neither is ever drawn cut by the other. Level 6 sets `apart` on both the cliff and the story frame, for every ribbon. A story frame that drew a crossing would show evidence the cliff does not have. `playLines(r, { apart: true })` skips the `outcrop3.*.cross.*` branch and uses the existing `outcrop.dark.<n>` and `outcrop3.pale.<n>` lines, so Play never says one rock pushes through the other. The lens for `look-gap` shows the stretch of A and B between the rocks.
- **Voice (`outcrop6.*`):**
  - `start`, `sure.wrong`, `answer.look`, `answer.none` and `close`;
  - `preview.look-gap` and `result.look-gap`, plus `result.same`;
  - `hint.sure` and `hint.decide`.

  Then `node scripts/content-barrels.mjs`.
- **How-to (`howto.ts`):** a level-6 step (`"If both stories build the same cliff, say no look can tell."`). `autotouch()` at level 6 plays one wrong Check, one hint, a fitting ribbon, *Not enough to tell*, then *No look can tell*.
- **Grown-ups' wording** gains nothing. The game's sentence already says "say when the rocks can't tell".

### Rule tests and check tier for the level 6 build

- **Rule tests (`logic6.test.ts`):**
  - the accepted-history table exactly;
  - the `whyNot` counts above (118 reasons, no crossing);
  - the hint histogram and the 46-ribbon opening set;
  - **the two fitting stories build the same cliff**: `predict` gives the same stack and the same contact for every deposit and rock, and differs only in `later`;
  - every deposit–rock contact is in `LEVEL6_OBS`, and `cross` is unset;
  - `fitting` gives both stories after each of `LOOKS6`, and `LOOKS6` contains neither `look-cross` nor `look-sand`;
  - `makeRound(6, rng)` gives both sides across seeds and always opens in the 46-ribbon set;
  - the step flow: order → sure → decide → done, and order → sure → decide → look → decide → done;
  - a wrong *Yes* counts once, while *One more look* and every committed look count nothing, and a committed card is ignored the second time;
  - the hint at *decide* is counted once per press that changes something;
  - `hintLine3(…, null)` never names a rock order, and `playLines(r, { apart: true })` never uses a crossing line.

  Levels 1–5 tests stay unchanged.
- **Check tier:** new interaction (a new step, the apart drawing and free looks). Run typecheck and unit tests, then one filtered `outcropdetective` play at level 6 at 390 × 625 with captions: one wrong Check, one Show a hint, a wrong *Yes*, *Not enough to tell*, *One more look* with `look-gap`, *No look can tell*, and the finish with one sticker. Then `fingerdemo` at level 6 and one upright screenshot showing the two rocks apart. Run `npm run build` only if shared files or assets change.

**Source check.** Nothing new was opened. Level 3's note stands: the USGS *Geologic Time, Then and Now* page states cross-cutting in general terms, and its point that numerical ages need other evidence keeps the "no look at this cliff" wording honest. All counts in this section were enumerated by a throwaway vitest file (deleted) over all 120 ribbons, using `fitting`, `whyNot`, `hintsToFit`, `informative` and `predict` from `logic.ts` on `origin/main` as of 2026-12-09. The left-out both-cut-C variant was enumerated the same way: 2 fit, 118 reasons, hint counts 2, 18, 52, 48, 0.

## Source check

Nothing new was opened for this packet. The study's opened anchors stand as it recorded them: NGSS 4-ESS1-1 (rock patterns as evidence of landscape change), NGSS MS-ESS2-2 (compressed time must be disclosed, so Play is a story, not a rate) and the USGS *Geologic Time, Then and Now* page (layer relationships order events; numerical ages need other evidence; *older is lower* belongs to the stated undisturbed model only). The cliff, its rules, the cards and the accounting are invented game rules, checked here by enumerating all 24 ribbons in each observation state (levels 1–2) and all 120 ribbons in each level-3, level-4, level-5 and level-6 observation state. Solving the case shows that the player ordered this cliff's events and said what its visible contacts support; it is not evidence about geology understanding in general.
