# Photo Safari level 16: Field notes (definition)

**Status:** defined 2026-11-29; **built 2026-11-29** ([PR #2480](https://github.com/rjdunlap/neo/pull/2480)): rules in `logic.ts` (`field.test.ts`), the scene in `field.ts`, the layout in `layout.ts`. Two departures: the ground line is the plain `min(0.78h, h − 200)` (the tray is one row at every view, so the Mystery lift is not used), and the upright plant and visitor heights follow the view rather than fixed y values, so the 768 × 1,206 captioned view fits. The level's co-play and off-screen lines are not shown separately (the game's lines are global).

*Game `photo-safari` · school only · defined as slice 3 of the [life-science study](../deep-dives/subjects/life-science.md#build-slices-in-order) ("one Photo Safari evidence case") and F6 of the [ecosystems study](../deep-dives/subjects/ecosystems.md#build-slices-in-order) (*Meadow Mysteries* inside Photo Safari's Field Notes Detective), which are the same packet. The study's [Field Notes Detective row](../deep-dives/subjects/life-science.md#candidates-and-recommended-order) and the [Photo Safari dive](../deep-dives/photo-safari.md#build-slices-in-order) keep it inside this game while its action is taking evidence photos. Decisions below follow the delegation of 2026-10-23 (the study's decided paragraph); none waits on the developer.*

**Fun action and purpose.** Something changed in the meadow: the purple **longbell** has new seed pods. One of two flower visitors, the **bee** or the **butterfly**, brought it longbell pollen, and the field notebook at the top already holds two photos that fit both. She answers **Can we tell yet?** with three big picture cards (the bee, the butterfly, a magnifier with a question mark for *Can't tell*), then goes back into the meadow with the camera to find the photo that tells the two ideas apart, and answers again. Learning goal: **an explanation can fit the evidence without being shown by it; a useful observation is one that rules an explanation out** (the study's anchors: NGSS 3-LS4-3's evidence about which explanation the observations support, Kew's *Plant scientists* evidence-gathering and the Royal Society of Chemistry observation/inference distinction that [Trackway Tales](trackway-tales.md) already uses; no new source was opened). Taking photos stays the action; nothing is kept.

## Overlap and identity

Checked against `origin/main` at `aa0e5df00` (GAMES.md, IDEAS.md, the definitions folder and the two studies).

| Neighbour | What it asks | How this differs |
| --- | --- | --- |
| Photo Safari 14–15, *Mystery friend* and *Best question* ([definition](mystery-friend.md)) | Choose the question that sends the most candidates away; a friend answers yes or no | There the friend answers any question truthfully and a candidate set shrinks by attributes. Here no one answers: she must find a **photo** in the meadow whose content rules an explanation out, and say when the photos so far cannot decide. The candidates are explanations of a change, not friends |
| Photo Safari 9, *Is it true?* | Judge one spoken claim against one photo | A claim there is true or false. Here an explanation can be neither shown nor ruled out, and *Can't tell* is the right answer |
| [Trackway Tales](trackway-tales.md) 3, *Can we tell?* | Replay movement cards against a fixed trackway; *Can't tell* when two fit | Its evidence is given. Here she gathers the deciding evidence herself. Its accounting rule is reused (below) |
| [Sense Detective](sense-detective.md) B3 (defined, not built) | Choose an investigation, then mark every toy still possible | Its evidence is a view or sound of a hidden toy and its answer is a multi-select. This needs no multi-select: two explanations and *Can't tell* cover every evidence state. IDEAS says to consolidate Sense Detective with Photo Safari only if its clues were purely visual; they are not, so both stay |
| Seed Travelers level 7, *What would tell us?* ([defined](seed-travelers-7.md) 2026-12-06, not built) | Choose a further trial between two mechanism explanations | The same reasoning on a run trial; this is the photo form. Its definition uses this page's accounting rule for rule |
| Pollinator Post (ecosystems F4, not defined) | Carry pollen between flowers, preschool–school | It owns carrying pollen as an action. Here nobody carries anything; pollen is only a visible mark that shows which flower a visitor touched. If F4 is defined later, its reviewed pollen wording replaces this page's where they differ |

**Identity: a new level of Photo Safari**, as both studies recommend: the meadow, camera, polaroid and album stay, and the new parts are the notebook, the claim cards and the two visitors. A pool of further cases is Photo Safari content, never a new registration.

## The case and its evidence table

One authored case. Everything is fictional and said as this meadow's story ("in this meadow"), never as a rule about real species.

- **The change (the premise, shown at the start):** a longbell plant has new seed pods. The pet says: "Look! The longbell made seed pods. Longbell pollen helped. Only one friend went into a longbell today, and in this meadow pollen stays on a friend all day. Was it the bee or the butterfly?"
- **Two plants:** the **sunplate**, a flat, open yellow flower with yellow pollen; the **longbell**, a long, narrow purple tube flower with purple pollen. The colours are this game's markers.
- **Two visitors:** the bee (round, fuzzy, short tongue) and the butterfly (big wings, a long curled tongue). They are island characters drawn like the other friends, not species to identify.
- **Two explanations (the claim cards):** **B** "the bee brought it" and **F** "the butterfly brought it". In this case **F is true**. Two story premises, both spoken at the start, make the case decidable: **only one friend went into a longbell today** (so the explanations exclude each other, and purple pollen on one friend rules the other out), and **pollen stays on a friend all day** (so a friend with no purple pollen never went into a longbell).

Each photo, given or taken, keeps the explanations it fits:

| Photo | What it shows | Fits B | Fits F | Informative |
| --- | --- | --- | --- | --- |
| G1 (given) | The bee on a sunplate, yellow pollen on its legs | yes | yes | no |
| G2 (given) | The butterfly on a sunplate, sipping | yes | yes | no |
| S, the sunplate up close | Yellow pollen on the flower | yes | yes | no |
| P, the longbell pods up close | The new seed pods | yes | yes | no |
| E, the bee up close | Only yellow pollen on it; no purple | **no** (pollen stays on, so it never went into a longbell) | yes | yes |
| Y, the butterfly up close | Purple pollen on its head | **no** (the butterfly went into a longbell, and only one friend did) | yes | yes |

**What still fits** after a set of photos is the explanations every photo in it fits. With G1 and G2 alone it is {B, F}; any set holding E or Y gives {F}; sets of S and P only stay at {B, F}. No set is empty, so the case never contradicts itself. Two different photos decide it, so there are two routes to the answer.

## The model (`logic.ts`)

Additions only; levels 1–15 and their tests are unchanged.

- `FIELD_LEVEL = 16` and `FIELD_PLAN = { mode: 'field', photos: 1, animals: 2, name }` in `PLANS_BY_ID`; `SafariMode` gains `'field'`. One case is one round.
- `type Idea = 'bee' | 'butterfly'`, `type Shot = 'sunplate' | 'pods' | 'bee' | 'butterfly'`, `type Claim = Idea | 'cant-tell'`.
- `FIELD_CASE`: the table above as data (`given: ['g1', 'g2']`, `fits: Record<PhotoId, Idea[]>`, `truth: 'butterfly'`). `stillFits(photos)` is the intersection.
- **State:** `step: 'first' | 'hunt' | 'done'`, the photos taken (no duplicates), `misses`, `hints`, whether a hint has been counted this round, the glow target.
- **Actions:**
  - `shoot(shot)`: only in `hunt`. Adds the photo if new (a repeat re-reads its page). Never a miss.
  - `claim(c)` returns an outcome:
    - In `first` (only G1 and G2): `cant-tell` is **right** and moves to `hunt`. B or F **fits** but is not shown: free, the "might" line, stays in `first`.
    - In `hunt` while {B, F} still fit: `cant-tell` is **still right** (free, "Still can't tell"); B or F is free with the "might" line.
    - In `hunt` once only F fits: F **finishes**. B is **one miss** with the photo that rules it out. `cant-tell` is **one miss** ("This photo tells us"), with that photo.
- **Hint target** `hintAction(state)`: the *Can't tell* card in `first`; in `hunt` the bee close-up spot until an informative photo is taken, then the butterfly card.
- **Why not mark a set of explanations:** the studies ask for "all supported explanations accepted" and an uncertainty answer. With two explanations, *Can't tell* is the set {B, F}, so three cards cover every state without the new multi-select interaction, and the accounting matches Trackway Tales 3, which already ships it.

### Rule tests

1. The table: every photo fits at least F; exactly E and Y are informative; `stillFits` of every subset of {S, P, E, Y} with G1 and G2 is {B, F} or {F}, and {F} exactly when it holds E or Y (**the informative-next-photo proof**).
2. `claim('cant-tell')` in `first` moves to `hunt` and counts nothing; B or F in `first` counts nothing and stays.
3. In `hunt` before an informative photo, every claim is free and none finishes; `shoot` of S or P never changes what fits.
4. After E or Y, F finishes; B and `cant-tell` each add exactly one miss and never finish.
5. `shoot` is ignored in `first` and `done`; a repeated shot never adds a page.
6. Following `hintAction` from any reachable state finishes in at most one claim, one shot and one claim, and never counts a miss.
7. Accounting: the second miss starts the glow on the butterfly card and counts one hint; a requested hint counts one hint at most once per round and nothing while a glow is up.
8. Levels 1–15 plans, ranges and orders are unchanged except school's `max` and `order`.
9. Every spoken line the level uses exists in `voice.ts`.

## Bands and level ID

**16**, school only, appended after 15: school becomes `{ min: 4, max: 16, order: [4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16] }`. No other band changes, no saved level or pin moves. IDs 12–15 are taken; none of the dive's proposals (*Which one?*, *Outside the frame*, *Pasted in*) holds an ID. `describeLevel(16)`: "Field notes: find the photo that tells two ideas apart". The studies place the case at school and older (S–G); a grown-up band for Photo Safari is not proposed here.

## A round, step by step

1. The meadow shows the two plants and both visitors bobbing gently in place. The notebook strip at the top holds G1 and G2. The pet says the premise (`ctx.instruct`), then reads the two pages: "The bee visits the sunplate. The butterfly visits the sunplate too."
2. The three claim cards rise in the tray; the pet asks "Can we tell yet?" The four photo spots are dimmed and ignore taps in this step (a tap says "First: can we tell yet?", free).
3. **Can't tell** in `first`: a soft pentatonic rise, "Right! Both friends visit flowers. These photos fit both. Find a photo that tells them apart." The spots brighten, each with a dashed magnifier ring.
4. **A photo:** tapping a spot flashes the camera, a polaroid of the close-up flies to the notebook and the pet reads it ("The sunplate has yellow pollen." / "The longbell has seed pods." / "The bee has only yellow pollen. No purple." / "The butterfly has purple pollen on its head!"). Ruled-out ideas get no mark on the cards; the evidence is in the pages and the words.
5. **The claim, again:** any time in `hunt`. The butterfly card, once E or Y is in the notebook: the deciding page pulses, then "Yes! The purple pollen tells us. In this meadow, the butterfly brought the longbell pollen. Its long tongue reaches inside." and `ctx.finish({ misses, hints })`.
6. **A miss:** a gentle boing, the deciding page pulses, and the reason: "The bee has no purple pollen, so it never went into a longbell." / "This photo tells us. Look at the pollen."
7. There is no album and no extra round in the case: one case is one round and one sticker.

## Misses and hints

The Trackway Tales rule: checking an explanation that fits while the other also fits is **free** (the teaching moment); claiming against the evidence is a miss.

- **Free:** every photo, in any order, any number of times; tapping a notebook page (it re-reads); *Can't tell* while both fit; either explanation while both fit ("The bee might have. So might the butterfly. Can we tell yet?"); a spot tapped in `first`.
- **A miss:** after a deciding photo, claiming the bee or *Can't tell*.
- **Glow after two misses:** the butterfly card glows and the deciding page pulses, one hint.
- **Show a hint** (`askForHint`): glows `hintAction`'s target with "Tap the magnifier: we can't tell yet." / "Look at the bee up close." / "Look at your new photo. Who has purple pollen?" One hint at most per round, none while a glow is up.
- **Adaptation:** the shell's rule. With no possible miss before a deciding photo, a first-try round is a smooth round.
- **No journal entry:** these photos file nothing (the visitors are not on the action-word list), and the notebook is cleared with the round.

## Screen and controls

Both layouts come from `view` in `resize()` through a pure `fieldLayout(view)` in `layout.ts`; the build's upright test (`upright.test.ts`) checks every rectangle, the 100-unit minimum, no overlap and the guide's corner at 1024×768, 1366×768, a wide phone landscape and 768×1662 upright (the game is `upright: true` at every level).

- **Notebook strip:** pages are 120×140 polaroids, hit area the whole page (tap re-reads), 132 apart, starting right of the home button at x 170. Landscape: one row at y 20–160, up to six pages (to x 950 at width 1024). Upright: three per row, rows at y 150–290 and 302–442.
- **Plants:** landscape the sunplate centre at (0.25w, ground − 90) and the longbell at (0.75w, ground − 90), ground at `groundLine(v, 'mystery')`; upright at (0.27w, 1020) and (0.73w, 1020). The sunplate's flower head is the sunplate spot; the pods just below the longbell's flower are the pods spot, its circle centred on the pods.
- **Visitors:** the bee at (0.42w, ground − 260) and the butterfly at (0.58w, ground − 260) in landscape (164 apart at width 1024); upright at (0.3w, 720) and (0.7w, 720). They bob at most 12 units, so a spot never wanders off its target.
- **Photo spots:** 160-unit circles around the four subjects, resolved by `nearestSighting`; any two centres at least 160 apart at every view (tested).
- **Claim cards:** three 150×150 cards on `mysteryLayout`'s one-row rule: centred at `(GUIDE_X + v.w − 40) / 2`, pitch 170, at `v.h − TRAY_FOOT`. The magnifier card is on the right. Touch-down lifts a card at once.
- **Input:** `onTap` only; no drags. The visitors' bob and the polaroid flight are scene-owned tweens recomputed from the layout, so a resize mid-flight lands on the new notebook slot. Glows set `eventMode: 'none'`. The four close-up textures are generated once per round and freed with the round, as level 8's pinned photo is.

## Art

New `Graphics` drawings in the game's style, colours from `palette.ts`: the sunplate (a flat five-petal disc on a stem), the longbell (a long narrow purple tube flower on a curved stem, with two green seed pods hanging just below the flower after the change), the bee (round, striped, fuzzy edge, short tongue), the butterfly (four wings, a curled tongue that uncurls into the longbell in the close-up), and pollen as small dots of yellow or purple. Each close-up is a 2× crop render of the same drawing, so the notebook page and the meadow agree. Nothing is imported.

## Ghost finger, how-to card and voice

- **Ghost finger (`autotouch`):** taps *Can't tell*; photographs the sunplate (showing a photo that does not decide); photographs the bee up close; taps the butterfly card.
- **How-to card:** one step block, `from: 16, to: 16`: "Can we tell yet? Tap the magnifier if the photos fit both." and "Find the photo that tells them apart, then tap who it was." The note gains "Can't tell is a good answer."
- **Co-play:** one person says which friend they think it was, the other finds a photo that shows it; then swap. **Off-screen:** watch a flower outside with a grown-up and see who visits; look, don't touch.

### Voice

New lines in `src/games/photo-safari/voice.ts` under **`fieldnotes.*`**, a prefix with no rendered clips, so they stay on device speech and the clip test (`scripts/voice-clips/clips.test.mjs`, which needs every slot-free line of a rendered prefix such as `safari` to have a clip) is not touched. Then `node scripts/content-barrels.mjs`.

| ID | Line |
| --- | --- |
| `fieldnotes.ask` | The longbell made seed pods: its pollen helped! Only one friend went into a longbell today, and pollen stays on a friend all day. Was it the bee or the butterfly? (shortened at build to fit the 180-character caption limit) |
| `fieldnotes.given` | The bee visits the sunplate. The butterfly visits the sunplate too. |
| `fieldnotes.tell` | Can we tell yet? |
| `fieldnotes.first` | First: can we tell yet? |
| `fieldnotes.cant` | Right! Both friends visit flowers. These photos fit both. Find a photo that tells them apart. |
| `fieldnotes.still` | Still can't tell. Which photo could tell us? |
| `fieldnotes.might.bee` | The bee might have. So might the butterfly. Can we tell yet? |
| `fieldnotes.might.butterfly` | The butterfly might have. So might the bee. Can we tell yet? |
| `fieldnotes.photo.sunplate` | The sunplate has yellow pollen. |
| `fieldnotes.photo.pods` | The longbell has seed pods. |
| `fieldnotes.photo.bee` | The bee has only yellow pollen. No purple. |
| `fieldnotes.photo.butterfly` | The butterfly has purple pollen on its head! |
| `fieldnotes.yes` | Yes! The purple pollen tells us. In this meadow, the butterfly brought the longbell pollen. Its long tongue reaches inside. |
| `fieldnotes.not.bee` | The bee has no purple pollen, so it never went into a longbell. |
| `fieldnotes.not.cant` | This photo tells us. Look at the pollen. |
| `fieldnotes.hint.cant` | Tap the magnifier: we can't tell yet. |
| `fieldnotes.hint.photo` | Look at the bee up close. |
| `fieldnotes.hint.claim` | Look at your new photo. Who has purple pollen? |

## Content review

Reviewed by the assistant on the delegation (no outside reviewer is named in either study). What the case says, and what it deliberately does not:

- **Said, as this meadow's story:** flowers make seeds after pollen of their own kind reaches them; visitors carry pollen on their bodies from flower to flower; each kind of flower has its own pollen; a butterfly drinks with a long tongue that reaches into a narrow tube flower; bees visit open flowers. Each is true of many real flowering plants and visitors, and none is stated as universal.
- **Fictional on purpose:** the two plants, the pollen colours as markers, and the two premises: *only one friend went into a longbell today* makes the butterfly photo decisive (real flowers often have several visitors, which a later case can show with *Can't tell* as the final answer), and *pollen stays on a friend all day* makes the bee photo decisive (real visitors groom pollen off and lose it, so in real field work a clean visitor is weak evidence).
- **Not said:** that bees cannot pollinate tube flowers, that butterflies are better pollinators, that pollen is food, that flowers want or choose visitors, or any species name. Nothing invites touching real insects; the off-screen line says look, don't touch.

## Left for later

A pool of further cases (one where the honest final answer stays *Can't tell*, as the content review notes, is now [level 17's definition](photo-safari-field-notes-2.md); a mirrored case where the bee is right, now [defined](photo-safari-field-notes-3.md) as a third case in level 17's draw), a grown-up placement, and any kept field-notes page are separate proposals. Seed Travelers level 7 ([definition](seed-travelers-7.md)) agrees with this accounting.

## Build checks

**Tier: new interaction on an existing game** (notebook, claim cards, close-up photos and new art): `npm run typecheck`, this game's rule tests and `upright.test.ts` plus the registry, lands, how-to, barrels and game-docs tests; one filtered scripted play (`BROWSER_SUITE=batch BATCH_ONLY=safari SAFARI_LEVELS=16`, extended: a free bee claim in the first step, *Can't tell*, the sunplate photo, *Can't tell* again, the bee photo, one bee claim as the miss, one requested hint, then the butterfly card; level 15 regression unchanged) and one upright screenshot of level 16 with three notebook pages; `BROWSER_SUITE=fingerdemo FINGER_ONLY=photo-safari FINGER_LEVELS=16`. `npm run build` because the voice and how-to barrels are shared.

**Expected files:** `src/games/photo-safari/{logic.ts, logic.test.ts, game.ts, layout.ts, upright.test.ts, index.ts, voice.ts, howto.ts}`, a new `src/games/photo-safari/field.ts` if `game.ts` would otherwise pass 1,500 lines, the regenerated content barrels, the Photo Safari case in `scripts/browser/suites/batch.mjs`; at closeout `docs/games/photo-safari.md` (`npm run game-docs`), this page's status line, the two study rows and the dive's build slices, and a verification entry.
