# Letter Trails

<!-- generated: from src/games/letter-trails; edit the text below the end mark (npm run game-docs) -->

**ID:** `letter-trails` · **Land:** Story Grove · **Ages:** toddler–school · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** letters, fine-motor, writing

| Band | Levels, easiest first |
| --- | --- |
| toddler | 19 |
| preschool | 19, 1, 2, 3, 4, 5, 6 |
| pre-K | 3–10 |
| school | 7–18 |

| Level | Plays like |
| --- | --- |
| 1 | Follow straight strokes: I, L, T |
| 2 | More straight strokes: E, F, H |
| 3 | Follow diagonal strokes |
| 4 | Follow rounded strokes |
| 5 | Combine straight and rounded strokes |
| 6 | Explore all 26 capitals |
| 7 | Trace a short word, then see its picture |
| 8 | Trace the first eight letters of the child’s name |
| 9 | Less help each time: trace one capital three times, with a solid trail, then dots, then only the start |
| 10 | Little letters like their capitals: c, o, s, v, w, t in a four-line frame |
| 11 | Magic c: a, d and g start with a little c, then a line |
| 12 | Lines and hooks: u, i, e, l, k, y and j in the four-line frame |
| 13 | Down, up and over: p, r, n, m, h and b in the four-line frame |
| 14 | The last four: f, q, x and z in the four-line frame |
| 15 | Big and little: trace any little letter, with its capital shown beside it |
| 16 | Little words: trace a short word in little letters, then see its picture |
| 17 | My name, the way it is written: a capital first, then little letters (up to eight) |
| 18 | Words that matter: her friend’s name or a word you typed on this page, a capital first, then little letters |
| 19 | Shape Trails: a long line down, a line across and a big circle, on a wide trail (the first level for toddlers) |

<!-- end generated -->

**Starts as:** follow a firefly along capital strokes (toddlers, and preschool before level 1, first follow a long line down, a line across and a big circle that turn into pictures)

**Grows into:** all 26 capitals starting at the top, short pictured words that end on the word's own picture, the first eight letters of the child's name on a sign, one capital traced three times with less help each time, and the little letters c o s v w t in a four-line frame, then a d g (a magic c, then a stem), the rest of the little alphabet, a little letter beside its capital, a short pictured word in little letters, and her name the way it is written (a capital, then little letters), then her friend's name or a word a grown-up typed for her, written the same way

## Design notes

Defines all 26 capitals as ordered strokes starting in the top quarter of the writing box. A has two downward legs and a separate bar; M and N keep a continuous path, retracing the first upright before the diagonal. Checkpoints on the return path wait for the finger to turn; an on-trail reversal stays within the forgiving corridor. A firefly and moving beacon guide the finger; successive checkpoints enforce the trail while tolerating imprecise motion. Each finished letter becomes a code-drawn illustration with a spoken association. Levels 7–8 introduce the short word or child's name aloud before its first letter; the pet repeats the current letter instruction. Plans, seeded selection, tolerance and name normalization live in `logic.ts`; sticker seeds retain the original A–Z pictures. Accented Latin names normalize to A–Z; names with no supported letters fall back to PIP. Additional scripts would need their own stroke data. A small purple start arrow beside each stroke's start points along its first stretch until she sets off. The firefly's note climbs one pentatonic step for each fifth of the stroke. The ink is teal, rainbow, glitter or sand per round (drawn from the seed after the word, so it never changes the letter or a checkpoint). Hint: after two wandering drags on one stroke the ring lights (one hint, as before) and, once she lets go, the firefly flies the next stretch (up to 12 checkpoints) leaving yellow dots, then returns to her checkpoint. Journal: each letter traced to its end (picture shown) files an "A is for apple" entry (`letter-trails:A` to `Z`, 26 entries) at any level; the unfound card says "trace A in Letter Trails". Level 7 draws from 19 pictured words that are also Word Monsters' build words (a literal list in `logic.ts`) and ends on the word's own picture with the line `trails.made`. Level 8 traces at most eight letters (`NAME_CAP`) and ends on a wooden sign with the whole name (`trails.name`; wide capitals scale to fit); a name with no Latin letter is PIP, spoken "Pip". At levels 7–8 each letter counts at most one miss and one hint (`roundTally`), so a long round does not step her down faster than a short one; levels 1–6 keep raw counts. At levels 7–8 each letter's picture is a short unspoken flourish (about 1 s, not 2.6 s spoken), still filed as a journal discovery. Level 9 ("Three times") traces one capital from levels 1–6 three times: the solid trail, then dots, then only the start ring and arrow; three pips under the heading show the try. A wander brings the solid trail back for that stroke, and the firefly shows the way on every second wander, but each try counts at most one hint (`hintCounts`, `TRY_HINTS`); misses count as they come. One sticker for the three, and the letter's picture after the third try. Levels 7–8 are unchanged (`severalLetters` replaced the old `>= WORD_LEVEL` test). New lines `trails.dots` and `trails.alone`. Level 10 ("Little letters like their capitals") traces c o s v w t in a four-line frame (`src/learning/tracing/lowercase.ts`: `FRAME`, the `LOWER` stroke table, `isLower`, `strokesOf`; c, o and s run anticlockwise from the middle line, v and w are one stroke, t is a drop then a crossbar). The heading shows the capital beside the little letter; the picture, journal entry and voice use the capital. Same corridor as the capitals, one solid try, raw counts; because little letters are small, the miss threshold is about the radius of o (to revisit at levels 11–14). Stroke forms not yet checked against HWT's lowercase chart. New line `trails.little`.

