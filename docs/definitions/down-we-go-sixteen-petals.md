# Down We Go, level 6: Sixteen petals (definition)

Defined 2026-12-07 from the parent [definition's What comes next](down-we-go.md#what-comes-next) (Next ten line 2109), after level 5 *[Who glows](down-we-go-who-glows.md)* landed (PR #2792). Docs only: no level, voice line, art or test exists yet. Levels 1–5 are built ([game page](../games/down-we-go.md)); this adds **level 6**, the next free ID. Nothing here renumbers levels 1–5 or changes their rules, and nothing waits on the developer (standing rules S1 and S8, [decision record](../archive/DECISIONS-2026-10-23.md#standing-rules)).

**Fun action and purpose:** level 4's covered dial, on a bigger sun dial and in two coves. The dial now has **sixteen petals**, drawn as four little bunches of four, so the rope can show 16, 8, 4, 2 and 1 before the light runs out. In the clear cove each knot still leaves half the light. Then the boat rows to a cloudy cove where **each knot leaves only a quarter**: 16, then 4, then 1, then the dial stays shut. She picks the dial that fits under the shell, and the cover lifts. The learning purpose is **the fading multiplies (each knot leaves a share of what reached the knot above), and cloudy water leaves a smaller share**, which is the parent's school aim (clear against cloudy, multiplying against taking away) made into one decision. The wrong dials on every question include the other cove's rule, so the contrast is what she chooses between.

## Identity and overlap

Rechecked 2026-12-07 against the game page and the catalog. Level 4 (*Half each knot*) owns the covered dial with the halving rule on an eight-petal dial and a four-question pool; level 6 keeps its interaction and adds the cloudy rule and a larger pool, which the parent said needs a dial with more petals. Level 3 (*Clear water, cloudy water*) owns the comparison of the two coves by planting; level 6 asks for the reading itself. **Far Lights** owns brightness against distance from a lamp; here the light comes from above and the question is the share each knot leaves. No other game asks for a repeated fraction of a quantity.

## The model (`logic.ts`)

- **A sixteen-petal rope:** `fadeFrom(top, water)` generalises the parent's `fade(water)` (which becomes `fadeFrom(8, water)`, its tests unchanged). Each knot leaves half (`clear`) or a quarter (`cloudy`) of the knot above, and under one petal the dial stays shut, as the parent rules. On five knots: `fadeFrom(16, 'clear')` is `[16, 8, 4, 2, 1]` and `fadeFrom(16, 'cloudy')` is `[16, 4, 1, 0, 0]`. Five knots, as every level, so the layout is unchanged.
- **A level-6 question** is level 4's `DialQ` plus `water: 'clear' | 'cloudy'`: `{ water, shown, at, options, answer, next }`, the answer read from `fadeFrom(16, water)[at]`. `shareOf(water)` gives 2 or 4 for the hint (the parent's `halfOf` stays for level 4).
- **A round** is four questions: two in the clear cove, then two in the cloudy cove. Each cove's first question is a "next reading"; the second is drawn from that cove's other questions; none repeats; options are shuffled.

### The question pool

These are rule tests verbatim. On every question one wrong dial is the other cove's rule; in the clear cove's covered questions that dial is also "no change from below", because a quarter of the knot above is exactly the knot below.

**Clear cove** (`16, 8, 4, 2, 1`):

| Question | Shown | Answer | The two wrong dials, and the mistake each one is |
| --- | --- | --- | --- |
| Next reading | 16, 8, ? | 4 | 2 (a quarter, the cloudy rule), 0 (took eight away again) |
| Next reading | …, 8, 4, ? | 2 | 1 (a quarter), 0 (took four away again) |
| Next reading | …, 4, 2, ? | 1 | 0 (a quarter of two is under one petal; also took two away again), 2 (no change) |
| The covered dial | 16, ?, 4 | 8 | 4 (a quarter of sixteen; no change from below), 10 (halfway between) |
| The covered dial | 8, ?, 2 | 4 | 2 (a quarter of eight; no change from below), 5 (halfway between) |
| The covered dial | 4, ?, 1 | 2 | 1 (a quarter of four; no change from below), 3 (halfway between, rounded up) |

