# Life Story Lab, levels 1–3 (definition)

**Built:** levels 1–2 (PR #2650) and level 3 with the school band (PR #2657, 2026-12-02). The source check ran with level 3; see below. **Level 4** (*Two kinds of growing*, school) is defined in [life-story-lab-4.md](life-story-lab-4.md) and built (2026-12-07).

Defined 2026-12-02 as slice **4** of the [life-science study](../deep-dives/subjects/life-science.md#build-slices-in-order), from its [candidate row](../deep-dives/subjects/life-science.md#candidates-and-recommended-order), [anchors](../deep-dives/subjects/life-science.md#anchors-and-evidence-limits), [experience notes](../deep-dives/subjects/life-science.md#experience-and-presentation) and the October 23 decision that confirmed it as a new game. It replaces the notebook's Caterpillar Week. Docs only: no game, ID registration, voice line or save field exists yet.

**Fun action and purpose:** a big time ribbon runs along the bottom of a leafy scene. She slides its handle and watches one butterfly's life play out above it: a tiny egg on a milkweed leaf, a caterpillar hatching and growing, a chrysalis hanging still, and a butterfly opening its wings. She can slide forwards and back as often as she likes, take snapshots of what she sees, and compare two snapshots side by side to find what changed. The learning goal is **an animal can change its whole body form as it grows, in a fixed order, over time she cannot see in one sitting** (Head Start P-SCI 1–2, observing and describing change; Smithsonian's complete-metamorphosis distinctions; NGSS 3-LS1-1's life-pattern model at the older horizon; the [study's anchors](../deep-dives/subjects/life-science.md#anchors-and-evidence-limits)). Moving the ribbon is always welcome; nothing in levels 1–2 can be wrong.

## Sources and species content

**Species:** the monarch butterfly, chosen because its host plant gives the scene one honest plant and because its chrysalis is distinct from a silk cocoon. Opened for this definition: the USDA Forest Service's [Monarch Butterfly biology](https://www.fs.usda.gov/wildflowers/pollinators/Monarch_Butterfly/biology/index.shtml) page. It supports: four stages in order, egg, larva (caterpillar), pupa (chrysalis), adult, called complete metamorphosis; eggs hatching about four days after laying; the larva growing from under 1 cm to about 5 cm, with stages between moults called instars; the pupal stage taking as few as five days; adults emerging (eclosion); spring adults laying eggs on milkweeds; summer adults living two to five weeks and laying the next generation's eggs.

**Failed to open:** the Monarch Lab's breeding life-cycle page (404) and the Smithsonian *Butterflies and Beyond* page (403 this time; the study opened it on 2026-10-14). No fact below comes from an unopened page.

**Source check (run 2026-12-02 with level 3's build):** opened North Dakota State University Extension's [Monarch butterfly, part 1](https://www.ndsu.edu/agriculture/extension/publications/monarch-butterfly-part-1-migration-and-life-cycle), University of Maryland Extension's [metamorphosis page](https://extension.umd.edu/resource/metamorphosis-life-stages-monarch-butterfly-milkweed-north-east-maryland), University of Nevada, Reno Extension's [monarch publication](https://extension.unr.edu/publication.aspx?PubID=2969) and Monarch Watch (University of Kansas) [life cycle](https://monarchwatch.org/biology/cycle1.htm). Confirmed: larvae eat only milkweed (NDSU, UMD); five instars (Monarch Watch, NDSU, UMD); the chrysalis is bright green with gold spots (UNR; UMD says jade green without mentioning gold); the new butterfly pumps fluid into its wings and dries for several hours (NDSU); adults feed mostly on flower nectar (Monarch Watch, NDSU); egg to adult takes about 30 days (Monarch Watch, UMD). Legs: the caterpillar has true legs and prolegs, and the adult's two front legs are tiny and curled against the thorax (Monarch Watch), so a butterfly is never drawn with six obvious walking legs. Not addressed by any opened page: that the chrysalis shows no head. Failed to open: the Monarch Lab life-cycle page (404 again) and Texas A&M's monarch page (redirected to a department home page). These facts are now allowed in art and speech, but level 3 adds none of them; using them (a chewing caterpillar, gold dots, "about a month") is a separate slice.

**What the art and speech said at levels 1–2:** the four stage names, "the egg is on a milkweed leaf", "the caterpillar grows bigger and sheds its skin", "the chrysalis hangs still while its body changes inside", "the butterfly comes out". **Waits on the build session's source check** (botanic garden, museum or university extension, per the October 23 decision): that larvae eat milkweed leaves, the number of instars, how the caterpillar's and butterfly's legs differ, the chrysalis's colour, wing pumping and drying, adult nectar feeding, and a total egg-to-adult time. Until one is checked, the art shows the caterpillar on the leaf without a chewing animation, draws the chrysalis in palette green without gold dots, and the speech says none of those facts.

**Time compression wording:** the ribbon is a picture of many days. The level-1 instruction and the how-to note say "In real life this takes many days. Here you can watch it all at once." "Many days" is supported by the opened page (four days as an egg plus at least five as a pupa, with the caterpillar's growth between). If the build's source check finds a total time, the line may become "a few weeks"; no day count is shown, and nothing happens on real calendar days.

**Deliberately partial:** the ribbon ends with the adult on a flower. It does not show mating, egg-laying, migration or death; the study's [decision 4](../deep-dives/subjects/life-science.md#decisions-for-the-developer) gives full life cycles their own later definition. The how-to note says "This shows part of one butterfly's life."

## Overlap and identity

Checked against `origin/main` at `bf13b79d`.

| Game | What it already owns | Why Life Story Lab is different |
| --- | --- | --- |
| Story Steps (Story Grove, lap–school) | Ordering story cards, including level 4's "changing story" | Ordering cards is the answer there. Here time is continuous and controlled by her hand, and the order is given, not asked; she observes and compares forms. Level 3 never asks for a card order |
| Garden Grow (Rainbow Meadow) | Planting and watering; levels 14–15 *Under the Soil* cutaway | A plant's growth in place. No animal changes form |
| Photo Safari (Story Grove) | Photographing animals and matching claims | Its photos match a request. Here a snapshot records a moment of one animal's change |
| Trackway Tales (school) | Replaying and scrubbing a footprint record | Reuse its scrub pointer handling (`scrubArea` in `src/games/trackway-tales/game.ts`), not its content |

**Identity: a new game**, as decided on 2026-10-23. The time ribbon with a continuously changing animal is the action; no existing game has it. If the build drops the ribbon, it becomes a Story Steps mode instead.

## The model (`logic.ts`)

- **Time:** `t` from 0 to 1 along the ribbon. **Stages:** `egg`, `caterpillar`, `chrysalis`, `butterfly`, with fixed spans `egg [0, 0.15)`, `caterpillar [0.15, 0.55)`, `chrysalis [0.55, 0.8)`, `butterfly [0.8, 1]`. `stageAt(t)` returns the stage; `growth(t)` within the caterpillar span is 0–1 and sets its drawn length (two visible moults at 0.3 and 0.42 shed a pale skin behind it). The spans are a picture, not proportions of real days, and the note says so.
- **Snapshots:** `snap(t)` records `{ stage, t }`. A strip has four slots, one per stage; a snapshot in a stage that already has one replaces it. Snapshots are kept only for the round.
- **Comparison cases (level 3):** a pair of stages and the true visible changes between them, from a fixed table: caterpillar → butterfly: `wings`, `shape` (a whole new body form, the complete-metamorphosis distinction); egg → caterpillar: `size`, `head`; caterpillar → chrysalis: `still` (it hangs still, no head showing), `shape`. Every change is either on the sourced list above or plainly visible in the game's own art; legs and feelers are deliberately not changes (monarch caterpillars carry long front filaments a child may read as feelers, and leg differences wait on the source check). Each change has a tappable region on both pictures. Only true changes are regions; the rest of each picture is not a target.
- **State:** `t`, the direction of the last move, the snapshot strip, the level-3 found set and whether the pair has been settled.

## Levels

| Level | Name | First round | Ends |
| --- | --- | --- | --- |
| 1 | *Watch it change* | The scene at `t = 0` and the ribbon with a large handle. Sliding (or tapping anywhere on the ribbon, which glides the handle there) plays the life to that point. Each first arrival in a stage names it once ("A caterpillar hatched!") | When she first reaches the butterfly, a **Finish** basket appears and bobs; she may keep sliding. Tapping it ends the round |
| 2 | *Snapshot strip* | As level 1, plus a big camera button and an empty four-slot strip at the top. Tapping the camera snaps the current moment into its stage's slot, and speech names the stage | When all four slots hold a snapshot. A slot taken again just replaces its picture |
| 3 | *What changed?* | Two snapshots side by side, from the comparison table (seeded pair; the first round is always caterpillar → butterfly). "What is new on the butterfly?" She taps a change on either picture; both pictures light it and speech names it. The ribbon stays available to look again | When she has found two changes, or found one and tapped **Show me** (which lights the rest). Then the next pair, two pairs per round |

**Bands:** toddler `{ 1, 1 }`, preschool `{ 1, 2 }`, prek `{ 2, 3 }`, school `{ 3, 3 }`. No lap or grownup window. A school level that compares three stages or orders an unseen species is a later rung, not this packet.

**Going backwards:** sliding left is allowed and shows the earlier moment, framed as looking back: a soft rewind mark sits on the handle while it moves left and the speech says "Looking back" the first time each round. The animal never animates "un-hatching"; the picture simply shows the earlier recorded moment. This keeps the study's rule against an adult rewinding into its egg.

## Screen and controls

The design area is 1024×768, expanding the spare dimension.

- **Scene:** the milkweed stem and leaf centred at x 512, with the animal drawn at its current stage, at least 180 units across from the caterpillar stage on (the egg is drawn enlarged inside a magnifying ring, labelled by picture, so nothing tiny is a target). The pet's lower-left square stays clear in both orientations.
- **Ribbon:** a horizontal band 120 units tall above the bottom margin, from x 200 to `view.w − 80`, with four picture markers (egg, caterpillar, chrysalis, butterfly) along it at their span starts. The handle is a 130×130 knob. Drag with `src/engine/drag.ts` (palm rejection, cancel and leaving the screen release the handle where it is); a tap on the band uses `onTap` and glides the handle with `ctx.tw`.
- **Camera (level 2):** 140×140 at the right above the ribbon. **Strip:** four 150×110 slots across the top centre, each with its stage picture faint until filled.
- **Comparison (level 3):** two 360×300 frames side by side in landscape, stacked in portrait; each change region is at least 110 units on its shorter side after scaling. **Show me** is 140×100 beside the pet.
- **Touch-down feedback:** the handle swells, the camera clicks down, a change region shimmers.

## Accounting, help and finishing

- **No misses at levels 1–2.** Every slide and snapshot is exploration.
- **Level 3:** a tap outside every change region is not a target and counts nothing ("Look closely at the two pictures" after two in a row, free). No miss exists, because every offered region is true. **Show me** and the pause sheet's **Show a hint** each light one unfound change and count **one hint** per pair at most.
- **Hints elsewhere:** at level 1 the hint glides the handle to the next stage; at level 2 it moves the handle into the first empty slot's stage and glows the camera. One hint per support task (each stage).
- **Finish:** `ctx.finish({ misses: 0, hints })`. A pentatonic rise on each new stage reached and each change found. No timer, no score, nothing waits between rounds or days.
- **Adaptation:** the shell's rule; hint-free rounds step up within the band.

## Rule tests (`logic.test.ts`)

1. `stageAt` covers [0, 1] with the four stages in order and no gap; `growth` rises monotonically within the caterpillar span.
2. Snapshots: any sequence of `snap` calls keeps at most one per stage; the strip is complete exactly when all four stages have been snapped.
3. Every comparison case has at least two true changes, each with a region on both pictures, and the regions do not overlap.
4. Level 3 ends after two found changes, or one plus Show me; Show me never counts more than one hint per pair.
5. The hint target at levels 1–2 always reaches the finish in at most four hints.
6. No action adds a miss at any level.
7. Seeds 0–199 give a valid pair order, the first pair is caterpillar → butterfly, and the same seed gives the same round.
8. Every spoken line exists in the game's `voice.ts`, and no line names a fact listed as waiting on the source check.

## Ghost finger, how-to card, voice and registration

- **Ghost finger:** level 1 drags the handle across in four pauses, then taps Finish. Level 2 stops in each stage and taps the camera. Level 3 taps the wings on the butterfly, then its new shape.
- **How-to card:** goal "Watch a butterfly's life change." Steps: level 1 "Slide the ribbon to watch it change." and "Tap the basket when you're done."; level 2 "Stop at each picture and tap the camera."; level 3 "Tap something that changed." Note: "In real life this takes many days. This shows part of one butterfly's life, drawn as a picture of a monarch."
- **Co-play:** one person slides while the other says "stop!" at a new stage, then swap. **Off-screen:** draw the four pictures together and talk about which was the biggest change. No collecting, rearing or feeding instruction (the study's boundary).
- **Registration:** ID `life-story-lab`, name "Life Story Lab", spoken title "Butterfly story", region `tinker-lab`, challenge `noticing` (as Seed Travelers), bands as above. Music an ordinary island style. Hub icon: a chrysalis beside a butterfly. Sticker: the butterfly on a milkweed leaf, wing pattern seeded from a small palette set. **Land:** Rainbow Meadow beside Seed Travelers, if the lands layout test passes (it pages rather than shrinks); otherwise Story Grove.

### Voice (`src/games/life-story-lab/voice.ts`, `life.*`)

| ID | Line |
| --- | --- |
| `game.life-story-lab` | Butterfly story |
| `life.ask.watch` | Slide the ribbon to watch a butterfly's life. In real life this takes many days. |
| `life.ask.snap` | Stop at each picture and take a snapshot! |
| `life.ask.compare` | What is new on the butterfly? |
| `life.stage.egg` / `.caterpillar` / `.chrysalis` / `.butterfly` | A tiny egg on a milkweed leaf. / A caterpillar hatched! / The caterpillar made a chrysalis. It changes inside. / A butterfly came out! |
| `life.moult` | It grew too big for its skin, so it shed it. |
| `life.back` | Looking back. |
| `life.change.wings` / `.size` / `.head` / `.still` / `.shape` | Wings! / It got much bigger. / Now it has a head. / It stays still. / A whole new shape. |
| `life.look` | Look closely at the two pictures. |
| `life.finish` | Tap the basket when you're done. |
| `life.done` | You watched it all change! |

## Check tier

The build is **new game / new interaction**: typecheck, unit tests (this game's rules plus registry, lands, how-to, voice and barrels tests), `npm run build` (registry and lands are shared), one filtered scripted play (level 1 and level 3 with one off-region tap and one Show me), one portrait screenshot of level 3, and `fingerdemo` filtered to the game. The source check above is part of the build, recorded in its verification entry.

**Expected files:** `src/games/life-story-lab/{index.ts, logic.ts, logic.test.ts, game.ts, voice.ts, howto.ts}`, `src/content/lands.ts`, regenerated barrels, `docs/games/life-story-lab.md`, a browser suite case; at closeout this status line, the study's slice row and the notebook row.

## Open decisions (each has a default)

1. **Species:** monarch, as above. Alternative: painted lady, if the build's source check finds the monarch facts harder to confirm.
2. **Land:** Rainbow Meadow, falling back to Story Grove.
3. **School window:** level 3 only until a later rung (three stages, or another species' different sequence) is defined.
4. **Full life cycle:** not in this packet; its own definition with source-checked reproduction and death wording.
