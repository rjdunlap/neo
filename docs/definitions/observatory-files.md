# Observatory Files: the chart cases, the cluster file, the two-view file, the new file and the new worked case (definition)

Defined 2026-11-30 as slice 5 of the [space study](../deep-dives/subjects/space.md#build-slices-in-order), alongside [Moon Window 7–8](moon-window-evidence.md). The study asked whether one invented chart-alignment case earns Observatory Files its own game. **Verdict: yes.** This file holds that test, the model, the first two cases built 2026-12-01 ([game page](../games/observatory-files.md); step arrows and lettered jumps stand in for a dragged dial, as allowed below), and **level 3 (*The season file*, defined and built 2026-12-01)** from slice 5 of the [astronomy study](../deep-dives/subjects/astronomy.md#build-slices-in-order), **level 4 (*The cluster file*, defined and built 2026-12-01)** from its slice 6, **level 5 (*The two-view file*, defined and built 2026-12-01)** from the rest of that slice, **level 6 (*The new file*, defined 2026-12-06, built 2026-12-07)**, seeded cases from a proven bank, and **level 7 (*The new worked case*, defined 2026-12-07)**, seeded files with level 1's face-down second drawing.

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

## Level 4, *The cluster file* (`grownup`)

Defined 2026-12-01 for `grownup` only, from slice 6 of the [astronomy study](../deep-dives/subjects/astronomy.md#build-slices-in-order) (its Cluster file; the Two-view file stays undefined). It takes the next free ID **4** (`LEVELS.grownup` becomes `1..4`; `LEVELS.school` stays `1..1`). The control is the same: a dial of eight notches, lettered candidate notches, records along the top, claim cards with *Can't tell*, and three next questions. What the dial sets is different: the **age** of an invented star cluster, not a turn of the sky.

### The model

Everything is invented: no real cluster, star, mass or age is drawn or named.

- **The cluster:** stars that all formed together from one cloud, of three invented **masses**: big, middle and small. Every star of one mass looks the same at a given age, so the model tracks three looks, not single stars. The scene draws two big, three middle and four small stars at fixed invented spots.
- **The age dial:** notches `h = 0..7`, young to old. Its label, always on screen and spoken once with the instruction: **"A model: millions of years squeezed into a slide."** No notch shows a number of years, and none is spoken. Unlike the sky, age does **not wrap**: the back arrow stops at 0 and the on arrow at 7 (the scene's step clamps at level 4 where it wraps mod 8 at levels 1–3), and jumping to a lettered notch moves straight there.
- **Three looks:** **steady** (shining evenly; NASA's long main-sequence phase), **swollen** (puffed up into a giant) and **finished** (done shining as before). The table of invented, ordered stage times stands in for real values:

| Mass | Steady | Swollen | Finished |
| --- | --- | --- | --- |
| Big | 0–1 | 2 | 3–7 |
| Middle | 0–3 | 4–5 | 6–7 |
| Small | 0–6 | 7 | — |

**Every age** (big / middle / small):

| h | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Look | steady / steady / steady | steady / steady / steady | swollen / steady / steady | finished / steady / steady | finished / swollen / steady | finished / swollen / steady | finished / finished / steady | finished / finished / swollen |

Ages 0 and 1, and ages 4 and 5, draw the same snapshot: the model cannot tell those notches apart, and no candidate sits on them.

**What the table claims, and its source check.** Under the 2026-10-23 decision in the [astronomy study](../deep-dives/subjects/astronomy.md#decisions-for-the-developer), the defining session's check against cited sources stands in for the unnamed reviewer. Checked 2026-12-01 against [NASA: Stars](https://science.nasa.gov/universe/stars/) (page last updated 2026-08-12), which calls the main sequence "the longest phase of a star's life", describes a star that has run out of core hydrogen puffing up into a giant, and says mass "determines how rapidly it runs through its supply". The [OpenStax star clusters page](https://phys.libretexts.org/Bookshelves/Astronomy__Cosmology/Astronomy_2e_(OpenStax)/22%3A_Stars_from_Adolescence_to_Old_Age/22.03%3A_Star_Clusters) supports one cluster showing many stages at once. So the table claims only orders: steady is each mass's longest stage, and a bigger mass swells and finishes strictly sooner. It claims no durations, and the words *main sequence*, *red giant*, *white dwarf*, *supernova*, *neutron star* and *black hole* are not used on screen or in speech. NASA gives different endings by mass (a white dwarf after a planetary nebula for smaller stars, a supernova for massive ones), so **finished** is drawn the same for every mass: a small, faint, grey-white dot with a thin ring. The how-to card's note says the model does not show how each star finishes.

### The screen at level 4

- **The sky disk** becomes the **cluster window**: the same circle, not turning, showing the cluster at the dial's age. Each star sits in a **mass ring** whose size gives its mass (three sizes); the look inside it gives its stage. Steady: a round dot (palette blue-white for big, yellow for middle, orange for small). Swollen: a larger, softer orange-red disk that spills past its ring. Finished: the faint dot above. Changing the age redraws the looks with a short tween; no star moves.
- **The horizon, tree and hill** are not drawn.
- **The dock and hilltop slots** hold a fixed **mass legend** instead: three rings, big to small, each with its steady dot. They are not buttons (no hit area), so the slots' sizes do not matter as targets. The arrows, notches and claim cards keep their level 1–3 boxes (all at least 100, above the `grownup` 64), upright and sideways.
- **Records** are snapshot cards: each shows the rings of one mass with the look the watcher saw, under a camera-frame corner mark. A record says only that one fact.
- **The next questions** are three **"Look closer"** cards, one per mass ring with a magnifier, in the notches' places as at levels 2–3.

### The case

Three candidates on the age dial: **J** (age 2), **K** (age 3), **L** (age 4). Both opening records lie face up at the start (`openAtStart: 2`).

| Record | Says | Survivors among J, K, L | Survivors among all 8 ages |
| --- | --- | --- | --- |
| Record 1 | The small stars were steady | J, K, L | 0–6 |
| Record 2 | The big stars had finished | K, L | 3–6 |

**J** fails record 2 because at age 2 the big stars are only swollen. After both records, **K and L both fit**: *Can't tell* is right and opens the three Look-closer choices (only **one** helps):

| Look closer at | K (age 3) | L (age 4) | Helps? | Reply when it does not help |
| --- | --- | --- | --- | --- |
| A big star | finished | finished | no | "Finished in both. Both still fit." (`observatory.same.finished`) |
| A middle star | steady | swollen | **yes** | — |
| A small star | steady | steady | no | "Steady in both. Both still fit." (`observatory.same.steady`) |

The true age is **K** (`answer: 1`, age 3). Looking closer at a middle star draws a third record, *the middle stars were steady*. That leaves **K** alone among the candidates, and age 3 is the only one of all eight that fits all three records. Claiming **L** after that is one miss against record 3; claiming **J** at any point is one miss against record 2.

### Logic (`logic.ts`)

The build keeps `CaseRound`'s accounting unchanged and gives it a second kind of case rather than a second round class:

- A star fact `{ mass: 'big' | 'middle' | 'small'; look: 'steady' | 'swollen' | 'finished' }` beside the chart's `Fact`, and `lookOf(mass, h)` reading the table above (`STAGES: Record<Mass, { swells: number; finishes: number }>`, with the small star's `finishes` past the dial).
- `Case` gains `kind: 'chart' | 'cluster'`. A cluster case's candidates are `Setting`s whose `view` is fixed (`'dock'`) and ignored: the legend replaces the toggle, `sameSetting` compares `h` alone for a cluster case, and the scene never changes `view` at level 4.
- `factHolds` dispatches on the fact's shape; `answerFor` on a cluster question returns the mass's real look at the true age; `helps` is unchanged (it compares answers across survivors). A cluster question asks `{ mass, look: <the answer at the first survivor> }` only to name its mass; its reply line comes from the look shared by the survivors, not from yes/no.
- `caseFor` clamps to `1..4`, `CASES[4]` is `CLUSTER`, and `describeLevel(4)` reads: "The cluster file: set an invented cluster's age until the model matches two snapshots; say you can't tell while two ages fit, then look closer at the star that tells them apart".

### Words, how-to and checks for level 4

- **Voice** (prefix `observatory.`, outside `PREFIXES`: device speech, no clip): `observatory.instruct.4` ("These stars all formed together, and bigger stars change sooner. Set the age until the model matches the snapshots, or say you can't tell yet."), `observatory.age` ("A model: millions of years squeezed into a slide."), `observatory.instruct.look` ("Which star would tell the two ages apart?"), `observatory.same.finished`, `observatory.same.steady` and `observatory.same.swollen` ("Swollen in both. Both still fit.", for completeness; this case does not use it), and `observatory.snapshot` ("A snapshot of one kind of star: steady, swollen or finished."). Two lines replace their chart wording at level 4: `observatory.right.age` ("That's it! Only {letter} fits every snapshot.") and `observatory.done.age` ("Case closed. The model and the snapshots agree."). `observatory.notch`, `might`, `miss`, `cant.ask`, `cant.miss`, `decides` and `hint` are reused as they are.
- **How-to:** `{ from: 4, to: 4, text: 'Set the cluster’s age: bigger stars change sooner. Can’t tell while two ages fit, then look closer at the star that tells them apart.' }`. The card's note gains one sentence: "The cluster's ages and stages are an invented model; it does not show how each kind of star finishes."
- **Same accounting and ghost finger:** `autotouch()` jumps to J, K and L once, then follows `hintAction()` (*Can't tell*, the middle star, claim K).
- **Rule tests:** `LEVELS.grownup` is `1..4` (`school` stays `1..1`); the every-age table from `lookOf`; steady is the longest stage of each mass that finishes on the dial, and big swells and finishes strictly before middle, middle before small; `CASES[4]` survivors after record 1 (J, K, L / ages 0–6), after records 1–2 (K, L / 3–6) and after the middle-star answer (K / age 3 alone); only the middle-star question passes `helps`, and the other two return the shared look (finished, steady); claiming J is one miss against record 2; `hintAction()` finishes with 0 misses and 0 hints; levels 1–3 tests stay unchanged.
- **Build check tier:** existing-game extension with a new screen state: `npm run typecheck`, `observatory-files` rule and upright tests with `barrels.test.ts` and `game-docs.test.ts`, `npm run format:check`, `npm run lint`, one filtered `observatory` play at level 4 (wrong claim on J, one unhelpful Look closer, one hint, finish, and the arrows stopping at 0 and 7), `fingerdemo` at level 4, and one upright phone screenshot showing the legend and the age label.

## Level 5, *The two-view file* (`grownup`)

Defined 2026-12-01 for `grownup` only, from slice 6 of the [astronomy study](../deep-dives/subjects/astronomy.md#build-slices-in-order) (its remaining half, the Two-view file). It takes the next free ID **5** (`LEVELS.grownup` becomes `1..5`; `LEVELS.school` stays `1..1`). The control is the same as level 4's: a dial of eight notches that does not wrap, lettered candidate notches, records along the top, claim cards with *Can't tell*, and three next questions. The dial sets how much **dust** an invented cloud puts in the way, and the two viewpoint buttons become two **views**: what eyes see, and infrared.

**Does the set-until-agree step survive?** Yes. The study allowed a fallback (a Photo Safari-style view choice) if setting the cloud's depth could not carry the case. Here it does: the visible-light records narrow the depth to two notches, and at those notches a cloud with young stars inside and an empty cloud look the same to eyes. Setting the dial to each candidate and switching views shows what each one predicts, and only then does the choice of view matter. The case stays in Observatory Files.

### The model

Everything is invented: no real cloud, star, distance or image is drawn or named, and no picture claims "this is what it looks like".

- **The cloud** sits in the middle of the window. Three invented **background stars** lie behind it, a bright, a middle and a faint one, at fixed spots. A candidate also says whether there are **young stars inside** the cloud (two small stars at its heart) or none.
- **The dust dial:** notches `h = 0..7`, thin to thick. Its label is always on screen and spoken once with the instruction: **"A model: how much dust the light must cross."** No notch shows a number. Like the age dial, it does **not wrap**: the arrows stop at 0 and 7, and a lettered notch jumps straight there.
- **Visible light** (what eyes see): a background star shows while the dust is thinner than its brightness can get through. The faint star shows at notches 0–1, the middle star at 0–3 and the bright star at 0–5. Young stars inside, when there are any, are as faint as the faint star: they show at 0–1 only.
- **Infrared:** dust lets infrared through far more easily than visible light. In this model no notch hides anything in infrared, so every background star shows, and the young stars show whenever the candidate has them. The window is labelled a model, and the claim is only that order (infrared gets through dust that blocks eyes' light), never an amount.
- A **setting** is a notch and an inside flag: sixteen in all (eight notches, inside or empty). Switching the view never changes the setting; it only changes what the window draws.

**Every notch** (what eyes see; infrared shows everything there is):

| h | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Bright star | shows | shows | shows | shows | shows | shows | hidden | hidden |
| Middle star | shows | shows | shows | shows | hidden | hidden | hidden | hidden |
| Faint star | shows | shows | hidden | hidden | hidden | hidden | hidden | hidden |
| Young stars inside (if any) | show | show | hidden | hidden | hidden | hidden | hidden | hidden |

Notches 0 and 1, 2 and 3, 4 and 5, and 6 and 7 draw the same picture to eyes. As with level 4's ages 0–1 and 4–5, the model cannot tell the two of a pair apart.

**The source check.** Under the 2026-10-23 decision in the [astronomy study](../deep-dives/subjects/astronomy.md#decisions-for-the-developer), the defining session's check against cited sources stands in for the unnamed reviewer. Checked 2026-12-01 against [NASA: Infrared Waves](https://science.nasa.gov/ems/07_infraredwaves) (page last updated 2023-08-03), whose "Seeing through dust" section says infrared can pass through dense regions of gas and dust with less scattering and absorption, that dense gas clouds block young stars' visible light, and that an infrared view reveals "the baby stars behind the column of gas and dust". The same page says our eyes cannot see infrared. So the model claims only that order. The words *extinction*, *wavelength band*, *nebula* and *protostar* are not used on screen or in speech, and no warm-dust glow is drawn: that source supports dust glowing in infrared only around young stars, which the case does not need.

**The colour legend** is the game's own convention, not a claim about any telescope: infrared cannot be seen, so its picture is drawn in **colours we chose, in wavelength order**, shorter infrared bluer and longer infrared redder. NASA's [How are Webb's full-colour images made?](https://science.nasa.gov/mission/webb/science-overview/science-explainers/how-are-webbs-full-color-images-made) is a pointer for the same practice, but the defining session read its colour-ordering wording only through a summary, so neither the card nor the speech quotes or cites it. In the infrared view the stars are drawn blue-white (the short end of the legend) and the cloud as a faint, dim red outline (the long end), so every colour on screen sits on the legend.

### The screen at level 5

- **The window** shows the cloud, not turning: a soft dark shape in the visible view and a faint red outline in the infrared view, with the background stars and (for an inside setting) the young stars drawn per the table. Changing the notch or the view redraws with a short fade; nothing moves.
- **The horizon, tree and hill** are not drawn.
- **The view buttons** take the dock and hilltop slots: an **eye** (visible light) and an **infrared** button (a camera with a red-to-blue stripe). They are buttons, as the viewpoints are at levels 1–3, at least 100 across upright and sideways, and switching is free.
- **Two labels, always on screen at level 5, both inside the window and neither a button:** the dust dial's label along the window's foot, where level 4's age label sits, and the **colour legend** along its top edge, a short blue-to-red stripe with "shorter" and "longer" under its ends and the words **"Infrared: colours we chose, in wavelength order."** The legend stays in both views, so it is on screen whenever an infrared picture is, including an infrared record card. No target moves or shrinks.
- **Lettered notches** each show the dust notch and an inside picture (two small stars in a cloud, or an empty cloud), as levels 1–3 show a viewpoint picture.
- **Records** are photo cards: each shows one star (or the cloud's heart) with an eye or the infrared mark, and a tick if it showed or a cross if it did not. A record says only that one fact. The opening records are both eye photos.
- **The next questions** are three **"Look again"** cards in the notches' places, as at levels 2–4, each with its view mark and a pointer to where it looks.

### The case

Three candidates on the dust dial: **M** (notch 4, young stars inside), **N** (notch 4, empty) and **O** (notch 2, young stars inside). Both opening records lie face up at the start (`openAtStart: 2`).

| Record | Says | Survivors among M, N, O | Survivors among all 16 |
| --- | --- | --- | --- |
| Record 1 (eye photo) | The bright star showed | M, N, O | 12 settings (notches 0–5, inside or empty) |
| Record 2 (eye photo) | The middle star did not show | M, N | `4/inside`, `4/empty`, `5/inside`, `5/empty` |

**O** fails record 2 because at notch 2 the middle star still shows to eyes. After both records, **M and N both fit**: at notch 4 the dust hides young stars from eyes, so a cloud with stars inside and an empty one look the same. *Can't tell* is right and opens the three Look-again choices (only **one** helps):

| Look again | M (4, inside) | N (4, empty) | Helps? | Reply when it does not help |
| --- | --- | --- | --- | --- |
| With eyes, at the cloud's heart | nothing shows | nothing shows | no | "No. Both still fit." (`observatory.useless.no`) |
| In infrared, at the cloud's heart | young stars show | nothing shows | **yes** | none |
| In infrared, at the faint star behind | shows | shows | no | "Yes. Both still fit." (`observatory.useless`) |

The true setting is **M** (`answer: 0`). Looking again in infrared at the cloud's heart draws a third record, *young stars showed inside, in infrared*. That leaves **M** alone among the candidates. Among all sixteen settings, `4/inside` and `5/inside` fit all three records: the records settle that stars are inside, not which of the pair of notches the dust sits at, and no candidate sits at notch 5. Claiming **N** after the third record is one miss against it; claiming **O** at any point is one miss against record 2.

### Logic (`logic.ts`)

As at level 4, `CaseRound`'s accounting stays unchanged and the case is a third kind rather than a new round class:

- `CaseKind` gains `'cloud'`. A cloud `Setting` carries an optional `inside: boolean`; its `view` is fixed (`'dock'`) and ignored, and `sameSetting` for a cloud case compares `h` and `inside`. The scene keeps its own `light: 'visible' | 'infrared'` state for the view buttons; it is never part of a setting or a candidate.
- A cloud fact `{ light: 'visible' | 'infrared'; star: 'bright' | 'middle' | 'faint' | 'inside'; show: boolean }` beside `Fact` and `StarFact`, with `isCloudFact`. `cloudShows(light, star, s)` reads the table above (`GONE: { bright: 6, middle: 4, faint: 2, inside: 2 }` in visible light; nothing gone in infrared; `inside` needs `s.inside`). `factHolds` dispatches on the fact's shape.
- `answerFor` on a cloud question returns the fact as it holds at the true setting (show true or false); `helps` is unchanged. An unhelpful cloud question returns `{ kind: 'useless', yes }` as a chart question does, so the existing `observatory.useless` and `observatory.useless.no` lines answer it.
- `caseFor` clamps to `1..5`, `CASES[5]` is `TWO_VIEW`, and the scene's arrow step clamps for every kind but `'chart'` (today it clamps only for `'cluster'`). `describeLevel(5)` reads: "The two-view file: set an invented dust cloud until the model matches two photos; say you can't tell while two settings fit, then choose the view that can see inside the cloud".

### Words, how-to and checks for level 5

- **Voice** (prefix `observatory.`, outside `PREFIXES`: device speech, no clip): `observatory.instruct.5` ("A dust cloud hides part of the sky. Set how much dust is in the way until the model matches the photos, or say you can't tell yet."), `observatory.depth` ("A model: how much dust the light must cross."), `observatory.instruct.view` ("Which look could tell if there are stars inside?"), `observatory.eye` ("What eyes see."), `observatory.infrared` ("Infrared. Eyes can't see it, so we chose colours in wavelength order."), `observatory.photo` ("A photo of one star, with eyes or in infrared: a tick if it showed, a cross if it did not."), `observatory.pick.dust` ("Set the dust to one of the lettered notches first."), `observatory.right.view` ("That's it! Only {letter} fits every photo.") and `observatory.done.view` ("Case closed. The model and the photos agree."). `observatory.notch`, `might`, `miss`, `cant.ask`, `cant.miss`, `useless`, `useless.no`, `decides` and `hint` are reused as they are.
- **How-to:** steps `{ from: 5, to: 5, text: 'The arrows set the dust, thin to thick; the eye and infrared buttons change only the picture.' }` and `{ from: 5, to: 5, text: 'Can’t tell while two settings fit, then choose the look that can see inside the cloud.' }`; the level 4 arrow step stays `4..4`. Finish: `{ from: 5, to: 5, text: 'The one setting that fits every photo, claimed with the tick.' }`. Note for `5..5`: the level 4 note's accounting sentence with "photo" for "snapshot", then "The dust and its effect are an invented model; the infrared colours were chosen in wavelength order, and no picture shows what a real cloud looks like."
- **Same accounting and ghost finger:** `autotouch()` jumps to M, N and O once (switching to infrared once on the way), then follows `hintAction()` (*Can't tell*, the infrared look at the heart, claim M).
- **Rule tests:** `LEVELS.grownup` is `1..5` (`school` stays `1..1`); the every-notch table from `cloudShows`, and every star and the inside stars showing at every notch in infrared; each background star is hidden to eyes from a notch no earlier than a fainter star's; `CASES[5]` survivors after record 1 (M, N, O / 12 of 16), after records 1–2 (M, N / the four settings above) and after the infrared answer (M / `4/inside` and `5/inside`); only the infrared-heart question passes `helps`, the eye question answers no and the infrared-faint question yes; claiming O is one miss against record 2; `hintAction()` finishes with 0 misses and 0 hints; levels 1–4 tests stay unchanged.
- **Build check tier:** existing-game extension with a new screen state: `npm run typecheck`, `observatory-files` rule and upright tests with `barrels.test.ts` and `game-docs.test.ts`, `npm run format:check`, `npm run lint`, one filtered `observatory` play at level 5 (wrong claim on O, the unhelpful eye look, one hint, finish, the arrows stopping at 0 and 7, and one switch to infrared), `fingerdemo` at level 5, and one upright phone screenshot showing the infrared view with its legend.

## Level 6, *The new file* (`grownup`): seeded cases

Defined 2026-12-06 from this file's [Later](#later) note (Next ten line 2329). Built 2026-12-07 (PR #2902), the bank matching every pool count below. The five authored files play the same case every time. Level 6 gives grown-ups a **new sky-chart file each round**, picked by the round's seed from a **bank** that the rules below build and the rule tests prove case by case. It takes the next free ID **6** (`LEVELS.grownup` becomes `1..6`; `LEVELS.school` stays `1..1`; no level is renumbered). It uses level 2's flow and screen unchanged: both drawings open at the start, *Can't tell* while two fit, three questions, then the claim. Nothing new is drawn and nothing is saved: no casebook, and a replay is a new seed.

**Why the sky chart only.** The three case kinds were each enumerated under the rules below (2026-12-06, a scratch count using `logic.ts`'s own `fits`, `answerFor`, `helps` and `CaseRound`):

| Kind | Rules 1, 2, 4 and 6, with "one candidate left" as the unique answer | Rule 3 as written (one of sixteen) | Adding rule 5 |
| --- | --- | --- | --- |
| Sky chart (levels 1–3) | 810 | 421 | **374**, the level 6 bank |
| Cluster (level 4) | none | none | — |
| Dust cloud (level 5) | 9,626 | none: eyes see the notches in pairs and infrared sees every notch alike | — |

The dust-cloud model is too coarse for rule 3: its records can single out one of three candidates but never one of all sixteen settings (the authored level 5 also leaves `4/inside` and `5/inside`), and no seeded cluster file survives rule 4. The sky chart meets every rule, so level 6 holds to the standard levels 1 and 3 already meet. A seeded cluster or cloud file stays in [Later](#later).

### What a seeded file is

A file is three distinct sky-chart settings (the **truth** T, the **decoy** D and the **outlier** X, from the sixteen `h`/viewpoint settings), two open drawings and three questions.

- **Drawings** are one plain fact each, as at levels 2 and 3: a pattern showed, or it did not (`{ p, show }`). Both are true at T.
- **Questions** come from the twelve facts the record card can draw: showed, did not show, straight above the still star (`at: 0`, the up arrow) and behind the tree (`cover: 'tree'`), for each of the three patterns. A hill cover (in an answer) is drawn as a plain cross.

A file enters the bank only when all of these hold:

1. **The opening narrows.** All three candidates fit drawing 1; T and D fit drawing 2 and X does not, so claiming X is one miss outlining drawing 2 (as I at level 3 and F at level 2). Drawing 2 also cuts the sixteen settings that fit drawing 1, so neither drawing is idle.
2. **A true ambiguity.** After both drawings exactly T and D fit, so *Can't tell* is right. Four, seven or eight of the sixteen settings fit at that point (15, 287 and 72 files), so the ambiguity is real in the model and not only among the letters.
3. **A unique answer.** Exactly one offered question helps (`helps` over T and D). Its answer (`answerFor`, from T), together with the two drawings, leaves T alone among the three, and alone among all sixteen settings, even when a hill cover in the answer is read as the plain cross the card draws. So the picture decides on its own. A question that tells T and D apart but fails the sixteen-setting test is never offered.
4. **Every question is worth asking.** Each offered question has answers that differ among the sixteen settings that fit both drawings. No question repeats a drawing or asks something it already settles (such as "Was the Ring showing?" after a drawing crossed the Ring out). The two unhelpful ones would tell some settings apart, just not T and D. They are answered and free as before ("Yes. Both still fit." or "No. Both still fit."). A file therefore needs at least two such unhelpful questions besides its helpful one (the build found the pool counts below hold only with this made explicit).
5. **The kind of question is not the clue.** Under rules 1–4 the helpful question is almost always a straight-above question (405 of the 421 files). So a file enters the bank only when it can also offer a second, unhelpful straight-above question about another pattern. At least two of the three questions then carry the up arrow, and "ask the arrow" is never enough.
6. **Never an authored file.** The set of three settings differs from the candidates of levels 1, 2 and 3.

**Pool counts** (the build's tests pin them): **374** files pass all six rules. Counting each choice of the unhelpful pair, they offer **1,004** different question sets. Every one of the 374 has exactly one helpful question. The helpful question asks about the Zigzag in 132 files, the Ring in 131 and the Ladder in 111. Every file passes the `CaseRound` proof below.

**Known lean, and why it is harmless.** In 359 of the 374 files the truth is a hilltop setting, and in 267 the outlier is a dock setting. Neither lean helps a guess. Claiming a candidate that still fits is free and finishes nothing ("It might be. So might another."). The file can only be closed by the helpful question's answer, and claiming the outlier is still the one miss. Only *Can't tell* and finding the helpful question are scored. Rule 5 keeps the second of those honest, and the first depends only on the drawings.

**What rule 4 removes,** for example: after the drawings "the Ring did not show" and "the Ladder showed", the questions "Was the Ring showing?" and "Was the Ladder hidden?" are already answered, so no file offers them.

### The seed

`seededCase(rng)` in `logic.ts`, from the round's `ctx.rng`:

1. Pick one of the 374 files uniformly. The bank is built at first use by enumerating T, D and X dial-first (as `ALL_SETTINGS`), then drawing 1, then drawing 2. The order is fixed, so a seed always means the same file.
2. Take its one helpful question, then one unhelpful straight-above question (uniform among that file's), then one more unhelpful question (uniform among the rest).
3. Shuffle the three questions into the question slots, and shuffle T, D and X across the letters **P**, **Q** and **R** (letters no authored file uses). `answer` is wherever T lands.

`caseFor(6)` takes the rng (the authored levels ignore it), and `CaseRound` gets the seeded `Case` through its constructor. Start again (`restart`) keeps the same file. A new round is a new seed.

### Logic (`logic.ts`)

- `LEVELS.grownup` becomes `1..6`. `seededBank()` is memoized and returns the 374 files (the settings and drawings, with each file's helpful question and its unhelpful questions split into straight-above and other). `seededCase(rng)` returns an ordinary `Case` with `level: 6`, `kind: 'chart'` and `openAtStart: 2`.
- `describeLevel(6)`: "The new file: a fresh invented case each round; say you can't tell while two settings fit, then find the one question of three that tells them apart". It is fixed text and never builds a case, so it needs no rng (today's `describeLevel` reads `caseFor(level).level`, which must not draw a seeded file for level 6).
- Nothing else in `CaseRound`, `answerFor` or `helps` changes. Levels 1–5 play exactly as now.

### Words, how-to and checks for level 6

- **Voice** (prefix `observatory.`, outside `PREFIXES`: device speech, no clip): `observatory.instruct.6`, "A new file. Two watchers drew what they saw. Turn the sky and switch where you stand: which setting fits both drawings, or can't you tell yet?" Everything else is reused: `notch`, `might`, `miss`, `cant.ask`, `instruct.ask`, `useless`, `useless.no`, `decides`, `right`, `hint` and `done`.
- **How-to:** each step, finish line and note now ranged `1..3` gets a matching `6..6` entry. Add the step `{ from: 6, to: 6, text: 'A new file each round: can’t tell while two fit, then pick the one question that tells them apart.' }`.
- **Ghost finger:** `autotouch()` is unchanged. It jumps to each candidate once, then follows `hintAction()`, which suits any seeded file.
- **Rule tests:**
  - The bank has exactly 374 files and 1,004 question sets. Each file meets rules 1–6, checked directly: survivors among the three after each drawing, the four-to-eight survivors of sixteen, one helpful question deciding one of sixteen with a hill cover read as a cross, every question unsettled by the drawings, a second straight-above question, and no authored candidate set.
  - For every file, a `CaseRound` proof: claiming X first is one miss against drawing 2; claiming T or D is free; following `hintAction()` from the start finishes with 0 misses and 0 hints; both unhelpful questions answer `useless`.
  - Over seeds 0–999, `seededCase` gives each of P, Q and R the answer at least 250 times and puts the helpful question in each slot at least 250 times. At least two of the three questions always carry the up arrow.
  - `LEVELS.grownup` is `1..6` and `school` stays `1..1`. The tests of levels 1–5 stay unchanged.
- **Build check tier:** new levels on an existing interaction: `npm run typecheck`, the `observatory-files` rule and upright tests with `barrels.test.ts` and `game-docs.test.ts`, `npm run format:check`, `npm run lint`, one filtered `observatory` play at level 6 (a wrong claim on the outlier, one unhelpful question, one hint, finish), `fingerdemo` at level 6, and one upright phone screenshot.

## Level 7, *The new worked case* (`grownup`): seeded, with a face-down drawing

Defined 2026-12-07 from this file's [Later](#later) note (Next ten line 2509). Built 2026-12-07 ([PR #2936](https://github.com/rjdunlap/neo/pull/2936)). Level 6 seeds level 2's flow. Level 7 seeds **level 1's flow**: one drawing lies open, a second lies face down, *Can't tell* (or a second miss) turns it over, and the survivor is claimed. There are no questions. A **new file comes each round**, picked by the round's seed from a bank that the rules below build and the rule tests prove file by file. It takes the next free ID **7** (`LEVELS.grownup` becomes `1..7`; no level is renumbered). Nothing new is drawn and nothing is saved.

**Where it sits on the ladder.** Level 7 plays like level 1, so it is easier than levels 2–6. Under a plain `min..max` ladder, two smooth rounds at level 6 would step *down* to it. `LEVELS.grownup` therefore gets an **`order` of `[1, 7, 2, 3, 4, 5, 6]`**: after the authored worked case, a grown-up meets fresh worked cases before the open case. `LEVELS.school` stays `1..1`. Opening level 7 to the top of `school` (`order: [1, 7]`, 100-unit targets) stays in [Later](#later).

**Why drawing 1 holds two facts.** Each shape of drawing 1 was enumerated (2026-12-07, a scratch count using `logic.ts`'s own `fits`, `unsettled`, `sameSetting` and `CaseRound`, under rules 1–4 below):

| Drawing 1 | Files | Settings of sixteen that fit drawing 1 | Different truths | Drawing 2 kinds |
| --- | --- | --- | --- | --- |
| One plain fact | 1,054 | always 5 or 11 | 8 | straight above, behind the tree, did not show |
| **Two plain facts, about two patterns** | **955** (rule 2 removes 28) | **3, 4, 7 or 8** | **8** | **straight above 638, behind the tree 194, did not show 123** |
| Three plain facts, one per pattern (level 1's own shape) | 157 (rule 2 removes 28) | 3 or 5 | 4 | straight above only |

Level 1's own drawing names all three patterns. Seeded, that shape gives only four truths, two openings ("all three showed" in 132 files, "the Zigzag did not show, the others did" in 25) and an arrow every time, so rounds would repeat. One fact is too loose to feel like a drawing. Two facts give the widest range of openings (nine fact pairs), real ambiguity of three to eight settings, and all three kinds of deciding drawing. A watcher's drawing that names two patterns and leaves the third out is honest: a record says only what it draws.

### What a seeded worked file is

A file is three distinct sky-chart settings (the **truth** T, the **decoy** D and the **outlier** X, from the sixteen `h`/viewpoint settings) and two drawings.

- **Drawing 1** (open at the start) is two plain facts about two different patterns: each showed, or did not (`{ p, show }`).
- **Drawing 2** (face down) is one of the twelve facts the record card can draw (`CARD_QUESTIONS`): showed, did not show, straight above the still star (`at: 0`) or behind the tree (`cover: 'tree'`). It is drawn exactly as stated, never from a hill cover, so the card never has to read a hill as a cross.

A file enters the bank only when all of these hold:

1. **The opening narrows to two.** T and D fit drawing 1 and X does not. So claiming X is one miss outlining drawing 1 (as C at level 1), and claiming T or D is free ("It might be. So might another.").
2. **A true ambiguity.** At least three of the sixteen settings fit drawing 1, so *Can't tell* is right in the model and not only among the letters. (Three, four, seven or eight fit: 127, 393, 323 and 112 files.)
3. **A unique answer.** Drawing 2 holds at T and not at D, and drawings 1 and 2 together leave T alone of all sixteen settings. The picture decides on its own.
4. **Never an authored file.** The set of three settings differs from the candidates of levels 1, 2 and 3 (this removes 7 files).

**Level 6's rule 5 does not carry over.** At level 6 she *chooses* a question, so its kind could be a clue, and a second straight-above question had to be offered. Here drawing 2 is turned over, not chosen. Its kind tells her nothing before she checks it against T and D, so 638 straight-above drawings among 955 is no lean to guard against.

Drawing 2 is never idle: every one cuts the settings that fit drawing 1 down to one.

**Pool counts** (the build's tests pin them): **955** files pass all four rules, over **397** different sets of three settings and **8** different truths (`0/dock`, `0/hilltop`, `2/dock`, `3/dock`, `3/hilltop`, `5/dock`, `5/hilltop`, `7/dock`). Drawing 2 is straight above in 638 files (Zigzag 236, Ring 224, Ladder 178), behind the tree in 194 (Zigzag 62, Ring 71, Ladder 61) and a plain "did not show" in 123 (Zigzag 51, Ring 36, Ladder 36). It names the Zigzag in 349 files, the Ring in 331 and the Ladder in 275. Every file passes the `CaseRound` proof below.

**Known lean, and why it is harmless.** The truth is at the dock in 520 files and the hilltop in 435; the outlier is at the dock in 560. In 850 files drawing 2 also rules out the outlier, and in 105 the outlier fits drawing 2 and only drawing 1 rules it out. Neither helps a guess: claiming T or D before drawing 2 is free and finishes nothing, and claiming X is the one miss in every file.

### The seed

`seededWorkedCase(rng)` in `logic.ts`, from the round's `ctx.rng`:

1. Pick one of the 955 files uniformly. The bank is built at first use by enumerating T, D and X dial-first (as `ALL_SETTINGS`), then drawing 1's fact pairs (patterns in `PATTERNS` order, showed before did not), then drawing 2 in `CARD_QUESTIONS` order. The order is fixed, so a seed always means the same file.
2. Shuffle T, D and X across the letters **U**, **V** and **W** (no authored or level 6 file uses them). `answer` is wherever T lands.

It returns an ordinary `Case` with `level: 7`, `kind: 'chart'`, `records: [drawing 1, [drawing 2]]`, `openAtStart: 1` and `questions: []`. Start again (`restart`) keeps the same file and turns drawing 2 face down again. A new round is a new seed.

### Logic (`logic.ts`)

- `LEVELS.grownup` becomes `{ min: 1, max: 7, order: [1, 7, 2, 3, 4, 5, 6] }`; `school` stays `1..1`. It needs no `entryLevels`: that list only moves a saved entry level that a band's order leaves out, and `school`'s plain `1..1` already clamps a saved 7 to 1 (`clamp` in `src/progress/difficulty.ts`).
- `seededWorkedBank()` is memoized and returns the 955 files. `seededWorkedCase(rng)` deals one as above.
- **Three places that would misroute level 7 today, each a required change:** `caseFor` sends every `level >= 6` to `seededCase`, so it must send 6 to `seededCase` and 7 to `seededWorkedCase`; `describeLevel` clamps with `Math.min(6, …)`, which must become 7; and `game.ts`'s `INSTRUCT` table needs a 7 entry.
- `describeLevel(7)`: "The new worked case: a fresh invented case each round; one drawing lies face down until you say you can't tell, then claim the one setting that fits both". Fixed text, no rng.
- `CaseRound`, `answerFor`, `helps` and `hintAction` do not change. The face-down card and the second-miss opening already follow `revealed < records.length` (`game.ts` records row), not the level number. Levels 1–6 play exactly as now.

### Words, how-to and checks for level 7

- **Voice** (prefix `observatory.`, outside `PREFIXES`: device speech, no clip): `observatory.instruct.7`, "A new file. One drawing is open and one is face down. Turn the sky and switch where you stand: which setting fits, or can't you tell yet?" Everything else is reused: `notch`, `might`, `miss`, `right`, `hint` and `done`.
- **How-to:** the arrows and viewpoint steps, the finish line and the misses note now ranged `1..3` and `6..6` get a matching `7..7` entry. Add the step `{ from: 7, to: 7, text: 'A new file each round: can’t tell while two fit, and the face-down drawing turns over.' }`.
- **Ghost finger:** `autotouch()` is unchanged. It jumps to each candidate once, then follows `hintAction()` (*Can't tell*, then claim the survivor), which suits any seeded worked file.
- **Rule tests:**
  - The bank has exactly 955 files, 397 sets of three settings and 8 truths, with drawing 2's kinds and patterns as above (638, 194 and 123; Zigzag 349, Ring 331, Ladder 275). Each file meets rules 1–4, checked directly: the survivors among the three after drawing 1, three to eight of sixteen fitting drawing 1, drawing 2 true at T and false at D, T alone of sixteen after both, and no authored candidate set.
  - For every file, a `CaseRound` proof: claiming X first is one miss against drawing 1; claiming T or D is then free; claiming X again is the second miss, which turns drawing 2 over and counts one hint; D is then one miss against drawing 2 and T finishes. Separately, following `hintAction()` from the start finishes with 0 misses and 0 hints.
  - Over seeds 0–999, `seededWorkedCase` gives each of U, V and W the answer at least 250 times, and always deals `openAtStart: 1` with no questions.
  - `LEVELS.grownup` is `1..7` with the `order` above, `school` stays `1..1`, `caseFor(6)` still deals P, Q and R, and the tests of levels 1–6 stay unchanged.
- **Build check tier:** new levels on an existing interaction: `npm run typecheck`, the `observatory-files` rule and upright tests with `barrels.test.ts` and `game-docs.test.ts`, `npm run format:check`, `npm run lint`, one filtered `observatory` play at level 7 (a wrong claim on the outlier, *Can't tell*, a hint, finish), `fingerdemo` at level 7, and one upright phone screenshot.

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

The Cluster and Two-view files from the [astronomy study](../deep-dives/subjects/astronomy.md#candidates-and-recommended-order) are defined above as levels 4 and 5, which completes the study's three case types. Any tilted-globe daylight seasons case stays separate. Seeded sky-chart cases are defined above as [level 6](#level-6-the-new-file-grownup-seeded-cases). Seeded cluster and dust-cloud files are defined and built (2026-12-07) as [levels 8–9](observatory-files-seeded-cluster-dust.md) under the state-unique rule (72 cluster files, 1,011 dust-cloud files across 5,938 mixed question sets). A seeded worked case with a face-down second drawing, as at level 1, is defined above as [level 7](#level-7-the-new-worked-case-grownup-seeded-with-a-face-down-drawing). Opening level 7 to the top of `school` (`order: [1, 7]`, 100-unit targets) stays later.
