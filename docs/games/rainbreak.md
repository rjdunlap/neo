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
| 4 | The high path crosses the stream: a dam up high |
| 5 | A fan up high reaches the next lane |
| 6 | Two leaf lanes under the high path |

<!-- end generated -->

**Starts as:** a garden with two or three lanes running from a rain cloud down to a path. Each lane brings water or blowing leaves. She spells a helper from one shared tray of letters (DAM stops water, NET catches the leaves in its lane, FAN blows leaves out of its lane and the next one), taps a circle to put it there, then taps the cloud. When nothing reaches the path, a little friend hops across to the picnic.

**Grows into:** three authored layouts at school: a dam and a net (1), two leaf lanes that one fan can cover (2), and a tray with a single A, so a fan spends the letter the dam needs (3).

## Design notes

- The first of the [word and arcade playtest builds](../READY.md#word-and-arcade-playtest-builds) ([proposal](../IDEAS.md#word-and-arcade-hybrids)): a calm planning pause, then the action she starts herself. The question for the phone playtest is whether she looks at the lanes before choosing a word.
- Spelling, placing, taking a helper back and a rain with an empty circle are all free. A rain with every circle full that leaves water or leaves on the path is one miss; two in a row light the next step. Show a hint counts one and lights the next step.
- Rules, layouts and hints are in `logic.ts` (`RainRound`, `solutions`, `nextMove`); the hint and the ghost finger follow the setup closest to what is on the circles now.
- Each round is the authored layout, sometimes mirrored (the fan then blows the other way), with the tray shuffled.
- Lines use the unrendered `rainbreak.*` prefix and stay on device speech.
- In progress (claimed 2026-12-03, branch `claude/rainbreak-grownup`): a grown-up rung where two routes interact and letters must be saved for a second crossing ([proposal](../IDEAS.md#word-and-arcade-hybrids)).
