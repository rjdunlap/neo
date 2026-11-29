# Lemonade Stand

<!-- generated: from src/games/lemonade-stand; edit the text below the end mark (npm run game-docs) -->

**ID:** `lemonade-stand` · **Land:** Cozy Village · **Ages:** school–grown-up · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** forecasting, comparing, money, data

| Band | Levels, easiest first |
| --- | --- |
| school | 1–7 |
| grown-up | 8 |

| Level | Plays like |
| --- | --- |
| 1 | Three days: read the weather, choose how many cups to make |
| 2 | Three days with an event on the forecast: a ferry or a quiet day |
| 3 | Four days: choose a price in shells as well as the cups |
| 4 | A market week: cups cost shells to make, so read the profit |
| 5 | Two lemon boats: tap the boat that sells lemons cheaper, then run the stand |
| 6 | Best buy: the boats differ in lemons and shells, so find the shells for every 2 lemons |
| 7 | A typical sunny day: level the three sunny crowds into even towers, then make cups for one more sunny day |
| 8 | Cheapest for what you need: boats sell whole lots, so price the lemons the batch needs |

<!-- end generated -->

**Starts as:** read the weather sign, choose how many cups to make, and watch friends buy; each day adds a row to a picture table

**Grows into:** an event on the forecast (a ferry, a quiet day), a price in shells, then a five-day market week where a lemon (one shell, two cups) is a cost and the purse carries from day to day, then (level 5) two lemon boats each morning offer lemons at different prices and she taps the cheaper one, then (level 6) boats whose lemons and shells both differ, so she finds the shells for every 2 lemons, then (level 7) five days with a CAME column where she levels three sunny days' crowds into even towers to find a typical sunny day before choosing cups for the next. At grown-up level 8, choose a batch and compare what two boats charge for enough whole lots. A dearer boat is a gentle miss. Running out and having cups left are results to learn from.

## Design notes

*After MECC's Lemonade Stand and the Coolmath version.* A short market week. Each day shows a forecast (a sun, clouds or rain, and from level 2 an event: a ferry bringing visitors or a quiet day), the child taps a batch of 4, 8 or 12 cups (and from level 3 a price of 1, 2 or 3 shells), then taps OPEN. Friends come one at a time: each who finds a cup buys it, the rest watch the cups run out under a SOLD OUT sign, and spare cups go to two friends on a picnic blanket. A row (weather, price, cups made, sold and left, shells) joins a picture table; tapping a row reads it aloud. After the last day the pet points out one comparison the table can show (the same weather at two prices, two weathers at the same price, or the day that kept the most).

The market is a plain function of the day (`logic.ts`): the lowest crowd for rain, clouds and sun is 2, 6 and 10 friends (plus a fixed 0 to 2 per day from the seed), a ferry adds 4 and a quiet day takes 4 away, and each shell of price loses friends (price 2 loses 2, price 3 loses 6; at least one friend always comes). Sold is the smaller of cups made and friends who came. The three weathers never overlap at one price, so the nearest batch above a day's crowd always leaves at most two cups. A week is rebuilt exactly from its seed, always has two or more weathers, and on level 1 is exactly two weathers with one of them twice, so there is always a day to compare. A rainy quiet day is never made.

Levels: **1** three days, weather only; **2** three days with an event; **3** four days with a price (a middle price earns most on a plain sunny day, the lowest in the rain, the highest on a very busy ferry day, so no price is a dead button); **4** a five-day market week where a lemon costs one shell and makes two cups (a batch of 4, 8 or 12 costs 2, 4 or 6 shells), the purse starts at 6 and carries from day to day, a batch the purse cannot pay for is dimmed (tapping it says what it costs), spare cups still cost their lemons (a small, causal loss), and if the purse falls below the smallest batch's cost the ferry captain tops it up to exactly that, so there is no debt and no failed week. A best choice that does not lose shells exists on every day of every week (tested). **5** *Two lemon boats*: four days as level 4 (events, prices, purse), but each morning two boats at a jetty offer lemons with the same lemons or the same shells (a pool of six pairs, such as 2 for 1 against 2 for 2 or 4 for 2 against 2 for 2). The offers are spoken in the instruction (the pet repeats them) and she taps the cheaper boat; the whole boat is the target. The batch cards then cost what the cheaper boat charges per two lemons, and the day goes on as on level 4. Her end-of-week insight is "Picking the cheaper boat saved you N shells this week!"

