# Paper sprouts: a Sprout Shuffle talk card (definition G8)

*Defined 2026-11-29 · docs only · genetics study slice **G8**, its second half ([build slices](../deep-dives/subjects/genetics.md#build-slices-in-order)); the first half, Growing Conditions, is [built](growing-conditions.md).*

**Status:** built 2026-11-29 ([PR #2492](https://github.com/rjdunlap/neo/pull/2492)): the card is in `TALK_CARDS`, worded as below; the build reopened Build-a-Bird and kept the source line.

This packet adds one conversation card, **Paper sprouts**, to `TALK_CARDS` (`src/content/talk.ts`), shown in the existing **At home → Something to talk about** block on the grown-ups' page under the rules of the [talk-cards definition](talk-cards.md). It changes no rule of that block: the two-card cap, the order (most recent round first) and the source line stay as they are. The genetics study proposed Paper Sprouts as a later plain-HTML page tool in which "people draw possible toy offspring and explain their tile paths" ([candidates](../deep-dives/subjects/genetics.md#candidates-and-overlap-decisions)), and its decision 6 of 2026-10-23 held it until the screen game shipped, with no family or genetic data ([decisions](../deep-dives/subjects/genetics.md#decisions-for-the-developer)). Sprout Shuffle has shipped levels 1 to 8, so the card is defined here.

## Which game it belongs to

**Key: `'sprout-shuffle'`** ([Sprout Shuffle](../games/sprout-shuffle.md), Rainbow Meadow, bands school and grown-up). The card asks the grown-up and child to redo, on paper, the game's own action: one copy tile from each parent plant into a sprout, then every route.

- **Who sees it.** A `school` profile with at least one saved Sprout Shuffle round. A `grownup` profile never sees the block (the talk-cards rule), and a pre-K or younger profile never sees the game on its lands, so it never gets the card. Because the game lists neither lap nor toddler, the card has **no *under two* line**, and the study's pre-K observation-only variant is left out with it.
- **Not Critter Sort or Garden Grow**, the study's other owners: Critter Sort compares relatives that already exist and Garden Grow compares conditions, while drawing a *possible* sprout from two parents' copies is Sprout Shuffle's action alone.
- Sprout Shuffle has no talk card today, so nothing is displaced.

## Card wording (`TALK_CARDS['sprout-shuffle']`)

Copied verbatim into `TALK_CARDS` during the build. Lengths are with `{name}` unfilled; every string was checked against the talk-card rules (lengths, `EVERY_BAND`, `DEFERRED_CLASSES`, the no-claim words and the measuring words, whole-word and plural-aware as `wordPattern` matches them) on 2026-11-29 with a throwaway script that was then deleted.

- **Title (13 characters, limit 40):** `Paper sprouts`
- **Paragraph 1 (169, limit 240):** `On a big sheet of paper, draw two of the game's plants, each with two copy tiles under it, each a spot or a plain circle. Ask {name}: "Which copy could each plant give?"`
- **Paragraph 2 (164):** `Draw a sprout between them with one copy from each plant, then ask: "Could it grow another way?" Draw that one too, and trace with a finger the path each copy took.`
- **Paragraph 3 (148):** `Line the sprouts up and ask: "Is spotted a could-be or an always?" A spotted sprout and a plain one are just different; neither is the better plant.`
- **Paragraph 4 (130):** `The plants and their copies are the game's own made-up ones, so keep the drawings to plants on paper, not to people in the family.`
- **Source sentence (156; the panel puts "From Sprout Shuffle." before it):** `Showing which parent each copy came from is borrowed from Build-a-Bird, a paper activity from the Genetic Science Learning Center at the University of Utah.`

How each line follows the game and the study:

- **Paragraphs 1 and 2** are Sprout Shuffle levels 1 and 2 on paper: two parents with two copy tiles each, one tile from each into a sprout, then the other routes. "Copy tile" and "spot or plain" are the game's own words (its page and voice lines), so a child who has played hears the same names.
- **Paragraph 3** is level 3's claim, "Spotted sometimes. Plain can grow too." against "Always spotted.", asked as a question, and the study's own deeper decision for this page tool: "explain why different does not mean worse".
- **Paragraph 4** is the study's boundary in the grown-up's hands: the game's model is an invented two-copy rule for invented plants, and the card names no human trait, pedigree, ancestry or health idea and asks for no family information (decision 6). It is worded as where the drawing stays, not as a claim about how real inheritance works.
- **Only paper and something to draw with.** Large drawn panels, as the study asked, not loose tiles or tokens; nothing to cut, print, buy or download.

## Source check (decision 1 of 2026-10-23)

Decision 1 replaced an outside reviewer with a building-session check against reputable sources. The card makes no factual claim about real genetics: it describes the game's own made-up plants and says so. Its one borrowing is showing which parent each copy in an offspring came from, which the study took from **Build-a-Bird: The Pigeon Gene Shuffle**, a four-page learner activity of the University of Utah's Genetic Science Learning Center, opened by the study on 2026-10-16 ([physical equivalent](../deep-dives/subjects/genetics.md#similar-games-and-apps)). The study describes it as assembling a bird with a visible trace of each parent's contribution; the card borrows that trace only, as drawing, not its species, its traits table or its printable pieces, as the study required. **This definition did not reopen the activity;** the building session reopens it before copying the source line, as the talk-cards definition reopened NAMLE's questions, rewords the line if the activity does not match it, and if it can no longer be opened drops the source line (the card stands without one, as Maker Lane's and Puppet Stage's do) and says so in its verification entry.

The source names the centre, not its site's "Learn.Genetics" name, because the no-claim rule's whole-word "learn" matches "Learn.Genetics"; "Learning" does not match.

## Where it sits beside the other cards

It is the ninth card and the first with four paragraphs (the other eight have three; the rule allows four), and the second, after Ribbon Workshop's, that only a school profile sees. The nearest in kind is **Two table games** (Shell Rows): both turn a game's rule into something to do together with ordinary things. They do not overlap: Shell Rows plays a game to win, Paper sprouts draws every possibility and has no winner. **A question with no right answer** (Not Always) has no right answer by design; here paragraph 1 does have answers (either of a plant's copies), and the card says nothing about being right, so a wrong-looking drawing is just one more sprout to talk about.

## The build (`src/content/talk.ts`, `src/content/talk.test.ts`)

- **Table.** Add the `'sprout-shuffle'` entry above with `title`, the four `lines` and `source`. No `under2`, no `diagrams` (the ribbon-strip SVG is Ribbon Workshop's; a drawn key here would be an image the family copies rather than makes, and the study's point is that they draw). Nothing else in `talk.ts` changes; `GameModule`, `src/parent/panel.ts`, CSS and saves do not change.
- **Rule tests.** The existing table loop checks the new card (registered ID, title and line lengths, two to four lines, every wording list). Rename "holds all eight defined cards" to nine and add `'sprout-shuffle'` to its sorted list. Add one case: with a saved `sprout-shuffle` round, a `school` profile gets the card's four paragraphs with the name filled and a source containing "Build-a-Bird", and a `grownup` profile with the same round gets an empty list.
- **Proof the tests bite.** During the build, put "a sunny window" into paragraph 1 and "This teaches {name} genetics." in as a fifth paragraph, watch each fail (a deferred word; a fifth line and a claim word), then restore.
- **Reread** the card at phone width (390 logical pixels) beside Two table games, the other card a school profile is most likely to see with it: the tests cannot tell whether it sounds like homework.

## Check tier

Strings tier, as the talk-cards [build 2](talk-cards.md#check-tier) and [Picture talk](picture-talk.md#check-tier) were: `npm run typecheck` and `npx vitest run src/content/talk.test.ts`. No build, browser, `world`, offline or game suite: the panel already renders four-paragraph cards and source lines, and this adds strings only. Docs at closeout: this page's status line, the genetics study's G8 row and its recommendations row marked built, the study backlog row, and a verification entry.

Not established by any of this: whether a family reads the card, whether drawing sprouts starts a conversation, or how a real phone shows it.

## Left out

- **The pre-K observation-only variant** the study listed: Sprout Shuffle is not on a pre-K profile's lands, so the card could never show there. A looking-only variant would belong to Critter Sort's comparisons and needs its own wording.
- **An illustrated toy-model key** on the page (the study's "short illustrated key"): the game already shows the key, and an image adds rendering for no new conversation.
- **Hidden Sprouts and Patchwork Conservatory on paper** (levels 5 to 8): a covered parent or a two-trait brief is a puzzle to set, not a drawing to make together, and the card stays at the game's first three levels so it reads after any round.
- Anything about people, pets, families, ancestry, health or real traits; anything to print, cut, buy or download; any record of the card having been read or tried.

## Open decisions

None. The defaults follow [talk-cards.md](talk-cards.md) and the genetics study's decisions of 2026-10-23; decision 6's "worth making" is answered by the study's own page-tool row and the shipped game, and the card adds no new kind of content.
