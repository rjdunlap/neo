# Fence the Field

<!-- generated: from src/games/fence-the-field; edit the text below the end mark (npm run game-docs) -->

**ID:** `fence-the-field` · **Land:** Lantern Lake · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** looking ahead, counting what a move gives away, strategy

| Band | Levels, easiest first |
| --- | --- |
| school | 5–6 |
| grown-up | 1, 2, 3, 4, 7, 8 |

| Level | Plays like |
| --- | --- |
| 1 | Close it: claim the plots that are ready, then play out the field |
| 2 | Don't hand it over: find the rail that makes no plot ready |
| 3 | Smallest first: every rail gives something, so give the short run |
| 4 | Leave two: take all but the last two plots of a run |
| 5 | Little field: claim the plots that are ready, then play out six plots |
| 6 | Little field: find the rail that makes no plot ready |
| 7 | Count the runs: pick the safe rail that leaves the pet to open the long run |
| 8 | Play it out: a whole game from an empty field; the pet sometimes forgets to leave two |

<!-- end generated -->

**Starts as:** dots and boxes against the pet on a field of nine plots that is already part-fenced. At level 1 (*Close it*) a plot has three rails: lay the fourth to claim it and go again, then play the field out. The strip says how many plots she can get against the pet's best play.

**Grows into:** level 2 (*Don't hand it over*), where no plot is ready and the sound rail is the one that leaves every plot with two rails or fewer; level 3 (*Smallest first*), where every rail makes a plot ready and the sound give is the shortest run, a run of two by its middle rail; and level 4 (*Leave two*), where the pet has given her a run: she takes all but the last two and lays the far rail, so the pet has to take two and open the next run for her; then level 7 (*Count the runs*), a quiet middle game where she picks the safe rail that leaves the pet to open the first long run; and level 8 (*Play it out*), one whole game from an empty field against a pet that sometimes forgets to leave two. A school opening, levels 5–6 on a little field of six plots (about 11 and up), is [built](../definitions/fence-the-field-school.md): `school` band only, level 5 *Little field: close it* (level 1's test) and level 6 *Little field: don't hand it over* (level 2's test), on a field turned sideways (2 across, 3 down).

## Design notes

- [Definition](../definitions/fence-the-field.md). The rules, the solver, the five level tests and the hints are in `logic.ts`; the layout and the touch-to-rail rule in `layout.ts`. `pools.json` holds 60 start positions a level, one per symmetry class, written by `node scripts/fence-the-field-pool.mjs`.
- A rail that costs a plot is laid, best play on both sides follows rail by rail until the pet has taken plots and it is her turn again, and the field steps back to before it. A costly claim (taking the whole run at level 4) plays her own claims and the rail she must then give first. Each different costly rail at a position is one miss; the second miss of a round, or Help, glows one sound rail with its line (on a turn that only a leave-two finishes well, a glowing claim says the leave-two plan; one hint each, free when asked again at the same position). The pet only ever lays sound rails, so a finished round always ends on her target.
- The whole field is one touch surface: a touch on a rail's target (half a plot square) lays that rail, and a touch inside a plot lays the plot's nearest open rail.
- Levels 5–6 (little field, 3 × 2) keep plots at 200 units (100-unit rail targets) on every view, with no shrinking. The hint on the little field names a give plainly ("Give this one: it costs least."), never the run lines, because a play-out reached them on turns where every rail is equally good. Voice lines `fence.score6.0–6` are device speech (unrendered `fence.*` prefix). Pools: level 5 kept 60 of 3,555 passing classes, level 6 kept 60 of 376.
- Upright the plots are 200 units (rail targets 100) on phones tall enough for the caption strip. On a short phone the caption is a bubble over the view, so the field shrinks to keep its rails above it, never under 64-unit targets.
- Level 7, *Count the runs* (grown-up, [built](../definitions/fence-the-field-count-the-runs.md) 2026-12-08, PR #2979), comes after level 4 in the grown-ups' order (1, 2, 3, 4, 7): a middle-game field of 12–15 open rails, no plot ready, where only some safe rails win, because the pet must be the one left to open the first long run (three or more plots, or a loop). Its test (`test: 5`) reads the solver, not a counting formula: after every sound safe rail all sound play reaches a first give by the pet with a long run open, and after every unsound safe rail one by her. Help's `count` line ("After this rail, the safe rails run out on my turn…") is used only at level 7, when some safe rail there loses control. The replay of a losing safe rail lays the quiet rails at half pace (0.3 s) and gives and claims at 0.6 s, then says "The safe rails ran out on your turn, so you had to open a long run." Pool 7: 23,771 classes tried, 844 pass, 60 kept; replays run 4–13 rails, the longest 6.9 seconds. Co-play: one grown-up counts the long runs aloud before a safe rail is laid, the other checks the count against what the pet does. Off-screen: the same middle game on squared paper, five by five dots, counting long chains before the safe moves run out.
- Level 8, *Play it out* (grown-up, [built](../definitions/fence-the-field-play-it-out.md) 2026-12-11, PR #3154), comes after level 7 in the grown-ups' order (1, 2, 3, 4, 7, 8): one whole game from the empty field, the pet laying first, with no pool, no step back and no target until the horizon. Above 15 open rails nothing is judged: any rail is accepted, the pet claims or lays a random safe rail (`petOpening`), Help glows a claim or a safe rail (`openingHint`), and the strip shows only the counts. The first time the field reaches 15 open rails the scene solves it inside the laid rail's or the pet's pause and says "Now the field is small enough to count." and "You can get *n*". From there an unsound rail boings, counts one miss, stays laid, and the rail she could have laid glows for 2.5 seconds with its hint line (not a counted hint); the new *n* is said when the turn comes back to her. The pet's turn is `petTurn`: sound rails, except that on a turn that only a leave-two finishes well it slips with chance ½, takes every ready plot and says "I took them all, so now I have to open the next run for you." before the give. Any finish completes the round with one sticker. `state` adds `open`, `slips` and `solveMs` for scripted play; `FENCE_FROM=8` plays level 8 alone in the `fencethefield` suite.
