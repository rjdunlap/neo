# Look It Up, level 7: Write a guide page (definition)

**Status: defined 2026-11-30; built 2026-11-30 in PR #2571 ([as built](../games/look-it-up.md)).** Slice WC5 of the [writing-composition study](../deep-dives/subjects/writing-composition.md#build-slices-in-order) ([candidates row](../deep-dives/subjects/writing-composition.md#candidates-and-fit)), placed in Look It Up, whose levels 1–6 are built ([1–3](look-it-up.md), [4–6](look-it-up-4-6.md)). It keeps the game's fact table, art, book, row icons, drag-or-tap moves, speech pattern and `VisitTally` accounting unless this page says otherwise. **No new fact is added and no new sentence is printed:** every line on a card is a sentence of the sourced [fact table](look-it-up.md#the-fact-table-logicts), verbatim.

**Fun action and purpose.** The guide turns around: she stops reading pages and makes one. A younger friend, Duckling, wants to take an animal a snack, but cannot find it on her own. Duckling's little guide has a blank page with that animal's name at the top and two headed lines, *Where* and *Eats*. She chooses sentence cards for the two lines and taps **Give**; Duckling reads the page, walks to the place its *Where* line names, and brings the food its *Eats* line names. A line that is not about the page's animal sends Duckling the wrong way; a line that is missing or true but no help makes Duckling ask. The learning is informative writing for a reader who must use it: name the topic and give facts about it (CCSS W.K.2, W.1.2), choose the facts that reader needs, and revise when the reader asks (W.K.5). Cards are read aloud on touch, so a smooth round is not evidence of independent reading or writing.

## Identity and overlap