Mistakes and help: on levels 1–4 nothing is a miss, so `misses` is always 0; on levels 5 and 6 only the dearer boat counts (on level 5 a gentle boing, "This boat wants N shells for 2 lemons. That one wants M."; on level 6 "This boat sells 6 lemons for 3 shells. That is 1 shell for every 2 lemons. That boat sells …: only … for every 2 lemons."; one miss either way), and two misses the same morning glow the cheaper boat and count that day's one hint. Batch and price stay experiments with no miss. Running out, spare cups and a weak first batch are results the table and the pet explain ("All sold out! 5 more friends wanted a cup", "4 cups are left. They go to a picnic with friends!", "The spare cups go to a picnic, but they cost shells to make"). OPEN before choosing only nudges the cards or prices. The lightbulb asks the pet for one true thing about today, most useful first: what happened the last time it was the same weather (ran out, a smaller batch would have sold as well, or nearly everything sold), how another weather compared (levels without a price), what the event does, how the forecast works, and what a higher price does. The rows the message is about are circled; asking again steps to the next. Every message is checked against the model (`helps()`), and on day 1, with no row to point at, it explains the forecast. On levels 5 and 6, the lightbulb during the boat choice says the boat comparison (on level 6 it works out the shells for every 2 lemons). Asking for help (or following the boat glow) counts as one hint for the day however often she asks, so a round where help was asked on two or more days counts as struggling and two of those step the level down, while two rounds with no help step it up.

Co-play (`coplayHint`): a grown-up reads the forecast aloud like a weather reporter and plays the first friend in line, while she decides the boat and the cups.

Level 6 *Best buy*: the same four-day week, but each morning's two boats differ in both lemons and shells (eight pairs, up to six of each, whole shells for every 2 lemons, the cheaper boat at no more than a shell a lemon). Every week has a morning where the boat with fewer shells is dearer per lemon and one where the boat with more lemons is dearer, and never the same pair two mornings running, so neither shortcut works. Five or six lemons or shells are drawn in two rows of three on the sign so they can be counted.

Level 7 *A typical sunny day*: five days at price 1 with no events, purse or boats; days 1–4 hold three sunny days and one rainy or cloudy day, day 5 is sunny, and sunny noise is 0–4 on this level only. A CAME column (a friend face) shows the friends who came, never the cups sold. Before day 5 the three sunny rows' crowds stand as towers of friend faces; she drags the top friend from a tall tower to a short one until they are even (the mean is a whole number, at least two moves, at most 12), then a dotted line and "A typical sunny day: N friends" return her to the batch cards. A move onto a tower at least as tall as the one it left says "That tower got taller" and is not a miss; a second such move, or the lightbulb, glows the tallest tower and counts the day's one hint. The closing comparison sets day 5's crowd against the typical crowd. Levels 1–6 weeks are unchanged.

Level 8 *Cheapest for what you need* is four mornings at the stand. The batch card says how many lemons the cups need. The two signs show lemons and shells per lot, and Change brings the batch cards back while the boats are waiting. Count enough whole lots to cover the batch, then pick the lower total. A dearer boat costs a miss and the pet explains its total. Two wrong picks or the lightbulb compare both totals, glow the cheaper boat and count at most one hint per morning. The day's miss count carries through a batch change. Spare lemons join any spare cups at the picnic, and the pet totals the week's savings. If the boat with the lower rate cost more for one of the chosen batches, the pet names that day. On compact phones the comparison and its controls sit clear of the caption.

The ferry captain calculates any top-up from the morning purse and the day's final profit. This keeps a day's earnings or losses from counting twice when the next day's purse is set.

Fresh look: each round draws an awning colour (eight) and a cup trim (never yellow, never the awning's colour) from the seed, after the week is made so no seed's days change; the trim colours the straw and a thin rim on every in-round cup. The sticker and hub icon stay as they were.

Not built: a saved week or market-week chart in the journal, recipe quality and advertising, a "close the stand" button (the home button always works), the Maker Harbor tickets and fair board that this game is the first slice of, and a couch version.

**Upright on a phone (2026-11-18, upright batch 9):** every level plays upright. Layout moved into `standLayout` and `towerLayout` in `logic.ts`. Upright, batch cards clear the guide's corner (the first card covered it at levels 1–4 and 7); the banner runs the full width with the table under it (on levels 3–7 it was crushed to 266 units and the counter ran 19 units off the left edge); the lightbulb sits above the awning and the picnic blanket in front of the stand; level 7's towers stand 127 units apart (they were 49 apart under 110-unit drag grips). The price coins are drawn about 106 units on every view. Layout test: `upright.test.ts` in the game folder.
