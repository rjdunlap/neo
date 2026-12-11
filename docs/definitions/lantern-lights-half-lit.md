# Lantern Lights level 10, *Half-lit lanterns* (definition)

**Built:** level 10 (PR #3080); nothing left to build here. The voice lines shipped as `halflit.three` and `halflit.hint-twice` (an unrendered prefix, on device speech) and were renamed to `lantern.three` and `lantern.hint-twice` with rendered clips in the voice pass (2026-12-09).

Defined 2026-12-03, docs only, branch `claude/nightly-define-three-colour-lanterns`. **Built** 2026-12-10 on branch `claude/nightly-lantern-half-lit` (PR #3080). This is slice 5 of the [Lantern Lights dive](../deep-dives/lantern-lights.md#build-slices-in-order), the dive's *Three-colour lanterns* (the rule of the 2000 edition of the handheld Lights Out), whose gate, slices 1–3 built, is met. **Ready to build:** every call below has a default the build uses under the [October 23 standing rules](../archive/DECISIONS-2026-10-23.md#standing-rules) (S8: the definition's leans are adopted). The rule is a game rule and the examples were checked with a prototype written for this packet (not committed), so no fact needs a source or a reviewer.

## What you do

The same pond at dusk, but each paper lantern now has three steps: **dark**, **half lit** (a small flame behind pale paper) and **lit**. A tap moves the lantern and the four beside it **one step on**: dark to half, half to lit, and lit round to dark. Every lantern lit finishes the pond, as before.

**Why it is a new level and not a harder pond.** On levels 1–9 pressing a lantern twice puts it back, so a way to win is just *which* lanterns to press. Here a lantern can want one press or two, and an extra press is never free: three presses of one lantern put the pond back. The grown-up has to plan *how many times*, not only *where*, and a press she regrets costs two more unless she takes it back. That is a new thought on the existing interaction, which is what the dive asked for before any bigger board.

**Band.** `grownup` only, the next level after the lily-pad ponds: `LEVELS` becomes `{ school: { min: 1, max: 2 }, grownup: { min: 1, max: 10 } }`. School keeps its two 3 by 3 ponds; nothing about levels 1–9, the couch course (pinned at 6) or couch trips (to level 5) changes.

## The rule and the fewest presses

A lantern's state is a number, 0 dark, 1 half, 2 lit. A press adds 1, modulo 3, to the lantern and its neighbours above, below and beside it (the same `footprint` as today). The order of presses still never matters, so a way to win is a **count per lantern, 0, 1 or 2**, and which counts win is a system of linear equations over three numbers: every lantern's footprint presses must add up to what it lacks, `(2 − state) mod 3`. `logic.ts` solves it exactly by Gaussian elimination over three numbers, as `solve` does over two, then tries every free choice to pick out the fewest presses (the sum of the counts).

What the prototype found, and what the rule tests prove:

| Pond | Free choices | Ways to win a pond that can be lit | Every board can be lit? |
| --- | --- | --- | --- |
| 3 by 3 | 0 | exactly 1 | yes: all 3⁹ = 19,683 boards, brute force |
| 4 by 4 | 2 | 9 | no, so a pond is always made by pressing from all lit |
| 5 by 5 | 3 | 27 | no |
| 6 by 6 | 0 | exactly 1 | yes |

**Worked example (3 by 3, for the tests and the how-to's sense).** From a lit pond, press the middle lantern once and the top-left once. Rows read top to bottom, `o` lit, `h` half, `.` dark: `. h o / h . . / o . o`. The one way back is the middle **twice** and the top-left **twice**: four presses, not two, because a step on is never taken back by the same step.

**Worked example (4 by 4, a level-10 pond with two short ways).** `o o o o / . o o h / . o o h / o o o o` takes six presses at fewest, and there are two such ways, mirror images: row 1 column 2 once, row 1 column 3 twice, row 2 column 1 twice and row 2 column 4 once; or row 3 column 1 twice, row 3 column 4 once, row 4 column 2 once and row 4 column 3 twice. The hint calls this "one of a few short ways".

## The level

| ID | Name (`describeLevel`) | Plan |
| --- | --- | --- |
| 10 | *Half-lit lanterns: each press steps a lantern dark, half lit, lit* | 4 by 4, two ponds, scramble 4, at least 6, `steps: 3` |

**Making a pond.** From all lit, press four different lanterns, each **once or twice** at random (seeded), drop a board that is still all lit or needs fewer than six presses, and keep the first that passes; the plan's `scramble` keeps its meaning of "lanterns pressed to scramble". In 3,000 seeded draws the prototype kept 2,117 (71%), the longest run of dropped draws was 10, every kept pond needed 6 to 8 presses, and 48 (2%) had more than one fewest way. A 4 by 4 pond at the existing cell size is the layout of levels 3–4, so **no layout code changes** on a phone or sideways.

A 3 by 3 three-step pond is too small a step after the 6 by 6 planning ponds, and a 5 by 5 one (27 ways, fewest 6–12 at a scramble of six) is a later level 11 if grown-ups ask for more; neither is built here.

## Taps, help and credit

As built for levels 1–9, with the three changes a third step forces:

| What she does | Counts as | What happens |
| --- | --- | --- |
| Any press | nothing (no press is wrong) | the lantern and its neighbours step on at once, a pop each; a lit lantern that goes dark gets the lower pop |
| **Undo** | nothing | takes the last press back: those five lanterns step **back** one (in the model, two more presses of that lantern). On levels 1–9 Undo is the same press again, which is still right there |
| Start over | nothing | as built |
| Hint | one hint | glows a lantern in a fewest way from here (the existing nearest-to-the-cursor choice among the fewest ways). The line is `lantern.hint-one` or `lantern.hint-many` as now; when that way presses the glowing lantern twice, `lantern.hint-twice` instead |
| Show me a short way (after the glow-up) | nothing | replays the first fewest way from the pond as it began, pressing a twice-lantern twice in a row |

The hint is sound for the same reason as today: pressing a lantern in a fewest way leaves a way one press shorter, so following hints from any pond lights it in exactly its fewest presses (the prototype checked all 2,117 kept ponds). The counts read `N presses · M of 16 lit`; a half-lit lantern is not lit.

## Pictures and sound

`lanternArt` in `common.ts` gains the half step: pale amber paper (the yellow swatch's fill) with a small flame core at about half the lit one's size and alpha, and the crayon outline in the darker shade of its own colour ([art style](../ART-STYLE.md)). The halo under a half lantern is the lit one's at about half alpha, so the pond reads as three brightnesses at a glance on a dim phone. Lit and dark lanterns are unchanged. A step on is the existing quick turn of the picture; no new sound beyond the lower pop above.

## Voice and how-to

New lines in `voice.ts` (each under the 180-character caption limit, slotted for clips):

- `lantern.three`, said once when the level starts: "These lanterns have three steps: dark, half lit, then lit. A press moves a lantern and the four beside it one step on, and a lit one goes dark."
- `lantern.hint-twice`: "Try the glowing lantern. The short way presses it twice."

The how-to card gains a step `{ from: 10 }`: "Each lantern has three steps, dark, half lit and lit: a tap moves it and the lanterns beside it one step on, and a lit one goes dark. Undo steps them back." The note is unchanged.

## Rule tests (`logic.test.ts`)

1. The three-step solver against brute force: for every one of the 3⁹ press-count vectors on a 3 by 3 pond, the board it makes from all lit has exactly one way, whose counts are `(3 − k) mod 3` of the vector's, and whose fewest is their sum.
2. Three presses of one lantern return the board; Undo's step back inverts a press, on a pad-free 4 by 4 and at the corners.
3. Free choices: 2 on every level-10 pond (9 ways), each of the 9 recomputed by enumeration lights the pond, and `weight` is the least of them.
4. Over 200 seeded level-10 ponds: never all lit, fewest between 6 and the scramble's 8, the hint walk lights each in exactly its fewest presses, and the short way's replay (with repeats) lights it.
5. `hint-twice` is chosen exactly when the hinted lantern's count is 2 in the way the hint came from.
6. Levels 1–9 unchanged: the existing tests pass as they are, and a seeded `makePonds` for levels 1–9 gives the same boards as before (the boolean path is untouched).
7. `LEVELS`, `describeLevel(10)` and the grown-up max; the registry, lands and how-to tests as they stand.

## Build slice

1. **Level 10, *Half-lit lanterns*** (new rule on the existing interaction): a three-step board type, press, step-back, solve, pond maker, hint and short way in `logic.ts` beside the two-step ones (levels 1–9 keep the boolean path, so nothing they draw or save changes), the plan row and `LEVELS`, the half picture and halo, Undo's step back, the two voice lines with clips, the how-to step, the rule tests above. **Checks:** typecheck and unit tests; one filtered `lanterntouch` play at level 10 on a 390 × 844 touch phone (a press, Undo, a hint that says twice, then hints to the glow-up and Show me a short way), a 2x phone screenshot mid-pond showing all three steps, `fingerdemo` at 10. No couch suite (the course and trips do not reach level 10).

## Left for later

A 5 by 5 three-step level 11 (now [defined](lantern-lights-five-three.md)); a pond that mixes lily pads with three steps (the solver takes the mask the same way, but the lily-pad level's brute force would need redoing); a "how many presses for this one?" counter on a lantern. Only level 11 is queued.
