# Story Steps, level 18: Neighbor Visits (definition)

Defined 2026-12-03 from the [social-emotional study](../deep-dives/subjects/social-emotional.md#existing-game-follow-ups-and-priority) (follow-up item 5, after [Two Viewpoints](two-viewpoints.md), and the [Spiritfarer comparison](../deep-dives/subjects/social-emotional.md#commercial-and-tabletop-follow-up-requested-2026-10-14)) and its [recommendations row](../deep-dives/subjects/RECOMMENDATIONS.md#social-emotional-play-recommendations). Lives inside the built `story-steps` game (`src/games/story-steps/`, [game page](../games/story-steps.md)) within Story Theater as **level 18** (`school` band `[6, 7, 8, 9, 10, 11, 12, 13, 14, 17, 18]`), preserving levels 1–17, younger bands (`lap: [16, 15]`, `toddler: [15, 1, 2]`, `preschool: 2–5`, `prek: [4, 5, 6, 7, 8, 12]`), saved levels and pins, `story-grove` placement, and no story persistence.

**Fun action and purpose:** A neighbor (`duck`, `cat`, or `dog`) knocks on Bunny or Bear's porch with a pictured wish (three seeded visit scenarios: *share warm tea*, *water the tomatoes*, or *fly a kite*). She taps the visitor's card to hear what they brought and want to share, chooses how to respond (**Join their wish**, **Offer another** cozy porch activity, or **Not today**, a kind rain check), chooses a **farewell** (**Wave at the steps** or **Warm note**), and taps **Watch** to see a four-scene visit play out on the Story Theater stage. All six response-and-farewell pairs are valid, respectful stories with zero misses—declining a visit is an accepted, guilt-free ending alongside joining or offering another activity. She may optionally try a second choice to compare endings beside the stage, then tap **Take a bow** for one shell sticker. The learning purpose is **perspective-taking, welcoming or kindly setting a boundary around a visit, shared activity choice, and warm farewells without guilt or obligation** ([CASEL relationship skills and responsible decision-making; Head Start P-SE 3–8; Barrett et al., 2019](../deep-dives/subjects/social-emotional.md#anchors-and-evidence-limits)).

## Overlap and boundaries

Checked against `origin/main` at `39ebf0802`.

| Game / mode | What it already owns | Why this belongs in `story-steps` level 18 |
| --- | --- | --- |
| Story Theater (`story-steps` 12–14, 17) | Picnic creation (12–13), Two Viewpoints (14), Which comes first? (17) | Reuses the Story Theater stage, `Critter`, `theaterSymbol`, `Watch` / `Undo` / `Help` / `Take a bow` controls, `story-grove` home, and un-saved shows; adds welcoming or kindly declining a visiting neighbor and choosing a farewell |
| Common Ground (`common-ground` 1–4) | Spatial cushion/activity placement on a 2×3 or 3×3 room grid | Spatial layout rules vs. Story Theater's narrated arrival, shared activity or rain check, and farewell enactment |
| Playdate Workshop (`playdate-workshop` 1–6) | Multi-step craft plans and tool execution between two friends | Operating craft tools and revising plans vs. greeting a visitor, choosing an activity or rain check, and saying goodbye |
| Feelings Faces (`feelings-faces` 1–14) | Emotion naming, care props, Ask First wishes, Picture post cards | Single-prompt emotion/care questions vs. a four-scene visit story with arrival, response, farewell, and calm ending |

Per the study's bounds: **never register a separate game**, add a live clock, persist visit logs or friend relationships, introduce care debt or return obligations, or include bereavement/death themes. Visiting is an ordinary, cheerful neighborhood visit.

## The model (`theater-logic.ts`)

Pure data and functions, zero Pixi dependencies. Existing levels 12–14 and 17 exports stay unchanged.

- **Constants:**
  - `NEIGHBOR_LEVEL = 18`
  - `NEIGHBOR_NAME = 'Story Theater: Neighbor Visits, hear a friend and act out a visit or rain check'`
  - `VISIT_SCENARIOS = ['tea', 'garden', 'kite'] as const`
  - `VISIT_VISITORS = ['duck', 'cat', 'dog'] as const`
  - `VISIT_RESPONSES = ['join', 'alternate', 'decline'] as const`
  - `VISIT_FAREWELLS = ['wave', 'note'] as const`
- **Authored scenarios (`VISIT_SCENARIOS`):**

| ID | Visitor wish (heard on tap) | `join` card | `alternate` card (cozy porch choice) | `decline` card (kind rain check) |
| --- | --- | --- | --- | --- |
| `tea` | "Could we share a warm cup of tea on the porch?" | **Share tea** — brew two cozy cups and chat on the porch | **Read a book** — share a quiet picture book on the steps instead | **Not today** — smile and ask for a quiet day; visitor waves kindly ("Another sunny day!") |
| `garden` | "Want to water the little tomatoes together?" | **Water together** — carry the watering can and sprinkle the pots | **Draw chalk stars** — sketch cheerful stars on the garden path instead | **Not today** — wave from the doorway for a rest day; visitor nods happily |
| `kite` | "Would you like to fly my ribbon kite on the hill?" | **Fly the kite** — hold the spool together and watch the ribbons lift | **Watch clouds** — sit on the porch steps and spot cloud shapes instead | **Not today** — take a calm indoor break; visitor smiles and waves on |

- **Farewells (`VISIT_FAREWELLS`):**
  - `wave`: **Wave at the steps** — host and visitor wave warmly from the porch steps as the visitor heads down the garden path.
  - `note`: **Warm note** — host hands over a little star card ("Glad you stopped by!"), and the visitor tucks it in and waves goodbye.
- **Seeded round (`visitRound(rng)`):**
  - Draws `host: 'bunny' | 'bear'` (`rng.chance(0.5)`), `visitor: 'duck' | 'cat' | 'dog'` (`rng.pick(VISIT_VISITORS)`), `scenario: VisitScenarioId` (`rng.pick(VISIT_SCENARIOS)`), `responses: VisitResponse[]` (`rng.shuffle([...VISIT_RESPONSES])`), and `farewells: VisitFarewell[]` (`rng.shuffle([...VISIT_FAREWELLS])`).
  - `host` and `visitor` are always distinct species. Display orders of responses and farewells are shuffled per seed so `'join'` is not always first.
- **Draft, watching, and completion:**
  - `VisitDraft = { response: VisitResponse | null; farewell: VisitFarewell | null }`
  - `VisitShow = { response: VisitResponse; farewell: VisitFarewell }`
  - `completeVisit(heard, draft)`: `heard && draft.response !== null && draft.farewell !== null`.
  - `sameVisit(a, b)`: `a.response === b.response && a.farewell === b.farewell`.
  - `canWatchVisit(heard, draft)`: `completeVisit(heard, draft)`.
  - `canFinishVisit(heard, draft, watched)`: `completeVisit(heard, draft) && watched.length > 0 && sameVisit(draft, watched[watched.length - 1])`. Every response (`join`, `alternate`, `decline`) combined with every farewell (`wave`, `note`) is valid; comparison is optional, and she bows on the currently drafted & watched visit.
  - `editVisit(draft, field, value)`: returns `{ ...draft, [field]: value }`.
- **Help / ghost-finger helper (`nextVisitAction(heard, draft, watched)`):**
  1. `!heard` -> `{ kind: 'hear' }`
  2. `canFinishVisit(heard, draft, watched)` -> `{ kind: 'finish' }`
  3. `!draft.response` -> `{ kind: 'choose', field: 'response', value: 'join' }` (never overwrites an already-picked `'alternate'` or `'decline'`!)
  4. `!draft.farewell` -> `{ kind: 'choose', field: 'farewell', value: 'wave' }` (never overwrites `'note'`!)
  5. Otherwise -> `{ kind: 'show' }`.

## Level, bands and first round

| Level | Name (`describeLevel`) | Band window |
| --- | --- | --- |
| 1–17 | Unchanged | `lap: [16, 15]`, `toddler: [15, 1, 2]`, `preschool: 2–5`, `prek: [4, 5, 6, 7, 8, 12]` |
| **18** | *Story Theater: Neighbor Visits, hear a friend and act out a visit or rain check* | **`school` only (`[6, 7, 8, 9, 10, 11, 12, 13, 14, 17, 18]`)** |

Check `l === NEIGHBOR_LEVEL` before `l >= 14` in `index.ts` (`describeLevel`) and in `game.ts` (`create`), matching `ARRANGE_LEVEL`. Saved levels 1–17 and grown-up pins stay untouched. Two smooth rounds at level 17 step up to 18 via `difficulty.ts`; two struggling rounds (`hints >= 2` each) step down.

### First round

Host = Bunny, Visitor = Duck, Scenario = `tea`. Duck appears at the porch gate with a tiny teacup wish bubble. She taps Duck's card: Duck asks if Bunny wants to share warm tea on the porch, and a green heard tick appears. Curious how declining looks, she taps **Not today** and **Warm note**, then **Watch**: Bunny smiles from the door and hands Duck a little star card; Duck waves happily down the path ("Another sunny day!"). **Take a bow** turns active (`misses = 0`). She can tap **Take a bow** right away for one sticker, or tap **Share tea** and **Watch** to compare the tea visit before bowing.

## Screen, controls and upright layout (`layout.ts`, `visit-art.ts`, `visit.ts`)

Played both upright (`768 × 1024+`) and landscape (`1024+ × 768`); `resize(v)` lays out solely from `visitLayout(v)` (`view`, never `window`). Reuses Story Theater's `Critter` (including `duck`, `cat`, `dog`, `bunny`, `bear`), `theaterSymbol` (`show`, `undo`, `help`, `finish`), `tile`, `swatch`, `label`, and code-drawn Pixi `Graphics` for the porch, teacup/watering can/kite props, star note, and ending icons (palette colors only, no imported art or audio).

- **Visitor card (1):** `220 × 106` upright (`180 × 100` landscape), showing the visitor's `Critter` portrait, speech-bubble mark, name (`Duck` / `Cat` / `Dog`), and green heard tick once tapped. Tapping speaks the visitor's wish (free replay anytime).
- **Response cards (3):** each `160 × 106` upright (`160 × 100` landscape), showing a code-drawn symbol and short label (`Share tea` / `Read a book` / `Not today`, etc., per scenario). Tapping sets `draft.response`, saves `previous` for Undo, and speaks the card's line.
- **Farewell cards (2):** each `180 × 106` upright (`180 × 100` landscape): **Wave at the steps** (`wave`) and **Warm note** (`note`). Tapping sets `draft.farewell`, saves `previous` for Undo, and speaks the farewell line.
- **Action buttons (4):** `Watch`, `Undo`, `Help`, `Take a bow` (`148 × 106` upright in the same 2×2 right-of-guide grid as `viewpointsLayout` and `arrangeLayout`; `148 × 100` landscape row).
- **Stage (`620 × 240` base, `0.85` scale upright / `0.8` sideways):** animates 4 cues (`0` visitor knocks at porch, `1` response/activity or kind rain check on the porch, `2` chosen farewell wave or star note, `3` warm closing scene with visitor heading calmly down the garden path). Comparison thumbnails are omitted to keep the upright column spacious; she can still watch multiple choices sequentially before bowing.
- **Coordinates verified against `UPRIGHT_VIEWS` (`768 × 1024`, `768 × 1206` captioned, `768+` tall):**
  - Upright (`spare = Math.max(0, v.h - 1206)`, `cx = v.w / 2`):
    - `title`: `{ x: cx, y: 140 + spare * 0.05 }`
    - `stage` (`scale 0.85`): `{ x: cx, y: 278 + spare * 0.1 }`
    - `caption`: `{ x: cx, y: 404 + spare * 0.15 }`
    - `visitor`: `{ x: cx, y: 510 + spare * 0.22, w: 220, h: 106 }`
    - `responses`: `[-190, 0, 190].map((dx) => ({ x: cx + dx, y: 656 + spare * 0.35, w: 160, h: 106 }))`
    - `farewells`: `[-110, 110].map((dx) => ({ x: cx + dx, y: 796 + spare * 0.48, w: 180, h: 106 }))`
    - `buttons`: `grid(4, 2, cx + 40, 960 + spare * 0.6, 180, 118)` with `{ w: 148, h: 106 }`
  - Landscape (`extra = Math.max(0, v.h - 768)`, `cx = v.w / 2`):
    - `title`: `{ x: cx, y: 56 }`, `stage` (`0.8` scale): `{ x: cx, y: 205 + extra * 0.1 }`, `caption`: `{ x: cx, y: 332 + extra * 0.12 }`
    - `visitor`: `{ x: cx - 320, y: 444 + extra * 0.2, w: 180, h: 100 }`
    - `responses`: `[-80, 100, 280].map((dx) => ({ x: cx + dx, y: 444 + extra * 0.2, w: 160, h: 100 }))`
    - `farewells`: `[-110, 110].map((dx) => ({ x: cx + dx, y: 566 + extra * 0.28, w: 180, h: 100 }))`
    - `buttons`: `[-270, -90, 90, 270].map((dx) => ({ x: cx + dx, y: v.h - 80 - extra * 0.2, w: 148, h: 100 }))`
  - Every target is `>= 100` logical units, inside the view, non-overlapping, and clear of Home/Help (`0..115 × 0..210`) and the guide (`0..150 × (v.h - 170)..v.h`).

## Accounting, help and finishing

- **Zero misses:** Hearing or replaying the visitor's wish, choosing or changing responses (including `'decline'`), choosing farewells, pressing `Undo`, pressing `Watch` or `Take a bow` before ready (speaks a gentle reminder and pulses the missing control) all cost `misses = 0` and never play `sfx.boing()`.
- **Help (`Help` button):** Increments `hints++`, speaks the guidance line, and glows the control returned by `nextVisitAction` without overriding any choice she already made.
- **Finish:** `Take a bow` enables once `canFinishVisit(heard, draft, watched)` is true. Tapping it plays `sfx.bell`, speaks the closing line, and calls `ctx.finish({ misses: 0, hints: this.hints })` for one shell sticker (including when assisted). Leaving via Home awards nothing; nothing is saved.

## Speech (`voice.ts`)

Use the `visit.*` prefix (slotted lines and new unclipped prefix stay on device speech until a Better Voice pass renders clips; run `node scripts/content-barrels.mjs` on build). Source-checked against [anchors and evidence limits](../deep-dives/subjects/social-emotional.md#anchors-and-evidence-limits): characters state wishes kindly, declining a visit is framed calmly without guilt or pressure, and no personal disclosure is asked.

| Key | Line |
| --- | --- |
| `visit.start` (`ctx.instruct`) | "{visitor} is at the porch! Tap {visitor} to hear their wish, pick how to respond and how to say goodbye, then tap the stage." |
| `visit.wish.tea` | "{visitor} says: Could we share a warm cup of tea on the porch?" |
| `visit.wish.garden` | "{visitor} says: Want to water the little tomatoes together?" |
| `visit.wish.kite` | "{visitor} says: Would you like to fly my ribbon kite on the hill?" |
| `visit.hearfirst` | "Tap {visitor} first to hear what your neighbor brought!" |
| `visit.pickfirst` | "Pick a response and a goodbye below, then tap the stage to watch." |
| `visit.pick.join.tea` / `.garden` / `.kite` | "Share warm tea together." / "Water the tomatoes together." / "Fly the ribbon kite together." |
| `visit.pick.alternate.tea` / `.garden` / `.kite` | "Suggest reading a picture book instead." / "Suggest drawing chalk stars instead." / "Suggest watching clouds on the steps instead." |
| `visit.pick.decline` | "Say kindly: not today, maybe another time." |
| `visit.pick.wave` | "Wave warmly from the porch steps." |
| `visit.pick.note` | "Send a friendly little star note." |
| `visit.scene.arrive` | "{visitor} knocks gently at {host}'s porch." |
| `visit.scene.join.tea` / `.garden` / `.kite` | "{host} welcomes {visitor} in! They sip warm tea together." / "{host} grabs a watering can, and they sprinkle the tomatoes together." / "{host} and {visitor} hold the kite string as the ribbons lift in the breeze." |
| `visit.scene.alternate.tea` / `.garden` / `.kite` | "{host} invites {visitor} to read a picture book together instead." / "{host} shares sidewalk chalk, and they draw bright stars on the path." / "{host} pats the porch steps, and they spot funny cloud shapes together." |
| `visit.scene.decline` | "{host} smiles warmly: I am taking a quiet day today. Maybe another sunny day!" |
| `visit.farewell.wave` | "{host} and {visitor} wave warmly from the porch steps. See you soon!" |
| `visit.farewell.note` | "{host} hands {visitor} a cheerful star note. {visitor} smiles and waves down the path!" |
| `visit.ready` (`ctx.instruct`) | "What a kind visit! Tap the green check to take a bow, or try another choice to compare." |
| `visit.bowfirst` | "Hear {visitor} and watch your visit story before taking a bow." |
| `visit.undo` | "Your last choice is back." |
| `visit.help.hear` / `.choose` / `.show` / `.bow` | "Tap {visitor} to hear what they wish to do." / "Try this glowing choice for your story." / "Tap the glowing stage to watch the visit." / "Tap the glowing green check to take a bow!" |
| `visit.done` | "Welcome, or a gentle rain check—every kind visit makes a good story! A bow for the storyteller!" |

## Rule tests (`theater-logic.test.ts` and `upright.test.ts`)

1. `visitRound` over 200 seeds draws both `host` values, all three `visitor` values, all three `scenario` values, never pairs the same species, and shuffles `responses` (3 items) and `farewells` (2 items) without loss.
2. Every scenario × response × farewell combination (`3 × 3 × 2 = 18` stories) is valid for `canWatchVisit` once `heard === true`, and `canFinishVisit` is `true` only when `watched` ends with `draft`.
3. Every voice key named by scenario/response/farewell exists in `VOICE` (`SCRIPT`).
4. `nextVisitAction` hears the visitor first, never overwrites an already-chosen `'alternate'` or `'decline'` response or `'note'` farewell, reaches `finish` in at most 5 steps from an empty state, and treats `'decline'` identically to `'join'` for `canFinishVisit`.
5. Level ranges & docs: `storySteps.levels('school')` lists `18` last (`[6, 7, 8, 9, 10, 11, 12, 13, 14, 17, 18]`), younger bands (`lap`, `toddler`, `preschool`, `prek`) stay unchanged, `describeLevel(18)` returns `NEIGHBOR_NAME`, and `howToFor(storySteps, 18)` is scoped strictly to level 18 (`from: 18, to: 18`) without touching 12–14 or 17.
6. `upright.test.ts`: `visitLayout(v)` returns `uprightProblems(v, targets) === []` and clears stage/caption across all four `UPRIGHT_VIEWS`.

## Ghost finger, how-to card and build slice

- **How-to card (`howto.ts`):** level-18-only (`from: 18, to: 18`) steps ("Tap the neighbor to hear their wish, pick a response and a goodbye, then tap the stage to watch." / "Saying not today is always fine too. The curved arrow undoes a pick, and the lightbulb glows a helpful next step.") and finish text ("After watching your visit story, tap the green check to take a bow. Every response is welcome, with no misses; each lightbulb request counts one hint.").
- **Ghost finger (`autotouch`):** follows `nextVisitAction` — taps the visitor card, taps `'join'` (or the selected response), taps `'wave'`, taps **Watch**, then taps **Take a bow**. `fingerdemo` at level 18 finishes cleanly.
- **Files:** `src/games/story-steps/` (`theater-logic.ts`, `theater-logic.test.ts`, `visit.ts`, `visit-art.ts`, `layout.ts`, `upright.test.ts`, `game.ts`, `index.ts`, `howto.ts`, `voice.ts`), `npm run game-docs` (`docs/games/story-steps.md`, `README.md`, `docs/GAMES.md`), `node scripts/content-barrels.mjs`, `docs/deep-dives/story-steps.md`, `docs/deep-dives/subjects/social-emotional.md`, `docs/STUDY-BACKLOG.md`, and a verification entry.
- **Check tier (queued build slice):** new interaction on an existing game (`story-steps`) — `npm run typecheck`, `story-steps` unit tests (`theater-logic.test.ts`, `upright.test.ts`, `logic.test.ts`) plus `howto`/`game-docs`/`voice` tests, one filtered scripted play (`story`) at level 18 (hearing visitor, trying `'decline'` + `'note'` + Watch with `misses === 0`, Undo/Help, watching to bow for 1 sticker), one upright phone screenshot at level 18, and `fingerdemo` at level 18; `npm run build` only if shared files change.

## Open decisions

1. **All-valid vs. mismatched farewell:** Default: every response (`join`, `alternate`, `decline`) + every farewell (`wave`, `note`) is valid (`misses = 0`), matching levels 12–13 and 17. Alternative: require `'decline'` to pair with a specific rain-check farewell; kept free so kindness has no trick question.
2. **Comparison thumbnails:** Default: omit beside-stage thumbnails on level 18 (same as level 14) so the upright phone column keeps comfortable room for visitor + 3 responses + 2 farewells + 4 buttons. Optional sequential re-watching before bowing stays available.
3. **Visitor pool:** Default: reuse `Critter` (`duck`, `cat`, `dog` visiting `bunny` or `bear`) with 3 scenarios so no new critter species specs are needed.
