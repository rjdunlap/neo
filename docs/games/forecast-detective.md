# Forecast Detective

<!-- generated: from src/games/forecast-detective; edit the text below the end mark (npm run game-docs) -->

**ID:** `forecast-detective` · **Land:** Tinker Lab · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** weather, evidence, deduction, uncertainty

| Band | Levels, easiest first |
| --- | --- |
| school | 1–5 |
| grown-up | 1–9 |

| Level | Plays like |
| --- | --- |
| 1 | Which way is the wind? Open clues, pick the one weather they leave |
| 2 | A postcard didn't come: one weather, or Can't tell yet |
| 3 | Fewest clues: your friend sends only two flaps, so pick the two that tell |
| 4 | Rain or snow: your friend sends three flaps, and the thermometer matters |
| 5 | Three islands: the wind can blow from three ways, and your friend sends three flaps |
| 6 | Lantern Lake: two days, three rules, and your friend sends four flaps |
| 7 | A third day at Lantern Lake: three days, the same three rules, and your friend sends five flaps |
| 8 | The wind turns overnight: two days, two wind vanes, and your friend sends five flaps |
| 9 | Three days of turning wind: three days, three wind vanes, and your friend sends seven flaps |

<!-- end generated -->

**Starts as:** lift the flaps on a wind vane, two island postcards and a thermometer, then pick tomorrow's weather card and Check

