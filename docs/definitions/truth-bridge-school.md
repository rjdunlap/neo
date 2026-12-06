# Truth Bridge, levels 1–2: the school opening (definition)

**Status:** defined 2026-12-06 (READY line 2279, docs only, branch `agy/docs-truth-bridge-school`, [PR #2860](https://github.com/rjdunlap/neo/pull/2860)) from the [levels 1–4 definition](truth-bridge.md#build-batches)’s later proposal "a school opening at the top of `school` (the study's M audience), which needs its own layout and wording check". Build claimed 2026-12-06 on `agy/truth-bridge-school`: see [Build slice](#build-slice).

**Fun action and purpose:** the same Lantern Night bridge, opened to the top of `school` without supposition or planks: two islanders at the gate (level 1), then three islanders on the bridge (level 2). Every islander speaks straight or plays Topsy (saying the opposite of what is so), and each says one sentence about the group. Tap an islander to mark them **Straight** or **Topsy**, then tap **Cross**; if every sentence fits its speaker, they walk across together. The learning is consistency and chained direct deduction from one settled fact to the next, with no trial-and-contradiction guesses needed.

## Identity, band and placement

- **Levels 1–2, `school` and `grownup`.** `index.ts` changes `bands` to `['school', 'grownup']` and `LEVELS` in `logic.ts` becomes `{ school: { min: 1, max: 2 }, grownup: { min: 1, max: 4 } }`. No `order` or `entryLevels` is needed: school plays level 1 (*Two at the gate*, 26 boards, flat then chained) and level 2 (*Three on the bridge*, 1,191 chained boards). Levels 3 (*Try it both ways*, 1 supposition) and 4 (*Which plank?*, planks + 0–1 supposition) stay `grownup` only. Two smooth rounds at level 1 step up to level 2; two struggling rounds at level 2 step back to level 1; a birthday or pin into `grownup` carries level 1 or 2 into `{ min: 1, max: 4 }` unchanged.
- **Top of `school`, no gate.** Under standing rule S2 ([decision record](../archive/DECISIONS-2026-10-23.md#standing-rules)), older content sits at the top of `school` with an age note and no gate. The [philosophical-reasoning study](../deep-dives/subjects/philosophy-reasoning.md#an-answer-for-every-audience) targets the M audience (11–14, today's top of `school`); the `docs/games/truth-bridge.md` page, README row and how-to `note` carry **"about 10 and up"**.
- **Home stays Lantern Lake.** `src/content/lands.ts`'s `lantern-lake` comment already covers grown-up puzzles that open their smallest levels to `school` (`island-bridges`, `lantern-lights`, `pond-conga`, `word-search`, `observatory-files`, `jar-clues`, `harbor-orders`); the build adds Truth Bridge to that comment. Wonder Woods (`school` place) lists it automatically by its existing Puzzle Peaks subject (`region: 'puzzle-peaks'`). Lantern Lake still holds many grown-up-only games behind the signpost (`olderIn(lantern-lake, 'lap', GAMES).length > 0`), and every land page continues to page rather than shrink.
- **Overlap.** Mystery Grid (`logic-grid`) keeps true-only clues; Not Always (`not-always`, Story Grove) tests general claims against visible picture cards. Nothing else in `school` practises two-valued truth-and-opposite consistency across speakers.

## Pools, rules and accounting (unchanged)

Levels 1 and 2 already exist and are enumerated in [levels 1–4](truth-bridge.md#the-solver-and-the-difficulty-filter):

- **Level 1 (*Two at the gate*):** two islanders from Bear, Cat and Duck, zero suppositions; one `gate-flat` board (16 boards) followed by one `gate-chained` board (10 boards).
- **Level 2 (*Three on the bridge*):** all three islanders, zero suppositions, chained (`bridge` pool, 1,191 boards).
- **Marking, Cross, misses and Help:** unchanged from [Marking, Check, feedback and credit](truth-bridge.md#marking-check-feedback-and-credit). Tapping an islander cycles blank → Straight → Topsy → blank (free); tapping a speech bubble repeats its sentence (free); Cross on a blank islander names them (free); Cross on a wrong complete marking names the first sentence in seat order that does not fit and counts one miss per distinct wrong marking per board; the second counted miss and **Help** highlight the next settled speaker and target via `hintFor` (and since levels 1–2 have zero suppositions, `step.suppose` is never produced). One sticker per finished round, with or without help.
- **Couch:** unchanged (`truth-bridge` is not in `COUCH_IDS`, and couch play never sets `ctx.band` to `school`).

## Wording check (school, about 10 and up)

Every string reachable in levels 1–2 (`src/games/truth-bridge/logic.ts`, `game.ts`, `spoken.ts`, `voice.ts`) checked for a top-of-`school` reader:

| Where | Words (levels 1–2 only) | Check |
| --- | --- | --- |
| Festival rule & instruction | `"On Lantern Night, a Topsy islander says the opposite of what is so. Everyone else speaks straight."`, `"Mark who speaks straight and who is Topsy, then cross."` | Everyday festival framing ("plays Topsy", "speaks straight", "opposite of what is so"); never uses "liar", "knave" or "lying". Concrete and immediately pictured by the upright/inverted lantern plates. |
| Status bar | `"A Topsy islander says the opposite of what is so."` | 10 short words; stays visible at the top of the board. |
| 25 level 1–2 sentences (`words()`) | `"X speaks straight."`, `"X is Topsy."`, `"X is my kind."`, `"X is not my kind."`, `"X and Y are the same kind."`, `"X and Y are different kinds."`, `"Both of us speak straight."`, `"Both of us are Topsy."`, `"All of us speak straight."`, `"All of us are Topsy."`, `"At least one of us is Topsy."`, `"Exactly one of us speaks straight."`, `"Exactly two of us speak straight."` | 4–7 words each, literal, closed-world about the 2 or 3 islanders on screen. Logical quantifiers/connectives (`both`, `all`, `at least one`, `exactly one/two`, `same/different kind`) are the target reasoning skills for ages 10 and up. |
| Blank & miss lines | `"Mark Bear first."`, `"Duck is marked Straight. With these marks, Duck’s words, ‘Bear is my kind’, are not so."` (and `"… are so."` for Topsy) | Names only what is on screen (speaker, their current mark, and their quoted bubble). |
| Hint lines | `"Bear’s words, ‘At least one of us is Topsy’, settle Duck: Duck is Topsy."` (or `"… speaks straight."`), `"Every sentence fits. Tap Cross."` | Both the speaker's bubble and the target islander highlight in yellow; `"settle"` is supported visually and by the second clause (`"Duck is Topsy"`). |
| Buttons & plates | `"Help"`, `"Cross"`, `"Bear"`, `"Cat"`, `"Duck"`, `"Straight"`, `"Topsy"`, `"Tap to mark"` (`"Tap"` sideways) | 1–3 short words; paired with the upright/inverted lantern icon so kind never depends on colour or reading alone. |
| Never at levels 1–2 | `"Try … as Straight"`, `"plank"`, `"sound"`, `"rotten"`, `"Choose a plank first."` | Level 3–4 only (`suppositionCount === 0` and `withPlanks === false` at levels 1–2). A unit test confirms no level 1–2 board produces a supposition or plank step. |

## Layout and upright-phone check

`src/games/truth-bridge/layout.ts` (`bridgeLayout`) already lays out 2 and 3 islanders without planks at **100 logical units or above on every view** — both upright and sideways:

| View | `bubbles` (`w × h`) | `seats` (`w × h`) | `help` | `cross` | Bubble wrap & lines |
| --- | --- | --- | --- | --- | --- |
| Upright (`phone` 390×844, `small` 375×667, `tall`, `captioned`, `shortPhone` 390×625) · 2 seats | `320 × 168` | `320 × 256` | `250 × 104` | `330 × 104` | `text: 30`, `wrap: 290`, `perLine: 19`, max 3 lines |
| Upright (all upright views) · 3 seats | `234 × 168` | `234 × 256` | `250 × 104` | `330 × 104` | `text: 30` (15.2 CSS px at 390×844), `wrap: 204`, `perLine: 13`, max 3 lines (`142.5 <= 168`) |
| Sideways (`sideways` 625×390, `tablet` 1024×768) · 2 seats | `228 × 218` | `128 × 218` | `168 × 100` | `184 × 100` | `text: 26`, `wrap: 204`, `perLine: 15`, max 3 lines |
| Sideways (`sideways`, `tablet`) · 3 seats | `228 × 168` | `128 × 168` | `168 × 100` | `184 × 100` | `text: 26`, `wrap: 204`, `perLine: 15`, max 3 lines |

- **No layout code change is needed.** Every target on levels 1–2 is at least `100` logical units (`104` upright = `52.8` CSS px at `390 × 844`, `100` sideways). Only level 4's sideways planks (`150 × 80`) fall below 100, and level 4 remains `grownup` only.
- **`upright.test.ts` update:** change the `uprightProblems` minimum from `view.upright ? 100 : 64` to **`100` across all views** (including `sideways` and `tablet`) for `[2, false]` and `[3, false]`, keeping `64` sideways only for `[3, true]` (grown-up level 4). Keep the existing 3-line bubble fit check (`wrapCount <= BUBBLE_LINES` for all sentences).

## Voice, how-to card, ghost finger and registry

- **Voice:** **no new voice lines and no Kokoro clip render needed.** Every sentence, blank, miss, hint and narration line used by levels 1–2 is already in `src/games/truth-bridge/voice.ts` and `spoken-lines.ts` with rendered clips.
- **How-to card (`src/games/truth-bridge/howto.ts`):** keep `goal`, all existing `steps` (`from: 1, to: 1`, `from: 2, to: 2`, `from: 3, to: 3`, `from: 4`), and `finish`. Update `note` to include the school age note while staying under `howto.test.ts`'s `MAX_CARD_CHARS = 840` limit and avoiding the forbidden words (`level`, `levels`, `later`, `earlier`, `higher`):
  `"Marks are free to change. A wrong crossing shows the first sentence that does not fit; Help shows what settles next. At school (about 10 and up): direct deduction only."` (total at level 1: 773 chars ≤ 840).
- **Ghost finger (`autotouch`):** already uses `hintFor` and taps the next islander or Cross; works unchanged at `school` levels 1–2.
- **Registration & docs:**
  - `src/games/truth-bridge/index.ts`: `bands: ['school', 'grownup']`.
  - `src/content/lands.ts`: add Truth Bridge to the `lantern-lake` school-opening comment.
  - `src/games/registry.test.ts`: add a test checking `truth-bridge` has `bands: ['school', 'grownup']`, `levels('school')` equals `{ min: 1, max: 2 }`, and `levels('grownup')` equals `{ min: 1, max: 4 }`.
  - `docs/games/truth-bridge.md`: add the `"about 10 and up"` school opening note in `Starts as` / `Grows into` and design notes, then run `npm run game-docs`.

## Build slice

**`truth-bridge 3`, school opening (levels 1–2, `school` band)** — unblocked, ready to queue:

- **Changes:** `src/games/truth-bridge/index.ts` (`bands`), `logic.ts` (`LEVELS`), `howto.ts` (`note`), `logic.test.ts` (school range, no supposition/plank steps in levels 1–2), `upright.test.ts` (`min = 100` on all views for `[2, false]` and `[3, false]`), `src/content/lands.ts` (comment), `src/games/registry.test.ts` (`truth-bridge` school + grown-up bands test), `docs/games/truth-bridge.md` + `npm run game-docs`.
- **Checks (new band entry on existing interaction, no layout change, no new voice lines):** `npm run typecheck`; `npx vitest run src/games/truth-bridge src/games/registry.test.ts src/content/lands.test.ts src/content/howto.test.ts src/content/game-docs.test.ts`; filtered `BROWSER_SUITE=truthbridge` extended with a `school` play of level 1 and level 2 (wrong cross, Help, finish with one sticker); `BROWSER_SUITE=fingerdemo FINGER_ONLY=truth-bridge FINGER_BAND=school FINGER_LEVELS=2`; one `390 × 844` upright phone screenshot of level 2 with three islanders and three-line speech bubbles to verify readability; `npm run build` (`lands.ts` and `truth-bridge/index.ts` shared registry/land metadata).

## Source check

Nothing new was opened for this packet. The knights-and-knaves puzzle background and P4C/reasoning study sources stand as recorded in [levels 1–4](truth-bridge.md#source-check) and the [philosophy and reasoning study](../deep-dives/subjects/philosophy-reasoning.md). The board counts (26 two-islander, 1,191 three-islander), target dimensions and character counts were read directly from `src/games/truth-bridge/logic.ts`, `layout.ts`, `upright.test.ts` and `howto.test.ts`.
