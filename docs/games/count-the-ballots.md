# Count the Ballots

<!-- generated: from src/games/count-the-ballots; edit the text below the end mark (npm run game-docs) -->

**ID:** `count-the-ballots` · **Land:** Lantern Lake · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** counting, comparing, rules and fairness

| Band | Levels, easiest first |
| --- | --- |
| school | 1–2 |
| grown-up | 1–3 |

| Level | Plays like |
| --- | --- |
| 1 | Sort nine ballots by first choice, then move the smallest pile on to its next choice |
| 2 | Sort the ballots, then say whether the most first choices found the ride most villagers can live with |
| 3 | Twelve ballots, four rides and two run-offs: some ballots move twice before one ride has seven |

<!-- end generated -->

**Starts as:** nine villagers have each ranked three fairground rides on a ballot. She taps a ballot, then the pile of the ride it likes best (level 1, *Count first choices*). No pile reaches five, so the smallest pile is out and its ballots come back to the hand, each now marking its next choice still standing; she moves them, and the ride with five is built. The learning is a counting procedure with a rule that can change the answer.

**Grows into:** level 2, *Does the first count tell the truth?*, deals hands where the ride with the most first choices is not the one that wins the run-off, then asks which ride a first count alone would pick. The voice says what each rule found and never calls one fairer. Level 3 (grown-up), *Two run-offs*: twelve ballots and four rides, a majority of seven, two piles out one after the other, and at least one ballot that moves twice.

## Design notes

- **Level 3, *Two run-offs* (grown-up, added 2026-11-29):** the definition named it and left the tie rule open. The build avoids ties instead of ruling on them. `bigHand` draws twelve random rankings of four rides and keeps a hand only if: every ride has a first choice; there is a single smallest pile at each step; the count needs exactly two eliminations; the first count's biggest pile stands alone; and at least one ballot moves twice. `runoffs` counts any hand to its winner, and the tests check 200 seeds against it. After the winner, the voice says what the first count alone would have found when the two differ, but asks no question (level 2 has the question). Cards show four ranked pictures. Upright there are four rows of three cards and four piles, at the grown-up 64-unit minimum; levels 1 and 2 keep their 100-unit layout. School stays at levels 1–2.

- Rules in `logic.ts`: the 2,002 deals of nine ballots over six rankings are enumerated; 360 have no first-round majority and a unique largest and smallest pile (always 4-3-2); 240 have the run-off winner equal to the first-count winner (level 1) and 120 do not (level 2). A seed picks the deal, the ride trio from six and the hand order; tests pin the counts and an independent brute-force run-off.
- Every ride has its own colour and badge shape, so a ballot never reads by colour alone. A ballot is tapped and then a pile, or dragged to a pile (`engine/drag.ts`; a wrong drop floats home as a miss); keys: arrows walk the hand, 1–3 pick a pile, Enter moves, Backspace undoes. Undo (one step, never across a count) and Restart (the same seed, earned misses and hints kept) are round buttons beside Help and are never counted. The cards and piles are at least 100 units on every checked view, so the school band's minimum holds as well as the grown-up 64. Home is Lantern Lake, with school levels 1–2 reached through its signpost.
- Misses: a ballot put in the wrong pile (it stays in the hand with a spoken hint), and a wrong first-count tap at level 2. After two misses on one ballot the right pile glows, one hint; Help glows it and counts once per ballot; the level-2 question glows the biggest pile after one wrong tap. Picking up, deselecting and counting are free.
- Differs from the definition: the eliminated pile's ballots return to their own hand slots rather than staying in the tray.