**Grows into:** levels 1–2 under a pretend rule the game says out loud (tomorrow's sky comes on the wind from the island it blows from; freezing turns rain to snow): opening clues, the rule card and a not-yet Check are free; a Check that a clue rules out, or that claims more than the open clues allow, is a miss with a spoken reason, and the same Check again counts nothing. Two misses cross out the ruled-out cards, glow the answer and bob a useful flap (one hint); Show a hint opens the most useful clue or crosses out cards. Level 2 hides one postcard: name the weather if the rest decide, or tap Can't tell yet. Level 3 (*Fewest clues*, [definition](../definitions/forecast-detective-3.md)) lets a friend send only two flaps, picked one at a time: two that cannot decide are a dead end (one miss), close again and the stamps come back; the wind vane first, then the postcard it names, always decides, and any deciding pair is accepted. Show a hint opens the next flap of a deciding pair, or closes a flap that can decide with nothing and opens the wind; two misses follow the same rule, closing only such a flap and then lighting each next flap and the answer in turn (one hint), so a matching-postcards round keeps an open downwind postcard. Level 4 (*Rain or snow*, [definition](../definitions/forecast-detective-4.md)) sends three flaps and always has rain upwind, so the thermometer is in every deciding three; the wind and both postcards are a rain-or-snow dead end. Its glow and Show a hint follow the same rule: put back the downwind postcard when the open flaps cannot be completed, then open the next flap of a deciding three. Level 5 (*Three islands*, [definition](../definitions/forecast-detective-5.md)) adds Windmill Isle to the north: five flaps (one row sideways with the rule card below the wind flap; two rows upright), the wind can blow from three ways, and the friend still sends three. The wind and the postcard it names decide with two flaps unless that postcard shows rain, when the thermometer is the third; the hint stops once the open flaps decide, and a restart puts back one or two off-route postcards. A right Check plays night, morning and the sky sliding to the town. Grown-ups can also play level 6, *Lantern Lake*. Four of six flaps can settle two days, and the far island's sky gets one step wetter as it crosses the lake. Level 7 adds a third day; level 8, *The wind turns overnight*, gives each night its own wind vane.

## Design notes

*Levels 1–2 · after the weather and water study; [definition](../definitions/forecast-detective.md).* A harbour town sits between Hill Isle (west) and Lighthouse Isle (east). Four covered flaps hold the clues: the town's wind vane, a postcard from each island showing its sky today, and the thermometer. She lifts a flap (the pet says the clue), then picks one of four weather cards and presses Check. The rule is disclosed on a card before any answer: in this pretend world tomorrow's sky comes on the wind from the island it blows from, and freezing turns rain to snow. Checking, not guessing, is the action; the lesson is that evidence narrows the possibilities and that "can't tell yet" can be the right answer.

Levels (school 1–2): 1 "Which way is the wind?": all four clues can be opened; the first round is authored, then rounds where the postcards differ, with rain upwind at least one round in three. 2 "A postcard didn't come": one clue is missing and its flap stays shut, so she names the weather when the rest decide it or taps Can't tell yet when they cannot; rounds alternate can-tell and can't-tell. Pick-a-weather has five cards at level 2 (the four plus Can't tell yet), shown in two rows in portrait.

Misses and hints: opening clues, the rule card and a not-yet Check (the open clues do not yet decide it) are free. A Check that an open clue rules out, or that claims more than the open clues allow (an overclaim at level 2), is a miss with a spoken reason. The same Check again (same answer, same open clues) counts nothing. Two misses cross out the ruled-out cards, glow the answer and bob a useful flap (one hint, once a round). Show a hint opens the most useful clue (one hint), or crosses out ruled-out cards (counted only if something new is crossed out). A right Check plays night then morning, the late postcard arriving and the upwind sky sliding to the town; once a session the pet adds "Real weather is trickier…". Nothing is kept beyond round history.

Deviations from the definition: the most useful clue is the one leaving the fewest weathers, ties (including when no clue shrinks the set yet) broken in the order wind, upwind postcard, thermometer, downwind postcard, and `usefulClue` returns null only once the round is decided or no available clue is closed, since the literal "null when none reduces" rule would strand hints (for example the authored level 1 after the thermometer); added the line `forecast.ruledout.islands` ("{a} has {skyA} and {b} has {skyB}, so it can't be {weather}.") for a closed wind with both postcards ruling a weather out, where the definition's wind form would be false; added `forecast.glow` and `forecast.hint.cross`. Tinker Lab.

Upright on a phone (`upright: true`): `forecastLayout` in `logic.ts` takes an `uprightForecast` branch when `view.upright`, because the sideways board (rule card plus four flaps, 774 wide) returned null on the 768-wide upright area. The cards sit in rows of up to three beside the guide corner with Check in the last row, then a 240-tall scene, then the four flaps in one 648-wide row with the rule card above them; everything hangs up from the bottom edge (`UPRIGHT_FLOOR` 24), so a tall phone's spare height is sky at the top. The sideways plan is unchanged. `upright.test.ts` covers levels 1–2 over five upright views (including 768 × 1024); the flaps row first ran past the right edge at x 120, so it centres at 60 or sits at 116 when high enough to meet the Home column.

### Lantern Lake (level 6)

The [level 6 definition](../definitions/forecast-detective-6.md) gives the three pretend rules and the authored case. Each answer row has four weather cards, with one moon for tomorrow and two for the day after. The wind points to a near island for tomorrow and a far island for the day after. The far sky gets wetter before freezing can turn rain to snow. A dry route can settle both days in three flaps, and at least one seeded round in every three offers that route. A right Check plays the two arrivals and awards the usual sticker.

An empty row, a pair that is still possible, and a repeated Check with the same evidence are free. Four flaps that leave the forecast unsettled return the stamps and count one miss. A ruled-out pair counts one miss and gets a spoken reason. After two misses, one hint lights the next useful flap. While it is lit, an off-route postcard that would block the solution goes back without spending a stamp. Show a hint opens the next useful flap or crosses out cards after both days are settled.

The two-day deductions live in `lake.ts`, with the board and reveal in `lake-game.ts`. Upright, the four postcards sit above the wind, rule and thermometer flaps, with Check centered below the answers. Sideways, all six flaps form one row and Check sits beside the answers. The level 6 how-to and short rule caption explain the same three rules.

### A third day at Lantern Lake (level 7)

The [level 7 definition](../definitions/forecast-detective-7.md) keeps level 6's rule card word for word and adds a third day, `grownup` only. Fern Isle and Gull Isle sit beyond the far islands on sandbars, so eight flaps (wind, six postcards, thermometer) answer three rows. Five of the eight settle all three days; a skip world needs only four, which happens in 216 of 2,916 worlds, and seeded rounds offer one at least once every three rounds. Level 6's board was generalised with a `LakeModel` adapter in `lake-game.ts` (`TWO_DAYS` and `THREE_DAYS`); the three-day model is at the bottom of `lake.ts`.

Differences from the definition: all eight flaps are 92 units in both orientations (not 96, 90 and 110), cards are 110 by 104, and upright the lake takes spare height up to 300 (minimum 180). The third day's reveal walks the sandbar from the outer island to the far island, then crosses the lake. A flap set holding a west postcard cannot be completed within five. Tests are in `lake3.test.ts` (hint and Check sweeps are sampled rather than all 475,308 states, as the file notes) and `upright.test.ts`.

### The wind turns overnight (level 8)

The [level 8 definition](../definitions/forecast-detective-8.md) keeps level 6's lake and two days but drops "same wind for two days": tonight's vane (one moon) names tomorrow's near island and tomorrow night's vane (two moons) names the day after's far island. Seven flaps, five sent, 648 worlds, half of them with the wind turned; the level 6 route (tonight's vane, both west postcards, thermometer) leaves the authored case undecided, and only both vanes, Reed Isle, Owl Isle and the thermometer decide it. A small curved arrow appears between the vanes once both are open and point opposite ways. A pair ruled out together is only ever rainy and snowy, and the pet says the two days share one thermometer. Seeded rounds keep a four-flap world at least one round in three and a turned wind at least one round in two (`History.sinceTurn`).

The model is a third sibling at the bottom of `lake.ts` (`TurnWorld`, `forecastTurn`, `turnClue`, `checkTurn`, `makeTurnCase`), and `lake-game.ts` gains a third `LakeModel`, `TURNING`, with a `level` field so each of levels 6–8 keeps its own history and authored opener. `lakeLayout(view, 2, true)` adds tomorrow night's vane: seven 110-unit flaps in one row sideways (gap 12), and upright a second row of tonight's vane, tomorrow night's vane, the rule card and the thermometer. Differences from the definition: the upright second row uses level 6's 16-unit gap (488 wide) rather than 12, the five stamps are centred under the thermometer as level 6's four are, and the reveal swings each night's vane before its sky sets off rather than turning it round. Tests are in `lake8.test.ts` (the Check sweep samples every 29th world and the hint walk every ninth, as the file notes) and `upright.test.ts`.

### Three days of turning wind (level 9, defined)

The [level 9 definition](../definitions/forecast-detective-9.md) puts level 7's six islands and level 8's turning wind together: three vanes, one per night, name tomorrow's near island, the day after's far island and the third day's outer island. Ten flaps, seven sent, 11,664 worlds, every one decidable by the three vanes, the three postcards they name and the thermometer; level 7's and level 8's routes both leave the authored case undecided. Upright, the postcards keep level 7's top row and the vanes, rule card and thermometer form a second row of five at 92 units. Not built yet.
