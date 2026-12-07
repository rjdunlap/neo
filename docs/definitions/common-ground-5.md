# Common Ground, level 5: Guess or ask (definition)

**Built:** 2026-12-05 (PR #2833) in `src/games/common-ground/` (`logic.ts`, `round5.ts`, `art.ts`, `voice.ts`, `howto.ts`, `game.ts`, `logic5.test.ts`, `play5.test.ts`), from [Common Ground 3's later cases](common-ground-3.md#open-decisions) and the [social-emotional study](../deep-dives/subjects/social-emotional.md#common-ground-first-older-family-case) (deeper session 2: separate a character's assumption from a confirmed requirement). Levels 1–4 are unchanged and every new rule sits beside theirs in `src/games/common-ground/`.

**Fun action and purpose:** three friends share level 4's 3 × 3 room, and three statement cards sit above the empty floor. Some cards are a friend's real need, and one or two are another friend's *guess* about what someone wants. Before placing anything on the floor, she listens to each card and sorts it as **Real need** or **Ask first**. Asking a friend reveals what they actually need (and lifts the guessed extra rule), then the tray unlocks so she arranges the easel, drums and reading chair on the floor and presses *Visit*. The learning purpose is **checking an assumption before acting on it**: tell a friend's own stated requirement from another friend's guess, notice that asking is always safe, and avoid treating an unchecked guess as a rule.

## Overlap

Checked against `origin/main` at `91e220ad3`. Level 1–4's overlap tables stand.

| Game / mode | What it already owns | Why this is different |
| --- | --- | --- |
| Common Ground 1–4 | Designing for stated requests, revising one changed request, and balancing needs vs competing wishes | Levels 1–4 start with true stated rules. Here one or two statements are unconfirmed guesses that must be asked before placing |
| Playdate Workshop 1–6 | Shared craft materials, turns and repair | Craft sequencing and repairs, not sorting assumptions from spatial requirements |
| Story Steps 14 & 18 | Hearing two accounts and enacting a porch story ending | Story enactment rather than checking claims before arranging a room |
| Feelings Faces / Forecast Detective | Expressive choice / inferring weather rules from clue flaps | Emotional cues or deductive elimination, not distinguishing a social guess from a confirmed requirement |

## The model (`logic.ts`)

Level 5 adds a pure Phase 1 state beside the level-4 exports and reuses level 4's 3 × 3 floor (`CELLS4 = 9`, cells `0 1 2 / 3 4 5 / 6 7 8`, `DOOR4 = 6`, window row `0–2`, `PIECES4 = ['drawing', 'drums', 'reading']`, `place4`, `lift4`, `walkway`, `ACCEPTED4`) for Phase 2. Nothing is compared in pixels.

### Phase 1: Guess or ask (before placing)

- **Three cards, one per resident role (`drawing`, `drums`, `reading`):** presented in `visit.order` (from `pickVisit4`), with the three friends `visit.friends`.
- **Assumptions (`guesses: Record<Piece4, boolean>`):** `pickGuesses5(rng)` selects one of the **6** non-empty proper subsets of `PIECES4` (`2³ − 2 = 6`: three with 1 assumption and three with 2 assumptions), so every round has at least one confirmed requirement and at least one assumption, and a player cannot predict how many guesses are present without checking each card.
- **Guesser cast (`guesser: Record<Piece4, Friend>`):** for each role where `guesses[piece]` is true, a seeded other friend (distinct from `visit.friends[piece]`) voices the guess about that piece.
- **What each assumption claims vs the confirmed truth (concrete on the 3 × 3 floor):**
  - `drawing` assumption: a friend guesses the easel **cannot go in the middle of the window** (cell `1`). Asking the drawer confirms any cell by the window (`0–2`) works.
  - `drums` assumption: a friend guesses the drums **must stay by the door** (cell `6`, which blocks the walkway). Asking the drummer confirms they only need **not to be right beside the drawing**.
  - `reading` assumption: a friend guesses the reading chair **must stay away from the window** (`0–2`). Asking the reader confirms by the window is fine; they only need **not to be right beside the drums**.
- **State (`State5`):** `guesses`, `guesser`, `resolved: Record<Piece4, boolean>` (all `false` initially), and `selected: Piece4` (initially `visit.order[0]`). `allResolved(s)` is true when all three roles are `true` in `resolved`.
- **Actions:**
  - `chooseNeed(s, piece)` (**Real need**): if `resolved[piece]`, no-op (`'already-resolved'`). If `!guesses[piece]`, marks `resolved[piece] = true`, advances `selected` to the next unresolved role in `visit.order`, and returns `{ ok: true, outcome: 'confirmed' }`. If `guesses[piece]`, leaves `resolved[piece]` false and returns `{ ok: false, outcome: 'was-guess' }` (1 miss).
  - `chooseAsk(s, piece)` (**Ask first**): if `resolved[piece]`, no-op (`'already-resolved'`). If `guesses[piece]`, reveals the real friend's confirmed requirement, marks `resolved[piece] = true`, advances `selected` to the next unresolved role, and returns `{ ok: true, outcome: 'revealed' }`. If `!guesses[piece]`, returns `{ ok: true, outcome: 'already-sure' }` with **0 misses** (`misses = 0` — asking a friend is always a free experiment per the study), leaving `resolved[piece]` false so she still classifies that card with *Real need*.

### Phase 2: Arrange the floor (level 4's 3 × 3 room)

Once `allResolved(s)` is true, Phase 2 begins on level 4's floor with the three confirmed needs and the walkway (no competing wishes, so there is no `'clash'` verdict and no *Try another* / *Keep this plan* split):

- **Needs (all kept to be accepted):** (1) `drawing` in top row `0–2`; (2) `drums` not orthogonally beside `drawing`; (3) `reading` not orthogonally beside `drums`; (4) `walkway(room) !== null` (doorway `6` free and empty path to `0–2`).
- **`check5(room)`:** `'unplaced'`, then `'ok'`, or the first unmet need in order `'window'`, `'beside'`, `'quiet'`, `'path'`. Over all 504 ordered placements of three pieces on 9 cells, `check5` returns `'ok'` for exactly the **33** arrangements in `ACCEPTED4` and the exact unmet need for the other 471 (including `'path'` for `[1, 3, 5]`).
- **`needsKept5(room)`:** identical to `needsKept4(room)` for live card ticks; `walkway(room)` draws the live stepping stones on the floor.
- **`hintAction5(s, room)`:**
  - In Phase 1 (`!allResolved(s)`): targets `s.selected` (if unresolved, else the first unresolved role in `order`) and returns `{ phase: 1, piece, action: s.guesses[piece] ? 'ask' : 'need' }`. At most 3 steps to reach Phase 2.
  - In Phase 2 (`allResolved(s)`): delegates to `hintAction4(room)` and returns `{ phase: 2, piece, cell }`. At most 3 moves to reach `'ok'`.

## Bands and level table

| Band | Level IDs | Order | Why |
| --- | --- | --- | --- |
| `school` | `1, 2, 3, 5` | `order: [1, 2, 3, 5]` | Level 5 is a school-top addition; level 4 (*Three residents*' 3-way wish clash) stays `grownup`-only |
| `grownup` | `3, 4, 5` | `3–5` | Grown-up players play *Guess or ask* after *Three residents* |

`LEVELS: BandLevels = { school: { min: 1, max: 5, order: [1, 2, 3, 5] }, grownup: { min: 3, max: 5 } }`. Existing saved levels and pins for 1–4 are preserved unchanged (`src/progress/difficulty.ts` already handles `order` and `landing`).

`describeLevel(5)`: `'Guess or ask: check which cards are guesses before arranging the room'`.

### First round

Three friends wait beside the empty 3 × 3 floor. The Drawer's card has a solid border (*"I need my easel by the window."*), the Drummer's card has a solid border (*"I need my drums not right next to the drawing."*), and the Reader's card has a dotted `?` thought-cloud showing the Drawer guessing (*"I think the reading chair must stay away from the window."*). She taps **Real need** on the first two cards (each gains a confirmed seal), then taps **Ask first** on the third card: the Reader smiles, clarifies *"No, by the window is fine! I only need my chair not right next to the drums"*, and the card updates to a solid confirmed card. The tray pieces brighten, she drags the easel to `0`, the drums to `8` and the reading chair to `2` (by the window!), presses *Visit*, and all three walk in along the stepping stones.

## Screen and controls

Reuses `roomLayout4(v)` in `src/games/common-ground/layout.ts` (`CARD4` 236 × 150 cards, 3 × 3 floor of 100–140 unit cells, `tray`, `visit`, `undo`, `wait`). Every interactive target stays at least 100 logical units in both portrait and landscape and clear of the pet (bottom-left) and Home/Help buttons.

- **Cards (`CARD4`, 236 × 150):**
  - Unresolved assumption cards show a dotted thought-cloud border, a `?` badge, the guesser's mini-portrait and a crossed/restricted picture of the guess (no middle window / drums at door / chair away from window).
  - Confirmed cards (from the start, or once asked) show a solid border, the resident's portrait and their true need picture (same clarity as level 4's need row, with no wish row).
  - The currently selected unresolved card carries a highlight outline (`swatch.yellow.line`). Tapping any card selects it (if unresolved) and replays its current line.
  - A small solid confirmation seal on the card header marks Phase-1 resolution, distinct from Phase 2's room-rule green tick (`tickArt`, hidden until Phase 2 so "confirmed rule" is never confused with "placed on the floor").
- **Phase 1 buttons:** `needBtn` (**Real need**, solid speech-bubble + checkmark icon on `swatch.green`, radius 56 / 112-unit diameter) at `l.undo`, and `askBtn` (**Ask first**, `?` thought-cloud + ear/friend icon on `swatch.orange`, radius 56) at `l.visit`, 150 units apart. No reading is required; pictures and speech carry both actions.
- **Tray in Phase 1:** the three pieces sit in `l.tray` dimmed (`alpha = 0.45`). Dragging or tapping one during Phase 1 bounces gently back to the tray (0 misses) and speaks the reminder to check guesses first.
- **Phase 2 transition:** when `allResolved(s)` becomes true, `needBtn` and `askBtn` hide, `Visit` (`l.visit`) appears (dimmed until all three pieces are placed), and the tray pieces brighten (`alpha = 1`).
- **Phase 2 & finish:** dragging, swapping, live `needsKept5` ticks and live stepping stones work as in level 4. When *Visit* sees `check5(room) === 'ok'`, the friends walk along the stepping stones to their spots and perform for a moment, then `ctx.finish({ misses, hints })` awards one sticker. Nothing is saved and no creation is kept.

## Accounting, help and finishing

- **Misses:** pressing **Real need** on an assumption card (`was-guess`, 1 miss) or pressing **Visit** in Phase 2 when `check5(room) !== 'ok'` (1 miss, naming `window`, `beside`, `quiet` or `path`).
- **Free actions (`misses = 0`):** pressing **Ask first** on a confirmed card (`already-sure`), tapping cards to replay or select, trying to move a tray piece in Phase 1, and dragging/swapping pieces on the floor in Phase 2.
- **Hints:** Help, or every second miss (`missEvery` in `src/progress/coach.ts`), calls `hintAction5`:
  - Up to 2 hints glow the target (Phase 1: target card + target button `needBtn` or `askBtn`; Phase 2: target piece + target cell).
  - On the 3rd hint in the round (`hints >= 3`), the pet carries out the step automatically (resolves the hinted card in Phase 1, or moves the hinted piece in Phase 2), so every round can finish alone; assisted completion records hints through `ctx.finish({ misses, hints })`.

## Speech (`voice.ts`)

`{name}` is her name. Every new line carries `{name}` so it stays on device speech until a `Better voice` pass; do not render voice clips in the build slice. Characters only state what they guess or need; no line shames a guess or blames a player.

| Moment | Line |
| --- | --- |
| Start (`ctx.instruct`) | "{name}, three friends share this room. Some cards are real needs and some are guesses. Check each card before we place!" |
| `drawing` assumption | "I guess the easel can not go in the middle of the window, {name}. Did anyone ask?" |
| `drums` assumption | "Maybe the drums have to stay by the door, {name}? I did not ask yet." |
| `reading` assumption | "I think the reading chair must stay away from the window, {name}. That is my guess." |
| `drawing` confirmed (initially or when asked) | "I just need my easel anywhere by the window, {name}, even the middle." |
| `drums` confirmed (initially or when asked) | "I only need my drums not right next to the drawing, {name}." |
| `reading` confirmed (initially or when asked) | "I only need my reading chair not right next to the drums, {name}. By the window is fine." |
| Ask on an already-sure card (`misses = 0`) | "I already told you for sure, {name}. Tap Real need for this one." |
| Real need on a guess (miss) | "Hold on, {name}, that was just a guess! Ask the friend first." |
| Tray touched during Phase 1 (`misses = 0`) | "Check which cards are guesses first, {name}, then we will place them." |
| Phase 1 complete | "Every rule is checked, {name}! Now drag each piece onto the floor." |
| Phase 2 misses (`window`, `beside`, `quiet`, `path`) | Reuse `common-ground.miss4.*` |
| Hint | Reuse `common-ground.hint` |
| Finish | "You checked every guess and made a room for all three friends, {name}." |

## Rule tests (`logic.test.ts`)

1. `pickGuesses5` produces all 6 proper non-empty subsets of `PIECES4` across seeds, always 1–2 guesses, and `guesser[p]` is always distinct from `visit.friends[p]`.
2. `chooseNeed` resolves confirmed cards and fails (`was-guess`) on guesses; `chooseAsk` resolves guesses (`revealed`) and returns `already-sure` without resolving or failing on confirmed cards; `allResolved` is true only after all three cards are resolved.
3. `check5` over all 504 ordered placements returns `'ok'` for the exact **33** arrangements in `ACCEPTED4` and the right unmet reason (`window`, `beside`, `quiet`, `path`) for the other 471; `[1, 3, 5]` returns `'path'` (no `'clash'`).
4. `hintAction5` reaches `allResolved` in at most 3 steps from any Phase-1 state and reaches `'ok'` in at most 3 moves from any Phase-2 state (never undoing a resolved card or a matched piece).
5. `LEVELS` is `school: { min: 1, max: 5, order: [1, 2, 3, 5] }` and `grownup: { min: 3, max: 5 }`; `stepLevel(3, 1, LEVELS.school) === 5` and `stepLevel(5, -1, LEVELS.school) === 3`; `describeLevel(5)` is present and levels 1–4 tests pass unchanged.

## Ghost finger, how-to card and registration

- **How-to card:** a `from: 5` card in `howto.ts`: three cards (some solid, some dotted `?`), tapping *Real need* on a real need and *Ask first* on a guess, then dragging the three pieces onto the floor with a clear path from the door and pressing *Visit*.
- **Ghost finger:** `autotouch()` at level 5 follows `hintAction5` through Phase 1 (`Ask first` on guesses, `Real need` on confirmed cards), then picks a plan from `ACCEPTED4`, drags all three pieces and taps *Visit*. A unit test runs 50 seeds and every one finishes with 0 misses. `fingerdemo` plays level 5 once.
- **Files:** `src/games/common-ground/` (`logic.ts`, `logic.test.ts`, `round5.ts`, `game.ts`, `index.ts`, `art.ts`, `voice.ts`, `howto.ts`, `layout.test.ts` covering `roomLayout4`), `docs/games/common-ground.md` (update Grows into, run `npm run game-docs`), `node scripts/content-barrels.mjs`, `docs/definitions/common-ground-5.md` (`**Built:**` line), `docs/STUDY-BACKLOG.md` and a verification entry. No new land, ID or band.

## Check tier

New interaction on an existing game: `npm run typecheck`, `common-ground` rule tests + `registry` + `lands` unit tests, **one** filtered scripted play at level 5 (free Ask on a confirmed card with 0 misses, a miss on Real need for a guess, a hint, resolving Phase 1, a Phase-2 `path` miss, then an `'ok'` Visit), one portrait screenshot, and `fingerdemo` at level 5; `npm run build` only if shared files change. Whether a 6–8-year-old and a grown-up find the guess-vs-ask contrast natural stays a person check, not a gate.

## Open decisions

1. **School order vs including level 4.** Default: `school` uses `order: [1, 2, 3, 5]` so `school` plays *Guess or ask* without adding level 4's 3-way wish clash. If level 4 is later opened to `school`, remove `order` so `school` is `1–5`.
2. **Free Ask on confirmed cards.** Default: `chooseAsk` on a confirmed card has 0 misses and asks her to tap *Real need* (`already-sure`), so she still classifies each card without punishing curiosity. Fallback: let *Ask first* also resolve confirmed cards if testing shows extra taps feel repetitive.
3. **Wishes on top of level 5.** Default: omitted so level 5 isolates *assumption vs confirmed requirement*. Adding wishes is a separate level if desired, not a change here.
4. **Next case.** The genuinely infeasible case from the study (showing a room conflict and choosing an extra space or separate scene) is [level 6, *Will it all fit?*](common-ground-6.md), defined 2026-12-07.
