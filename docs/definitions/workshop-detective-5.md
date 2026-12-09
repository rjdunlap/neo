# Workshop Detective, level 5: two levers together (definition)

**Defined:** 2026-12-09, docs only, branch `agy/docs-workshop-detective-5` (PR #3075). It is the lever-interaction case from [level 1's later proposals](workshop-detective.md#build-batch) ("a case with an interaction between the levers, checked against Sorting Machine first"), after [level 4, *Every lamp?*](workshop-detective-4.md), from [inquiry slice Q6](../deep-dives/subjects/inquiry.md#build-slices-in-order). Grown-ups run 1–5 (`LEVELS.grownup = { min: 1, max: 5 }`). Levels 1–4 keep their rules, looks and lines. The band stays `grownup` only.

`describeLevel(5)`: "Two levers together: test whether one lever sets the light, or both work together"

## Why this rung

At levels 1–4 every lamp follows a single lever. Testing one separating setup (`P` up, `Q` down) therefore decides a two-lever lamp at once. On a two-lever lamp where the levers can also **work together** — lighting only when **both** levers are up, or whenever **either** lever is up — the same two confounded opening records (`both down → dim`, `both up → bright`) still fit all four rules. One mixed test now rules out **two** notes and leaves **two** standing: e.g., if `P` up / `Q` down is bright, `Q` alone and `both` are ruled out, while `P` alone **and** `either` still fit. A player who stops after one mixed test and marks only `P` fits has missed the interaction alternative; a second test (`P` down, `Q` up) is required to tell a single-lever cause from a joint cause.

## Overlap with Sorting Machine and earlier levels

Checked against `src/games/sorting-machine/` and levels 1–4 of `workshop-detective`:

- **Sorting Machine** (`sorting-machine`, Tinker Lab `school` 1–4, `grownup` 3–9) is a **machine-building** puzzle: the required four-row signal table (which critters the gate or lantern admits) is shown up front, and the player places Boolean parts (`AND`, `OR`, `NOT`) into slots to match it.
- **Workshop Detective** (`workshop-detective`, Lantern Lake `grownup` 1–5) is an **investigation and hypothesis-elimination** puzzle: the lamp's rule is hidden inside, two confounded opening records leave four candidate notes plausible, and the player runs free lever tests to rule out rival notes and claim only what the records support.
- No Boolean gate names (`AND`, `OR`, `XOR`, `NOT`), circuit slots, critter fixtures or truth tables appear here; the four notes use plain bench wording (*Shell lever*, *Feather lever*, *Both up*, *Either up*).
- **Level 1** has the same two levers and opening records, with only single-lever notes (`P` vs `Q`), so one mixed test closes it. **Level 2** has three independent levers and three single-lever notes. **Level 3** pegs two of three levers together so they cannot move independently. **Level 4** tests scope across three single-lever lamps. **Level 5** keeps two freely moving levers on one lamp and adds the two joint rules.
- **Not here:** three levers, a wooden peg, multiple lamps on a shelf, `XOR` or inverted (`dim` when both up) rules that contradict the opening pair, Boolean gate symbols, a try counter or par, or any practical electrical claim.

## The lamp, the looks and the rule

Reuse level 1's two lever pairs (`shell`/`feather`, `star`/`moon`), two lever sides (`pLeft`), and four shade colours (`blue`, `pink`, `green`, `orange`) — `LOOKS` (16 looks in `logic.ts`).

The four candidate rules (for levers `P` and `Q`, each `0` down or `1` up) are every rule where `(0, 0) → dim` and `(1, 1) → bright`:

| Rule | Bench label | Spoken explanation | `(0,0)` | `(1,1)` | `(1,0)` | `(0,1)` |
| --- | --- | --- | --- | --- | --- | --- |
| `'P'` | `[P] lever` | "The [P] lever sets the light." | dim | bright | **bright** | **dim** |
| `'Q'` | `[Q] lever` | "The [Q] lever sets the light." | dim | bright | **dim** | **bright** |
| `'BOTH'` | `Both up` | "Both [P] and [Q] must be up." | dim | bright | **dim** | **dim** |
| `'EITHER'` | `Either up` | "Either [P] or [Q] up lights it." | dim | bright | **bright** | **bright** |

Each of the four `(1, 0) × (0, 1)` outcomes `(bright/dim) × (bright/dim)` picks out a unique rule.

**Look mapping (`trueRule5(look)`).** Rotate `RULES5 = ['P', 'Q', 'BOTH', 'EITHER']` across `SHADES` by pair and side:

`offset = (pair === 'star' ? 2 : 0) + (pLeft ? 0 : 1)` → `RULES5[(SHADES.indexOf(shade) + offset) % 4]`.

Across all 16 looks, each of the four rules is true in **4** looks (`2` per pair, `2` per side, `1` per shade), so neither pair, lever side nor shade gives the rule away, and a lamp at level 5 with the same look always follows the same rule. Because level 5's lamp carries its own tag ("A made-up lamp. Two levers can work together."), it never contradicts level 1's single-lever promise.

**Setups and records.** The four setups are level 1's `SETUPS`: `[0, 0]`, `[1, 1]`, `[1, 0]`, `[0, 1]`. Every round opens with `OPENING = [[0, 0], [1, 1]]` (`dim`, `bright`) and at most four record cards fit in one row. As at levels 1–3, the levers stay latched until the opening Check passes (`opened = true`): tapping a latched lever wiggles the latch and says `"Check the notes first."`, free.

## Marks, Check and the narrowing step

Each of the four note cards (`P`, `Q`, `BOTH`, `EITHER`, laid out left-to-right in screen order or in the fixed rule order — note cards `P` and `Q` follow lever side on screen if desired, or fixed order `P, Q, BOTH, EITHER` with `P`/`Q` matching the lever icons) has **fits** and **ruled out** toggles (`Mark = 'fits' | 'out' | null`). Keep `P`, `Q`, `BOTH`, `EITHER` in fixed order (`NOTES5`) in `logic5.ts` and match note card positions to `noteAt(0), noteAt(1), BOTH, EITHER` (or keep `P` and `Q` in their side order so left lever's note sits left, right lever's note sits next, then `Both up`, then `Either up`).

**Reachable record states** (`stateKey = fitting(look, records).join(',')`):

1. `{00, 11}` (**undecided**, 4 fit): all four notes fit (`P,Q,BOTH,EITHER`).
2. `{00, 11, 10}` (**narrowed**, 2 fit): `P,EITHER` (if bright) or `Q,BOTH` (if dim).
3. `{00, 11, 01}` (**narrowed**, 2 fit): `Q,EITHER` (if bright) or `P,BOTH` (if dim).
4. `{00, 11, 10, 01}` (**decided**, 1 fits): the true rule alone.

**Check (`check5(look, records, marks)`):**

| Marks | Fitting count | Verdict | What happens |
| --- | --- | --- | --- |
| Incomplete (any `null`) | any | `incomplete` (free) | `"Mark every note first."` |
| Right marks | 4 (`undecided`) | `open` (levers unlock) | `"All four notes fit every record so far."` |
| Right marks | 2 (`narrowed`) | `narrowed` (free, stays open) | `"Two notes still fit every record: [a] and [b]. Test the other mix."` |
| Right marks | 1 (`decided`) | `close` (**case closes**) | `"[truth] fits every record. Records 3 and 4 rule out the other three."` |
| Wrong marks | any | `miss-ruled` or `miss-fits` | First wrong mark in left-to-right display order: ring it (and the ruling record for `miss-ruled`) and explain |

No test can jump from 4 fitting notes straight to 1: a single separating setup always leaves 2 fitting notes, and both mixed setups `(1, 0)` and `(0, 1)` are always required to close the case.

**Misses.** Count **one miss per distinct `(stateKey, marksKey)`**, exactly as in `logic3.ts`. Repeating the same wrong marks in the same record state replays the explanation, free. Flipping levers, trying setups (including repeats, `"Same setup, same light. A repeat adds nothing new."`), tapping record or note cards to hear them, toggling marks and incomplete Checks are all free.

**Hints (`hintFor5`),** each counted once per `(step, stateKey)`, for the first unmet step:

1. **`!opened`:** light opening records 1 and 2 and show all four notes' predictions beside them: `"Both down: all four notes say dim. Both up: all four say bright. All four fit."`
2. **`opened`, `fit.length === 4` and marks already right:** pick fixed separating setup `[1, 0]` (`P` up, `Q` down), glow its levers, and show all four notes' forecasts: `"[P] up, [Q] down: [P] and either say bright; [Q] and both say dim. Try it."`
3. **`marks !== rightMarks`:** ring the first wrong or missing mark (and its deciding record if ruled out) and speak the `miss-ruled` / `miss-fits` explanation.
4. **`opened`, `fit.length === 2` and marks already right:** pick the untried mixed setup (`[0, 1]` if `[1, 0]` was tried, else `[1, 0]`), glow its levers, and show the two fitting notes' forecasts: `"Only [a] and [b] still fit. Try [setup]: [a] says [predA], [b] says [predB]."`
5. **`opened`, `fit.length === 1` and marks already right:** return `null` (status/speech: `"This mark fits the records. Check it."`, free).

An exhaustive enumeration across all 16 looks, both `opened` states (when valid), all 4 reachable record sets and all `3^4 = 81` mark states (6,480 walks) confirmed that following `hintFor5` closes every case in **at most 5 hints** and never names the true rule before both mixed records are on the bench. The second counted miss triggers one assisted hint, as at levels 1–4.

**Completion.** `ctx.finish({ misses, hints })`, one sticker, with help or without.

## Layout, art, voice and how-to

**Layout (`benchLayout5` in `layout.ts`).** Reuse level 1's lamp, two 130 × 160 levers, 260 × 100 `Try it`, status text, single-row 4-card records (`160 × 90` upright, `84 × 100` sideways), and `Help`/`Check` buttons. Fit the **4 note cards and 8 toggles** without shrinking below 64 units or touching the shell chrome or caption bubble:

- **Upright (`768 × 1206..1662`):** four note cards in one row (`cx + [-279, -93, +93, +279]`, each `178 × 92` at `y = 550 + d * 0.72`), two toggles side-by-side under each card (`84 × (68 + grow)` at `x ± 45`, `y = 642 + d * 0.85`), `Help` and `Check` at `y = 736 + d` (`d = Math.min(220, Math.max(0, (h - 1240) / 2))`).
- **Sideways (`1024..1231 × 768`, right column `cx = left + 832`):** four note cards in a **2 × 2 grid** (`x = cx ± 94`, `y = 194` and `362`, each `178 × 84`), each with its two toggles side-by-side below (`84 × 66` at `x ± 45`, `y + 84`), `Help` and `Check` at `y = 534`, `status` at `y = 604`.

Checked by prototype script on 2026-12-09 across all 8 views (`phone`, `small`, `tall`, `captioned`, `shortPhone`, `sideways`, `tablet`, `rail`): zero `uprightProblems`, levers `>= 100 × 140`, `Try it >= 100 × 100`, lamp `>= 160` tall, all other targets `>= 64`, and clear of the caption bubble on `shortPhone`, `sideways` and `tablet`.

**Art.** Reuse `drawLamp`, `carve`, `arrow`, `frame`, `place` and `button` from `art.ts`. Each interaction note draws a small picture rule matching level 1's style: `BOTH` draws both carved levers pointing up beside a bright lamp; `EITHER` draws two mini lever-up branches ("one or both") beside a bright lamp.

**Voice (`voice.ts`).** New lines sit under `lamp5.` (per lever pair where they name a lever, slot-free like `lamp3.` and `lamp4.`, using device speech until clips are rendered), plus `workshop-detective.instruct.5` / `lamp5.start`. Instruction (`ctx.instruct`): `"Two levers can work together. Mark what fits, then test until one note is left."` Check `scripts/voice-clips/clips.test.mjs` and keep every caption under `CAPTION_BUDGET` (180 chars).

**How-to card (`howto.ts`) and ghost finger.** Narrow the level 1/2/3/4 steps/notes where needed and add level 5 entries explaining that both mixed tests are needed to tell a single lever from `Both up` or `Either up`. Update `autotouch()` for level 5: mark all 4 *fits*, Check, test `[1, 0]`, update marks, Check (narrows to 2), test `[0, 1]`, mark survivor *fits* and Check to finish.

**Grown-ups' wording (`index.ts`).** Add to skills/description: `"telling whether one lever or both together set the light"`. No claim about scientific thinking or real electrical circuits.

## Build batch and check tier

**`workshop-detective 5`, level 5** (one build slice, new-interaction tier on a built game):

- **Rules** in `src/games/workshop-detective/logic5.ts` with `logic5.test.ts` (all 16 looks and 4 rules, `4` looks per rule, `2` per pair and side; all 4 reachable record sets and verdict enumeration across all `81` mark states; miss-key counting per `(stateKey, marksKey)` with repeats free; `hintFor5` walk from all `6,480` reachable `(look, opened, records, marks)` states closing in `<= 5` hints without revealing the truth before both mixed records; `LEVELS.grownup` `1..5` and `describeLevel(5)`). Levels 1–4 tests stay unchanged.
- **Scene and layout:** `Round5` in `round5.ts` (reusing `art.ts` and `game.ts` helpers), `benchLayout5` and `targets5` in `layout.ts`, `upright.test.ts` extended to all 8 views, `voice.test.ts` checking every line `logic5` can emit, `howto` / `barrels` / `game-docs` tests.
- **Checks:** `npm run typecheck`, `npx vitest run src/games/workshop-detective src/games/registry src/content/howto src/content/barrels src/content/game-docs`, `npm run format:check`, `npm run lint`, one filtered `workshopdetective` browser play at level 5 (`390 × 844`, opening Check, first mixed test + narrowed Check with one wrong single-lever-only miss, second mixed test + hint + close with 1 sticker), `fingerdemo` at level 5, and one upright phone screenshot of the four-note bench. `npm run build` only if shared files change.

## Source check

Model-wording check under [inquiry study decision 4](../deep-dives/subjects/inquiry.md#build-slices-in-order): UC Berkeley *Understanding Science* ([the logic of scientific arguments](https://undsci.berkeley.edu/understanding-science-101/how-science-works/the-logic-of-scientific-arguments/) and [fair tests](https://undsci.berkeley.edu/fair-tests-a-do-it-yourself-guide/)) supports testing one factor while holding the other fixed and checking both combinations when two factors may act together; "fits every record" states consistency with all records on the bench, never general proof. The four rules and made-up lamp are invented game rules, so no fact about electrical circuits is claimed. Re-open those URLs in the building session's verification entry.
