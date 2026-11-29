# Picture talk: grown-ups' looking-at-pictures card (definition VA3)

*Defined 2026-11-29 · docs only · visual-art study slice **VA3** ([build slices](../deep-dives/subjects/visual-art.md#build-slices-in-order)).*

**Status:** built 2026-11-29 ([PR #2478](https://github.com/rjdunlap/neo/pull/2478)); [checks](../verification/2026-11-29-add-va3-picture-talk-card.md).

This packet adds one conversation card, **Picture talk**, to `TALK_CARDS` (`src/content/talk.ts`), shown in the existing **At home → Something to talk about** block on the grown-ups' page under the rules of the [talk-cards definition](talk-cards.md). It changes no rule of that block: the two-card cap, the order (most recent round first), the source line and the *under two* swap all stay as they are. The visual-art study proposed the card as "three questions for any picture" with "accept every answer that points at something" ([every audience](../deep-dives/subjects/visual-art.md#an-answer-for-every-audience), [recommendations](../deep-dives/subjects/RECOMMENDATIONS.md#visual-art-recommendations)). It is the island's first piece of the study's second gap, responding to art; [Gallery Walk](../deep-dives/subjects/visual-art.md#build-slices-in-order) (VA7) is the later game for it.

## Which game it belongs to

`TALK_CARDS` is keyed by game ID and a card shows only once its game has a saved round, so the card needs one built game. **Key: `'rainbow-fingers'`** ([Rainbow Fingers](../games/rainbow-fingers.md), Paint Pier, bands lap to school).

- Rainbow Fingers is where the child makes a picture, so the card's third paragraph ("a picture {name} painted") has something real to point at, and its source line reads "From Rainbow Fingers."
- **Not Little Loom**, the study's own built game: a woven cloth is a pattern, not a picture of something, and the first question ("What's going on in this picture?") would not fit it.
- **Not Pixel Pictures or Stamp Studio:** Pixel Pictures starts at preschool and copies a given picture; Stamp Studio is the nearer second choice (it lists the same bands), but its marks are preset stamp shapes, while freehand painting gives "How did you make this part?" a real answer: a swirl, a mix, a dab.
- Rainbow Fingers has no talk card today, so nothing is displaced. Because it lists lap and toddler, the card **must** carry an *under two* line (the table-shape test requires one).

## Where it sits beside Story talk

Thought Bubbles' **Story talk** card already asks "How do you know? Show me in the picture." at a picture book. The two cards are kept apart this way: Story talk is about a **story** (what a character wants or knows, who is telling it) and stays with picture books; Picture talk is about a **picture as a picture** (what is in it, what in it makes you say so, how it was made). Its examples are a painting on a wall, a postcard and a drawing on the fridge, and it names no book. If both games were played, both cards can show; they ask different questions.

## Card wording (`TALK_CARDS['rainbow-fingers']`)

Copied verbatim into `TALK_CARDS` during the build. Lengths are with `{name}` unfilled; every line was checked against the rules below on 2026-11-29 with a throwaway vitest file that was then deleted.

- **Title (12 characters, limit 40):** `Picture talk`
- **Paragraph 1 (165, limit 240):** `Pick a picture you can both see: a painting on a wall, a postcard, a drawing on the fridge. Look at it quietly together, then ask: "What's going on in this picture?"`
- **Paragraph 2 (159):** `Whatever {name} says, ask: "What do you see that makes you say that?" Then: "What more can we find?" Any answer that points at something in the picture counts.`
- **Paragraph 3 (108):** `Try it on a picture {name} painted, and add one more: "How did you make this part?" Say what you notice too.`
- ***Under two* (94):** `Hold up a picture where {name} can see it, point at one thing and name it: a dog, a blue boat.`
- **Source sentence (131; the panel puts "From Rainbow Fingers." before it):** `The three questions are borrowed from Visual Thinking Strategies, a way of talking about pictures in museums (Housen and Yenawine).`

**Wording check:** no brace after `{name}` is filled; nothing from `EVERY_BAND`, `DEFERRED_CLASSES`, `UNDER_3` (the card's game lists lap and toddler, so the under-three list applies to every line), the claim words (`learn`, `teach`, `helps`, `develop`, …) or the measuring words (`ready`, `able`, `yet`, `should`, …). Two near misses were changed while writing: "a big red sun" in the *under two* line ("sun" is a deferred class) became "a blue boat", and "a museum teaching method" in the source became "a way of talking about pictures in museums". The line uses no pronoun for the child.

### Sources, and what the card leaves out

- **The three questions** are the Visual Thinking Strategies questions as the study recorded them, from **search summaries only** (the Thinking Museum page and a Frick Pittsburgh guide; [anchors](../deep-dives/subjects/visual-art.md#anchors-and-evidence-limits)). No outcome study was opened, so the card says "borrowed from", quotes no one beyond the three questions, and claims no effect, the same footing as Story talk's dialogic-reading line. **Source check before the build merges:** no new source was opened for this definition; the building session rereads the three questions against the study's anchor row and changes nothing else.
- **"Any answer that points at something counts"** is the study's own rule, put in the grown-up's words. It is also why the card has no right answer and nothing to correct.
- **"How did you make this part?"** is the island's addition, not VTS: it answers the study's finding that noticing *how* a picture was made has no home yet (Core Arts VA:Re7.2.K "Describe what an image represents" and the England curriculum's "describing the differences and similarities" between makers, both opened by the study). It asks about her own picture only, because she knows the answer.
- **The *under two* line** is naming, not discussion: under two the study keeps visual art with materials and cause and effect, so the line is "point and name" with two ordinary things in a picture.
- **Left off:** named artists and styles (the study allows artists only in grown-up text from school age, and a card for every band is not that place); living and Indigenous traditions (needs review, as the study decided); a museum visit or anything to buy, print or cut; any question about whether a picture is good.

## The build (`src/content/talk.ts`, `src/content/talk.test.ts`)

- **Table.** Add the `'rainbow-fingers'` entry above with `title`, the three `lines`, `under2` and `source`. No `diagrams`. Nothing else in `talk.ts` changes; `GameModule`, `src/parent/panel.ts`, CSS and saves do not change.
- **Rule tests.** The existing table loop checks the new card (registered ID, lengths, under-two line present, every wording list including `UNDER_3`). Rename "holds all seven defined cards" to eight and add `'rainbow-fingers'` to its sorted list. Add one case: with a saved `rainbow-fingers` round, a `lap` profile gets the one *under two* line with the name filled and a `prek` profile gets the three paragraphs and a source containing "Visual Thinking Strategies".
- **Proof the tests bite.** During the build, put "a red sun" into the *under two* line and "This helps {name} look closely." in as a fourth paragraph, watch each fail, then restore.
- **Reread** the card beside Story talk once at phone width (390 logical pixels): the tests cannot tell whether the two sound alike or like homework.

## Check tier

Strings tier, as the talk-cards [build 2](talk-cards.md#check-tier) was: `npm run typecheck` and `npx vitest run src/content/talk.test.ts`. No build, browser, `world`, offline or game suite: the panel already renders a card with an *under two* line and a source (Maker Lane, Puppet Stage), and this adds strings only. Docs at closeout: this page's status line, the study's VA3 slice line and its recommendations row marked built, the study backlog row, and a verification entry.

Not established by any of this: whether a family reads the card, whether the questions start a conversation, or how a real phone shows it.

## Open decisions

None. The defaults follow [talk-cards.md](talk-cards.md) and the visual-art study's decisions of 2026-10-23.
