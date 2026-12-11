# Garden Grow level 16: Plant it again (definition)

**Status:** built 2026-12-11 ([PR #3173](https://github.com/rjdunlap/neo/pull/3173), `src/games/garden-grow/again.ts`); see the [game page](../games/garden-grow.md). Defined 2026-12-11 (docs only, branch `claude/nightly-define-garden-grow-chance`, [PR #3164](https://github.com/rjdunlap/neo/pull/3164)) from the last item of [Growing Conditions](growing-conditions.md)' "Later, not here" list: "a repeated-trials *chance of variation* mode".

**What it adds:** one appended level of `garden-grow` (`src/games/garden-grow/`), school only. Level 12 grew **one** pot in each bed and read the difference. Level 16 grows **five pots in each row**, one pair at a time, from the same seed packet, and shows that plants from the same seeds in the same conditions still come up **a little different** every time. Her question each round is whether the stated difference *made* the plants taller, or whether the rows only differ the way any two plantings do. She answers after all five pairs have grown, by reading which pot was taller in each pair.

**Learning goal:** one pot each can fool you; plant it again. A real cause (sun) shows up in almost every pair; a small cause (water) shows up in most pairs, not all; a difference that does nothing (the pot's colour) gives a mix, some pairs one way and some the other. That is the first, pictured step to "a statistical question anticipates variability" ([chance and statistics study](../deep-dives/subjects/chance-statistics.md#anchors-opened-at-their-source), its 6.SP row taken only as "several runs that differ") and to the science practice of repeating an observation before trusting it, inside Growing Conditions' fair test (2-LS2-1). Nothing here is probability as a number.

## Ownership and overlap

| Game | Its action | Fit |
| --- | --- | --- |
| **Garden Grow 12–13** | One pair of beds, one difference, read or set | Level 16 keeps their cards, table, token and wording, and adds only **repetition and ordinary variation** |
| **Garden Grow 15** | Read roots and shoot on one matched pair | Unchanged; no roots here |
| **Spinner Fair** (chance study) | Spins whose outcome is the subject | Owns chance as a thing to predict. Here the variation is a nuisance to see past, never predicted, never counted as a probability |
| **Sample Safari** (data and AI literacy study) | Where to look before claiming something about a whole meadow; "not enough evidence" | Owns sampling as evidence and the *not enough* verdict. Level 16 always grows five pairs, makes no claim beyond "in this toy garden", and has no *not enough* answer |
| **Picture Graph** | Build and read a bar graph | Owns graphs. Level 16 shows a star on the taller pot of each pair and nothing more: no bars, no axis |

## The model (`logic.ts`)

Growing Conditions' table stays the only table: `growthHeight(setup)` is 2, 3, 4 or 5 ruler steps. A pot at level 16 adds a seeded **wobble** of −1, 0 or +1 step: `potHeight(setup, wobble) = growthHeight(setup) + wobble`. The wobble is the toy's whole "ordinary variation"; it never depends on the cards and never on anything she did.

A round asks one of three questions, each with fixed rows so heights stay on the existing **five-mark ruler** (1 to 5 steps):

| Question (`ask`) | Row A cards | Row B cards | Base heights | Right answer |
| --- | --- | --- | --- | --- |
| `light` "Does sun make it taller?" | shade, a little water | sun, a little water | 2 and 4 | **It made them taller** |
| `water` "Does water make it taller?" | shade, a little water | shade, a lot of water | 2 and 3 | **It made them taller** |
| `pot` "Does a red pot make it taller?" | same two cards, blue pots | same two cards, red pots | equal, 2, 3 or 4 (seeded) | **No real difference** |

Level 16 adds small paper **pots** (new art: a cut-out pot with a darker crayon rim) under each plant; at `light` and `water` both rows' pots are one plain colour, and at `pot` row B's are red and row A's are one other seeded colour (never a red-like one), and the question names the red ones. Every plant is healthy and in flower; a shorter plant is only smaller.

**The rows a round may show** (a rejection draw over the five wobble pairs; the first draw that passes is used):

- `light`: B taller in **at least 4** of the 5 pairs (B is never shorter, since the wobbles move a pair by at most 2). About 90% of draws pass.
- `water`: B taller in **at least 4** of 5 and never shorter in more than 1. In half the seeds the round is also **misleading first**: pair 1 is a tie or A taller (about 7% of draws pass; the draw falls back to the plain rule after 200 tries, which the rule test shows never happens for seeds 0–999).
- `pot`: pair 1 is **not a tie** (one pot each looks like a difference), and neither row is taller in more than **2** of the 5 pairs. About 32% pass.

So the counts she reads are unambiguous: a *yes* round shows the changed row taller 4 or 5 times out of 5; a *no* round shows at most 2 to 2 (with ties) and never 3 to 0 or 3 to 1.

## Bands and ranges

| Band | Now | After |
| --- | --- | --- |
| `school` | `{ min: 12, max: 15, order: [12, 13, 15] }` | `{ min: 12, max: 16, order: [12, 13, 15, 16] }` |

ID 16 is appended; nothing is renumbered. Lap, toddler, preschool and pre-K are unchanged (pre-K still ends its comparison work at 12, and the counting across five pairs is the reason it is school only).

## A round, step by step

Three rounds, one of each question, in a seeded order where `pot` is never first (she sees a *yes* before a *no*). One sticker per level, as today.

1. The question card and the pet's line ("Does sun make it taller? One pot each is not enough. Let's plant five of each.", `growagain.ask`). Row A on top, row B below, each with its two condition cards at its left and five empty pots, one seed packet above both rows ("same seeds").
2. **Grow a pair.** Each tap on the cloud-sun token grows the next pot in **both** rows at once (the existing five growth stages, faster: about 1.5 s), then a small star appears on the taller pot of that pair, or an "=" between them for a tie. After pair 1 the pet says what it shows and asks to go on ("This time the sun pot is taller. Is that always so? Plant again.", or for a tie or a reversal "Huh, same height this time. Plant again."). Taps during a growth are ignored. Growing is never judged.
3. After the fifth pair the two **answer cards** appear: *It made them taller* (a tall and a short flower) and *No real difference* (two flowers, one a little taller, one a little shorter). The stars stay on screen.
4. **Answer.** Right: the result line names the count ("Sun pots were taller 5 times out of 5. Sun made them taller.", "Water pots were taller 4 times out of 5. Water made them a little taller, most of the time.", "Red pots were taller 2 times and blue pots 2 times. The pot colour made no real difference: plants just grow a little different."). Wrong: one miss, and the pet counts the stars aloud row by row, then asks again.

## Accounting, help and finishing

- **Misses:** a wrong answer card. Free: every growth tap, and replaying the tally (tap a row's stars to hear its count).
- **Hints:** the second miss in a round glows the right card, counted once. A supported completion finishes and earns the sticker and is not recorded as independent.
- **Finishing:** `ctx.finish({ misses, hints })` after the third round. No timer, no losing, no wilted plant, and no outcome she could change by tapping faster or slower: the wobbles are drawn when the round is made.
- **Adaptation:** the shared ladder; smooth play moves on to the next order entry, and 16 is the school window's last.

## Logic (`logic.ts`)

- `GARDEN_MODES` gains `'again'`; `PLANS` gains index 15: `{ mode: 'again', requests: 3, name: 'Plant it again: five pots of each, then say if the difference made them taller' }`.
- `type AgainAsk = 'light' | 'water' | 'pot'`, `const AGAIN_ROWS: Record<AgainAsk, …>` (the table above), `potHeight(setup, wobble)`, `pairMark(a, b): 'a' | 'b' | 'same'`.
- `makeAgain(rng, ask, lastKind?): AgainRound` with `{ kind, color, ask, a: Setup, b: Setup, potColors, wobblesA: number[5], wobblesB: number[5], misleadingFirst }`, using the rejection rules above, and `againAnswer(round): 'taller' | 'none'` (from `ask` only: `pot` is `none`).
- `againOrder(rng): AgainAsk[]` with `pot` never first.

## Rule tests (`logic.test.ts`)

1. **One table.** `potHeight` is `growthHeight` plus a wobble in −1..1, and every level 16 height is 1–5.
2. **Readable counts.** For seeds 0–999 and each ask, the stars match the rules above: `light` and `water` rounds have B taller in at least 4 pairs, `pot` rounds have each row taller in at most 2 and pair 1 not a tie.
3. **The answer follows the cause, never the draw.** `againAnswer` is `taller` for `light` and `water` and `none` for `pot` on every seed, and a `pot` round's two rows have identical cards.
4. **Misleading first exists.** Over seeds 0–999 at least a quarter of `water` rounds have pair 1 a tie or A taller, and the draw never needed the fallback.
5. **Order.** `againOrder` holds each ask once and never starts with `pot`.
6. **Ladder.** `rangeFor('school')` ends with 16; levels 1–15's plans and tests are unchanged.

## Screen and controls

Portrait first. Two rows of five pots across, the condition cards at each row's left (at least 96 units square; they are not tappable here), the ruler at the right of each row, the seed packet centred above, the token (at least 120 units) and then the two answer cards (each at least 150 by 120 units) below the rows, with the pet's corner clear. Pots are not tap targets. Landscape keeps the same rows with wider gaps. Taps use `onTap`.

## Speech, how-to and ghost finger

New lines under the unrendered prefix `growagain.*` in `voice.ts` (ask, after-pair-one for taller, tie and reversed, three result lines with `{n}` and `{m}` slots, the wrong-answer count, the row-count replay), slotted per the clips test, plus a voice-clip READY line. Plain words: *same seeds, a little different, plant again, most of the time, no real difference*. Never *luck*, *random*, *chance*, *needs*, *best* or *because the pot*. The how-to card gets a level-16 step ("Grow five of each. Count the stars. Did the difference win almost every time?") and its note gains "Real seedlings vary too; that is why scientists plant more than one", within the 840-character cap. Co-play prompt: "If you only planted one, would you have known?" Off-screen: plant three seeds in each of two cups on the same windowsill and see that even the same cup's seedlings differ. `autotouch()` taps the token five times and the right card each round.

## Source check (before the build ships)

Per Growing Conditions' decision 2, the building session opens reputable sources for (1) "plants of the same kind grown in the same conditions still vary in size" as a primary-grade statement and (2) repeating trials before trusting a result as a K–5 science practice (the NGSS science and engineering practice *Planning and carrying out investigations*, recalled here, not opened this session), lists them on the game's page and records them in its verification entry.

## Check tier

**One new level with one new interaction (a row of growths and a two-card answer).** `npm run typecheck`; Garden Grow's rule tests plus how-to, registry and lands tests; `node scripts/content-barrels.mjs`; a filtered scripted play of level 16 (`BROWSER_SUITE=woods WOODS_ONLY=grow`, extended for 16) with one wrong answer and a hint; `fingerdemo` at 16 (`FINGER_ONLY=garden-grow`); one portrait 390×844 screenshot; `npm run game-docs`. No world, couch, story or offline suite.

**Expected files:** `src/games/garden-grow/{logic.ts, logic.test.ts, index.ts, voice.ts, howto.ts}` and the level-16 rows and pot drawing beside `conditions.ts`, plus the browser case. At closeout: `docs/games/garden-grow.md`, this status line, Growing Conditions' "Later, not here" link, VERIFICATION and READY.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Five pairs, all grown before answering.** Default: yes, so every answer is read off the same full evidence. Alternative: let her answer early and judge only the answer, which would reward a lucky guess.
2. **The do-nothing difference is the pot colour.** Default: pot colour (Growing Conditions already declared the pot colour meaningless). Alternative: the row's place (top or bottom), which needs no pot art but is harder to picture as a difference.
3. **Window.** Default: school only. Alternative: a pre-K form with three pairs and the `light` question only, which would lose the *no* round that carries the idea.
