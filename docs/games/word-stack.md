# Word Stack

<!-- generated: from src/games/word-stack; edit the text below the end mark (npm run game-docs) -->

**ID:** `word-stack` · **Land:** Story Grove · **Ages:** school–grown-up · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** spelling words from a set of letters, comparing word lengths to a space, balancing a block on its supports, planning letters across two bridges, so the first word leaves enough for the second

| Band | Levels, easiest first |
| --- | --- |
| school | 1–3 |
| grown-up | 4 |

| Level | Plays like |
| --- | --- |
| 1 | One gap: a word long enough to span it |
| 2 | A post in the middle: two words, the right one first |
| 3 | Two posts: words that fit between them |
| 4 | Two gaps, one rack: save letters for the lower bridge |

<!-- end generated -->

**Starts as:** a frog on a cliff and its friend across a gap, with a rack of letter tiles below. She taps letters to spell a word and taps the block button. The word becomes a rigid block, one piece per letter, laid along the bridge from the frog's cliff, with a dashed outline showing where it will go while she spells. Then she taps Go. A block holds only when something holds it up on both sides of its middle (a cliff or a post's top, marked yellow), so CAT tips into a gap of two and CATS spans it. When every block holds and the bridge reaches the far cliff, the frog walks across.

**Grows into:** four levels, three at school (two boards each) and one grown-up: a gap of two with nothing in it, where a word of four letters or more spans it (1); a gap of five with a post in the middle, where the word that goes first decides where the next one rests: BOAT then SUN tips, SUN then BOAT holds (2); and a gap of seven with two posts, where words that fit between two supports make steady blocks and a four-letter word first leaves the next one hanging (3). At grown-up, level 4 stacks two gaps above one another that share one twelve-letter rack: the top gap is three wide with no posts, so only a five-letter word spans it, and the letters left must then bridge the lower gap (4).

## Design notes

- One of the [word and arcade playtest builds](../READY.md#word-and-arcade-playtest-builds) ([proposal](../IDEAS.md#word-and-arcade-hybrids)). The question for the phone playtest is whether players trade a word they saw first for one whose length fits better. Each rack spells, left to right, a first try that does not hold (CAT, BUS, BOAT then SUN, FROG then SUN, CATS then DOG, PIGS then HEN; checked in `logic.test.ts`).
- The stability rule is the rigid-block rule from [Block Tower](block-tower.md), in one row: blocks rest on cliffs and post tops, never on each other, and a block holds when its middle is strictly between its lowest and highest support. Two blocks can share a post where they meet. Blocks lie one after another from one letter back on the near cliff; the bridge may run three letters past the far edge.
- Only reviewed everyday words make blocks: the shared picturable three-letter list (`src/content/everyday-words.ts`) plus this game's own common sight words and four- and five-letter words, plurals included, in `logic.ts`, so the obvious reads on each rack (FROGS, THE, NOT, ABOUT) are accepted (checked per rack in `logic.test.ts`). Any bridge that holds and reaches is accepted.
- Departures from the [proposal](../IDEAS.md#word-and-arcade-hybrids), for the playtest to judge: blocks are laid in order from the near cliff rather than on landing spots she chooses, so where a block goes is decided by which word comes first; the button is Go rather than Settle; and it is a bridge for a frog to cross rather than a perch for the pet.
- A block that tips at Go is one miss: it falls into the gap, every block after it lifts back, and their letters return to the rack; every second miss lights the next step and counts a hint (`progress/coach.ts`). Show a hint counts one. A word that is not on the list, a word under three letters, a word with no room, and a bridge that holds but stops short are free.
- The back arrow takes the tray's last letter back, or with an empty tray the last block. The hint and the ghost finger follow the fewest-block bridge that keeps the blocks already laid (`solve` in `logic.ts`), taking a block or letter back first when no bridge keeps it.
- Upright, the scene sits below Home and help with the tray row, the rack and Go below it; sideways the rack sits beside Go. Lines use the unrendered `word-stack.*` prefix and stay on device speech; spoken words are passed in lower case.
- Level 4 (grown-up, "Two gaps, one rack: save letters for the lower bridge"): two gaps, one deck each, share one twelve-letter rack. The top gap is 3 wide with no posts, so only a five-letter word spans it; Go on it crosses the top frog, then blocks go over the lower gap (5 wide, a post at 2) from the letters left. Racks COATSPWONSOC (only SPOON leaves letters for the lower, e.g. CAT + COWS) and THREEPBGAWES (only WHERE, then e.g. BAG + PETS); each reads first a five-letter word (COATS, THREE) that spans the top but strands the lower gap.
- Level 4 misses: crossing the top is never a miss. When the letters left cannot bridge the lower gap, a spoken line says so (`word-stack.crossed.stuck`), and the back arrow with nothing on the lower gap takes the top's last block back and its frog hops back (`word-stack.uncross`). Tips on the lower gap are misses as before. Hints and the ghost finger follow `solveAll`, the fewest blocks over both gaps.
- Level 4 layout: one deck per gap; sideways the twelve tiles may take three rows and the letter cell may go down to 40 units. Grown-up thumbs entry: letter tile 104 units, 52.8 px. New voice lines: `word-stack.start.4`, `uncross`, `crossed`, `crossed.stuck`, `across.both`.
