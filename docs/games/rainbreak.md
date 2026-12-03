# Rainbreak

<!-- generated: from src/games/rainbreak; edit the text below the end mark (npm run game-docs) -->

**ID:** `rainbreak` · **Land:** Story Grove · **Ages:** school–grown-up · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** spelling three-letter words, sharing one set of letters, planning before the action starts, seeing how one choice changes two routes

| Band | Levels, easiest first |
| --- | --- |
| school | 1–3 |
| grown-up | 4–6 |

| Level | Plays like |
| --- | --- |
| 1 | Water and leaves: a dam and a net |
| 2 | Two leaf lanes: one fan for both |
| 3 | One A: spend it where it counts |
| 4 | The bridge crosses the stream: a dam up high |
| 5 | A fan up high blows the bridge lane clear |
| 6 | Two leaf lanes under the bridge |

<!-- end generated -->

**Starts as:** a garden with two or three lanes running from a rain cloud down to a path. Each lane brings water or blowing leaves. She spells a helper from one shared tray of letters (DAM stops water, NET catches the leaves in its lane, FAN blows leaves out of its lane and the next one), taps a circle to put it there, then taps the cloud. When nothing reaches the path, a little friend hops across to the picnic.

**Grows into:** three authored layouts at school: a dam and a net (1), two leaf lanes that one fan can cover (2), and a tray with a single A, so a fan spends the letter the dam needs (3). Grown-ups (levels 4–6) get a second friend on a bridge across some lanes, three circles at two heights, and a tray that spells exactly DAM, NET and FAN. A helper acts from its circle down, so one above the bridge keeps both paths dry and one below it only the bottom path: the stream under the bridge needs the dam up high (4), a fan up high blows the bridge's leaf lane clear from the lane beside it (5), and two leaf lanes under the bridge need the fan and the net up high (6).

## Design notes

- The first of the [word and arcade playtest builds](../READY.md#word-and-arcade-playtest-builds) ([proposal](../IDEAS.md#word-and-arcade-hybrids)): a calm planning pause, then the action she starts herself. The question for the phone playtest is whether she looks at the lanes before choosing a word.
- Spelling, placing, taking a helper back and a rain with an empty circle are all free. A rain with every circle full that leaves water or leaves on the path is one miss; two in a row light the next step. Show a hint counts one and lights the next step.
- Rules, layouts and hints are in `logic.ts` (`RainRound`, `solutions`, `nextMove`); the hint and the ghost finger follow the setup closest to what is on the circles now.
- Each round is the authored layout, sometimes mirrored (the fan then blows the other way), with the tray shuffled.
- Lines use the unrendered `rainbreak.*` prefix and stay on device speech.
- The grown-up rung (2026-12-03) is the [proposal](../IDEAS.md#word-and-arcade-hybrids)'s "two routes interact" read as two paths sharing the lanes: where a helper goes (its lane and its height) and which letters it spends both matter. Each grown-up layout has exactly one clear setup, every helper in it is needed, a tray with spare letters would allow another, and the same three helpers at the wrong heights keep the bottom path dry but not the bridge (all checked over both mirrors in `logic.test.ts`). That last rain counts a miss with its own line, *rain reached the bridge*.
- School layouts are unchanged: every circle is low and there is no bridge (`Plan.rows`, `Plan.upper`; `twoPaths`). Grown-up circles are 104 units, two to a lane, under a 100-unit cloud strip; the nine letters go five to a row upright. The smallest target at 390 × 844 is the cloud, 50.8 pixels ([thumb table](../definitions/phone-portrait.md#thumb-sizes-of-the-upright-grown-up-games-measured-2026-11-18)).
- Layouts were found by a brute-force search over three-lane gardens, upper spans, circle placements and racks, keeping those with a single solution, a needed helper in every circle, a wrong-height trap and more solutions once letters are spare. Four lanes with three circles gave none.
