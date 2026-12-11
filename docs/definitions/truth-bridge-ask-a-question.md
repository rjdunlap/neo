# Truth Bridge, level 6: Ask a question (definition)

**Status:** defined 2026-12-10 (READY line 4900, docs only, branch `agy/docs-truth-bridge-6`, [PR #3148](https://github.com/rjdunlap/neo/pull/3148); built 2026-12-10 on `claude/truth-bridge-ask-a-question`, [PR #3156](https://github.com/rjdunlap/neo/pull/3156), [game](../games/truth-bridge.md); its 113 lines sit under a `bridgeask.*` prefix, and Help never names *All speak straight?*, so 6 of the 9 question-hint lines are used; the `bridgeask` lines were rendered as clips 2026-12-10, PR #3165) from the [levels 1–4 definition](truth-bridge.md#build-batches)’s later proposal “a question the player asks the islanders”.

*Game `truth-bridge` · `grownup` band only (`LEVELS.grownup = { min: 1, max: 6 }`; `school` stays `1–2`) · Lantern Lake, Puzzle Peaks, `logic`, `upright: true`, `touchDemo: true`. Levels 1–5 stay unchanged; this packet names only what level 6 adds or changes, and [the levels 1–4 definition](truth-bridge.md) holds everywhere it is silent.*

## What you do

Three islanders (**Bear**, **Cat** and **Duck** in seeded seat order) wait at the bridge. Every islander speaks straight or plays Topsy (saying the opposite of what is so; no `Either` speaker appears here). Each says one opening sentence, just as in levels 2–3, **but two different markings still fit all three sentences**.

To settle which of the two ways is true before marking who is who, each board plays in two phases:

1. **Ask one question.** Three short yes/no question buttons sit above the board (**Others same kind?**, **Just one Straight?**, **All speak straight?**). Tap a question and tap an islander, then tap **Ask**.
   - If that islander would give **the same answer in both remaining worlds**, the question does not split them: the turn is **not** spent, a gentle boing plays, one miss is counted per distinct uninformative `(question, seat)` pair, and the status explains which reply that islander would give either way.
   - If the two worlds give **different answers**, the islander replies **“Yes.”** or **“No.”**, the asked question and answer stay pinned in the upper bar so nothing has to be held in memory, and the board moves to marking.
2. **Mark who is who and cross.** Tap each islander to mark **Straight** or **Topsy**, then tap **Cross**. Every opening sentence and the islander’s answer must all fit the marks before they walk across together.

The learning is **informativeness and parity under truth/opposite speakers**: telling a question whose answer stays identical across two candidate worlds (because either the fact matches both or a flipped speaker reverses a flipped fact) from a question+speaker pair whose `"Yes."` vs `"No."` answer splits the two worlds cleanly.

## Identity, band and placement

- **Bands:** `bands: ['school', 'grownup']` unchanged; `LEVELS` becomes `{ school: { min: 1, max: 2 }, grownup: { min: 1, max: 6 } }`. Level 6 is `grownup` only (`school` keeps direct deduction at levels 1–2).
- **`describeLevel(6)`:** `'Ask a question: two ways fit what they say; ask one islander one question, then mark who is who'`.
- **Home and saves:** stays on Lantern Lake (`src/content/lands.ts`); no new save field, no new land tile, no couch entry.

## Closed question menu and pool `'question'` (`logic.ts`)

Add three symmetric yes/no questions (`QUESTIONS`) over the existing two-kind truth predicates in `logic.ts` (reusing the exact concepts of `pair.same`, `count.1` and `all3.straight`—zero new truth concepts):

| ID | Button label | Full spoken / hint question | True (`isSo`) for `kinds` and `seat` |
| --- | --- | --- | --- |
| `'others-same'` | `Others\nsame kind?` | “Are the other two the same kind?” | `others[0] === others[1]` (where `others = kinds.filter((_, i) => i !== seat)`) |
| `'one-straight'` | `Just one\nStraight?` | “Does exactly one of you speak straight?” | `kinds.filter((k) => k === 'straight').length === 1` |
| `'all-straight'` | `All speak\nstraight?` | “Do all three of you speak straight?” | `kinds.every((k) => k === 'straight')` |

- **Answer rule:** when islander `seat` is asked question `q` in world `kinds`, their reply (`true` = `"Yes."`, `false` = `"No."`) is:
  `reply(q, seat, kinds) = q.isSo(kinds, seat) === (kinds[seat] === 'straight')`.
- **Why these three questions:**
  - Checking all 35 three-question subsets of symmetric bridge predicates across the `729` three-seat `TWO_KINDS` patterns with `solutions(p).length === 2` showed this menu solves **all `729 / 729`** two-solution boards, while leaving **every board (`729 / 729`) with 3–7 uninformative `(question, seat)` traps** (never 9/9 trivially right).
  - None of the three buttons needs dynamic islander names, so the labels are fixed (`2` short lines each, fitting both upright `204 × 104` and sideways `150 × 80` buttons).
- **Pool `'question'` (`POOL_IDS[6] = 'question'`, `roundPools(6) = ['question']`):**
  - Start from all `3,375` three-seat `TWO_KINDS` patterns (`patterns(3, false, false)`).
  - Keep patterns with **exactly two** fitting solutions (`solutions(p).length === 2` — `729` patterns) where **every** informative `(q, seat)` choice (`reply(q, seat, solA) !== reply(q, seat, solB)`) reduces Phase 2 to a single unique solution by **direct propagation alone (`suppositionCount === 0`)** for both `"Yes."` and `"No."`.
  - **Exact pool size: `411` boards** (`294` where two seats settle before asking and one flips, `117` where one seat settles before asking and two flip).
  - On those `411` boards, every board has **`4` to `6` informative `(question, seat)` pairs** (and `3` to `5` uninformative trap pairs); `'others-same'` is informative on `294` boards, `'one-straight'` on `411`, and `'all-straight'` on `411`.
  - **Why filter to Phase-2 `suppositionCount === 0`:** every single board × informative `(q, seat)` × `2` true worlds × `7` non-complete partial mark states (`5,754`+ walks) solves cleanly by direct propagation (`0` hint failures, and zero new supposition voice templates needed for a question constraint).
- **Board draw (`boardFor('question', rng, avoid)`):** picks a pattern from `pool('question')`, picks cast seating as usual, and chooses `solution = sols[rng.int(0, 1)]` with `rng.int(0, 1)` so either candidate world is equally likely to hold. Set `ask: true` on `Board`.

## Phase 1 and Phase 2 rules, misses and Help

### Phase 1: Ask one question (`asked === null`)

- **Selecting:**
  - Upper buttons (`planks` layout boxes) select `selectedQuestion: QuestionId | null` (`sfx.pop(7)` / `sfx.pop(3)` if deselected).
  - Islander plates (`seats` layout boxes) show `'Tap to ask'` (`'Ask'` sideways) and select `selectedAsker: number | null` (`critter.poke()` + `sfx.pop(7)` / `sfx.pop(3)`).
  - Bottom-right action button reads `'Ask'`.
- **Tapping `Ask`:**
  1. No question selected → free message `'Choose a question first.'` (`bridge.blank.question`).
  2. No islander selected → free message `'Choose who to ask first.'` (`bridge.blank.asker`).
  3. Uninformative `(q, seat)` (`reply(q, seat, solA) === reply(q, seat, solB)`):
     - Does **not** spend the question (`asked` stays `null`).
     - `countsAsMiss(this.rejected, this.at, ...)` keyed as `q:${q}:${seat}` counts **1 miss per distinct uninformative `(question, seat)` pair** (re-asking the same pair replays the explanation free).
     - Plays `sfx.boing()` (on first miss), sets status `'Both ways still fit. <Name> would say “<Yes|No>” either way.'`, speaks `bridge.qmiss.<name>.<yes|no>`, and on every second counted miss triggers `showHint()`.
  4. Informative `(q, seat)` (`reply(q, seat, solA) !== reply(q, seat, solB)`):
     - Computes `answer = reply(q, seat, board.solution.kinds)`.
     - Sets `asked = { q, seat, answer }`, plays `sfx.marimba(4)`, clears `wrong`/`hint`, updates status to `'<Name> answered “<Yes|No>.” Now mark who is who.'`, speaks `bridge.reply.<yes|no>`, and enters Phase 2.
- **Help in Phase 1 (`questionHintFor(board)`):**
  - Searches `QUESTIONS` in order `['others-same', 'one-straight', 'all-straight']` (preferring `'others-same'` on the `294` boards where it splits, so Help does not always suggest the same button) and seats `0..2` for the first informative `(q, seat)` pair.
  - Counts once (`hintedAt` key `q`), highlights **both** the suggested question button and the suggested islander in `swatch.yellow`, sets status `'Ask <Name>: “<Full question>”'`, and speaks `bridge.qhint.<name>.<qId>`.

### Phase 2: Mark who is who (`asked !== null`)

- **Display:**
  - The upper row keeps the asked question button highlighted with `✓ <label> → Yes` / `No` (and dims the other two buttons; tapping them is a no-op once asked).
  - Islander plates switch to standard `TWO_KINDS` cycling (`null → Straight → Topsy → null`), and the bottom-right button reads `'Cross'`.
- **`check(board, marks, plank, asked)`:**
  1. First blank islander → `{ kind: 'blank', seat }` (free).
  2. First opening sentence that does not fit `marks` → `{ kind: 'wrong', speaker }` (same `missLine` and miss counting as levels 1–3).
  3. If all three opening sentences fit `marks`, check the asked question constraint: if `reply(asked.q, asked.seat, marks) !== asked.answer`, return `{ kind: 'wrong-answer', speaker: asked.seat }`.
     - **Why this check is mandatory:** the *other* candidate solution `solB` satisfies all three opening sentences, so only the question answer rules it out.
     - **Accounting & feedback:** counts 1 miss per distinct wrong complete marking (keyed with `marks`), plays `sfx.boing()`, highlights `asked.seat` in `swatch.coral`, displays `'<Name> is marked <Kind> and answered “<Yes|No>.” With these marks, <Name> would say “<No|Yes>.”'`, speaks `bridge.amiss.<name>.<kind>.<yes|no>`, and triggers `showHint()` on every second counted miss.
  4. Otherwise `{ kind: 'cross' }` → standard crossing animation and sticker finish.
- **Help in Phase 2 (`hintFor(board, marks, null, asked)`):**
  - Keeps marks matching `board.solution.kinds`, adds the answered question as a 4th constraint in `fittingAnswers`, and runs `propagate`.
  - If the 4th constraint (`i === 3`) is the step that settles `seat`, returns `{ speaker: asked.seat, isQ: true, seat, kind }`, highlights the asked question button and the target islander in `swatch.yellow`, displays `'<Asker> answered “<Yes|No>.” That settles <Target>: <Kind>.'`, and speaks `bridge.ahint.<asker>.<qId>.<yes|no>.<target>.<kind>`.
- **Ghost finger (`autotouch`):**
  - In Phase 1 (`board.ask && !this.asked`): uses `questionHintFor(board)` to tap the helpful question button if not selected, else the helpful islander if not selected, else `Ask`.
  - In Phase 2: uses `hintFor(board, marks, null, asked)` to tap the next islander until marked, then taps `Cross`.

## Layout, voice lines and how-to card

- **Layout (`layout.ts`, `upright.test.ts`):** level 6 reuses `[3, true]` (`bridgeLayout(view, 3, true)`), giving three `204 × 104` upper buttons upright (`>= 100` logical units on every upright view, clear of `shortPhone`’s caption bubble) and `150 × 80` sideways (`>= 64` for `grownup`). Keep `fontSize = layout.rows ? 20 : 25` with `wordWrap = true` (`wordWrapWidth = box.w - 14`) on the 3 question buttons so two-line labels fit cleanly.
- **Voice (`voice.ts`, `spoken.ts`, `spoken-lines.ts`):**
  - **Static (`32` keys):** `bridge.start.question` (`1`), `bridge.blank.question` (`1`), `bridge.blank.asker` (`1`), `bridge.reply.yes|no` (`2`), `bridge.qmiss.<name>.<yes|no>` (`6`), `bridge.qhint.<name>.<qId>` (`9`), `bridge.amiss.<name>.<kind>.<yes|no>` (`12`).
  - **Computed (`84` keys):** `spokenLines()` enumerates `POOL_IDS` including `'question'` (for all `411` boards × informative `(q, seat)` × `2` worlds × `7` partial states × `6` cast permutations), generating exact `bridge.ahint.*` entries (`84` unique keys verified by enumeration; opening sentences and sentence-based hints/misses overlap existing `VOICE` keys). Run `npm run game-docs` to regenerate `spoken-lines.ts` and render Kokoro clips.
- **How-to card (`howto.ts`):**
  - `goal` unchanged (`115` chars).
  - Keep `steps[0]` (`'Read each speech bubble. Tap a bubble to hear it again.'`), scope `steps` from level 5 (`{ from: 5, to: 5, ... }`), and add for `{ from: 6 }`:
    - `'Two ways still fit what they say. Tap a question and tap an islander, then tap Ask.'` (`85` chars)
    - `'Pick a question whose Yes or No answer would differ between the two ways. An answer stays pinned above.'` (`105` chars)
    - `'Tap an islander to mark Straight or Topsy, just as before.'` (`58` chars)
  - Scope `finish` (`{ to: 4, ... }`, `{ from: 5, to: 5, ... }`) and add `{ from: 6, text: 'Ask one question that settles the split, mark every islander, then tap Cross.' }` (`77` chars).
  - Scope `note` (`{ from: 3, to: 5, ... }`) and add `{ from: 6, text: 'A question that gets the same answer both ways does not spend your turn. Help shows what to ask or mark next.' }` (`112` chars).
  - Total at level 6: **`703` characters** (`<= 840` `MAX_CARD_CHARS`), `4` steps, and zero forbidden words (`level|levels|later|earlier|higher`).

## Build slice

**`truth-bridge 5`, level 6 *Ask a question* (`grownup` only; new two-phase interaction on an existing game)** — unblocked, ready to queue:

- **Changes:** `src/games/truth-bridge/logic.ts` (`QUESTIONS`, `reply`, `'question'` pool, `questionHintFor`, `wrong-answer` in `check`, `asked` constraint in `hintFor`, `LEVELS.grownup.max = 6`, `describeLevel(6)`), `game.ts` (Phase 1 question/asker selection, `Ask` button, `qmiss`/`wrong-answer` handling, pinned Q&A display in Phase 2, `autotouch` for Phase 1–2), `howto.ts`, `voice.ts`, `spoken.ts`, `spoken-lines.ts` (`npm run game-docs`), Kokoro clips for the `116` new `VOICE` keys, `logic.test.ts` (pool count `411`, `4–6` informative pairs per board, `0` failed hint walks across partial states, `wrong-answer` verdict), `docs/games/truth-bridge.md` (`npm run game-docs`), and definition build status.
- **Checks (new interaction on an existing game, voice assets changed):** `npm run typecheck`; `npx vitest run src/games/truth-bridge src/games/registry.test.ts src/content/howto.test.ts src/content/game-docs.test.ts src/audio/voice-clips.test.ts`; filtered `BROWSER_SUITE=truthbridge` extended to level 6 (uninformative question counting a miss without spending turn, informative question entering Phase 2, wrong `solB` cross triggering `wrong-answer`, Help in Phase 1 & 2, rotate, finish with one sticker); `BROWSER_SUITE=fingerdemo FINGER_ONLY=truth-bridge FINGER_BAND=grownup FINGER_LEVELS=6`; one `390 × 844` upright phone screenshot of level 6 showing the three question buttons; `npm run build`.

## Source check

- [Knights and Knaves (Wikipedia)](https://en.wikipedia.org/wiki/Knights_and_Knaves) and Smullyan’s *What Is the Name of This Book?* (1978) single-question puzzles, checked via `search_web` on 2026-12-10: classic knights-and-knaves single-question problems hinge on crafting or choosing a question whose yes/no reply differs between the two candidate worlds rather than cancelling out under truth-teller vs liar parity.
- All pool counts (`729` two-solution boards, `411` zero-supposition Phase-2 boards, `4–6` informative pairs per board, `0` failed hint walks, `84` `bridge.ahint.*` keys) and the `703`-character how-to card total were enumerated directly against `src/games/truth-bridge/logic.ts` in this session and will be re-derived by `logic.test.ts` and `howto.test.ts`.
