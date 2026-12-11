# Key It Out, level 6: Read the entry (definition)

**Status:** defined 2026-12-10 (READY line 4920, docs only, branch `claude/define-key-it-out-prose-entry`, [PR #3151](https://github.com/rjdunlap/neo/pull/3151)) from the [Key It Out definition](key-it-out.md#build-batches)'s later proposal "a guide entry in prose ('the smaller of the two crested creatures') beside the key, for a harder second reading". **Built 2026-12-11** on `claude/nightly-key-it-out-6-read-entry` ([game page](../games/key-it-out.md)); one deviation: the 26 voice lines use their own prefix `keyentry.*` (not `key.entry.*`) so their clips could come in a later voice pass; the voice pass of 2026-12-11 (PR #3168) rendered them as clips.

**Fun action and purpose:** the school form again: four sketches, a short key and two stampings. This time the key stops one question early. Its last branch opens a written entry for the two creatures that are still together: "Both have fanned tails. Dabbin: the one with a crest. Fennow: the other one." The player reads the entry against the chosen sketch and gives the name. The learning is a second kind of reading in the same document. A key puts the choice in a fork. An entry puts it in a sentence, and "the other one" has to be worked out from what the sentence says about its partner.

## Identity, band and placement

- **New level ID 6, `school` only.** `LEVELS` in `logic.ts` becomes `{ school: { min: 5, max: 6 }, grownup: { min: 1, max: 4 } }`. Two smooth rounds at 5 step up to 6, and two struggling rounds at 6 step back to 5. Levels 1–5 keep their rules, boards and pins, and no level is renumbered.
- **Plan:** level 5's plan with a new name and one flag: `{ level: 6, name: 'Read the entry', guide: 4, sketches: 4, hidden: 0, notes: [0, 0], longest: 3, open: 0, needTable: 0, stampAt: 2, school: true, entry: true }`. `Plan` gains an optional `entry?: true`.
- **`describeLevel(6)`:** "Read the entry: a short key ends in a written entry that tells the last two creatures apart".
- **Grown-ups' wording:** "Follow a yes-or-no key and a short written entry to name four sketched creatures."
- **Why not "the smaller of the two".** Size is not one of the four parts, and adding a part would change all 81 looks at every level. So the entry compares the two creatures by a part the sketch shows, and "the smaller one" becomes "the one with a crest".

## The entry

**Where it comes from.** A key for four creatures has three questions. The last question in print order always ends in two names, because nothing is printed after it. At level 6 that question is printed as an entry rather than as a key row. The board model does not change: the entry *is* that question. Its part and value give "the one with …", its Yes name is that one, and its No name is "the other one". The key's printed rows are questions 1 and 2. The branch that led to question 3 ends in **Entry** (an open-book drawing and the word), not in a number.

**What it says.** Three lines, printed and spoken:

1. **The lead:** "Both have fanned tails." The lead names one value the two creatures share. It is the first part in part order (head, coat, tail, feet), other than the entry's own part, on which they share a value.
2. **The one:** "Dabbin: the one with a crest." This is the entry question's Yes name and its part and value.
3. **The other:** "Fennow: the other one." This is its No name.

**Kept when** the level-5 filter keeps the board (one answer, and the chain solves it), and in addition:

- **The entry asks something new:** its part is not asked by any question on its path. So the entry sends the reader to a part of the sketch the key has not used.
- **The lead exists:** the two names share a value on some part other than the entry's.

An uncommitted prototype drew 20,000 seeded level-5 boards with the current generator. All 20,000 were kept by level 5's filter, and in every one the last printed question ended in two names. The entry asked a new part on 15,466 of them and the lead existed on 18,494; both held on 14,418. So level 6 needs about 1.4 draws per board, far inside the rule tests' 200-draw limit. The path to the entry was one question long on 7,682 boards and two on 12,318. These numbers show the filter is practical. They are not rule-test totals.

## How an entry is checked against the sketches

The fit rule is unchanged, because the entry is the key's last question. A sketch fits "the one with a crest" when it shows a crest. It fits "the other one" when it shows no crest. Every part shows at level 6, so each sketch still fits exactly one name.

The lead is a fact true of both names below the entry. It never rules a name in or out, and the fit rule never reads it. A sketch that reaches the entry has passed the key's questions, so it agrees with the lead whenever the lead's part was asked on the path. When the lead's part was not asked, the lead is still true of both names. A sketch that disagrees with it already fits neither name, and the key's own question has ruled it out higher up. Keep every part showing at level 6 so this holds; hidden parts are not part of this level.

## Naming, stamping, feedback and credit

Everything is as at level 5: choosing, reading, following branches, giving, moving and lifting names are free; two right names at once are stamped together; a full page that does not stamp is judged, with one miss per distinct full wrong page; the second miss and Help give the chain's hint.

- **A wrong name, explained.** `why` already returns the first step on the name's path that the sketch contradicts. When that step is the entry, the scene opens the entry, lights the named creature's line, and chooses the sketch. The speech is the existing key fault clip for that part and value ("The key reaches this name through a crest. This one has horns." for "the one"; "The key reaches this name through no crest. This one has a crest." for "the other"). The entry finishes the key's path, so the clip stays true. The worked note under the tabs carries the entry's own words: "Sketch 3 is named Dabbin. The entry says Dabbin is the one with a crest. This one has horns." or "Sketch 1 is named Fennow. The entry says Fennow is the other one, so it has no crest. This one has a crest." No new fault lines are needed.
- **A hint that ends at the entry** lights the key's rows on the path, opens the entry and lights the right name's line. The speech is the existing "Only one name still fits this sketch." The note reads, for example: "Sketch 2 shows a fanned tail and horns. The key leads to the entry for Dabbin and Fennow. The entry says Dabbin is the one with a crest. Name sketch 2 Fennow."

## Play and presentation

- **The entry view.** Tapping **Entry** at the end of a branch turns the Key page to the entry: three 110-unit rows in the place of the key's three. The lead row has a 100-unit back arrow at its left that returns to the key. Each of the other two rows has a 100-unit name end at its left, like a key branch end, and the words beside it. Tapping the name gives it to the chosen sketch and speaks the name, as a key branch end does. Tapping the words speaks the line. Choosing another sketch, or tapping the Key tab, returns to the key. The tabs stay **Sketches**, **Key** and **Help**. A name already on a sketch shows that sketch's number, as it does in the key.
- **Fit.** The upright school layout already fits three 110-unit rows above the caption bubble at 390 × 625 with the page starting at y = 430. The entry view uses the same three rows, so nothing scrolls. The `school` band allows no scrolling, and none is needed.
- **Sideways.** The entry view fills the same 364-unit key panel from x = 650. A row has a 100-unit name end and about 244 units for its words, which wrap to two lines inside the 110-unit row when needed. Where the panel is too narrow for words (the 1024-unit tablet width), a row shows the name end and the part's drawing only. The lead row shows the shared part's drawing and the entry part's drawing. Tapping still speaks the line, as a question row does now.
- **Rotation** keeps the board, the names, the stamps, the chosen sketch and whether the entry is open.
- **Art.** The open-book drawing for the Entry branch end is drawn in Pixi `Graphics` with palette colours, like the existing part drawings.

## Voice

Every line is closed, with no slots, in `voice.ts`. A row with a name speaks two clips in turn, the name clip and then the words, as the margin notes already speak one after another.

- **Leads:** 12, `keyentry.both.<part>.<value>`: "Both have crests." "Both have horns." "Both have long ears." "Both have plain coats." "Both have spots." "Both have stripes." "Both have fanned tails." "Both have curled tails." "Both have tufted tails." "Both have webbed feet." "Both have claws." "Both have hooves."
- **The one:** 12, `keyentry.one.<part>.<value>`: "The one with a crest." through "The one with hooves.", using the game's existing shown words for each part value.
- **The other:** 1, `keyentry.other`: "The other one."
- **The branch end:** 1, `keyentry.open`: "Read the entry."

That is 26 new lines. Fault and hint speech reuse existing clips. Render the clips in a voice pass after the build, as level 5's were; device speech is the fallback until then. `voice.test.ts` extends its coverage check to every lead and "one" line a kept level-6 board can produce.

## How-to card, ghost finger, co-play

- **Example board.** Use level 5's four looks: Dabbin (crest, plain, fanned, webbed), Fennow (horns, spotted, fanned, clawed), Lurkin (long ears, striped, curled, hoofed), Mollin (crest, spotted, tufted, clawed). The key asks "Is the coat striped?" (Yes: Lurkin), then "Is the tail fanned?" (No: Mollin; Yes: the entry). The entry's part is the head, which the path did not ask. Its lead is the first shared part other than the head: "Both have fanned tails." Its lines are "Dabbin: the one with a crest." and "Fennow: the other one." Add it as `exampleBoard` for level 6 (or a level argument to the existing one), checked in every page order by the rule tests like level 5's.
- **How-to line:** a sketch with horns and a fanned tail, the key's two answers lit, the entry opening, "the other one" lit, and Fennow going onto the plate.
- **Ghost finger:** as at level 5 it plays the round's own seeded board, and it taps **Entry** and then the name for the two sketches that end there.
- **Co-play:** one person reads the entry aloud and the other points to the sketch it fits. **Off-screen:** describe one of two similar spoons or leaves in a sentence ("the one with the chip on its handle") and see whether someone else can pick it.

## Build slice

One slice, a new level on an existing interaction with one new view of the Key page.

- **Rules (`logic.ts`):** the plan, `LEVELS`, `describeLevel`, the two extra keep conditions under `plan.entry`, an `entryOf(board)` helper returning the entry question, its two names and its lead, and the level-6 example board.
- **Tests:** in `school.test.ts`, the school range becomes 5–6 and grown-up stays 1–4. In the rule tests, over sampled seeds: a kept level-6 board is found within 200 draws, has one answer, and is solved by the chain; the entry is the last question and ends in two names; its part is not on its path; its lead is shared by both names and is not the entry's part; levels 1–5 boards are unchanged for the same seeds. In the layout tests: the entry view's rows and targets at 390 × 625 with captions, sideways at a phone width, and at 1024, every target at least 100 units. In `voice.test.ts`: every line a level-6 board can speak exists.
- **Scene:** the entry view, the Entry branch end, faults and hints that open it, rotation, and the how-to line and ghost finger.
- **Browser:** one filtered `keyitout5` play at level 6 on an upright phone viewport with captions: fill the page wrong at the entry once, revise it, use Help, rotate with the entry open, and finish with one sticker. One upright screenshot of the entry view and `fingerdemo` at level 6. `npm run build` only if shared files or assets change.
- **Docs:** the game page's design notes below the generated block, `npm run game-docs`, a verification entry and its coverage row.

## Source check

Nothing new was opened. The game rules, words and filters are this project's own; the creatures are invented, so no fact needs a source or a reviewer. The prototype numbers come from running the current `logic.ts` generator on seeds 1–20,000 and were not committed. Completing a round shows that the player read this key and this entry on this page. It is not evidence about reading in general.
