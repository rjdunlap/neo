# Seed Travelers

<!-- generated: from src/games/seed-travelers; edit the text below the end mark (npm run game-docs) -->

**ID:** `seed-travelers` · **Land:** Rainbow Meadow · **Ages:** toddler–school · **Challenge:** noticing · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** science, observation, cause and effect, living things

| Band | Levels, easiest first |
| --- | --- |
| toddler | 1–2 |
| preschool | 1–3 |
| pre-K | 2–4 |
| school | 3–7 |

| Level | Plays like |
| --- | --- |
| 1 | A seed rides the breeze |
| 2 | A hitchhiker |
| 3 | Try both |
| 4 | Change one thing |
| 5 | A new way to travel |
| 6 | Two patches, several plans |
| 7 | What would tell us? |

<!-- end generated -->

**Starts as:** tap the bellows and a fluffy seed drifts to the tray

**Grows into:** load a hooky seed on a furry critter, then try both seeds with either helper; then a corky seed with an airy coat that a stream floats to an island; then plan each seed's trail over a small map of stops and patches and run it leg by leg; at the top, a night mystery where she picks the test that tells two helpers apart

## Design notes

*Levels 1–3 · slice 2 of the [life-science study](../deep-dives/subjects/life-science.md), [definition](../definitions/seed-travelers.md).* A lit patch, a tray and two kinds of seed: a fluffy plume that catches the wind and a hooky burr that catches on fur. Level 1 *A seed rides the breeze* (toddler 1, preschool 1): tap the bellows and the plume drifts in an arc to the tray; the bellows becomes Replay, and after the first arrival a bobbing Finish basket ends the round. Level 2 *A hitchhiker* (toddler 2, preschool 2, pre-K 2): tap the burr and it hops on a furry critter, a close-up shows the hooks in the fur, tap the critter and it walks to the tray where the burr drops off. Level 3 *Try both* (preschool 3, pre-K 3): a plume and a burr, a bellows and a critter; choose a seed and a helper in either order and the trip runs. A pairing that does not travel (the burr and the bellows, the plume and the critter) ends with the seed back on the patch and a spoken reason; each tried pairing fills a cell of a 2 by 2 picture board; the round ends when both seeds are in the tray.

**Misses and help.** No misses at any level: a seed that stays is a result, not a mistake. Show a hint counts once per support task; after two stays in a row the right helper glows for free. Replay is always free. The help glow does not take taps (it is `eventMode: 'none'`; found when a glow over the carrier swallowed taps).

**Registration.** Home land Rainbow Meadow (its 16th game; the lands test passes, so the Barnyard fallback is not used); region `tinker-lab`; challenge `noticing`; bands toddler 1–2, preschool 1–3, pre-K 2–4, school 3–7 (school added with level 4, raised to 5 with level 5, to 6 with level 6 and to 7 with level 7). Voice lines `seeds.*` and `game.seed-travelers` (its title clip is rendered with Kokoro). Deviations from the definition: the toddler band has its own off-screen line ("Blow gently together like the wind...") because the off-screen test forbids "seed" under 3; `seeds.done` ("Both seeds made it!") is said only at level 3. The ghost finger plays levels 1 and 3. Rule tests: [`logic.test.ts`](../../src/games/seed-travelers/logic.test.ts) (58 tests across the plans, the compatibility table, hints and layout). Known gaps: device speech and a child's reaction are unchecked.

**An arrival never holds the next seed (U7 fix batch 16, 2026-11-12).** `seeds.arrived.breeze` or `fur` starts as the seed lands and level 1's bellows and basket and level 3's next pairing open at once; `seeds.stayed.*` and the round's last arrival are still heard out. Level 1's "Tap the basket" waits for a line heard out, or is said by the guide, and is dropped once she taps the basket.

**Level 4 *Change one thing* (slice 6, rung 4; [definition](../definitions/seed-travelers-change-one-thing.md)).** Logic in `logic.ts`, the two-table scene in `test-scene.ts`. One miss per unsupported claim (tapping the looking glass when the test did not change only the helper); a glow after two misses counts one hint, and at most one hint is counted per round in total, including a requested one. Departures from the definition: voice ids are `seedtest.*`, not `seeds.test.*` (cloud sessions cannot render Kokoro clips and `seeds` is a rendered prefix, so these stay on device speech); upright, the stack moves down to the middle of tall phone views.

