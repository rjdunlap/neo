# Story Weaver, level 4: My favorite (definition)

**Status: defined 2026-12-01 (docs only, branch `claude/define-story-weaver-4`, [PR #2624](https://github.com/rjdunlap/neo/pull/2624)). **Built 2026-12-02** on `claude/story-weaver-4` ([PR #2651](https://github.com/rjdunlap/neo/pull/2651)). As built, the level's lines first shipped as `weaverfav.*` on device speech, then took the `weaver.*` names below with rendered clips for the six slot-free lines (2026-12-02, branch `claude/story-weaver-4-clips`; the hint and cleared lines are `weaver.favhint` and `weaver.favcleared`, and *First pick your favorite* is `weaver.needfavorite`); the owl's why question takes an `{is}` slot so the woods read "Why are the woods your favorite?"; and an untrue reason gives a short sideways shake in the tray.** Slice WC4 of the [writing-composition study](../deep-dives/subjects/writing-composition.md#build-slices-in-order) ([candidates row](../deep-dives/subjects/writing-composition.md#candidates-and-fit)), placed in Story Weaver, whose levels 1–3 are built ([definition](story-weaver.md), [as built](../games/story-weaver.md)). It keeps the game's book, three page cards, tile tray, owl, ear (read) button, star (hint) button, touch-to-hear and touch-again-to-place, take-back by touching a placed tile, the level 3 reason accounting, the layout and the upright branch, unless this page says otherwise. The study's "after a child has played WC1" note is set aside: child checks are parked (2026-11-09) and the line was placed in Next ten.

**Fun action and purpose.** The owl, who cannot see the pictures, wants to know her favorite. She builds a one-page opinion: *My favorite place is the pond. I like the pond because the pond has lily pads. The pond also has fish swimming in it. Come and see the pond!* The pet reads it with the words lit; the owl hears it. **Her favorite is never judged**: every place or friend is a fine favorite, and every true reason is as good as any other. What the owl does check is whether the reason is **true of the thing she chose** ("Hmm. Does the barn have lily pads?"), because a reason is only a reason if it is about her favorite. The learning is opinion writing: name the topic and state a preference (CCSS W.K.1), supply a reason and some closure (W.1.1), join reasons with *because* and *also* (W.2.1) and give reasons that support the opinion (W.3.1b). Tiles are read aloud on touch, so a smooth round is not evidence of independent reading or writing, and grown-up wording makes no grade claim.

## Identity and overlap

Checked 2026-12-01 against the catalog, the open pull requests and `git log origin/main`. Story Weaver 1–3 compose a story (events in order, a feeling with *because*); level 4 composes an opinion about a thing, with the same tiles-on-pages action, the same absent reader and the same *because* judgement (a reason must fit), so it is a level, not a new game. Level 3 asks whether an event made a friend feel something; level 4 asks whether a property belongs to a thing. Look It Up 7 (WC5) chooses facts for a reader who must use them; here she chooses what she likes and why, and the reader only listens. Critter Sort and Logic Grid sort by property but never ask her opinion. WC6 (*Same news, two readers*) and WC7 (*Claim, reason, example*) stay separate and unscheduled.

**No food.** The topics are places and friends only. No tile names a food, a meal or eating, and no clause says good, bad, better, worse, healthy, yucky or yummy (a test reads every clause). Nothing compares her favorite with another thing.

## Bands and ladder

`LEVELS`: `school: { min: 1, max: 4 }`, appended above 3 without renumbering, so saves and pins stay valid; default stays 1, no `order`. `WeaverPlan` gains `mode: 'story' | 'favorite'`; level 4 is `mode: 'favorite'`, three pages.

| Level | Name (`describeLevel`) | A round |
| --- | --- | --- |
| 4 *My favorite* | "My favorite: pick a favorite and a reason that is true of it" | One page about a favorite place or a favorite friend |

Adaptation is the shell's ordinary rule: level 3 steps up to 4 after two smooth rounds; level 4 can count misses and hints, so it can step back down.

## The topics, things and reasons

Each round's topic is seeded: even seeds a **place**, odd seeds a **friend** (so a sitting of rounds alternates). The four things are the game's own WHO and WHERE tiles and pictures, so no new thing art is drawn. A thing's name is its sentence subject: places take *the* (`the pond`, `the meadow`, `the barn`, `the woods`), friends their name (`Bunny`, `Duck`, `Turtle`, `Frog`). **The woods** is plural: every reason has a singular clause (after *the pond*) and a base clause (after *the woods*, and in the owl's question after *Does* or *Do*), both authored, never inflected by code.

| Reason id | Singular clause | Base clause | Glyph | True of | Offered as untrue for |
| --- | --- | --- | --- | --- | --- |
| `lilypad` | has lily pads | have lily pads | lily pad (new) | pond | barn, woods |
| `fish` | has fish swimming in it | have fish swimming in them | fish (new) | pond | meadow, barn |
| `flowers` | has lots of flowers | have lots of flowers | flower (new) | meadow | — |
| `grass` | has wide, open grass to run on | have wide, open grass to run on | grass tufts (new) | meadow | — |
| `roof` | has a roof for rainy days | have a roof for rainy days | roof with drops (new, with `drops`) | barn | pond, meadow |
| `hay` | has hay to jump in | have hay to jump in | hay bale (new) | barn | pond, woods |
| `trees` | has tall trees | have tall trees | `tree` (existing) | woods | — |
| `mushrooms` | has mushrooms to find | have mushrooms to find | `mushroom` (existing) | woods | — |
| `ears` | has long, soft ears | have long, soft ears | ears (new) | Bunny | Duck, Turtle |
| `tail` | has a fluffy tail | have a fluffy tail | fluffy tail (new) | Bunny | Frog |
| `feathers` | has soft feathers | have soft feathers | feather (new) | Duck | Bunny, Turtle, Frog |
| `quack` | says quack | say quack | speech bubble (new) | Duck | — |
| `shell` | carries a shell | carry a shell | shell (new) | Turtle | Bunny, Duck |
| `slow` | walks slow and steady | walk slow and steady | footprints (new) | Turtle | — |
| `jump` | jumps far | jump far | `up` (existing) | Frog | — |
| `ribbit` | says ribbit | say ribbit | speech bubble (new, shared with `quack`) | Frog | — |

**The tray for a thing is fixed: its two true reasons and exactly two untrue ones**, seeded order:

| Thing | True | Untrue |
| --- | --- | --- |
| the pond | `lilypad`, `fish` | `roof`, `hay` |
| the meadow | `flowers`, `grass` | `roof`, `fish` |
| the barn | `roof`, `hay` | `lilypad`, `fish` |
| the woods | `trees`, `mushrooms` | `lilypad`, `hay` |
| Bunny | `ears`, `tail` | `shell`, `feathers` |
| Duck | `feathers`, `quack` | `shell`, `ears` |
| Turtle | `shell`, `slow` | `feathers`, `ears` |
| Frog | `jump`, `ribbit` | `feathers`, `tail` |

**An untrue reason must be plainly untrue of the thing, from its picture and everyday knowledge.** Pairs a child could fairly argue are left out of the untrue lists on purpose: water or flowers by the barn, hay in a meadow, trees around a pond, a stream in the woods, trees as a roof from the rain, a duck's tail, a bunny that can swim. A reason that is true of a thing is never offered as untrue for it, and every true reason is accepted wherever it is true (a test reads both tables). The build checks each animal fact against a reputable source (a museum, zoo, university or government wildlife page) and records it in its verification entry, as levels 1–3 did; no outside reviewer is needed.

## The page and the round

The three page cards hold one opinion: **page 1** *My favorite* (one slot), **page 2** *Because* (two slots: the reason, then an optional *also*), **page 3** *The end* (one slot, a closing). For level 4, `PAGE_PARTS` is `{1: ['favorite'], 2: ['reason', 'also'], 3: ['closing']}` (new `Part` values, so level 1–3 rules are untouched), and `slotBoxes` already lays out one or two slots.

Text is composed only from authored lines; the build's test composes every reachable page:

- Page 1: "My favorite place is the pond." / "My favorite friend is Frog."
- Page 2: "I like the pond because the pond has lily pads." With an *also*: "The pond also has fish swimming in it." (Plural: "I like the woods because the woods have tall trees. The woods also have mushrooms to find.")
- Page 3, two closing tiles, both always fine: `why` "That's why the pond is my favorite!" (plural "… the woods are …") and `come` "Come and see the pond!" (friends: "Come and meet Frog!").

**Building.** All pages are open, in any order, as at levels 2–3; the tray shows the part of the touched slot, or the first empty part in order. The favorite tray shows all four things of the round's topic. Choosing a different favorite visibly clears its reasons and closing ("A new favorite needs new reasons."). The *also* slot opens once a reason is placed and offers the tray's remaining three tiles. Taking back the reason while an *also* is placed moves the *also* up into the reason slot (her work is kept).

**A reason is checked when it is placed.** A true one lands with a soft page turn and the page is read back. An untrue one does not land: the tile dips back to the tray, and the owl asks a question made from the base clause, "Hmm. Does the barn have lily pads? Look at the picture, and pick another reason." (plural "Do the woods have …"). Nothing already placed is removed. The same check applies to the *also* slot.

**Reading to the owl.** The ear button appears once a favorite is placed and reads the page so far. If a part is missing, the owl asks about the **first** one in order, its tiles glow, and she may add it (the owl rereads): no reason → "Hoo? Why is the pond your favorite?"; no closing → "Hoo? How does your page end?". The *also* is never asked about. A complete page (favorite, reason, closing) read to the owl gets "Hoo! Now I know why you like the pond." and finishes. **That's my page** appears once a reason is placed and finishes at any time; without a reason there is no opinion yet, so it waits (the owl's "why" question and the glow keep completion one tap away).

