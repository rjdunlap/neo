# Observatory Files: seeded chart cases (definition)

Defined 2026-12-07 from the [Observatory Files](observatory-files.md#later) later note: "Seeded cases (beyond these four authored ones) need a generator that proves a unique answer or a true ambiguity." This file is that generator for the three **chart** levels (1 *The worked case*, 2 *The open case*, 3 *The season file*). It adds no level, no art, no words and no band: a replay of levels 1–3 deals a fresh case built from the same model, the same record marks and the same question pictures. Levels 4 (*The cluster file*) and 5 (*The two-view file*) stay authored here; their own seeds would need their own pool proof and are left for later.

**Why:** today a grown-up who replays level 2 meets the same three notches and the same two drawings, so the second play is memory, not evidence. The skill the game teaches (keep two settings while both fit, then ask what tells them apart) only shows when the case is new.

## When a seed is dealt

- **Authored first:** the authored case plays when `ctx.demo` or `ctx.lesson` is set, and on the first play of each level in a run of the app (`authoredShown`, the module-level set that Far Lights, Drift Cards and Melt and Freeze use). Every later play of levels 1–3 deals a seeded case from `ctx.rng`.
- **Never the authored case again:** the seeded pools below exclude each level's authored case.
- `caseFor(level)` keeps returning the authored case (tests, game page, how-to card); a new `seededCase(level, rng)` deals; `CaseRound` takes the `Case` it plays instead of building it from the level.

## The vocabulary (what the scene can already draw)

Everything uses the existing model in `logic.ts` (`ALL_SETTINGS`, `fits`, `helps`, `answerFor`) and only facts `drawFact` already draws:

- **Record facts:** a pattern showed (tick) or did not (cross); at level 1 also *showed straight above the still star* (`at: 0`, the up arrow).
- **Question facts (nine):** *Was the {pattern} showing?* (`show: true`), *Was the {pattern} behind the tree?* (`show: false, cover: 'tree'`) and *Was the {pattern} straight above?* (`show: true, at: 0`), for each of the three patterns. No hill-cover question: with no tick or cross on a question card it would look like a plain *showing?* card. A question equal to an open record fact is never offered.
- A case is three distinct settings of the sixteen, one of them the answer.

## Level 1 shape, *the worked case*

- **Record 1** is the answer's whole drawing: one fact for each pattern, the ones that showed first (Zigzag, Ring, Ladder order), then the ones that did not.
- Exactly **two** candidates fit Record 1 (the answer and one other), so *Can't tell* is right and opens Record 2.
- **Record 2** is one *showed straight above* fact, true at the answer and false at the other survivor.
- **Unique answer:** Records 1 and 2 together fit **only the answer among all sixteen settings**, as the authored case states.
- **Pool:** 172 cases including the authored one (171 seeded), over five answer settings: `0/hilltop` 44, `3/hilltop` 44, `5/hilltop` 44, `3/dock` 26, `0/dock` 14. Record 2 names the Zigzag in 58, the Ring in 44 and the Ladder in 70.

## Level 2 shape, *the open case*

- **Record 1** is one plain fact (a pattern showed, or did not) that **all three** candidates fit.
- **Record 2** is one plain fact about a different pattern that **exactly two** candidates fit, the answer among them; the third is the one a claim can miss on.
- **True ambiguity:** the two survivors both fit both records, so *Can't tell* is right.
- **Questions:** three of the nine, **exactly two helpful** and one unhelpful. A question is **helpful** when `helps` says its answer differs between the survivors **and** its drawn answer (`answerFor`) leaves only the answer among the candidates. It is **unhelpful** when `helps` is false; it is answered "Yes. Both still fit." or "No. Both still fit." as today.
- **Never offered:** a question that `helps` but whose drawn answer does not decide. This happens with *straight above?* when the answer is "no": `answerFor` draws the pattern's real state ("it showed"), which the other survivor may also fit, so the new record would not close the case. The scratch enumeration found 532 such question slots at level 2 and 36 at level 3.
- **Pool:** 3,398 cases including the authored one, over fourteen answer settings (118 to 732 per setting; `2/hilltop` and `6/hilltop` have none).

## Level 3 shape, *the season file*

Level 2's rules, plus the season file's own point:

- The candidate Record 2 rules out **shares the answer's dial notch and stands at the other viewpoint**, so the only thing that removes it is where the watcher stood (authored: I shares G's season from the hilltop).
- **Questions:** exactly **one** helpful and two unhelpful, with level 2's meaning of helpful and the same never-offered rule.
- **Pool:** 1,539 cases including the authored one, over twelve answer settings (65 to 192 per setting; `1/dock`, `1/hilltop`, `4/dock` and `4/hilltop` have none).

## Dealing a seed

1. The pools are built once per level when first needed, by enumerating every triple of settings, answer, record pair (or the level 1 drawing and straight-above fact) and question set under the rules above, and dropping the authored case. This is a few hundred thousand cheap `fits` calls; no stored table.
2. Pick an **answer setting** uniformly among those the level's pool has, then a case uniformly among that setting's cases, so the common `5/dock` (732 at level 2) does not crowd out the rest.
3. Shuffle the three candidates into notch order (letters stay the level's: A–C, D–F, G–I) and shuffle the three questions; `answer` follows the shuffle.
4. Records keep their order; `openAtStart` stays the level's (1 at level 1, 2 at levels 2–3).

The pool counts above come from a scratch enumeration run against `src/games/observatory-files/logic.ts` on `origin/main` (2026-12-07) with `node --experimental-strip-types`. A case counts as its unordered candidate set, its answer, its records and its unordered question set.

## Checks for the build

- **Rule tests (over every pool entry, not samples):** level 1: Record 1 leaves exactly the answer and one other, Record 2 removes the other, both records leave one setting of sixteen; levels 2–3: Record 1 fits all three, Record 2 leaves exactly two including the answer, the helpful-question count is 2 (level 2) or 1 (level 3), each helpful question's drawn answer leaves only the answer, and no offered question `helps` without deciding; level 3: the ruled-out candidate shares the answer's `h` with the other view. Pool sizes as above minus the authored case; no pool entry equals the authored case; no question equals an open record fact; every fact is one `drawFact` draws (no hill-cover question, `at` only 0).
- **Dealing:** over many seeds `seededCase` covers every answer setting the pool has; letters and `openAtStart` match the level; following `hintAction()` on a dealt case finishes with no miss and no hint, and the existing accounting tests pass on dealt cases as on authored ones.
- **Authored first:** first play, `demo` and `lesson` get `caseFor(level)`; a second play of the same level in the run gets a seed. Levels 4–5 always authored.
- **Check tier:** existing-game extension, logic and one game.ts line: `npm run typecheck`, the `observatory-files` rule tests, `npm run lint` and `npm run format:check`, and one upright phone screenshot of a seeded level 2 case. No browser suite (the scene and its targets do not change).
