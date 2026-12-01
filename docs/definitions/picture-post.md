# Feelings Faces, level 14: Picture post (definition)

Defined 2026-11-30 and **built 2026-11-30** (PR #2557) as **NC5** of the [networks study](../deep-dives/subjects/networks-citizenship.md#build-slices-in-order) and item **9** of the [Feelings Faces dive](../deep-dives/feelings-faces.md#build-slices-in-order) (named level 9 in the study before IDs 9–13 were built; takes the next free ID **14**; PR #2549). Lives inside the built `feelings-faces` game (`src/games/feelings-faces/`, [game page](../games/feelings-faces.md)) in Cozy Village as **level 14** (`prek` band `order: [5, 6, 7, 8, 11, 14]`), preserving levels 1–13, `lap` (`[9, 1, 2]`), `toddler` (`[2, 10, 3, 4]`), `preschool` (`3–6`), `school` (`[11, 12, 13]`), all saved levels and pins, and no story or message persistence.

**Fun action and purpose:** A picture postcard arrives in the Cozy Village room from across the island. The pet looks at the picture and shows a genuine reaction using an expression `CompanionRig` already draws (`happy`, `sad`, `surprised`, or `calm`—never `angry` or `scared`, and never graded as a "right" or "wrong" emotion). Three helpful picture cards rise below: **send a kind reply picture** (`reply`), **give a hug** (`hug`), or **show a grown-up** (`grownup`, Hazel at the door). The learning purpose (from UKCIS 4–7 *Online relationships* and *Privacy and security*, eSafety's Early Years four words, and Common Sense K–2 *Pause for People*): **a picture message can make someone feel something, kind replies answer friendly or rainy-day pictures, a hug or a grown-up helps when a picture hurts, and an unexpected pop-up picture goes straight to a grown-up**.

## Overlap

Checked against `origin/main` at `9d6df1f95`.

| Game / mode | What it already owns | Why this belongs in `feelings-faces` level 14 |
| --- | --- | --- |
| Feelings Faces 1–13 (`feelings-faces`) | Matching/naming faces, helping needs, happenings, two friends' reactions, *Ask first* wishes, leftover clues | Same room, `CompanionRig` pet, three-card bottom row (`feelingLayout`), `helperArt('hug')`, `wishArt('grownup')` (Hazel at the door), and no-miss support rules |
| Relay Woods 1–7 (`relay-woods`) | Routing pictures across stumps and reassembling numbered pieces | Owns *how* a picture travels; Picture post owns *what happens when a picture arrives* and how to respond kindly or seek help |
| Story Steps 14 (`story-steps`) | *Two Viewpoints*: two friends state differing wishes about picnic music and pick a shared ending (`school` only) | Enacts a story ending for two characters; Picture post is pre-K single-receiver response to an incoming postcard |
| Common Ground (`common-ground`) | Spatial room arrangement on a grid (`school` / `grownup`) | Grid placement puzzle, unrelated |

No new game is registered; no land capacity changes (`Cozy Village` already holds `feelings-faces`).

## The model (`logic.ts`)

Pure data and functions, zero Pixi dependencies. Existing exports (`FEELINGS`, `NEEDS`, `HELPERS`, `EVENTS`, `REACTIONS`, `CLUES`, `CARE_SCENARIOS`, `WISHES`, `FEELING_PLANS` 1–13) stay unchanged.

- **Three helpful choices (`POST_CHOICES`):** `['reply', 'hug', 'grownup'] as const` (`PostChoice`).
  - Display order of the three choice cards is shuffled per question by `questions()` (`options: PostChoice[]`).
- **Four message cards (`POST_CARDS`):**

| Card ID (`PostCard`) | Postcard picture | Pet `CompanionRig` mood & SFX | Spoken prompt | Accepted choices (`accepted`) | Canonical `answer` (for glow / bot) | Zero-miss redirect | Miss choice(s) & hint |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `flower` | A bright yellow flower and smiling sun on a postcard | `'happy'`, `sfx.giggle()` | "A friend sent a sunny flower picture! {pet} feels happy. What can we send back?" | `['reply']` | `'reply'` | `'grownup'` | `'hug'` |
| `scribble` | A drawn flower/heart crossed out with messy purple scribbles | `'sad'`, `sfx.sigh()` | "Oh no, someone sent a scribbled-out picture. {pet} feels sad. What helps?" | `['hug', 'grownup']` | `'hug'` | — | `'reply'` |
| `mystery` | An unexpected pop-up card with a bright orange `?` and `!` and zig-zag lines (no scary monster or stranger) | `'surprised'`, `sfx.squeak(12)` | "Whoa! A strange surprise picture popped up! {pet} feels surprised. What helps?" | `['grownup']` | `'grownup'` | — | `'reply'`, `'hug'` |
| `rainy-friend` | A friend sitting beside a puddle under a grey cloud on a postcard | `'calm'`, `sfx.whoosh()` | "Bunny sent a picture of a rainy day. {pet} wants to cheer Bunny up! What can we send?" | `['reply']` | `'reply'` | `'grownup'` | `'hug'` |

- **Why `'calm'` on `rainy-friend` and `'calm'` endings:**
  - Using `'calm'` on `rainy-friend` keeps `{pet}` thoughtful rather than crying, so `'hug'` is not unfairly boinged while `{pet}` is sad; when `{pet}` *is* `'sad'` (`scribble`), `'hug'` is accepted.
  - On `scribble` and `mystery`, completing with `'hug'` or `'grownup'` transitions `{pet}` to **`'calm'`** (never forcing `'happy'`, matching the [social-emotional study](../deep-dives/subjects/social-emotional.md#candidates-and-fit): *"A sad or angry character need not become happy for the round to finish"*). On `flower` and `rainy-friend`, completing with `'reply'` keeps/sets `{pet}` `'happy'` with a small cheer.
- **No `angry` or `scared` expression:** `POST_CARDS` uses only `'happy'`, `'sad'`, `'surprised'`, and `'calm'`, which `CompanionRig` already draws (`src/creatures/companion.ts` / `src/art/critter.ts` `Mood`). Adding angry/scared faces stays with dive item 7.
- **Pure helpers (`logic.ts`):**
  - `FeelingMode` adds `'post'`.
  - `FEELING_PLANS[13]` (level 14): `{ mode: 'post', choices: 3, feelings: FEELINGS, rounds: 4, name: 'Picture post: choose a kind reply, a hug or showing a grown-up' }`.
  - Update `feelingPlan(level)` clamp from `Math.min(12, level - 1)` to `Math.min(FEELING_PLANS.length - 1, level - 1)` so level 14 resolves to `FEELING_PLANS[13]` rather than clamping to 13!
  - `feelingRound(plan, rng)` `case 'post'`: deals all 4 `POST_CARDS` once per round via `questions(rng, plan.rounds, Object.keys(POST_CARDS) as PostCard[], POST_CHOICES, (c) => POST_CARDS[c].answer, plan.choices)`.
  - `postOutcome(card: PostCard, choice: PostChoice): 'accepted' | 'redirect-grownup' | 'miss'`:
    - `'accepted'` when `POST_CARDS[card].accepted.includes(choice)`
    - `'redirect-grownup'` when `choice === 'grownup'` and not accepted (`flower`, `rainy-friend`) — **never counts a miss** and never plays `sfx.boing()`
    - `'miss'` otherwise.
  - `isAcceptedPostChoice(card, choice)` returns `postOutcome(card, choice) === 'accepted'`.
  - Note for `choiceToTap(q)` and the 2-miss hint glow: both highlight `q.answer` (`POST_CARDS[card].answer`), which is guaranteed to be in `POST_CARDS[card].accepted`.

## Level, bands and first round

| Level | Name (`describeLevel`) | Band window |
| --- | --- | --- |
| 1–13 | Unchanged | `lap: [9, 1, 2]`, `toddler: [2, 10, 3, 4]`, `preschool: 3–6`, `prek: [5, 6, 7, 8, 11]`, `school: [11, 12, 13]` |
| **14** | *Picture post: choose a kind reply, a hug or showing a grown-up* | **`prek` top (`order: [5, 6, 7, 8, 11, 14]`, `min: 5, max: 14`)** |

Saved levels 1–13 and all grown-up pins (`store.pin`) stay untouched: a level-14 save played in `school` clamps to `13` (school top, `nextLevel(14, [], LEVELS.school)`; `landing` only remaps entry levels), and `landing(11, LEVELS.prek, [9])` stays `11`. Two smooth rounds at level 11 in `prek` step up to level 14 via `difficulty.ts`; two struggling rounds at level 14 step down to level 11.

### First round

A round deals all four `POST_CARDS` in shuffled order (say `scribble`, `flower`, `mystery`, `rainy-friend`):
1. `scribble` postcard slides/pops in beside `{pet}`, who sighs and sets mood `'sad'`. She taps **Show a grown-up** (`grownup`) or **Hug** (`hug`): Hazel appears at the door (or hearts rise around `{pet}`), `{pet}` settles to `'calm'`, and she hears why that helped.
2. `flower` postcard arrives; `{pet}` giggles (`'happy'`). Curious, she taps **Show a grown-up**: Hazel smiles and says she likes the sunny flower too, with **no boing and 0 misses**, nudging her to send a kind reply picture back. She taps **Kind reply** (`reply`), a cheerful heart-flower postcard pops/flies out, and `{pet}` cheers.
3. `mystery` pop-up arrives; `{pet}` squeaks (`'surprised'`). She taps **Kind reply** twice to see recovery: gentle `boing()` each time ("Wait before answering a surprise picture! Show Hazel at the door."), and after the second miss **Show a grown-up** glows (`hints = 1`). Tapping it brings Hazel to the door and settles `{pet}` to `'calm'`.
4. `rainy-friend` postcard arrives; `{pet}` looks thoughtfully (`'calm'`). She taps **Kind reply** (`reply`) to cheer Bunny up, earning the round's one shell sticker via `ctx.finish({ misses, hints })`.

## Screen, art, controls and upright layout (`art.ts`, `game.ts`, `upright.test.ts`)

Played both upright (`768 × 1024+`) and landscape (`1024+ × 768`); `resize(v)` uses the existing `feelingLayout(v, 'post', 3, 0)`.

- **Three choice cards (`postChoiceCard(choice)`):** `170 × 190` `tile` with `CARD_HIT` (`180 × 200`), placed along the bottom right of the corner guide (`spread(3, 160, v.w - 40, 215)`, `y = v.h - 125`), keeping every target `>= 100` logical units and well below the rug (`floor + 43`).
  - `'hug'`: reuses `helperArt('hug')`.
  - `'grownup'`: reuses `wishArt('grownup')` (Hazel at the wooden door).
  - `'reply'`: new code-drawn Pixi `Graphics` (`replyArt()`), a smiling heart-and-flower postcard with a small stamp corner (`swatch.pink.fill`, `swatch.yellow.fill`, `wood.line`).
- **Incoming picture message (`postMessageArt(card)`):** a `176 × 140` rounded cream postcard (`tile` style with a postage-stamp corner and code-drawn Pixi `Graphics` scene for `flower`, `scribble`, `mystery`, or `rainy-friend`), positioned in the open space right of `{pet}` above the floor (`x = Math.min(v.w - 110, this.besidePet(95))`, `y = floor - 165`), clear of Home/Help (`0..115 × 0..210`) and clear of the bottom cards.
  - Tapping the incoming postcard wobbles it (`this.answers(...)` with `Rectangle(-88, -70, 176, 140)`), plays its sound, and repeats the current prompt (`this.instruction`) without counting a miss.
  - Tapping `{pet}` repeats the current prompt (`this.instruction`), matching levels 2–8 and 10–13.
- **No external sprites or audio:** all Pixi `Graphics` + `palette.ts` + `sfx` (`giggle`, `sigh`, `squeak`, `whoosh`, `pop`, `bell`, `boing`).
- **Upright checks:** `upright.test.ts` iterates over `FEELING_PLANS`, so `mode: 'post'` (`choices: 3`, `friends: 0`) is automatically checked across all four `UPRIGHT_VIEWS` plus `short` (`375 × 601`).

## Accounting, zero-miss help and finishing

- **Question-waiting ask (U7 R4):** matches levels 2–8, 10, 12, and 13 (`this.next(line)` passes the right-answer line so the next board opens after 0.5 s and its ask waits for the line, a first tap, or the guide).
- **Accepted choice (`postOutcome === 'accepted'`):** `wrong = 0`, plays `sfx.bell(5 + this.q, 0.3)`, animates the response (reply card flies upward / hearts rise / Hazel door art appears beside the pet), updates `{pet}` mood (`'calm'` for `scribble`/`mystery`, `'happy'` for `flower`/`rainy-friend`), speaks `feel.post-ok-<card>-<choice>` (or `feel.post-ok-<choice>`), and advances after the 0.5 s beat.
- **Zero-miss `'grownup'` redirect (`postOutcome === 'redirect-grownup'`):** on `flower` or `rainy-friend`, tapping `'grownup'` NEVER increments `misses` or `wrong`, NEVER plays `sfx.boing()`, softly bounces the card, and speaks `feel.post-grownup-good` ("Hazel and {pet} like seeing that picture! Now try sending a kind reply picture."). Showing a grown-up is never punished.
- **Miss (`postOutcome === 'miss'`):** `misses++`, `wrong++`, plays `sfx.boing()`, wobbles the card horizontally (same elastic tween as other modes), and speaks the card-specific gentle hint (`feel.post-try-<card>`). On `wrong === 2`, increments `hints++`, speaks `feel.hint` ("Try the glowing one!"), and draws the yellow pulsing glow around `q.answer`.
- **Finish:** after 4 questions, sets `done = true`, speaks `feel.done`, and calls `ctx.finish({ misses: this.misses, hints: this.hints })` for one shell sticker (including with hints). Leaving via Home saves nothing; no postcard history or child feeling log is stored.

## Speech (`voice.ts`) and child-development source check

Lines live in `src/games/feelings-faces/voice.ts` (run `node scripts/content-barrels.mjs` when built; device speech is the fallback until a `Better voice` pass, so do not run Kokoro in the build slice).

**Source check (dive settled decision 2, 2026-10-23 standing rules):**
- **Barrett et al. (2019)** ([social-emotional study](../deep-dives/subjects/social-emotional.md#anchors-and-evidence-limits)): facial expressions do not prescribe one universal emotion; every line describes `{pet}`'s own shown reaction (`"{pet} feels sad"`, `"{pet} feels surprised"`) rather than telling the child what anyone must feel.
- **CASEL & Head Start `P-SE 3–8`** ([social-emotional study](../deep-dives/subjects/social-emotional.md#anchors-and-evidence-limits)): seeking adult help is always valid; `scribble` and `mystery` resolve to `'calm'` rather than requiring a forced smile.
- **UKCIS *Education for a Connected World* (2020, ages 4–7)** and **eSafety Commissioner Early Years (*be safe, be kind, ask for help, make good choices* & *Swoosh, Glide and Rule Number 5*)** ([networks study](../deep-dives/subjects/networks-citizenship.md#anchors-opened-at-their-source)): when a picture hurts feelings or an unexpected surprise pops up on screen, tell a trusted grown-up; never discourage showing a grown-up (`postOutcome(card, 'grownup') !== 'miss'`).
- **Common Sense Education K–2 (*Pause for People*)** and **Widen & Russell (Maassarani et al., 2014)**: pause before replying to an unexpected message; pre-K vocabulary keeps to `happy`, `sad`, `surprised`, and `calm` (no `angry`/`scared`, no scary strangers, no bully character, no "report" button).

| Moment | Line |
| --- | --- |
| Prompt `flower` (`ctx.instruct`) | "A friend sent a sunny flower picture! {pet} feels happy. What can we send back?" |
| Prompt `scribble` (`ctx.instruct`) | "Oh no, someone sent a scribbled-out picture. {pet} feels sad. What helps?" |
| Prompt `mystery` (`ctx.instruct`) | "Whoa! A strange surprise picture popped up! {pet} feels surprised. What helps?" |
| Prompt `rainy-friend` (`ctx.instruct`) | "Bunny sent a picture of a rainy day. {pet} wants to cheer Bunny up! What can we send?" |
| Zero-miss `grownup` redirect (`flower` / `rainy-friend`) | "Hazel and {pet} like seeing that picture! Now try sending a kind reply picture." |
| Miss on `flower` | "{pet} is smiling at that friendly flower! Try sending a kind reply picture back." |
| Miss on `scribble` | "That scribbled picture made {pet} feel sad. A hug or showing Hazel would help right now." |
| Miss on `mystery` | "Wait before replying to a surprise picture! Show Hazel at the door, and {pet} will feel calm." |
| Miss on `rainy-friend` | "{pet} is okay! Bunny in the picture would like a kind reply picture." |
| Accepted `reply` | "You sent a kind reply picture! That is a friendly answer, and {pet} feels happy." |
| Accepted `hug` | "You gave {pet} a gentle hug. {pet} feels calm now." |
| Accepted `grownup` | "You showed Hazel at the door! Showing a grown-up is a great choice, and {pet} feels calm." |

## How-to card, ghost finger and rule tests

- **How-to card (`howto.ts`):** level-14-only (`from: 14, to: 14`) lines:
  - Step: `"Look at the picture that arrived and how the pet feels. Choose a kind reply picture, a hug, or showing Hazel at the door."`
  - Step: `"Tap the pet or the picture to hear it again."` (Note: update existing `{ from: 8, to: 8 }` / `{ from: 13, to: 13 }` repeat lines or add `{ from: 14, to: 14 }` so 14 has its own repeat step without altering 1–13.)
  - Finish: `{ from: 14, to: 14, text: 'Four picture messages, then a sticker. Showing a grown-up is never a mistake.' }`
  - Note: `{ from: 14, to: 14, text: 'A scribbled picture accepts either a hug or showing Hazel; a surprise pop-up always goes to Hazel.' }`
- **Ghost finger (`autotouch`):** already handled cleanly by the default question branch (`choiceToTap(this.question)` taps `this.options[at].node` once `!this.busy && !this.unasked`), because `q.answer` is in `POST_CARDS[card].accepted`.
- **Rule tests (`logic.test.ts` and `upright.test.ts`):**
  1. `POST_CARDS` has 4 distinct cards; every card's `mood` is one of `['happy', 'sad', 'surprised', 'calm']` (no `angry` or `scared`); every card's `answer` is in `accepted`, and every `accepted` entry is in `POST_CHOICES`.
  2. Every card has at least one choice where `postOutcome(card, c) === 'miss'` (hint/glow recovery reachable on every card), and `postOutcome(card, 'grownup') !== 'miss'` for **all** cards (showing a grown-up is never a miss).
  3. Across 200 seeds, `feelingRound(feelingPlan(14), rng)` deals 4 questions with all 4 `POST_CARDS` once, 3 distinct shuffled choices from `POST_CHOICES` per question, `q.answer` in `q.options` once, and every `PostChoice` (`reply`, `hug`, `grownup`) appears as `q.answer` at least once per round.
  4. `feelingPlan(14).mode === 'post'` (regression check for the former `Math.min(12, level - 1)` clamp!).
  5. `levelsInOrder(LEVELS.prek!)` is `[5, 6, 7, 8, 11, 14]`, `levelsInOrder(LEVELS.school!)` stays `[11, 12, 13]`, `nextLevel(14, [], LEVELS.school!) === 13`, and saved pins 1–13 stay unchanged.
  6. `upright.test.ts` passes `FEELING_PLANS` level 14 (`mode: 'post'`) across all four `UPRIGHT_VIEWS` plus `short` (`375 × 601`).
- **Build slice & check tier (queued in Next ten):**
  - New interaction on an existing game (`feelings-faces`): `npm run typecheck`, `npx vitest run src/games/feelings-faces/` plus `howto`/`game-docs`/`voice` tests, **one** filtered scripted play at level 14 (first-question miss twice -> 2-miss hint glow, `'grownup'` zero-miss redirect on `flower` or `rainy-friend`, accepted `'reply'`/`'hug'`/`'grownup'` completion, portrait `390 × 844`), one portrait screenshot, and `fingerdemo` at level 14 (`FINGER_ONLY=feelings-faces FINGER_LEVELS=14 FINGER_BAND=prek`); `npm run build` only if shared files change.

## Open decisions

1. **Zero-miss `'grownup'` redirect on `flower` and `rainy-friend`.** Default: tapping `'grownup'` on those two cards never increments `misses` or `wrong`, giving a warm nudge to send a kind reply picture instead. Alternative: accept `'grownup'` as immediately finishing all 4 cards (rejected here because one card could then pass every question without practicing kind replies or hugs).
2. **`rainy-friend` pet mood (`'calm'` vs `'sad'`).** Default: `'calm'` (thoughtful/caring) so `'hug'` is not unfairly boinged while the pet looks sad. Alternative: `'sad'` and accept `['reply', 'hug']` on `rainy-friend` as well (would leave only `reply` or `grownup`? No, then `rainy-friend` has no miss choice if `grownup` is 0-miss!). Keep `'calm'` so every card has a clean miss/hint path.
