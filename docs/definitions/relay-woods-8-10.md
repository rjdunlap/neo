# Relay Woods levels 8–10: postcard, lock and the extra path (NC4 definition)

**Built:** levels 8–9 (2026-11-30, branch `claude/relay-woods-8-9`); the [game page](../games/relay-woods.md) describes what shipped, including one change from this text: upright, the two choices share one row above the buttons and the graph takes the frame's height (`mailLayout`), so every bubble fits inside its arm. Level 10 built (2026-12-01, branch `claude/nightly-relay-woods-10`) with four changes from this text: the voice lines carry slots (`{friend}`, `{n}`, `{friends}`, `{other}`), so they stay on device speech; a selected stump with no accepted partner glows itself and Help drops it, so help never points into a wrong path; the rain cloud sits low (44 above the path's middle) at 0.75 scale so it clears the end stumps; the spark is a burst of dots along the new path.

Defined 2026-11-30, docs only, as the NC4 slice of the [networks and citizenship study](../deep-dives/subjects/networks-citizenship.md#build-slices-in-order), on top of the built [levels 1–4](relay-woods.md) and [5–7](relay-woods-5-7.md). Levels 8–9 reuse the graph, the hop tap, BFS help, the five mosaics and the shell finish in `src/games/relay-woods/`; level 10 adds a small board of its own. Two build batches: **8–9** (the message levels share routing and the choice targets), then **10** (a new layout and a tap-two-stumps input), in that order.

## Why these rungs

Levels 1–7 are about getting a picture there. These three are about **who else meets it on the way, and whether the woods stay joined.** Level 8: every friend who carries a postcard can read it, so a surprise goes in an envelope. Level 9: a lock keeps an envelope shut, and only the key that belongs to that lock opens it, so you lock a surprise with the *receiver's* open padlock, not your own (the padlock picture of locking, as in the [CSTA 2017](https://csteachers.org/wp-content/uploads/2025/03/csta-k-12-computer-science-standards-revised.pdf) model the NC2 review opened: only the receiver can open it). Level 10: if one path can wash out and cut friends off, one more path makes a loop, so every friend stays joined whichever single path is lost. As at 1–7 the game speaks only of friends, paths, postcards, envelopes, locks and keys, never of the internet, data, passwords or devices.

**The safety line (decision 5, settled 2026-10-23).** A readable postcard and a lock are below it; nothing here is a contact scenario. Every carrier is a woods friend and every one of them is kind: no carrier snoops, steals, pretends or asks for anything, and no grown-up or stranger character appears. The private message is always a **surprise** (a happy thing shared soon, at the party), never a "secret", and the word *secret* is not used anywhere in these levels, so nothing teaches keeping things from grown-ups.

## Level 8 *Postcard or envelope* — choose a postcard for everyone or an envelope for a surprise

**Grown-up description:** `Postcard or envelope — friends on the way can read a postcard; send the surprise in an envelope`.

The round has **two messages** for the same receiver, shown together on the request sign: a **hello** (the round's second picture, with a waving hand) and a **surprise** (the round's picture, with a ribbon and a party hat). Their send order is seeded: the surprise comes first in about half the rounds. Exactly one is private: the surprise.

For each message in turn the picture waits on the pet beside **two choice cards**, a postcard (an open card with the picture on it) and an envelope (closed), each a 110-unit target. A tap wraps the message; then she routes it hop by hop by level 2's rule (any open walk, revisits allowed, no log, no fewest-hops rule). As it passes, every carrier on its route (each friend on it but the pet and the receiver) shows a **thought bubble**: the picture for a postcard, a plain closed envelope for an envelope. The bubbles stay until the message is answered, then pop.

| She sends | What happens | Counts |
| --- | --- | --- |
| The hello as a postcard | The receiver holds it up: "Hello, everyone!"; the carriers' bubbles show it | Nothing; the expected choice |
| The hello in an envelope | Arrives, bubbles blank: "A hello in an envelope. That works too." | Nothing |
| The surprise in an envelope | Bubbles blank; the receiver opens it: "Only {friend} saw the surprise!" | Nothing |
| The surprise as a postcard | It arrives and every bubble shows it; the receiver gasps, "Oh! Everyone on the way saw the surprise." The bubbles pop, the surprise is back on the pet, the envelope card bounces once: "Let's send the surprise again, in an envelope." | **One miss** (at arrival, not at the tap: the bubbles are the lesson) |

The round finishes when both messages have arrived with the surprise in an envelope. Graphs: level 2's pool (the diamond or the six-node 3/3 ring), so a route has one or two carriers and both arms are equal.

## Level 9 *Whose lock?* — lock the surprise with the receiver's lock

**Grown-up description:** `Whose lock? — lock a surprise with the receiver's open padlock, not your own`.

One message, a surprise, already in its envelope. Beside the pet wait **two open padlocks**, each a 110-unit target in the choice cards' places, left/right order seeded: **the pet's own** (the pet's colour, the pet's face on its tag) and **the receiver's** (the receiver's colour and face), which the receiver "left open at the post for anyone sending to them". The receiver holds a key with the same tag. A tap snaps that padlock shut on the envelope; she routes it as at 8. Carriers' bubbles show a locked envelope.