Level 11, Magic c (school 7–11; pre-K stays 3–10): a, d and g each trace a magic-c curve then a stem (a: middle line to base; d: top line to base; g: middle line to the bottom line, its tail turning left). The stems are simple forms of our own, not yet checked against the Handwriting Without Tears lowercase chart (open, as for level 10). Plans, `MAGIC_LEVEL` and `inFrame` in `logic.ts` cover levels 10 and 11, and the corridor for in-frame levels is `LITTLE_TOLERANCE` 0.06 of the box (was 0.075; twice it stays under a little o's radius), which also narrows level 10. Voice reuses `trails.little`; the how-to has its own lines.

Level 12, Lines and hooks (school 7–12; pre-K stays 3–10): u i e l k y j in the same frame and corridor as levels 10–11. i and j end with a dot, k and y have two strokes, j's tail turns left, and e is the one letter that starts in the middle of its round and goes across first. The forms are simple shapes of our own, not yet checked against the Handwriting Without Tears chart.

Level 13, Down, up and over (school 7–13; pre-K stays 3–10): p r n m h b in the same frame and corridor. Each is one stroke that goes down its stem, back up it and over: a hump for n, m, h and r (r stops short, with no leg) or a round bowl for p and b. h and b start at the top line, p's stem reaches the bottom line. The forms are simple shapes of our own, not yet checked against the Handwriting Without Tears chart.

Level 14, The last four (school 7–14; pre-K stays 3–10): f q x z in the same frame and corridor, completing the little alphabet. f hooks over the top into its stem and has a bar; q is the magic c with a stem whose tail turns right (g's turns left); x is two crossing slides; z is one zigzag. The forms are simple shapes of our own, not yet checked against the Handwriting Without Tears chart.

Level 15, Big and little (school 7–15; pre-K stays 3–10): any of the 26 little letters in the same frame and corridor, with its capital drawn faint in the top-left corner and shown in the heading. The capital is only to look at: it is never traced or judged. The spoken line (`trails.big`) names the big letter and asks for the little one.

Level 16, Little words (school 7–16; pre-K stays 3–10): one of level 7's nineteen pictured words, in little letters, in the frame and at the little-letter corridor. Each letter is traced in turn with a short unspoken flourish, and the round ends on the word's own picture (`trails.made`), as level 7 does; each letter counts at most one miss and one hint.

Level 17, My name (school 7–17): the first eight letters of her name the way it is written, a capital then little letters ("Dana", "Zoerose" for Zoë-Rose: accents and hyphens fall away and only the first letter stays a capital; PIP becomes Pip). The capital stands in the frame from the top line to the base line (`framedCapital` in `lowercase.ts`: the capital's own strokes, shrunk to 0.6 and centred), so the whole name sits on the same lines; the round ends on the sign with her whole name written the same way (`signName`). Level 8 stays all capitals. Each letter counts at most one miss and one hint. The dive's "each letter says its name as it is traced" is left for the letter-name lines (slice 5), which wait on the speech check.

Level 18, Words that matter (school 7–18): a word that is hers, traced like level 17 (a capital standing in the frame, then little letters, at most eight): her friend's name or one of the words a grown-up typed in **Words that matter** on the grown-ups' page, drawn by the round's seed; with neither, her own name as level 17 writes it. A grown-up's list is at most ten words of up to eight Latin letters each, written with a capital first, each kept once (`cleanMyWords` in `src/learning/words/my-words.ts`; the save's `myWords`, repaired on load and kept on this device), and the box shows what was kept. The round ends on the wooden sign with the word and `trails.wrote` ("You wrote {word}!", a slot line, so device speech says it without a rendered clip); each letter counts at most one miss and one hint. The dive proposed at most six words; the developer's 2026-10-23 decision of about ten stands.

Level 19, Shape Trails (toddler 19; preschool plays it first, before level 1, through `order` and `entryLevels`, so no saved level moves): one round traces a long line down, a line across and a big circle that starts at the top and goes round to the left, each a single stroke from `SHAPES` in `src/learning/tracing/shapes.ts`, on a wide trail (0.14 of the box each side, at least 100 units across at every view; drawn wider too). Leaving the trail makes no boing and counts no miss: the firefly waits, and the second time off one shape it says to come back and flies the next stretch (one hint). Each finished shape turns into a picture the game already draws, named aloud (`trails.became`): the line down a tree, the line across a log, the circle a ball or a sun. The dive named a tree trunk, a ball and a sun; the log for the line across is this build's choice, from Word Monsters' pictures. A shape files nothing in the journal. Pre-K and school never list 19; carried up by a birthday it starts the band at its easiest level. The dive's cross-and-square and diagonals entries are not built.

The heading (the letter, or the word with the current letter in brackets) is drawn larger on a phone (`textBoost`), up to what fits between the corner buttons.
