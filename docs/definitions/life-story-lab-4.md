# Life Story Lab, level 4: Two kinds of growing (definition)

**Status:** defined 2026-12-06 as the school rung proposed in [Life Story Lab, levels 1–3](life-story-lab.md#levels); built 2026-12-07 ([game](../games/life-story-lab.md)). Departures: the lines live under `life.four.*` (the game's one `life` prefix) rather than `life4.*`; a grasshopper moult line (`life.four.moult`, "tight outer skin"), a nymph answer line (`life.four.got.nymph`) and a rows line (`life.four.look`, since `life.look` names "the two pictures") were added; the cards scale with the view's width but never below 100 units.

*Game `life-story-lab` · `school` (`{ 3, 4 }`) · defined 2026-12-06 from [Life Story Lab](life-story-lab.md#levels)'s later school rung ("compares three stages or orders a second species' different life, so the school window is more than one level") and the [life-science study](../deep-dives/subjects/life-science.md#anchors-and-evidence-limits) (NGSS 3-LS1-1: compare actual life-pattern sequences and functional features; never assert that all organisms have one four-stage life cycle). Levels 1–3 and their tests stay unchanged.*

**Fun action and purpose.** Level 4 adds a second animal with a genuinely different life story: a **meadow grasshopper**. She slides the familiar **time ribbon** along a grass-and-soil scene with **three** picture markers (`egg`, `nymph`, `adult`)—no caterpillar and no chrysalis—and snaps each stage into a **three-slot** snapshot strip. Next, two snapshots of the grasshopper (**nymph → adult**) sit side by side to tap what is new (`wings` and `size`, while its body keeps the same shape). Finally, the monarch's **four-stage strip** (`egg · caterpillar · chrysalis · butterfly`) and the grasshopper's **three-stage strip** (`egg · nymph · adult`) appear together so she compares both lives directly. The learning goal is **animals do not all change the same way: a butterfly goes through four stages with a still chrysalis, whereas a grasshopper goes through three stages where the young nymph already shares its grown-up body shape and grows wings by shedding its tight outer skin without a chrysalis** (NGSS 3-LS1-1; [study anchors](../deep-dives/subjects/life-science.md#anchors-and-evidence-limits)). As in levels 1–3, sliding the ribbon is always welcome and no action adds a miss.

## Sources and species content

**Animal:** a generic meadow **grasshopper** (incomplete / gradual metamorphosis), chosen so the contrast with the monarch's complete metamorphosis is unmistakable (three stages vs. four; wingless look-alike nymph vs. caterpillar + still chrysalis) and fits the same meadow habitat without adding pet-care or pest-control claims.

Opened on 2026-12-06 for this definition:

| Opened primary source | What it supports | Boundary kept in art and speech |
| --- | --- | --- |
| Arizona State University, Ask A Biologist: [Incomplete Metamorphosis](https://askabiologist.asu.edu/incomplete-metamorphosis) | Incomplete metamorphosis has **three stages**: **egg**, **nymph**, and **adult** (contrasted with four-stage complete metamorphosis). The nymph looks like a small version of the adult with no wings (wings not fully developed), eats the same food and lives in the same place; as it grows, its hard exoskeleton gets too tight and it **molts** (sheds its old "skin" or exoskeleton behind while a new one hardens) multiple times until adult size with wings | Draw no specific named species or wing-pad count beyond a small wingless nymph growing larger, shedding two pale skins on the grass, and gaining full wings at adulthood. Speak only of shedding its tight outer skin, growing bigger, and growing wings |
| USDA Agricultural Research Service (ARS): [Field Guide to Common Western Grasshoppers: Life Cycles](https://www.ars.usda.gov/plains-area/sidney-mt/northern-plains-agricultural-research-laboratory/pest-management-research/pmru-docs/grasshoppers-their-biology-identification-and-management/id-tools-apps/field-guide/fg-life-cycles/) | Grasshopper eggs are laid in the soil (in egg pods hidden from view); nymphs develop through multiple instars over weeks ("eight to ten weeks" in habitats, ~25–30 days in lab conditions) | Draw the enlarged egg inside the magnifying ring in a soil pocket at the base of the grass clump; keep level 1's "In real life this takes many days" compression line rather than quoting day counts or pest notes |

**Deliberately partial (same boundary as levels 1–3):** the grasshopper ribbon ends at the winged adult in the grass. It does not show mating, laying egg pods, winter diapause, crop feeding or death; full life cycles remain a separate future definition per the study's decision 4. No catching, keeping or feeding instruction appears anywhere in the game, how-to card or co-play line.

## Overlap and identity

Checked against `origin/main` at `5848b6d61` (`GAMES.md`, `IDEAS.md`, and `definitions/`).

| Game | What it already owns | Why level 4 belongs in Life Story Lab |
| --- | --- | --- |
| Story Steps (Story Grove) | Ordering sequence cards into slots | The [life-science study](../deep-dives/subjects/life-science.md#what-fits) rules that Life Story Lab owns continuous time-ribbon exploration and snapshot comparison; level 4 keeps the time ribbon, camera and side-by-side snapshot comparison central rather than reducing to card sorting |
| Look It Up (Story Grove) | Fact tables and baby animal names (e.g. frog → tadpole) | Names babies in a book lookup; never scrubs a life over time or contrasts complete vs. incomplete metamorphosis |
| Life Story Lab levels 1–3 | Monarch 4-stage ribbon, 4-slot snapshot strip, 2-frame change tap | Level 4 extends the exact same ribbon, snapshot strip and change-frame mechanics to a second insect life pattern, then compares the two life strips |

**Identity:** appended level **4** of `life-story-lab` (*Two kinds of growing*).

## The model (`logic.ts` / `hopper.ts`)

If adding level 4's tables and state would push `src/games/life-story-lab/logic.ts` past ~700 lines, keep level 4's constants, `HopperState` and `stripCompareLayout` in a sibling `src/games/life-story-lab/hopper.ts` re-exported as needed, leaving levels 1–3's `LifeState`, `STAGES`, `CASES`, `lifeLayout` and `compareLayout` untouched.

- **Grasshopper stages and spans:**
  - `HOPPER_STAGES = ['egg', 'nymph', 'adult'] as const`, `type HopperStage = (typeof HOPPER_STAGES)[number]`.
  - `HOPPER_SPAN_START: Record<HopperStage, number> = { egg: 0, nymph: 0.2, adult: 0.72 }`.
  - `HOPPER_MOULTS = [0.38, 0.56] as const` (two visible shed exoskeletons left behind on the grass as the nymph grows).
  - Pure helpers mirroring levels 1–3: `hopperStageAt(t)`, `hopperSpanOf(s)`, `hopperStageMid(s)` (`egg: 0.1`, `nymph: 0.46`, `adult: 0.88`), `hopperGrowth(t)` (`0..1` across `[0.2, 0.72)`), `hopperMoultsBy(t)` (`0 | 1 | 2`).
- **Level plan (`PLANS` and `LEVELS`):**
  - Widen `LevelPlan['level']` to `1 | 2 | 3 | 4` and add `mode: 'watch' | 'strip' | 'compare' | 'hopper'` (or keep `snapshots` / `compare` intact for levels 1–3 and add `hopper: boolean`).
  - Level 4 plan: `level: 4`, `name: 'Two kinds of growing: watch a grasshopper and compare its three stages with a butterfly’s'`.
  - Band windows:

| Band | Window | Change |
| --- | --- | --- |
| toddler | `{ min: 1, max: 1 }` | none |
| preschool | `{ min: 1, max: 2 }` | none |
| pre-K | `{ min: 2, max: 3 }` | none |
| school | **`{ min: 3, max: 4 }`** | max 3 → 4 |

  No `lap` or `grownup` window; no saved levels or pins are renumbered.

- **Three phases in a level-4 round (`HopperPhase = 'ribbon' | 'comparePair' | 'compareStrips'`):**
  1. **`ribbon` (watch and snap the 3 stages):**
     - Same handle drag/tap and camera snapping as level 2, over `HOPPER_STAGES` (3 slots instead of 4).
     - `hopperMove(t)` reports `stage` (first time reaching `nymph` or `adult`), `moult` (first shed skin passed, once per round), and `back` (first rewind, once per round), reusing level 1's look-back rule (never animates un-hatching).
     - `hopperSnap()` records `{ stage, t }` in a 3-slot map (replacing an earlier snap in the same stage). When all 3 stages are snapped (`hopperStripFull`), the round advances to `comparePair` after the stage voice line.
  2. **`comparePair` (*What changed from nymph to adult?*):**
     - Reuses level 3's `CompareCase` shape (`FRAME_W = 360`, `FRAME_H = 300`, `compareLayout(v)`, live ribbon still active at the bottom) with one authored case:
       `id: 'nymph-adult'`, `from: 'nymph'`, `to: 'adult'`.
     - Two non-overlapping change boxes on both frames (each shorter side ≥ 125 in frame units so `CHANGE_MIN = 110` holds across all checked views):
       - `wings`: `[[-130, -145, 70, -20]]` (200 × 125, covering the folded wings along the back—present on the adult, absent on the nymph).
       - `size`: `[[-150, -12, 150, 145]]` (300 × 157, covering the larger body and strong jumping hind leg—no `shape` change because the body plan stays the same!).
     - Both `wings` and `size` can be tapped on either frame; both frames highlight the matched region. Two off-region taps in a row say `"Look closely at the two pictures."` (`life.look`) for free. **Show me** lights one unfound change and counts at most one hint for this pair. When both changes are lit, speech notes the contrast (`life4.pair.done`) and the round advances to `compareStrips`.
  3. **`compareStrips` (*Compare both life stories*):**
     - Displays two horizontal rows of picture cards (`156 × 140` units each, zero reading required):
       - **Top row (Monarch, 4 cards):** `egg`, `caterpillar`, `chrysalis`, `butterfly`.
       - **Bottom row (Grasshopper, 3 cards):** `egg`, `nymph`, `adult`.
     - Two sequential picture-and-speech prompts (`stripStep: 0 | 1`):
       - **Step 0:** *"Only the butterfly hangs in a still case while its whole body changes. Tap the chrysalis!"* → accepted card: `{ species: 'monarch', stage: 'chrysalis' }`.
       - **Step 1:** *"Look at the young ones right after the egg. Which young insect already has the same body shape as its grown-up?"* → accepted card: `{ species: 'hopper', stage: 'nymph' }`.
     - Tapping any other card wobbles it gently and speaks a helpful reason (free, zero misses):
       - Step 0: tapping anything else says `"Look on the butterfly’s row for the still case that hangs from a leaf."` (`life4.nudge.chrysalis`).
       - Step 1: tapping `caterpillar` says `"The caterpillar looks very different from the butterfly! Look at the grasshopper’s young one."` (`life4.nudge.caterpillar`); tapping an `egg` or `adult`/`butterfly` says `"Tap the young one right after the egg!"` (`life4.nudge.afterEgg`).
       - Two off-target taps in a row during a step repeat `"Look closely at both rows."` (`life.look`) for free.
     - **Show me** (and the pause sheet's **Show a hint**) lights and selects the current step's target card (`chrysalis` at step 0, `nymph` at step 1), counting at most **one hint per step**.
     - Settling step 1 celebrates (`life4.done`) and finishes via `ctx.finish({ misses: 0, hints })`.

## Screen and controls

- **`ribbon` phase:** reuses `lifeLayout(v, true)` with 3 slots centred across the top instead of 4 (narrower than 4 slots, so clearance from Home and `?` is even wider). Grass-and-soil scene replaces the milkweed: soil pocket with the magnifying-ring egg at left, meadow grass clump in the centre where the nymph grows and sheds skins and the adult perches.
- **`comparePair` phase:** reuses `compareLayout(v)` (side by side in landscape, stacked in upright phone views) with `Show me` (`SHOW_W = 140`, `SHOW_H = 100`) and the 3-stage ribbon below.
- **`compareStrips` phase (`stripCompareLayout(v)`):**
  - Cards are `CARD_W = 156`, `CARD_H = 140`, horizontal gap `CARD_GAP = 18`.
  - Top row (4 Monarch cards) centres horizontally at `v.w / 2` (`total = 4 * 156 + 3 * 18 = 678`, fitting inside `v.w = 768` with 45 units margin on each side); bottom row (3 Grasshopper cards) centres horizontally at `v.w / 2` (`total = 3 * 156 + 2 * 18 = 504`).
  - Vertical centres: `row0Y = Math.max(290, v.h * 0.34)` and `row1Y = Math.min(v.h - 170 - 18 - CARD_H / 2, row0Y + CARD_H + 80)`:
    - On shortest landscape (`1024 × 768`): `row0Y = 290` (y `220..360`, clear of `Home and help` `y ≤ 210`), `row1Y = 510` (y `440..580`, clear of `the guide` `y ≥ 598`, gap `80` between rows for the grasshopper badge/header).
    - On shortest upright (`375 × 601`, `768 × 1231`): `row0Y = 419` (`349..489`), `row1Y = 639` (`569..709`), completely clear of top chrome, bottom guide and `Show me` (`(v.w - 30 - 70, v.h - 40 - 50)`).
  - Non-interactive species badges (small butterfly icon above top row, small grasshopper icon above bottom row) have `eventMode: 'none'`.
- **Input:** `onTap` for camera, change boxes, strip cards, and `Show me`; `src/engine/drag.ts` / existing `ribbonHit` pointer handlers for the ribbon; immediate touch-down scale feedback on all buttons and cards.

## Accounting, help and finishing

- **Zero misses:** `misses` is always `0` across all phases, matching levels 1–3 (`rule test 6` in [levels 1–3](life-story-lab.md#rule-tests-logictestts)).
- **Hints:**
  - `ribbon` phase: glides handle to the next unsnapped stage or glows the camera (`1` hint per distinct stage task, max 3).
  - `comparePair` phase: `Show me` lights one unfound change (`wings` or `size`), max `1` hint for the pair.
  - `compareStrips` phase: `Show me` completes the current step (`chrysalis` or `nymph`), max `1` hint per step (max 2).
- **Restart:** resets back to `ribbon` phase at `t = 0` with an empty 3-slot strip; hints already counted stay, as in levels 1–3.
- **Finish:** `ctx.finish({ misses: 0, hints })`, awarding one sticker through the shell.

## Rule tests (`logic.test.ts` / `upright.test.ts`)

1. `hopperStageAt` covers `[0, 1]` across `['egg', 'nymph', 'adult']` with no gap; `hopperGrowth` rises monotonically on `[0.2, 0.72)`; `hopperMoultsBy` counts `0, 1, 2` in order.
2. `hopperSnap` keeps at most one snapshot per stage and advances from `ribbon` to `comparePair` exactly when all 3 stages are snapped.
3. `nymph-adult` change boxes (`wings`, `size`) do not overlap, sit inside `[-180, -150, 180, 150]`, and have shorter side ≥ 114 in frame units (passing `uprightProblems(v, ..., CHANGE_MIN)` on all `views` in `upright.test.ts`).
4. `comparePair` settles only after both `wings` and `size` are found or shown; `Show me` counts at most 1 hint for the pair.
5. `compareStrips` accepts only monarch `chrysalis` at step 0 and grasshopper `nymph` at step 1; off-target taps return a nudge and add `0` misses; `Show me` counts at most 1 hint per step and reaches `finished = true`.
6. `stripCompareLayout(v)` passes `uprightProblems(v, targets, 100)` for all 7 stage cards + `Show me` across every view in `upright.test.ts` (`phone`, `small`, `tall`, `captioned`, `short 375x601`, `landscape 1024x768`, `phone landscape 844x390`).
7. Following `hintAction` from any reachable state in level 4 completes the round without stalls; `misses` remains `0` in all transitions; level 1–3 tests remain unchanged.
8. Every `life4.*` voice key used by level 4 exists in `voice.ts` and contains no unsupported biology claim.

## Ghost finger, how-to card, voice and registration

- **Ghost finger (`autotouch`):**
  - `ribbon` phase: drags the handle into `egg`, `nymph`, `adult` and taps the camera at each.
  - `comparePair` phase: taps `wings` and `size` on the adult grasshopper frame.
  - `compareStrips` phase: taps the monarch's `chrysalis` card, then taps the grasshopper's `nymph` card.
- **How-to card (`src/games/life-story-lab/howto.ts`):**
  - Keep levels 1–3 steps unchanged; add level-4 scoped steps (`from: 4, to: 4`):
    - `"Slide the ribbon through the grasshopper’s three stages and snap each one."`
    - `"Tap what is new on the adult grasshopper, then compare the butterfly and grasshopper rows."`
    - `"Stuck? Tap the eye to be shown one."`
  - Update `finish` / `note` within the 840-character limit so level 4's contrast ("some insects change through three stages with no chrysalis") fits cleanly alongside levels 1–3.
- **Co-play (`index.ts`):** keep the existing `coplayHint` or extend cleanly for both animals; no collecting, rearing or feeding lines.
- **Art (`art.ts`):** paper cut-out with crayon outline ([ART-STYLE](../ART-STYLE.md)):
  - Meadow grass clump & soil pocket (`grassSceneArt`), egg cluster inside magnifying ring (`hopperEggArt`), small wingless nymph (`nymphArt`, scales with `hopperGrowth(t)`, two pale shed exoskeletons), winged adult grasshopper (`hopperAdultArt`), plus `hopperSnapshotArt` and `hopperStageIcon` for strip slots and cards.
  - Distinct silhouette from monarch: long folded hind jumping legs, antennae, long narrow forewings when adult (absent in nymph), green/olive/tan palette swatches.

### Voice (`src/games/life-story-lab/voice.ts`, `life4.*`)

New lines under `life4.*` (device speech, leaving rendered `life.*` clips untouched), then `node scripts/content-barrels.mjs`:

| ID | Line |
| --- | --- |
| `life4.ask.watch` | Here is a grasshopper! Slide the ribbon and take a snapshot of each stage. |
| `life4.stage.egg` | Grasshopper eggs hidden in the soil. |
| `life4.stage.nymph` | A nymph hatched! It looks like a little grasshopper with no wings. |
| `life4.stage.adult` | An adult grasshopper! Now it has full wings. |
| `life4.ask.pair` | What is new on the adult grasshopper? |
| `life4.pair.done` | Wings and size! Its body kept the same shape, with no chrysalis. |
| `life4.ask.chrysalis` | Only the butterfly hangs in a still case while its body changes. Tap the chrysalis! |
| `life4.ask.nymph` | Look at the young ones right after the egg. Which young insect already looks like a little grown-up? |
| `life4.nudge.chrysalis` | Look on the butterfly’s row for the still case hanging from a leaf. |
| `life4.nudge.caterpillar` | The caterpillar looks very different from the butterfly! Look at the grasshopper’s young one. |
| `life4.nudge.afterEgg` | Tap the young one right after the egg! |
| `life4.got.chrysalis` | The chrysalis! A butterfly needs a chrysalis, and a grasshopper never makes one. |
| `life4.done` | Two different ways to grow! A butterfly has four stages, and a grasshopper has three. |

Reused from `life.*`: `life.moult`, `life.back`, `life.change.wings`, `life.change.size`, `life.look`.

## Build checks

**Tier: new interaction on a built game** (3-stage grasshopper ribbon/strip plus 2-row strip comparison, reusing level 2's camera and level 3's compare layout):

- `npm run typecheck`
- Unit tests: `src/games/life-story-lab/logic.test.ts` and `upright.test.ts`, plus registry, how-to, voice and barrels tests (`npm test`)
- `npm run build` (shared `voice-script.ts`, `howto.ts`, `game-docs` barrels change)
- One filtered scripted play of level 4 (`BROWSER_SUITE=lifestorylab` or new case in `scripts/browser-check.mjs` covering: 3-stage ribbon + snaps, `nymph-adult` compare with one off-box tap and one Show me, strip compare step 0 and step 1 with one nudge and one Show me, reaching finish sticker; plus level 3 regression)
- One upright `390 × 844` phone screenshot of level 4 (`compareStrips` showing both rows)
- `BROWSER_SUITE=fingerdemo FINGER_ONLY=life-story-lab FINGER_LEVELS=4`

**Expected files:** `src/games/life-story-lab/{logic.ts, hopper.ts (if split), logic.test.ts, upright.test.ts, art.ts, game.ts, voice.ts, howto.ts}`, regenerated content barrels, `scripts/browser-check.mjs`, `docs/games/life-story-lab.md` (`npm run game-docs`), this packet's status line, [levels 1–3](life-story-lab.md) status line, [study backlog](../STUDY-BACKLOG.md), and a verification entry.

## Open decisions (each has a default)

1. **Second species:** meadow grasshopper (3 stages: egg, nymph, adult). Alternative: dragonfly (aquatic nymph → flying adult), if a pond habitat is preferred; grasshopper keeps the same dry meadow ground as the milkweed scene.
2. **Misses:** keep zero misses across level 4 (matching levels 1–3's rule test 6) with gentle spoken nudges on off-target strip taps. Alternative: count a miss on a wrong strip card at school level; not chosen so exploration stays consistent across the whole game.
3. **Strip comparison layout:** two stacked horizontal rows of `156 × 140` cards (`stripCompareLayout`) without squeezing a live ribbon beneath them. Alternative: keep the live ribbon active below both rows; omitted so every card stays ≥ 140 units tall in `1024 × 768` landscape and `375 × 601` upright without shrinking below 100.