| She locks with | What happens | Counts |
| --- | --- | --- |
| The receiver's padlock | The receiver's key opens it; the receiver holds up the picture: "{friend} opened it with their key!" | Nothing; the round finishes |
| The pet's own padlock | The receiver tries their key, it doesn't turn: "{friend}'s key doesn't open your pet's lock." The envelope flies back along the same route by itself (input ignored, counts nothing), the padlock springs open and returns to its place | **One miss** (at arrival) |

There is no way to open the envelope on the way, and no carrier tries. Graph: the diamond only (one carrier per route), so a wrong lock costs a short trip.

## Level 10 *Keep everyone joined* — add one path so no single washed-out path cuts a friend off

**Grown-up description:** `Keep everyone joined — add one path so a washed-out path never cuts a friend off`.

No message travels. Friends stand on a small **board** with the pet among them; a **rain cloud** hangs over one path (always a bridge, a path whose loss cuts friends off). "If rain washes out a path, some friends can't get messages. Add one new path so everyone stays joined." She taps one stump (it lifts and glows its outline), then another: a new path is drawn between them and tested.

**The three frozen boards.** Stumps sit at positions 0…n−1 clockwise round an ellipse, the pet at 0; the paths below, then the bridges and the accepted answers, computed by brute force (remove each path, check the rest is joined) and to be re-derived by the rule tests, not copied:

| Board | Stumps | Paths | Bridges | Accepted new paths | Cloud starts over |
| --- | --- | --- | --- | --- | --- |
| `tail` | 6 | 0–1, 1–2, 2–0, 2–3, 3–4, 4–5 | 2–3, 3–4, 4–5 | 0–5, 1–5, 2–5 | 3–4 |
| `two-tails` | 6 | 0–1, 0–5, 1–5, 1–2, 2–3, 5–4 | 1–2, 2–3, 5–4 | 3–4 | 1–2 |
| `line` | 5 | 0–1, 1–2, 2–3, 3–4 | all four | 0–4 | 2–3 |

