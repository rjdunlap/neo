# Workshop Detective, level 3: we cannot tell (definition)

**Status:** defined 2026-12-05 (docs only). Build line in [Next ten](../ready/next/2299-workshop-detective-level-3-we-cannot-tell.md). **Claimed:** `agy/workshop-detective-3` for level 3. Adds level 3 after [the three-note case](workshop-detective-2.md), so grown-ups run 1–3 (`LEVELS.grownup = { min: 1, max: 3 }`). Levels 1 and 2 keep their rules, looks and lines. This is the last of [level 1's later proposals](workshop-detective.md#build-batch) that does not need Sorting Machine checked first. The band stays `grownup` only, so the READY line's "school" is out of date: the game has no school band.

`describeLevel(3)`: "Two levers joined: decide when no test can tell the notes apart".

## What changes

Level 2's bench lamp has three levers and three notes, each saying its own lever sets the light. At level 3, a carved wooden **peg joins two neighbouring levers** on some lamps. Flipping either joined lever flips both, so those two levers are always up together or down together. A tag on the peg reads "These two move together."

On a joined lamp, the notes of the two joined levers predict the same light for every setting the levers can make. If the lamp follows one of those two levers, testing can rule out the free lever's note, but nothing on this bench can tell the joined pair's notes apart. The honest answer is **"We cannot tell."** If the lamp follows the free lever, one test settles it, as at level 2. Lamps without a peg play exactly like level 2.

One meaning per level: "We cannot tell" means **no setting these levers can make would give the notes that still fit different lights**. It never means "I have not tested enough yet". Pressing it while a test that would separate the fitting notes is still available is a miss that names that test.

The learning is the study's last inquiry step: some explanations cannot be separated with the tests available, because two possible causes always change together (a confound). A careful investigator then says what the records support and no more.

## The lamp, the looks and the rule

A round draws one of twelve looks with `ctx.rng`: level 2's two trios (shell, feather, leaf; star, moon, sun) and six shade colours. The shade fixes the peg, and the look fixes the lamp's rule, so a lamp that looks the same always behaves the same. On a pegged lamp whose light follows the joined levers, the rule is "bright when the joined levers are up": the game holds no hidden "true" note between the two, because no record could ever reveal one.

| Shade | Peg | Shell trio lit by | Star trio lit by |
| --- | --- | --- | --- |
| blue | left two (P, Q) | the joined levers | the joined levers |
| pink | left two (P, Q) | leaf (R) | the joined levers |
| green | right two (Q, R) | the joined levers | star (P) |
| orange | right two (Q, R) | the joined levers | the joined levers |
| teal | none | shell (P) | sun (R) |
| lavender | none | feather (Q) | star (P) |

Six looks end in "we cannot tell" and six close on one note: two of those are pegged lamps lit by the free lever and four are unpegged. A scratch enumeration (all twelve looks, every subset of the available setups) confirmed that the notes still fitting once no test can split them do not depend on which tests were tried or in what order. The splitting-test walk ends after one test on every pegged lamp and at most two on an unpegged one.

**Setups.** A pegged lamp can make four setups (joined pair down or up, times the free lever), and the record bench holds at most four cards. An unpegged lamp has level 2's eight. The opening records are again all down (dim) and all up (bright), which every note fits, and the levers stay latched until that Check passes.

## Marks, Check and the new claim

Each note keeps *fits* and *ruled out*, and **Check** answers marks exactly as level 2's `check3` does: `open`, `narrowed` (two still fit; on a pegged pair the pet adds "Can any setting tell them apart?", free) or `close`, and wrong marks name the first wrong mark.

A third button, **We cannot tell**, sits between Help and Check. It is latched like the levers until the opening Check passes (a tap wiggles the latch and says "Check the notes first.", free). When it is pressed:

| Marks | Notes still fitting | Verdict |
| --- | --- | --- |
| Incomplete | any | Free: "Mark every note first." |
| Wrong | any | The same miss as a wrong Check, naming the first wrong mark |
| Right | the joined pair, no setup splits them | **Right, the case closes:** "The [a] and [b] levers move together, so no test can tell their notes apart. We cannot tell." |
| Right | two or three, a setup splits them | Miss: "[Setup] would tell the [a] note from the [b] note. Try it." It names the first splitting setup in the hint order below |
| Right | one | Miss: "The records tell: only the [note] note fits." |

Check with right marks on a single fitting note closes the case as at level 2. Check with right marks on the inseparable pair does not close it: only the claim does.

**Misses.** One per distinct wrong answer within a record state, where an answer is the action (Check or We cannot tell) with its mark set, and the state is the set of notes still fitting. Repeating an answer in the same state replays its explanation, free. Free moves are unchanged from level 2: flipping levers, any try, repeats, card taps, marks and incomplete answers.

**Hints**, each counted once per step and state, for the first unmet step: (1) before the opening Check, every note's prediction beside the opening records; (2) after it, with all three fitting, the first setup in `SETUPS3` order that the lamp can make and that splits the fitting notes (on a pegged lamp, the joined pair up and the free lever down, or the reverse), with each note's forecast on its card; (3) the first mark that differs from what the records show; (4) two notes left that a setup can split: level 2's step 4, the first of them up alone; (5) the joined pair left with the right marks: glow the peg and both joined levers and say "The [a] and [b] levers move together. No setting can tell their notes apart." The player then presses We cannot tell. From a fresh lamp, following hints closes the case in at most five hints (four on a pegged lamp), and no hint says "we cannot tell" before the free lever's note has been ruled out by a record.

**Completion.** Either closing answer finishes the round once through the shell with the round's misses and hints, one sticker. A "we cannot tell" close and a one-note close are worth the same: both are what the records support.

## Layout, art and voice

Reuse `round3.ts` and `benchLayout3`, adding the peg and the third button rather than copying the scene. Upright: Help, We cannot tell and Check in one row under the note cards, each at least 64 units (We cannot tell may be the widest); the levers and Try it keep 100. Sideways: the three buttons stay in the right column. A layout test checks the three-button row on the captioned small phone, portrait strip and landscape rail, as level 2's does.

The peg is a short carved wooden bar across the two lever handles in the paper cut-out and crayon outline style ([ART-STYLE](../ART-STYLE.md)), drawn on the handles so it moves with them, with the small tag beside it. The peg itself, not a colour, shows which levers are joined. A tap on either joined lever flips both, with one click sound. The how-to card shows a pegged lamp: both levers moving together, one test ruling out the free note, then We cannot tell.

New lines go under a new `lamp4.` prefix, written per trio and peg the way `lamp3.` lines are (the joined-pair closing line, the peg hint, the "would tell" miss for each splitting setup, "only the [note] fits"), plus `lamp4.start` ("Some levers are joined. If no test can tell two notes apart, say so.") and the peg tag. Before writing them, the building session checks `scripts/voice-clips/clips.test.mjs`: if it flags slot-free lines under an unrendered prefix, it slots the lever names instead. They use device speech until the clips are rendered. A unit test checks every verdict, miss and hint the level can produce has its lines.

## Build checks

Unit tests (with `logic3`'s style): the look table (each shade's peg, each look's rule, six "cannot tell" and six one-note looks, the same look always giving the same rule); the available setups (four on a pegged lamp, eight without; a joined lever's flip moves both); every reachable record set's fitting notes, and that the inseparable end state never depends on test order; the We cannot tell table in every state, including the miss when a splitting setup remains; miss counting per answer and state; the hint walk from every reachable state closing within five hints; voice coverage; `LEVELS.grownup` max 3 and `describeLevel(3)`. Levels 1 and 2 stay covered by their unchanged tests.

Browser: one filtered `workshopdetective` play of level 3 on a pegged "cannot tell" lamp at 390 × 844 with captions: press We cannot tell too early once (a miss naming the splitting test), try it, mark, press We cannot tell and finish with one sticker; then a one-note pegged lamp closing by Check. A phone screenshot of the pegged bench and `fingerdemo` at level 3.

## Source check

Under the study's decision 4 the closing wording was checked against university science-teaching pages. UC Berkeley's *Understanding Science* [fair-tests guide](https://undsci.berkeley.edu/fair-tests-a-do-it-yourself-guide/) explains that a test only tells you about a factor if other factors are not changing along with it, and Berkeley Statistics' [*Does treatment have an effect?*](https://www.stat.berkeley.edu/%7Estark/SticiGui/Text/experiments.htm) describes confounding: when two possible causes always vary together, the data cannot separate their effects. The joined levers are that situation in miniature. The lamp and its peg are invented game rules, so no fact about them needs a source. Closing a case shows that the player recognised, for this lamp, that no available test could separate two explanations. It is not evidence about inquiry skill in general, and the grown-ups' wording makes no such claim.
