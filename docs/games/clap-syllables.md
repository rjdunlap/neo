# Clap the Syllables

<!-- generated: from src/games/clap-syllables; edit the text below the end mark (npm run game-docs) -->

**ID:** `clap-syllables` · **Land:** Story Grove · **Ages:** preschool–school · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** syllables, phonological-awareness, rhythm, counting

| Band | Levels, easiest first |
| --- | --- |
| preschool | 9, 1, 2 |
| pre-K | 2–4 |
| school | 5, 6, 8 |

| Level | Plays like |
| --- | --- |
| 1 | Clap along with the pet: one clap for each beat in a word |
| 2 | Clap a word by yourself: count its beats |
| 3 | Sort pictures by how many claps are in their names |
| 4 | Hear the claps, then find the picture with that many beats |
| 5 | Sort longer words by one, two, three or four claps |
| 6 | Beat train: line up three pictures from fewest claps to most |
| 8 | Longer or shorter? Choose the word with more or fewer claps |
| 9 | Clap along (short): two words with one and two beats |

<!-- end generated -->

**Starts as:** the pet claps the beats in a word ("but-ter-fly") with beads lighting up, and you clap along on big hands; preschool starts with two short words (level 9), then levels 1–2

**Grows into:** clap a word yourself (a wrong count brings the pet's demonstration), sort pictures into 1-, 2- and 3-clap bins, hear some claps and find the picture with that many beats, sort long words into four clap counts, then line three pictures up in a train, fewest claps at the back to most by the engine, then compare two pictured words for more or fewer claps (school levels 5, 6, 8)

## Design notes

*After classroom syllable clapping and Rhythm Heaven.* The pet says a word whole and claps its beats ("but-ter-fly") with beads lighting up, and the child claps along on big hands. Then she claps a word by herself (a ring round the hands pad fills over the 1.5 s pause after her last clap, so she can see the word is about to be counted; a wrong count brings the pet's demonstration; a second leaves the beats showing), sorts pictures into 1-, 2- and 3-clap bins, and hears some claps and finds the picture with that many beats. Preschool plays 9, 1, 2: level 9, Clap along (short), starts with two distinct words, one with one beat and one with two, before level 1’s three-word guided round. Each tap lights the next bead with no timing or count mistakes; a quiet moment repeats the whole word and its claps freely. Pre-K plays levels 2–4 and school 5, 6, 8. At school level 5 she sorts eight long-word pictures into four bins, including watermelon and helicopter with four claps each. At level 6, Beat train, three pictures sit in a jumble above a train of three cars with the engine on the right; she drags each picture into a car, fewest claps at the back (left) to most by the engine, and two pictures with the same count go either way round. Each round is three trains of three pictures with at least two different counts (one to four) and no picture twice. A drop on a wrong car is a miss: a boing, "{word} has {count}. Let us clap it, then find its car!" and the claps; the second and later misses add a hint and glow the picture that belongs in the first empty car. Dropping in empty space or onto a loaded car costs nothing. A loaded car shows beads for its count, and the full train claps each car in order, says "Fewest claps to most. All aboard!" and chugs away. At school level 8, Longer or shorter?, four pairs of pictures have different counts. The pet says and claps both whole words, then asks for more or fewer claps (alternating from a seeded first request). Tap the matching picture; replay repeats both counts and the request freely. A wrong choice adds a miss, gently boings and repeats both counts; the second and later wrong choices add a hint and glow the exact answer. The ghost finger chooses that same answer. Level 7 is reserved and unavailable; saved IDs and pins retain their meaning. Thirty-eight words have one to four beats (nine added 2026-10-14 with code-drawn pictures: pizza, rainbow, pencil, window, spider, tomato, strawberry, pineapple, caterpillar; a test keeps out words whose beat count varies by dialect). A clap is a count, not a timing, so the game counts claps in a burst rather than using Sound Garden's rhythm judge. Friends' names were left out: counting a child's own name would need a syllable counter the game does not have. Whether device speech says each word clearly is unchecked. The background loop is silenced, so her claps are the only beat.

**A count never holds the next word (U7 fix batch 20, 2026-11-12).** The word's count starts with the caption and the next word comes after the existing beat; its ask (and clap-along's demonstration) waits for the count, and her first clap names the word and counts. At levels 4 and 8 the right picture's count works the same way, and any first tap before the claps or the comparison says the ask instead of being judged, even the right picture, since the answer depends on hearing the claps. A wrong tap before the ask is heard is not a miss. The last count is heard out. The ghost finger waits for an ask.

**Upright play (2026-11-18).** All eight offered levels play in portrait. The sorting pictures sit in two rows above the bins, with space for all four bins at level 5. The whole beat train fits across the view at level 6. In either orientation, a tap on a sorting card leaves it in the tray. A second wrong drop highlights the correct bin. Placed pictures move with their bins when the screen turns, and a rejected picture returns to its new tray position.

**The pet's lessons (2026-11-28, [pet lessons](../definitions/pet-lessons.md)).** Level 2, where she first claps a word by herself and where pre-K starts, opens with a `guided` lesson: the pet says butterfly and claps it, a bead lighting at each beat ("Butterfly has three claps. One clap for each beat!"), then she claps apple with it on the big hands, each clap lighting the next bead; a quiet six seconds glows the hands and the pet asks again. Level 5, where school starts, opens with an `explain` lesson on the sorting board: the pet's trick (say the word slowly, clap each part, every part is one beat), watermelon clapped with its parts shown under it (wa · ter · mel · on) and carried to the four-dot bin ("so it goes in the bin with four dots"); then the pet claps ladybug and she sorts it (a faded example; a wrong bin only boings and glows the right one). Neither counts a miss or a hint, and the ghost finger waits. Words are said whole, never split into spoken syllables, so nothing rests on device speech saying a part. See why: at school a wrong sort says the strategy ("Say it slowly and clap each part"); the younger levels already clap the word out after a miss. The `claplesson.*` lines use device speech until rendered.
