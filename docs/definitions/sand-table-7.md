# Sand Table, level 7: Just one fewer (definition)

Defined 2026-12-10 from [Sand Table 5–6](sand-table-5-6.md)'s [open decision 4](sand-table-5-6.md#open-decisions) (a mat giving two hops, for a closer comparison). **Status: built 2026-12-10 (PR #3131)** with every default below; the frozen table reproduced unchanged in `logic.test.ts`. The voice keys are `sand.instruct.7`, `sand.wrong.close`, `sand.right.crest`, `sand.hint.match` and `sand.hint.match.tie`, each with her name in it (a slot-free line fails the rendered-clip coverage test until a voice pass renders it, as at level 5); the matching hint's joins are dotted arcs over the cup rims (a straight line ran across the plain cup's other grains). The grown-ups' card is the game's `describeLevel` text, as at level 5, which has no separate card line. Every number below comes from a throwaway scratch run (not committed) of the built `blow` in `src/games/sand-table/logic.ts` on level 4's three hills, breeze from both walls. The building session reproduces the table in `logic.test.ts` before writing the scene and records any change here. Every open call has a default ([open decisions](#open-decisions)).

**Fun action and purpose:** level 5's fair test again, the same hill blown bare and then with one grass mat, but now one card is a **crest mat**: the same two-column grass strip, slid one column off the top into the shelter. It holds only the very top grain, so its cup ends one grain short of the plain cup (two against three). The other card is level 5's lee mat (a tie). She lays a mat, blows, and says which run blew fewer, now from two cups that differ by one. The learning is the same **fair test** (NGSS 3-5 practices; 4-ESS2-1, wind erosion), with two additions: a close difference read by **matching the grains one to one**, and **where** a cover lies mattering as much as having one (the crest mat and level 5's top mat are the same size).

Nothing here claims a real wind speed or how much sand real grass holds; the grass mat stays level 5's invented toy rule (a column under it is never lifted).

## Identity and overlap

- **Levels 1–6 stay exactly as built.** Level 5's cards (top and lee), its frozen table and its paddles are unchanged; level 6 is unchanged. Level 7 adds a third mat position per hill and no new model rule: `blow`, `liftLeft`, the mirror, the cups and `fewerRun` are reused as they are.
- **Why a new level, not a third card at level 5:** a third card would change a built, verified round (its pads, its card paddles and its ghost finger), and the READY line keeps levels 1–6 unchanged.
- **Why crest + lee, not crest + top:** with the top mat beside the crest mat both runs blow fewer than the plain one, so the mat cup would be right every time and the tie, the case that shows a mat can hold nothing, would be lost.

## The crest mat

The crest mat covers the hill's **top column and the column just past it on the sheltered side**. A breeze lifts a column when `h[i] ≥ 2` and `h[i] ≥ h[i−1]`, so on each hill three columns lift (the upwind slope and the top). Level 5's top mat covers the top and the column before it (two lifted columns: one hop left); the crest mat covers the top and the lee column, where nothing lifts (one lifted column: two hops left). Both are two columns wide, so the difference is **where** the mat lies, not its size.

Level 5's definition noted that each of its mats lies within one level-3 bay. Two crest mats (columns 3–4) cross the line between bays 0 and 1. That fact is dropped for level 7: bays are targets only up to level 4, a mat is drawn from its own columns (`matCardArt(start, mat)` and the tray's grass), and nothing at level 5 or 7 reads a bay.

## Frozen table

Breeze from the left. The plain run is level 4's trace, three hops in every setup (level 5's table). The lee mats are level 5's and give the plain trace (a tie).

| Hill | Crest mat | Crest-run hops | After (crest mat) | Lee mat | Accepted answer (crest / lee) |
| --- | --- | --- | --- | --- | --- |
| Hill on the left `1 2 3 4 3 2 1 1 1 1 1 1` | columns 3–4 | 2: `2→4`, `1→5` | `1 2 2 3 3 3 2 1 1 1 1 1` | columns 6–7 | mat cup / **same** |
| Hill and hollow `1 2 3 3 2 1 0 0 1 1 1 1` | columns 3–4 | 2: `2→4`, `1→5` | `1 1 2 3 2 2 1 0 1 1 1 1` | columns 8–9 | mat cup / **same** |
| Hill in the middle `1 1 1 1 2 3 4 3 2 1 1 1` | columns 6–7 | 2: `5→7`, `4→8` | `1 1 1 1 2 2 3 3 3 2 1 1` | columns 9–10 | mat cup / **same** |

**Breeze from the right** is the exact mirror (crest mats on columns 7–8, 7–8 and 4–5), checked in the same scratch run: hops `9→7, 10→6` / `9→7, 10→6` / `6→4, 7→3`, afters the left ones reversed. No setup spills. Which card is on the left is chosen by the seed, as at level 5.

In every setup the crest run hops exactly one fewer than the plain run, and the grain it keeps is the top one (the plain run's first hop, from the top column, is missing). The hops it keeps are the upwind slope's.

## The round

Level 5's round, step for step: the plain run into the plain cup, the tray smooths back, she lays one of two mat cards (card order by seed), Breeze, the mat run into the mat cup, then three pads (plain cup, mat cup, same). Trying the other mat after a mat run is the same free retry in the flag's place, and Replay replays the latest mat run.

- **Instruction:** "Blow the bare hill, then lay a grass mat and blow again. Look closely: which cup has fewer?"
- **The cups** are level 5's cups. With three and two grains they are drawn at the same size and grain spacing as level 5, so the one-grain difference is visible but small: that is the point.

## The answer

- **Accepted:** `fewerRun(plainHops, matHops)` as at level 5: the mat cup after the crest run (2 < 3), **same** after the lee run.
- **Wrong, with a reason from the trace:** level 5's lines, unchanged in meaning:
  - the plain cup: "The bare hill blew more. Look how full its cup is." (both cups wiggle);
  - **same** after the crest run: a new line, since the cups look nearly equal: "Look again: the mat cup has one fewer. The grass held the top grain.";
  - the mat cup after the lee run: level 5's tie line.
- **Right lines:** after the crest run, new: "Yes, just one fewer! The mat held the top grain, but the slope in front still blew."; after the lee run, level 5's "Yes, the same!" line.

## Accounting and help

As at level 5, with the counting hint changed for a close comparison.

- **Misses:** a wrong pad is one miss with its boing and line; the pads stay. Breeze, laying, moving or lifting a mat, trying the other mat, Replay and tray taps never count.
- **Glow after two misses:** the accepted pad glows. One hint, once per round.
- **Show a hint** (pause sheet): before the plain run, the ghost finger taps Breeze (free); before the mat run, it lays the **crest** mat (free; `FairTest.top` names the crest card at level 7); after the mat run, first request: **match the cups**, one hint: one grain lights in each cup at a time, joined by a short dotted line, until one cup runs out; the grain left over in the plain cup pulses and the pet says "One left over. Which cup has fewer?" (after a tie nothing is left over: "Every grain has a partner. They blew the same."). After that, the glow, counted only if it has not counted. At most two hints a round.
- **Why matching, not counting aloud:** three and two are easy to say but easy to misread side by side; pairing them shows the leftover without needing the numbers, which is how a close comparison is made at this age (one-to-one correspondence). Level 5 keeps its counting hint.
- **Finish:** the accepted pad chimes, the right line plays, then `ctx.finish({ misses, hints })` once.

## Screen and controls

Level 5's screen and `sandLayout` with no new targets: two mat cards in paddles 1 and 3, then the three pads in paddles 1–3; Breeze in the flag's rectangle; Replay in the pail's. The built layout and upright tests extend to level 7 unchanged in shape. The matching hint draws inside the cups and is not a target.

## Levels

| Level | Name | Bands (default) | What she decides | Finish |
| --- | --- | --- | --- | --- |
| 7 | **Just one fewer** | school | Which run blew fewer, when the cups differ by one or tie | The accepted pad |

`BandLevels`: school `{ min: 3, max: 7, order: [3, 4, 5, 7, 6] }`, so the shell steps from level 5 to 7 and then to level 6's two-goal design ([decision 1](#open-decisions)). `describeLevel` 7: "Blow the hill bare, then with a grass mat, and spot one fewer". Adaptation is the shell's ordinary rule.

## Rule tests (`logic.test.ts`)

- **Frozen traces:** the three crest runs and three lee runs above, both directions (twelve runs).
- **The crest property:** for every hill and both directions, the crest mat covers exactly one lifted column, its run hops `plain − 1`, and the missing hop is the one from the top column.
- **Same size, different place:** each hill's crest mat and level 5 top mat are both two columns wide and overlap in exactly the top column.
- **Answers:** crest → mat cup, lee → same, the plain cup never accepted, each wrong pad's line.
- **Matching hint:** pairs `min(plain, mat)` grains and leaves `plain − mat` over (one after the crest run, none after the lee run).
- **Accounting:** two wrong pads, the glow and the matching hint give misses 2 and hints 2, and a further request counts nothing.
- **Ladder:** `order` visits 3, 4, 5, 7, 6; levels 1–6's existing frozen tests still pass unchanged.
- **Determinism and mirror:** the same seed gives the same setup and card order, including after Start again; every right-hand trace equals the left-hand one mirrored.

## Ghost finger, how-to card and voice

- **Ghost finger:** Breeze, the crest mat, Breeze, the mat-cup pad. The scripted play uses the same bot with one wrong pad (**same** after the crest run).
- **How-to card** `{ from: 7, to: 7 }`: goal "Blow the bare hill, then the same hill with a grass mat, and look closely." Steps "Tap the breeze"; "Lay a grass mat and blow again"; "Match the grains to find the cup with fewer, or the same". Note: level 5's toy-rule note.
- **Voice lines** under `sand.`: `instruct.7`, `wrong.close`, `right.crest`, `hint.match`, `hint.match.tie`. `{pet}` is optional. Run `node scripts/content-barrels.mjs`. Device speech until a voice pass renders them.
- **Art** (`art.ts`, palette colours, Graphics only): the crest mat reuses level 5's mat; the matching hint's dotted joining line and pulsing leftover grain.
- **Grown-ups' card:** 7 "Compares two runs that differ by one grain, matching them one to one". No claim about real erosion control.
- **Co-play:** one lays the mat, the other predicts which cup will have fewer. **Off-screen:** none.

## Check tier

**New levels on an existing interaction:** typecheck and the rule tests above (plus the registry, lands, how-to, layout and upright tests at 7); one browser play of level 7 (one wrong pad, the matching hint, then the finish, asserting misses 1 and hints 1); `fingerdemo` at 7. `npm run build` only if shared files or assets change.

## Open decisions

Each has a default the build uses. None blocks it.

1. **Ladder position.** Default: `order: [3, 4, 5, 7, 6]`, since a one-mat comparison is a step on level 5, not past level 6's two-goal design. Alternative: plain `min..max` with 7 last (simpler; level 7 then follows level 6).
2. **Which cards.** Default: crest + lee. Alternatives: crest + top (no tie; the mat cup every time) or all three cards in paddles 1–3 (level 5's top mat returns as an easy contrast).
3. **The matching hint.** Default: pair the grains across the cups. Alternative: level 5's counting aloud, with no new hint art.