**Cloudy cove** (`16, 4, 1, 0, 0`):

| Question | Shown | Answer | The two wrong dials, and the mistake each one is |
| --- | --- | --- | --- |
| Next reading | 16, ? | 4 | 8 (half, the clear rule), 12 (took a quarter away instead of leaving a quarter) |
| Next reading | 16, 4, ? | 1 | 2 (half), 4 (no change) |
| The covered dial | 16, ?, 1 | 4 | 8 (half), 1 (no change from below) |
| The covered dial | 4, ?, 0 | 1 | 2 (half), 0 (no change from below) |

Ten questions, against level 4's four: a clear round is one of 15 pairs and a cloudy round one of 6. Every answer is at least one petal, so the shut dial is only ever shown, never asked for.

## Level

| Level | Name | Bands | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 6 | **Sixteen petals** | school | Which dial fits a covered knot, from the rule of the cove she is in: half in clear water, a quarter in cloudy water | The fourth dial uncovered |

`BandLevels`: `school: { min: 2, max: 6, order: [2, 5, 3, 4, 6] }`; pre-K unchanged (`{ min: 1, max: 5, order: [1, 2, 5] }`). Level 6 follows level 4 because it needs the halving rule first. `LEVEL_NAMES[6]`: "Sixteen petals: choose the dial that fits a covered knot, half each knot in clear water and a quarter in cloudy water". No level is renumbered, so saved levels and pins stay valid.

## Screen and controls

Level 4's scene, cover and three dial cards, unchanged except for these:

- **The sixteen-petal dial** (`dialArt(open, r, faded, petals = 8)`, levels 1–5 keep eight): sixteen petals in **four bunches of four**, one bunch to each quarter of the dial with a clear gap between bunches, filled in order from the top bunch clockwise. So 16 is four full bunches, 8 two, 4 one, 2 half a bunch and 1 a single petal: the readings and the quarter rule read by shape, without counting sixteen petals. Open petals raised and filled, shut ones flat outlines, as the parent. Petals narrower than the eight-petal ones, at least 7 logical units wide.
- **Size:** the eight-petal dial's 48-unit radius is too small for sixteen petals. Level 6 draws the rope dials at `dialR6 = min(60, floor(band / 2) - 4)` (60 upright, where bands are 210; at least 52 at the smallest landscape band of 112) and the dial on each card at radius 62. Both are displays; the cards stay the 150 × 150 targets. `downLayout` gains `dialR6`; nothing else moves (the dial at `ropeX - 135` clears the lantern at either radius).
- **Two coves:** the clear cove first, with level 4's water. After its second question the boat rows across (a short pan, no wait on her) and the cloudy cove is drawn as level 3 draws cloudy water, murkier, never black. The parent's `down.cloudy` line plays the first time a session reaches it.
- **The hint picture:** the dial above the cover opens and its petals split into two halves (clear) or four quarters (cloudy); the part that stays brightens and the rest fades. With the bunches, a cloudy quarter is one bunch from 16, one petal from 4.
- **Lantern, sound and music** as level 4: the lantern is display only and drops to the covered knot once the right card is tapped; `STYLES.bubbles`.

`downLayout(view, 5)` (five knots) at level 6 returns level 4's rectangles plus `dialR6`; the layout test runs the four views and asserts the cards' minimums, no overlap, the Home button and pet corner clear, every dial inside its band and `view`, and null rather than shrink.

## Accounting, help and finishing

