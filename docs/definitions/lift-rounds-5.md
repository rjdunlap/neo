# Lift Rounds level 5, *Step off to wait* (definition)

**Built:** level 5 ([PR #3136](https://github.com/rjdunlap/neo/pull/3136)); nothing further is defined here. The build's departures are noted in [the Lift Rounds page](../games/lift-rounds.md).

Documentation packet, 2026-12-10, branch `claude/define-lift-rounds-5`, [PR #3130](https://github.com/rjdunlap/neo/pull/3130). From the [Lift Rounds definition](lift-rounds.md#build-batches)'s later proposals: "a rider may get off at any landing and be picked up later, which can shorten some routes; it needs its own search check." This packet is that check and the level it leads to. Build batch: `lift-rounds 3`, one level.

## What you do

The same shaft, landings, riders, tags, trip meter, **Back**, **Start over** and **Help** as levels 1–4, with three riders and two seats as at level 1. One thing is new: **tap a rider in the car and they step off** onto the lift's landing to wait. They stand there with their tag like any waiting rider, and tapping them there later lets them back on. Stepping off and getting back on are free; only rides add to the meter.

At this level the fewest stops always needs someone to step off. The lift fills up at a landing, and on the way to their stops it passes a rider going only a short hop. Leaving one rider to wait frees a seat: the short hop is made, the lift comes back, and the waiting rider gets on again. Without stepping off, the lift must make the short hop first or come all the way back for it later.

The learning is the same distance on a line below zero, with one new planning idea: a seat is a resource that can be lent for a moment, and a detour of two stops can save four. It is the kind of choice a lift's controller or a bus driver makes, and it stays a grown-up rung.

Use the next stable level ID, **5**, on the `grownup` band only (`grownup: { min: 1, max: 5 }`). Levels 1–4 keep their actions, rows, generator and pool unchanged.

## The search check

A probe of the built `logic.ts` (a throwaway vitest file beside the game, not committed) added the step-off action and searched with and without it. In the probe a rider's state is *delivered*, *riding* or *waiting at a stop*, and stepping off is offered for any rider on board at any stop other than their own, while fewer than three riders wait there.

**Levels 1–4 with stepping off offered.**

| Cases | Fewest stops lowered by stepping off |
| --- | --- |
| Level 1, `generate(1, …)` seeds 1–100 | 10 of 100 (by 1 stop: 3; by 2: 7) |
| Level 2, `generate(2, …)` seeds 1–100 | 0 of 100 |
| Level 3 pool, all 48 | 9 of 48 (by 1 stop: 5; by 2: 4) |
| Level 4 | not tried: its *Going my way* rule and stepping off are not combined |

So stepping off would silently change the par of built levels 1 and 3. As with Box Balance's [*Double*](box-balance-double.md), it is offered only at level 5, through an option carried by the search (for example `solve(c, p, { stepOff: true })`), on at level 5 and off at 1–4.

**Cases that need it.** Over seeds 1–600 of `generate(1, …)` (level 1's three riders and two seats, its row met), stepping off lowered the fewest in 37: by 1 stop in 14 and by 2 in 23, the fewest with stepping off running from 8 to 18. A second run kept the cases lowered by at least 2 stops with a fewest of 11–20: 60 distinct cases from 1,545 seeds in 1.3 seconds on a laptop, the fewest running 11–17 (11: 6, 12: 5, 13: 14, 14: 3, 15: 13, 16: 6, 17: 13). Nearest-first (which never steps off) was longer than the fewest in every kept case.

**Event stops are measured, not proven, here.** Levels 1–4 search only rides to *event stops* (a waiting rider's landing or a riding rider's stop), because a ride through a stop where nothing happens costs the same as two rides. Stepping off breaks that argument: a rider could step off at a stop where nothing else happens. In the probe it never mattered: over all 600 level 1 cases and the 60 kept cases, searching every stop gave the same fewest as searching event stops, which now include each stepped-off rider's waiting stop. Every-stop search reached up to 9,958 positions per case against at most 262 for event stops, so the build searches event stops and its rule tests compare the two on every pooled case.

**Stepping off at the water.** Allowing it at stop 0 changed no count in any kept case. Nobody waits at the water at levels 1–4, so the level keeps that: stepping off is refused at stop 0 (below).

**Hints.** From 600 positions (ten per kept case, each after up to eight random actions), following hints delivered everyone in exactly that position's fewest stops every time, and 367 of those hints were *step off*, so the level needs a hint line for it. The longest every-stop search from a sampled position took 21 ms on a laptop.

**No dead ends.** Stepping off is undone by getting back on, so every position still has a finish, as at levels 1–3.

## The model, for the build

- **A position records where each waiting rider is.** The built `Position` keeps each rider as waiting, riding or delivered, and a waiting rider is always at their `from`. At level 5 a waiting rider may be somewhere else, so the position gains each waiting rider's stop (for example `at: number[]`, the case's `from` at the start), and `positionKey` must include it, or the search would merge different positions. `canGetOn` and `eventStops` read the current waiting stop, not the case's `from`.
- **The step-off action**, `{ kind: 'wait'; rider }`: a rider on board steps off at the lift's stop and waits there. It is allowed when the option is on, the lift is not at stop 0 and fewer than three riders wait at that landing. With three riders and two seats a landing can never hold three waiting riders while someone is on board, so that limit never refuses anything at this level; the check stays for safety. Stepping off costs nothing.
- **Search.** `searchActions` adds every allowed step-off to the free actions it tries first; `solve`, `fewest` and `hintFor` carry the option. Rides still go only to event stops.
- **Nearest-first** is unchanged and never steps off.

## The level and its pool

| Level | Riders and seats | Fewest stops | Also required |
| --- | --- | --- | --- |
| 5 · *Step off to wait* | 3 riders, 2 seats | 11–20 (with stepping off) | Level 1's row (at least two cross the water; the seats matter); stepping off lowers the fewest by at least 2 stops |

Level 5 draws from a **prebuilt pool** of at least 40 cases, as level 3 does. About one valid level 1 case in 26 qualifies, and each draw runs a search with and without stepping off, so a live draw could keep a phone waiting; a pool is also exactly what the line asked for ("or a pool where it does"). `scripts/lift-rounds-pool.mjs` gains a level 5 pass with its own seed, writing `LEVEL_5_POOL` into `pool.ts`. The rule tests recompute every pooled case: its row, its fewest with and without stepping off, and that event-stop and every-stop search agree.

**The worked example, also the authored case.** Riders at 1 going to 2, and at −3 going to 4 and to 3. Ride to −3 (3 stops) and take both. Ride up to 1 (4); the rider for 4 steps off to wait and the rider for 2 gets on. Up to 2 (1), where they get off; back down to 1 (1), where the waiting rider gets back on; up to 4 (3), the rider for 3 getting off on the way. 12 stops. Without stepping off it is 14: up to 1 first and on to 2 (2), down to −3 (5), then up to 4 (7). With a seat for everyone it is 10.

## Moving, feedback and credit

- **Tapping a rider in the car** at level 5: touch-down squashes them, they hop out onto the lift's landing nearest the shaft and say "I'll wait here." They keep their look and their tag, so a land friend may wait below the water; the tag names where they are going, which is what matters. At levels 1–4 riders in the car stay untappable, as built.
- **Refused, free, spoken once per round:** at the water, the rider shakes their head: "Not in the water. I'll ride on."
- **Getting back on** is the existing get-on: tap the waiting rider at the lift's landing.
- **Back** takes away a step-off like any other action; **Start over** restores the case.
- **Help** may now be a third kind of hint, lighting the rider in the car: "Let the rider for {stop} wait here." Rides and get-ons keep their lines.
- **Finish, credit and misses** are as at levels 1–4: the finish says the count and the fewest, any finish completes the round with its hints, and nothing counts as a miss.

## Play and presentation

- **Riders in the car become targets.** At level 5 the car uses the three-seat width (`carWidth(3)`, 168 units) for its two seats, so each seat is 74 units wide, and it is as tall as a landing (`min(110, 2 · pitch − 10)`) rather than `1.2 · pitch`. The built layouts already fit a 168-unit car between the landings on every view the upright test checks. The height matters on short screens: on the captioned and 390 × 625 views the pitch falls to 43–45 and today's car is 52–54 tall, under 64; a landing-tall car there is 76–80 tall. Riders on board are drawn at waiting-rider size.
- **Layout test:** at level 5, on every view in the upright test, each seat of the car is at least 64 units both ways, the car still fits between the nearest landings, and nothing sits in the pet's corner. The smallest target in CSS pixels at 390 × 844 is recorded as for levels 1–4.
- **Instruction** (`ctx.instruct`, a new line `lift-rounds.start.wait`): "Take every rider to their stop. The lift holds two at a time. A rider can get off to wait and get back on later. Use as few stops as you can."
- **Voice**, all under the unrendered `lift-rounds.*` prefix, on device speech: `lift-rounds.wait` "I'll wait here."; `lift-rounds.refuse.water` "Not in the water. I'll ride on."; `lift-rounds.hint.wait` "Let the rider for {stop} wait here." The voice-coverage test covers the new hint kind.
- **How-to card:** a full car at a landing where a rider waits, a finger tapping one rider in the car, who steps onto the landing, and the waiting rider getting on; the note "Getting off to wait is free."
- **Ghost finger** plays the first shortest finish from the start, which steps someone off.
- **Grown-ups' wording** adds to the game's line: "At level 5 a rider may step off to wait, so a seat can be lent for a short trip."

## Build batch

**`lift-rounds 3`, level 5.** The step-off option and position change in `logic.ts`, the level 5 pool and its script pass, the tappable car seats and their layout, the new lines, the how-to card and `describeLevel` for 5 ("Step off to wait: a rider may get off to wait so a seat can be lent for a short trip.").

**Checks:** typecheck and unit tests, which cover:
- step-off on hand-written positions: allowed in the car at a landing, refused at stop 0, undone by getting back on, and `positionKey` telling apart two positions that differ only by where a rider waits;
- levels 1–4 unchanged: their `fewest` and hints equal the built ones (stepping off off);
- every pooled level 5 case recomputed against its row, with event-stop and every-stop search giving the same fewest, and the worked example's 12 and 14;
- the hint walk at level 5 from sampled positions, including step-off hints;
- the layout test above and voice coverage.

**Browser and build:** one filtered `liftrounds` play at level 5 on a 390 × 844 touch phone with captions: step a rider off, take them back on with **Back**, try stepping off at the water, follow Help to the finish with one sticker. One upright screenshot with a rider waiting off their landing, `fingerdemo` at level 5, and a build.

Later proposals, not in this batch: **Same case again** stays as the [main definition](lift-rounds.md#build-batches) lists it; **Two lifts** is [defined](lift-rounds-6.md) as level 6.

## Source check

Nothing new was opened. Stepping off, the pool row and every count above are game rules, checked with the probe on the built `logic.ts`; the riders and stops are invented, so no fact needs a source or a reviewer. Whether a rider standing on a landing that is not their own reads clearly at phone size is for the build's screenshot and the grown-ups' phone play.
