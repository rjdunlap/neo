# Relay Woods, Relay Cases: levels 11–13 and the `grownup` registration (NC7 definition)

**Built:** level 11 (branch `claude/nightly-relay-woods-11`, 2026-12-01), level 12 (branch `claude/relay-woods-12`, 2026-12-01) and level 13 (branch `claude/nightly-relay-woods-13`, 2026-12-01); all of levels 11–13 are built.

**Status:** defined 2026-11-30, docs only. Levels 11, 12 and 13 are built (2026-12-01), with `grownup` 10–13. The build comes after `relay-woods` level 10 ([definition](relay-woods-8-10.md#level-10-keep-everyone-joined--add-one-path-so-no-single-washed-out-path-cuts-a-friend-off)), because it reuses that level's board, layout and two-stump tap, and level 9's padlocks.

Defined as the NC7 slice of the [networks and citizenship study](../deep-dives/subjects/networks-citizenship.md#build-slices-in-order), from its [candidates row](../deep-dives/subjects/networks-citizenship.md#candidates-and-recommended-order) ("deduce who saw a postcard from its route; add the fewest paths to survive any single wash-out; the two-locks exchange"). Decision 3 (settled 2026-10-23) makes Relay Cases `grownup` only. Every open choice below has a default the build uses.

**Fun action and purpose:** the same woods, friends and stumps, now as small puzzles for a grown-up, each with a known best. *Who saw it?*: ask friends one at a time until you know exactly who carried a postcard. *Fewest new paths*: build paths on dotted lines until no single washed-out path cuts anyone off, using as few as possible. *Two locks*: get a surprise to a friend in a box when no open padlock waits at the post, so both padlocks have to take turns on the box. The learning goal is the study's grown-up half: a route decides who sees a message; resilience means no single point of failure; and two people can keep a message private without ever sharing a key (the three-pass, or "double padlock", exchange).

## Departures from the study

- **Levels of `relay-woods`, not a new game.** The study's row lists Relay Cases as a separate "grown-up/teen puzzle". This definition makes them levels 11–13 of Relay Woods with a `grownup` registration, as [Plaza Cases](welcome-ways.md#levels-89-plaza-cases-definition) did for Welcome Ways. They reuse the stumps, names, paths, rain cloud, padlocks, BFS help and shell finish, and a grown-up already sees Relay Woods in Cozy Village. A separate registration would duplicate all of it for six boards.
- **No board has more than six stumps.** Level 10's ellipse layout was measured for five and six stumps; seven overlap sideways at 1024 × 768. Every case uses exactly six stumps on that ellipse, and every target stays at least 120 units (level 10's size). None uses the `grownup` 64-unit allowance, which phone play does not need here.
- **Touch levels, not a couch course.** Couch [challenge courses](../DESIGN.md#couch-play) are scored by tries on a controller. These cases are touch levels inside the island game. A couch course of the six cases is a later option and is not part of this slice.
- **The best is spoken, not scored.** As in Plaza Cases, after the round one line says whether the case could be done with fewer asks, paths or hops. There is no score, star, par on screen or retry prompt. Every par here is a true minimum found by exhaustive search, not a reference player's result, so "no way uses fewer" is always true when it is said.

## Overlap

Checked against `origin/main` at `f318419e` (GAMES entries, the games' pages, open definitions).

| Game or level | What it already owns | Why Relay Cases is different |
| --- | --- | --- |
| Relay Woods 8 *Postcard or envelope* | Carriers on the route see a postcard | Level 11 runs it backwards: the route is unknown and has to be worked out from yes/no answers |
| Relay Woods 9 *Whose lock?* | The receiver's open padlock waits at the post; one trip | At 13 no open padlock waits anywhere, so it takes three trips with two padlocks on the box at once. At 13b one receiver passes the surprise on |
| Relay Woods 10 *Keep everyone joined* | One new path between any two stumps; every accepted path is right | At 12, paths can only go on dotted lines, it may take two or three of them, and the count is compared with the fewest possible |
| Peekaround Island 6 *Who can see it?* | Who can see a spot from where they stand | Line of sight on a map. Here seeing comes from carrying along a route |
| Mystery Grid (`logic-grid`) | Deduction from given clues | At 11 the player chooses which question to ask, and the best order is the puzzle |
| Secret Code | Guessing a hidden colour code; a guess count was [declined](../deep-dives/secret-code.md#level-12-swap-seats-maker-and-breaker-defined-2026-11-05) as a score for a child | These are `grownup` only, and the count is never shown. It is only said once, as fewest or fewer |
| Island Bridges | Hashi-style bridges between numbered islands | Bridge counts on islands, not the safety of a network against one lost path |
| Mail Carrier | Delivering to the right house | No routes through friends, privacy or locks |

## The model, levels 11–13

**Board.** Each case is a frozen board on level 10's ellipse: six stumps numbered 0–5 clockwise, with the pet at 0 and the existing paths below. As at 10, the seed mirrors the board left to right and shuffles the five names over stumps 1–5. In the tables, *receiver* means the friend named in the request. Every case is in a `CASES` table in `logic.ts`. The rule tests **re-derive** every count below from the rules, and the build does not copy them as data except for the boards themselves. Each level has two cases, and `ctx.rng` picks one per round. 

### Level 11 *Who saw it?* (cases 11a, 11b)

**Grown-up description:** `Who saw it? — ask friends one at a time until you know exactly who carried a postcard`.

The receiver holds up a hello postcard that has arrived. It came along some route from the pet that **never visited the same friend twice**. Every friend on the route but the pet and the receiver carried it, so they saw it. The *candidates* are the different groups of carriers over all such routes. Two routes through the same friends in a different order count as one candidate, because the question is who saw it, not in what order.

She taps a friend (not the pet or the receiver) to **ask**. The friend answers with a bubble: the postcard ("I carried it!") or an empty bubble ("Not me."). Candidates that disagree with the answer drop away. When one candidate is left, its carriers hold up the postcard together, and the round finishes.

**The route is settled only as answers force it.** The game does not choose a hidden route at the start. Each answer keeps whichever group of remaining candidates is larger, and a tie keeps *not me*. Every answer is therefore true of the route finally revealed, and no sequence of asks can leave zero candidates. Lucky guessing cannot finish below the par, so the par is the worst-case number of asks under best play (minimax). This is the honest way to make a fixed par true. A seeded hidden route would let a lucky player beat the par and make "no way uses fewer asks" false.

| Case | Paths (receiver at 3) | Routes 0 → 3 | Candidates (carriers) | Par (asks) | Best first ask | A costlier plan |
| --- | --- | --- | --- | --- | --- | --- |
| 11a *Hello by the pond* | 0–1, 0–4, 0–5, 1–2, 1–4, 2–3, 3–4 | 0-1-2-3, 0-1-4-3, 0-4-1-2-3, 0-4-3 | {1, 2}, {1, 4}, {1, 2, 4}, {4} | **2** | 2 only | Asking 1, 2, 4 in clockwise order takes 3. Asking 1 or 4 first splits the candidates 3 to 1, and the larger side stays |
| 11b *The new path* | 11a and 4–5 | 11a's and 0-5-4-3, 0-5-4-1-2-3 | 11a's and {4, 5}, {1, 2, 4, 5} | **3** | 2 or 5 | Clockwise asking takes 4. Stump 5, who never carried at 11a, now matters |

Asking stump 5 at 11a is always wasted: stump 5 is joined only to the pet, so it is on no route without a revisit. Asking stump 1 or 4 first at 11a splits the candidates 3 to 1. Six candidates at 11b need at least three yes/no answers, and three are enough.

**Counted:** each ask of a friend not asked before this round. Asking the same friend again repeats the answer and is free. An ask whose answer was already certain (that friend is in every remaining candidate or in none) still counts as an ask. Its bubble shows the answer and the friend says "We already knew that one." Nothing at this level is a miss: every ask is an observation.

### Level 12 *Fewest new paths* (cases 12a, 12b)

**Grown-up description:** `Fewest new paths — build on dotted lines until no washed-out path cuts a friend off, with as few as you can`.

Level 10's board and two-stump tap, with three changes:

- New paths can only go on **dotted lines**, the case's allowed pairs (the woods are too thick anywhere else). A pair with no dotted line shakes, and the friends say "No path can go there." That counts nothing.
- She can build **several** paths. Tapping the two ends of a built path again removes it. That is free.
- Nothing is tested until she taps **Rain**, which takes Start over's place in the bottom row (130 × 100, a cloud icon). Start over is not needed here, because each path comes off by itself. If a bridge (a path whose loss cuts friends off) is left, the cloud moves to the first one in board order and rains. The path darkens, and the friends away from the pet grey for 1.5 s ("Rain washed out this path, and some friends are cut off."). Then the path comes back, and her built paths stay. If no bridge is left, the cloud rains on every original bridge in turn, every friend stays lit, and the round finishes.

| Case | Paths | Bridges | Dotted lines | Accepted sets | Par (new paths) | A costlier plan |
| --- | --- | --- | --- | --- | --- | --- |
| 12a *The long loop* | 0–1, 0–5, 1–2, 1–3, 1–4 | all five | 2–3, 3–5, 4–5 | {2–3, 4–5}; {2–3, 3–5, 4–5} | **2** (one set) | 3–5 makes the biggest loop it can (through 1 and the pet), but 2 and 4 still each need a path: 3 |
| 12b *Four ends, two won't do* | 0–1, 0–2, 2–3, 2–4, 2–5 | all five | 0–4, 1–2, 3–4, 4–5 | {1–2, 3–4, 4–5}; {0–4, 1–2, 3–4, 4–5} | **3** (one set) | 0–4 joins the pet to the far side and removes the most bridges at once, but nothing can then be taken away: 4 |

12b is the grown-up's surprise. The board has four end friends (1, 3, 4, 5), so two new paths would be enough if any pair could be joined. With these dotted lines no two of them are enough, and the search proves it. Each board draws one dotted line across one existing path. As at level 10, it is drawn over the path as a plank. Every dotted line clears every stump's centre, because level 10 measured that every straight line between two ellipse stumps does.

**Counted:** the number of built paths when the Rain test passes. **One miss** for each Rain test that leaves a bridge, as at level 10.

### Level 13 *Two locks* (cases 13a, 13b)

**Grown-up description:** `Two locks — get a surprise to a friend in a box, when no open padlock waits at the post`.

The surprise starts at the pet in a **box with two hasps**, so it can hold two padlocks at once. The pet and each receiver own one padlock and its key. **No open padlock waits at the post, and padlocks never travel open**: only the box travels, so no friend can lock someone else's padlock. That rule is what separates 13 from level 9.

- **Hop:** a tap on a friend joined to the holder sends the box one hop, as in routing at 2–9.
- **Lock or open:** a tap on the friend holding the box snaps their own padlock onto a free hasp, or opens their own padlock if it is on the box. Only owners have padlocks, so the same tap on a carrier is ignored. A third padlock on a full box is refused ("The box has room for two padlocks."). These taps are free.
- **Opened:** when a receiver holds the box with no padlock on it, they open it and see the surprise ("{friend} opened it!"). The round finishes when every receiver has opened it.
- **Seen:** if a hop hands a box with no padlock to a carrier (anyone but a receiver), that carrier's bubble shows the surprise ("Oh! {carrier} saw the surprise. Let's lock it first."). The hop is undone, and that counts **one miss**, as at level 8. The pet already knows the surprise, so the pet may hold an open box, and a receiver may be handed an open one.

The par is a breadth-first search over (where the box is, which padlocks are on it, which receivers have opened it), with lock and open taps free and each hop costing one.

| Case | Paths | Padlock owners | Receivers | Par (hops) | The best plan | A costlier plan |
| --- | --- | --- | --- | --- | --- | --- |
| 13a *Three trips* | 0–1, 1–2, 2–3, 3–4, 4–5, 0–5, 1–3 | pet, 3 | 3 | **6** | Pet locks; 0→1→3; receiver adds theirs; 3→1→0; pet opens its own; 0→1→3; receiver opens theirs | Taking the first trip round the ring (0→1→2→3) costs 7; the ring both ways costs 9 |
| 13b *Pass it on* | 0–1, 1–2, 2–3, 2–4, 4–5, 0–5 | pet, 3, 5 | 3 and 5 | **10** | Hand the open box to 5 (a receiver beside the pet), who opens it; 5 locks; 5→4→2→3; 3 adds theirs; back 3→2→4→5; 5 opens its own; 5→4→2→3; 3 opens | The pet does the three trips to 3 itself (0→1→2→3, three times: 9), then 3 does them again with 5 (3→2→4→5, three times: 9): 18 |

13b is the second lesson: once a friend has seen the surprise, they can send it on with their own padlock. The friend nearest the pet goes first. With a one-hasp box no plan exists at all, which is why the box has two hasps. The build's rule test checks that.

**Counted:** hops since the round began or since the last Start over. Start over puts the box back at the pet, open, and resets the count. Undone hops (a seen surprise) are not counted.

## Accounting, help and ending

| Level | What counts one miss | Free |
| --- | --- | --- |
| 11 | Nothing | Asking again; an ask whose answer was already certain (counted as an ask, not a miss) |
| 12 | A Rain test that leaves a bridge | Building and removing dotted paths; a pair with no dotted line; a pair already joined |
| 13 | A box with no padlock handed to a carrier | Lock and open taps; a refused third padlock; Start over |

**Help stays capped at one per round** (the shell's hint flag), set by the Help button or by two errors: at 11, two asks whose answer was already certain; at 12 and 13, two misses. The glow follows the level:

- **11:** a friend whose ask is a best next ask from the current candidates (the first in clockwise order among them).
- **12:** toward the case's par set. If a built path is not in it, both its ends glow ("This path isn't needed."). Otherwise the ends of the first missing par path glow. When the par set is built, Rain glows.
- **13:** the next move of a best plan from the current state, found by the same search: a stump to hop to, or the holder to lock or open.

Asking for Help again runs the ghost finger to the end of the round through public input.

**After success.** Before `ctx.finish({ misses, hints })`, the guide speaks once: the level's *fewest* line if the count equals the case's par, otherwise its *fewer* line. Nothing waits on it, nothing is recorded, there is no creation (Keep is not offered), and the sticker and celebration are the usual ones.

## The model (changes to `logic.ts`)

- `NAMES`, `TOP` and `describeLevel` extend to 13 with the three descriptions above.
- `CASES`: the six boards by id (`11a` … `13b`), each with its stumps, paths, receiver(s), and the dotted lines (12) or padlock owners (13). The pars and accepted sets are **not** stored. The pure functions below compute them, and the rule tests compare them with this page.
- **11:** `candidates(board)` (simple routes from the pet to the receiver, deduplicated by carrier set), `answer(cands, friend)` (the larger side, a tie keeping *not me*), `askPar(cands)` (minimax) and `bestAsks(cands)`. An `Asker` holds `{ candidates, asked, asks, wasted }`. `ask(id)` returns `'yes' | 'no' | 'repeat' | 'ignored'`, plus whether the answer was certain.
- **12:** level 10's `Joiner` gains a `dotted` list, multi-path building and removal, and `rain()` returning `'safe'` or `'cut'` with `cutOff()`. `pathsPar(board)` is the smallest dotted subset that leaves no bridge (exhaustive over subsets), using level 10's brute-force `bridges`.
- **13:** a `Lockbox` with state `{ at, locks, opened }`. `tap(id)` returns `'hop' | 'locked' | 'opened-own' | 'opened' | 'seen' | 'full' | 'ignored'`. `hopsPar(board)` and `nextMove(state)` come from a breadth-first search over (holder, padlocks on, receivers opened). Lock and open taps are free, and a hop of an open box to a carrier is excluded from the search.
- The game module routes 11–13 to these models and reuses level 10's `joinLayout(view, board)` for all three.

## Screen and controls

Every case draws on level 10's ellipse with six stumps (120 units), mirrored by the seed. The bottom row stays two buttons (130 × 100): Help, plus Start over at 11 and 13 or Rain at 12. At 11, Start over is hidden, since an answer cannot be taken back, and Help moves to the right-hand slot.

Bubbles (90 × 70, no input) sit beside the stump. At 13, padlocks are badges on the box and on each owner's stump (no input; the stump is the target). The request sign names the receiver at 11 and 13 and shows the box's padlocks. The dotted lines at 12 are drawn as level 10 draws a candidate path, dashed. **Fit is unmeasured for 11–13's additions** (bubbles beside an ellipse stump, a padlock badge, the Rain button in Start over's slot). The build's `upright.test.ts` adds them as no-touch boxes and runs `uprightProblems` on the same upright and sideways views as level 10, both mirrors and all six boards. Never shrink a target. If a badge or bubble does not fit, move it inward toward the middle of the ellipse.

## Speech (`voice.ts`)

No line carries a computed number, so every line can be a generated clip.

| Line id | Words |
| --- | --- |
| `relay-woods.eleven` | "{friend} got a hello postcard. It never visited the same friend twice. Ask friends, one at a time, to find out exactly who carried it." |
| `relay-woods.carried` | "I carried it!" |
| `relay-woods.not-me` | "Not me." |
| `relay-woods.knew` | "We already knew that one." |
| `relay-woods.who-saw` | "Now we know exactly who saw the postcard." |
| `relay-woods.fewest-asks` / `fewer-asks` | "No way uses fewer asks." / "There is a way with fewer asks, too." |
| `relay-woods.twelve` | "Build new paths on the dotted lines, so no washed-out path cuts a friend off. Then tap the rain cloud." |
| `relay-woods.no-path` | "No path can go there." |
| `relay-woods.not-needed` | "This path isn't needed." |
| `relay-woods.fewest-paths` / `fewer-paths` | "No way uses fewer new paths." / "There is a way with fewer new paths, too." |
| `relay-woods.thirteen` | "Send the surprise to {friend} in the box. No open padlock waits at the post, and only a padlock's own key opens it. Tap the friend holding the box to snap on or open their padlock." |
| `relay-woods.thirteen-two` | "Send the surprise to {friend} and {friend2} in the box. Only a padlock's own key opens it." |
| `relay-woods.opened` | "{friend} opened it!" |
| `relay-woods.saw-it` | "Oh! {carrier} saw the surprise. Let's lock it first." |
| `relay-woods.full` | "The box has room for two padlocks." |
| `relay-woods.fewest-hops` / `fewer-hops` | "No way uses fewer hops." / "There is a way with fewer hops, too." |

`relay-woods.cut-off` and `relay-woods.safe` from level 10 are reused at 12. `ctx.instruct` holds `eleven`, `twelve`, or `thirteen` / `thirteen-two`, and the rest are `ctx.say`. **Safety wording, as at 8–10:** every carrier is a kind woods friend who carries what they are handed, nobody snoops or tries a padlock, the private message is a *surprise*, and the word *secret* appears nowhere. The *saw-it* line is about the sender's choice, not the carrier's.

## How-to card and ghost finger

How-to steps scoped `from: 11`: 11 "Tap a friend to ask if they carried the postcard. Pick questions that rule out the most routes."; 12 "Tap two friends on a dotted line to build a path, then tap the cloud to test. Use as few paths as you can."; 13 "Tap the friend holding the box to snap on or open their padlock, and tap a neighbour to send it. Locked by one, locked by both, unlocked by one, opened by the other." Finish lines: 11 "Everyone who carried it holds up the postcard."; 12 "Every friend stays joined in the rain."; 13 "Every receiver opens the box."

`autotouch()` plays the search's best move at each step: at 11 a `bestAsks` friend, at 12 the par set's next pair and then Rain, at 13 `nextMove`. It returns nothing while rain falls or a hop is undone, recomputes positions after a resize, and never mutates state.

## Rule tests (`logic.test.ts`)

1. **1–10 unchanged.** The existing tests pass untouched.
2. **Boards.** Every case board has six stumps, is joined, has no path from the pet straight to a receiver at 11 and 13a, and draws every path and dotted line clear of every other stump's centre in `joinLayout` (both mirrors).
3. **11.** `candidates` gives exactly the routes and carrier groups in the table. `askPar` is 2 for 11a and 3 for 11b, and `bestAsks` at the start is {2} and {2, 5}. Over every sequence of asks, the remaining candidates never become empty, the final group agrees with every answer given, and best play never needs more than the par. Clockwise asking costs 3 and 4. Asking stump 5 at 11a is always certain. A repeat ask is free and returns the same answer.
4. **12.** `bridges` agrees with removing each path in turn. The accepted sets are exactly the table's two per board, the par is 2 and 3, each with one par set, and no two dotted lines remove every bridge at 12b. A failed Rain counts one miss and leaves her built paths. A pair with no dotted line, a pair already joined and removing a path count nothing.
5. **13.** `hopsPar` is 6 and 10, and each listed best plan reaches it. The costlier plans cost 7 (13a, the ring first) and 18 (13b, pet first). With one hasp, 13b has no plan. An open box handed to a carrier counts one miss and undoes the hop, while an open box handed to a receiver or the pet does not. Lock and open taps never change the hop count. A carrier's tap on the holder, and a third padlock, change nothing.
6. **Accounting.** At most one hint per round, the glow is always a best move by the level's search, `complete()` happens once with no creation, and the closing line is *fewest* exactly when the count equals the par.
7. **Bot.** `autotouch()` finishes every case at its par from the start, both mirrors.

## Registration (`grownup`)

Relay Woods is already in Cozy Village's list, and a land shows a game to everyone at or above its lowest band (`toddler`), so grown-ups already see it. Adding `grownup` adds no land spot, page or signpost. The build must cover:

- **Bands and launches:** `bands` gains `grownup` with `{ min: 10, max: 13 }`, defaulting to 10 (*Keep everyone joined*), so a grown-up starts at one new path and steps up to the cases. Levels 1–9 stay available by pin. `school` stays 4–10 (decision 3: the cases are `grownup` only). A grown-up launch's `playBand` moves from `school` to `grownup`. No level is renumbered and pins keep their meaning.
- **Thumb sizes:** `src/games/grownup-thumbs.test.ts` measures every `upright` game with a `grownup` band, so Relay Woods enters it at levels 10–13 on every view. It records the 120-unit stumps.
- **Today's Six:** the game joins the grown-up daily pool (`src/content/daily.test.ts`).
- **Registry test:** `src/games/registry.test.ts` gains a `school` + `grownup` check like its neighbours: the bands, the `grownup` range and the descriptions at 10–13.
- **Browser case:** a `RELAY_PART` filter (`ask` built for 11; 12–13 to add) on the `relaywoods` case, with `FINGER_LEVELS=11,12,13` and its README row.

## Check tier for the build

New interactions on the existing board: asking at 11, multi-path with Rain at 12, and lock taps on the holder at 13. One build session, after level 10 lands: typecheck, rule tests, the extended `upright.test.ts`, `grownup-thumbs`, registry and daily tests, one filtered `relaywoods` scripted play covering 11 (one certain ask, one hint), 12 (one failed Rain) and 13 (one open box to a carrier), `fingerdemo` at 11–13, one portrait screenshot at 13 with two padlocks on the box, and `npm run build` (voice and how-to barrels change).

If the session cannot finish, split after 12: levels 11–12 land with `grownup` `{ min: 10, max: 12 }`, and 13 follows and raises the top.

## Still later

A couch challenge course of the six cases, *Our Family Message Rules* (NC8, after its review) and the Mixed-Up Invitations story (NC9) stay separate. Nothing here adds a pretend-friend, a contact scenario or a "show a grown-up" line. Those wait for the `safety` row's reviewer.
