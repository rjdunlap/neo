# Truth Bridge, level 5: Either way (definition)

**Built:** level 5 (PR #2980); nothing further to build here except the voice pass (READY line 3059). Deviation: level 5's voice lines use the unrendered `eitherway.*` prefix (start, miss.one-each, s.*, miss.*, hint.*) because `bridge` is a rendered clip prefix and cloud sessions cannot render Kokoro clips; sentences whose text already has a clip still play it (clips are found by text).

**Status:** defined 2026-12-08 (READY line 2999, docs only, branch `agy/docs-truth-bridge-normals`, [PR #2976](https://github.com/rjdunlap/neo/pull/2976)) from the [levels 1–4 definition](truth-bridge.md#build-batches)’s later proposal “islanders who sometimes speak straight and sometimes do not (Smullyan’s ‘normals’)”.

*Game `truth-bridge` · `grownup` band only (`LEVELS.grownup = { min: 1, max: 5 }`; `school` stays `1–2`) · Lantern Lake, Puzzle Peaks, `logic`, `upright: true`, `touchDemo: true`. Levels 1–4 stay unchanged; this packet names only what level 5 adds or changes, and [the levels 1–4 definition](truth-bridge.md) holds everywhere it is silent.*

## What you do

On Lantern Night, one islander speaks straight, one plays Topsy (saying the opposite of what is so), and one **goes either way** (**Either**, corresponding to Smullyan’s *normal*): anything an Either islander says can be true or false, so their sentence never rules out anything on its own.

Three islanders (**Bear**, **Cat** and **Duck** in seeded seat order) wait at the bridge and each says one sentence. Tap an islander to cycle blank → **Straight** → **Topsy** → **Either** → blank, then tap **Cross**. When one is marked Straight, one Topsy and one Either and every sentence fits its speaker, they walk across together.

The learning is three-valued consistency under an unconstrained speaker: using the one-of-each rule and the two committed speakers (Straight and Topsy) to pin down who goes either way even though an Either speaker’s own words can be either true or false.

## Why Either and why one of each

- **Name (`Either`).** Calling the third kind *Normal* risks confusing grown-up players with *Straight* (“ordinary / telling the truth”). **Either** (“goes either way”) matches the festival pairing with **Straight** and **Topsy**, never blames anyone, and is six letters wide—shorter than `Straight`, so it fits the sideways mark plate (`118` units wide) without touching the lantern.
- **One of each (`ONE_EACH`, 6 permutations).** Enumerating all $3^3 = 27$ unrestricted markings (`{straight, topsy, either}³`) with `is`, `not` and `count` yields **0** unique-solution boards that contain all three kinds, because `[Either, Either, Either]` fits every possible sentence (`fits` is always `true` for an `Either` speaker). Even restricting to “at most one Either” or “exactly one Either” yields 0 unique boards with `is + not` and only 28 or 42 boards with `is + mine` (all needing suppositions). Using Smullyan’s classic **one of each** rule (one Straight, one Topsy, one Either) gives one crisp sentence on screen and a rich, uniquely solvable pool.

## Identity, band and placement

- **Bands:** `bands: ['school', 'grownup']` unchanged; `LEVELS` becomes `{ school: { min: 1, max: 2 }, grownup: { min: 1, max: 5 } }`. Level 5 is `grownup` only (`school` keeps direct two-kind deduction at levels 1–2).
- **`describeLevel(5)`:** `'Either way: one speaks straight, one is Topsy, and one goes either way; mark who is who'`.
- **Home and saves:** stays on Lantern Lake (`src/content/lands.ts`); no new save field, no new land tile, no couch entry.

## Closed sentence list and fit rule (`logic.ts`)

Extend `Kind` to `'straight' | 'topsy' | 'either'` (`KINDS = ['straight', 'topsy', 'either'] as const`; keep `TWO_KINDS = ['straight', 'topsy'] as const` for levels 1–4) and `kindWord`: `'Straight' | 'Topsy' | 'Either'`.

**Fit rule:**
- If `kinds[seat] === 'either'`, `fits(s, seat, kinds, plank)` returns `true` (an Either speaker’s words always fit, whether true or false).
- Otherwise, `fits` returns `isSo(s, seat, kinds, plank) === (kinds[seat] === 'straight')` as before.

**Sentences for pool `'either'` (15 per seat; 21 distinct named codes across `bear`, `cat`, `duck`):**

| Kind | Sentence (as shown and spoken) | Code | True when |
| --- | --- | --- | --- |
| About one other (6 per seat) | “X speaks straight.” / “X is Topsy.” / “X goes either way.” | `is.<name>.<kind>` | `kinds[x] === kind` |
| Not about one other (6 per seat) | “X doesn’t speak straight.” / “X isn’t Topsy.” / “X doesn’t go either way.” | `not.<name>.<kind>` | `kinds[x] !== kind` |
| About self (3 per seat) | “I speak straight.” / “I am Topsy.” / “I go either way.” | `self.<kind>` | `kinds[seat] === kind` |

**Why `mine`, `pair`, `all`, `some` and `count` stay out of pool `'either'`:** under one-of-each, all three speakers have distinct kinds, so `mine` (“not my kind”), `pair` (“different kinds”), `all` (always false), `some` (always true for Topsy/Either) and `count` (“one straight”) carry no board-specific information about who is who. Meanwhile `self` becomes genuine and non-degenerate specifically when `Either` exists: “I am Topsy.” can only be spoken by `Either` (Smullyan’s classic trap), “I speak straight.” rules out `Topsy`, and “I go either way.” rules out `Straight`.

**Bubble line wrapping:** every one of the 21 distinct named sentences wraps in **at most 3 lines** upright (`perLine = 13` at `3` seats) and **at most 2 lines** sideways (`perLine = 15`), verified by script (`Cat doesn’t speak straight.` and `Duck doesn’t go either way.` are 28 characters, wrapping cleanly in 3 lines upright and 2 lines sideways).

## Solver, pool `'either'` and exact counts

- **Allowed markings:** `ONE_EACH` is the `6` permutations of `['straight', 'topsy', 'either']`.
- **`solutions(pattern, markings)`:** for pool `'either'`, filters `ONE_EACH` (levels 1–4 keep `TWO_KINDS` markings).
- **`solve(pattern, domains)`:** uses the existing `propagate` + `suppose` loop initialized with `domains = [['straight', 'topsy', 'either'], ...]` and `fitting` filtered over `ONE_EACH`. Because `ONE_EACH` only contains distinct-kind triples, `settle` automatically propagates one-of-each exclusions once any seat narrows to a single kind.
- **Pool `'either'` (`roundPools(5) = ['either']`):** every pattern over the 15 sentences per seat (`15³ = 3,375` patterns) that has **a unique solution in `ONE_EACH`** and **`suppositionCount === 0`**.
  - Total patterns: `3,375`
  - Unique-solution patterns: **`1,182`** (`1,086` with `suppositions === 0`, `96` with `suppositions === 1`, `0` with `suppositions >= 2`)
  - Flat boards among the `1,086`: **`0`** (every board requires reading the group together)
  - **Pool `'either'` size: `1,086` boards**, one board per round, sampled with `ctx.rng` and never repeating `lastBoard['either']`.
- **Why exclude the `96` `suppositions === 1` boards:** with three possible kinds per seat, ruling out one kind by contradiction leaves `remaining.length === 2` rather than a settled single kind (`remaining.length === 1`), so `hintFor` cannot yet point to a single mark to tap without introducing a multi-step elimination hint or a “not X” state. Filtering pool `'either'` to `suppositionCount === 0` guarantees every step from all `4³ = 64` partial mark states (`[null, 'straight', 'topsy', 'either']³`) solves cleanly by direct propagation (`0` suppositions needed from any partial marking, `0` failures across all `1,086 × 64 = 69,504` hint walks).

## Marking, `check()`, misses, Help and lantern art

- **Cycling marks:** `cycle(mark, availableKinds)` defaults to `TWO_KINDS` (`null → straight → topsy → null`) so levels 1–4 and their tests stay unchanged; level 5 passes `KINDS` (`null → straight → topsy → either → null`).
- **Lantern icon (`common.ts`):** `lantern(g, x, y, s, kindOrUpside, lit)` renders upright for `'straight'`, upside down (`d = -1`) for `'topsy'`, and tilted sideways (`90°` on its side, centred on `(x, y)`) for `'either'`, so all three kinds remain distinguishable by silhouette and word alone, never colour. At scale `0.7` on the plate (`44 × 0.7 = 30.8` units long), the sideways lantern fits cleanly inside both upright (`224 × 88`) and sideways (`118 × 54`) mark plates.
- **Rule banner (`game.ts`):** `'One speaks straight, one is Topsy, and one goes either way.'`
- **One-answer check (`check(board, marks, plank)`):**
  1. First blank islander → `{ kind: 'blank', seat }` (free; `'Mark <Name> first.'`).
  2. If `board.oneEach` (pool `'either'`) and `new Set(marks).size < 3` → `{ kind: 'need-one-each' }`.
     - **Why this check is mandatory:** if all three islanders were marked `Either`, `fits` would return `true` for every sentence and `speaker` would be `-1`.
     - **Accounting:** counts one miss per distinct wrong complete marking (`countsAsMiss(this.rejected, this.at, this.marks, this.plank)`), plays `sfx.boing()`, displays `'One speaks straight, one is Topsy, and one goes either way.'`, speaks `'bridge.miss.oneEach'`, and on every second counted miss triggers `showHint()`.
  3. Otherwise, all three kinds appear once each; find the first speaker whose sentence does not fit (`!fits(s, seat, marks)`). Because the board has a unique solution in `ONE_EACH`, such a speaker always exists and is marked `'straight'` or `'topsy'` (never `'either'`). Count one miss per distinct wrong complete answer, explain via `missLine(board, speaker, marked)`, and trigger `showHint()` on every second counted miss.
- **Help (`hintFor` & `autotouch`):** `hintFor` keeps only marks matching `board.solution.kinds[seat]` and runs `solve` over `ONE_EACH`; every partial state settles in at most 3 steps. `autotouch()` taps `this.seats[next.seat].node` repeatedly until `marks[next.seat] === next.kind` (cycling through `Straight → Topsy → Either`), then taps **Cross**.

## Layout, voice lines and how-to card

- **Layout (`layout.ts`, `upright.test.ts`):** level 5 uses `[3, false]` (three seats, no planks). Every target is already `>= 100` logical units on every upright and sideways view. Extend `upright.test.ts` to check `wrapCount <= BUBBLE_LINES` across all sentence lines in `VOICE` (levels 1–5).
- **Voice (`voice.ts`, `spoken.ts`, `spoken-lines.ts`):**
  - Add static lines to `VOICE`:
    - `'bridge.start.either': ['One speaks straight, one is Topsy, and one goes either way. Mark who is who, then cross.']`
    - `'bridge.miss.oneEach': ['One speaks straight, one is Topsy, and one goes either way.']`
  - Update `explainHint` in `spoken.ts` for `'either'`: ``${name} goes either way`` (alongside `'speaks straight'` and `'is Topsy'`).
  - `spokenLines()` includes `'either'` in `POOL_IDS`: enumerating pool `'either'` produces `21` sentence lines, `69` miss lines and `366` hint lines (`456` keys, overlapping with existing `is.*.straight` and `is.*.topsy` sentence keys), written into `spoken-lines.ts` by `npm run game-docs` and rendered with Kokoro clips at build time.
- **How-to card (`howto.ts`):**
  - `goal`: `'Work out each islander’s kind from what they say. Straight speaks straight; Topsy says the opposite of what is so.'` (true at every level `1–5`).
  - Scope `steps[1]` (`{ to: 4, ... }`) and add `{ from: 5, text: 'Tap an islander to cycle Straight, Topsy, Either and clear. One speaks straight, one is Topsy, and one goes either way.' }` and `{ from: 5, text: 'An Either islander’s words can be so or not so. Use Straight and Topsy first, then settle the last mark.' }`.
  - Scope `finish` (`{ to: 4, ... }`, `{ from: 5, text: 'Mark one Straight, one Topsy and one Either, then tap Cross. If every sentence fits, they all walk over the bridge.' }`).
  - Scope `note` (`{ to: 2, ... }` with the school note, `{ from: 3, text: 'Marks are free to change. A wrong crossing shows the first sentence that does not fit; Help shows what settles next.' }`).
  - Checked at `710` characters at level 5 (`<= 840`) and `782` at level 1 (`<= 840`), with zero forbidden level-reference words.

## Build slice

**`truth-bridge 4`, level 5 *Either way* (`grownup` only; new interaction / third mark on an existing game)** — **built (PR #2980)**:

- **Changes:** `src/games/truth-bridge/logic.ts` (`Kind`, `KINDS`, `TWO_KINDS`, `ONE_EACH`, `not` and `self` sentences, `'either'` pool, `need-one-each` verdict, `cycle(mark, kinds)`, `LEVELS.grownup.max = 5`, `describeLevel(5)`), `common.ts` (`lantern` sideways orientation for `'either'`), `game.ts` (`RULE_EITHER`, `bridge.start.either`, `need-one-each` handling, `cycle` with `KINDS` when `board.oneEach`), `howto.ts`, `voice.ts`, `spoken.ts`, `spoken-lines.ts` (`npm run game-docs`), Kokoro clips for the new `VOICE` keys, `logic.test.ts` (pool counts `1,182` unique / `1,086` zero-supposition / `0` flat, `need-one-each` checks including `[Either, Either, Either]`, `64`-state hint walks, `cycle`), `upright.test.ts` (bubble wrap across all 5 levels), `docs/games/truth-bridge.md` (`npm run game-docs`), `docs/definitions/truth-bridge-normals.md` and `truth-bridge.md` build status.
- **Checks (new interaction on an existing game, voice assets changed):** `npm run typecheck`; `npx vitest run src/games/truth-bridge src/games/registry.test.ts src/content/howto.test.ts src/content/game-docs.test.ts src/audio/voice-clips.test.ts`; filtered `BROWSER_SUITE=truthbridge` extended to level 5 (wrong duplicate marking triggering `need-one-each`, wrong one-of-each marking, Help, rotate, finish with one sticker); `BROWSER_SUITE=fingerdemo FINGER_ONLY=truth-bridge FINGER_BAND=grownup FINGER_LEVELS=5`; one `390 × 844` upright phone screenshot of level 5 showing the `Either` plate and sideways lantern; `npm run build`.

## Source check

- [Knights and Knaves (Wikipedia)](https://en.wikipedia.org/wiki/Knights_and_Knaves), via `search_web` summary on 2026-12-08: Raymond Smullyan’s *What Is the Name of This Book?* (1978) introduces **normals** alongside knights (who always tell the truth) and knaves (who always lie)—inhabitants who can tell the truth or lie arbitrarily, commonly posed with three inhabitants (one knight, one knave, and one normal) and statements such as “I am normal.”
- All pool counts (`3,375` patterns, `1,182` unique solutions, `1,086` zero-supposition boards, `96` one-supposition boards, `0` flat boards, `69,504` hint walks with `0` failures, `456` spoken entries, `<= 3`-line bubble wrapping, `710`-character how-to card) were enumerated by script during this session and will be re-derived by `logic.test.ts` and `upright.test.ts`.
