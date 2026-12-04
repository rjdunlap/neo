# Pack & Unpack, level 4: Which way round (definition)

**Status:** defined 2026-12-04; building in claude/pack-unpack-which-way-round. The grown-up rung that [the proposal](../IDEAS.md#word-and-arcade-hybrids) and [the game page](../games/pack-unpack.md#design-notes) leave for later: "a route where the same actions in a different order change what arrives". Its build line is [`1959`](../ready/next/1959-pack-unpack-level-4-which-way-round.md).

## Why this rung, and why a free route

School levels 1–3 fix the road: the stops come in one order and she chooses the card at each stop. A grown-up rung on that road has almost nothing to plan. A scratch search (not committed) over every four-stop school road (markets of one or two goods, friends wanting one, a bridge) and every card plan, run with the school rules in `runTrip`, found that whenever the careful-driver plan (`solve`) fails and exactly one other plan delivers, it is the same trick each time: REPACK at a second market instead of packing there (72 boards, one pattern). A crate that empties from the top on the same fixed road gave the same single trick (120 boards). So the grown-up rung keeps the actions and frees **the order of the stops**.

The learning is **the same three actions, done in a different order, deliver different things: what goes in last comes out first, and anything that has to come out to reach something lower must go back in before it is needed.** It is planning a sequence with a stack, as in loading a delivery van or a dishwasher, which is the grown-up's thinking for the morning. The word parts stay in sight on every card (PACK, UNPACK, REPACK), but she no longer stamps them: each stop's card is printed.

## What you do

1. A small island map of **six stops** in a 2 × 3 grid (3 × 2 sideways), each a tile with its picture and its printed card under it: **two markets** (PACK; one market sells two goods, the other one), **three friends** who each want one of those three goods (UNPACK), and **a bench** (REPACK). The cart waits at a depot beside the grid with an empty crate.
2. She **taps the stops in the order the cart should visit them**. Each tap puts the next number badge (1 to 6) on the tile. Tapping a numbered tile takes its number and every later number off (free), so a plan is edited from any point.
3. **Go** lights once all six tiles have numbers. The cart drives tile to tile in that order. Tapping Go earlier says "Give every stop a number first" (free).
4. The crate is drawn as **a stack**, goods one above another on the cart, so what is on top can be seen at every moment of the trip.
5. Finish when every friend has its good, `ctx.finish({ misses, hints })`, once.

One board per round, seeded; the first round of a session is the authored board below.

## The rules (`runRoute` in `logic.ts`)

Pure, beside `runTrip`; the trip result reuses `Step` with the stop indices in visiting order.

- **Market, PACK:** its goods go into the crate in the order the stall lists them, so the **last listed ends up on top**. The two-good stall shows its goods bottom to top on its sign, the order they will stack.
- **Friend, UNPACK:** goods come off the top one at a time until the friend's good comes out, and the friend takes it. **Everything that came off above it lies loose** on the cart bed (drawn beside the crate, as at school). If the friend's good is not in the crate (not picked up yet, or lying loose), the trip stops: `unmet` ("Bear's apples are not in the crate").
- **Bench, REPACK:** everything loose goes back in, **the last one taken off first**, so the goods return in the order they came out of. With nothing loose, the trip stops: `idle` REPACK, the school's line.
- A friend takes only from the crate, never from the loose goods. Nothing falls off: this rung has no bridge.
- Every trip that stops at a stop is one miss; every second miss lights the next step (`missEvery`, `progress/coach.ts`), and Show a hint counts one, as at school. A Go with missing numbers is free.

### The authored board (first round)

Orchard stall: APPLES. Market: BUN then FISH (FISH on top). Friends: Bear wants the BUN, Cat wants the FISH, Dog wants the APPLES. Bench.

Of the 720 visiting orders, 14 deliver. One is: market, orchard, Bear (APPLES and FISH come off and lie loose; Bear takes the BUN), bench (FISH goes back first, then APPLES, so APPLES is on top), Dog (APPLES), Cat (FISH). Going to Cat or Dog while that friend's good lies loose, going to a friend before its good is picked up, or stopping at the bench with nothing loose each stops the trip; reading order (orchard, market, Bear, Cat, Dog, bench) is one of the 706 that fail. The build checks the authored board's count and one listed route in `logic.test.ts`.

### Seeded boards (`routeBoard(rng)`)

Drawn from the family the search found: one two-good market, one one-good market, three friends wanting exactly those three goods, one bench, with the goods, the friends and the two-good stall's order taken from the seed. Under these rules every such board delivers in **14 of 720 orders** (about 2 %), so a random route almost always fails and none is a giveaway. The six stops are then placed on the grid from the seed, with one guarantee: **visiting the tiles in reading order (top left to bottom right) does not deliver**, so the plan cannot come from the layout. The search tries 200 placements, then uses the authored board. The build's tests check, over seeds 1–300: every board delivers in at least one order and in no more than 14, reading order fails, the goods are three different ones, and each friend's good is on the board.

## Help

- **Hint and the ghost finger (`nextMove`):** with the numbers placed so far as a prefix, if some delivering order begins with it, tap that order's next stop (the first such order in a fixed listing); otherwise tap the first numbered tile where the prefix leaves every delivering order (taking that number and the later ones off). With all six numbered and right, tap Go.
- Tapping a tile with no number still says what it is and what its card does ("The market: pack the bun, then the fish. The fish ends up on top."), before it numbers it; the second tap numbers it. The grown-up how-to card says what is new: the stops can go in any order, and only the top comes out.

## The band, the screen and the voice

- `LEVELS` gains `grownup: { min: 4, max: 4 }`, the game's first grown-up rung. Adding `grownup` brings the lands, the registry and how-to audit, the grown-up's level picker, and an entry in the grown-up thumbs test, as the [Word Stack](../games/word-stack.md) and [Word Kitchen](../games/word-kitchen.md) grown-up rungs did.
- The scene is its own file (`route.ts`), branched in `create()` on the plan's mode, as [Photo Safari 18](../games/photo-safari.md) does; the school scene is untouched. Upright the grid is 2 wide and 3 tall under Home with Go below it; sideways it is 3 wide beside Home. Every tile at least 140 wide; the layout keeps out of Home's corner and the guide's bottom-left corner, and the depot sits clear of both. `packLayout`'s tests gain a route case at 390 × 844 upright and sideways.
- Lines use the unrendered `pack-unpack.*` prefix with a `route.` part (`pack-unpack.route.start`, `.number`, `.needNumbers`, `.digOut`, `.notInCrate`, `.tile`), slotted, on device speech; spoken goods are passed in lower case. Each line stays under 180 characters (caption layout).
- Paper cut-out and crayon outline throughout ([ART-STYLE](../ART-STYLE.md)): the tiles reuse `stallArt`, the friends' critters and `slotArt` for the printed card; new art is the bench, the number badge and the crate's stack (goods drawn one above another, the top one with a darker outline).

## Not in this rung

The bridge (it adds a fail with no new idea once the bench exists), more verbs for the word parts (LOCK, TIE, ZIP, still left for later on the game page) and a second crate.
