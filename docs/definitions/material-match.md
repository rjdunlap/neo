# Critter Sort level 14: Material Match (definition)

Defined 2026-12-01 on `claude/define-material-match` ([PR #2619](https://github.com/rjdunlap/neo/pull/2619)) as the [matter study](../deep-dives/subjects/matter.md#candidates-and-recommended-order)'s small option, "a mode of an existing sorting game, not a new game" (see also its [recommendation row](../deep-dives/subjects/RECOMMENDATIONS.md)). **Built 2026-12-01** on `claude/critter-sort-material-match` ([PR #2626](https://github.com/rjdunlap/neo/pull/2626)) with every open decision's default. Where the build differs from this page: the worked-example line is one line per sign (`sort.matter.example.{soft,hard,bendy,seethrough}`) with the thing in a slot, so every new line stays on device speech without a rendered clip; the property words are `RULE_WORDS` entries, not voice lines; the glass jar is drawn new in `src/art/sort-things.ts` (Melt and Freeze's jar carries its contents and stays where it is), while Sink or Float's stone, spoon, feather and marble moved there; the level-14 grown-up tip joins the game's one `coplayHint` sentence; and the ghost finger cannot pause before carrying (`TouchIntent` has no hold), so it shows the test at pick-up and during the carry.

**What it adds:** one appended level of `critter-sort` (`src/games/critter-sort/`), ID **14**, *Material Match*. Four everyday things wait on the grass beside one hoop whose picture sign shows a property: **soft**, **hard**, **bendy** or **see-through**. She picks each thing up, which shows its property, and puts every thing that fits the sign in the hoop. Two rounds, two different signs, one sticker.

**Learning goal:** describe and sort materials by properties you can observe, NGSS [2-PS1-1](https://www.nextgenscience.org/pe/2-ps1-1-matter-and-its-interactions) as the study frames it: "a sorting mode, not a vocabulary quiz; properties are seen or felt, not measured". Younger bands meet the same idea as touch words (soft, hard). The game never claims to teach what a material is made of, never names a material (wood, metal, glass) as the thing to sort by, and never measures anything.

## Ownership: Critter Sort, chosen by its action

Checked against `origin/main` at `83d1e87f`, using the games' pages and `logic.ts`.

| Game | Its action | Fit |
| --- | --- | --- |
| **Critter Sort** (Barnyard; preschool–school) | Drag many things into a hoop whose picture sign names a property; a worked example, free grass, spoken reasons, the missed-thing hint and a ghost finger; the plant levels 12–13 already sort a non-animal cast | **Chosen.** "Put every one that is soft in the hoop" is its one-hoop level with a new cast and new signs |
| **Opposites** (Story Grove; lap–school) | Tap the single picture that is the named word's opposite | One answer per question; sorting a set by soft or hard would turn into a word quiz, which the study rules out |
| **Shape Buddies** (Tinker Lab) | Reshape paper friends so a seed crosses and is caught | Shape for a job, not sorting by property |
| **Jar Sort**, **Sorting Machine** | Pour colour layers between jars; build a rule machine (school and up) | Neither sorts a set of things by one observed property |

## Seeing the property: the test is the pick-up

A screen cannot be squeezed, so the property has to be **shown by the thing itself**, or the sign becomes a word to remember. Every thing reacts the moment her finger lands on it (the touch-down feedback every drag already needs), and that reaction is the test:

| Property | What the thing does when touched and carried | Sound (pentatonic, `src/audio/notes.ts`) |
| --- | --- | --- |
| Soft | Squashes about a third flatter under the finger, then springs back as it lifts | A low, short puff |
| Hard | Stays exactly its shape and gives a tiny knock-wobble (two pixels, 120 ms) | A high, dry tok |
| Bendy | While carried, its ends droop and sway behind the finger; it straightens when dropped | A sliding two-note wobble |
| Stiff (not bendy) | Carried perfectly straight | None beyond the soft or hard sound |
| See-through | The striped peek board behind the loose things shows through it, on the grass and in the hoop | None |

A thing with no definite firmness (a ribbon, a straw) neither squashes nor knocks; it only does what its other properties say. Picking a thing up and putting it back on the grass is free, as it already is in Critter Sort, so testing every thing as often as she likes is never a miss. The pet's reasons always cite the test ("The spoon did not squish. It is hard."), so a wrong drop teaches by pointing back at what she saw.

**The peek board:** a band of bold stripes (two palette colours, stripes about 24 units wide) across the grass where the loose things wait, and a matching stripe pattern inside the hoop. See-through things are drawn as an outline and a pale tint over the stripes; every other thing is filled and hides them. Colour never carries meaning: each thing keeps one fixed colour, and two things of different properties may share it.

**Signs** are pictures of the test, drawn in `src/art/sort-rule-icon.ts` beside the existing signs, never words: soft is a cushion with a finger pressing a dent into it; hard is a stone with a small knock star; bendy is a ribbon curved into a bow shape with a curved arrow; see-through is a clear jar with stripes visible through it.

## The things

A fixed table in `logic.ts` (`MATTER_THINGS`). Each thing has a definite value for every property it may be sorted by, and `null` for any property where it is borderline; a round only deals things that are definite for its sign. Nothing translucent, crumbly, sharp, small enough to swallow, edible or a plastic bag is included.

| Thing | Firmness | Bendy | See-through | Art |
| --- | --- | --- | --- | --- |
| Pillow | soft | null | no | New, `src/art/sort-things.ts` |
| Sock | soft | yes | no | New |
| Sponge | soft | null | no | New |
| Feather | soft | yes | no | Sink or Float's `feather` |
| Stone | hard | no | no | Sink or Float's `rock` |
| Spoon | hard | no | no | Sink or Float's `spoon` |
| Wooden block | hard | no | no | New |
| Marble | hard | no | yes | Sink or Float's `marble`, drawn clear over the stripes |
| Glass jar (empty, lidded) | hard | no | yes | Melt and Freeze's jar, drawn clear |
| Ribbon | null | yes | no | New |
| Clear straw | null | yes | yes | New |

Soft and hard are one feature with two values, so "hard" means "not soft" only among things with a definite firmness. Per sign that gives: soft 4 fit and 5 do not; hard 5 and 4; bendy 4 and 5; see-through 3 and 8. Things are drawn about 90 units across (the critter footprint at `SCALE`), each a single, centred picture.

**Art reuse:** the four reused drawings move from the games that own them into the shared `src/art/sort-things.ts` (or a small `src/art/things.ts` if that suits the [reuse map](../DESIGN.md#reuse-map) better), and Sink or Float and Melt and Freeze import them from there unchanged. A game never imports another game's folder. The new pictures are Pixi `Graphics` in `palette.ts` colours.

## Bands and ranges

| Band | Now | After | Where it sits |
| --- | --- | --- | --- |
| `preschool` | `{ min: 1, max: 6, order: [6, 1] }` | `{ min: 1, max: 14, order: [6, 1, 14] }` | After the one-hoop level 1, preschool's top |
| `prek` | `{ min: 1, max: 13, order: [6, 1, 12, 2, 3, 13] }` | `{ min: 1, max: 14, order: [6, 1, 12, 14, 2, 3, 13] }` | Beside the other one-hoop levels, before two hoops |
| `school` | `{ min: 2, max: 13, order: [2, 12, 3, 13, 4, 5, 7, 8, 9, 10, 11] }` | `{ min: 2, max: 14, order: [2, 12, 14, 3, 13, 4, 5, 7, 8, 9, 10, 11] }` | Beside level 12, the other one-hoop level school plays |

ID 14 is appended; nothing is renumbered, and saved levels and pins keep their meaning. `entryLevels` stays `[6]`. A school child already past 12 is not moved back; adaptation reaches 14 on a step down or a pin. The study's toddler audience stays unbuilt: Critter Sort has no toddler row, and opening one is not this level's job.

## A round, step by step

`MATTER_PLAN` sits beside `SPROUT_PLANS`: `{ mode: 'one', critters: 4, rounds: 2, example: true, cast: 'things' }`, so it reuses the one-hoop mode, the worked example, the grass that stays free and the existing completion rule.

1. The sign is seeded from the four properties; round 2 never repeats round 1's sign. Preschool's sign is drawn only from soft and hard (its first words for materials); pre-K and school draw from all four.
2. Four things are dealt from those definite for the sign: **two or three fit** (including the worked example already in the hoop) and **at least one does not**. All four are different things. One fitting thing already sits in the hoop as the worked example; the pet points it out with the existing example line pattern (`sort.matter.example`: "Look, the pillow is already in. Press it: it squishes!").
3. Spoken (`sort.matter.one`): "Pick each thing up and see. Put every thing that is {prop} in the hoop!", where `{prop}` is soft, hard, bendy or see-through.
4. She picks things up (the test plays) and drops every fitting thing in the hoop. Things that do not fit may stay on the grass, as at level 1. The round ends when every fitting thing is in.
5. End line (`sort.matter.done`): "You tested them all! {Prop} things are in the hoop." Then the second round, then the shell's finish.

## Misses, hints and glow

Critter Sort's rules, re-voiced for things:

- A thing that does not fit dropped in the hoop is **one miss**: a boing, the thing hops back to the grass, and a reason citing its test: "The spoon did not squish. It is not soft." / "The pillow squished. It is not hard." / "The block stayed straight. It is not bendy." / "You cannot see the stripes through the sock. It is not see-through." (`sort.matter.isnot.{prop}`, with `{thing}`).
- Picking up, testing, and putting anything back on the grass are free.
- Two misses light the existing `hintFor` glow, as at level 1: on the thing she just missed if it belongs in the hoop, otherwise on the next unplaced thing that does, with its place in the hoop. That counts **one hint**, as today.
- The pet never calls a thing bad or wrong; only its place changes.

## Logic (`logic.ts`) and shared rules

- `src/learning/sorting/rules.ts` gains `MatterRule = 'soft' | 'hard' | 'bendy' | 'seethrough'` in the `Rule` union with its `RULE_WORDS` entries, a `SortThing { kind: ThingName }` and an optional `thing?: SortThing` on `SortCritter`, exactly as the plant levels added `plant?: SortSprout`. `fits(c, rule)` answers a matter rule from `MATTER_THINGS[c.thing.kind]` (false without a thing). A thing with `null` for the rule's property is never dealt under it, so `fits` on a dealt thing is always a real yes or no.
- `SortPlan.cast` widens to `'plants' | 'things'`; `planFor(14)` returns `MATTER_PLAN` and `PLANS` indices never move.
- `makeThingRound(plan, rng, band, avoid?)` picks the sign (preschool: soft or hard only), then the four things, retrying until its stated constraints hold, as `makeRound` and `makePlantRound` do. `avoid` stops round 2 repeating round 1's sign.
- `placeOf`, `hintFor`, `nextToSort` and `spotFor` go through `fits`, so they need no change. The bot and the ghost finger use `nextToSort`, and the ghost finger holds each thing for a beat before carrying it, so its demonstration includes the test.

## Rule tests (`logic.test.ts`)

Over many seeds, for every band:

- every dealt thing is definite for its round's sign, and the four are different things;
- two or three fit, at least one does not, and the worked example fits;
- round 2's sign differs from round 1's;
- preschool rounds use only soft and hard; pre-K and school rounds reach all four signs across seeds;
- the table itself: no thing is both soft and hard, every see-through thing is drawn clear (a flag the art reads), and every property has at least three definite fits and three definite misfits;
- `nextToSort` completes every round with no misses, and `hintFor` after two misses points at a thing that belongs in the hoop;
- levels 1–13's plans, pools and orders are unchanged (the existing tests).

## Voice, how-to and grown-ups

- `voice.ts`: `sort.matter.one`, `sort.matter.example`, `sort.matter.done`, `sort.matter.isnot.{soft,hard,bendy,seethrough}` and the four property words; `node scripts/content-barrels.mjs`. Device speech until clips are rendered.
- `howto.ts`, level-scoped: "Pick each thing up: does it squish, bend, or show the stripes? Put the ones like the sign in the hoop."
- `describeLevel` from the plan name: "Material Match: pick things up to see if they are soft, hard, bendy or see-through; put the ones like the sign in the hoop".
- `coplayHint` gains a level-14 sentence: "Find something soft and something hard nearby and press them together: which one squishes?" No new off-screen card: the existing off-screen line already sorts socks by "soft", and the study says printed material cards need a reviewer.

## Open decisions

1. **Preschool signs.** Default: soft and hard only. Bendy and see-through could join later if a playtest shows preschoolers sort them easily.
2. **A two-hoop Material Match for school** (hard with see-through, or bendy with see-through, overlapping; soft and hard only as separate hoops). Default: not now. It would be a later level 15 with its own definition, after this one is played.
3. **A journal entry per property.** Default: none; this level files nothing.

## Build and checks

One slice, one PR, at the [new interaction](../../AGENTS.md#verification-budget) tier, since the pick-up test is a new touch behaviour: typecheck, the rule tests above, one filtered Critter Sort play at level 14 (first round, one wrong drop, one two-miss hint) with one portrait phone screenshot, `fingerdemo` at 14, and `npm run build` because shared art and rules files change. Update `docs/games/critter-sort.md` (Starts as and Grows into lines, a design note), the deep dive's ladder row, `npm run game-docs`, and a verification entry.