Every accepted path removes every bridge (after it, no single path's loss disconnects anyone); every other new pair leaves at least one bridge, for example `tail` 3–5 (fixes 3–4 and 4–5, leaves 2–3) and `line` 0–3 (leaves 3–4). Board, mirror (reflect left–right) and names come from the seed: the pet at 0 and the five names of 1–7 shuffled over the rest (six stumps at most, so no new name).

| She taps | What happens | Counts |
| --- | --- | --- |
| One stump, then the same one | It drops back: unselected | Nothing |
| Two stumps already joined | They nod: "They have a path already." Both unselect | Nothing |
| Two stumps making an accepted path | The path is laid. The cloud rains on each former bridge in turn (about 0.5 s each, input ignored): the path darkens, a small spark runs round the new loop to the far friends, every friend stays lit. "Every friend is still joined, whatever path washes out!" | Nothing; the round finishes |
| Two stumps making any other new path | The path is laid; the cloud moves to a bridge that is left (the first in board order), rains, the path darkens, and the friends on the side away from the pet grey and droop for 1.5 s: "Rain washed out this path, and some friends are cut off." Then the washed path and the new path both go back, and she tries again | **One miss** |

Taps during the rain are ignored. Leaving early leaves nothing pending.

## Accounting, help and ending

| Phase | What counts one miss | Free |
| --- | --- | --- |
| Routing (8, 9) | A deliberate tap on a friend with no path to the holder, as at 2–7 | Any open hop, revisits, Start over (the message goes back to the pet still wrapped and locked as chosen) |
| Wrapping (8) | Nothing at the tap; a surprise that arrives as a postcard, once per arrival | The hello in either |
| Locking (9) | Nothing at the tap; an envelope that arrives with the pet's padlock, once per arrival | — |
| Joining (10) | A new path that leaves a bridge | Unselecting, a pair already joined, Start over (unselects) |

**Help stays capped at one per round** (the shell's hint count is a "this round was helped" flag), set by two errors or the Help button. The glow follows the phase: routing, the BFS next friend from the holder (`Relay.next`); wrapping, the envelope card when the waiting message is the surprise and the postcard when it is the hello; locking, the receiver's padlock; joining, an endpoint of an accepted path (with nothing selected, the endpoint that is not the pet in the smallest end group: `tail` 5, `two-tails` 3, `line` 4; with a stump selected that has an accepted partner, that partner; otherwise the same end stump). Asking again runs the ghost finger to the end of the round through public input.

The round finishes once: 8 and 9 through `ctx.finish({ misses, hints, creation })` with a deep copy of the **surprise** picture (Keep stays the existing optional picture slot; the hello is never kept); 10 through `ctx.finish({ misses, hints })` with no creation, so Keep is not offered.

## The model (changes to `logic.ts`)

- `NAMES` and `describeLevel` extend to 10 with the three descriptions above; `TOP` follows. `fixture` and `roundFor` take 8–9 as routing plans; `valid()` admits 8–9 with level 2's equal-route property (9: the diamond only, as 7), and keeps the log, fewest-hops and piece checks to their own levels.
- The routing plan gains `messages: { kind: 'hello' | 'surprise'; creation }[]` (8: both, seeded order; 9: the surprise only; empty at 1–7) with the round's `creation` as the surprise and a second, different picture as the hello; and `locks: ('pet' | 'receiver')[]` (9: both, seeded order; empty elsewhere). The `reflect` and name shuffle stay.
- `Relay` gains phases `wrapping` (8), `locking` (9) and `returning` (9's envelope flying back; input ignored), a `message` index, `wrap('postcard' | 'envelope')` and `lock('pet' | 'receiver')` returning `'wrapped' | 'locked' | 'ignored'`, and `settle()` results at the receiver: `'delivered'` (the next message, or `done`), `'seen'` (8: a surprise postcard; one miss; the same message waits to be wrapped again) and `'wrong-lock'` (9: one miss; `returning`), with `returned()` ending `returning` in `locking`. `carried()` lists the route's carriers for the bubbles. Level 4's long-arrival grading and `next`'s Start over branch stay keyed to `level === 4`.
- Level 10 has its own pure model beside `Relay`: `BOARDS` (the three above, by id), `bridges(nodes, edges)` (brute force), `joinRoundFor(rng, color)` (board, mirror, names), `joinLayout(view, board)`, and a `Joiner` with `phase: 'choosing' | 'raining' | 'cut' | 'done'`, `tap(id)` → `'select' | 'unselect' | 'joined' | 'safe' | 'bridge' | 'ignored'`, `cutOff()` (the bridge the cloud moves to and the friends away from the pet), `rained()` ending the rain, `help()`, `glow`, and `complete()`. The game module routes level 10 to it.

**Bands after the build:** school 4–9 after the 8–9 batch, 4–10 after level 10; toddler 1–2, preschool 1–4 and pre-K 2–6 stay. No level is renumbered and pins keep their meaning.

## Screen and controls

Targets: stumps 120, the choice cards and padlocks 110, Start over and Help 130 × 100. Bubbles (90 × 70), the cloud, keys, sparks and flying envelopes take no input. Taps use `onTap`; nothing at 8–10 is dragged. While she is wrapping (8) or locking (9), a tap on any stump is ignored and counts nothing, as is any tap while a message flies, the envelope returns or the rain falls.

**Levels 8–9** reuse `piecesLayout` (measured for 5–7 on every upright and sideways view): the graph where it puts it, the two choice cards or padlocks at its first two `cards` places, no frame. Bubbles sit on the inside of each arm (below an upper-arm carrier, above a lower-arm one), toward the empty middle. This bubble placement is a candidate, not measured: on the 768 × 1024 upright view the arms are only about 83 apart from the middle, so two inward bubbles may not fit there and may need to sit beside the carrier instead; the build's `upright.test.ts` adds them as no-touch boxes that must stay on screen, clear of the stumps, each other, the request and the chrome, at both templates and both reflections.

**Level 10, candidate geometry** (a probe, not the shipped `joinLayout()`): stumps on an ellipse, starting at the top and turned half a step when the count is even, so no stump sits on the bottom middle above the buttons. Upright: centre x = w/2 + 24, between y = 250 and h − 140, rx = 270, ry = min(420, (bottom − top − 120)/2). Sideways: centre x = (w + 96)/2, y = 430, rx = min(440, (w − 300)/2), ry = 150. Measured on the four upright views, 360 × 800 and 768 × 1024 upright, 1024 × 768 and both 844 × 390 phone-sideways views with `uprightProblems` (stumps 120, Start over and Help): no problems for five and six stumps; the tightest gap between stump centres is 213 (1024 × 768) and every straight line between two stumps clears every other stump's centre by at least 84, so any new path she draws is a straight line that never runs through a stump. Seven stumps fail sideways (two stumps overlap at 1024 × 768), which is why no board has seven. New paths may cross an existing one; it is drawn over it as a plank.

## Speech (`voice.ts`)

| Line id | Words |
| --- | --- |
| `relay-woods.eight` | "Two messages for {friend}. Friends who carry a postcard can see it. An envelope stays closed." |
| `relay-woods.hello` | "This one says hello to everyone. Postcard or envelope?" |
| `relay-woods.surprise` | "This one is a surprise, just for {friend}. Postcard or envelope?" |
| `relay-woods.hello-arrived` | "Hello, everyone!" |
| `relay-woods.hello-envelope` | "A hello in an envelope. That works too." |
| `relay-woods.surprise-arrived` | "Only {friend} saw the surprise!" |
| `relay-woods.everyone-saw` | "Oh! Everyone on the way saw the surprise." |
| `relay-woods.again-envelope` | "Let's send the surprise again, in an envelope." |
| `relay-woods.wrap-hint` | "A surprise goes in an envelope." |
| `relay-woods.nine` | "Lock the surprise for {friend}. Only the key for that lock can open it." |
| `relay-woods.wrong-lock` | "{friend}'s key doesn't open your pet's lock." |
| `relay-woods.lock-hint` | "Use {friend}'s lock. {friend} has the key." |
| `relay-woods.unlocked` | "{friend} opened it with their key!" |
| `relay-woods.ten` | "If rain washes out a path, some friends can't get messages. Add one new path so everyone stays joined." |
| `relay-woods.pick-two` | "Tap two friends to make a new path between them." |
| `relay-woods.joined-already` | "They have a path already." |
| `relay-woods.cut-off` | "Rain washed out this path, and some friends are cut off." |
| `relay-woods.safe` | "Every friend is still joined, whatever path washes out!" |
| `relay-woods.join-hint` | "Try a new path from this friend." |

`ctx.instruct` holds the phase's repeatable line (`hello` or `surprise` while wrapping, `nine` while locking, `pick-two` at 10); the rest are `ctx.say`. Run `node scripts/content-barrels.mjs` after the voice and how-to edits.

## How-to card and ghost finger

How-to steps scoped `from: 8`: 8 "Friends on the way can see a postcard. Put the surprise in an envelope, then send it."; 9 "Lock the surprise with your friend's padlock. Only their key opens it."; 10 "Tap two friends to add a path, so no single washed-out path cuts anyone off." Finish lines: 8 "Both messages arrive, the surprise in an envelope."; 9 "The friend opens it with their key."; 10 "Every friend stays joined." The note adds that a postcard others saw, or a lock that would not open, is shown and tried again, never a lost round.

`autotouch()` reads the phase: wrapping, it taps the envelope for the surprise and the postcard for the hello (so the demo shows the bubbles once); locking, it taps the receiver's padlock; routing, it taps the BFS next friend; returning or raining, it returns nothing; joining, it taps the glow endpoint, then its accepted partner. It recomputes positions after a resize and never mutates state. `destroy()` cancels flights, the envelope's return, the rain sweep and the cut-off pause through scene-owned timing.

## Rule tests (`logic.test.ts`)

For the 8–9 batch: `valid()` admits 8 on both level 2 templates and 9 on the diamond only, and rejects a log, a level 4 template or pieces at 8–9; level 8 always has exactly two messages, exactly one of them the surprise, with different pictures, and the surprise comes first in some seeds and second in others; level 9 has one message, the surprise, and both padlocks in both orders over seeds; `carried()` is the route minus the pet and the receiver, revisits included; stump taps while wrapping or locking, and any input while `returning`, are ignored and count nothing; a surprise postcard arriving counts exactly one miss and leaves the same message waiting to be wrapped, a hello in either wrapper and a surprise in an envelope count nothing; the pet's padlock arriving counts exactly one miss, ignores input while `returning`, and `returned()` reopens locking; the receiver's padlock finishes; hints stay at most one through every phase and the glow is always the BFS next friend, the right wrapper for the waiting message, or the receiver's padlock; `complete()` happens once, with a deep copy of the surprise picture.

For the level 10 batch: each frozen board is joined, has at least one bridge, and its bridge-and-block tree is a path (so one new path can mend it); `bridges` agrees with removing each path in turn; the accepted set equals every non-joined pair after which `bridges` is empty, and is `tail` {0–5, 1–5, 2–5}, `two-tails` {3–4}, `line` {0–4}; every other new pair leaves a bridge, and `cutOff()` names a remaining bridge and a non-empty group without the pet; the cloud starts over a bridge; mirroring keeps every answer; the glow is always an endpoint of an accepted pair; selecting, unselecting and an already-joined pair count nothing; a wrong pair counts one miss, taps while raining count nothing; at most one hint; `complete()` once, with no creation; `joinLayout` keeps every stump 120 units, apart and clear on every view in `upright.test.ts` and its sideways views, both mirrors and all three boards.

## Check tier for the builds

**8–9** (new choice taps on the existing route; new levels on an existing interaction plus one new tap target family): typecheck, rule tests, the extended `upright.test.ts`, one filtered `relaywoods` scripted play at 8 (one surprise postcard, one hint) and at 9 (one wrong padlock), `fingerdemo` at 8 and 9, one portrait screenshot at 8 with bubbles showing, and `npm run build` (voice and how-to barrels change).

**10** (a new interaction and layout): typecheck, rule tests, the extended `upright.test.ts`, one filtered `relaywoods` scripted play at 10 (one wrong path, one hint), `fingerdemo` at 10, one portrait screenshot at 10, and `npm run build`.

## Still later

Relay Cases (NC7, `grownup`, defined after this) and the Mixed-Up Invitations story (NC9) stay separate. Nothing here adds a pretend-friend, a contact scenario or a "show a grown-up" line; those wait for the `safety` row's reviewer.