Rechecked 2026-11-30 against the catalog and `git log origin/main`. Look It Up 1–6 read a page someone else wrote; level 7 is the only place she decides what a page says. Level 6 *Two pages together* matches a word across two pages she reads; here she judges which lines belong on one page, for one topic, for a reader's purpose. Read & Do 7 *Make the sign* ([definition](read-do-make-the-sign.md), WC3) builds one sentence word by word for a reader who acts on its exact words; here the sentences are already whole and the choice is which facts, under which heading. Story Weaver (WC1) composes a story, not information. Notice Board weighs what a poster leaves out but never writes one. The action stays Look It Up's (the guide, its rows, the visitor's need), so this is a level, not a new game.

## Bands and ladder

`BandLevels`: `school: { min: 3, max: 7 }`, appended above 6 without renumbering, so saves and pins stay valid. No `order`. Toddler, preschool and pre-K are unchanged.

| Level | `mode` | Name (`describeLevel`) | A round |
| --- | --- | --- | --- |
| 7 Write a guide page | `write` | "Write a guide page: choose the true lines a younger friend needs" | Three pages, one animal each |

## The page, the cards and the friend

**The page.** The book shows Duckling's page instead of the guide: the title band prints the page animal's `title` (no page number; it is not the guide), then two 100-unit **slots** with the existing row icons, *Where* above *Eats*. An empty slot is a dotted outline. There is no *Baby* slot and no Contents button at this level (the cards carry the facts; see [open decision 2](#open-decisions)).

**The tray: five sentence cards**, seeded order, each printed in the 26-unit caption style (never below 24, at most two lines) with no row icon, so the heading has to be matched by reading:

1. the page animal's *Where* sentence (accepted in *Where*);
2. its *Eats* sentence (accepted in *Eats*);
3. its *Baby* sentence (true, but no help to Duckling);
4. one *Where* sentence of another animal from the page's untrue list below;
5. one *Eats* sentence of another animal from the page's untrue list.

**The one accepted page** is the animal's own *Where* line in *Where* and its own *Eats* line in *Eats*. Both are computed from the fact table (`factOf(animal, row).line`), so the table and the level cannot disagree.

**Moves.** Drag a card onto a slot, or tap a card (it lifts and reads; free) and then tap a slot. A card dropped on a full slot swaps with the one there, which returns to the tray. Tapping a placed line reads it; dragging it off the page, or tapping the tray's empty spot it came from, sends it home. Every placement, swap, removal and reading is free.

**Give** is a 110-unit button under the page (a small hand holding the page). Duckling (the duck's existing art at level 5's baby scale; the duck is never a page animal, below) takes the page, then reads the *Where* slot and the *Eats* slot in that order, stopping at the first slot that does not lead to a snack:

| What the slot holds | What Duckling does | Counted |
| --- | --- | --- |
| The accepted line | *Where:* walks to that line's place picture, where the animal waits and waves. *Eats:* fetches that line's food picture and gives it; the animal munches and Duckling hops | Right |
| Nothing | Stops and asks: "Your page doesn't say where to find {title}." / "…what {title} eats." | Free |
| The page animal's other line (its *Baby* line, or its *Eats* line in *Where* and the reverse) | "That's true about the {kind}! But it doesn't say where to find it." / "…what it eats." | Free |
| Another animal's line | Follows it. A *Where* line: walks to its place picture; the page animal is not there ("{Title} isn't at the {word}. That line is about {the line's animal}."). An *Eats* line: brings its food; the page animal shakes its head ("{Title} doesn't want the {word}. That line is about {the line's animal}."). A line of the other row in the wrong slot: Duckling tilts its head and the pet says "That line is about {the line's animal}, not the {kind}." | One miss per distinct card, the first time it is read |

Duckling then walks back, the page returns with her cards where she left them, and she revises. The scene's places and foods are the existing `pictureArt` pictures; no new picture or animal art.

## Truth rules: which lines may be offered as untrue

An untrue card must be untrue **in life** for the page animal, not only absent from its page, as at levels 5–6. A sentence is offered only when the page animal does none of the things it names. Hand-judged rows are marked *(recalled)* where no opened source in the table settles them; every exclusion leans toward leaving a line out.

**Page animals: cow, rabbit, frog and African penguin.** Pig, duck and brown bear are never page animals: each eats something on every other animal's *Eats* line (pigs eat plants, roots, grasses and insects, per the Erie Zoo and Minnesota Zoo sources in the table; mallards take seeds, water plants, insects and at times grass and small fish; brown bears eat grass, roots and fish, per the NPS sources), so they would have fewer than one honest untrue *Eats* card. Their sentences may still appear as untrue cards on other pages.

| Page | Untrue *Eats* (offered) | Never offered, and why | Untrue *Where* (offered) | Never offered, and why |
| --- | --- | --- | --- | --- |
| **Cow** | Frog (slugs, snails, bugs); African penguin (fish in the sea) | Rabbit and brown bear: say grass. Pig: plants and roots. Duck: cattle eat grain seeds *(recalled)* | Rabbit (burrow); Brown bear (den all winter); African penguin (rocky beach) | Duck: cattle drink at and wade into ponds *(recalled)*. Pig: cattle wallow in hot weather *(recalled)*. Frog: its line is about laying eggs; left out with the duck's pond so a *pond* never stands for "where cows are not" |
| **Rabbit** | Frog; African penguin | Cow and brown bear: grass. Pig: plants and roots. Duck: PTES lists cereal crops, so seeds are eaten | Brown bear (rabbits do not sleep all winter *(recalled)*); Frog (rabbits do not lay eggs); Pig (rolling in mud to keep cool) | Cow: rabbits live in grassy fields (the Wildlife Trusts' warrens). Duck: a warren may sit near water. African penguin: European rabbits live on coastal islands and dunes *(recalled)* |
| **Frog** | Cow or Rabbit (grass; at most one, they share the picture); African penguin (fish in the sea) | Pig: bugs. Duck: tadpoles graze water plants *(recalled)*, and the page is about frogs at every age. Brown bear: "sometimes fish", and some frogs eat small fish *(recalled)* | African penguin (a rocky sea beach; common frogs avoid salt water *(recalled)*) | Duck: ponds. Cow: common frogs live in grassland out of the breeding season (Froglife). Rabbit and brown bear: common frogs shelter in holes and overwinter in them *(recalled)*. Pig: frogs shelter in mud |
| **African penguin** | Cow or Rabbit (grass, at most one); Duck (seeds and water plants); Frog (slugs, snails, bugs); Pig (plants, roots, bugs) | Brown bear: "sometimes fish" | Cow (a grassy field); Brown bear (den all winter); Duck or Frog (pond; at most one, they share the picture) | Rabbit: African penguins nest in burrows (dug into guano and sand) *(recalled)*. Pig: no fit, and kept out for symmetry with the cow |

The frog page has a single untrue *Where* card, so every frog page offers it. This table lives in `logic.ts` as `WRITE: Record<WriteAnimal, { untrueEats: AnimalId[]; untrueWhere: AnimalId[]; never: Partial<Record<Row, AnimalId[]>> }>`, with a code comment per *recalled* reason.

**Rounds.** Three pages from the four page animals, three different animals (so a round leaves one out), each with its tray drawn by the seed from its offered lists. **Authored first round:** Cow (untrue *Eats* African penguin, untrue *Where* Rabbit), African penguin (untrue *Eats* Rabbit, untrue *Where* Brown bear), Frog (untrue *Eats* Cow, untrue *Where* African penguin).

**The ask** (`lookitup.write.ask`, slots on device speech): "Duckling wants to take {title} a snack. Make Duckling a page: where to find {title}, and what {title} eats." Tapping Duckling repeats it. The instruction (`ctx.instruct`, `lookitup.instruct.write`): "Put true lines on the page, then tap Give."

## Accounting, hints and finishing

The game's level-3 rule holds, with the miss moved from placement to use, as Read & Do 7 counts at Send.

- **Never a miss:** touching, placing, swapping and removing cards; Give with an empty slot or with a true line that does not help (Duckling asks); tapping Duckling; a drop on empty ground. Unlike Read & Do 7, an incomplete page is not a miss: the study's point is that the reader asks and she adds the missing part ("fix it when they ask"; its decision 3 keeps a reader's question from ever counting).
- **A miss:** another animal's line read by Duckling during a Give, once per distinct card per page (`VisitTally` keyed by the card's animal and row). Only the slot Duckling stopped at is read, so a second wrong card counts when a later Give reaches it.
- **Hints** (`hintFor`, `write` branch), one glow at a time, always the next step of this order: (1) a line about another animal on the page: glow it (take it out); (2) *Where* does not hold the accepted line: glow that card, then the *Where* slot; (3) the same for *Eats*; (4) glow Give. Two misses or Show a hint turn the glow on (`GLOW_AFTER`), `hints++` at most once per page. Each step removes a wrong line or places a right one, so following the glow reaches the accepted page in at most four steps.
- **Supported finish** after `HELP_AFTER` (four) misses on one page: the pet puts the two accepted lines on the page and Duckling makes the trip.
- After the third page, `ctx.finish({ misses, hints })` and one sticker. **Nothing is kept**: her pages are not saved (see [open decision 1](#open-decisions)).

## Layout

`guideLayout` gains a `write` flag: the book page with a 70-unit title band and **two** 100-unit slots (`rowCount = 2`), Give (110) below the book's right edge, and five cards 100 units tall with 8-unit gaps, each at least 360 wide so the longest sentence a card can carry (the rabbit's *Where* line, 42 characters; the brown bear's 61-character *Eats* line is never offered) fits two lines at 26 units.

- **Upright phone (768-wide views):** the book keeps y 140 and 608 width; Give sits under it; the five cards stack in one full-width column below (about 532 units), and Duckling's trip plays in the space under the cards, or over the tray while the page is away on the short 375 × 601 view.
- **Landscape phone (1662 × 768):** the book at the left as at level 4, the cards in one column to its right from y 100 (ending about y 632), the trip on the right third. The pet corner (below about y 598, left 160 units) stays clear because the book's page ends near y 370 and Give sits beside it, not below.
- **`upright.test.ts`:** `targets()` gains a `write` branch: the two slots, Give and the five cards, each at least 100 tall, on the three upright phone views and the short one; a landscape check that every card ends above y 768 and nothing enters the pet corner.

## Model and rule tests (`logic.ts`, `logic.test.ts`)

- **`PLANS`** gains `write`; **`Visit`** gains `write: { tray: { animal: AnimalId; row: Row }[] }` for a level-7 page; `WriteAnimal = 'cow' | 'rabbit' | 'frog' | 'penguin'`.
- **`readPage(page, slots)`** returns, for a Give, the first outcome in the table above (`right`, `missing`, `unhelpful`, `untrue` with the card), and `accepted(page, slots)` is true only for the two accepted lines.
- **Tests:**
  - Every `WRITE` list names only other animals; no offered untrue *Eats* line says, by whole word with a plural (`says`), the page animal's own food word, and no offered untrue *Where* line says its own place word; no two cards in a tray show the same picture (cow and rabbit share grass, duck and frog a pond); pig, duck and bear are never page animals.
  - **Over 500 seeds:** three different page animals; each tray is exactly the five cards above with one accepted line per slot; the authored first round matches this page.
  - `readPage` returns each table row for a constructed page; `hintFor` reaches the accepted page from every reachable two-slot state in at most four glows.
  - A scripted page (untrue *Where* Give, the same Give again, a missing *Eats* Give, Show a hint, an untrue *Eats* Give) counts two misses and one hint.
  - The `describeLevel` and `LEVELS` walks pick up level 7 from `school.max`.

## Speech, how-to, ghost and registration

- **New fixed lines** (`voice.ts`; clips with the build): `lookitup.instruct.write`, `lookitup.write.ask`, `lookitup.write.missing.where`, `lookitup.write.missing.eats`, `lookitup.write.unhelpful.where`, `lookitup.write.unhelpful.eats`, `lookitup.write.miss.where`, `lookitup.write.miss.eats`, `lookitup.write.miss.topic`, and `lookitup.write.right` ("Duckling found {title} and brought the {word}!"). Card sentences go through the existing `lookitup.say` slot on device speech. Run `node scripts/content-barrels.mjs`.
- **How-to card** (`howto.ts`), `{ from: 7, to: 7 }`: "Put a line on the page: drag it, or tap it and then tap a line"; "Tap Give, and Duckling uses your page"; note "Only lines about this animal belong on its page."
- **Ghost finger:** `autotouch()` taps the *Baby* card into *Where* and taps Give, so the demonstration shows Duckling asking, then moves the accepted *Where* and *Eats* cards and taps Give again. The demo plays the authored round without using up her first round, as at level 4.
- **Co-play:** a grown-up plays Duckling and does only what the page says. **Off-screen:** make a one-page picture guide about a pet or a garden animal for a younger cousin, with *where* and *eats*.
- **Registration:** skills unchanged; the game page's generated block and the README tables follow from `npm run game-docs`.

## Check tier

- **The build, new-interaction tier:** `npm run typecheck`; the rule tests above plus the difficulty, how-to, registry, lands, clips and `upright.test.ts` walks; one filtered `BROWSER_SUITE=lookitup` play with `LOOKITUP_FROM=7` on an upright phone viewport (one untrue card, one missing line, one hint, then the accepted page); one upright screenshot mid-trip; `fingerdemo` at 7; `npm run build` and the offline check only if clips are added. Record the tested commit, filter and server URL.
- **This docs slice:** `node scripts/check-links.mjs` and `git diff --check` only.

## Open decisions

Each has a default the build uses; none blocks it.

1. **Keep her page?** Default no, as the study's Story Weaver default: a kept page would need a new creation kind with repair and backup tests. A later journal entry "Pages I made" is the lean if play shows she wants them.
2. **The guide as a source.** Default: no Contents at level 7; the cards are the guide's own sentences. If players match cards only by the first word, a later level could hide the animal names from the cards and send her to the guide to check, which is a new level, not a change to 7.
3. **A third slot.** Default two (*Where*, *Eats*), because Duckling uses exactly two. A *Baby* slot Duckling reads aloud to the animal ("Hello, mother of a calf!") would make the *Baby* card helpful; it is a later level if two slots feel thin.
4. **Accepted alternatives.** With cow, rabbit, frog and penguin as page animals, each slot has exactly one accepted line. If the brown bear ever becomes a page animal (with hand-made untrue lists), its *Eats* slot would accept its one line, whose food Duckling brings as berries; nothing else changes.
