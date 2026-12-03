# Word Trails

<!-- generated: from src/games/word-trails; edit the text below the end mark (npm run game-docs) -->

**ID:** `word-trails` · **Land:** Story Grove · **Ages:** school–grown-up · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** spelling three-letter words, finding a word that shares a letter, planning a route before walking it, saving a letter for the next crossing

| Band | Levels, easiest first |
| --- | --- |
| school | 1–3 |
| grown-up | 4–6 |

| Level | Plays like |
| --- | --- |
| 1 | One crossing: a word up or down to the friend |
| 2 | The same word, a different place |
| 3 | Two crossings: up, then across |
| 4 | Two friends: a word for each |
| 5 | Save a letter for the far friend |
| 6 | Four words: the long way round |

<!-- end generated -->

**Starts as:** a little pocket map with a word laid across it as stepping stones (SAND, PET), a frog on its first letter and a friend waiting on an empty square. She spells a three-letter word with two letters from the rack and one letter on the map, tapped in word order, and the word is laid across that letter: down through a word that goes across. Then she taps Go and the frog hops along the letters.

**Grows into:** three levels at school, two maps each: one crossing up or down to the friend (1); a starting word with the same letter twice (MOSS, BOOK), so the same word fits in two places and only one reaches (2); and a friend two crossings away, where a word goes up through the trail and a second goes across it (3, where spending the only A on MAP leaves CUP's friend out of reach). Then three grown-up levels with two friends (pink and purple) on one map, where the trail has to reach both and each map has an obvious word that reaches one friend and spends a letter the other needs: a word for each (4, where PAT reaches POND's lower friend but spends the T that TIN needs to reach the upper one); a near friend and a far one two words away (5, where HOT, HOP or HAT reach HEN's near friend and spend what EAT and TOP need); and four words, the long way round (6).

## Design notes

- The second of the [word and arcade playtest builds](../READY.md#word-and-arcade-playtest-builds) ([proposal](../IDEAS.md#word-and-arcade-hybrids)). The question for the phone playtest is whether players look for different places to use a word they found.
- Only reviewed everyday three-letter words lay a trail (`src/content/everyday-words.ts`, shared with Word Hop); any of them that fits is accepted, so most maps have several trails (PAN, TAN, PIN or TIN through SAND's N).
- Spelling, a non-word, a word with no room, laying a word that does not reach, the back arrow and a short walk while another word could still be laid are all free. A walk that stops short with no word left to lay is one miss; two in a row light the next step. Show a hint counts one.
- Rules, maps, the solver and hints are in `logic.ts` (`TrailRound`, `solutions`, `nextMove`); the hint and the ghost finger follow the trail closest to what is on the map now, taking a word back first when it is in the way.
- Words always read left to right and top to bottom, so a round varies by map and a shuffled rack, never by mirroring.
- Lines use the unrendered `word-trails.*` prefix and stay on device speech; spoken words are passed in lower case so speech says them rather than spelling them.
- The grown-up rung (levels 4–6, 2026-12-03) has the proposal's two destinations and a reason to save a tile ([proposal](../IDEAS.md#word-and-arcade-hybrids)). Its maps were found by a solver search and are checked in `logic.test.ts`: no single word reaches both friends, each map has a trap word (reaches one friend, leaves no trail to the other), no solution uses a trap, and the next moves recover from every trap with the back arrow first. A grown-up map may have only one trail; finding it is the puzzle.
- With two friends the walk visits each friend the stones reach, nearest first, then heads toward any still out of reach. A walk that reaches one friend and stops short of the other follows the same miss rule as a short walk.
- Grown-up targets: map squares are 124 units on a 390 × 844 phone (63 px), measured in `src/games/grownup-thumbs.test.ts`.
