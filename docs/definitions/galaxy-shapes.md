# Critter Sort level 15: Galaxy shapes (definition)

Defined 2026-12-02 on `claude/nightly-define-galaxy-shapes` as the [astronomy study](../deep-dives/subjects/astronomy.md#build-slices-in-order)'s slice-7 content mode for Critter Sort: "sort invented galaxy pictures by visible shape, then guess the rule", for its S–U ages, "content for its rule-guessing level, with ambiguous cases accepted both ways" (its [candidates table](../deep-dives/subjects/astronomy.md#candidates-and-recommended-order) and [what fits](../deep-dives/subjects/astronomy.md#what-fits) row for Critter Sort). **Built 2026-12-02** on `claude/critter-sort-galaxy-shapes` ([PR #2643](https://github.com/rjdunlap/neo/pull/2643)). As built, the wrong-place reasons are keyed by what the galaxy is (`sortgalaxy.isnot.{spiral,oval,patchy}`, plus `sortgalaxy.belongs` for a fitting galaxy left on the mat), the guess-round reasons fill a `{shows}` slot from `GALAXY_SHOWS`, a short `sortgalaxy.sorted` line ends round 1, and the plate co-play sentence is appended to the game's single `coplayHint`. The lines are keyed `sortgalaxy.*` (renamed from `sort.galaxy.*` here too) so they stay on device speech until a voice pass renders clips, as `sortlesson.*` does.

**What it adds:** one appended level of `critter-sort` (`src/games/critter-sort/`), ID **15**, *Galaxy shapes*, school band only. Six pictures of invented galaxies, each on a small dark telescope-photo card, are sorted by a picture sign for their shape: **spiral arms**, **a bar**, **a smooth oval** or **no set shape**. Round 1 she sorts them herself; rounds 2 and 3 they are already sorted and she picks the rule, as at level 4. One galaxy in round 1 is seen from its edge, so nobody can tell whether it has arms or a bar: either place is right, and the pet says why. Three rounds, one sticker.

**Learning goal:** galaxies are huge crowds of stars that come in a few shapes you can see in a picture: spiral (with or without a bar across the middle), oval and no set shape. That is the shape half of the study's NGSS [MS-ESS1-2](https://www.nextgenscience.org/pe/ms-ess1-2-earths-place-universe) row ("compared by scale and shape"; scale stays in Zoom Walk), and the sorting-first order of the classroom cases the study opened (ESA CESAR's own-scheme-then-Hubble's-scheme case; Galaxy Zoo's shape classification). The second idea is a scientist's one: **some pictures cannot settle a question**, and saying "it could be either" is a real answer, not a miss. The game never names a real galaxy, shows a real image, gives sizes or distances, or says what makes a shape (no gravity, collisions or star ages).

## Ownership: Critter Sort's rule-guessing level, as the study assigned

