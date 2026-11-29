# Lemonade Stand, level 8: Cheapest for what you need (definition)

*Definition for `lemonade-stand`, [dive slice 7](../deep-dives/lemonade-stand.md#build-slices-in-order). Grown-up only. Append the next free stable ID (8 at definition time), give the game a `grownup` window of 8–8 and leave school at 1–7. Not built yet.*

## Why this rung

Levels 5 and 6 compare two boats by the price of lemons: the same lemons or the same shells (5), then shells for every 2 lemons (6, a unit rate). Real shops add a catch the rate hides: you buy whole packs, so the better rate can be the dearer buy when you need fewer than a pack. A grown-up who always picks the better rate pays for lemons they throw away; one who always picks the cheaper pack pays twice for a big batch. The skill is to price what you need, rounded up to whole lots, and to compare those totals ([ratio and proportion study](../deep-dives/subjects/ratio-proportion.md), unit rate as one input to a decision rather than the answer).

## What the player does

Four days, as level 6: events, prices of 1, 2 or 3 shells, a purse that starts at 6 and carries, and the ferry captain's top-up to the smallest batch. Each morning two boats are already at the jetty, each with a sign for one **lot**: "10 lemons for 5 shells". A boat sells only whole lots.

1. **The batch.** The player taps 4, 8 or 12 cups. Each card says its lemons too ("12 cups · 6 lemons"), never a cost, since the cost depends on the boat. A card is dimmed only when the purse cannot pay for that many lemons from either boat; tapping it says the purse and the lemons ("The purse has 3 shells. 12 cups need 6 lemons, and neither boat sells 6 lemons for 3 shells or less."), which does not name the cheaper boat.
2. **The boat.** The chosen batch shows as a chip beside the jetty ("6 lemons"). The instruction, which the pet repeats: "We need 6 lemons. Which boat sells them for fewer shells?" The player taps a boat; the whole boat is the target. The right boat toots, slides to the stand and tips its lots into the crate. Tapping the chip returns to the batch cards (free, never a miss; the morning's miss count stays).
3. **The price and OPEN**, as level 6. The day runs as on levels 4–6 at the shells actually paid.

**Spare lemons** from a lot (an 8-cup batch bought as one lot of 6 leaves 2) make no extra cups and do not carry to tomorrow: they roll into the picnic basket with any spare cups ("2 spare lemons go to the picnic too"). That keeps each morning's question about that morning only, and keeps the rule that nothing accrues. Spare lemons are a result, never a miss.

The batch and price stay experiments with no miss, as on every level.

## The rule

A boat's cost for a batch is `ceil(lemons / lot) × shells per lot`, where lemons is cups ÷ 2. The right boat is the one with the lower cost for the batch the player chose, not the boat with the better rate and not the cheaper lot. In a plan field `boats: 'lots'` (levels 5–7 unchanged), `dayPerTwo` gives way to a per-batch cost: `batchCost(cups, day)` reads the cheaper boat for that batch, and `affordable`, `bestChoice`, `forecastChoice`, `sellDay` (cost and `saved`) and `helps()` all use it.

The offer pool, smaller lot first (the trap column names the batches where the better-rate boat is dearer):

| Pair | Better rate | Cost for 2, 4, 6 lemons | Better rate dearer at |
| --- | --- | --- | --- |
| 2 for 2 · 6 for 3 | 6 for 3 | 2 / 3, 4 / 3, 6 / 3 | 2 lemons |
| 2 for 2 · 10 for 5 | 10 for 5 | 2 / 5, 4 / 5, 6 / 5 | 2, 4 lemons |
| 3 for 2 · 4 for 3 | 3 for 2 | 2 / 3, 4 / 3, 4 / 6 | 4 lemons |
| 3 for 2 · 5 for 3 | 5 for 3 | 2 / 3, 4 / 3, 4 / 6 | 2, 6 lemons |
| 4 for 2 · 10 for 3 | 10 for 3 | 2 / 3, 2 / 3, 4 / 3 | 2, 4 lemons |
| 5 for 2 · 6 for 3 | 5 for 2 | 2 / 3, 2 / 3, 4 / 3 | 6 lemons |
| 3 for 2 · 8 for 3 | 8 for 3 | 2 / 3, 4 / 3, 4 / 3 | 2 lemons |
| 4 for 2 · 12 for 3 | 12 for 3 | 2 / 3, 2 / 3, 4 / 3 | 2, 4 lemons |

Every pair, at 2, 4 and 6 lemons: no tie; the cheaper cost is at most the level-4 cost of one shell a lemon (so the opening purse of 6 pays for any batch, the top-up to 2 always opens the smallest batch, and a day that does not lose shells always exists, as on level 4); and the better-rate boat wins for one batch and loses for another. Lots run 2–12 lemons and 2–5 shells. The READY line’s example pair, 4 for 3 against 10 for 5, is left out: 2 lemons would cost 3 shells, dearer than a shell a lemon, so a rainy day could have no batch that keeps shells.

**An open shortcut.** For 2 lemons the smaller lot always wins in this pool, and it must: a bigger lot that is cheaper for 2 lemons is also cheaper for every batch, so its pair would have no trap. A player who always makes 4 cups can learn "small batch, small lot". That is accepted: it is a true rule about lots, and the rainy-day and big-batch mornings break the matching shortcuts "the better rate" and "the fewer shells".

**The week guard** works on a reference batch, the batch of `bestChoice` at the opening purse, not on what the player will choose. `makeWeek` redraws (seeded, exactly rebuilt) until: on at least two mornings the better-rate boat is dearer for the reference batch; on at least one morning the reference batch's cheaper boat asks more shells per lot; and never the same pair two mornings running. Left and right are seeded. About 59 % of draws pass first time in a simulation of the four-day week, so redrawing is cheap. The guard does not promise the player meets the trap; the batch is theirs.

## Misses and help

- **The wrong boat** for the chosen batch is one miss with a gentle boing; the boat stays. The pet counts the lots for that boat only: "6 lemons from this boat take 3 lots of 2: 6 shells."
- A second wrong tap that morning, or the lightbulb during the boat question, glows the cheaper boat and says both totals: "From this boat, 3 lots of 2: 6 shells. From that boat, 1 lot of 10: 5 shells." That counts the day's one hint, as on levels 5–7; a day counts at most one hint however it is asked.
- Changing the batch after a miss asks the new question; the misses already made stay.
- Every spoken number passes a truth test against the model (`helps()` and a new `lotTalk(boats, lemons)` like `boatTalk`).

The closing insight, when any lemons were bought: "Pricing what you needed saved N shells this week," the sum of `saved` (the dearer boat's cost for the batch made, less the cheaper boat's), true by construction. If on some morning the better-rate boat was the dearer one for the batch made, the pet adds that day: "On day 2 the boat with cheaper lemons cost more for what you needed."

## Screen and art

Upright first, from `standLayout` (it already places the jetty and two boats in the controls' place). The sign shows a numeral beside one lemon and a numeral beside one shell coin (`coinArt(1)`), "10 🍋 · 5 🐚", not drawn lemons: lots of 10 or 12 do not fit level 6's two rows of three, and a grown-up reads numerals. Numerals at least 48 units high. The batch chip (a lemon and the count) sits beside the jetty and is itself a target at least 100 × 100. Boats remain whole-boat targets, far above the grown-up minimum of 64. Check the guide's corner, the caption-reduced view and rotation with boats waiting.

## Words and wiring

- `PLANS` gains level 8 (`boats: 'lots'`, days 4, events, prices 1–3, purse), name "Cheapest for what you need: boats sell whole lots, so price the lemons the batch needs". `LEVELS.grownup = { min: 8, max: 8 }`; `bands` adds `grownup`; `describeLevel` reads the name.
- Voice lines `lemon.lots.*`: `instruct` (the boat question with the lemons), `wrong`, `help` (both totals), `dim` (the batch the purse cannot pay), `spare` (spare lemons to the picnic), `sum` (the savings insight) and `trap` (the day the better rate cost more). Run `node scripts/content-barrels.mjs`; device speech until clips are rendered.
- How-to card: a level-scoped step `{ from: 8 }` showing a 6-lemon batch, the pair 2 for 2 (3 lots) and 10 for 5 (1 lot), and a ghost finger that taps the batch, then the boat cheapest for it, then a price and OPEN.
- `autotouch()` picks the batch `bestChoice` would, then the boat cheapest for that batch.
- The game stays in Cozy Village; the lands and registry tests check the new band. Co-play: one person picks the batch, the other prices both boats aloud before tapping.

## Build checks

New interaction tier: typecheck; rule tests in `logic.test.ts` for the pool invariants (no tie, at most one shell a lemon for the cheaper boat at each batch, the better-rate boat wins somewhere and loses somewhere), the week guard over many seeds, `lotTalk` and every help line matching the model, `saved` and the insight sum, spare lemons never adding cups or carrying, the top-up and opening-purse affordability, and levels 1–7 weeks unchanged for their seeds; `upright.test.ts` at level 8 on the upright views; one filtered scripted touch play at level 8 (one wrong boat, a second for the glow, a batch change while the boats wait, and the lightbulb on a different day: the round pays 2 misses and 2 hints) with one portrait screenshot of the jetty; and `fingerdemo` at level 8. Build only if shared files or assets change.