- **Free, never a miss:** the **first question in each cove** (each is a prediction: the clear cove's is the first look at the bigger dial, the cloudy cove's the first look at its rule). A wrong card there lifts the cover and shows the real dial, with the cove's rule spoken.
- **Counted, one miss and a gentle `boing`:** a wrong card on a cove's second question. The cover lifts halfway and the pet shows the dial above: "Half of 8 is 4" (clear, the existing slotted `down.hint.4`) or "A quarter of 16 is 4" (cloudy, a new slotted line).
- **Two misses on one question** glow the right card; the shell counts **one hint**, once per question.
- **Show a hint** (pause sheet, 1 hint each): the hint picture above, plus the matching hint line.
- **Start again** (pause sheet): the same question, keeping misses and hints.
- **Assisted ending and finishing** as level 4: every cover lifts through her own tap, one ordinary sticker; after the fourth cover lifts the lantern rides back up, then `ctx.finish({ misses, hints })` once, with the parent's guarded ride timers.
- **Adaptation:** two counted questions a round, as level 4 has two. A smooth round shows she applied each cove's rule to a pretend dial; the how-to card says it is not evidence about real depths or real water.

## Speech (`voice.ts`)

`ctx.instruct` for the instruction (said again when the cove changes); `ctx.say` otherwise. **Voice plan:** the new slot-free lines use the prefix `downsixteen.`, which `scripts/voice-clips` does not render, so the build passes `clips.test.mjs` on device speech (as level 5 did with `downglow.`); a later Better voice line renames them to `down.` and renders their clips. The slotted hint line keeps the `down.` prefix, since slotted lines never get clips. The building session opens the source below again (S1) and records the check in its verification entry.

- `downsixteen.instruct.clear`: "This sun dial has sixteen petals. Each knot leaves half the light. Which dial is hiding?"
- `downsixteen.instruct.cloudy`: "Now the water is cloudy. Each knot leaves only a quarter of the light. Which dial is hiding?"
- `downsixteen.right.cloudy`: "That is the one. In cloudy water each knot leaves a quarter." (The clear cove reuses `down.dial.right`.)
- `down.hint.6` (slotted): "A quarter of {n} is {quarter}."
- `downsixteen.share` (once per session, after the first level-6 finish): "In the real sea too, each step down leaves only part of the light, and cloudy water leaves less."
- Existing lines reused: `down.cloudy` (first cloudy cove of a session), `down.dial.right`, `down.hint.4`, `down.limits`.

No line gives a depth in metres, a percentage or a zone name, and none says a real sea halves or quarters its light: half and a quarter are the game's numbers, and `downsixteen.share` claims only the multiplying kind of fade and that cloudy water fades faster.

## Source check (S1, this session)

