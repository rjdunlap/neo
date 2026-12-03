# Lift Rounds, levels 1–3 (definition)

Documentation packet, 2026-12-03, branch `claude/nightly-define-lift-rounds`, [PR #2691](https://github.com/rjdunlap/neo/pull/2691). Slice 5 of the [integers study](../deep-dives/subjects/integers.md#build-slices-in-order), its grown-up row: "deliver every rider to their stop with the fewest stops travelled, two riders at a time; par by search". The study waited on the Lantern Lake capacity test, and the [2026-11-17 record](../archive/DECISIONS-2026-11-17.md#games) says that test is met, so this is an ordinary new grown-up game. Two build batches follow below.

## What you do

Sea Lift's glass lift runs on its pier at Lantern Lake, from five stops above the water to five below, with the dock at the water line. Friends wait on landings above and below the water, each with a tag saying where they want to go ("two below the water"). The car holds two friends. Tap a landing and the lift rides there, ticking off every stop it passes; whoever in the car wants that stop gets off, then whoever waits there gets on if there is a seat. The round is finished when every friend is where they wanted to be. The finish says how many stops the lift travelled and the fewest it can be done in.

The learning is distance and order on a number line that crosses zero: from 3 above the water to 2 below is five stops, and a ride's length is the same whichever way it goes. The puzzle on top is a small routing plan (which friend first, who shares the car, when a full car must pass a waiting friend). The study pitches it at 13 and up for the grown-ups' band. The child's rides on the same shaft are Sea Lift levels 1–6, so this game is only for `grownup`.

Use stable level IDs 1–3 and the `grownup` band only. Use Counting Cove, the numbers subject and Sea Lift's region, as the learning region and Logic as the challenge. Add one Lantern Lake tile through the existing land paging; every page keeps its targets. Use the classic round contract: level progress and one sticker. The riders, the car, the stops travelled and the moves are round state. It carries no economy, inventory, streak, daily case, saved best or record of moves, and it uses rides, never money (the study's decision 5).

The shape comes from the study's grown-up row and from the classic lift and taxi routing puzzles (deliver every passenger with the fewest moves). Nothing here copies a specific game.

## Identity and overlap

