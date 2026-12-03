# School and upper-school challenge lines on the At-home card (definition)

Defined 2026-12-03 from the [off-screen companions study](../deep-dives/subjects/off-screen-companions.md#build-slices-in-order), slice 6 (its [audience table](../deep-dives/subjects/off-screen-companions.md#an-answer-for-every-audience), rows S and U). It follows the built [per-band lines](off-screen-lines.md) and [At-home card](at-home-card.md), and freezes one small build: a **Going further** line under a school child's idea for five build games (Chain Reaction, Light Lab, Seesaw Balance, Bouncy Launch, Block Tower), plus one new school *Try* for Light Lab so it has a sentence the line can stand on. Strings and one card field; no new band, no save field, nothing to press. Talk-about lines (slice 5), printable cards (7) and a middle-band surface are out of scope.

**Status: built 2026-12-03** (PR #2698), as defined: every open decision took its default, and the five lines and Light Lab's school *Try* are word for word as below. As built, the card idea's field is `challenge` and the panel paragraph is `data-at-home-challenge`; the rule tests sit in `src/content/athome.test.ts` (the Light Lab per-band shape is covered by the existing `offscreen.test.ts` check).

Re-audited on `origin/main` at `223abacd`. The five games and what they show a school child today:

| Game (bands) | School *Try* today | Notes at school (`athome.ts`) |
| --- | --- | --- |
| Block Tower (lap–school) | Its own `school` line (PR #1006): two towers from the same blocks, wide and narrow, guess which stands taller | A `school` pair |
| Bouncy Launch (lap–school) | Its own `school` line (PR #1006): a book ramp, mark the landing with a sock, tilt and guess the new spot | A `school` pair |
| Seesaw Balance (lap–school) | Its `all` line: two cups on a coat hanger, add spoons or coins until it hangs level | A `school` pair |
| Chain Reaction (pre-K–school) | One plain string for both bands: a book ramp, change one part, predict, try | A `school` pair |
| Light Lab (pre-K–school) | One plain string: a mirror bouncing a sunbeam, or a torch through glass and foil | None: mirror, sun and torch are [deferred classes](at-home-card.md#as-built) |

So four of the five already have the study's S rung (a build with a result, predicting first) and notes that fit it. What none has is the U rung: **a question to investigate with a table, or teaching it to someone younger** (the study's "two ramps, three heights"). This definition adds that rung, and gives Light Lab an S rung first.

## Upper school without a new band

`Band` ends at `school` (about 6 to 12), and the profile's optional birth month and year (`src/progress/profiles.ts`) is not read by the page. The study's U row (about 9 to 12) therefore has no key to hang a line on, and this definition does not add one: no band, no age rule, no M surface (the study rules M out).

The rung is instead **offered beside the school line, to every school-band child**, labelled as more for whoever wants it: the grown-up reading the page is the one who knows whether a six-year-old or a ten-year-old is in front of them. Nothing on the page says which age a line is for, and nothing measures her against it. (Alternatives in [open decisions](#open-decisions).)

## What the grown-up sees

At a profile whose play band for the game is `school` (`playBand(mod.bands, band)`, the same rule as *Try*), an idea from one of the five games gains one paragraph after *Say* (or after *Try* where there is no *Say*), before the source line:

> **Going further:** Make a table for a book ramp one, two and three books high. Write a guess for each, then roll and count the distance in footsteps.

At every other band, at a `grownup` profile, and for every other game, the idea is exactly as today. The line does not change which three ideas the card picks (the starters at school stay Bounce Back, Jelly Drums and Pixel Pictures, none of which has one), so a *Going further* line appears only when one of the five was played this week. Nothing is ticked, counted, unlocked or due.

## The lines

Each passes the lines' own rules as they stand in `src/content/offscreen-rules.ts` (checked while writing this page, through `wordPattern`): `EVERY_BAND`, `UNDER_3`, `DEFERRED_CLASSES` and the notes' measuring words, and each is at most 140 characters. Household things only: blocks, books, a ball, cups, a coat hanger, spoons, a toy, a ruler, paper.

| Game | Kind | *Going further* line |
| --- | --- | --- |
| Block Tower | Teach someone younger | "Teach a younger child to build a tower that stands: give tips in words only, and let the younger one place every block." |
| Bouncy Launch | A table of three tries | "Make a table for a book ramp one, two and three books high. Write a guess for each, then roll and count the distance in footsteps." |
| Seesaw Balance | A table of three weighings | "Hang a cup from each end of a coat hanger. Make a table of how many spoons level one, two and three blocks, guessing each first." |
| Chain Reaction | Change one thing at a time | "Make a table: change only the ramp's height, then only the ball, then only the start spot. Guess, roll and write which moved it most." |
| Light Lab | A table of three heights | "Make a table: hold the toy one, two and three hand-widths above the table, guess the shadow's width first, then measure it with a ruler." |

Why these: each is the game's own action taken one step further off screen. Block Tower's school line already compares two towers, so its rung is the study's other U move, teaching; a tower of blocks is safe beside a younger child, and the line gives the younger one the hands-on part. Seesaw's rung keeps the hanger and turns the game's school weighing (blocks level a mystery box, so the blocks are its weight) into a table; spoons and blocks only, no coins, so the line is fine if a younger child is near. Chain Reaction's is the "change one variable" habit its notes already watch for. Bouncy Launch and Light Lab measure three tries, which is the study's table.

**Light Lab's new school *Try*.** Light Lab's line names a mirror, a sunbeam and a torch, all deferred until a reviewer, and the 2026-10-23 decision drafts no new sun line. A ceiling light already on in the room is not a new light source, nothing gets hot in a hand, and no class is named, so the build adds:

- `offScreen: { all: <today's line, unchanged>, school: 'Hold a toy under a ceiling light and lift it toward the light. Guess first: will its shadow on the table grow or shrink?' }` (120 characters).

Its pre-K band keeps today's sentence. Light Lab still gets **no Notice or Say**: the notes' rule test requires the *Try* at every band the game lists to avoid the deferred classes, and its pre-K line does not. Its idea at school is *Try*, *Going further* and the source line. If the build's reviewer read disagrees about the ceiling light, Light Lab's row is dropped and the other four ship (see [open decisions](#open-decisions)).

The four other games' school *Try* lines and school notes are unchanged; the new line sits on top of them and was written to follow each school *Try*.

## The contract (`src/content/athome.ts`)

- **Table.** `AT_HOME_CHALLENGES: Record<string, string>` beside `AT_HOME_NOTES`, keyed by game ID, one string each (school only, so no band map). The same reasons as the notes table: wording is revised together and a batch touches no game folder. The one game-folder edit is Light Lab's `offScreen` in `src/games/light-lab/index.ts`.
- **Resolver.** `atHomeChallengeFor(mod, band, childName, table = AT_HOME_CHALLENGES): string | null`: `null` unless the game has an entry, `playBand(mod.bands, band)` is `school`, and `offScreenFor(mod, band, childName)` is not `null` (a withheld *Try* withholds the rung); otherwise the line with `{name}` filled as `offScreenFor` does (none of the five uses it today).
- **Card.** `AtHomeIdea` gains `challenge: string | null`, set by the same `idea(...)` builder from `atHomeChallengeFor`; `atHomeCard`'s input gains an optional `challenges` table for tests, as it has `notes`. Selection, order and the kit line do not change; the kit stays derived from *Try* lines only.
- **Panel.** `atHomeSection` prints `<p data-at-home-challenge><strong>Going further:</strong> …</p>` after the note paragraphs, through `esc`. No other markup changes.
- **Save.** None. Nothing under `src/progress/` changes.

## Rule tests (`src/content/athome.test.ts`, `src/content/offscreen.test.ts`)

- **Table shape.** Every `AT_HOME_CHALLENGES` key is a registered game that lists `school` and has an `offScreen` line; every line is non-empty and at most 140 characters.
- **Wording.** Every line passes `EVERY_BAND`, `UNDER_3` (a teaching line may put a younger child beside it), `DEFERRED_CLASSES` and the notes' measuring words; none names a pronoun for her or states a benefit (brain, attention, smarter, school readiness).
- **Safe *Try*.** For every game with a challenge, the resolved *Try* **at school** passes `DEFERRED_CLASSES` (this is what Light Lab's new line makes true).
- **Resolver.** A line at `school` for each of the five; `null` at pre-K (Chain Reaction, Light Lab), at lap (Block Tower), at `grownup`, and for a game without an entry; a stub game with `offScreen: { all: '…', school: null }` and a challenge gives `null`.
- **Card.** With Block Tower played two days ago at a school profile, its idea carries the challenge; at a pre-K profile the same history gives none; the nothing-played starters at every band are unchanged from today (the existing starter tests keep passing untouched).
- **Light Lab's line.** `offScreenFor(lightLab, 'school', …)` is the new sentence and `offScreenFor(lightLab, 'prek', …)` today's; the existing per-band shape test (keys only for listed bands, band entries at most 140 characters) covers the new key.
- **Proof the tests bite.** During the build, put "must" into one challenge line and "torch" into Light Lab's school *Try*, watch each fail, then restore.

## Check tier

**Strings plus a small panel change, kept light:** `npm run typecheck`, `npx vitest run src/content/athome.test.ts src/content/offscreen.test.ts src/games/light-lab`, and `npm run build` (a shared content file and the panel change). No browser suite: `athome` counts `data-at-home-idea` blocks, which this leaves alone, and the starters carry no challenge. One upright screenshot at 390 logical pixels wide of a school test profile with a seeded Block Tower round is optional. No game, `fingerdemo`, `world` or offline run: no game interaction, navigation, persistence or asset changes.

Not established by any of this: whether a family reads or uses a line, whether a school child takes up a table, and the safety of any line beyond the classes it avoids.

## Docs at closeout (the build's)

The study's slice 6 marked built; this page's status and any as-built differences; DESIGN.md's per-band grown-up text row gains `atHomeChallengeFor` and its grown-ups' page paragraph the *Going further* line; Light Lab's page notes its new school line; a verification entry. README and GAMES.md stay unchanged (no game behaviour).

## Open decisions

Each has a default the build takes; none waits on anyone.

1. **Who sees the upper-school rung.** Default: every school-band child, offered as *Going further*, because the band is the only age the page reads and the grown-up knows the child. Alternatives: read the profile's optional birth month and year and show it from about age 9 (a new reader of the profile index, and nothing for a profile set by start band alone); or show it once she reached the game's top school level (ties an off-screen line to a grade, which the rules discourage).
2. **Light Lab's ceiling-light line.** Default: add it, since it names no deferred class and introduces no light source. Alternative: withhold Light Lab's row until a reviewer looks at light lines, shipping the other four.
3. **One line per game, school only.** Default: one string, no band map; a second rung, or lines for more build games (Marble Run, Bridge Builder and the like), is later content under the same rules, five at a time.
4. **Label.** Default: "Going further". It names more to try without naming an age or a level.
