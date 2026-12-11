# Fence the Field, level 8: Play it out (definition)

**Status:** built 2026-12-10 (PR #3154); defined 2026-12-10 (READY line 4890, docs only, branch `claude/define-fence-the-field-play-it-out`, [PR #3149](https://github.com/rjdunlap/neo/pull/3149)) from the [levels 1–4 definition](fence-the-field.md#build-batches)'s later proposal "a *Play it out* level from an empty field against a pet that sometimes misses a leave-two, completing on any finish".

**Fun action and purpose:** one whole game of dots and boxes against the pet on the grown-ups' three by three field. It starts from an empty field and runs to the last rail. Levels 1–7 each hand her one decision from a prepared position. Here she meets them in the order a real game brings them: quiet safe rails, then the count of who runs out of them first (level 7), then the short runs (level 3) and the leave-two (level 4). The pet plays its endgame well but sometimes forgets to leave two. When it slips, it says so and opens the next run for her, so she sees from the other side why the leave-two matters. The round counts on any finish: there is no target to reach and no step back.

## Identity, band and placement

- **New level ID 8, `grownup` only.** `LEVELS` in `logic.ts` becomes `{ school: { min: 5, max: 6 }, grownup: { min: 1, max: 8, order: [1, 2, 3, 4, 7, 8] } }`. Two smooth rounds at 7 step up to 8, and two struggling rounds at 8 step back to 7. `entryLevels: [5, 6]` stays unchanged, so school (5–6) never reaches 8. A pin that carries 5 or 6 into `grownup` still lands on 1.
- **Plan:** `{ level: 8, name: 'Play it out', open: [24, 24], test: 5, field: 'big', whole: true }`. `Plan` gains an optional `whole?: true`, read in three places only. The pool script and its tests skip a `whole` plan. The scene branches before `pickStart`, which takes a pool and is not called at level 8: the round starts on the empty field. The scene also runs the rules below, and skips the round-start target line (`fence.target.n` at `game.ts:136`) and the "You can get *n*" goal text (`game.ts:371`) until the horizon. `test: 5` means level 8 uses level 7's hint preferences (`PREFER[4]`, with the `count` kind).
- **`describeLevel(8)`:** "Play it out: a whole game from an empty field; the pet sometimes forgets to leave two".
- **No pool.** `pools.json` gains no key, and pools 1–7 stay byte-identical (the build checks with `git diff`). `fits` is never called for level 8. The pool tests loop over the plans that are not `whole`.
- **No layout change.** The field, its targets, Help, the upright test and the land tile are the built ones. The score strip changes what it says (below), not where it sits.
- **Overlap.** Levels 1–4 and 7 are prepared positions with a target and a step back. Level 8 is the only level that starts empty, the only one where the pet can play below its best, and the only one with no target. Shell Rows has no whole-game level. Nothing else on the island plays a full game against the pet.

## Why the round has a horizon

The built solver (`value`, with a `Map` memo) solves a start of up to 15 open rails in a unit test. A whole game starts with 24. A scratch probe on `origin/main` (2026-12-10, desktop Node, its own seeded generator and play policies, `logic.ts` unchanged) measured:

| What | Measured |
| --- | --- |
| Solving the empty field in full (a 2²⁴-entry typed-array memo written for the probe) | 8.8 seconds; the first player gets **3 of the 9 plots** with best play on both sides, and every first rail is equally good |
| Solving cold, by open rails, on positions reached by random safe rails (15 positions each) | 15 open: median 17 ms, worst 44 ms · 16: 42, 104 · 17: 95, 134 · 18: 203, 455 |
| Where the safe rails run out, from 400 random safe-only games | 10 open in 46 games, 11 in 161, 12 in 155, 13 in 35, 14 in 3 |
| At 16–17 open, how many rails the solver would call sound | 251 of 2,012 gives are sound; 2,022 of 2,938 safe rails are unsound |

So the round has a **horizon at 15 open rails**. Above it, nothing is judged. Whether a rail is sound cannot be known there without a solve too slow for a phone, and the last row shows that "safe" and "sound" differ there more often than not. At 15 open rails or fewer, the built solver judges every rail. The safe rails always run out at or below the horizon, so the middle-game decision of level 7 always falls inside it.

## The round

- **Start.** `clearSolver()` at the start of every level-8 round, since each game explores a new part of the field and the memo would otherwise grow without bound. The field is empty, and **the pet lays the first rail.**
- **Above the horizon (more than 15 open rails).**
  - **The pet:** if a plot is ready, it claims it (and lays again). Otherwise it lays a random safe rail (`ctx.rng`). If no safe rail exists, it lays the give into the shortest run. The probe never saw this happen above the horizon, but the rule covers it.
  - **Her:** any rail is accepted. No rail counts a miss, and no boing plays.
  - **The strip** shows her plots and the pet's plots only.
- **Crossing the horizon.** The first time the field reaches 15 open rails or fewer, the scene solves it before the next mover acts. If the pet moves next, the solve runs inside its paced pause. If she does, it runs during the laid rail's own animation (or her claim's), before her next touch is accepted. Two probes timed the cold solve at 15 open on desktop: at most 44 ms over 15 sampled positions (the table above), and at most 90 ms over the 300 crossings of the whole-game probe. A phone may be several times slower; the pause hides that either way. The browser play records the time it sees, which is desktop time, not a phone's. The pet says **"Now the field is small enough to count."** (new line `fence.countNow`) followed by the built "You can get *n*". From here the strip shows "You can get *n*", where *n* is her plots so far plus `best` of the position when it is her turn, or plus the open plots minus the pet's `best` when it is the pet's turn.
- **At or below the horizon.**
  - **The pet** plays from `petChoices`, the built sound rails that prefer a claim, chosen with `ctx.rng`, except for the slip below.
  - **Her unsound rail** gets the gentle boing and counts one miss per distinct unsound rail at a position, as built. **The rail stays.** There is no *show me why* replay and no step back. The spoken hint is the built `hint()` for the position *before* her rail. Its rail glows briefly where it still lies open, and its built line is said: "This rail makes no plot ready.", the run line, the `count` line or the leave-two line. So she hears what the better rail was and why. Then the game goes on, and the pet says the built "You can get *n*" with the new, lower *n* after the turn passes. The second counted miss gives one assisted hint on her next turn, as built.
