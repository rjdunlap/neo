# Lift Rounds level 6, *Two lifts* (definition)

**Built:** level 6 ([PR #3145](https://github.com/rjdunlap/neo/pull/3145)). The [Lift Rounds game page](../games/lift-rounds.md) covers the shared-landing arrow added during the build.

Documentation packet, 2026-12-10, branch `claude/define-lift-rounds-6`, [PR #3142](https://github.com/rjdunlap/neo/pull/3142). From the [Lift Rounds definition](lift-rounds.md#build-batches)'s later proposals: "two lifts in two shafts sharing the riders, which needs its own layout check." This packet is that layout check, a search check and the level they lead to. Build batch: `lift-rounds 4`, one level.

## What you do

There are now two glass lifts on the pier, one in a shaft on the left and one in a shaft on the right, with the landings between them. Four riders wait on the landings with their tags, as at levels 1–5. Each lift has two seats. **Pick a lift** with its button on the top bar, then tap a landing and that lift rides there; at a landing where a lift stands, tap a waiting rider and they get on that lift. Riders get off by themselves when their lift reaches or passes their stop. One trip meter adds up every stop **either** lift travels. The round is finished when every rider is off at their stop, and the finish says the count and the fewest it can be done in, as before.

The lifts do not start at the water. The left lift starts at a stop above the water and the right lift at a stop below it, drawn for each case. Planning is now two questions at once: which lift should fetch each rider, and in what order. Both come down to the same distance across the water as levels 1–5: the left lift at four above is five stops from a rider at one below; the right lift at three below is two stops away.

The learning stays distance on a line that goes below zero, with one new planning idea: two routes that share one count, so sending the nearer lift is often right but not always. It is the dispatch problem a building with two lifts solves, and it stays a grown-up rung.

Use the next stable level ID, **6**, on the `grownup` band only (`grownup: { min: 1, max: 6 }`). Levels 1–5 keep their actions, rows, generators, pools and layouts unchanged.

## Why the lifts start apart

A probe of two lifts that both start at the water, as levels 1–5 do, found the second lift almost never helps. With four riders and two seats a lift, 1 of 1,500 seeded draws gave a case where two lifts beat one lift holding all four seats by at least 2 stops and the hasty plan below was longer than the fewest; with one seat a lift, none did. From the water, one lift with every seat can do whatever two can, at little extra cost. Starting the lifts on opposite sides of the water makes the second lift matter, and makes "which lift is nearer" a real comparison of distances across zero.

## The search check

A probe (a throwaway vitest file beside the game, not committed) added a two-lift position and search to the built model and measured four plans over seeded draws: four or five riders, one or two seats a lift. In the probe a position is the two lifts' stops and each rider's state: waiting, in the left lift, in the right lift or delivered.

| Plan | What the probe found |
| --- | --- |
| 4 riders, 2 seats a lift | Kept below. Search from the start reached at most 4,591 positions (7.6 ms on a laptop); from sampled mid-round positions, at most 2.4 ms |
| 5 riders, 2 seats a lift | From sampled mid-round positions the search took up to 23 ms and every-stop search up to 186 ms (58,101 positions): too slow for Help on a phone |
| 4 or 5 riders, 1 seat a lift | Fewest counts ran from 19 to 43 stops: long rounds of single trips, with less to plan |

So the level has **four riders and two seats a lift**.

**The kept cases.** With the row below, a second run of 12,000 seeded draws gave 3,102 draws that passed the first checks (distinct riders, at least two crossing the water, nobody waiting where a lift starts) and kept 37 of them: about 1 in 84, the longest wait 1,377 draws. Their fewest ran from 11 to 18 (11: 2, 12: 2, 13: 3, 14: 6, 15: 5, 16: 12, 17: 2, 18: 5). Two lifts beat one four-seat lift by 2 stops in 30 of them, by 3 in 4 and by 4 in 3; the hasty plan was 1 to 12 stops longer than the fewest.

**Event stops still hold.** The search only tries rides to event stops: for each lift, a waiting rider's landing or the stop of a rider in that lift. A ride through a stop where nothing happens costs the same as two rides, as at levels 1–4; with two lifts this is measured rather than proven. Every-stop search agreed with event-stop search on all 37 kept cases and at every sampled position below; it reached up to 18,520 positions (41 ms), against at most 4,591 for event stops.

**Hints.** From 300 positions (ten for each of 30 kept cases, each after up to eight random actions), following hints delivered everyone in exactly that position's fewest stops every time.

**No dead ends.** Either lift can ride to any stop and nothing is ever refused except a full lift, so every position has a finish, as at levels 1–3.

## The model, for the build

- **A position gains a second lift.** The level adds, beside the built one-lift position, the two lifts' stops (left, right) and which lift each riding rider is in; `positionKey` must include both, or the search would merge different positions. The probe used a rider state per lift (waiting, in the left lift, in the right lift, delivered); the build may extend the built `Position` with an optional field, as level 5 added `at`, or keep a small two-lift model beside it, as long as levels 1–5's `fewest`, hints and pools stay exactly as built (a rule test checks).
- **The two actions** carry the lift: **ride** (`{ kind: 'ride'; lift; stop }`) moves that lift and adds its distance to the one meter; riders in that lift whose stop is on the way, or is the landing, get off there. **Get on** (`{ kind: 'on'; lift; rider }`) puts a waiting rider on that lift if it stands at their landing with a seat free. Free, as before.
- **Search.** The same bucket-queue search, trying every get-on first, then each lift's rides to its event stops. `solve`, `fewest` and `hintFor` work on the two-lift position; the hint is the first action of a shortest finish, so it names a lift.
- **The hasty plan**, a test of the case only: at each landing everyone who fits gets on, the left lift first, in tag order; then the one ride, over both lifts, to the nearest stop where someone in that lift would get off or, with a seat free in that lift, someone would get on. Ties go to the left lift, then upward.

## The level and its pool

| Level | Riders and seats | Lifts start | Fewest stops | Also required |
| --- | --- | --- | --- | --- |
| 6 · *Two lifts* | 4 riders, 2 seats a lift | left at 1–5, right at −1 to −5 | 11–20 | Distinct riders, at most three a landing, at least two cross the water, nobody waits where a lift starts; two lifts beat one four-seat lift starting at either lift's stop by at least 2 stops; the hasty plan is longer than the fewest |

The one-lift comparison uses a lift with all four seats, not two, so the level is about two routes and not only about more room.

Level 6 draws from a **prebuilt pool** of at least 40 cases, as levels 3 and 5 do. About one draw in 84 that passes the first checks qualifies, and each runs three searches, so a live draw could keep a phone waiting. `scripts/lift-rounds-pool.mjs` gains a level 6 pass with its own seed, writing `LEVEL_6_POOL` into `pool.ts`; a pooled case carries its riders and the two lifts' starting stops. The rule tests recompute every pooled case: its row, its fewest, the one-lift comparison, the hasty plan, and that event-stop and every-stop search agree.

**The worked example, also the authored case.** The left lift starts at 4, the right lift at −3. Riders wait at −1 going to 4, at −2 going to −5, at −4 going to −5, and at 2 going to −1.

1. Send the right lift up to −2 (1 stop) and let the rider for −5 on.
2. Send the left lift down to 2 (2) and let the rider for −1 on.
3. Send the right lift down to −4 (2) and let the other rider for −5 on.
4. Send the left lift down to −1 (3): the rider for −1 gets off, and the rider for 4 gets on.
5. Send the right lift down to −5 (1): both riders get off.
6. Send the left lift up to 4 (5).

That is 14 stops. The left lift alone takes 18 and the right lift alone 16, with two seats or with four. The hasty plan takes 24: it sends the right lift to −2 and on to −1 for the rider going to 4, who then rides down to −5 before going all the way up.

## Moving, feedback and credit

- **Picking a lift.** Two buttons on the top bar, **Left lift** and **Right lift**, each with an arrow to its shaft, its two seats drawn filled or empty, and the lift's colour; the lift is named by its side, never by colour alone. The picked lift's button and car glow. Touch-down squashes the button. Picking is free, is never an action, is never counted and never a miss, and **Back** passes over it. The round starts with the left lift picked.
- **Tapping a landing** sends the picked lift there, with the same ticks, splash, meter count and riders getting off as levels 1–5. Tapping the landing where the picked lift already stands does nothing.
- **Tapping a waiting rider** at a landing where a lift stands: they get on the picked lift if it is there, otherwise the lift that is there. A get-on picks the lift the rider boarded. If that lift is full, the rider shakes their head, free: "The left lift is full." (or right).
- **Back** takes away the last ride or get-on, whichever lift it was, takes that ride's stops off the meter and picks that lift. **Start over** restores the case and picks the left lift.
- **Help** lights the lift's button (when it is not picked) and the landing or rider of the hint, with its line: "Send the left lift to two below the water." or "Let the rider for four above the water into the right lift." Repeating a hint with no change replays it, free. The player always makes the action.
- **Finish, credit and misses** are as at levels 1–5: the finish says the count and the fewest, any finish completes the round with its hints, and nothing counts as a miss.

## Play and presentation

**Upright phone, measured.** A second probe laid out the plan on every view in the game's upright test (the 390 × 844 phone, the 375 × 667 phone, the tall phone with insets, the captioned small phone and a 390 × 625 phone) with `uprightProblems` at 64 units:

- The **shafts sit at the edges**, 12 units in from each side, each **124 units wide** (`carWidth(2)`), the cars drawn small inside them. Riders in a car are not targets at this level.
- The **landings sit between the shafts in two staggered columns**: even stops in the left column, odd stops in the right, as the built layout alternates them, so stops 5 and −5 sit in the right column, away from Home's corner. Each landing is 230 units wide; a short floor strip at its stop reaches across to the far shaft, so both lifts serve every landing. The built pitch and landing height carry over unchanged (110 on the 390 × 844 phone, 43 on the captioned view, where a landing is 76 units tall).
- **Three riders on a landing** are 73 units wide each (36.9 CSS pixels on the 390 × 844 phone), above the grown-up minimum of 64 and below the 44-pixel comfort line. The landing itself, 230 units wide, is the ride target. Whether riders that size are comfortable is for the grown-ups' phone play.
- The **top bar** holds the two lift buttons (220 × 64 units each) with the meter between them, clear of Home and help. **Back**, **Start over** and **Help** keep their row at the bottom.
- On all five views nothing overlapped, left the view or sat in Home's column or the guide's corner, and the lowest landing stayed 12–20 units above the buttons.
- **Cars 168 units wide do not fit:** with level 5's car width the landings shrink to 186 units and each of three riders to 58, under 64. So level 6 does not make the cars' seats tap targets, and a lift is picked on the top bar rather than by tapping its car.
- The left car at stop 5 is drawn from 12 to 136 units across and from 172 units down, so its top edge passes under the help column's lower end (which ends at 210). It is not a target there. The build's screenshot checks it reads clearly, and may drop the shaft's top a few units: the captioned view keeps a pitch of at least 40 with the top at 200, not at 222.

**Sideways.** The column of bar, buttons and note on the left as at levels 1–5, with the two lift buttons stacked in it, and the two shafts at the edges of the region to its right with the staggered landings between them. On the 844 × 390 phone each landing column is 321 units wide (riders 103 units). On the 1024 × 768 tablet the built 230-unit column leaves landing columns of 152 units (riders 47, under 64), so there the column narrows to 126 units, which by the same arithmetic gives 204-unit columns and 64-unit riders; the layout test checks it and the layout returns null rather than shrink a target.

**Layout test:** at level 6, on every view in the upright test plus the sideways and tablet views, the landings, lift buttons and bottom buttons are apart and at least 64 units; three riders on any landing are targets apart from the other landings; nothing sits in Home's column or the guide's corner; both shafts fit inside the view. The smallest target in CSS pixels at 390 × 844 is recorded.

**Instruction** (`ctx.instruct`, a new line `lift-rounds.start.two`): "Take every rider to their stop. There are two lifts with two seats each. Pick a lift, then tap where it goes. Every stop either lift travels counts. Use as few stops as you can."

**Voice**, all under the unrendered `lift-rounds.*` prefix, on device speech, with `{lift}` slotted as "left lift" or "right lift" and stops through `stopName`:
- `lift-rounds.hint.send` "Send the {lift} to {stop}."
- `lift-rounds.hint.board` "Let the rider for {stop} into the {lift}."
- `lift-rounds.full.lift` "The {lift} is full."

The voice-coverage test covers both new hint kinds.

**How-to card:** both lifts, a finger tapping **Left lift** and then a landing, the left lift riding there, and the meter counting; the note "Both lifts' stops count."

**Ghost finger** plays the first shortest finish from the start, tapping a lift button before each ride that changes lifts.

**Grown-ups' wording** adds to the game's line: "At level 6 two lifts share the riders and one count of stops."

**`describeLevel` for 6:** "Two lifts: two lifts share the riders and one trip meter; send each where it saves the most stops."

## Build batch

**`lift-rounds 4`, level 6.** The two-lift position, actions and search in `logic.ts`, the hasty plan for two lifts, the level 6 pool and its script pass, the two-shaft layouts with the lift buttons, the new lines, the how-to card and `describeLevel` for 6.

**Checks:** typecheck and unit tests, which cover:
- rides and get-ons on hand-written two-lift positions: a rider getting off the moving lift on the way while the other lift's riders stay, a full lift, a get-on at a landing where both lifts stand, and `positionKey` telling apart positions that differ only by which lift a rider is in;
- levels 1–5 unchanged: their `fewest` and hints equal the built ones;
- every pooled level 6 case recomputed against its row, with event-stop and every-stop search giving the same fewest, and the worked example's 14, 18, 16 and 24;
- the hint walk at level 6 from sampled positions;
- the layout test above and voice coverage.

**Browser and build:** one filtered `liftrounds` play at level 6 on a 390 × 844 touch phone with captions: pick each lift, try a full lift, take a ride back with **Back**, follow Help to the finish with one sticker, rotate once. One upright screenshot with both lifts away from the water, `fingerdemo` at level 6, and a build.

Later proposals, not in this batch: **Same case again** stays as the [main definition](lift-rounds.md#build-batches) lists it.

## Source check

Nothing new was opened. The two lifts, their starting stops, the pool row and every count above are game rules, checked with the probes on the built `logic.ts` and `layout.ts`; the riders and stops are invented, so no fact needs a source or a reviewer. Whether 73-unit riders and a lift picked on the top bar read clearly at phone size is for the build's screenshot and the grown-ups' phone play. Completing a round shows that the player delivered every rider in this case. It is not evidence about number sense in general.
