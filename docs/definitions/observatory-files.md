# Observatory Files: the first chart case (definition)

Defined 2026-11-30 as slice 5 of the [space study](../deep-dives/subjects/space.md#build-slices-in-order), alongside [Moon Window 7–8](moon-window-evidence.md). The study asked whether one invented chart-alignment case earns Observatory Files its own game. **Verdict: yes.** This file holds that test, the model, the first two cases built 2026-12-01 ([game page](../games/observatory-files.md); step arrows and lettered jumps stand in for a dragged dial, as allowed below), and **level 3 (*The season file*, defined 2026-12-01, not yet built)** from slice 5 of the [astronomy study](../deep-dives/subjects/astronomy.md#build-slices-in-order).

## The test: its own game, or a mode of another?

AGENTS: extend an existing game when the meaningful action is the same; make a new one when the learning or interaction warrants it. The study's own rule was that if the case reduces to tapping photos of a clue, it belongs in Photo Safari.

| Nearest game | Its action | Why the chart case is different |
| --- | --- | --- |
| [Moon Window 8](moon-window-evidence.md#level-8-what-could-it-be) | Place the Moon on its path; the window shows its lit amount | The same evidence logic (keep two explanations until a record rules one out), but a different model and control. Here the sky turns as one piece behind a fixed horizon, and what shows depends on that turn and on where the watcher stands. The Moon model has no occlusion and no viewpoint |
| [Photo Safari Field notes](photo-safari-field-notes.md) | Photograph the deciding clue | Nothing here is photographed. The deciding act is turning the chart and switching the viewpoint to see what each candidate predicts |
| [Shadow Play](../games/shadow-play.md) (Lantern Lake) | Turn a cut-out to change its shadow's width | A turning control, but it teaches projection of one object. The chart case teaches a reference frame: the patterns keep their places on the chart while the land masks them differently |
| Jar Clues, Key It Out, Truth Bridge (Lantern Lake) | Read clues and eliminate candidates | Logic over stated facts. Here each candidate's prediction must be produced by setting the model, which is the learning |
| Day by Day, Timeline Trail | Order times | No spatial model of a turning sky |

The interaction (turn a sky chart and change the viewpoint until the model agrees with two watchers' records) and the learning (a reference frame: the sky turns, the land does not, and where you stand changes what is hidden) have no home in an existing game. The [astronomy study](../deep-dives/subjects/astronomy.md#candidates-and-recommended-order) already plans three more case types on the same set-until-agree control (Season, Cluster, Two-view files), so the game has a ladder beyond this case. A search of `docs/games/` for dial, rotate and align (2026-11-30) found 19 pages, all of them turning a piece to fit (Tangram Town, Shape Sorter, Block Garden), a dial setting a value (Day by Day, Puddle Lens) or a word in passing; none turns a model until it agrees with records.

**Placement**, from the 2026-10-23 decisions in the [space](../deep-dives/subjects/space.md#decisions-for-the-developer) and [astronomy](../deep-dives/subjects/astronomy.md) studies: home **Lantern Lake**, whose `lands.ts` comment already keeps a grown-up puzzle there when it opens its smallest levels to `school`. Bands **`grownup`** (levels 1–2) and the top of **`school`** (level 1 only, for ages 11–12). No middle band, no new land, no saved casebook. ID `observatory-files` (no existing game or ID uses it).

## The model (`logic.ts`)

Everything is invented. No real star, constellation, cultural name, date or place is drawn or named.

- **The chart:** a round sky disk turning about a **still star** at its centre. Three invented patterns sit on it: the **Zigzag** at 0° (straight up from the still star), the **Ring** at 135° and the **Ladder** at 225°. Angles go counterclockwise from up, so 90° is left and 270° right.
- **The turn:** a dial with eight settings `h = 0..7`. Setting `h` turns every pattern by `45h` degrees counterclockwise. The settings are "later in the night" steps; no clock time is shown or spoken. The toy turns counterclockwise because the northern sky does when you face the still point. The building session checks that claim against a cited source before the how-to card says it; until then the card says only that this sky turns one way.
- **Where each pattern sits:** at angle `a = (start + 45h) mod 360`: 0 high, 45 up-left, 90 left, 135 low-left, 180 low, 225 low-right, 270 right, 315 up-right.
- **Two viewpoints, two masks:**
  - **The dock:** a tree on the left hides 90°, and the hill hides 135°, 180° and 225°.
  - **The hilltop:** standing higher, only 180° is under the hill, and there is no tree.
- A pattern **shows** when its angle is not hidden by the viewpoint's mask. A **record** is a watcher's drawing of what showed, and where.

**Every setting** (Z the Zigzag, R the Ring, L the Ladder):

| h | From the dock | From the hilltop |
| --- | --- | --- |
| 0 | Z high; R, L under the hill | Z high, R low-left, L low-right |
| 1 | Z up-left, L right; R under the hill | the same; R under the hill |
| 2 | L up-right; Z behind the tree, R under the hill | Z left, R low-right, L up-right |
| 3 | R right, L high; Z under the hill | Z low-left, R right, L high |
| 4 | R up-right, L up-left; Z under the hill | the same; Z under the hill |
| 5 | R high; Z under the hill, L behind the tree | Z low-right, R high, L left |
| 6 | Z right, R up-left; L under the hill | Z right, R up-left, L low-left |
| 7 | Z up-right; R behind the tree, L under the hill | Z up-right, R left; L under the hill |

## Level 1, *The worked case* (`school` top, `grownup`)

Three candidates, each a dial notch with a viewpoint flag: **A** (h 3, dock), **B** (h 4, dock), **C** (h 5, hilltop).

| Record | Says | Survivors among A, B, C | Survivors among all 16 |
| --- | --- | --- | --- |
| Record 1 (a watcher's drawing) | The Ring and the Ladder showed; the Zigzag did not | A, B | (3, dock), (4, dock), (4, hilltop) |
| Record 2 | The Ladder was straight above the still star | A | (3, dock) |

C fails record 1 because from the hilltop at h 5 the Zigzag shows low-right. After record 1, A and B both fit; record 2 decides. The answer is **A**, and it is also the only one of all sixteen settings that fits both records.

## Level 2, *The open case* (`grownup`)

Three candidates: **D** (h 1, dock), **E** (h 7, dock), **F** (h 2, hilltop).

| Record | Says | Survivors among D, E, F | Survivors among all 16 |
| --- | --- | --- | --- |
| Record 1 | The Zigzag showed | D, E, F | many |
| Record 2 | The Ring did not show | D, E | (0, dock), (1, dock), (7, dock), (1, hilltop) |

After both records, **D and E both fit**: *Can't tell* is right. The level then asks which next question would help, from three:

| Next question | D (h 1, dock) | E (h 7, dock) | Helps? |
| --- | --- | --- | --- |
| Was the Ladder showing? | yes (right) | no (under the hill) | yes |
| Was the Ring behind the tree? | no (under the hill) | yes | yes |
| Was the Zigzag showing? | yes | yes | no |

Either helpful question decides the case: its answer is drawn as a third record and names **E** (the Ladder was not showing; the Ring was behind the tree). The unhelpful question is free and answered ("Yes. Both still fit."), as Moon Window 8's same-time note is.

## Level 3, *The season file* (`grownup`)

Defined 2026-12-01 for `grownup` only, taking the next free ID **3** (`LEVELS.grownup` becomes `1..3`; `LEVELS.school` stays `1..1`). It uses the same dial-and-records control, the same three invented patterns, the same two viewpoints and the same sixteen-setting visibility table as levels 1–2.

**What changes from levels 1–2:** instead of turning later in the same night, the watchers go out at the **same watch-hour** on different **season steps** around the year (`h = 0..7`, each an eighth of a full seasonal turn, moving every pattern 45° counterclockwise about the still star). No real star, constellation, month or calendar date is drawn or named.

**Scope note against the astronomy study:** the [astronomy study](../deep-dives/subjects/astronomy.md#deeper-models-what-each-extension-must-state) also sketched a tilted-globe daytime seasons model (four orbit positions, two hemispheres, midday Sun height, light spread and day-length bars). Because `observatory-files` was built around the night-chart-and-horizon dial, level 3 stays on this chart-and-records control; any tilted-globe daylight model remains separate (per the study's rule that a case unable to share the set-until-agree control goes elsewhere, never drawing or saying "the side facing the Sun has summer").

Three candidates: **G** (h 5, dock), **H** (h 7, hilltop), **I** (h 5, hilltop). Both opening records lie face up at the start (`openAtStart: 2`).

| Record | Says | Survivors among G, H, I | Survivors among all 16 |
| --- | --- | --- | --- |
| Record 1 | The Ring showed | G, H, I | 11 settings (`0/hilltop`, `2/hilltop`, `3/dock`, `3/hilltop`, `4/dock`, `4/hilltop`, `5/dock`, `5/hilltop`, `6/dock`, `6/hilltop`, `7/hilltop`) |
| Record 2 | The Ladder did not show | G, H | `(5, dock)`, `(6, dock)`, `(7, hilltop)` |

Candidate **I** shares season 5 with **G**, but from the hilltop there is no tree to hide the Ladder at 90°, so Record 2 rules out **I**. Candidate **G** survives because the dock's tree hides the Ladder at 90°, while **H** survives because by season 7 the chart has turned the Ladder to 180° under the hill even from the hilltop.

After both records, **G and H both fit**: *Can't tell* is right and opens three next questions (here **only one** helps):

| Next question | G (h 5, dock) | H (h 7, hilltop) | Helps? | Unhelpful reply |
| --- | --- | --- | --- | --- |
| Was the Ring showing? | yes (0°) | yes (90°) | no | "Yes. Both still fit." (`observatory.useless`) |
| Was the Zigzag showing? | no (225°, under hill) | yes (315°) | **yes** | — |
| Was the Ladder showing? | no (90°, behind tree) | no (180°, under hill) | no | "No. Both still fit." (`observatory.useless.no`) |

The true setting is **G** (`answer: 0`, `(5, dock)`). Asking the one helpful question (`Was the Zigzag showing?`) draws a third record `{ p: 'zigzag', show: false, cover: 'hill' }` (rendered with the existing cross mark on the record card; `fits` checks `cover === 'hill'`). That leaves **G** alone among the candidates, and `(5, dock)` is also the only one of all sixteen settings that fits all three records.

**Words, how-to and checks for level 3:**
- Add `observatory.instruct.3` ("Same hour, different seasons. Two watchers drew what they saw. Turn the sky and switch where you stand: which setting fits both drawings, or can’t you tell yet?") and `observatory.useless.no` ("No. Both still fit.", used when an unhelpful question is false for the surviving candidates rather than reusing `observatory.useless`). Keep the `observatory.` prefix outside `PREFIXES` (device speech).
- Add a level-3 step in `howto.ts` (`{ from: 3, to: 3, text: 'Same hour, different seasons: can’t tell while two fit, then pick the one question that tells them apart.' }`) and a `describeLevel(3)` line in `logic.ts`, without naming real stars or calendars and without claiming northern-sky turn direction until a building session cites a source.
- Same `layout.ts` targets (≥ 100 units), `CaseRound` accounting, and `autotouch()` (visit G, H, I once, then follow `hintAction()`).
- **Rule tests:** `LEVELS.grownup` is `1..3` (`school` stays `1..1`); `CASES[3]` survivor sets after Record 1 (`G, H, I` / 11 of 16), after Records 1–2 (`G, H` / 3 of 16), and after Record 3 (`G` / `5/dock` alone of 16); only question 1 (`Was the Zigzag showing?`) passes `helps`; claiming `I` is one miss against Record 2; `hintAction()` finishes with 0 misses and 0 hints.
- **Build check tier:** existing-game extension: `npm run typecheck`, `observatory-files` rule tests with `barrels.test.ts` and `game-docs.test.ts`, `npm run format:check`, `npm run lint`, one filtered `observatory` play at level 3 (wrong claim on `I`, one unhelpful question, one hint, finish), `fingerdemo` at level 3, and one upright phone screenshot.

## How she plays

- **The scene:** the night sky above a horizon strip with the hill, and the tree when at the dock. The chart turns behind the horizon. A large dial under it (drag with `drag.ts`, or step arrows) turns the chart one setting at a time; a viewpoint toggle (a dock picture and a hilltop picture) swaps the mask. The three candidates are marked as lettered notches on the dial, each with its viewpoint picture.
- **Records** are drawn cards along the top: each shows the horizon from its viewpoint with the patterns the watcher saw, or a crossed-out pattern for one that did not show.
- **Trying is free:** turning, switching viewpoint and jumping to a candidate notch never count.
- **Claims** use the [Trackway Tales](trackway-tales.md) and [Photo Safari Field notes](photo-safari-field-notes.md#misses-and-hints) rule, as Moon Window 8 does. Claim cards: one per candidate, plus *Can't tell*. While more than one candidate fits every open record, *Can't tell* is right and a fitting candidate is free ("It might be. So might another."). A candidate that an open record rules out is **one miss**, and the scene sets itself to that candidate with the contradicting record outlined. Once one candidate survives, it finishes the case; *Can't tell* is then one miss.
- **Level 1 flow:** record 1 is open at the start, record 2 is face down. *Can't tell* (or two misses) opens record 2. Level 2 flow: both records are open; *Can't tell* opens the three next questions.
- **Hints:** after two misses the target (the *Can't tell* card, a helpful question, or the survivor) glows: one hint. Show a hint does the same and counts one, at most one per case. Adaptation is the shell's rule.
- **Finish:** the chart turns to the answer and both records light; `ctx.finish({ misses, hints })`.

## Words, screen, registration

- **Words:** prefix `observatory.`, **outside `PREFIXES`** in `scripts/voice-clips/clips.mjs` (device speech, no clip rendering in the build). Grown-up wording: no "brain training" and no claim about real stars.
- **Screen:** grown-up targets at least 64 (school 100); the dial is at least 300 across. Upright phone first: records along the top, the sky and horizon in the middle, the dial and claim cards below. Sideways: sky left, records and cards right. `landLayout` pages Lantern Lake rather than shrinking.
- **Registration:** challenge *logic*; skills evidence, reference frames, models; one land (Lantern Lake); a how-to card, ghost finger (turn to each candidate, *Can't tell*, open the next record, claim the survivor), and a game page.
- **Rule tests:** the visibility table above from the model; for each case, survivors after each record match the tables; the deciding record or question leaves exactly one; following `hintAction` finishes without a miss; accounting as Moon Window 8.
- **Check tier:** new game: typecheck, unit tests, one filtered scripted play of levels 1 and 2 with one wrong claim and one hint, one upright phone screenshot, `fingerdemo`, and `npm run build` (registration and lands change).

## Later

The Cluster and Two-view files from the [astronomy study](../deep-dives/subjects/astronomy.md#candidates-and-recommended-order) remain to be defined on their own (each only where the dial-and-records control fits; any tilted-globe daylight seasons case stays separate). Seeded cases (beyond these three authored ones) need a generator that proves a unique answer or a true ambiguity; that is the build's choice to defer.
