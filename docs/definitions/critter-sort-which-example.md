# Critter Sort level 16: Which Example? (definition)

Defined 2026-12-02 on `agy/docs-critter-sort-which-example` as the second half of [data and AI literacy](../deep-dives/subjects/data-ai-literacy.md#build-slices-in-order) slice **D7** (*Which Example?*, informative example selection in `critter-sort`; the first half, Picture Graph level 10 *Two pictures, one meadow*, is built). Every [open decision](#open-decisions) below carries a default the build uses, so none waits on the developer. **Built 2026-12-02** ([PR #2668](https://github.com/rjdunlap/neo/pull/2668)) with every default; one change from the text below: a hint glows only the telling critter, not its place, since the place would give the rule away.

**What it adds:** one appended level of `critter-sort` (`src/games/critter-sort/`), ID **16**, *Which Example?*, `school` band only. Three critters are already sorted (one or two inside a single hoop, the rest on the leaf mat), and **two** pictured rules above the hoop both fit every sorted critter. Three more critters wait on the grass. She taps the one critter on the grass that **tells the two rules apart**: one rule puts it in the hoop and the other puts it on the leaf mat. When she taps it, the critter hops to its real place, the false sign fades, and she sees which rule was running the hoop. Three rounds, one sticker.

**Learning goal:** two different rules can agree on every example seen so far, and only a new example where the rules **disagree** can tell them apart. This is Critter Sort's half of D7 ("Choosing which pictured critter distinguishes two candidate rules belongs here", [data-ai-literacy](../deep-dives/subjects/data-ai-literacy.md#on-the-island-today)) and prepares CSTA E4/E5-ALG-ML-02 / MS-ALG-ML-07's idea of picking informative data without introducing Example Express's parcel-fitter UI or probabilities. Nothing claims the child learns machine-learning algorithms; the game never ranks rules as likely or unlikely.

## Ownership and bands

Checked against `origin/main` (`src/games/critter-sort/logic.ts` and `docs/games/critter-sort.md`): levels 1–15 are built (14 *Material Match*, 15 *Galaxy shapes*). `Example Express` owns training a parcel classifier (`D1`–`D5`), `Sample Safari` owns biased observation windows (`D6`), and `Picture Graph` level 10 owns graph-representation comparison (`D7` first half). Informative-example selection on critters stays in `critter-sort`.

| Band | Now | After | Where it sits |
| --- | --- | --- | --- |
| `school` | `{ min: 2, max: 15, order: [2, 12, 14, 3, 13, 4, 15, 5, 7, 8, 9, 10, 11] }` | `{ min: 2, max: 16, order: [2, 12, 14, 3, 13, 4, 15, 5, 7, 8, 9, 10, 11, 16] }` | At the top of `school`, after *How many?* (`11`): she has already deduced one rule from a finished sort (`4`, `15`) and picked two rules of her own (`10`), and now holds two competing rules at once |
| `preschool`, `prek` | unchanged | unchanged | Not offered: holding two candidate rules and checking both against a new critter fits `school` |

ID 16 is appended outside every existing ID (`PLANS`, `PICK_PLAN`, `COUNT_PLAN`, `SPROUT_PLANS`, `MATTER_PLAN`, `GALAXY_PLAN`), so saved levels and grown-up pins on 1–15 never shift. `entryLevels` stays `[6]`.

## The plan

`WHICH_PLAN: SortPlan` sits beside `GALAXY_PLAN` in `src/games/critter-sort/logic.ts`, and `planFor(16)` returns it (`PLANS` indices never move):

```ts
export const WHICH_PLAN: SortPlan = {
  mode: 'which',
  critters: 6,
  rounds: 3,
  scarf: true,
  name: 'Which Example? Two signs fit these critters; tap the critter that tells them apart',
};
```

- `scarf: true` draws the seven-rule pool (`rulesFor`: `hat`, `brown`, `white`, `floppy`, `pointy`, `whiskers`, `scarf`), so the two candidate rules come from the 10 overlapping pairs in `[...OVERLAPPING, ...SCARF_OVERLAPPING]`.
- `hasNeitherMat('which')` returns `true` so critters excluded from the hoop sit clearly on the leaf mat rather than floating on bare grass.
- `examplePlaces('which')` returns `[]` (no worked example is animated separately; the three sorted critters start placed and static).

## A round, step by step

Three rounds make one sticker. Each round deals six distinct critters (`3 sorted + 3 loose`) and a pair of overlapping rules `[trueRule, tieRule]` (never repeating the previous round's unordered pair `avoid`).

1. **Setup:**
   - One hoop sits in the center (`hoops = 1`), with the leaf mat beside/below it (`hasNeitherMat('which') = true`).
   - Above the hoop, `layout.signs[0]` displays a **paired candidate sign board** (`224 × 92`, matching `butnot`'s width and stroke): the left icon is `options[0]`, the right icon is `options[1]`, and a small `"or"` / `"?"` divider sits between them (`options` is `[trueRule, tieRule]` shuffled).
   - Three critters (`sorted`) start placed and non-interactive (`drag = undefined`): one or two inside the hoop (fitting **both** `options[0]` and `options[1]`) and the remaining one or two on the leaf mat (fitting **neither** `options[0]` nor `options[1]`). Thus `consistent(sorted, placed, options[0])` and `consistent(sorted, placed, options[1])` are both `true`.
   - Three candidate critters (`loose = 3`) wait on the grass (`layout.loose`), each tappable via `onTap` with `CRITTER_HIT` (`radius = 54.4`, diameter `108.8 ≥ 100`). Exactly **one** of the three separates `options[0]` and `options[1]` (`fits(c, trueRule) !== fits(c, tieRule)`), and the other **two** do not (`fits(c, trueRule) === fits(c, tieRule)` — fitting both or fitting neither).
2. **Instruction (`ctx.instruct('sortwhich.ask', { a, b })`):**
   - `"Two rules fit these critters: {a}, or {b}! Tap the critter on the grass that tells them apart."`
3. **Tap an uninformative critter (`fits(c, a) === fits(c, b)`):**
   - Counts **one miss** unless the player already tapped that same uninformative critter in this round (`tappedWrong` guard, so repeated taps on the same critter re-explain without inflating misses).
   - Plays `sfx.boing()`, gives the critter a brief surprised mood (`setMood('surprised', 0.9)`) and gentle wiggle, and explains why both rules agree:
     - If it fits both (`fits(c, a) && fits(c, b)`): `sortwhich.both`, `"The {who} is {a} and {b}. Both rules put it in the hoop, so we still can't tell!"`
     - If it fits neither (`!fits(c, a) && !fits(c, b)`): `sortwhich.neither`, `"The {who} is not {a} and not {b}. Both rules put it on the leaf mat, so we still can't tell!"`
   - **Hint & glow:** after **two** misses (or on `Show me`), `this.hinting` pulses the glow ring around the unique distinguishing critter on the grass (`1` hint recorded).
4. **Tap the distinguishing critter (`fits(c, trueRule) !== fits(c, tieRule)`):**
   - `busy = true`, `this.hinting = null`, `sfx.pop(7)`.
   - The chosen critter tweens into the hoop (if `fits(c, trueRule)`) or onto the leaf mat (if `!fits(c, trueRule)`), cheers, and `layout.signs[0]` updates to show the winning `trueRule` sign alone (`104 × 92` board, same flip feel as `resort`).
   - Spoken payoff (`ctx.say`):
     - If `fits(c, trueRule)` (`placed === 'left'`): `sortwhich.in`, `"The {who} is {rule} and not {other}. It went in the hoop, so the rule is {rule}!"`
     - If `!fits(c, trueRule)` (`placed === 'out'`): `sortwhich.out`, `"The {who} is not {rule}, and it is {other}. It went on the leaf mat, so the rule is {rule}!"`
   - Advances to the next round, or finishes after round 3 with `sortwhich.done` (`"You picked the critters that told the rules apart!"`) -> `ctx.finish({ misses, hints })`.

## Pure rules and guaranteed solvability (`logic.ts`)

Every pair `[ruleA, ruleB]` in `[...OVERLAPPING, ...SCARF_OVERLAPPING]` splits the 28 distinct scarfed critters (`7 kinds × 2 hat × 2 scarf`) into all four Venn regions with at least 4 distinct critters per region (even the narrowest intersections—`cow` for `['floppy', 'white']`, `bunny` for `['whiskers', 'white']`, `dog` for `['brown', 'floppy']`—each have 4 distinct variants across `hat × scarf`).

Add to `src/games/critter-sort/logic.ts`:

- Widen `SortMode` to include `'which'`, add `WHICH_PLAN`, and branch `planFor(16)` to return `WHICH_PLAN`.
- `hasNeitherMat(mode)` includes `mode === 'which'`.
- `separates(c: SortCritter, a: Rule, b: Rule): boolean`: returns `fits(c, a) !== fits(c, b)`.
- `makeWhichRound(plan: SortPlan, rng: Rng, round: number, avoid?: string): SortRound`:
  1. Picks an unordered pair `[r0, r1]` from `[...OVERLAPPING, ...SCARF_OVERLAPPING]` whose `offerKey` differs from `avoid`. Randomly assigns `trueRule` and `tieRule` (`rng.chance(0.5) ? [r0, r1] : [r1, r0]`), ensuring over the 3 rounds or across seeds that both hoop-landing (`fits(answer, trueRule)`) and mat-landing (`!fits(answer, trueRule)`) outcomes occur.
  2. Deals 3 distinct `sorted` critters: `1` or `2` fitting **both** `trueRule` and `tieRule` (`placed: 'left'`), and the rest (`2` or `1`) fitting **neither** (`placed: 'out'`).
  3. Deals 3 distinct `loose` critters (all 6 critters distinct by `${kind}${hat}${!!scarf}`):
     - `1` distinguishing critter where `separates(c, trueRule, tieRule)` is `true`;
     - `2` uninformative critters where `!separates(c, trueRule, tieRule)` (preferring one fitting both and one fitting neither when available).
  4. Shuffles `loose` and appends after `sorted`, returning `{ rules: [trueRule], critters: [...sorted, ...loose], placed: sortedPlaces, options: rng.shuffle([trueRule, tieRule]) }`.
  5. Note on `SortRound`: `placed` holds the 3 `sorted` places (`length === 3`), while `critters` holds all 6 (`0..2` sorted, `3..5` loose candidates). `whichCandidateStart = 3`, or store `sorted` first so `s.placed` starts non-null for `0..2` and `null` for `3..5`.
- `whichAnswer(round: SortRound): number`: returns the index in `round.critters` (`3..5`) of the unique critter where `separates(c, round.options![0], round.options![1])` is `true` (used by `hintFor` and `autotouch()`).

## Layout (`layout.ts` and `upright.test.ts`)

- `sortLayout(view, 'which', 1, 3, outside)` lays out 1 central hoop, the leaf mat, 1 paired sign board (`layout.signs[0]`) and 3 loose critters in one bottom row (`layout.loose`).
- Because `layout.signs[0]` holds the `224 × 92` paired board (same size as `butnot`), `upright.test.ts` adds `16` to its `describe.each` list and uses `halfWidth = mode === 'butnot' || mode === 'which' ? 115 : 55`, checking every portrait and landscape view (including caption strip views) with `loose` = `3` and `outside` = `1..3`.
- All 3 loose critters stay above the bottom edge, clear of the mat/hoop, clear of the bottom-left guide (`x - hit.radius > 150`), and at least `2 * hit.radius` apart (`108.8 ≥ 100`).

## Voice, how-to and grown-ups

- `voice.ts` (keyed `sortwhich.*` so all slotted lines use device speech until clips are rendered, then `node scripts/content-barrels.mjs`; all lines under 180 characters):
  - `'sortwhich.ask'`: `['Two rules fit these critters: {a}, or {b}! Tap the critter on the grass that tells them apart.']`
  - `'sortwhich.both'`: `['The {who} is {a} and {b}. Both rules put it in the hoop, so we still can\u2019t tell!']`
  - `'sortwhich.neither'`: `['The {who} is not {a} and not {b}. Both rules put it on the leaf mat, so we still can\u2019t tell!']`
  - `'sortwhich.in'`: `['The {who} is {rule} and not {other}. It went in the hoop, so the rule is {rule}!']`
  - `'sortwhich.out'`: `['The {who} is not {rule}, and it is {other}. It went on the leaf mat, so the rule is {rule}!']`
  - `'sortwhich.done'`: `['You picked the critters that told the rules apart!']`
- `howto.ts` (within the card's 840-character limit):
  - `steps` `{ from: 16, to: 16 }`: `'Two signs fit the critters already sorted. Tap the critter on the grass that goes one way under the first sign and the other way under the second.'`
  - `finish` `{ from: 16, to: 16 }`: `'Find the telling critter in each of three rounds for one sticker.'`
  - `note` `{ from: 16, to: 16 }`: `'Tapping a critter that both signs treat the same way counts one miss and explains why it cannot tell. Two misses glow the telling critter (one hint).'`
- `describeLevel(16)` reads `WHICH_PLAN.name`.
- `coplayHint` appends one sentence: `'For Which Example, ask why the sorted critters fit both signs, and pick one waiting critter that splits them.'`
- **`autotouch()`**: taps `whichAnswer(this.round)` on the grass in each of the 3 rounds.

## Rule tests (`logic.test.ts`)

1. **Solvability and uniqueness:** over 300 seeds across all 3 rounds, every `makeWhichRound` round deals 6 distinct critters, 3 sorted (`1..2` in hoop, `1..2` on mat) where both `options[0]` and `options[1]` satisfy `consistent(sorted, placed, r)`, and 3 loose critters with **exactly 1** satisfying `separates(c, options[0], options[1])` and **2** satisfying `!separates(...)`.
2. **Both outcomes occur:** across seeds, `fits(answer, round.rules[0])` is `true` in some rounds and `false` in others; `offerKey(options)` never repeats in consecutive rounds.
3. **Every pair covered:** all 10 overlapping pairs from `[...OVERLAPPING, ...SCARF_OVERLAPPING]` succeed in `makeWhichRound` without starving.
4. **No regressions:** levels 1–15's plans, `PLANS` length, `preschool` and `prek` ranges/orders, and `school` levels 2–11/12–15 order before 16 are unchanged.
5. **Layout:** `upright.test.ts` covers level 16 across all 9 views (targets `≥ 100`, sign board inside `110..w-110`, clear of guide and caption strip).

## Open decisions

All defaulted so the build proceeds without waiting on the developer:

1. **Tap vs drag for the candidate critter.** Default: tap (`onTap`) so the player checks a critter cleanly on a phone without an accidental drop on bare grass; the game animates the chosen distinguishing critter into the hoop or onto the mat. Alternative: drag to an inspection box; rejected as extra clutter for 3 candidates.
2. **One distinguishing critter vs two.** Default: exactly 1 of 3 loose critters separates the two rules, so random tapping fails 2/3 of the time and `hintFor` always points to a unique answer.
3. **Band placement.** Default: `school` only (`max: 16`, appended at the end of `school.order`). `preschool` and `prek` stay unchanged.

## Build and checks

One slice, one PR, at the [new interaction](../../AGENTS.md#verification-budget) tier (tap-to-test mode on `critter-sort`):

- `npm run typecheck`, `critter-sort` rule and upright tests (`logic.test.ts`, `upright.test.ts`), and `registry` / `lands` / `howto` / `game-docs` tests;
- one filtered scripted play at level 16 (`BATCH_ONLY=critter` or dedicated `critter-sort` check at level 16): tap one uninformative critter (verify miss + explanation, and a repeat tap counts nothing), tap a second uninformative critter (verify glow on the telling critter + 1 hint), tap the telling critter (verify it moves to hoop/mat and winning sign reveals), finish round 3 for one sticker, plus one portrait phone screenshot (`390 × 844`);
- `fingerdemo` at level 16 (`FINGER_ONLY=critter-sort FINGER_LEVELS=16 FINGER_BAND=school`);
- `npm run build`, because `src/content/voice-script.ts` and `src/content/howto.ts` barrels change (`node scripts/content-barrels.mjs`, `npm run game-docs`);
- update `docs/games/critter-sort.md`, `docs/deep-dives/critter-sort.md`, `docs/deep-dives/subjects/data-ai-literacy.md`, `docs/STUDY-BACKLOG.md`, and add a verification entry.
