# Down We Go, level 5: Who glows (definition)

Defined 2026-12-04 from the parent [definition's What comes next](down-we-go.md#what-comes-next) (Next ten line 2039). Built 2026-12-04 on `claude/down-we-go-who-glows` ([game page](../games/down-we-go.md)); its voice clips are the one step left before merge. Docs only: no level, voice line, art or test exists yet. Levels 1–4 are built ([game page](../games/down-we-go.md)); this adds **level 5**, the next free ID. Nothing here renumbers levels 1–4 or changes their rules, and nothing waits on the developer (standing rules S1 and S8, [decision record](../archive/DECISIONS-2026-10-23.md#standing-rules)).

**Fun action and purpose:** the lantern goes down the rope to where the friends of the deep are waiting. With the lantern lit, every friend shines warm yellow in its glow. She hoods the lantern and, down where the sun dial is shut, some friends keep shining by themselves in blue while the rest fade to pale outlines. She taps the friends who make their own light, and they swim up to wave at the boat. The learning purpose is **some animals make their own light, and you can only find out by looking where no other light reaches** (light from a thing itself against light shining on it; NOAA Ocean Literacy concept 5, a great diversity of life, as the [oceans study](../deep-dives/subjects/oceans.md) reads it). The test is hers: hood the lantern at a knot whose dial is shut, and see.

**Three lights, kept apart.** The parent keeps daylight (the sun dial) and lantern light apart. This level adds a third, **a friend's own light**, and keeps all three apart:

- The **sun dial** still reads only daylight from above. A glowing friend beside it never opens a petal (the dial faces up under its shade), and a test checks that level 5's readings are the dive's daylight list and nothing else.
- The **lantern** is her light. With it lit, every friend in its circle shines warm yellow, so glowing and not glowing look alike. Hooding it is the experiment.
- A **friend's glow** is blue-green and shows only where the dial is shut and the lantern is hooded.

There is **no seaweed in level 5**: no sprout, ledge planting or need card. No line or picture suggests glow light, or lantern light, could grow seaweed.

## Identity and overlap

Rechecked 2026-12-04 against the parent's list and the catalog. **Far Lights** owns brightness against distance from a lamp; here the question is *whose* light it is, not how bright. **Light Lab** steers beams; nothing is steered here. **Photo Safari** and **Puddle Lens** own finding and looking at living things; here the finding is decided by an experiment she runs (hood the lantern where daylight is gone), and what she taps is read from that evidence. **Habitat Helpers** owns what a place gives an animal; nothing here says where an animal lives or why.

**Identity test (from the parent).** The parent warns against rounds that are only "lower the lantern and look". Level 5's decision is twofold and both halves come from evidence on the rope: *where* the test can work (a knot whose dial is shut; daylight elsewhere shines on everyone, so a hooded lantern there tells her nothing) and *which* friends make their own light (the ones still shining there with the lantern hooded). The kind of friend is never a cue: each kind appears both glowing and not glowing within a round, so only the test answers.

## The model (`logic.ts`)

- **A glow dive** is `{ light: number[], friends: Friend[] }`, with `light` a non-rising list from 8 as in levels 1–2, and `Friend = { knot: number, kind: 'fish' | 'squid' | 'jelly', glows: boolean | null }`. A friend at a knot whose daylight is above 0 has `glows: null`: the game never decides whether it glows, because nothing she can see could tell.
- `testable(dive, k)`: `dive.light[k] === 0`. `targets(dive)`: friends with `glows === true` (all at testable knots).
- **Every dive is fair:** at least one testable knot; at least one glowing friend and at least one friend at a testable knot that does not glow; at most two friends per knot; the glowing friends are most of the friends at testable knots (the source's "most", below) but never all of them.
- **Kind is no cue:** across a round's three dives, each kind that appears at a testable knot appears at least once glowing and at least once not.
- **Pre-K dives** have four knots, `[8, 4, 0, 0]`, and three friends, all at the two dark knots, two glowing. **School dives** have five knots from `{8, 4, 2, 1, 0}` with at least two lit and at least one dark, and five friends: two at lit knots (`glows: null`) and three at dark knots, two glowing. At school, dials open only where she lowers the lantern (as level 2), so finding the dark knots is part of the job.

### The authored dives

Rule tests verbatim. The first dive of each round is authored; the other two are seeded.

| Band | Light by knot (top first) | Friends (knot: kind, glows) | Targets |
| --- | --- | --- | --- |
| pre-K | 8, 4, 0, 0 | 2: fish, yes · 2: jelly, no · 3: squid, yes | the fish at 2, the squid at 3 |
| school | 8, 4, 1, 0, 0 | 0: fish, — · 2: jelly, — · 3: squid, yes · 3: fish, no · 4: jelly, yes | the squid at 3, the jelly at 4 |

The school dive puts a friend at a knot with one petal of daylight, so "dim" and "dark" are told apart by the dial, not by the colour of the water.

## Level

| Level | Name | Bands | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 5 | **Who glows** | pre-K, school | Where on the rope the hooded-lantern test can work, then which friends there make their own light | The third dive's glowing friends have all swum up |

`BandLevels` becomes `prek: { min: 1, max: 5, order: [1, 2, 5] }` and `school: { min: 2, max: 5, order: [2, 5, 3, 4] }` (as Attic Finds does): level 5 follows level 2 in both bands because it asks no arithmetic, and it comes before the coves and the halving rule at school. `LEVEL_NAMES[5]`: "Who glows: hood the lantern where daylight is gone and find the friends who make their own light".

**A dive:** the lantern starts at the boat. Pre-K: the ride of level 1 opens every dial first, so the dark knots are visible from the start. School: dials open only at knots she lowers the lantern to. The dive ends when every target has swum up; three dives make the round.

## Screen and controls

The parent's scene, rope, dials, lantern and pet corner are unchanged; ledges and the need card are not drawn.

- **The hood** (target, at least 120 × 120) sits beside the boat: a lantern with a little cap. Tap with `onTap` to hood or unhood; touch-down tips the cap. Hooding is always free and as often as she likes. The lantern keeps its drag and knot taps; hooding while it moves is fine.
- **Hooded view:** the lantern's warm circle goes. Knots with daylight keep their water colour and their friends stay fully drawn (daylight shines on them). At knots whose daylight is 0 the water deepens to the parent's blue-violet, **never black**; glowing friends shine blue-green with a soft halo; the rest become pale outlines, so every target stays visible.
- **Friends** (targets, at least 110 × 110, two side by side per knot between the rope and the rock wall) are tapped with `onTap`. Touch-down makes one wiggle. Drawn new in `art.ts` with `src/art/palette.ts`: a round fish, a squid and a jelly, friendly, no teeth, nothing chases, hides or startles (the parent's tone rule). Each has a lantern-lit look (warm), a glowing look (blue-green, with the light drawn in spots or along the body) and an outline look. The parent's glowing fish at the darkest knot is replaced in level 5 by these friends.
- **Kept evidence:** once a dark knot has been seen hooded, each friend there keeps a small mark after the lantern is lit again (a blue spark for "glows", a plain ring for "does not"), so nothing has to be remembered.
- **Swim up:** a found friend swims up the rope with a pentatonic step per knot (`src/audio/notes.ts`) and waits beside the boat, waving.
- **Sound:** the parent's palette; a soft "hush" when the hood closes. Music `STYLES.bubbles`.

`downLayout(view, 5)` adds the hood and the friend slots; its test runs the four views and asserts the targets' minimums, no overlap, the Home button and pet corner clear, everything inside `view`, and null rather than shrink.

## Accounting, help and finishing

- **Free, never a miss:** moving the lantern; hooding and unhooding; tapping a friend at a dark knot she has **not yet seen hooded** (a prediction: the lantern hoods by itself for a moment and she sees, then "It makes its own light!" and it swims up, or "It was only shining in our lantern light. Now we know."); tapping a friend at a knot **with daylight** (the pet: "Daylight shines on everyone here, so we can't tell. Look where the dial is shut."); tapping a target already found.
- **Counted, one miss and a gentle `boing`:** tapping a friend whose ring mark shows she saw it not glowing (the pet: "In the dark it didn't shine. Find one that glows."). This is a claim the visible evidence already decides.
- **Two misses in one dive** glow a target; the shell counts **one hint**, once per dive.
- **Show a hint** (pause sheet, 1 hint each): the lantern goes to the nearest dark knot with an unfound target and hoods itself, and that target pulses.
- **Start again** (pause sheet): the same dive, keeping misses and hints.
- **Assisted ending and finishing** as the parent: every target swims up through her own tap, one ordinary sticker, the lantern rides back up with the friends waving, `ctx.finish({ misses, hints })` once, guarded ride timers.
- **Adaptation:** a smooth round shows she used the hooded test to tell own light from lantern light; the how-to card says it is not evidence about which real animals glow.

## Speech (`voice.ts`)

`ctx.instruct` for the instruction; `ctx.say` otherwise. **As built (2026-12-07):** the nine new slot-free lines use the `downglow.` prefix, which `scripts/voice-clips` does not render, so they play on device speech until a Better voice line renames them back to `down.` and renders their clips. The building session opens the source below again (S1) and records the check in its verification entry.

- `downglow.instruct`: "Some friends make their own light. Hood the lantern where the daylight is gone, and tap the friends who glow."
- `downglow.hooded` (the first hood of a dive): "Lantern off. Who is still shining?"
- `downglow.own`: "It makes its own light!" `downglow.lit`: "It was only shining in our lantern light. Now we know."
- `downglow.daylit`: "Daylight shines on everyone here, so we can't tell. Look where the dial is shut."
- `downglow.wrongGlow`: "In the dark it didn't shine. Find one that glows." `downglow.hint`: "Hood the lantern down here."
- `down.glow` (existing, once per session): "Some animals in the dark sea make their own light."
- `downglow.blue` (once per session, the first glow seen): "Their light is blue. Blue light travels best through water."
- `downglow.why` (once per session, after the first level-5 finish): "Their light may help them find food, find a partner or stay safe. Scientists are still finding out."

None names a species, gives a depth, says glowing lures or hides anything, or says any light grows seaweed. Every line above is slot-free, so the build must render their clips (see [Check tier](#check-tier)).

## Source check (S1, this session)

Read 2026-12-04 through a fetch that returns quoted passages:

| Claim the level makes | Source and what it says |
| --- | --- |
| Some animals make their own light | NOAA Ocean Exploration, [What is bioluminescence?](https://oceanexplorer.noaa.gov/facts/bioluminescence.html) (last updated 2020-09-29): "light produced by an organism using a chemical reaction" |
| It is common in the dark sea, so most friends at the dark knots glow | The same page: "very common in the ocean", about 80 percent of the animals living between 200 and 1,000 metres; "Deep-ocean environments are almost completely dark" |
| Fish, squid and jellies are friends that may glow | The same page: "most common among fish, squid, and what we call the gelatinous zooplankton" (it names jellyfish, siphonophores and comb jellies) |
| The glow is blue because blue travels best through water | The same page: mostly blue "because this is the light that travels best through the water" (range "nearly violet to green-yellow") |
| It *may* help find food, find a partner or stay safe; nobody is sure | The same page: "helping organisms find food", "assisting in reproductive processes", "providing defensive mechanisms", and "we don't really know the main purpose or function" |

**Could not be read:** NOAA Ocean Service's bioluminescence page (404) and Smithsonian Ocean's (403, automated fetches refused). The building session may try them; nothing here depends on them.

**Not supported, so not in the game:** glowing lures or anglerfish, lanternfish or any named species, hiding by matching light from above, glowing waves or glowing plankton at the surface, startle flashes, glowing clouds or ink (also ruled out by the parent's tone rule), any depth in metres, and which real kinds of fish, squid or jelly glow (the friends' glow is pretend and seeded, and the how-to card says so).

## Rule tests (`logic.test.ts`)

1. **Authored dives** for both bands, friend for friend, with their targets.
2. **Every dive is fair** over 300 seeds per band: the rules under [The model](#the-model-logicts), the friend counts per band, and `glows === null` exactly at knots with daylight.
3. **Kind is no cue:** in every seeded round, each kind at a testable knot appears glowing and not glowing.
4. **The dial reads daylight only:** level 5's dial readings equal `light`, whatever friends glow there.
5. **Accounting:** an untested dark friend never counts; a daylight friend never counts; a ring-marked friend counts one; a found target counts nothing; two misses give exactly one glow hint per dive; misses never block a target.
6. **Hints lead somewhere:** the hint's knot is testable and holds an unfound target.
7. **Layout:** `downLayout` at four views for level 5.
8. **Ladder:** `rangeFor(LEVELS, 'prek')` is `[1, 2, 5]` and school `[2, 5, 3, 4]`; levels 1–4 keep their names and rules.

## Ghost finger, how-to card and registration

- **Ghost finger:** `autotouch()` at level 5 drags the lantern down to the first knot whose dial is shut (at school, opening dials on the way), taps the hood, then taps each glowing friend. `fingerdemo` runs at level 5.
- **How-to card** (`howto.ts`, `{ from: 5, to: 5 }` entries): steps "Take the lantern down to where the sun dial is shut"; "Tap the hood to cover the lantern; the friends who still shine make their own light"; "Tap each friend who glows". Finish: "The round ends when the third dive's glowing friends have swum up". Notes: "Hooding the lantern is always free, and so is tapping a friend before she has looked in the dark"; "Friends where daylight still reaches can't be tested, and tapping them is never a miss"; "Which pretend friend glows changes every dive. In the real sea many fish, squid and jellies of the dark deep make their own light"; "Rounds without hints move her up, which means she used the test, not that she knows which real animals glow". The goal line stays the parent's for levels 1–4; level 5 gets "Find the friends who make their own light, where the daylight is gone".
- **Co-play:** one person is the lamplighter (hoods and unhoods the lantern, says "lights out"), the other spots the friends still shining; swap each dive. **Off-screen** (spoken tip): "In a dark room, find things that shine by themselves, like a screen or a glow sticker, and things that only shine when a torch is on them." A torch and a dark room only.
- **Unchanged:** ID, land (Bubble Beach), region, `challenge`, skills, music, hub icon and sticker. Level 5 at pre-K adds no game to a land page, so the lands test is unaffected. **Journal:** nothing filed (an entry would need its own sourced line). **Saves:** nothing new; a band's `order` change keeps saved levels and pins valid because no level is renumbered.

## Check tier

New interaction on an existing game (the hood and friend taps): typecheck and rule tests 1–8 plus the registry and how-to tests; one filtered scripted play of level 5 at pre-K with one free prediction tap, one daylight tap at school, one counted ring-marked tap, a hint and the targets; one portrait screenshot hooded at the darkest knot (the check that the dark stays readable and the blue glow and outlines read); `fingerdemo` at level 5; `npm run build`, because voice and how-to files change. **Voice clips:** the nine new lines are slot-free, so `scripts/voice-clips/clips.test.mjs` fails until they are rendered; the build includes a **Better voice** render of those lines with `scripts/voice-clips/render.mjs` in the same PR (as Frog Hop level 21 and Pollinator Post did), or it stays draft with that one step named.

What a phone playtest could answer later, without holding the build: whether the hooded dark reads as magical rather than gloomy, and whether "only shining in our lantern light" lands without the pet's line.

## Open decisions

Each has a default the build uses.

1. **One level for both bands.** Default: pre-K and school share level 5, with school adding lit-knot friends and unopened dials. Alternative: two levels; not chosen, since the difference is the same action with one more step.
2. **No seaweed in level 5.** Default: none, so the three lights cannot blur. Alternative: plant after finding the glowers; not chosen, because it invites "does glow grow seaweed?".
3. **Seeded glow, not real species.** Default: pretend friends whose glow changes every dive. Alternative: named animals that really glow; not chosen, because the source names groups, not which members glow, and a fixed answer would make the test pointless.
