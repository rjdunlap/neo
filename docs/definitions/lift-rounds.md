# Lift Rounds, levels 1–4 (definition)

**Built:** levels 1–4 (PR [#2703](https://github.com/rjdunlap/neo/pull/2703) completes the defined ladder).

Documentation packet, 2026-12-03, branch `claude/define-lift-rounds`, [PR #2692](https://github.com/rjdunlap/neo/pull/2692). Slice 5 of the [integers study](../deep-dives/subjects/integers.md#build-slices-in-order), its grown-up row: "deliver every rider to their stop with the fewest stops travelled, two riders at a time; par by search". The study held it for the Lantern Lake capacity test, and the [2026-11-17 record](../archive/DECISIONS-2026-11-17.md#games) says that test is met, so it is an ordinary new grown-up game. Two build batches follow below.

## What you do

A glass lift runs up and down a shaft on the pier at Lantern Lake. Its stops go from five above the water to five below, and the water is stop 0, exactly as in Sea Lift. Riders wait on the landings, each holding a tag with the stop they are going to. The lift has two seats (three at level 3). Tap a landing and the lift rides there; at the lift's landing, tap a waiting rider and they get on. A rider gets off by themselves when the lift reaches or passes their stop. A trip meter adds up every stop the lift travels. The round is finished when every rider is off at their stop, and the finish says how many stops it took and the fewest it can be done in.

The learning is distance on a line that goes below zero: from three above the water to two below is five stops, not one, and every ride adds its distance across the water to the meter. Planning a short route means comparing such distances again and again: is the rider at four above closer than the one at two below? The capacity turns it into a small scheduling puzzle, the kind a lift's controller solves. The study pitches it at 13 and up, and its child counterparts (stops, order and distance across the water) are Sea Lift levels 1–5, so this game is only for `grownup`.

Use stable level IDs 1–4 and the `grownup` band only. Use Counting Cove as the learning region, the home of Sea Lift, and Logic as the challenge (skills `negative-numbers`, `number-line`, `distance`, `planning`). Add one Lantern Lake tile through the existing land paging; every page keeps its targets. Use the classic round contract: level progress and one sticker. The riders, the lift and the trip meter are round state. It carries no economy, inventory, streak, daily case, saved best or record of rides. It ships with `upright: true` and its upright layout test in the first batch, as the [2026-11-17 record](../archive/DECISIONS-2026-11-17.md#games) requires of new grown-up games.

## Identity and overlap

- **Sea Lift** (`sea-lift`) is the same shaft. Its levels 1–5 ask the child one question at a time (a stop, an order, a distance, a twin) and its grown-up level 6 asks where a ride log ends or began. Each is answered with one tap and judged right or wrong. Lift Rounds asks for a whole route: many taps, none of them wrong, under a seat limit, scored against a par. It is a planning puzzle, not a question, so it is its own game in Lantern Lake rather than Sea Lift level 7, and Sea Lift is left unchanged.
- **Ferry Jam** and **Harbor Orders** are the other "fewest" puzzles nearby. Ferry Jam slides boats on a grid; Harbor Orders plans production by the morning. Neither has a number line or riders.
- **Relay Woods' grown-up cases** count fewest paths on a map. Lift Rounds' "map" is one line with signed stops, and its cost is distance along it.
- **Not here:** money, fares or debt (the study's decision 5: rides, not money); a timer, a star rating, a ranking or a saved best; a typed answer; real lifts' rules beyond the one at level 4; riders getting off anywhere but their own stop (a later proposal below).

## The model

Keep the model in `logic.ts`. It is small and closed.

**Stops.** The eleven stops from 5 to −5, Sea Lift's `STOPS`. The lift starts each round at the water (0).

**A rider** has a stop where they wait (`from`) and a stop they are going to (`to`), different stops. Each case has distinct start-and-destination pairs and at most three waiting riders per landing. Everyone waits above or below the water, so the first tap sends the lift to a rider.

**A position** is the lift's stop and each rider's state: waiting, riding or delivered.

**The two actions.**
1. **Ride.** Tap any landing other than the lift's. The lift rides there and the meter adds the distance, the difference between the two stops (from 3 to −2: 5). Every rider on board whose stop is on the way, or is the landing itself, gets off there. A ride is never refused at levels 1–3.
2. **Get on.** Tap a waiting rider on the lift's own landing. They get on if a seat is free. Getting on is free and adds nothing to the meter.

Waiting riders on other landings are not tappable as riders: a tap on them is a tap on their landing, which sends the lift there. A rider on board cannot be put off early.

**Level 4's rule, *Going my way*.** While anyone is on board, the lift only rides toward every rider's stop and never past it. A rider gets on only if their stop is the same way from here as the stops of everyone already on board. A refused ride or get-on is free: the landing or rider wobbles and the rider says why once (below).

**No dead ends.** From every position a finish exists: at levels 1–3 ride to any rider's stop; at level 4 the nearest stop of a rider on board is always allowed, and every waiting rider can get on once the lift is empty. In the prototype, runs of up to eight random actions from the start of 805 sampled cases, at every level, never reached a position without a finish.

**The fewest stops** (`fewest(case, position)`) is a shortest-path search over positions (a bucket queue, since every cost is a whole number of stops from 0 to 10) whose goal is every rider delivered. It only needs to try rides to an **event stop**: a waiting rider's landing or the stop of a rider on board. A ride through a stop where nothing happens costs the same as two rides, so leaving those out changes no count. The same search records the first action of the shortest finish it found, which is the hint. In the prototype a whole search took under 2 ms on a laptop at level 3 (at most 2,336 positions); the other levels are smaller.

## Levels and the generator

| Level | Riders and seats | Fewest stops | Also required |
| --- | --- | --- | --- |
| 1 · *Two at a time* | 3 riders, 2 seats | 8–20 | At least two riders cross the water; the seats matter (with room for everyone the fewest is smaller) |
| 2 · *Who gets on first* | 4 riders, 2 seats; three of them wait on one landing | 12–22 | As level 1; which two get on at the crowded landing matters (some choice of two makes the fewest from there larger); the nearest-first plan below is longer than the fewest |
| 3 · *Three seats* | 6 riders, 3 seats | 16–30 | At least two riders cross the water; the seats matter; nearest-first is longer |
| 4 · *Going my way* | 5 riders, 2 seats, the rule above | 14–26 | At least two riders cross the water; the seats matter; nearest-first is longer; the rule matters (without it the fewest is smaller) |

**Nearest-first** is the plan a hasty player makes, used only as a test of the case: at each stop everyone who fits gets on, in tag order, then the lift rides to the nearest stop where someone would get off or, with a seat free, get on (upward on a tie). A case where it already gives the fewest has no planning in it, which is why levels 2–4 reject one.

**The generator** for levels 1, 2 and 4 draws from `ctx.rng` and redraws until the case is valid: each rider's landing and stop from the eleven stops (level 2: one landing drawn for the three who share it), then the level's row and the rules above, with `fewest` run for the case, for the case with a seat for everyone, for nearest-first, and at level 4 without the rule.

Level 3 draws from a **prebuilt pool** of at least 40 cases, made by a seeded script beside the game's logic and checked into the game folder, as Box Balance does for its level 4. Its cases are fine to draw live on a laptop (about 15 ms a draw in the prototype, the longest wait 56 draws), but up to three six-rider searches per draw could keep a phone waiting a second or more before the round. The rule tests recompute every pooled case's fewest stops and row.

A prototype of this model, written with this packet and not committed, kept these shares of 2,000 seeded draws per level: level 1, 89 (fewest 9–20; nearest-first already fewest in 15 of them; longest wait 86 draws); level 2, 260 (fewest 12–22; nearest-first 1 to 15 stops longer; longest wait 58); level 3, 179 (fewest 16–29; nearest-first 1 to 21 longer; longest wait 56); level 4, 93 (fewest 14–26; nearest-first 1 to 21 longer; longest wait 74). Every kept case was different. These numbers show the generator is practical. They are not rule-test totals: the build's tests check the properties below on their own seeds.

**What each level asks.** Each example was checked with the prototype's search. A stop is written as a numeral, −2 being two below the water.

- **Level 1.** Riders at 4 going to −1 and to 2, and a rider at 3 going to −2. Ride to 4 (4 stops) and take both; the rider at 3 cannot fit. Ride to 2 (2), where one gets off; back up to 3 (1) for the third rider; then down to −2 (5), the first rider getting off at −1 on the way. 12 stops. With room for everyone it is 10; taking whoever is nearest each time costs 18.
- **Level 2.** Three riders at 3 going to 4, −3 and −4, and one at −1 going to −5. Ride to 3 (3) and take the riders for 4 and −3; ride to 4 (1); back to 3 (1) for the rider to −4; down to −3 (6); back up to −1 (2) for the last rider; down to −5 (4), dropping −4 on the way. 17 stops. Taking the two going down first costs 24, and nearest-first costs 30.
- **Level 3.** Riders at −5 going to 1 and to 5, at 1 going to −2, at 4 going to 5, and at −1 going to 1 and to 2. Ride to −1 (1) and take both; up to 1 (2), one off, the rider for −2 on; down to −5 (6), dropping −2 on the way, and take both; up to 4 (9), dropping 1 and 2 on the way, and take the last rider; up to 5 (1). 19 stops; nearest-first costs 31.
- **Level 4.** Riders at −2 going to 2, at −1 going to 4, at 1 going to 5 and to 0, and at 5 going to 3. Ride to −2 (2), passing the rider at −1: taking them first would mean riding down to −2 with them on board, which the rule forbids. Take them up to 2 (4); down to 1 (1) for the rider going to 0, and down to 0 (1); to −1 (1) for the rider going to 4; up to 1 (2) for the rider going to 5; up to 4 (3) and 5 (1), where the rider going to 3 gets on; down to 3 (2). 17 stops. Without the rule it is 15.

One case is a round at every level. Redisplay the same riders, lift and meter through resize and rotation.

## Moving, feedback and credit

- **Tapping a landing.** Touch-down squashes the landing at once and the lift starts moving, with Sea Lift's pentatonic tick per stop (rising going up, falling going down) and its splash as it passes the water. The meter counts up stop by stop as the lift moves. A rider getting off steps onto their landing, says their stop ("Two below the water. My stop!"), waves and walks off; their tag stays on the landing as a small delivered mark.
- **Tapping a waiting rider** at the lift's landing: they hop into a free seat. With no free seat, the rider shakes their head, free: "The lift is full."
- **Level 4 refusals** are free and spoken once per round each: a landing the rule forbids is drawn faded while anyone is on board, and tapping it says "We’re going up. Let the nearest rider off first." (or down); a rider going the other way says "I'm going down. I'll wait."
- **Trip meter** on the top bar: "Stops: 12", the seats beside it filled or empty. **Back** takes the last ride or get-on away (and takes its stops off the meter); **Start over** restores the case. Both are free and uncounted.
- **Finish.** When the last rider is off, the delivered tags ring in turn on pentatonic notes and the note under the shaft says the count and the fewest: "Delivered in 21 stops. It can be done in 17." or "Delivered in 17 stops, the fewest there is." Any finish completes the round through the normal shell with its hints. The fewest is never shown before the finish.
- **No misses.** Every allowed action is true play, so nothing counts as a miss. The game reports 0 misses, as Box Balance and Lantern Lights do.
- **Help** gives one hint and counts one, and repeating a hint with no change replays it, free. A hint is the first action of a shortest finish from the current position, shown by lighting its landing or rider with a short reason: "Go to two below the water." or "Let the rider for four above the water on." The lit landing is always an event stop, so a hint never asks for a ride that stops where nothing happens. The player always makes the action.
- **Hints always lead somewhere.** Following hints from any position delivers every rider in exactly that position's fewest stops. The rule test walks sampled cases from sampled positions at every level (the prototype's 805 walks all did).
- **Supported finish.** Following every hint finishes the round, with those hints counted. No round can end unfinished, and no action is ever made for the player.

## Play and presentation

- **Scaffold and helpers.** Use the [new-game scaffold](../NEW-GAME.md) and the existing `onTap`, coach and round helpers. From Sea Lift, import rather than copy: `STOPS`, `numeral` and `stopName` (a stop's spoken name is "two below the water", never a bare sign), `friendArt` from its `common.ts`, and the shaft's measures (`LANDING`, `MIN_PITCH`, `PET_CORNER`, the upright pitch of 110). Other games import across folders already (Tide Tables does); check the [reuse map](../DESIGN.md#reuse-map) before adding a helper. Move nothing out of Sea Lift unless both games need a change to it.
- **Riders.** A rider is one of Sea Lift's friends (a land friend if they wait above the water, a sea friend below, either at 0) holding a tag with their stop's numeral; a stop below the water carries the minus sign **and** Sea Lift's bubble mark, so the sign is never the only cue. Looks may repeat within a case; a rider is named by their stop ("the rider for two below the water"), never by colour alone.
- **Upright phone first.** At 390 × 844 with captions and the active guide, set out top to bottom: the top bar (the meter and the seats), the shaft centred as in Sea Lift's upright plan, with stops 5 to −5 at a pitch of 110 units and landings alternating left and right of it, and **Back**, **Start over** and **Help** in a row at the bottom where Sea Lift's upright card zone is. Each landing is 110 high and wide enough for three waiting riders side by side, and the car is wide enough for its seats (two, or three at level 3), with riders on board drawn small since they are not targets.
- **Targets.** Every landing, waiting rider and button is at least 64 logical units, and a waiting rider is 96 wide where the view allows. A layout test records the smallest target in CSS pixels at 390 × 844 (the [thumb table](phone-portrait.md); about 44 CSS pixels is the line below which a board must zoom or scroll), checks that a landing with three riders and a three-seat car fit beside the shaft, and that nothing sits in the pet's bottom-left corner. The layout returns null rather than shrink a target, and then the sideways plan is used, as in Sea Lift.
- **Landscape.** The shaft at the right, as in Sea Lift's sideways plan, landings alternating beside it, and the meter and buttons in a column on the left above the pet's corner.
- **Captions and the guide.** Reserve their space first.
- **Reading.** The tags and meter are numerals beside drawn things, as befits a grown-up puzzle. The instruction, every hint, each rider's stop and the finish are spoken, so the round never depends on print alone. Navigation to the game requires no reading.
- **Art.** Draw the pier, shaft, car, seats, tags, meter and the new hub icon (the glass lift with two riders and a tag) in Pixi `Graphics` with palette colours, in the paper cut-out and crayon outline style ([art style](../ART-STYLE.md)), reusing Sea Lift's shaft drawing where it can be shared. Lantern Lake's evening light suits a dusk sky over the same sea.

**Voice.** Keep the voice lines in `voice.ts` under the game's own unrendered prefix (`lift-rounds.*`, outside the clip renderer’s prefixes), so they stay on device speech; slot every stop through `stopName`. The lines are:

- **Stage lines:** the instruction; the get-off line "{stop}. My stop!"; the finish lines "Delivered in {n} stops. It can be done in {m}." and "Delivered in {n} stops, the fewest there is."
- **Hint lines:** two ("Go to {stop}." "Let the rider for {stop} on.").
- **Cues:** "The lift is full."; level 4's "We’re going {way}. Let the nearest rider off first." and "I'm going {way}. I'll wait."

A unit test checks that every hint the search can produce has a voice line. The instruction is `ctx.instruct`: "Take every rider to their stop. The lift holds two at a time. Use as few stops as you can." (three at level 3; level 4 adds "Nobody rides away from their stop.").

**How-to cards.**
- Level 1 shows a ride to a landing, two riders getting on and the meter counting, with the note "Every stop the lift passes counts."
- Level 2 shows three riders on one landing and the two going the same way getting on.
- Level 3 shows the third seat.
- Level 4 shows a faded landing the other way from the riders on board.

The ghost finger plays the first shortest finish from the start.

**Co-play and off-screen.** In co-play, one person plans the next ride aloud and the other keeps the count before the lift moves; swap each round. Off-screen, on a staircase or a taped line with a zero, carry two toys at a time to numbered steps and count every step walked, then try to beat it.

**Grown-ups' wording.** Name what the game asks: "Take every rider to their stop above or below the water, a few at a time, and count every stop the lift travels; the finish shows the fewest it can be done in." It may add that this is distance on a number line below zero and route planning. It makes no claim about school results or mathematical ability.

## Build batches

1. **`lift-rounds 1`, levels 1–2.** This is the new game: the shaft, landings, riders and tags, the car and its seats, rides and getting on, getting off on the way, the meter, **Back** and **Start over**, `fewest` with its hints, the finish with the fewest stops, and the upright and sideways layouts.

   **Checks:** typecheck and unit tests, which cover:
   - rides and get-ons on hand-written positions, including a rider getting off on the way, a full car, and a tap on another landing's rider counting as a ride;
   - `fewest` against the worked examples above, and that searching only event stops gives the same count as searching every stop;
   - the generator: over sampled seeds at levels 1 and 2, a valid case is found within 500 draws and meets its row;
   - the hint walk from sampled positions, and that no hint makes an action or lights a stop where nothing happens;
   - the upright layout test at 390 × 844 (smallest target in CSS pixels, three riders on a landing, the pet's corner) and the sideways one;
   - voice coverage;
   - registry, lands and paging.

   **Browser and build:** one filtered `liftrounds` play on a 390 × 844 touch phone with captions, reaching Lantern Lake through the normal grown-up route and its page. Finish level 1, then at level 2 fill the car, try a full get-on, take a ride back with **Back**, follow Help to the finish, rotate, and finish with one sticker. Take one upright screenshot mid-case with riders on board, run `fingerdemo` at level 2, and build.
2. **`lift-rounds 2`, levels 3–4.** This adds the third seat with the level 3 pool and its script, and level 4's rule with its faded landings and refusals.

   **Checks:** typecheck and unit tests (every pooled level 3 case recomputed against its row, the level 4 generator and its row, that no position reachable at level 4 lacks a finish, the hint walk at levels 3–4, the layout test with a three-seat car), one filtered play at level 4 with one refused ride and one hint, one upright screenshot of level 3, `fingerdemo` at level 4, and a build. The batch runs after batch 1.

Later proposals, not in these batches:
- **Same case again** after the finish, so a player who went over the fewest can try for it; it needs a shell choice about replaying one round, as Box Balance's packet notes too.
- **Step off to wait:** a rider may get off at any landing and be picked up later, which can shorten some routes; it needs its own search check. [Defined](lift-rounds-5.md) 2026-12-10 as level 5, with that check, and built the same day ([PR #3136](https://github.com/rjdunlap/neo/pull/3136)).
- **Two lifts** in two shafts sharing the riders, which needs its own layout check. [Defined](lift-rounds-6.md) 2026-12-10 as level 6, with that check and a search check.
- The study's play-with line for Sea Lift (a grown-up calls the ride and the child drives) belongs on Sea Lift's co-play notes, not here.

## Source check

Nothing new was opened for this packet. The study's sources stand as it recorded them (the CCSS 6.NS.C and 7.NS.A text, England's programmes of study for negative numbers, and the research it names). Distance between two stops as their difference, across zero, is CCSS 7.NS.A.1.c's "distance between two rational numbers"; the grown-ups' wording does not cite it.

The rides, the seats, the rule, the validity rows and the fewest-stops count are game rules, and every example on this page was checked with the prototype's search. The riders and stops are invented, so no fact needs a source or a reviewer. Whether three riders on a landing read clearly at phone size, and whether level 4's rule feels fair rather than fussy, are for the building session's screenshot and the grown-ups' phone play. Completing a round shows that the player delivered every rider in this case. It is not evidence about number sense in general.
