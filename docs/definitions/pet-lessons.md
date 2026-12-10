# Pet lessons: teaching a new idea, not just practising it

**Built:** the shell's lesson hooks and Duck Pond level 8 (PR #2397); to add a lesson to another game, read "Adding a lesson to a game".

Robert (2026-11-28): the games are good at practice but don't show how things work. The research behind this ([write-up](https://claude.ai/artifact/Xa7GLd85PGwfpmG1QTzfTY)) found that strong early-learning apps let a character model the skill on the game's own pieces (Khan Academy Kids' guides, Endless Alphabet's acted-out words, DragonBox's number creatures), and that the learning science favours a short worked example, one done together, then practice ("I do, we do, you do"), moving from things to dots to numbers. Passive video teaches toddlers little (Troseth and others 2018), so lessons play on the real board and wait for her. Robert asked that the teacher be the child's own pet, and to lean into what the strong apps do.

## What a lesson is

- **When.** A level that brings a new idea lists itself in `GameModule.lessons`. Its first round opens with the lesson when she has no round at that level in her recent history (`src/app/lesson.ts`), with the how-to cards setting on, outside stories, demos and couch play. The pause sheet's **Show me how** plays it again at any time (`Game.showLesson`).
- **Who.** Her own pet walks in from the left, larger than the old corner guide (`ctx.teach(true)`), bobs as it talks, and walks off when it hands over (`ctx.teach(false)`). It is only on game scenes while it teaches.
- **Shape.** Watch (the pet does one worked example out loud, thinking aloud), together (a second example where she does the key step and the pet says what it means), her turn (the normal round). About 30 to 45 seconds.
- **Spoken, never read.** Every line is said; nothing needs reading.
- **Never scored.** A lesson counts no miss and no hint. A quiet board during "together" makes the next piece glow and the pet asks for it.
- **See why.** After a miss, the game acts the reason out with the pieces (counting on from the first group, telling a take-away story back) before the usual glow from the second miss.

## Different ages, different lessons

Robert (2026-11-28): what works for one age band needs a different strategy for another. `lessonStyle(ctx.band)` (`src/app/lesson.ts`) names it, and a game scripts each style its lesson levels reach:

| Style | Bands | Shape |
| --- | --- | --- |
| `show` | lap, toddler | One short playful demonstration by the pet (at most three short lines, a big reaction), then play. No together step, no numerals. The co-play tip asks the grown-up to do it with her, because a person beside her is what makes screen learning work at this age. |
| `guided` | preschool, pre-K | Watch, together, her turn, with real things before symbols. |
| `explain` | school | The pet thinks aloud about the strategy and why it works, and writes it in symbols; in the second example the pet starts and she finishes the last step (a faded example). See why names the strategy. |
| `none` | grown-up | No lesson. |

## Duck Pond level 8 (built)

Watch: three ducks swim in ("Look: 3 ducks swimming"), two more come, the pet counts them all, and the sign reads 3 + 2 = 5. Together: two and two more; she taps each duck, which is ringed and counted aloud, and the sign reads 2 + 2 = 4. Then "Now you try!" and the round's first story. See why (levels 8 and 9): on a wrong pad the first group bobs together, "First, 3 ducks. Then 2 more came. Count on!", and the pet counts on through the newcomers; a take-away story is told back, then the ducks left are counted.

The `ducklesson.*` lines use device speech until they are rendered: add `ducklesson` to `PREFIXES` in `scripts/voice-clips/clips.mjs` and run `render.mjs` on the Mac.

## Built lessons

- Duck Pond 1 (show: a duck swims in when tapped) and 8 (guided: adding makes more; explain: count on from the first group, 3 + 2 = 5).
- Pet Kitchen 10 and 1 (one for you, one for me; a fair cut) and 7 (quarters add up: 1/4 + 1/4 = 2/4 = 1/2).
- Frog Hop 16 (hop along) and 3 (hopping on the line is adding; count the hops, not the start pad).
- Seesaw Balance 12 (heavier goes down), 3 (level is the same weight) and 6 (the blocks that level a box are its weight).
- Market Stall 2 and 3 (pay with the biggest coin that fits, and count on).
- Sink or Float 3 and 9 (guess, test, say why; heavy for its size).
- Melt and Freeze 3 and 7 (warm melts, cool hardens; can it go back?).
- Gear Garden 3 (touching gears turn opposite ways).
- Lift It 3 (a wheel on the crate shares the pull).
- Circuit Garden 1 (a complete loop lights the lantern).
- Critter Sort 6 and 2 (check each critter against the sign).
- Clap the Syllables 2 (one clap per beat) and 5 (say it slowly, clap each part).
- Rhyme Time 9, 1 and 2, where preschool, pre-K and school start (same sound at the end).
- Opposites 1 (show a flip) and 3 (the other way round); a miss turns the wrong card to its own opposite.
- Pattern Train 1 and 3 (read the train, find the part that repeats).
- Inchworm 1 (worms laid end to end, no gaps or overlaps).
- Lasso Loops 3 (loop fives, count jars by fives, then count on).
- Picture Graph 1 (one block for each critter, so the taller bar has more).
- Size Parade 17, 5 and 7 (line up by taking the littlest one left).
- Monster Munch 3 (one for each) and 7 (share round and round).
- Clock Tower 3 (half past is half a turn, and the short hand goes halfway).
- Little Helpers 5 (count on from the helpers already holding on; school writes 3 + 2 = 5 and the pet sends the first helper, she finishes). See why: the holders bob, then each empty ring is ringed as the pet counts on and names the gap.
- Sea Lift 4 (school only: how far across the water is two parts split at the water, 2 + 3 = 5, with a bracket per part; then the pet rides her case's first part and she picks the card). Its existing miss already counts "to the water, and on".
- Domino Pond 1 (pre-K: a spot's dots say which stone end goes there; turn the stone so both ends match) and 2 (school: add each row a stone touches, and say what it still needs). See why names both counts, or adds the missed row.
- Fruit Sums 1 (school: start with the bigger fruit and count on to the sign to find its partner; then the pet boxes the first fruit and she finishes). See why at 1–2 says how far off the sum is and which fruit to swap.
- Little Helpers 6 (pre-K and school: equal groups; the pet sends a team of the same size to each fruit and counts by the team size, 2, 4, 6; school writes 2 + 2 + 2 = 6, then sends the first team and she finishes) and 8 (school: a big helper counts two; the pet mixes big and little to make the need, writes 2 + 2 + 1 = 5, then sends the first big one). See why at 6: each fruit's team places are ringed in turn as the pet counts by the team size.
- Sea Lift 1 (school: the water is zero and every stop is counted from it; the pet rides two up and three down with a bracket each, and the sign reads −3 is 3 below). See why at 1: two brackets from the water, where the friend wanted to go and where the lift went.
- Number Trails 7 (school: before she writes her teen, its own things fill a ten-frame, "a full ten", and the rest are counted on; the heading reads 10 + 3 = 13 and the pet says the 1 is the ten and the 3 the ones; 10 has "no ones"). Show me how replays it only before her first stroke, so it never wipes her ink.
- Fruit Sums 4 (school: equals means "the same as"; the sign's sum is said as one amount, the pet makes it with other fruit and reads 3 + 3 = 2 + 4, then boxes the first fruit of another way and she finishes) and 6 (school: make ten first; the pet boxes two fruit that make ten, adds the third counting on from ten, then boxes two fruit of another way and she finds the third). See why at 6: two boxed fruit that make ten hop and the pet says ten and the third make the wrong sum, against "ten and {d}"; with no ten pair boxed it points her to two that make ten.
- Paint Mixer 3 (school: a "for every" rule; the pet reads the sample as "for every 2 red, 3 yellow" and pours the same row again and again, saying what the table holds, and leaves her the last row to the line). See why at 3: a bucket out of step is read from the pot she has whole rows of ("4 red is 2 rows, and 2 rows need 6 yellow").
- Sea Lift 2 (school: a ride through the water is split there; the pet takes five down from two above, two to the water and three past it, 5 = 2 + 3, then rides her friend's first part to the water and she taps the landing). See why at 2: a bracket for each part and "split it at the water".
- River Tablets 4 (school: a ten is one big mark; the pet presses ten small marks for the first crate, lifts them and presses one big mark, which stays as that crate's mark, and she marks the others). Its hand-in lineup already shows why a wrong tablet is off.
- Number Trails 5 (pre-K and school: the last number counted tells how many; the pet counts the first two of her own group and she counts on). See why at 5: the recount ends "the last number I said was 6; that tells how many".
- River Tablets 2 (preschool and pre-K: one mark for each token; the ball's tokens lift into a row, the pet hops each of the first two and presses a mark for it, then the third token's cell glows and she presses it, and she marks the rest and cracks the ball). Its crack lineup already shows why a miss is off, so no new see-why.
- Paint Mixer 2 (school: twice as much is the sample's row two times; the pet pours the row once, "that is the sample once", and she pours it again). See why at 2, as at 3: a bucket out of step is read from the pot she has whole rows of.
- Village Vote 1 (preschool and pre-K: a tally mark for each paw; the pet taps each paw at the first picture while its board's marks grow, she taps the other picture's paws with the next one glowing, then she reads the marks and chooses). Its miss already recounts both boards aloud.
- Meadow Pens 2 (school: a field is rows, and every row is the same; the pet counts the first row square by square, then paints each next row whole and adds it on, "3, 6, 9", and leaves her the last row to count on and pick the card; a round that opens with the lesson starts on the 3 by 4 field so there are rows to count on). Its wrong card already fills the field row by row aloud, so no new see-why.
- Mail Carrier 11 (school: odd numbers live on the top side and even on the bottom, each side counting up by twos; the pet walks both sides house by house, then says whether her letter's number is odd or even, counts along that side by twos and stops one house short, and she posts it). Its wrong post already names the side or the way along.
- Spinner Fair 3 (pre-K and school: more of the wheel is a better chance; the pet lights its favourite's part on one wheel, then the other, then both, says the arrow lands more often on a bigger part, and she picks). See why at 3: both wheels light the favourite's part and the pet says the wheel she picked has less of it.
- Spinner Fair 2 (preschool and pre-K: the tallest tower came up most; the pet drops pretend blocks on the bars, one per spin, three on one critter, and says the tallest came up most, then spins three more onto another and she taps the tower that is now tallest, with a glow after a quiet spell; the pretend blocks go and her own spins come back). See why at 2: the tower she tapped and the tallest are ringed and the pet counts both ("Duck has 2 blocks, and cat has 4").
- Spinner Fair 4 (school: sure, maybe and no way are read from how much of the wheel is the favourite; the pet lights the favourite's part on the all, some and none spinners in turn, says why each word fits, then puts the first card still in the tray on its spinner and she places the rest). See why at 4: the spinner she wrongly dropped on lights its share of the favourite (or rings, with none) while its reason is said.
- Meadow Pens 3 (school: the fence goes round the outside, so the same grass can need a different fence; the pet paints four squares in a line and the fence counts itself, 10, then moves two under the others to make a square and it counts again, 8: packed squares share sides; four squares, not six, so no answer of the round is shown, and her own painting comes back). Its fence miss already counts her fence aloud and says how many are left or needed, so no new see-why.
- Skipped: Word Monsters (its letter sounds are device speech nobody has checked, so a lesson would claim a phonics skill), Letter Trails (its firefly and hint already show each stroke).

The rollout order for games without lessons is [TEACHING-ROLLOUT](../reviews/TEACHING-ROLLOUT.md).

A game whose bands start on different levels can open its lesson only where the player's band starts (Rhyme Time's and Pattern Train's `opensBand`).

## Adding a lesson to a game

1. Pick the level where the idea changes (not every level, and one lesson per idea across the island).
2. Add it to the module's `lessons`; play the lesson at the start of the round when `ctx.lesson` is set, and implement `showLesson()`.
3. Script it with the game's own pieces and fixed small numbers: watch, together (her key step, any order, with a glow nudge), her turn. Keep the pet's lines first person and short.
4. Add a "see why" for that level's misses: show the reason with the pieces, not only the answer.
5. Test that the lesson's examples fit the level, and play it once on a phone-sized screen.

New lines go under their own `<game>lesson` prefix, outside `PREFIXES`; add the prefixes there when rendering clips.
