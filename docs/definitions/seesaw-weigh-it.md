# Seesaw Balance level 18: Weigh It (definition)

**Built 2026-12-01** on `claude/seesaw-weigh-it` ([PR #2609](https://github.com/rjdunlap/neo/pull/2609)). Build notes: unit blocks level the jar at exactly its weight, so the measure step has no over (as at levels 6 and 15); the island pause sheet offers no *Start again* for a child's game, so none was added; the how-to demonstration weighs one jar, since three run past its 75-second limit. The Before, Guess and After readings share one sign line.

Defined 2026-12-01 on `claude/define-weigh-it` ([PR #2605](https://github.com/rjdunlap/neo/pull/2605)) for the [matter study](../deep-dives/subjects/matter.md#candidates-and-recommended-order)'s *Weigh It* row, after Melt and Freeze's sealed jar ([level 9](melt-and-freeze-states.md#level-9--the-sealed-jar), built in PR #2592). **Melting only.** The sealed-bag fizz version stays with its named reviewer ([chemistry study](../deep-dives/subjects/chemistry.md), [recommendations](../deep-dives/subjects/RECOMMENDATIONS.md)).

**What it adds:** one appended level of `seesaw-balance` (`src/games/seesaw-balance/`), level 18 *Weigh It*, school only.
- Levels 1–17, their IDs, pins, plans, the lap–pre-K windows and every existing mode do not change. School becomes `{ min: 6, max: 18, order: [6, 7, 15, 16, 17, 18, 8, 9, 10, 11] }`: 18 follows 17 because it measures (as at 6 and 15) and predicts (as at 17) before the algebra rungs 8–11. Nothing is renumbered. The [Seesaw Balance dive](../deep-dives/seesaw-balance.md)'s non-default *lever distance* alternative named "a level 18"; if it is ever chosen it takes the next free ID instead.
- It adds no band, land, tile, save field, creation slot, couch entry or journal entry. Melt and Freeze already owns the discovery `melt-freeze:sealed-jar`; the existing Seesaw observations (`heavy-down`, `equal-level`) file here as they do at levels 6 and 15, from the balance she makes.
- It moves Melt and Freeze's jar model and jar pictures to shared modules (below) without changing Melt and Freeze's values, look or tests.

## Fun action and learning goal

Level 9 of Melt and Freeze shows a shut jar staying level against a fixed weight. Weigh It turns that into a **measurement she makes herself**, with Seesaw Balance's own action: she weighs a shut jar of ice with unit blocks, says the number, guesses the number after melting, melts the ice with the sun, and reads the number again from the same blocks. *Four blocks before, four blocks now* is conservation stated as a measured number, NGSS 5-PS1-2's before-and-after weight evidence. The known misconception it meets is that a melted or dissolved thing weighs less ([chemistry study](../deep-dives/subjects/chemistry.md) sources); the guess is where she can hold it, and the blocks are what answers it.

The model is the one Melt and Freeze froze, stated plainly: `jarWeight = containerWeight + contentsWeight`, in toy block units. The container is 2 (Melt and Freeze's `JAR.container`); the contents are 1 to 4 small ice cubes of 1 each, and the same water weighs the same once melted. The lid stays shut, nothing is added or taken, and the reading comes from the jar total against the blocks on the other tray, never from her guess or from how tall the contents are drawn. Only weight matters on the trays, as in every level.

## A round, step by step

`PLANS[17] = { mode: 'jar', rounds: 3, name: 'Weigh It: balance a shut jar of ice with blocks, melt the ice, then say what it weighs now' }`. Three rounds make one sticker. `makeRounds` pushes one `SeesawRound` per round: `fixed: [{ kind: 'jar', weight: n, cubes }]`, `offered: blocks(6)`, `answer: n`. `ThingKind` gains `'jar'` and `Thing` gains an optional `cubes`. Round 1 is authored: two cubes, so `n = 4`, Melt and Freeze's own jar, on the left. Rounds 2 and 3 draw cubes from 1–4 with the existing `fresh` rule (a different weight from the last round), so `n` is 3–6, and a seeded side.

1. **Measure.** The jar stands on its tray with the lid shut; six unit blocks wait on the grass; the beam tips toward the jar. She drags blocks onto the other tray until it is level, exactly as at level 6: an over is a miss with `seesaw.too-many`, two overs glow the excess, an under glows the next block after two misses, and each placed block is counted aloud.
2. **Before.** At level the blocks lock (no further drags this round) and three number pads from `numberChoices(rng, n)` ask how many blocks heavy the jar is. A wrong pad is a miss with a gentle boing and `weighit.count`; the second glows the right pad and counts one hint. The right pad puts a *Before* sign with the number on it where level 15 keeps its guess sign.
3. **Guess.** Three new pads, `n − 1`, `n` and `n + 1` in ascending order, ask how many blocks the jar will weigh after the ice melts. Every pad is a free choice, echoed aloud (`weighit.guessed`), and she can change it until she taps the sun. A guess is never a miss.
4. **Melt.** Once a guess is chosen the sun appears in its own spot above the jar's end of the seesaw (one tile, at least 100 units), never over a pad, so every guess stays tappable until the sun is tapped. Tapping the sun hides the guess pads and keeps her guess on a small *Guess* sign beside *Before*, as Melt and Freeze level 9 keeps its guess in view. A tap melts the cubes into a shallow layer of water at the bottom of the jar over about 1.5 seconds, with the lid visibly shut; the beam and the blocks do not move. The pet says `weighit.melted`.
5. **After.** Three number pads from `numberChoices` ask the jar's weight now. The scoring and help match the Before step (`weighit.still` on a miss). The right pad adds an *After* sign beside *Before*, and the pet says `weighit.same`, then compares her guess: `weighit.guess-right` when she guessed `n`, otherwise `weighit.guess-other`. Neither changes misses or hints. The next round starts, or the third finishes through the ordinary sticker shell, including with help.

**Hints.** Pause-menu *Show a hint* follows the step: the measure step glows as level 6 does; Before and After glow the right pad (one hint each, once); at the guess step it says `weighit.hint-guess` and glows the sun once a pad is chosen, counting once per round only when requested, as Melt and Freeze level 9 does. *Start again* restarts the round's measure with the same jar and keeps round totals; a hint already counted at a step does not count again. Misses are overs and wrong Before or After pads. There is no auto-completion.

**Ghost finger.** `seesawTouch` gains `mode === 'jar'` branches from the round's phase: measure uses the level 6 next-block drag; Before and After return `{ kind: 'answer', value: n }`; the guess step taps the `n` pad; the melt step taps the sun. It waits for each step's ready state and follows live positions.

## Art and shared code

- **Jar pictures** move from `src/games/melt-freeze/art.ts` to a new `src/art/jar.ts`: `jarGlassArt` and `jarLidArt` unchanged, plus a new `jarIceArt(cubes, melted)` drawing 1–4 small cubes (Melt and Freeze's ice colours from `src/art/palette.ts`) or a water layer whose height grows with `cubes`. Melt and Freeze imports them from there; its level 9 look is unchanged. The jar scales to sit on a tray like level 15's pumpkin. The sun reuses Melt and Freeze's `sunArt`, moved to the same file.
- **The model** moves from `src/games/melt-freeze/logic.ts` to a new `src/learning/matter/sealed-jar.ts`: `JAR` as it is, and `sealedJarWeight(container, contents)`. Melt and Freeze's `jarWeight` becomes `(c) => sealedJarWeight(JAR.container, JAR.contents[c])` and its tests stay; Seesaw's round weight is `sealedJarWeight(JAR.container, cubes)`.
- Seesaw's `index.ts` imports neither (only `game.ts` and `logic.ts` do), so the lazy split keeps the listing light. The plank stays `drawPlank` from `seesaw-balance/common.ts`.

## Voice, how-to and grown-ups

Every new line uses a new `weighit.` prefix that stays **outside** the voice-clip `PREFIXES` in `scripts/voice-clips/clips.mjs` (as Melt and Freeze's `meltjar` does), so they play on device speech and the build needs no clip render. `ctx.instruct` carries the four step instructions.

| Line | Spoken |
| --- | --- |
| `weighit.measure` | “Here is a shut jar with ice inside. Put blocks on the other side until it balances.” |
| `weighit.before` | “Level! How many blocks heavy is the jar?” |
| `weighit.count` | “Count the blocks on the tray. They balance the jar.” |
| `weighit.predict` | “The sun will melt the ice, and the lid stays shut. How many blocks will the jar weigh then? Tap your guess.” |
| `weighit.guessed` | “You guessed {guess}.” |
| `weighit.test` | “Now tap the sun to melt the ice.” |
| `weighit.melted` | “The ice melted into water. The seesaw is still level.” |
| `weighit.after` | “How many blocks heavy is the jar now?” |
| `weighit.still` | “The same blocks still balance the jar. Count them.” |
| `weighit.same` | “{n} blocks before, {n} blocks now. The ice became water, but nothing left the shut jar, so it weighs the same.” |
| `weighit.guess-right` | “Your guess was right.” |
| `weighit.guess-other` | “You guessed {guess}. It stayed {n}.” |
| `weighit.hint-guess` | “Any guess is fine. Then the sun will test it.” |

Run `node scripts/content-barrels.mjs` after the voice and how-to edits. No line gives real heating directions; the co-play and off-screen lines stay as they are (no heat at home). How-to card, level 18 only: goal *Weigh a shut jar of ice with blocks, guess, melt it, then weigh it again*; steps *Add blocks until level, then tap its weight* · *Tap any guess, then the sun* · *Tap its weight now*; finish *Three jars finish the round, including with help. Guesses are never wrong*; note *The blocks stay on the tray through the melt; ask her what was in the jar before and after.* Check `src/content/howto.test.ts`'s limits when writing it.

## Implementation and proof

- **Rules (`logic.ts`):** the plan, `jar` rounds, the guess and phase record (`measure`, `before`, `guess`, `melt`, `after`) and `seesawTouch` branches. Tests: round 1 is two cubes and `n = 4` equal to Melt and Freeze's `jarWeight('ice')` and `jarWeight('water')`; every seed gives `n` in 3–6 with consecutive rounds different; the reading after melting equals the reading before for every cube count; every guess pad is free and leaves misses and hints unchanged; two wrong pads give one hint; the hint at the guess step counts once per round across *Start again*; the bot finishes every seed at 18 with no misses; school's order and `max` as above, levels 1–17 plans unchanged. `upright.test.ts` already walks every listed level, so 18 joins it: the jar, the *Before*, *Guess* and *After* signs, three pads and the sun fit 390 × 844, the sun overlapping no pad, with targets of at least 100 units, clear of the guide and captions.
- **Tier:** a new interaction in an existing game (the melt step) with shared art and model moved, so: typecheck, the Seesaw Balance and Melt and Freeze unit tests plus the content and journal tests, `npm run build`, one filtered scripted play `BROWSER_SUITE=seesawmeasure SEESAW_LEVELS=18` (one over, one wrong After pad, one hint, a changed guess), `BROWSER_SUITE=fingerdemo FINGER_ONLY=seesaw-balance FINGER_LEVELS=18 FINGER_BAND=school`, and one portrait screenshot. Melt and Freeze level 9's own play is rerun only if its jar pictures look different after the move.
- **Docs:** this level's paragraph on [the game page](../games/seesaw-balance.md) and `npm run game-docs`; the matter study's Weigh It row marked built; a verification entry.

## Source check

- NGSS grade 5 uses before-and-after evidence that total weight is conserved when matter changes, including on heating and melting. The shut jar and the unchanged blocks bound what is compared. [NGSS 5-PS1-2](https://www.nextgenscience.org/pe/5-ps1-2-matter-and-its-interactions)
- Children often expect a melted or dissolved substance to weigh less; measuring the whole closed system before and after is the recommended response ([chemistry study](../deep-dives/subjects/chemistry.md), citing RSC Education's conservation-of-mass article).
- Toy units keep the arithmetic in the school band; they are not real masses, and the pictures never suggest a size-for-weight rule.