- **Finish.** On the last rail, the built finishing line for the split ("Five for you, four for me", for each split of nine) and `ctx.finish` with the round's misses and hints. Every finish completes the round, whatever the split, with one sticker.

### The slip

On a pet turn at or below the horizon where a plot is ready and `turnEndsOnLeaveTwo` holds (every sound way to play the turn ends on a leave-two), the pet **slips with chance ½** (`ctx.rng`, once per such turn). It claims every ready plot, then lays its best rail from what is left (`petChoices` of the new position). Before that rail, and only when that rail is a give, it says **"I took them all, so now I have to open the next run for you."** (new line `fence.slip`). After the turn passes it says "You can get *n*" with the higher *n*.

The probe ran 400 rounds with the pet laying first and the slip at ½, under two policies for her. After all 199 slips the field still had rails open, and every one of the pet's `petChoices` was a give. So whichever rail the pet picks, the line is true. The guard keeps it true if the build's rounds ever find otherwise. The build's rule test checks every choice, not only the first.

- **She plays every sound rail from the horizon on** (the hint): 8 slips in 400 rounds. The pet rarely gets a long run to take when she keeps control.
- **She plays the claims, then random safe rails:** 191 slips in 190 rounds. Each slip raised her best by 1 plot (99 times), 2 (49), 3 (27) or 4 (16).

So the slip works as a comeback when she has lost control. It is rare against good play and common against loose play, and it is how the level shows the leave-two from the losing side.

### Who lays first

The empty field favours the second player (3 of 9 for the first, with best play), and random safe openings carry that advantage into the horizon. In the probe's 300 rounds per row:

| Opening | She plays sound rails from the horizon | She plays claims, then random safe rails |
| --- | --- | --- |
| The pet lays first | she ends with five or more plots in 290 rounds | 106 |
| She lays first | 24 | 8 |

So **the pet always lays first.** A grown-up who plays the endgame well wins most games, and one who plays loosely still wins a third of them, helped by the slip. The open decisions below keep the alternative.

## Hints and lines

- **Help at or below the horizon** is the built hint with level 7's preferences: a sound rail, preferring a safe rail, then the `count` kind where some safe rail is unsound and the hinted one wins control, as built at level 7. The hint walk holds from every position the round can reach at the horizon: hinted rails for her and any rail the pet's rules allow, slips included, end with her on at least the *n* the strip showed at that point. A slip only adds to *n*, so the walk checks the result is at least *n*, not exactly *n*.
- **Help above the horizon** glows a claim when a plot is ready ("Close this plot: it has three rails."), otherwise a safe rail chosen with `ctx.rng` ("This rail makes no plot ready."). Each line is literally true of the rail it glows. Neither claims the rail is the best one, because above the horizon that is not known. Hints are counted as built.
- **Voice.** Two new lines in `voice.ts`: `fence.countNow` and `fence.slip`. All the other lines are built: targets 0–9, the hint lines, the turn-pass lines and the finishing splits. The voice coverage test adds both. Device speech covers them until the clips are generated. Nothing says "beat", "lose" or "win".