**Accounting** (`ctx.finish({ misses, hints })`), the level 3 rule applied to reasons: the owl's questions about a missing part are never misses and cost no hint; **the first untrue reason in a round is free**; each later untrue reason counts one miss; after two counted misses the open slot's true reasons glow once (one hint); the star button gives the same glow at any time a reason or *also* slot is active, counted once per round. Choosing or changing the favorite, the closing, or leaving out the *also* never counts. One sticker per completed round, with or without help. Nothing is kept or filed; a page is the same transient record as a story (at most five tile ids).

## Layout, art and sound

The level 3 three-page layout, in both orientations and in the upright branch, unchanged: the tray never holds more than four tiles. A build asserts no overlap of page, tray, owl, control, guide and navigation bounds at the harness's portrait and landscape sizes and takes one portrait screenshot. Art: the thing tiles reuse `tilePicture('who' | 'where', id)`; reason glyphs are code-drawn in `art.ts`'s glyph table (three existing, eleven new, listed above; the two speech bubbles share one glyph); page 1's slot shows a small heart under the thing so the page reads *favorite* without words; closing tiles reuse `star` (`why`) and `friends` (`come`). Sounds are the existing page turn, bell and pentatonic tile dips; meaning survives sound off.

## Voice, how-to and bot

New `weaver.*` lines (`ctx.instruct` for the two instructions, `ctx.say` for the rest). **`weaver` is a rendered clip prefix** (`scripts/voice-clips/clips.mjs`), so the five lines without a slot (`weaver.four.place`, `weaver.four.friend`, `weaver.owl.closing`, `weaver.favcleared`, `weaver.thatsmypage`) need rendered clips, and `scripts/voice-clips/clips.test.mjs` fails CI until they exist; slotted lines stay on device speech:

