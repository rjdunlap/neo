# Workshop Detective, level 4: every lamp? (definition)

**Built:** 2026-12-09 ([PR #3046](https://github.com/rjdunlap/neo/pull/3046)); `scope.ts`, `round-scope.ts`, `benchLayoutScope`. Sideways the shelf strip sits at the top of the right column so the lamp keeps its height.

**Defined:** 2026-12-09, docs only, branch `claude/define-workshop-detective-scoped-claim` ([PR #3036](https://github.com/rjdunlap/neo/pull/3036)). It is the scoped-claim step from [level 1's later proposals](workshop-detective.md#build-batch) and comes after [level 3, *We cannot tell*](workshop-detective-3.md). Grown-ups would run 1–4 (`LEVELS.grownup = { min: 1, max: 4 }`). Levels 1–3 keep their rules, looks and lines. The band stays `grownup` only.

`describeLevel(4)`: "Three lamps on the bench: does one lamp's finding hold in every lamp?"

## What changes

Level 1's two-lever bench now holds **three lamps**, numbered 1, 2 and 3 on carved plates. Lamp 1's case is already closed: its records show which lever sets its light. A **finding card** states it: "In lamp 1, the shell lever sets the light." The question underneath asks whether that holds **in every lamp on the bench**. Two answer buttons, **Every lamp** and **Not every lamp**, close the case.

Lamps 2 and 3 each open with level 1's two confounded records: both levers down, dim; both levers up, bright. Both notes fit those records, so on their own they look like support for the finding but cannot tell it from its rival. A separating test (one lever up, the other down) on a lamp decides whether the finding holds there.

The learning is the study's step of claiming only what the records support, now about scope. What a test shows about one lamp is not evidence about another lamp. A claim about every lamp needs a deciding record on every lamp. One deciding record against the finding is enough to say *not every lamp*, even with another lamp still untested. A record the finding fits is evidence for it only if the rival note does not fit it too.

**One meaning per level.** "Every lamp" means the three lamps on this bench, a closed set the player can see, never lamps in general. The answers are judged on **what the records support**, never on a lamp's hidden rule. If lamp 3 is untested but happens to follow the same lever, *Every lamp* is still a miss. Neither answer means "we cannot tell": level 3's button does not appear, and there is no answer for "not tested enough yet". Testing more is the only way to get there, and it is always free.

## The lamps, the looks and the rule

Use level 1's lever pairs, shades and look table (`LOOKS`, `trueNote` in `logic.ts`) unchanged. Every lamp keeps the level 1 promise: a lamp that looks the same always follows the same rule, at this level and at level 1.

The three lamps on one bench share a **lever pair**, so "the shell lever" means the same carving on each, and they are three **different looks** of that pair. Their side (which lever is on the left) and shade may differ. In level 1's table, for each pair the shade alone decides the note: for shell and feather, blue and green follow the shell lever and pink and orange the feather lever; for star and moon, blue and orange follow the star lever and pink and green the moon lever. That gives four looks for each note in each pair. A lamp with the shell on the other side is still a shell lamp or a feather lamp by its shade, and the speech and pictures always name a lever by its carving, never by side.

**The draw**, all with `ctx.rng`:

1. a pair (two), then lamp 1's look from that pair's eight. Its true note is the **finding note**; the other is the **rival note**;
2. a bench kind, weighted 2 : 1 : 1 — **agree** (lamps 2 and 3 both follow the finding note), **one differs** (exactly one of them follows the rival), **both differ**;
3. lamps 2 and 3 from the matching looks, without repeating a look already on the bench, in a random order.

| Bench kind | Weight | Ordered choices for lamps 2 and 3 | Right answer once decided |
| --- | --- | --- | --- |
| Agree | 2 | 3 × 2 = 6 (the three other finding-note looks) | Every lamp |
| One differs | 1 | 3 × 4 × 2 = 24 | Not every lamp |
| Both differ | 1 | 4 × 3 = 12 | Not every lamp |

So half the benches end on *Every lamp* and half on *Not every lamp*, and on half of the *Not every lamp* benches only one of lamps 2 and 3 differs, so the order of testing matters. Lamps 2 and 3 are never identical to lamp 1 or to each other, so a player is never asked to test a lamp the promise already settles.

## The records and each lamp's status

**Lamp 1** opens with three records: both down, dim; both up, bright; and the setup with the finding lever up and the other lever down, bright. That third record rules out the rival note in lamp 1 and is cited on the finding card ("record 3"). Lamp 1's levers work and its tries are free, but lamp 1 can never change status.

**Lamps 2 and 3** open with the two opening records only. The levers are never latched at this level: level 1 has already asked "can these records decide?", and the question here is different.

A lamp's **status** comes from the distinct setups tried on it so far:

- **open:** only opening setups, so both notes fit every record of that lamp;
- **fits:** a separating record that the finding note fits and the rival does not;
- **rules out:** a separating record that the rival note fits and the finding note does not.

A second separating try on a lamp agrees with the first, adds its card and says nothing more. A repeated setup lights its existing card ("Same setup, same light. A repeat adds nothing new."). A lamp has at most four records. The **bench state** is the pair of statuses of lamps 2 and 3, nine in all.

## Answers and every state

| Answer | Bench state | Verdict | What happens |
| --- | --- | --- | --- |
| Every lamp | Both lamps *fits* | **Right, the case closes** | "Every lamp on the bench has a record that only the [finding] note fits. The [finding] lever sets the light in every lamp here." |
| Every lamp | Any lamp *rules out* | Miss | Bring the first such lamp to the bench and ring its separating record: "Lamp [n], record [r]: [setup], [result]. The [finding] note says [prediction], so it does not hold in lamp [n]." |
| Every lamp | No *rules out*, a lamp *open* | Miss | Bring the first open lamp to the bench and ring its two records: "Lamp [n]'s records fit both notes. A test there could still rule the [finding] note out." |
| Not every lamp | Any lamp *rules out* | **Right, the case closes** | "Lamp [n], record [r], rules out the [finding] note there. It does not hold in every lamp." Lamp [n] is the first lamp that rules it out |
| Not every lamp | No *rules out*, a lamp *open* | Miss | Ring the finding card and the first open lamp: "No record rules out the [finding] note yet. Lamp [n] has no test that tells the notes apart." |
| Not every lamp | Both lamps *fits* | Miss | Ring the separating record of each lamp: "Lamps 2 and 3 each have a record that only the [finding] note fits." |

Every answer in every one of the nine states falls in exactly one row. *Not every lamp* closes as soon as one lamp rules the finding out, even with the other lamp still open. *Every lamp* needs both lamps decided. That asymmetry is the point of the level. Neither answer is latched, and there is no incomplete answer: the buttons work from the first moment.

**Misses.** One per distinct wrong answer within a bench state: the key is the answer with the state. Pressing the same wrong answer again in the same state replays its explanation, free. A try that changes a lamp's status changes the state, so the same answer can count once more; a repeat or an agreeing second separating try never changes the state. Twelve wrong answer–state pairs exist (*Every lamp* in eight states, *Not every lamp* in four), but one round passes through at most three bench states, so a round has at most five misses.

**Free moves.** Choosing a lamp, flipping levers, any try (repeats, opening setups and tries on lamp 1 included), tapping a record card, the finding card or a lamp on the shelf to hear it, and Help when nothing new is owed.

**Hints**, each counted once per step and bench state, for the first unmet step:

1. **A lamp rules the finding out:** bring the first such lamp to the bench and ring its separating record, with the same line as the *Every lamp* miss for that state. The player presses *Not every lamp*.
2. **No lamp rules it out and a lamp is open:** bring the first open lamp to the bench and glow its levers in the separating setup with the finding lever up and the other lever down (a fixed choice, so a replayed hint does not move), with both notes' predictions beside it: "On lamp [n], [finding] up, [rival] down: the [finding] note says bright, the [rival] note says dim. Try it."
3. **Both lamps fit:** ring each lamp's separating record: "Lamps 2 and 3 each have a record that only the [finding] note fits. Every lamp." The player presses *Every lamp*.

From a fresh bench, following hints closes the case in at most three hints (step 2 on lamp 2; then step 1 if lamp 2 rules out, otherwise step 2 on lamp 3 and then step 1 or 3). No hint says "not every lamp" without a record that rules the finding out, and none says "every lamp" before both lamps have a deciding record. The second counted miss gives one assisted hint, as at levels 1–3.

**Completion.** Either closing answer finishes the round once through the shell with the round's misses and hints, one sticker. An *Every lamp* close and a *Not every lamp* close are worth the same.

## Play and presentation

**The shelf and the bench.** The bench shows one lamp at a time with its levers, Try it and its own records. Above it, a **shelf strip** holds the three lamps as tabs: a small drawing of each lamp in its shade, its levers on their sides, its number plate and one small dot per record. Tapping a tab brings that lamp to the bench and speaks its number, free. The tabs show no verdict (no tick or cross): deciding what a lamp's records show is the player's job, and the records are one tap away. The lamp on the bench has a raised tab.

**The finding card** sits under the records: lamp 1's picture rule (its finding lever up, then a bright lamp), the words "In lamp 1, the [finding] lever sets the light" and the question "In every lamp?", spoken when tapped. Under it, **Help**, **Not every lamp** and **Every lamp** sit in one row.

**Upright phone first.** At 390 × 625 with captions and the active guide, top to bottom: the shelf strip (three tabs, each at least 100 × 72 units); the lamp with its tag and a lever on each side (each lever at least 100 × 140) and Try it beneath it (100); the record row (up to four cards, each at least 64); the finding card (at least 64 tall); the three-button row (each at least 64, as level 3's row). If the layout test cannot be met, the building session first drops the printed text from the finding card and shelf tabs (their pictures and speech stay), then shortens the lamp to no less than 160 units; it never shrinks a target. **Landscape:** the shelf strip over the lamp and levers on the left; the records, finding card and buttons in the right column. A layout test checks the captioned small phone, the portrait strip and the landscape rail, as level 3's does.

**State that does not lean on colour.** Each lamp has a number plate and its own lever sides; bright is a lamp with rays and dim one without; the raised tab marks the lamp on the bench. The shade is part of a lamp's look but never the only way to tell lamps apart.

**Tag.** The bench tag reads "Made-up lamps. Each follows its own rule." It replaces the single-lamp tag for this level and says the idea the level is about.

**Art.** Reuse level 1's lamp, levers, record card and tag drawings in Pixi `Graphics` with palette colours. New: the shelf strip and tab, the number plates, the finding card. No new sounds: level 1's bright and dim notes and confirmation sounds.

**Instruction** (`ctx.instruct`): "Lamp 1's finding: does it hold in every lamp on the bench? Test, then say." The pet opens with "Three lamps from the bench."

**Voice.** New lines go under a new prefix (suggested `scope.`), written per lever pair where they name a lever: the finding line, the closing lines, the miss and hint lines above for lamps 2 and 3. Records reuse level 1's setup names, "Bright." "Dim." and the prediction lines. The record number lives in the caption only; the caption is fuller than the speech, as at levels 1–3. Before writing the lines, the building session checks `scripts/voice-clips/clips.test.mjs`: if it flags slot-free lines under an unrendered prefix, it slots the lamp number and lever names instead. They use device speech until the clips are rendered. A unit test checks that every verdict, miss and hint the level can produce, for both pairs, has its lines.

**How-to card.** Level 4 shows the three-lamp shelf with lamp 1's finding, lamp 2 on the bench with a separating test that the finding fits, lamp 3 with one that rules it out, then *Not every lamp*. The ghost finger taps lamp 2's tab, sets the hint-2 setup, taps Try it, then does the same on lamp 3 and presses the answer the records support (so `autotouch()` reads the bench, not a fixed answer).

**Solo and co-play.** Solo play has everything. With two grown-ups, one chooses which lamp to test next and says before Try it what result would rule the finding out; the other sets the levers; swap at the next bench. Nothing on screen depends on it, and `coplayHint` stays unset as at levels 1–3.

**Grown-ups' wording.** Add to the game's description: "and whether a finding from one lamp holds in every lamp on the bench". It makes no claim about scientific thinking in general.

## Identity and overlap

- **Not Always** (`not-always`) breaks "every" claims with a counterexample among visible cards. Here the lamps' rules are hidden until a test decides them, and a record the finding fits may fit its rival too, so the player must choose a test that decides each lamp before an *every* claim is supported.
- **Sample Safari** (`sample-safari`) scopes claims about how many critters are where, from where a player looked, and stamps a claim only once the looks can tell. Workshop Detective's claim is about a cause, each lamp's status needs an experiment that separates two explanations, and nothing is counted or sampled.
- **Levels 1–3** stay single-lamp cases about which explanation the records support. Level 4 keeps level 1's two notes and asks a new question: how far a finding reaches.
- **Not here:** lamps in general or a fourth lamp, a count of tries, a par or timer, saved lamps or findings, verdict tags on the shelf, a "not tested enough" answer, the level 3 peg or button, lever interactions, or any practical instruction.

## Build batch

**`workshop-detective 4`, level 4.** Typical tier: a new interaction on a built game.

- **Rules** in a new rules file (suggested `scope.ts`, with `scope.test.ts`), built on `logic.ts`'s pairs, looks, setups and predictions. **Scene:** a new round class for level 4 that reuses level 1's lamp, lever, record and tag drawing rather than copying `game.ts` or `round3.ts`, and a layout function beside `benchLayout3` in `layout.ts`. **Route:** `create` in `game.ts` today sends every level from 2 up to `Round3` (`ctx.level >= 2`), so it must send level 4 to the new round and keep 2–3 on `Round3`. Set `LEVELS.grownup.max` to 4 and add `describeLevel(4)`.
- **Unit tests:** the look table is level 1's, unchanged; every bench draw has one pair, three distinct looks and lamp 1's finding note, and each bench kind has the right lamps; the kind weights over many seeds; each lamp's status from every reachable record set; the answer table in all nine states, including that *Not every lamp* closes with one lamp still open and *Every lamp* never does; miss counting per answer and state, with repeats free and agreeing tries never making an answer count again; lamp switches, flips, tries and card taps never change misses or hints; the hint walk from every reachable state closing within three hints from a fresh bench, never naming an answer early; voice coverage; the layout test; `LEVELS.grownup` max 4 and `describeLevel(4)`. Levels 1–3 stay covered by their unchanged tests.
- **Browser:** one filtered `workshopdetective` play of level 4 at 390 × 844 with captions on a seeded *one differs* bench where lamp 2 fits and lamp 3 rules out: press *Every lamp* first (a miss naming the open lamp), test lamp 2, test lamp 3, press *Every lamp* again (a second miss naming lamp 3's record, and the assisted hint), then *Not every lamp* and finish with one sticker. One phone screenshot of the shelf with lamp 3 on the bench, and `fingerdemo` at level 4. Build once only if shared files or assets change.
- **Model wording:** under the study's decision 4, the building session checks the tag, instruction, closing lines and grown-ups' wording against reputable sources and records the check in its verification entry.

## Source check

Nothing new was opened for this packet. The lamps, the bench and the accounting are invented game rules, so no fact about them needs a source. The idea the level carries, that a finding from one case does not by itself establish it for others and that a general claim needs evidence across the cases it covers while one clear counterexample refutes it, is the study's "scoped conclusions" step (its *play for self* row). The building session checks the wording that describes it, as above. Closing a case shows that the player matched a claim's reach to the records on this bench. It is not evidence about inquiry skill in general, and the grown-ups' wording makes no such claim.