Checked against `origin/main` at `5a51a1e0`: Critter Sort's `PLANS`, `SPROUT_PLANS`, `MATTER_PLAN` and `LEVELS` (levels 1–14 built, 14 merged 2026-12-01 in [PR #2626](https://github.com/rjdunlap/neo/pull/2626)), and the study's [what fits](../deep-dives/subjects/astronomy.md#what-fits) section ("Galaxy sorting fails and goes to Critter Sort").

| Game | Its action | Fit |
| --- | --- | --- |
| **Critter Sort** (Barnyard; preschool–school) | Drag a set into a hoop by a pictured property, with the leaf mat for "not"; level 4 guesses the rule of an already sorted hoop from three picture signs | **Chosen**, by the study. Sorting by visible shape is its one-hoop-and-mat pass; guessing the rule is level 4 with a new cast |
| **Observatory Files** (`grownup`) | Set a dial until two invented sky records agree | One control for time or viewpoint; no sorting |
| **Zoom Walk** (proposal) | A scale slider | Gets galaxy *scale* (the study's *Galaxy stops*), not shape |
| **Photo Safari** level 18 (*Night Safari*, defined) | Photograph a named thing in a night sky | The youngest ages and one tap per thing; no shapes |

## The galaxies (invented, drawn in code)

A fixed table in `logic.ts` (`GALAXY_KINDS`). Each kind has a definite yes or no for each shape sign, or `null` where the picture cannot tell. Every dealt galaxy also gets a seeded turn (0–360°), size (85–100% of the card) and one of two tints (pale blue-white or pale gold). Tint and turn never carry meaning; no sign is ever about colour (colour as a clue to the stars inside stays out, see [open decisions](#open-decisions)).

| Kind | Picture | Arms | Bar | Oval | No set shape |
| --- | --- | --- | --- | --- | --- |
| `spiral` | A bright round middle with two (sometimes three) curving arms of dots | yes | no | no | no |
| `barred` | A short bright bar across the middle, an arm curving from each end | yes | yes | no | no |
| `oval` | Smooth layered ovals, brightest in the middle, round or long | no | no | yes | no |
| `patchy` | Three to five bright clumps with no middle and no pattern | no | no | no | yes |
| `edge` | A spiral seen from its edge: a thin bright streak with a dark dust line along it and a small bulge in the middle | **null** | **null** | no | no |

The edge-on galaxy is the study's "ambiguous edge-on case": seen from the side, like a plate held sideways, a spiral's arms and bar are hidden. Its dark dust line keeps it from reading as a smooth oval, and its straight streak from reading as "no set shape", so it is definite for those two signs.

**Art:** `src/art/galaxies.ts`, Pixi `Graphics` in the paper cut-out and crayon-outline style ([ART-STYLE](../ART-STYLE.md)): each galaxy sits on a rounded dark-navy paper card about 100 units across with a few pinprick stars, so it reads as a picture taken through a telescope while the hoops and leaf mat stay on Barnyard's grass. The pictures are drawn about 90 units across like the other casts and keep out of the pet's bottom-left corner as the rows already do. Signs join `src/art/sort-rule-icon.ts`: arms is a two-armed swirl, bar is the swirl with a bar through its middle, oval is a smooth layered oval, no set shape is three loose clumps. No words on any sign.

## Bands and ranges

| Band | Now | After |
| --- | --- | --- |
| `school` | `{ min: 2, max: 14, order: [2, 12, 14, 3, 13, 4, 5, 7, 8, 9, 10, 11] }` | `{ min: 2, max: 15, order: [2, 12, 14, 3, 13, 4, 15, 5, 7, 8, 9, 10, 11] }` |

ID 15 is appended right after level 4, whose guess-the-rule action it reuses, so a school child meets "what is the rule?" with critters first. Nothing is renumbered; saved levels and pins keep their meaning; `entryLevels` stays `[6]`. Preschool and pre-K are unchanged (the study's S–U column starts at school). The study's U (upper school, about 10–12) is the top of the same `school` band; the edge-on rule is what makes this level harder than level 4, not a separate band.

## A level, step by step

`GALAXY_PLAN` sits beside `MATTER_PLAN`: `{ mode: 'guess', critters: 6, rounds: 3, cast: 'galaxies', sortFirst: true }`. `planFor(15)` returns it; `PLANS` indices never move.

**Round 1, sort.** One hoop and the leaf mat, laid out as level 8's single-hoop pass (`resort`'s first pass: the same hoop, mat and "every one must reach the hoop or the mat" completion).

1. The sign is seeded from **arms** or **bar** only, the two signs the edge-on galaxy is ambiguous for, so round 1 always meets it.
2. Six galaxies are dealt: **exactly one** `edge`, at least two that fit and at least two that do not (counting only definite ones), and at least three different kinds. For bar, at least one plain `spiral` is dealt, so "arms but no bar" goes on the mat; for arms, at least one `oval` or `patchy`.
3. One fitting galaxy already sits in the hoop as the worked example (`examplePlaces` as at level 1), pointed out with the example pattern: "Look, this galaxy has spiral arms. It is already in." (`sortgalaxy.example`, `{rule}` slot).
4. Spoken (`sortgalaxy.sort`): "These are pictures of galaxies, giant crowds of stars. Put every galaxy {rule} in the hoop, and the rest on the leaf mat!", where `{rule}` is "with spiral arms", "with a bar", "shaped like a smooth oval" or "with no set shape" (four `RULE_WORDS` entries).
5. She drags each galaxy into the hoop or onto the mat. **The edge-on galaxy is right in either place.** Whichever she chooses, it stays and the pet says (`sortgalaxy.edge`): "We see this one from its edge, like a plate held sideways. We cannot see if it has arms, so either place is fine!" (bar: "...if it has a bar..."; the slot carries the word). It is never a miss and never glowed.
6. The round ends when every galaxy is in the hoop or on the mat, as at level 8.

**Rounds 2 and 3, guess the rule.** Level 4's board with galaxies: six already sorted, one hoop (outsiders on the grass, as at level 4), three picture signs to tap.

1. The true rule is drawn from all four signs; round 3 never repeats round 2's.
2. Six galaxies with at least two in the hoop and two outside; at most one `edge`, and if one is dealt under arms or bar it may sit in either place (seeded).
3. **Exactly one offered sign is consistent** with the diagram, counting only galaxies that are definite for that sign: a sign is consistent when every definite galaxy sits in the hoop exactly when it fits. The two other offered signs each have at least one definite galaxy in the wrong place. An edge-on galaxy therefore never decides the answer (it is consistent with arms and bar wherever it sits).
4. Spoken: the existing `sort.guess` line with galaxies (`sortgalaxy.guess`): "These galaxies are already sorted. What is the rule for the hoop? Tap the picture!"
5. A right tap: "Yes! The rule is: {rule}!" (the existing `sort.guessyay`). If an edge-on galaxy is on the board, the pet adds `sortgalaxy.edgeguess`: "The edge-on one could go either way, so it fits too."
6. End of round 3 (`sortgalaxy.done`): "You sorted galaxies like a sky scientist! We live in a spiral galaxy." (Source: [NASA Space Place, What is a galaxy?](https://spaceplace.nasa.gov/galaxy/en/), which the study cites for the three shapes and our galaxy's shape.)

## Misses, hints and glow

Critter Sort's rules, re-voiced for galaxies:

- Round 1: a definite galaxy in the wrong place is **one miss** with a boing, a hop back to the grass and a reason naming what it shows: "This galaxy has no arms. It is a smooth oval." / "This one has arms but no bar across the middle." / "This one has clumps and no set shape, so it is not a smooth oval." (`sortgalaxy.isnot.{arms,bar,oval,patchy}`, each with a `{kind}`-free picture reason, since the galaxies have no names). A correct mat drop gets the existing rustle and no extra line. Putting anything back on bare grass is free.
- Two misses light the existing `hintFor` glow on the galaxy she just missed, in its right place, or on the next unplaced definite galaxy. The glow and `nextToSort` **never pick the edge-on galaxy** while a definite one is unplaced; when it is the last one left, the hint and bot put it on the mat. One hint, as today.
- Rounds 2–3: a wrong sign tap is one miss with level 4's reasons, using only definite galaxies: "But this galaxy has arms, and it is not in the hoop." / "But this galaxy is in the hoop, and it has no bar." (`sortgalaxy.notguess.{in,out}`; `{rule}` slot). Two wrong taps make the right sign larger, as at level 4 (one hint).
- The pet never calls a galaxy wrong; only its place changes. "Either place is fine" is said every time the edge-on one is placed, so she hears it as an answer, not a lucky escape.

## Logic (`logic.ts`) and shared rules

- `src/learning/sorting/rules.ts` gains `GalaxyRule = 'arms' | 'bar' | 'oval' | 'patchy'` in the `Rule` union with `RULE_WORDS` entries, a `SortGalaxy { kind: GalaxyKind; turn: number; size: number; tint: 0 | 1 }` and an optional `galaxy?: SortGalaxy` on `SortCritter`, as `plant` and `thing` were added. `galaxyValue(kind, rule): boolean | null` reads `GALAXY_KINDS`; `fits(c, rule)` returns `galaxyValue(...) === true` (false without a galaxy).
- A new `accepts(c, rules, place, mode)` is the one judge of a drop: true when `place` equals `placeOf(c, rules, ...)`, or when the critter is a galaxy whose value for `rules[0]` is `null` and `place` is the hoop or the mat. The scene's drop check, completion and the reason lines go through it. For every existing cast `accepts` is exactly today's `placeOf` comparison (a rule test pins that).
- `consistent(critters, placed, rule)` checks a guess diagram counting definite galaxies only; `makeGalaxyRound(plan, rng, round, avoid?)` deals round 1's sort and rounds 2–3's guess boards, retrying until the stated constraints hold, as `makeThingRound` and `makePlantRound` do.
- `hasNeitherMat` becomes round-aware for this plan only (`true` in round 1, `false` in rounds 2–3); the builder may do this with a small `roundMode(plan, round)` helper rather than widening `SortMode`. `nextToSort` and `hintFor` skip a galaxy whose value is `null` while a definite one is unplaced.
- `SortPlan.cast` widens to `'plants' | 'things' | 'galaxies'`, and `SortPlan` gains `sortFirst?: boolean`.

## Rule tests (`logic.test.ts`)

Over many seeds:

- round 1: the sign is arms or bar; exactly one `edge`; at least two definite fits and two definite misfits; three or more kinds; a bar round has a plain `spiral`; the worked example fits;
- rounds 2–3: exactly one offered sign is consistent (counting definite galaxies only); each wrong offer has a definite galaxy in the wrong place; round 3's rule differs from round 2's; all four rules occur as the true rule across seeds;
- the table: `edge` is `null` for arms and bar and definite for oval and no set shape; every other kind is definite for every sign; `barred` fits arms;
- `accepts` takes the edge-on galaxy in the hoop and on the mat under arms and bar, and rejects it in the hoop under oval and no set shape; for critters, plants and things `accepts` equals the old comparison;
- `nextToSort` completes round 1 with no misses and places the edge-on galaxy last; `hintFor` after two misses never points at it while a definite galaxy is unplaced;
- levels 1–14's plans, pools and orders are unchanged, and school's order puts 15 right after 4.

## Voice, how-to and grown-ups

- `voice.ts`: `sortgalaxy.sort`, `sortgalaxy.example`, `sortgalaxy.edge`, `sortgalaxy.guess`, `sortgalaxy.edgeguess`, `sortgalaxy.notguess.{in,out}`, `sortgalaxy.isnot.{arms,bar,oval,patchy}`, `sortgalaxy.done`, and the four rule words; every line under 180 characters, any line with a slot slotted; `node scripts/content-barrels.mjs`. Device speech until clips are rendered.
- `howto.ts`, level-scoped (from 15 to 15): "Sort the galaxies by their shape. A galaxy seen from its edge can go either way!" and, for the guess rounds, level 4's large-sign hint line.
- `describeLevel` from the plan name: "Galaxy shapes: sort galaxy pictures by arms, a bar, a smooth oval or no set shape, then guess the rule; one seen edge-on fits either way".
- `coplayHint` gains a level-15 sentence: "Hold a plate flat, then turn it to its edge: can you still see the pattern on it?" No off-screen card; the study's page tools need a reviewer.
- The [Critter Sort page](../games/critter-sort.md) gets its Grows into line and a design note; the [dive](../deep-dives/critter-sort.md#build-slices-in-order) its built line.

## Open decisions

1. **Colour as a clue** (blue-white arms full of young stars, gold ovals of old ones; the CESAR case's third step). Default: not now. It is a claim about what is inside, needs the study's named reviewer, and would be a later level with its own definition.
2. **Invent your own groups first** (CESAR's first step), with level 10's pick-the-signs board and galaxy signs. Default: not now; a possible later level after this one is played.
3. **A journal entry** ("Galaxies I sorted"). Default: none; this level files nothing.
4. **Pre-K.** Default: none. The edge-on idea is the point of the level, and pre-K's levels never accept two places.

## Build and checks

One slice, one PR, at the [new levels](../../AGENTS.md#verification-budget) tier with one new rule (accepted both ways): typecheck, the rule tests above, Critter Sort's upright test, one filtered Critter Sort play at level 15 (round 1 with the edge-on galaxy placed on the mat and one wrong drop, then a guess round) with one portrait phone screenshot (390×844), `fingerdemo` at 15 for `school`, and `npm run build` because the shared rules and sign files change. Then `npm run game-docs`, the dive's built line, the astronomy study's slice-7 row and a verification entry.