## How-to card, ghost finger, co-play

- **How-to card, level 8:** two steps on the seeded field just after the pet's first rail. The first says "A whole game. Lay safe rails until the field is small enough to count", with a safe rail glowing. The second says "Then count who runs out first, and leave two at the end of a long run." The ghost finger follows the hinted rail, which on that field is a safe rail.
- **Co-play:** two grown-ups take turns as her, passing the phone at each of her turns. Whoever lays the rail that crosses the horizon guesses *n* before the pet says it.
- **Off-screen:** the same game on squared paper, four by four dots, first to five. On paper, the player who lays second is the one who has the edge.

## Build slice

**`fence-the-field 5`, level 8 (grown-up):** after this definition merges.

- **Changes:**
  - `logic.ts`: `LEVELS` with 8 in `order`, plan 8 with `whole`, `describeLevel`, and `pickStart` for a `whole` plan. It also gains two exported helpers that the scene and the tests share: `HORIZON = 15`, and `petOpening(mask, rng)`, the pet's rail above the horizon.
  - `scripts/fence-the-field-pool.mjs`: skip `whole` plans.
  - `game.ts`: the round's phases, the crossing solve, the slip, a strip with no target until the horizon, and no step back at level 8.
  - Also `voice.ts`, `howto.ts`, `docs/games/fence-the-field.md` and `npm run game-docs`.
- **Checks (a new level on the existing interaction):** `npm run typecheck`, and `npx vitest run src/games/fence-the-field src/games/registry.test.ts src/content/lands.test.ts src/content/howto.test.ts src/content/game-docs.test.ts` with these new cases:
  - pools 1–7 unchanged, and no pool for 8;
  - over at least 60 seeded rounds: above the horizon, the pet never lays a give while a safe rail exists; at or below it, every pet rail is sound except the claims and the next rail of a slip; after every slip, every rail in the pet's `petChoices` is a give; and the hint walk from each round's horizon position ends at or above the strip's *n*;
  - every round ends with all nine plots owned;
  - the ladder: 7 steps up to 8, 8 steps down to 7, school never reaches 8, and 5 or 6 pinned into `grownup` lands on 1;
  - voice coverage.
- **Browser:** one filtered `BROWSER_SUITE=fencethefield` play at level 8 at 390 × 625 with captions:
  - see the empty field and the pet's first rail;
  - press Help above the horizon (a safe rail glows);
  - cross the horizon (the count line; record the solve time);
  - lay one unsound rail (boing, the better rail glows with its line, the rail stays, the lower *n*), then follow Help once;
  - finish with one sticker.

  Then one upright screenshot, and `BROWSER_SUITE=fingerdemo FINGER_ONLY=fence-the-field FINGER_LEVELS=8`. Run `npm run build` only if shared files change.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Who lays first.** Default: the pet, which the probe shows makes the round winnable for a careful grown-up. Alternatives: alternate by round, or let her choose by tapping "You start" or "I start". Not chosen, because laying first loses on this field with best play, and a choice whose answer is always the same is not a meaningful one.
2. **A step back on an unsound rail.** Default: none, so the round is one game played through. The rule that mistakes teach is met without a replay: the boing, the glow and the spoken line of the rail she could have laid, then the falling *n*. Undo or replay belongs to the revision puzzles, and levels 1–7 keep both. Alternative: the built *show me why* and step back here too. Not chosen, because the round would then end on her best every time and leave nothing for the slip to change.
3. **The slip rate.** Default: ½ on each turn where it can happen. It is rare against good play anyway (8 slips in 400 rounds). The build records how often its seeded rounds slip.
4. **Where the horizon sits.** Default: 15 open rails, the largest count the built level-7 pools already solve. The crossing solve always runs inside a pause, never on a touch. If 15 still proves slow on a real phone, a later change lowers the horizon. Below 15, though, the level-7 decisions at 12–15 open would fall outside it.

## Source check

Nothing new was opened. The [Dots and Boxes article](https://en.wikipedia.org/wiki/Dots_and_boxes) check in [levels 1–4](fence-the-field.md#source-check) records the rules, the double-cross and that it reports no board as solved. The finding here, that the first player gets 3 of 9 plots on the three by three field, comes from the probe's own full solve, not a source. The game never states it to the player, except as the co-play hint that the second player has the edge. The probe counts above come from a scratch script run against `logic.ts` on `origin/main`. The build's rule tests produce the counts it records.