- **Sea Lift** (`sea-lift`) asks one friend at a time where a stop is, how far, or where a log of rides ends. Lift Rounds keeps its stops, its zig-zag landings, its friends and its car, and asks a different question: in which order to serve several friends at once with a two-seat car. Sea Lift's level 6 ride log stays the grown-up rung of reading signed rides; this game is the planning rung.
- **Harbor Orders** and **Box Balance** are the shelf's other grown-up puzzles with a fewest-moves finish. Neither has a number line or a route.
- **Not here:** building floors (the study's rule: stops above and below the water, never floors); real depths or heights; money, fares or owing; a timer or waiting friends who get cross; a star rating, ranking or saved best; more than two seats; more than eleven stops.

## The stops, the car and the fewest stops

Keep the model in `logic.ts` and reuse Sea Lift's `STOPS`, `stopName`, `numeral` and `path` from `src/games/sea-lift/logic.ts`.

**Stops** are −5 to 5; 0 is the dock. **A rider** has a stop where they wait (`from`, never the dock) and a stop they want (`to`, any other stop, the dock included). No two riders wait at the same stop. A case has three or four riders. The lift starts at the dock with an empty car of **two seats**.

**A rider's state** is waiting, riding or delivered. **A position** is the lift's stop and every rider's state.

**The move.** Tap any landing other than the one the lift is at. The lift rides there and the **stops travelled** go up by the distance, `|to − from|`, one tick a stop. At the landing, in this order: every riding friend who wants this stop gets off (delivered), then every waiting friend here gets on while a seat is free. A friend whose stop the lift only passes does nothing; only the landing tapped is a stop. Stopping where nothing happens is allowed and simply costs its distance. A friend left waiting because the car was full says so ("No room yet. I'll wait."), free.

**Finished** when every rider is delivered; at level 3 the lift must also be back at the dock.

There is no wrong move and no dead end: from every position some sequence of stops finishes. **Back** takes the last stop away (and its stops travelled) and **Start over** restores the case, both free and uncounted.

**The fewest stops** (`fewest(case, position)`) is a shortest-path search over positions (at most 11 × 3⁴ = 891), where a stop costs its distance and the goal is finished. Distances are small whole numbers, so a bucket queue (Dijkstra by cost) is enough; the prototype visited at most 640 positions from a level's start.

## Levels and the generator

| Level | Riders | Fewest stops | Also required |
| --- | --- | --- | --- |
| 1 · *Two at a time* | 3 | 10–20 | Sharing the car matters: with one seat the fewest is at least 3 more |
| 2 · *A full car* | 4 | 14–24 | Sharing matters (as level 1), and the two-seat limit matters: with four seats the fewest is at least 2 less, so a full car has to pass a waiting friend at least once on every shortest finish |
| 3 · *Home to the dock* | 4 | 18–28, finishing at the dock | As level 2, and coming home changes the plan: the fewest with the return is less than the fewest without it plus the walk home from the nearest place such a plan can end |

**At every level** at least two rides cross the water, at least one rider waits above the water and one below, and the obvious plan is not enough: always going to the nearest stop where someone gets on or off (a nearest-first greedy, with ties to the lower stop) travels at least 2 stops more than the fewest.

**The generator** for levels 1–2 draws a case from `ctx.rng` and redraws until it is valid: pick the riders' waiting stops from the ten stops off the dock, all different, and each rider's wanted stop from the other ten stops; check the level's row and the rules above with `fewest` at one, two and four seats and the greedy. A prototype of this model, written with this packet and not committed, kept 190 of 3,000 seeded draws at level 1 (fewest 10–20, the longest wait 77 draws) and 302 of 3,000 at level 2 (fewest 14–24, longest wait 62), each draw well under 5 ms, so a case is ready in well under a second.

Level 3 draws from a **prebuilt pool** of at least 40 cases, made by a seeded script beside the game's logic with the same steps and checked into the game folder, because its last rule keeps few draws (44 of 3,000 in the prototype, the longest wait 333). The rule tests recompute every pooled case's fewest stops and row.

These numbers show the generator is practical. They are not rule-test totals: the build's tests check the properties on their own seeds.

**What each level asks.** Each example was checked with the prototype's search; the first rounds are authored from them so the how-to card and the ghost finger open on the same story.

- **Level 1.** A waits at 3 below and wants 5 below; B waits at 1 above and wants 4 below; C waits at 5 above and wants 3 below. Go up to 1 (B gets on), up to 5 (C gets on, the car is full), down through the water to 3 below (C gets off and A gets on in the seat C left), on to 4 below (B off), on to 5 below (A off): 1 + 4 + 8 + 1 + 1 = **15 stops**. One friend at a time takes 25; going to the nearest friend first takes 25 too.
- **Level 2.** A waits at 2 and wants 2 below; B waits at 4 and wants 2 below; C waits at 3 and wants 4 below; D waits at 2 below and wants 5. Go to 2 (A on), to 2 below (A off, D on), up to 3 (C on, full), to 5 (D off), back down to 4 (B on), to 2 below (B off), to 4 below (C off): 2 + 4 + 5 + 2 + 1 + 6 + 2 = **22 stops**. The full car passes B at 4 on the way up and comes back for B; with four seats it would be 18.
- **Level 3.** A waits at 4 below and wants 5; B waits at 1 and wants 2; C waits at 5 below and wants 3 below; D waits at 2 below and wants 5. Go to 4 below (A on), 5 below (C on), 3 below (C off), 2 below (D on), up to 5 (A and D off), back to 1 (B on), 2 (B off), and home to the dock: 4 + 1 + 2 + 1 + 7 + 4 + 1 + 2 = **22 stops**. Without coming home the best plan does B's short ride first and ends at 5 (19 stops), which would take 24 with the walk home: the return moves B's errand from first to last.

One case is a round at every level. Redisplay the same lift, riders and count through resize and rotation.

## Moving, feedback and credit

- **Tapping a landing.** Touch-down squashes the landing at once. The car glides along the shaft, about 0.2 s a stop, a soft pentatonic tick at each (rising up, falling down) and Sea Lift's splash as it passes the water; the counter on the top bar goes up by one at each tick. Then friends get off (a small hop onto the landing and their tag turns to a tick) and on. Taps during a ride are ignored.
- **The stop the lift is at**, a friend, the car, the water or the sky: never a move. Tapping a friend says where they want to go, free.
- **Stops travelled** counts on the top bar beside two seat marks that fill as friends get on. Back takes the last stop off.
- **Finish.** When every friend is delivered (and at level 3 the lift is home), the friends wave from their landings, the landings they reached ring in turn on pentatonic notes and the pet says the count. The note under the shaft says the stops and the fewest: "Done in 19 stops. It can be done in 15." or "Done in 15 stops, the fewest there is." Any finish completes the round through the normal shell with its hints. The fewest stops are never shown before the finish.
- **No misses.** Every stop is allowed and every position can finish, so nothing counts as a miss. The game reports 0 misses, as Lantern Lights and Box Balance do.
- **Help** gives one hint and counts one, and asking again with no change replays it, free. A hint is the first stop of a shortest finish from the current position, preferring a stop where someone gets on or off, shown by lighting that landing with a short reason: "Pick up the friend at two below the water." "Take the turtle off at five above the water." "Bring the lift home to the dock." The player always makes the move.
- **Hints always lead somewhere.** Following hints from any position finishes in exactly that position's fewest stops. The rule test walks sampled cases from sampled positions at every level.
- **Supported finish.** Following every hint finishes the round, with those hints counted. No round can end unfinished, and no move is ever made for the player.

## Play and presentation

- **Scaffold and helpers.** Use the [new-game scaffold](../NEW-GAME.md) and the existing `onTap`, coach and round helpers. Reuse Sea Lift's `shaftLayout`, landing, car and water art, its friends (`friendArt` in `src/games/sea-lift/common.ts`) and its splash, rather than drawing new ones; check the [reuse map](../DESIGN.md#reuse-map). If the build needs Sea Lift's drawing code outside its scene, move it to a shared module in a small first commit with Sea Lift's tests rerun.
- **Friends and tags.** A friend stands on their landing with a paper tag above them: the wanted stop's numeral (`−2`, `3`, `0`) and, for a stop below the water, Sea Lift's bubble mark, so the minus sign is never the only cue. A riding friend shows in the car with the same tag. Friends waiting above the water are land friends and below it sea friends, as in Sea Lift; each friend in a case is a different animal, so no friend is told apart by colour alone.
- **Upright phone first.** At 390 × 625 with captions and the active guide, use Sea Lift's upright shaft. The strip under it (Sea Lift's card zone) holds the stops-travelled count with the seat marks, and **Back**, **Start over** and **Help** in a row.
- **Targets.** Every landing keeps Sea Lift's 130 × 110, and every button is at least the grown-up minimum of 64 logical units. A layout test checks those sizes, that eleven landings with a friend and tag on each fit above the caption at 390 × 625, and that nothing sits in the pet's bottom-left corner. Taps resolve to the nearest landing, as in Sea Lift.
- **Landscape.** Sea Lift's sideways shaft, with the count and the buttons in the column on the left where its request card stands.
- **Captions and the guide.** Reserve their space first.
- **Reading.** The tags and the count are numerals beside drawn things, as befits a grown-up puzzle. The instruction, every hint, every friend's line and the finish are spoken, so the round never depends on print alone. Navigation to the game requires no reading.
- **Art.** Draw the new hub icon (the glass lift with two friends in the car and a tag) and the tags and seat marks in Pixi `Graphics` with palette colours, in the paper cut-out and crayon outline style ([art style](../ART-STYLE.md)). Use existing ticks, splash and confirmation sounds or pentatonic notes.