| Claim the level makes | Source and what it says |
| --- | --- |
| Light fades by a share at each step down (it multiplies; it is not a fixed amount taken away) | Susan Hautala, *Physics Across Oceanography: Fluid Mechanics and Waves* (University of Washington, 2020), chapter [61 Absorption](https://uw.pressbooks.pub/ocean285/chapter/absorption/), read 2026-12-07 in the browser pane: "there is an exponential decay in energy flux … moving deeper below the surface of the ocean", the solution "for constant" absorption coefficient. The page's equations are images, so no formula is quoted. That each equal step leaves the same share is a consequence of that exponential decay, not a sentence on the page. |
| Cloudy water fades faster | The same chapter defines the upper ocean's bulk absorption coefficient from how much of each constituent the water holds, "including phytoplankton" (more in the water, a larger coefficient, a faster decay). The parent's check (re-read 2026-11-20): NOAA Ocean Service, [What is turbidity?](https://oceanservice.noaa.gov/facts/turbidity.html), "light-blocking particles"; University of Hawai‘i, [Light in the Ocean](https://manoa.hawaii.edu/exploringourfluidearth/physical/ocean-depths/light-ocean), about 80 m of lit water in clear tropical water against "a few centimeters" in turbid water. |

**Could not be read:** a University of North Carolina Wilmington Secchi-disk page found by search (404). Nothing here depends on it.

**What this changes for the parent.** The parent held back the last clause of `down.limits` until a source stated exponential attenuation. This chapter does, so level 6's `downsixteen.share` may say the real fade multiplies. `down.limits` itself stays as built ("This is a pretend rope. The real sea is far deeper."): restoring its clause would change level 4's speech, which is outside this level; the build may note it as a follow-up.

**Not supported, so not in the game:** the real share at any depth (it depends on the colour of the light and the water), any number of metres per knot, a real sea leaving exactly half or a quarter, and zone names.

## Rule tests (`logic.test.ts`)

1. **The ropes:** `fadeFrom(16, 'clear')` and `fadeFrom(16, 'cloudy')` as above; `fadeFrom(8, w)` equals the parent's `fade(w)` for both waters.
2. **The pool verbatim:** the ten questions, shown readings, answers and options, each answer equal to `fadeFrom(16, water)[at]`.
3. **Every question is fair:** three distinct options, exactly one equal to the rule's value, no answer below one petal, no option above 16 or below 0, and the question carries its water.
4. **The other cove's rule is always on offer:** every question has a wrong option equal to the other water's share of the dial above (a shut dial when that share is under one petal).
5. **Rounds:** four questions, two clear then two cloudy, each cove's first a "next reading", none repeated; the same seed gives the same round.
6. **Accounting:** each cove's first question never counts; a wrong card on a second question counts one; two misses on a question give exactly one glow hint; misses never block the right card.
7. **Hints lead somewhere:** the hint's knot is the one above the cover; its split (two or four parts) matches the cove; the glowed card is the answer.
8. **Unchanged levels:** level 4's eight-petal pool and `questionsFor` are unchanged; `rangeFor(LEVELS, 'school')` is `[2, 5, 3, 4, 6]` and pre-K `[1, 2, 5]`.
9. **Layout:** `downLayout` at the four views for level 6, with `dialR6` and the petal width as in [Screen and controls](#screen-and-controls).

## Ghost finger, how-to card and registration

- **Ghost finger:** `autotouch()` at level 6 taps the card showing the cove's share of the dial above the cover (half or a quarter). `fingerdemo` runs at level 6.
- **How-to card** (`howto.ts`, `{ from: 6, to: 6 }` entries): step "Tap the dial that fits the covered knot: in clear water each knot leaves half the light, in cloudy water a quarter." Finish: "The round ends when the fourth dial is uncovered." Note: "About 8 and up. The first question in each cove never counts. Half and a quarter are pretend numbers; in the real sea light also fades by a share at each step, faster in cloudy water." The goal line is shared by every level and already covers this one.
- **Co-play:** one person reads the dial above aloud, the other says what half or a quarter of it is before tapping; swap each cove. **Off-screen** (the parent's spoken tip stays: sheets of paper over a torch).
- **Unchanged:** ID, land (Bubble Beach), region, `challenge`, skills, music, hub icon and sticker. A new level adds no game to a land page. **Journal:** nothing filed. **Saves:** nothing new.

## Check tier

New level on an existing interaction (level 4's cards), with a changed dial drawing: typecheck and rule tests 1–9 plus the registry, barrels and how-to tests; one filtered browser play of level 6 with the free first question wrong, one counted wrong card in the cloudy cove, a hint and the right cards; `fingerdemo` at level 6; one portrait screenshot of the cloudy cove's covered question (the check that sixteen petals in bunches read on a phone and the cloudy water stays readable); `npm run build`, because voice and how-to files change. No clip render (see the voice plan).

What a phone playtest could answer later, without holding the build: whether the four bunches make 16, 8 and 4 readable at a glance, and whether the cloudy cove's quarter feels like a new rule or like a trick.

## Open decisions

Each has a default the build uses.

1. **Its own level, school top.** Default: level 6 after level 4. Alternative: replace level 4's pool with the sixteen-petal one; not chosen, because level 4's eight-petal dial is the easier first step and renaming its rules would change a built level.
2. **Bunches of four.** Default: four bunches of four petals. Alternative: two rings of eight; not chosen, because bunches make a quarter one bunch, which is the cloudy rule.
3. **Clear cove first.** Default: always clear then cloudy, so the familiar rule comes first. Alternative: seeded order as level 3; not chosen, because the cloudy rule is new here.
4. **Device speech first.** Default: the `downsixteen.` prefix and a later Better voice line. Alternative: render the clips in the build; not chosen, because scheduled builds may not run the local voice model.
