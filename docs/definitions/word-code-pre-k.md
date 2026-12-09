# Word Code, level 5: Three pictures (definition)

Defined 2026-12-08 from the open item in the [Word Code definition](word-code.md#settled-and-open) ("a younger opening with spoken letters"), PP9 of the [puzzle-pages study](../deep-dives/subjects/puzzle-pages.md#build-slices-in-order). **Built 2026-12-08** (PR #3021; [game page](../games/word-code.md#design-notes)). Defined as docs only, with no code or device evidence. It extends the built game ([game page](../games/word-code.md)) and keeps its marks, `score()`, tries, hint, ghost finger and finish unless this page says otherwise.

**Fun action and purpose.** Three pictures sit in a row and one of them is hiding. She taps letters from a small tray to build a word, and every try comes back marked letter by letter with the built check, dot and cross. Every letter she taps is said aloud, and a tap on a picture says its word and then spells it. The learning purpose is **using a mark on one letter to rule pictures in or out**: a cross on C says every picture with a C is not the one. Hearing letter names while she builds is the way in. It makes no phonics, letter-name or reading claim; a person can watch whether she starts to say "no C, so not the cat and not the cow".

## Identity and overlap

Rechecked 2026-12-08 against the catalog and `git log origin/main`. Two pre-K games already use three-letter picture words:

- [Crossword](../games/crossword.md) levels 1–2 ask her to fill the blank squares of known pictured words from a letter bank.
- [Letter Trails](../games/letter-trails.md) *Little words* has her draw a word's letters.

In both she builds a word she has been given. Here the word is **unknown**, and the marks on each try are the evidence for which picture it is. That action, finding a hidden word from letter-by-letter marks, is Word Code's and no pre-K game has it, so this is a new level of Word Code, not a new game. The interaction (tray, check button, marked rows) and the solver are the same as levels 1–2; only the number of pictures, the speech and the miss rule change.

## What the search found

Every set of two and of three words from level 1's pool (`POOL3`: CAT, DOG, PIG, HEN, COW, FOX, LOG, NET, SUN, BEE) was checked with the built `trayOf`, `candidateTries`, `score` and `consistent` (a throwaway vitest script over `src/games/word-code/logic.ts`, not committed):

- **Two pictures:** 45 sets, trays of 4 to 6 letters. In 30 of them the two words share no letter, and in every set the wrong word's try already leaves the other one. The marks never have to be read: the round is "pick the other one". **Two is ruled out.**
- **Three pictures:** 120 sets, trays of 5 to 9 letters (always within the built limit of 12), and a candidate-only solver never needs more than three tries. 93 sets have two words that share a letter. In **91** of them, for every hidden word, at least one wrong picture's try has marks that leave exactly one picture standing. Example: CAT, DOG and PIG with CAT hidden; DOG comes back with three crosses, and the cross on G rules out PIG too. A set with no shared letter never does this, because each wrong try then only rules out itself.
- So the generator keeps a three-word set only if **every hidden word has such a telling wrong try**. About three sets in four pass, so the existing bounded redraw is plenty. Since the marks then always say something about another picture, reading them is worth something on every round.

## Bands and ladder

- **Level ID 5**, the next free stable ID (`PLANS` ends at 4). No saved level or pin is renumbered.
- `prek: { min: 5, max: 5 }`. Pre-K plays only level 5, as Sum Crates' [pre-K entry](sum-crates-two-fruit.md#bands-and-ladder) does. It does not step up to level 1, which has four pictures, no letter speech and the full miss rule.
- **School is unchanged** (`{ min: 1, max: 2 }`). Putting 5 first in school's order would start every new school player one rung below the level 1 they already manage.
- `entryLevels: [5]` on the module (`GameModule.entryLevels` in `src/games/types.ts`), so a saved 5 carried into school or grown-up (a birthday, a pin) starts that band at its easiest level, not "above the top".
- `bands: ['prek', 'school', 'grownup']`.
- `PLANS[5]`: `{ picture: true, letters: 3, pool: POOL3, candidates: 3, spoken: true, name: 'Three pictures: three letters, three pictures, one hidden, every letter said' }`. `candidates` defaults to 4 and `spoken` to false on the other plans.
- `describeLevel(5)` is that name.

## Code traps the build must fix

These are places where the built code assumes four candidates or a school-or-grown-up game:

- `schoolSet` takes `slice(0, 4)` and its fallback takes the pool's first four. Read the count from `plan.candidates`. Level 5's fallback is a fixed telling set: CAT, DOG, PIG with CAT hidden.
- `goodSet` checks only the tray and tries bounds. At level 5 it also needs the telling-try rule above (a new pure `tellingSet(words)` in `logic.ts`).
- `wordLayout` places pictures at `(i - 1.5) * 118`, which centres four. Centre on the candidate count `(i - (n - 1) / 2) * 118` (it needs `candidates` in its `Pick`). Nine tray letters take the same four-wide grid (rows of 4, 4, 1).
- `start()` picks the instruction key from `plan.picture`, so level 5 would say school's line. Level 5 gets its own key.
- `submit()` counts any `ignoredMarks` entry. At level 5 only the `absent` kind counts (below).
- In `howto.ts` the `from: 3` keyboard step would apply to level 5. Give it `to: 4` as well.
- `upright.test.ts` lists levels `[1, 2, 3, 4]` twice. Add 5. Its floor already follows `plan.picture` (100 units), which is right for level 5.
- `grownup-thumbs.test.ts` reads `PLANS[3]` by ID, so it needs no change.

## The round

- **Board.** Three distinct picture cards from `POOL3`, one hidden, seeded with `ctx.rng`. The set is redrawn until `goodSet` and `tellingSet` both hold, so the tray has at most 9 letters.
- **Spoken letters.** A tap on a tray letter adds it to the row as built **and says the letter's name**. The letter is passed uppercase, following Crossword's `cw.letter` convention. This costs nothing and is never counted. Each 100-unit tray tile keeps its immediate pop.
- **Pictures spell.** A tap on a picture says its word and then its letters ("cat: C, A, T"), free, as a model she can copy.
- **Read-back:** each try's marks are read as built ("C is not in it. A is in the right place.").
- **Misses.** Level 5 counts only the simplest ignored mark: **a letter used again after a cross still on screen said it is not in the word** (`kind: 'absent'`). That is the deduction this level teaches. A letter put back in a spot a dot ruled out, or a dropped check, is about where a letter goes, which the three-letter picture words rarely need at this age. Those are free here: no boing, no count. They stay misses at levels 1–4. An absent miss works as built: the try still plays, it counts one miss (never more than one a try), the gentle boing sounds and the pet says "Look back at the marks: the C is not in the word." After two misses the ruled-out tray letters dim and the light bulb glows. A try that is not one of the pictures, or not a word at all, is never a miss in itself.
- **Hint, finish:** as built. The bulb shows one letter of the hidden word in its place and names it, counted once a press. The round ends when she builds the hidden word, with one sticker through `ctx.finish({ misses, hints })`, with or without help. The number of tries is never counted.

## Words for a younger player

New keys in `voice.ts`, under a new `wclittle.` prefix (each under 180 characters). They use device speech until a Better voice line adds clips; the letter names stay on device speech, and no claim about how a device says a letter is made before the [parked](../DEVICE-CHECKS.md) speech check.

- `wclittle.instruct` (through `ctx.instruct`): "Which picture is hiding? Tap letters to make a word. A check means right place, a dot means another place, a cross means not in it."
- `wclittle.letter`: "{letter}"
- `wclittle.spell`: "{word}: {letters}." The game passes the word lowercase and the letters uppercase, comma-separated.
- The read-back, absent-miss, hint and found lines are reused as built (`wc.readout`, `wc.ignoredAbsent`, `wc.hint`, `wc.found`).

**How-to card.** A level-5-only step (`from: 5, to: 5`): "Three pictures, one hiding. Tap a letter to hear it, or a picture to hear its word spelled. Build a word, then tap the check." The keyboard step becomes `from: 3, to: 4`. The note gains: "On level 5 the only miss is using a letter again after a cross said it is not in the word."

## Rule tests (`logic.test.ts`)

1. Over a fixed seed set at level 5: three distinct words from `POOL3`, the hidden word among them, a tray of at most 9 letters, `candidateTries` at most 3, and for the hidden word at least one wrong candidate whose marks leave exactly one consistent candidate.
2. `tellingSet` enumerates all 120 three-word sets: exactly the 91 found above pass, and no set without a shared letter passes.
3. `planFor(5)` and `describeLevel(5)` are level 5's own, and levels 1–2 still draw four candidates.
4. Band table: pre-K's range is 5 only (stepping either way stays at 5); school's first level is still 1 and does not list 5; a saved 5 lands on school's and grown-up's easiest level through `entryLevels`.
5. Level 5's miss filter: over seeded histories, only `absent` entries of `ignoredMarks` count, and a try with only `spot` or `check` entries counts nothing.
6. The ghost finger (`autotouch`, building the hidden word from the tray) finishes level 5 with no misses and no hints, and the upright layout test passes at level 5 on every view.

## Land

Word Code's land is **Lantern Lake**. No Lantern Lake game lists `prek` today. With this level alone, its pre-K side shows **1 game, the host and the signpost** (3 spots, one page, under `LAND_SPOTS` = 13). If Sum Crates level 5 (Next ten, [definition](sum-crates-two-fruit.md#land)) is built first, the pre-K side shows 2 games. Its school and grown-up sides are unchanged, since Word Code is already on them. Pre-K players also reach it from their home spot, which lists every game for their age and younger. The lands tests confirm the counts at the build. Moving either game to a pre-K land is not part of this slice: if the phone playtest finds pre-K players never reach Lake games, that is a land decision for its own line, as the Sum Crates definition says.

## Settled and open

**Settled here:** level 5, pre-K only; three pictures from level 1's pool, kept only when the marks always tell about another picture; spoken letters on every tray tap and a spelled word on a picture tap; only the absent mark counts as a miss; Lantern Lake.

**Open, not blocking:** spoken letters at school levels 1–2 too (a one-line change once level 5 is played); lowercase letters; more three-letter picture words as more are drawn; whether pre-K players need a rung between level 5 and level 1 (three pictures with the full miss rule).

## Build batch

One build line, after this definition merges: `word-code` level 5 *Three pictures* (pre-K entry): `PLANS[5]` with `candidates` and `spoken`, `tellingSet`, the code traps above, the letter and spelling speech, the level-5 miss filter, voice lines and how-to steps, band table and `entryLevels`, rule and upright tests, then `npm run game-docs`. New-level tier: typecheck, the game's rule tests, one browser play of level 5 and `fingerdemo` at it.