**Level 5 *A new way to travel* (slice 6, rung 5; [definition](../definitions/seed-travelers-5.md)).** A third seed (the corky seed), a third helper (the water wheel at the head of a stream) and a second destination (an island with its own tray). The round asks for the corky seed at the island and a seeded meadow seed at the meadow tray; the third seed is a free contrast that may rest in the meadow tray, counts nothing and can be chosen again (it goes back to the hill first). The first time each seed is chosen, a close-up shows its coat: air pockets in a stringy layer for the corky seed, the plume's threads, the burr's hooks. The trial board grows to 3×3, with an island picture for the stream's arrival. Accounting is level 3's: no misses, a free glow after two stays, a requested hint counted once per delivery. Voice ids are `seedfloat.*` (device speech, like `seedtest.*`). Departures from the definition: upright, the three seeds sit 140 apart with the hill at x = 215 (the definition's 130 gap would overlap the 140-unit squares); sideways, the 3×3 board sits right of the waiting critter, whose tap circle reaches above the board's bottom at 1024 × 768; the how-to card's finish line now reads "Every asked-for seed in its place earns a sticker.", which is true at every level.

**Level 6 *Two patches, several plans* (slice 6, rung 6; [definition](../definitions/seed-travelers-6.md)).** Rules in [`plan.ts`](../../src/games/seed-travelers/plan.ts) (`PlanState`, the two frozen `MAPS`, route enumeration, `planLayout`), the scene in `plan-scene.ts`, rule tests in [`plan.test.ts`](../../src/games/seed-travelers/plan.test.ts) (every reachable plan on both boards and both garden seeds: edits, runs, the done rule, and hints that finish within two seed picks, five place taps per seed and one Go). The hill on top, the stump and bank in the middle, the garden and island below; each path shows its helpers as small badges, and the hill → bank and bank → island paths run on the stream. She taps a seed, then the places for its dotted trail (tapping the last place takes it off), and Go runs every planned seed in hill order; a seed crosses a path only with its own helper (level 5's table), and every seed not delivered hops back to the hill with its trail kept. No misses; a free glow after two runs in a row deliver nothing new; a requested hint counts once per asked-for seed. Voice ids are `seedplan.*` (device speech). Choices the definition left open: complete routes are listed shortest first, so the hint heads for the shortest working route that starts with her trail; a requested hint is counted against the first asked-for seed not yet delivered, even when the target is Go; the delivered-seed glow clears only on a new delivery. Upright, the map spreads over the tall phone view by the definition's fractions, so Go sits well below the patches.

**Level 7 *What would tell us?* (slice 6, rung 7; [definition](../definitions/seed-travelers-7.md)).** Rules in [`why.ts`](../../src/games/seed-travelers/why.ts) (`WhyState`, the six authored `WHY_CASES` on three of level 6's two-helper paths, `whyLayout`), the scene in `why-scene.ts`, rule tests in [`why.test.ts`](../../src/games/seed-travelers/why.test.ts) (every sequence of up to four tests on every case: what still fits is exactly the consistent explanations, never empty, and one helper exactly once a one-helper test has run; following the hint finishes within three taps). At night a mystery seed went along a path with two helpers; she marks *Both still possible* first, then runs tests (both, only one, only the other, none) and marks again. Every test and every mark that still fits is free; after a one-helper test, the ruled-out helper or *Both* is one miss, a glow after two misses counts one hint, two tests in a row that tell nothing start a free glow, and at most one hint counts per round. Finishing brings the lantern to the seed, shows its coat close-up and marks each evidence card with a ring (fits) or a cross line (ruled out). Voice ids are `seedwhy.*` (device speech). Choices the definition left open: the free glow counts only while both explanations still fit, and a one-helper test clears it; a requested hint while the free glow is up counts nothing; the helpers in a test are drawn as moving badges (the critter walks).