- `weaver.four.place` "Tell the owl your favorite place, and why it is your favorite." and `weaver.four.friend` "Tell the owl your favorite friend, and why." (the level instruction, by topic)
- `weaver.owl.reason` "Hoo? Why is {thing} your favorite?"; `weaver.owl.closing` "Hoo? How does your page end?"; `weaver.owl.favorite` "Hoo! Now I know why you like {thing}."
- `weaver.untruefree` "Hmm. {question} Look at the picture, and pick another reason."; `weaver.untruenudge` "{question} I don't think so. Pick a reason that is true of {thing}." (the owl's tone stays curious)
- `weaver.favhint` "These are true of {thing}."; `weaver.favcleared` "A new favorite needs new reasons."; `weaver.thatsmypage` "That's my page!"

Tiles say their clause through the existing `weaver.tile` ("{clause}"), the page through `weaver.read`. After `voice.ts` changes, run `node scripts/content-barrels.mjs`, then render the five clips (`cd scripts/voice-clips && npm ci && node render.mjs`) and commit the `.m4a` files with `src/content/voice-clips.json`. A session that may not run the local voice model leaves the PR as a draft at that step, as Sample Safari's did.

How-to card (`LevelLine`s from 4): a step "Pick a favorite, then a reason that is true of it. *Also* adds a second reason; then pick how the page ends."; a finish "A complete page read to the owl finishes, and so does the green "That's my page" button once there is a reason."; a note "Any favorite is fine. The first reason that is not true of the favorite is free; after that each one counts a miss, and after two misses the true reasons glow (one hint; so does the star button)." Level 1–3 lines get `to: 3` where they now run open-ended.

Bot (`botStep`, and so the ghost finger): place the first favorite in the tray, then its first true reason, then on even seeds its other true reason as *also*; read to the owl; add the closing the owl asks for on even seeds, tap That's my page on odd seeds. The bot never places an untrue reason (the demonstration shows the right action).

## Rule tests the build needs

Every thing's tray has exactly two true and two untrue reasons and no reason is both; every untrue pair is in the authored untrue table and every true pair is accepted; every reachable page (topic × thing × reason × optional *also* × closing) composes with correct singular or plural agreement and no gendered pronoun; no clause names food or says good, bad, better, worse, healthy, yucky or yummy; the favorite and closing never count a miss; the owl asks the first missing of reason then closing and never the *also*; That's my page needs a reason and always completes; the first untrue reason is free, later ones count one each, two counted misses glow only true reasons, the hint is counted once; changing the favorite clears reasons and closing, and taking back the reason moves the *also* up; the bot finishes every seed with zero misses and hints; level 4's description names no grade; levels 1–3 behave exactly as before (their existing tests pass unchanged).

## Build tier

New levels on an existing interaction, with a new rule mode: `npm run typecheck`, the game's rule and upright tests plus content, registry and lands tests, one filtered browser play of level 4 (one untrue reason, one owl question, the finish) and `BROWSER_SUITE=fingerdemo` at level 4, and one portrait screenshot; the five voice clips rendered. `npm run build` only if shared files change.

## Open decisions

None block the build; each lean is the default. (1) Seeded alternating topics, rather than a topic choice first: lean seeded, so the first tap is the favorite itself. (2) Whether the *also* slot should appear at all on the first level 4 round: lean yes, optional and never asked about. (3) A third topic (weather or a season) needs new art and is left for a later rung; never food.
