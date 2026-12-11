# Key It Out (definition)

Documentation packet, 2026-11-23, branch `claude/define-key-it-out`, [PR #2029](https://github.com/rjdunlap/neo/pull/2029). Study follow-up IR4 from [informational reading](../deep-dives/subjects/informational-reading.md#candidates-and-fit); placement settled by the [2026-11-17 record](../archive/DECISIONS-2026-11-17.md#games) (Lantern Lake pages, so no capacity test is owed). **Batch `key-it-out 1` (levels 1–2) built 2026-11-23** on `claude/key-it-out-1`, [PR #2041](https://github.com/rjdunlap/neo/pull/2041) ([game page](../games/key-it-out.md)); one deviation: the shell's caption shows what is spoken, so the full working of a fault or hint is on the game's own note under the tabs while the speech is the slot-free clip line. **Batch `key-it-out 2` (levels 3–4) built 2026-11-23** on `claude/key-it-out-2`, [PR #2049](https://github.com/rjdunlap/neo/pull/2049); one addition and one deviation: the strip's number and notes are one target that reads the notes aloud, and a full page is judged only by the naming that fills its last blank plate, so at level 4 an unused name swapped onto a full page revises an answer already judged rather than counting a new miss (at levels 1–3 every naming from a full page leaves a blank, so nothing changes there). **Level 5, *Four sketches* (school), built 2026-12-10** on `claude/key-it-out-5-school`, [PR #3109](https://github.com/rjdunlap/neo/pull/3109); one deviation: the how-to's ghost finger plays the seeded round, and the example board lives in the rule tests and the how-to line rather than a separate preview. Both build batches are below.

## What you do

A warden has sketched the creatures that came to Lantern Lake this season, and none of the sketches has a name yet. The lake's field guide has a page for the season: an identification key of numbered yes-or-no questions that ends in the creatures' names and, at the higher levels, a table of each creature's habits. Pick a sketch, work through the key from what the sketch shows, and give the sketch its name. Some sketches are unfinished, so the key alone leaves two or three names open; the warden's margin notes, the habits table and the names already used settle the rest. Whenever three unconfirmed sketches carry their right names at once, the warden stamps those three and they are settled for good.

The learning is using a reference document to answer a question: following a keyed procedure exactly, bringing two parts of a page together (the key and the table), and reasoning from what a document leaves out. "Keying out" is the naturalists' own phrase for it.

Use stable level IDs 1–4 for `grownup`. Level 5 is the separate [school form](#level-5-four-sketches-school). Use Story Grove as the learning region, the home of Look It Up, and Logic as the challenge. Add one Lantern Lake tile through the existing land paging; it lands on a later page, and every page keeps its targets. Use the classic round contract: level progress and one sticker. A page of names is round state. It carries no economy, inventory, streak, saved puzzle or growing guide.

Stamping in threes comes from *Return of the Obra Dinn*, as the study recorded it: a single right name is never confirmed alone, so a guess tells the player nothing, and no guess is punished.

## Identity and overlap

- **Look It Up** (`look-it-up`) finds one friend's page with tabs and reads one fact from it. Its animals and facts are real and fixed. Key It Out's creatures are invented and redrawn every round, its document is a branching key, and one page must settle nine sketches together.
- **Who Am I?** and **Fewest Clues** narrow a set of suspects from spoken clues. Here the player reads the evidence off a drawing and walks a printed procedure; nobody gives clues.
- **Mystery Grid** (`logic-grid`) and **Picture Logic** mark a grid from clues. Key It Out shares their free marking and their taste for exclusion, and nothing else.
- **The discovery journal is not changed.** The season's guide is a round's puzzle sheet. It never fills from discoveries.
- **Not here:** real animals or real facts (so no fact reviewer is needed); death or injury as a subject; a timer; a mistake cap; a daily page; typed answers; a camera.

## The creatures, the sketches and the guide

Keep the model in `logic.ts`. It is small and closed.

**Looks.** A creature's look is one value for each of four parts, so there are 81 looks.

| Part | Values | How a sketch hides it |
| --- | --- | --- |
| Head | crest, horns, long ears | A smudge over the top of the head |
| Coat | plain, spotted, striped | The body is left as an outline, not filled in |
| Tail | fanned, curled, tufted | Reeds stand in front of the tail |
| Feet | webbed, clawed, hoofed | The creature stands in the water |

Every part always has a value, so "nothing there" never has to be told from "hidden". A hidden part also carries a small question-mark tag, so it never reads by drawing style alone.

**Habits** (levels 3–4). A creature has one value for each of three habits: its **call** (whistles, clicks, hums), its **time** (dawn, noon, dusk) and its **food** (reeds, berries, snails). Two creatures may share habits.

**Names.** Twelve invented names, each starting with a different letter so a name is quick to find on the page: Dabbin, Fennow, Lurkin, Mollin, Ossip, Plish, Quorl, Snoon, Tibbet, Wumble, Yarrel, Zennet. The building session listens to each Kokoro clip and may respell a name that does not speak well. A name has no fixed look. The story is that the lake's creatures come back in new coats each lantern season and the wardens redraw the guide, so every round's page must be read, and no round can be answered from memory.

**A board** is made of:

- **The guide's creatures:** some of the twelve names, each with a look (all different) and habits.
- **The key:** numbered questions, each asking whether one part has one value ("Is the tail fanned?"). **Yes** and **No** each lead to a later question or end in a name. A key for *g* creatures has *g* − 1 questions. Questions are numbered the way printed keys number them: question 1 first, then everything under its Yes branch, then everything under its No branch, so Yes at question *k* always leads to question *k* + 1 or to a name.
- **The table** (levels 3–4): one row for each of the guide's creatures, in alphabetical order, giving its call, time and food.
- **The sketches:** numbered from 1 in page order. Each shows one of the guide's creatures, and no creature is sketched twice. A sketch may hide some parts and may carry margin notes, each giving one of its creature's habits ("Hums.", "Out at dusk.", "Eats snails.").

**A name fits a sketch** when nothing the sketch shows contradicts it:

- at each question on the path from question 1 to that name, if the sketch shows the part the question asks about, the sketch's answer is the branch the path takes (a question about a hidden part rules nothing out);
- each margin note matches that name's row in the table.

The key says only what its questions ask. A name reached through "Is the tail fanned? No" has a tail that is curled or tufted, and the key does not say which. So a sketch with every part showing fits exactly one name, and a sketch with a hidden part may fit several.

**The answer** gives each sketch the name of the creature it shows. **A board is valid** when the answer is the only way to give every sketch a name that fits it with no name used twice, and when the *chain* below reaches it.

**The chain** is the solver, the hint order and the difficulty filter in one. Start with no sketch settled. Repeat:

1. Take the lowest-numbered unsettled sketch that fits exactly one name not yet settled, and settle it with that name (**one name left**).
2. If there is none and the guide has exactly as many creatures as the page has sketches, take the first name in alphabetical order that fits exactly one unsettled sketch, and settle that sketch (**one sketch left**).

The chain *solves* the board when it settles every sketch. When sketches and names are equal in number, a board with one answer is always solved by the chain (a pairing that can be completed in only one way always has a sketch with one name left or a name with one sketch left). At level 4 the guide has three more names than the page has sketches, step 2 does not apply, and the filter keeps only boards that step 1 alone solves.

## Levels and the generator

| Level | Guide | Sketches | Hidden parts | Margin notes | Table | Kept when |
| --- | --- | --- | --- | --- | --- | --- |
| 1 · *By the key* | 6 creatures, 5 questions | 6 | None | None | No | No path in the key is longer than 4 questions |
| 2 · *Unfinished sketches* | 9 creatures, 8 questions | 9 | 4 sketches hide one part each | None | No | The chain solves it; at least 3 sketches fit more than one name; no path longer than 5 |
| 3 · *Margin notes* | 9 creatures, 8 questions | 9 | Every sketch hides one or two parts | One on every sketch | Yes | The chain solves it; at least 3 sketches need the table (a note rules out a name the key left open); at least 3 sketches still fit more than one name after the key and the table together; no path longer than 5 |
| 4 · *Twelve in the guide* | 12 creatures, 11 questions | 9 | Every sketch hides one or two parts | One or two on every sketch | Yes | Step 1 of the chain solves it; the same two "at least 3" conditions; no path longer than 6 |

**The generator** draws a board from `ctx.rng` and redraws until the level's filter keeps it:

1. Draw the guide's creatures: names from the twelve, distinct looks from the 81, and (levels 3–4) each habit at random.
2. Build the key from the top. For the creatures still together, list every question (a part and a value) that sends at least one of them each way, pick one from the seed, and repeat on each side until every creature stands alone.
3. Choose which creatures are sketched and shuffle them onto the page.
4. Choose the hidden parts and the margin notes as the level's row says.

A prototype of this generator and its filters, written with this packet and not committed, kept these shares of 20,000 seeded draws: level 1, 18,561; level 2, 10,436; level 3, 9,278; level 4, 1,966. So the generator needs about ten draws at level 4 and two or fewer below it. Every draw with one answer was also solved by the chain, at level 4 too (5,765 of 5,765). These numbers show the generator is practical. They are not rule-test totals: the build's tests check the properties below on their own seeds.

**What each level asks.**
- **Level 1** teaches the procedure: read the part the question asks about, take the branch, and stop at a name. Six lookups and two stampings.
- **Level 2** makes the key leave names open. A sketch whose tail is behind the reeds cannot answer a tail question, so both branches stay open, and the name that another sketch has taken is no longer available.
- **Level 3** brings the second document in. The key leaves Quorl and Plish; the note says the creature hums; the table says Plish clicks.
- **Level 4** weakens exclusion. Three of the guide's creatures did not come this season, so "the only name left over" stops being an argument, and each sketch has to be settled from its own evidence and the names already settled.

One board is a round at every level. Redisplay the same board, names, stamps, chosen sketch and open page through resize and rotation.

## Naming, stamping, feedback and credit

- **Choosing a sketch.** Tap a sketch on the Sketches page, or step with the arrows on the chosen-sketch strip. The chosen sketch stays in view on every page of the guide, with its hidden-part tags, notes and name plate.
- **Reading the key.** Tapping a question speaks it. Tapping its **Yes** or **No** lights the question that branch leads to and scrolls it into view: a finger on the page, nothing more. It checks nothing, and the game never answers a question for the player.
- **Giving a name.** Tap a name where a branch of the key ends, or at the head of a table row, to give it to the chosen sketch. A name can sit on only one sketch: giving a name that sits on another unstamped sketch moves it, and that sketch's plate goes blank. Tapping the chosen sketch's own name plate lifts its name off. In the guide, a name in use shows the number of the sketch it sits on.
- **Free moves.** Choosing, reading, following branches, giving, moving and lifting names and re-hearing a question are always free, and nothing is refused.
- **Stamping.** After every naming, count the unstamped sketches that carry their right names. At three, the warden stamps those three, one at a time on pentatonic notes; their plates lock and their names grey out in the guide. Because a naming changes at most one sketch from wrong to right, exactly three are stamped each time, and six or nine sketches go in two or three stampings. Stamps say nothing about the other names on the page.
- **A full page that is wrong.** When every unstamped sketch carries a name and no stamping follows, the page is a worked answer that does not hold. Play the gentle boing. The explanation takes the lowest-numbered unstamped sketch whose name does not fit it, and says what on the page rules the name out: "Sketch 4 is named Quorl. The key reaches Quorl through a fanned tail. This tail is curled." or "Sketch 6 is named Plish. The table says Plish clicks. The note says this one hums." Such a sketch always exists, because only the answer gives every sketch a fitting name. The explanation does not say what the right name is. Count **one miss per distinct full wrong page** within a round; reaching the same page again replays the explanation, free.
- **Why a miss counts here.** A full page checks a worked answer: every sketch, the key and the table are on screen and settle every name before the last plate is filled. It is the same step as Check in Picture Logic or Cross in Truth Bridge. A page with a blank plate is never judged, so trying a name and looking again costs nothing, and lifting one name off before changing two keeps a revision from being judged halfway.
- **The second counted miss** gives one assisted hint, and **Help** asks for one at any time. The hint walks the chain and stops at the first step whose sketch does not carry its right name. It chooses that sketch, lights the questions on the right name's path (and its table row at levels 3–4), and says the working:
  - one name left: "Sketch 7 shows a fanned tail and spots, and its head is smudged. The key leaves Quorl and Plish. Plish is sketch 2. Name sketch 7 Quorl."
  - one name left, by a note: "Sketch 3: the key leaves Mollin and Yarrel. The note says it eats snails. The table gives Yarrel berries. Name sketch 3 Mollin."
  - one sketch left: "Only sketch 5 can be Tibbet. Every other open sketch shows something the key rules out for Tibbet. Name sketch 5 Tibbet."

  The player places the name. Repeating the current hint with no change replays it, free. Count each new hint once.
- **Hints always lead somewhere.** Following a hint puts one more right name on its sketch and never takes a right name off: a name it moves was on a wrong sketch. The rule test walks sampled wrong pages of sampled boards at every level and checks that following hints reaches the answer in at most as many hints as the page has sketches.
- **On the last stamping** the sketches colour in one by one, the hidden parts come into view (the reeds part, the creature steps out of the water), and the game finishes once through the normal shell with the round's misses and hints.

## Play and presentation

- **Scaffold and helpers.** Use the [new-game scaffold](../NEW-GAME.md) and the existing `onTap`, coach and round helpers. Check the [reuse map](../DESIGN.md#reuse-map) for a scrolling panel before writing one.
- **Upright phone first.** At 390 × 625 with captions and the active guide, set out the following, top to bottom:
  - the chosen-sketch strip: the sketch drawn large with its tags, its number, its notes, its name plate, and the two arrows;
  - the page tabs: **Sketches**, **Key** and (levels 3–4) **Table**, with **Help** at the end of the row;
  - the open page, filling the rest.
- **The Sketches page** is a grid three across (two rows at level 1, three otherwise) of small sketches, each with its number, its name plate and its stamp. It does not scroll.
- **The Key page** is one row for each question: its number, the question in words with the part's icon, and its Yes and No ends, each a tap target showing a question number or a name. With eight or eleven rows it scrolls inside its panel; the grown-up band allows a board that cannot fit to scroll.
- **The Table page** is one row for each creature: the name, then three cells with an icon and a word each. It scrolls the same way.
- **Targets.** Every tap target meets the grown-up minimum of 64 logical units, aiming for 100. A layout test checks the smallest target on each page at 390 wide and that the strip, tabs and at least three key rows fit above the caption at 390 × 625.
- **Landscape.** Put the Sketches page on the left, always open, and the strip, the Key and Table tabs and Help on the right.
- **Captions and the guide.** Reserve their space first.
- **Reading.** The questions, names and table words are printed, as befits a field guide for a grown-up. Every one of them speaks when tapped, and parts and habits carry icons, so the page never depends on print alone. Navigation to the game requires no reading.
- **Art.** Draw the creatures from the four parts with palette colours in Pixi `Graphics`, in a pencil-sketch style (outline and hatching) that colours in when a sketch is stamped. Every one of the 81 looks must read at the Sketches page's size: a unit test draws each look and checks that each part's three values produce different drawings, and the building session looks at a capture strip of all twelve part values and all four hidden forms. Draw the stamp, the reeds, the water, the smudge, the nine habit icons and the new hub icon (an open guide with a branching line ending at a small creature) the same way. Use existing confirmation sounds or pentatonic notes.

**Voice.** Keep the voice lines in `voice.ts`, and use the shell's Kokoro title and clip workflow. The parts, habits, names and sketch numbers are closed, so the spoken lines are a short finite list of whole lines with no slots:

- **Questions:** 12, one for each part and value ("Is the tail fanned?").
- **Names:** 12, each spoken alone when given to a sketch.
- **Habit words and notes:** 9 table cells ("Clicks.") and 9 notes ("Out at dusk.").
- **Fault lines:** 36 for the key (for each part, the value the key's path needs or bars and the different value the sketch shows: "The key reaches this name through a fanned tail. This tail is curled." and "The key reaches this name through a tail that is not fanned. This tail is fanned.") and 18 for the table (for each habit, the table's value and the note's: "The table says this one clicks. The note says it hums.").
- **Hint lines:** one for each kind of step ("Only one name still fits this sketch." "A note and the table settle this sketch." "Only this sketch can take this name.").

A miss or a hint speaks its fault or hint line while the sketch and the guide rows are lit, and the caption carries the whole working with the sketch number and the names. Say on the game's page that the caption is fuller than the speech. A unit test checks that every question, name, note, fault and hint a board can produce has a voice line. The instruction is `ctx.instruct`: "Name every sketch from the guide."

**How-to cards.**
- Level 1 shows one sketch keyed out: three questions light in turn down the Yes and No branches, and the name at the end goes onto the plate.
- Level 2 shows a sketch with its tail behind the reeds, a tail question whose two branches both stay lit, and one of the two names already sitting on another sketch.
- Level 3 shows a note ("Hums.") beside two open names and the table row that rules one out.
- Level 4 shows the guide's twelve names against nine sketches, with three names left unused at the end.

The ghost finger follows the chain on the seeded board: it chooses each sketch, opens the Key page and taps the right name.

**Co-play and off-screen.** In co-play, one person describes the chosen sketch aloud and the other reads the key and asks its questions; they swap after a stamping. Off-screen, write a yes-or-no key for five spoons, buttons or leaves from the garden, hand it to someone else with one of the five, and see whether your questions bring them to the right one.

**Grown-ups' wording.** Name what the game asks: "Follow a field guide's key to name nine sketched creatures." It makes no claim about reading ability or attention.

## Build batches

1. **`key-it-out 1`, levels 1–2.** This is the new game, the creature drawing, the key generator, naming, stamping in threes, the full-page miss and the chain hints.

   **Checks:** typecheck and unit tests, which cover:
   - the fit rule (a sketch with every part showing fits only its own name; a hidden part opens both branches);
   - the generator: over sampled seeds at each level, a kept board is found within 200 draws, has one answer, is solved by the chain and meets its level's row;
   - that the chain solves every sampled board with one answer at levels 1–2;
   - stamping exactly three at a time and never a wrong name;
   - that a full wrong page always has a sketch whose name does not fit, and miss counting per distinct full wrong page;
   - the hint walk;
   - the 81 looks drawing apart, and the layout test;
   - voice coverage;
   - registry, lands and paging.

   **Browser and build:** one filtered `keyitout` play at 390 × 625 with captions, reaching Lantern Lake through the normal grown-up route and its page. Finish level 1, then at level 2 fill the page wrong, fill it the same way again (no new miss), follow Help, rotate and finish with one sticker. Take one upright screenshot of the Key page with a chosen sketch and the capture strip of the part values, run `fingerdemo` at level 2, and build with the generated voice assets.
2. **`key-it-out 2`, levels 3–4.** This adds the habits, the margin notes, the Table page and the twelve-creature guide.

   **Checks:** typecheck and unit tests (the note fit rule, the generator and filters at levels 3–4, step 1 alone solving every kept level-4 board, the hint walk with note steps, voice coverage), one filtered play at level 4 with one full wrong page and one hint, one upright screenshot of the Table page, `fingerdemo` at level 4, and a build. The batch runs after batch 1.

Later proposals, not in these batches:
- a guide entry in prose ("the smaller of the two crested creatures") beside the key, for a harder second reading: [defined](key-it-out-prose-entry.md) 2026-12-10 and built 2026-12-11 as school level 6, *Read the entry*;
- a sketch that shows two creatures together, with a note about which stood where;
- the player writing a key for someone else to follow, from the off-screen activity.

## Level 5: Four sketches (school)

**Placement.** Use stable ID 5 as the sole school level in Lantern Lake, with the same game tile. Grown-up levels 1–4 keep their existing rules and pins. This is one page per round with one ordinary sticker after the second stamp. The learner follows a short branching document using the visible features to choose each branch. Grown-ups' wording for the school level is “Follow a yes-or-no key to name four sketched creatures.” Keep the input and feedback spoken as in the existing game.

**Board.** Use the seeded level-1 generator with four distinct looks, four distinct existing names, four shuffled sketches showing every part and no habits, notes or Table. Three questions are enough; every path has one to three questions. Each sketch has exactly one fitting name. For first play, an example board uses the following four looks, in part order head, coat, tail and feet.

| Name | Head | Coat | Tail | Feet |
| --- | --- | --- | --- | --- |
| Dabbin | crest | plain | fanned | webbed |
| Fennow | horns | spotted | fanned | clawed |
| Lurkin | ears | striped | curled | hoofed |
| Mollin | crest | spotted | tufted | clawed |

Ask about the fanned tail first. Yes goes to “Is the coat spotted?” (Yes Fennow, No Dabbin). No goes to “Is the tail curled?” (Yes Lurkin, No Mollin). The how-to demonstrates the route to Lurkin using existing spoken question and name clips. The preview is separate from the seeded round.

**Play.** Choose a sketch, open Key, listen to the question or use its drawing, then follow Yes or No. Each branch continues to a question or places the name on the chosen sketch. Keep the selected sketch and its tail, coat, head and feet visible while reading the key. Naming, moving and lifting names stays free until the last blank is filled. After naming, stamp and lock any two new correct names in sketch order. If a full open page produces no stamp, count one miss for that distinct assignment, explain the first visible feature that contradicts the name, and keep revision available. The second miss and Help use the existing hint path for the first unresolved sketch. A repeated wrong page or repeated hint without a change replays the explanation free. Reuse spoken questions, faults and names. Keep a separate worked note, and use the existing instruction “Name every sketch from the guide.”

**School layout.** Use a two-by-two Sketches page and three Key rows. Each sketch, tab, Help, arrow, name plate and question/branch target has at least 100 logical units in both dimensions. On upright phones, put the selected strip at the top, the 100-unit tab/Help row below it and the worked note above the page. With the page beginning at y=430, three 110-unit Key rows fit above the caption bubble at 390 × 625. Reserve the guide or caption space through the shell. On sideways phones, leave the two-by-two sketch grid visible beside the key; the sketch cells select directly, which replaces the arrows in that layout. Put the key panel and Help to the right of the caption bubble when it is present, with the panel starting at x=650 and ending at least 10 units before the edge. Even at the 1024-unit design width, the 364-unit panel can fit a 128-unit question and two 100-unit branches with room for gaps. Use the full game view when captions use a rail. Rotation preserves the key position, names, stamps and selected sketch. Use readable Yes/No text at the new school target sizes.

**Build checks.** Add school-only plan and target tests, including every permutation of the example board and sampled seeded keys. Check that a stamp locks two correct names only, replaying the same wrong page is free, and following hints always advances. Test the actual caption and chrome geometry, and the school's landing page and level range. Play the new level on an upright phone viewport with captions, rotate with a partial page, revise a scored wrong page, use Help, and finish with one sticker. Capture the Key page and run the level-5 ghost finger through both stamps. Reuse the original packet's source scope: the drawings and names are invented, and the Level 5 objective is following the questions in this guide.

## Source check

Nothing new was opened for this packet. The study's own sources stand as it recorded them: the *Return of the Obra Dinn* article was opened and gives the confirmation in threes, and the dichotomous-key lesson plan was read through a search summary only. That a pairing with only one completion always has a forced first step is a standard result on matchings, recalled and not opened; the prototype agreed with it on every draw, and the build's rule tests check it on their own seeds.

The parts, habits, names, filters, stamping rule and accounting are game rules. The creatures are invented, so no fact needs a source or a reviewer. Completing a round shows that the player followed this key on this page. It is not evidence about reading in general.
