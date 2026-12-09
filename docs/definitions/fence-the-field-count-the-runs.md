# Fence the Field, level 7: Count the runs (definition)

**Status:** defined 2026-12-08 (READY line 2979, docs only, branch `claude/define-fence-the-field-count-runs`, [PR #2975](https://github.com/rjdunlap/neo/pull/2975)) from the [levels 1–4 definition](fence-the-field.md#build-batches)'s later proposal "a *Count the runs* level on the long-run parity rule, with the middle-game safe rails". **Built 2026-12-08** (branch `claude/fence-the-field-count-runs`, [PR #2979](https://github.com/rjdunlap/neo/pull/2979)); the build notes below record what it measured and where it differs.

**Build notes (2026-12-08):** the pool script printed *level 7 Count the runs: 23,771 classes tried, 844 pass, 60 kept*; pools 1–6 are byte-identical. The help line's key is `fence.hint.count` (the game speaks `fence.hint.<kind>`), and the replay line's is `fence.ranOut`. On pool 7 the 152 losing safe rails replay in 4–13 rails; at 0.3 s for quiet rails and 0.6 s for gives and claims the longest is 6.9 s, so 15 of them run past six seconds and the rule test holds them under seven. The half-pace default stays (watching the safe rails run out is the lesson).

**Fun action and purpose:** the same dots and boxes against the pet on the grown-ups' three by three field, started earlier in the game: no plot is ready and several rails are still safe. Every safe rail keeps the plots out of the pet's reach for now, but only some of them win. The question is who will run out of safe rails first, because that player has to open a long run for the other. The learning is the step after levels 2–4: not just "don't hand it over" and "leave two", but planning the quiet middle of the game so that the pet is the one who opens the first long run. This is the control idea behind the long-chain rule.

## Identity, band and placement

- **New level ID 7, `grownup` only.** IDs 5 and 6 are the school-only little field ([levels 5–6](fence-the-field-school.md)), so grown-ups skip them. `LEVELS` in `logic.ts` becomes `{ school: { min: 5, max: 6 }, grownup: { min: 1, max: 7, order: [1, 2, 3, 4, 7] } }` (`order` in `src/progress/difficulty.ts`). Two smooth rounds at 4 step to 7; two struggling rounds at 7 step back to 4. `entryLevels: [5, 6]` stays, so a birthday or pin that carries 5 or 6 into `grownup` still lands on level 1 (`landing`), and school (5–6) never reaches 7. Any test that loops `min..max` for the grown-up band loops `levelsInOrder` instead.
- **Plan:** `{ level: 7, name: 'Count the runs', open: [12, 15], test: 5, field: 'big' }`. `describeLevel(7)`: "Count the runs: pick the safe rail that leaves the pet to open the long run".
- **No layout change.** The field, its targets, the score strip, Help and the upright test are the built three by three ones.
- **Overlap.** Level 2 asks for *a* safe rail, and at level 2 every safe rail is sound. Level 7 is the first level where a safe rail can be wrong. Level 4's leave-two keeps control once it is won; level 7 wins it. Shell Rows has no quiet middle game. Nothing else on the island asks for this.

## What counts as a long run

A **long run** is a run (as the built `runs` reads it) of three or more plots, or any loop. A run of one or two is short: giving it away costs little, so it does not decide control. The words "long run" in the lines below always mean this.

## The level's test

Level 7 adds a fifth test (`test: 5`) to `fits`. A start position passes when:

1. every plot is open, no plot is ready, and the open rails are 12–15;
2. at least two rails are safe; at least one safe rail is sound and at least one is unsound;
3. every sound rail is safe, and at least one give is unsound (the plain mistake from level 2 is still there to make);
4. **the right safe rails win control.** After each sound safe rail, every sequence of sound rails by both sides reaches a first give (a rail of kind `give`) that the pet lays, and when it is laid at least one long run is open;
5. **the wrong safe rails lose it.** After each unsound safe rail, every sequence of sound rails by both sides reaches a first give that she lays, again with a long run open.

Points 4 and 5 are the solve check: they are read with the built solver (`soundRails`, `kindOf`, `runs`), walking sound play with a memo on the position and whose turn it is, exactly as `reaches` does. The test does not use a counting formula. The long-chain rule as a formula (counting posts plus long chains for parity) is how strong players reach the same answer, but this packet does not check it against the solver, so the game never states it as a rule; it appears only as the co-play suggestion below.

**No play-out filters.** Levels 1–3 drop positions whose play-out needs a leave-two or a shortest-run give. Level 7 comes after all three are taught, so it keeps both kinds of turn, and the leave-two and run hints stay as built.

### Pool and probe

The pool script gains plan 7 in `scripts/fence-the-field-pool.mjs`: level 2's sampler (random rails that never complete a plot or lay a plot's third rail) down to a random open count in 12–15, `TRIES` tries, seed `2300 + 7`, the first 60 passing classes kept. Each plan has its own seeded generator, so pools 1–6 stay byte-identical; the build checks that with `git diff`. The script prints the real counts, which the build records in this packet.

A probe on `origin/main` (2026-12-08; level 2's sampler, `Rng(77)`, 30,000 tries over 11–15 open rails, the built `logic.ts` unchanged) found:

| Step | Classes |
| --- | --- |
| Tried (distinct under the eight symmetries) | 16,573 |
| Pass points 1–3 (with 11 open rails allowed) | 7,379, of which only 22 at 11 open |
| Also pass point 4 | 2,228 |
| Also pass point 5 | **544**: 86 at 12 open, 164 at 13, 219 at 14, 75 at 15 |

So the range starts at 12, and a pool of 60 comes well clear of the 20-class floor. Solving a 15-open position cold took at most 11 ms (memo cleared before each). The probe also checked the two things below that the play depends on.

## Turns, misses, hints and voice

Laying rails, the pet's play, the score strip, miss counting (one per distinct unsound rail at a position) and the free repeat are as built.

- **A new hint kind, `count`.** `HintKind` gains `count`, and `PREFER` gains a fifth order for test 5: safe, claim, give, leave-two. Among safe rails, `hint` ranks first a sound safe rail after which point 4 holds (the pet lays the first give, with a long run open). A glowing rail of that kind says **"After this rail, the safe rails run out on my turn, so I have to open a long run."** It is used at level 7 only, on a turn of hers where some safe rail is unsound and the hinted safe rail passes point 4; a sound safe rail that does not pass it keeps the plain safe line ("This rail makes no plot ready."). In the probe's hinted play-outs of all 544 positions, 550 turns had an unsound safe rail and a glowing safe rail; on 549 of them the `count` line was true, and the one that was not came after the first turn and gets the plain line by this rule. **Levels 1–6 keep their hints exactly as built.** Their hinted play-outs do reach such turns later in a round (the probe found 13 at level 2, 1 at level 4 and 41 at level 6, the level-4 one glowing a claim), but those levels have not taught control, so they keep the plain safe line; the build's rule test checks that no `count` hint occurs on pools 1–6.
- **The replay.** *Show me why* is the built replay: best play on both sides until the pet has taken plots and it is her turn again. After an unsound safe rail, that is the rest of the quiet rails, her forced give and the pet's claims. The probe measured 4–13 rails (465 of the 1,457 unsound safe rails replay in 4; 151 replay in 11 or more). So at level 7 the replay lays **safe rails at half the pace (about 0.3 seconds)** and gives and claims at the built 0.6, which the probe estimated would keep the longest under six seconds (the build measured 6.9; see the build notes). Before stepping back, the pet says **"The safe rails ran out on your turn, so you had to open a long run."** when the first give in the replay was hers with a long run open (true of every unsound safe rail at the start, by point 5), then the built "That handed me *n*" and "Now you could only get *n*".
- **Voice.** Two new lines in `voice.ts` (`fence.count`, `fence.ranOut`); the voice coverage test adds both. Device speech covers them until the clips are generated.

Every hinted rail is sound, so the built hint walk (hinted rail at each of her turns, any sound pet rail) ends on her target from every level-7 position; the rule test runs it on pool 7.

## How-to card, ghost finger, co-play

- **How-to card, level 7:** two steps on the seeded position: "Some safe rails are left. Count ahead: who runs out first?" with the hinted rail; then "Pick the safe rail that makes the pet open the long run." The ghost finger follows the hinted rail, as at the other levels.
- **Co-play:** one grown-up counts the long runs aloud before a safe rail is laid, the other checks the count against what the pet does. **Off-screen:** the same middle-game on squared paper, five by five dots, counting long chains before the safe moves run out.

## Build slice

**`fence-the-field 4`, level 7 (grown-up):** after this definition merges.

- **Changes:** `logic.ts` (`LEVELS` with `order`, plan 7, `describeLevel`, test 5 in `fits`, the `count` hint kind and its ranking, a `firstGive` walk shared by the test and the hint), `scripts/fence-the-field-pool.mjs` and `pools.json` (pool `7`), `game.ts` (the half-pace safe rails in the replay and the ran-out line), `voice.ts`, `howto.ts`, `docs/games/fence-the-field.md` and `npm run game-docs`.
- **Checks (a new level on the existing interaction):** `npm run typecheck`; `npx vitest run src/games/fence-the-field src/games/registry.test.ts src/content/lands.test.ts src/content/howto.test.ts src/content/game-docs.test.ts`, with new cases: every listed level-7 position passes test 5, classes distinct under symmetry, pools 1–6 unchanged, the hint walk on pool 7, every `count` hint on a hinted play-out passes point 4, no `count` hint on pools 1–6 (their hint kinds unchanged), the ladder (4 steps up to 7, 7 down to 4, 5 and 6 pinned into `grownup` land on 1, school never reaches 7), and voice coverage. **Browser:** one filtered `BROWSER_SUITE=fencethefield` play at level 7 at 390 × 625 with captions: lay one unsound safe rail (the replay, the ran-out line, the step back), lay it again (no new miss), follow Help, finish with one sticker; one upright screenshot; `BROWSER_SUITE=fingerdemo FINGER_ONLY=fence-the-field FINGER_LEVELS=7`. `npm run build` only if shared files change.

## Open decisions

Each has a default the build uses; none waits on the developer.

1. **Say the long-chain formula?** Default: no; the test and lines use who runs out of safe rails, checked by the solver. Alternative: a later level that states the post-and-chain count, once a rule test shows it agrees with the solver on every pool position.
2. **Loops.** Default: a loop counts as long, as the solver's answers in the probe allowed. If the build's pool shows a loop position where the line misleads, that position fails point 4 or 5 and is not listed.
3. **Replay length.** Default: half-pace safe rails. Alternative: skip straight to her forced give with a short "...and the safe rails run out" line; not chosen, because watching the safe rails run out is the lesson.

## Source check

Nothing new was opened. The [Dots and Boxes article](https://en.wikipedia.org/wiki/Dots_and_boxes) check in [levels 1–4](fence-the-field.md#source-check) records that the player who first opens a long chain usually loses, which is the idea this level teaches; the level's answers come from the game's own solver, not from the article. The probe counts above were read from a scratch script run against `logic.ts` on `origin/main`; the build's pool script produces the recorded counts.