**Voice.** Keep the voice lines in `voice.ts` under the game's own unrendered prefix (`liftrounds.*`, not in the clip renderer's prefixes), so they stay on device speech; slot every stop and friend. Stops are spoken with Sea Lift's words ("two below the water", "the water" for the dock); "minus" and "negative" do not appear. The lines are:

- **Stage lines:** the instruction; "Everyone is where they wanted to be."; the finish line with the count slotted.
- **Friends:** "{stop}, please!" when tapped or on getting on; "No room yet. I'll wait."; a thank-you on getting off.
- **Hint lines:** three ("Pick up the {friend} at {stop}." "Take the {friend} off at {stop}." "Bring the lift home to the dock.").

A unit test checks that every hint the search can produce has a voice line. The instruction is `ctx.instruct`: "Take every friend to their stop. The lift holds two. Travel as few stops as you can." Level 3 adds: "Then bring the lift home to the dock."

**How-to cards.**
- Level 1 shows a friend getting on, a ride through the water with the counter ticking, and a friend getting off, with the note "Only the landing you tap is a stop."
- Level 2 shows a full car passing a waiting friend.
- Level 3 shows the lift coming home to the dock after the last friend.

The ghost finger plays the first shortest finish from the start (the authored stories above).

**Co-play and off-screen.** In co-play, one person plans the next stop aloud and the other counts the stops before it is tapped; swap each round. Off-screen, tape a line on the floor with a zero in the middle (the study's taped-line game), put two toys on marks, and carry them to their marks two at a time, counting steps.

**Grown-ups' wording.** Name what the game asks: "Plan the lift's stops to take every friend where they want to go, counting stops across the water line." It may add that this is distance on a number line through zero. It makes no claim about school results.

## Build batches

1. **`lift-rounds 1`, levels 1–2.** This is the new game: the shaft from Sea Lift, the riders and tags, the two-seat car, the move with get-off-then-on, Back and Start over, the count, `fewest` and its hints, and the finish with the fewest stops.

   **Checks:** typecheck and unit tests, which cover:
   - the move on hand-written positions: get off before get on at the same landing, a full car leaving a friend waiting, a stop where nothing happens, a passed stop doing nothing;
   - `fewest` against the worked examples above, at one, two and four seats;
   - the generator: over sampled seeds at levels 1 and 2, a valid case is found within 500 draws and meets its row and every rule above;
   - the hint walk from sampled positions finishing in exactly the fewest, and that no hint makes a move;
   - the layout test;
   - voice coverage;
   - registry, lands and paging.

   **Browser and build:** one filtered `liftrounds` play on a 390 × 844 touch phone, reaching Lantern Lake through the normal grown-up route and its page. Finish level 1 on the authored plan (the finish names the fewest), then at level 2 take one wasteful stop, Back it, follow Help to the finish, rotate, and finish with one sticker. Take one upright screenshot mid-case with a full car, run `fingerdemo` at level 1, and build.
2. **`lift-rounds 2`, level 3.** This adds the return to the dock and the level 3 pool with its script.

   **Checks:** typecheck and unit tests (every pooled case recomputed against its row and the coming-home rule; the hint walk at level 3 ending at the dock), one filtered play at level 3 with one hint, one upright screenshot of the lift coming home, `fingerdemo` at level 3, and a build. The batch runs after batch 1.

Later proposals, not in these batches:
- **Same case again** after the finish, so a player who went over the fewest can try for it; it needs a shell choice about replaying one round (Box Balance proposes the same).
- The study's **passing rule** (for example, a friend who will only ride with the car going their way), which needs its own search check and wording.
- **Five riders or three seats**, which need their own layout and keep-rate checks.

## Source check

Nothing new was opened for this packet. The study's sources stand as it recorded them (the CCSS 6.NS.C and 7.NS.A text and England's programmes of study were opened there; distance across zero is England Year 6's "calculate intervals across 0"). The lift and taxi routing shape is a common puzzle form, recalled, not copied.

The move, the validity rules and the fewest-stops count are game rules, and every example on this page was checked with the prototype's search. The friends and stops are invented, so no fact needs a source or a reviewer. Whether eleven landings with a friend and a tag on each read clearly on a phone, and whether the planning feels like a puzzle rather than bookkeeping, are for the building session's screenshot and the grown-ups' phone play. Completing a round shows that the player delivered every friend in this case. It is not evidence about integers in general.
