# Paper Sorter: an Example Express talk card (definition D8)

*Defined 2026-12-03 · docs only · data and AI literacy study slice **D8** ([build slices](../deep-dives/subjects/data-ai-literacy.md#build-slices-in-order)).*

**Status:** claimed on `agy/paper-sorter`; defined and queued in [Next ten](../ready/next/).

This packet adds one conversation card, **Paper sorter**, to `TALK_CARDS` (`src/content/talk.ts`), shown in the existing **At home → Something to talk about** block on the grown-ups' page under the rules of the [talk-cards definition](talk-cards.md). It changes no rule of that block: the two-card cap, the order (most recent round first) and the source line stay as they are. The study proposed Paper Sorter as a "plain-HTML original family card" in which a family swaps curator, operator and tester roles with drawn parcels and two labels, compares a written rule with one read from examples, and adds an optional discussion of who chose the labels, who is missing and when a person checks ([audiences](../deep-dives/subjects/data-ai-literacy.md#an-answer-for-every-audience), [candidates](../deep-dives/subjects/data-ai-literacy.md#candidates-and-overlap-decisions)). Its decision of 2026-10-23 gave it "a plain-HTML printable card on the grown-ups' page after its digital definition"; Example Express has shipped levels 1–5, so the card is defined here.

## Which game it belongs to

**Key: `'example-express'`** ([Example Express](../games/example-express.md), Tinker Lab, bands school and grown-up). The card redoes, on paper, the game's own action: label a few example parcels to the tree or the house, let a sorter pick one feature from them, then send a fresh parcel and add an example when it goes somewhere surprising.

- **Who sees it.** A `school` profile with at least one saved Example Express round. A `grownup` profile never sees the block (the talk-cards rule), and a pre-K or younger profile never sees the game on its lands, so it never gets the card. The game lists neither lap nor toddler, so the card has **no *under two* line**.
- **Not Critter Sort or Sample Safari**, the study's other owners: Critter Sort's *Which Example?* (level 16, defined) picks a telling critter against two pictured rules, and Sample Safari chooses where to look; supplying labelled examples to a sorter that fits its own rule is Example Express's action alone.
- Example Express has no talk card today, so nothing is displaced.

## Card wording (`TALK_CARDS['example-express']`)

Copied verbatim into `TALK_CARDS` during the build. Lengths are with `{name}` unfilled; every string was checked against the talk-card rules (lengths, `EVERY_BAND`, `DEFERRED_CLASSES`, the claim words and the measuring words, whole-word and plural-aware as `wordPattern` matches them) on 2026-12-03 with a throwaway script that was then deleted.

- **Title (12 characters, limit 40):** `Paper sorter`
- **Paragraph 1 (188, limit 240):** `On paper, draw eight parcels like the game's: each a circle or a square, coloured blue or yellow, with a leaf or a star on it. Draw a tree at one end of the table and a house at the other.`
- **Paragraph 2 (193):** `Let {name} choose first: put two or three parcels by the tree or by the house as examples. You are the sorter: look only at those examples, pick one thing they share and say your rule out loud.`
- **Paragraph 3 (188):** `Then {name} slides in a new parcel and asks: "Where does it go?" If it lands somewhere surprising, ask "Which example made you think that?" and add one more. Swap, so {name} is the sorter.`
- **Paragraph 4 (158):** `Afterwards, wonder together: "Who chose where each parcel goes? Which parcel did nobody show? When would you want a person to check before trusting a sorter?"`
- **Source sentence (154; the panel puts "From Example Express." before it):** `Following a rule on paper is borrowed from The Intelligent Piece of Paper, an activity by Paul Curzon and Peter McOwan of Queen Mary University of London.`

How each line follows the game and the study:

- **Paragraph 1** is the game's authored universe: eight parcels from shape {circle, square} × color {blue, yellow} × stamp {leaf, star}, and its two docks, the tree and the house. "Parcel", "tree" and "house" are the game's own words, so a child who has played hears the same names. Large drawings on a sheet, as the study asked; nothing small or loose.
- **Paragraph 2** is the study's three roles folded for two people: the child is the **curator** (chooses and labels examples) and the grown-up is the **operator** (follows only the examples and states a single-feature rule, the game's six-rule stump said aloud). Saying the rule out loud is the study's "compare a human-written rule with a rule inferred from examples": the sorter's spoken rule is visible, and the chooser can hear whether it is the one they meant.
- **Paragraph 3** is the **tester** role and the game's level 2 repair: a fresh parcel, a surprising route, one more example. "Which example made you think that?" is the game's double-arrow mark as a question. Swapping puts the child in the sorter's seat, as the study's "swap each trial".
- **Paragraph 4** is the study's separate optional discussion card, kept as the card's last paragraph because a game has one card: who chose the labels, who is missing (here, which parcel nobody showed), and when a person checks. It stays about parcels on the table; the card names no people, faces, voices or real-world system.
- **Only paper and something to draw with.** Nothing to cut, print, buy or download.

## "Printable"

The decision of 2026-10-23 said "printable card". This definition reads that as the plain-HTML card on the grown-ups' page that a browser can print as it is, not as a separate print page or a sheet of ready-made parcels: the talk-cards block already is plain HTML, and the study's point is that the family draws the parcels. A drawn parcel sheet or a print stylesheet would be a separate slice and is [left out](#left-out).

## Source check (decision S1 of 2026-10-23)

S1 replaced an outside reviewer with a building-session check against reputable sources. The card makes no claim about how real AI systems work; it describes a paper game with the island's own parcels. Its one borrowing is a person carrying out a rule on paper, which the study took from **The Intelligent Piece of Paper** (CS4FN, hosted by CS Unplugged), opened by the study ([similar games](../deep-dives/subjects/data-ai-literacy.md#similar-games-tools-and-unplugged-play)). **Reopened for this definition on 2026-12-03:** the CS Unplugged community-activities page credits it "Contributed by: Paul Curzon", and the Royal Institution's copy says it was "created by Peter McOwan and Paul Curzon of Queen Mary University of London"; in it a person plays noughts and crosses by following the paper's if-then instructions ("Move 1: Go in a corner."). The card borrows only that a person follows a rule on paper. As the study said, the original is a fixed procedure, not a sorter fitted from examples, so the card's examples-then-rule step is our own adaptation and the source sentence says "borrowed", not "from". The discussion questions on those pages were not visible, so the card does not attribute paragraph 4 to them. The building session reopens one of the two pages before copying the source line and drops the line if neither opens (the card stands without one, as Maker Lane's and Orchard Rows' do).

## Where it sits beside the other cards

It is the eleventh card and the second with four paragraphs (after Paper sprouts), and the third that only a school profile sees. The nearest in kind are **Paper sprouts** (Sprout Shuffle) and **Two table games** (Shell Rows): all three turn a game's rule into something to do together on the table. They do not overlap: Paper sprouts draws every possibility of a fixed rule, Shell Rows plays to win, and Paper sorter makes a rule out of examples and breaks it with a new one. Like Paper sprouts it has no winner, and nothing in it says a rule is right; a surprising parcel is the next thing to talk about.

## The build (`src/content/talk.ts`, `src/content/talk.test.ts`)

- **Table.** Add the `'example-express'` entry above with `title`, the four `lines` and `source`. No `under2`, no `diagrams`. Nothing else in `talk.ts` changes; `GameModule`, `src/parent/panel.ts`, CSS and saves do not change.
- **Rule tests.** The existing table loop checks the new card. Rename "holds all ten defined cards" to eleven and add `'example-express'` to its sorted list. Add one case: with a saved `example-express` round, a `school` profile gets the card's four paragraphs with the name filled (no `{name}` left) and a source containing "Intelligent Piece of Paper", and a `grownup` profile with the same round gets an empty list.
- **Proof the tests bite.** During the build, put "a cardboard box of rice" into paragraph 1 and "This teaches {name} how AI works." in as a fifth paragraph, watch each fail (a deferred word; a fifth line and a claim word), then restore.
- **Reread** the card at phone width (390 logical pixels) beside Paper sprouts, the other four-paragraph card a school profile may see with it: the tests cannot tell whether it sounds like homework.

## Check tier

Strings tier, as [Paper sprouts](paper-sprouts.md#check-tier) was: `npm run typecheck` and `npx vitest run src/content/talk.test.ts`. No build, browser, `world`, offline or game suite. Docs at closeout: this page's status line, the study's D8 row and its recommendations row marked built, the study backlog row, and a verification entry.

Not established by any of this: whether a family reads the card, whether swapping roles starts a conversation, or how a real phone shows it.

## Left out

- **A drawn parcel sheet or print page** (see ["Printable"](#printable)), and anything to cut, print, buy or download.
- **A three-person version** with a separate tester: the card folds the tester into the chooser for two people; a third player can take the new parcel without the card saying so.
- **Sorter Inspector on paper** (two tied rules, one telling test): a puzzle to set, not a game to make together; the card stays at levels 1–3.
- Anything about people, faces, voices, real apps or real AI systems, fairness verdicts, or claims about what the card teaches; any record of the card having been read or tried.

## Open decisions

None. The defaults follow [talk-cards.md](talk-cards.md) and the study's decisions of 2026-10-23; "printable" is read as above, and a print page can be asked for later as its own slice.
