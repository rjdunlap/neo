# Ready to build now

The pick list for one bounded session each (a game item may batch several related levels and content subtasks): **Next ten** is in priority order (eligible creature-world explorations first, then content slices), and **Queued** holds the other eligible build, definition and research slices grouped by game or study, in the order its dive gives. Take the first line of Next ten that no open PR, branch or worktree claims (`scripts/overlap.sh <game-id> <path>…`), read its dive or definition before claiming, and at closeout remove the landed line (`git rm` its file in `docs/ready/next/`, or delete its Queued line here), add a line for any slice the landing unblocks (the next level of a definition or dive) if it has none, and, when Next ten now holds fewer than five lines that a routine could take (unclaimed and not waiting on a playtest, a reviewer or the developer), refill it in the same closeout from Queued (move the line into a file with `node scripts/ready.mjs add "…"` and delete it from Queued) (eligible RW items first), reserving at least three places for study definitions and one for research when available, and when Queued runs low, refill it from the dives' `## Build slices, in order` sections after checking each against `git log origin/main`.

Decisions made 2026-11-17: the developer delegated the calls the refill had skipped as gated, and the [record](archive/DECISIONS-2026-11-17.md) settles them; the lines they unblock are in Next ten and under *Unblocked by the decisions of 2026-11-17* below. The RW08 cutover, the last call waiting on the developer, went ahead on 2026-11-28 ([slice 3](rework/RW08-CUTOVER.md#slice-3-the-cutover-approved-starts-when-the-developer-has-played-slices-12)); the Portuguese review became the assistant's the same day.

Refilled 2026-11-17 after the queue ran nearly dry: every candidate was checked against `origin/main` (level tables, code and `git log`), because the [batch rules](SESSION-GUIDE.md#same-game-batches) turned out to be fully built and many dive slice lines still carry a "decision" label that each dive's own *Decided 2026-10-23* note settled. The [entry](verification/2026-11-17-ready-refill.md) lists what was skipped as gated.

Queue reconciled with `origin/main` 2026-10-21; related game work is grouped in [same-game batches](SESSION-GUIDE.md#same-game-batches) (the built plans are [archived](archive/GAME-BATCHES-2026-11-23.md)). Settled October 23 identity/accounting/reviewer decisions use the [decision record](archive/DECISIONS-2026-10-23.md#standing-rules): building-session source and actual capacity checks still apply; practical-care and sensitive cultural content remain deferred. Study follow-ups and research were selected by the developer the same day; see the [study backlog](STUDY-BACKLOG.md). Each line keeps its check tier in parentheses; being ready for a rework exploration does not authorize its downstream implementation (RW02b's candidate generation runs through the [art request queue](rework/art-requests/QUEUE.md), not a session slice, and RW06–RW12 wait on the packets above them in the [sequence](rework/WORK-ITEMS.md#sequence)). Definitions and research below are explicitly selected for routine dispatch; their downstream builds still need their own ready packet. Never number Queued lines by hand; Next ten's file numbers leave gaps on purpose (a playtest fix takes `node scripts/ready.mjs add --before=NNN`).

**Current focus (the developer, 2026-11-09):** a good phone experience for the two grown-ups who are playing now, so the phone lines lead Next ten and stay there; a fix or wish from a [playtest note](OBSERVATIONS.md) goes in directly under them, ahead of other content, as one bounded line (`node scripts/ready.mjs add --before=<the first non-phone file's number> "…"`). iPad, child and controller checks are [parked](DEVICE-CHECKS.md): no line waits on one, and no line or closeout repeats them.

## Next ten

**One file per line, in [`ready/next/`](ready/next/), in number order** (`010-…`, `020-…`, past `999-…` to `1009-…`): `node scripts/ready.mjs` prints them in pick order, which is where to read it, since `ls` and GitHub list `1009-…` above `900-…`. Numbers only grow, so no file is renamed under an open PR. Take the first file whose line no open PR, branch or worktree claims, exactly as you would take the first line of a list. Each file is one line, written the same way as the Queued lines below (links in it are relative to `docs/ready/next/`; `node scripts/ready.mjs add "…"` takes a line copied from Queued and adjusts them). A separate file per line means sessions landing neighbouring lines never conflict: this list held 37 of 41 READY conflicts when it was one list (2026-11-09 to 12). `scripts/ready.test.mjs` fails `npm test` if a line is written here instead.

## Queued

- **Grown-up rung for Food Web Workshop** (study F7, Meadow Plans): its one case is built from the six approved records as [school level 6](definitions/meadow-plans.md); a `grownup` window waits on the phone playtest and a second case (the packet's open decision 2). Pond Typing stays at school as a couch keyboard game. Dream Cards and Story Weaver stay at school for picture interpretation and storytelling with a grown-up.

### Phone play

A playtest fix goes in Next ten under the phone lines.

### Word and arcade playtest builds

Build one phone prototype per session. Word Hop ([its page](games/word-hop.md)), Letter Bumpers ([its page](games/letter-bumpers.md)), Rhyme Rally ([its page](games/rhyme-rally.md)), Word Herd ([its page](games/word-herd.md)), Word Stack ([its page](games/word-stack.md)), Word Kitchen ([its page](games/word-kitchen.md)) and Pack & Unpack ([its page](games/pack-unpack.md)) are built. Use the [rounds and playtest prompts](IDEAS.md#word-and-arcade-hybrids), and use feedback to reorder later builds.

### Unblocked by the decisions of 2026-11-17

Each was skipped as gated by the refill and is settled in the [record](archive/DECISIONS-2026-11-17.md). A slice that names a probe runs it first, in the same session, and stops with a note in the dive if it fails.

### Game slices from the dives (refilled 2026-11-17)

From the 2026-11-23 reconciliation of the dives' slice lists (each checked against the game's level table and `git log origin/main`); the tier is the dive's where it states one.

(Refilled into Next ten 2026-11-26; `frog-hop` level 18, Define Duck Pond and the `market-stall` bakery stall moved there 2026-11-28 (the bakery built the same day, [PR #2400](https://github.com/rjdunlap/neo/pull/2400), with `market-stall` *Is it enough?* and G1 *Odd coins* moved after it); `stamp-studio` *The pet tells it back*, `frog-hop` level 19 and, after it, level 20 moved there the same day; `story-steps` level 0b moved there the same day.)

Refilled into Next ten again 2026-11-28 (710–750) when every Queued slice shared a game with an open pull request: `memory-match` level 10's five-pair board, `rainbow-fingers`' journal source and then *Two pots*, the `block-tower` level 8 definition and `letter-trails` level 18, each checked against `LEVELS` on `origin/main`, the open pull requests and its dive's *Decided 2026-10-23* note ([entry](verification/2026-11-28-refill-next-ten-from-the-dives-second-pass.md)).

Refilled a third time 2026-11-28 (880–920) because the grown-up definition lines that filled Next ten are not build slices: `splish-splash` levels 12 and 13, `puzzle-pals` level 13, `pet-says` level 14 and `dot-link`'s boards with empty cells, checked the same way ([entry](verification/2026-11-28-refill-next-ten-from-the-dives-third-pass.md)).

Refilled 2026-11-27 from the dives' slice lists, each checked against the game's `LEVELS` table on `origin/main` and the open PRs (`day-by-day` level 8 moved to Next ten 2026-11-27; `clock-tower` level 11 and `letter-trails` level 16 moved there the same day):

Refilled 2026-11-28 from the dives' slice lists, each checked against the game's level table in `docs/games/` and `LEVELS` on `origin/main` and the open pull requests (stale slice lines in the dives were marked built the same day). A line that follows another of the same game waits for that one to merge, since both take the next free ID:

One game per session; each line's placement or band was settled by its dive's *Decided 2026-10-23* note, so a "decision" label on the slice line is stale and is corrected at closeout. A new level takes the next free ID where the dive's number has since been used.


Refilled 2026-11-29 from the dives' slice lists, checked against `LEVELS` on `origin/main` and the open pull requests (*Make a pattern* went to Next ten; *Butterfly paper* and *Stories I know* went there 2026-11-29 when D9b landed, and *Wrapping paper* when D6 landed the same day). Weekly reconciliation 2026-11-29 added `rainbow-fingers` level 14 *Copy the picture* and `letter-trails` level 19 *Shape Trails* to [Next ten](ready/next/).


Refilled 2026-12-02 from the studies' hand-offs to game dives ([entry](verification/2026-12-02-refill-next-ten-from-the-study-hand-offs.md)).

Refilled 2026-12-03 from the dives and studies: the grown-up rungs of Rainbreak, Word Trails and Word Hop, and definitions of Box Balance, Lift Rounds, Mixing Room and the school challenge lines ([entry](verification/2026-12-02-refill-next-ten-from-the-dives-and-studies.md)).

Refilled 2026-12-04 from the definitions' *What comes next* sections, checked against `LEVELS` on `origin/main` and the open pull requests: Define Drift Cards *The wind changes* went to Next ten, and Define Puppet Workshop level 4 was done the same day ([PR #2776](https://github.com/rjdunlap/neo/pull/2776)); Define Puppet Workshop *A second cam shape* went to Next ten when level 4 was built the same day.

Refilled again 2026-12-04 (midday) from the definitions' *What comes next* sections, each checked against the game's level table and `LEVELS` on `origin/main` and the open pull requests: Define Adventure Walk *A longer map* and Define Down We Go *Who glows* went to Next ten. Define Drop's Journey level 4 *Many routes* was done the same day ([PR #2785](https://github.com/rjdunlap/neo/pull/2785)); *Where it waits* follows its build, since both take the next free ID.

Refilled 2026-12-04 after Define Puppet Workshop *A second cam shape*: queued `puppet-workshop` level 5 to build and added Define Gear Garden 4–5 from its definition's *What comes next* (checked against `LEVELS` on `origin/main` and open PRs) to keep five unclaimed lines in Next ten.

Refilled 2026-12-04 evening from the game pages' and definitions' open items (each checked against `LEVELS` on `origin/main` and the open pull requests): Define Campsite's school middle rung (defined the same day as [level 3](definitions/campsite-3.md)), Define Orbit Garden's toss-speed slider (defined 2026-12-04; its build and *Two worlds, one toss* define moved to Next ten) and Define Bunny Patches' 8 × 8 par rung went to Next ten.

Refilled 2026-12-05 (early) from the definitions' later proposals and *Later* notes, each checked against the game's level table, `LEVELS` on `origin/main`, its last commit (none within 24 hours) and the open pull requests: Define Workshop Detective 3, Row Together *Lily pads*, Lost Layers 3, Size Parade's second dinosaur pack and Common Ground 5 went to Next ten.

Refilled 2026-12-05 (evening) from the definitions' later proposals and reserved IDs, each checked against the game's level table, `LEVELS` on `origin/main`, its last commit (none within 24 hours) and the open pull requests: Define Ribbon Workshop 4 *Three halves* and then 5 *Five sixths*, Outcrop Detective 4 *Nothing to change*, Critter Sort *Whose seeds?* and Timeline Trail *A second long line* went to Next ten. After Timeline Trail *A second long line* was defined (2026-12-05), `timeline-trail` level 9 and Define `orbit-garden` *A second starting height* (from its [Later](definitions/orbit-garden.md#later) note, checked unclaimed against `LEVELS` and open PRs) went to Next ten to keep five unclaimed lines.

Refilled 2026-12-08 (evening) from the definitions' later proposals, each checked against the game's level table, `LEVELS` on `origin/main` and the open pull requests: Define Row Together school counted load, Tide Tables 5 fewest changes, Puppet Stage 7 voices and a stand-in prop, and Stamp Studio *Which foot made this print?* went to Next ten (3169–3199).

Refilled 2026-12-06 (night) from the definitions' later proposals, each checked against `LEVELS` on `origin/main`, its last commit (none within 24 hours) and the open pull requests: Define Jar Clues, Key It Out and Harbor Orders school forms, and Define Shadow Play *A second lamp* (Next ten 2239–2269).

Refilled 2026-12-06 after Define `life-story-lab` school rung: queued `life-story-lab` level 4 *Two kinds of growing* (`2339`), plus Define `seed-travelers` level 7 *What would tell us?* (`2349`, from the life-science study) and Define `size-parade` living bird with long-ago dinosaurs (`2359`, from Size Parade's Later note), each checked against `LEVELS`, open PRs and commits (>24h).

Weekly reconciliation 2026-12-06: checked `docs/ready/next/` against `origin/main` (all nine present lines are still unlanded, with four claimed by open PRs and two blocked/overlapping, leaving fewer than five routine-eligible lines), and added five unclaimed study-backed `Define` lines (`2409`–`2449`: `crossword` 5×5, `two-tablets` level 4, `market-days` level 4, `common-ground` level 6, `recipe-workshop` levels 4–5), each checked against `LEVELS`, open PRs, worktrees and commits (>24h).

Refilled 2026-12-07 after Define `island-bridges` level 8 *Molecule seas*: queued `island-bridges` level 8 (`2519`), plus three unclaimed study-backed `Define` lines (`2529`–`2549`: `pixel-pictures` *Two keys*, `picnic-pantry` level 2, `garden-rows` 4×4 tall flowers), each checked against `LEVELS`, open PRs, worktrees and commits (>48h).

Refilled 2026-12-07 after Define `picnic-pantry` level 2: queued its build, `picnic-pantry` level 2 *Batches for six* (`2579`).

Refilled 2026-12-07 after Define `garden-rows` level 13: queued its build, `garden-rows` level 13 *Four tall flowers* (`2589`).

Refilled 2026-12-07 after Define `down-we-go` level 6: queued its build, `down-we-go` level 6 *Sixteen petals* (`2599`).

Refilled 2026-12-07 after `down-we-go` level 5's voice clips: Define `down-we-go` *Colours fade too*, from its definition's *What comes next*, after level 6 lands (checked against `LEVELS` on `origin/main` and the open pull requests).

Refilled 2026-12-07 (evening) from the definitions' later proposals, each checked against the game's level table, `LEVELS` on `origin/main`, its last commit (none within 24 hours) and the open pull requests: Define `toy-drawer` level 5 *An odd-shaped drawer*, `row-together` level 5 *A fork with a picture clue*, `outcrop-detective` level 5 *Two hidden contacts* and `forecast-detective` level 8 *The wind turns overnight* (Next ten 2629–2659).

Refilled 2026-12-07 after Define `forecast-detective` level 8: queued its build, `forecast-detective` level 8 *The wind turns overnight*.

Refilled 2026-12-07 after Define `down-we-go` level 7: queued its build, `down-we-go` level 7 *Colours fade too* (`2619`).

Refilled 2026-12-07 after `forecast-detective` level 8 was built, with four routine-eligible lines left: Define `observatory-files` seeded cluster and dust-cloud files, from its definition's Later note (checked against `LEVELS` on `origin/main` and the open pull requests).

Refilled 2026-12-07 after Define `observatory-files` seeded cluster and dust-cloud files: queued `observatory-files` levels 8–9 (after level 7 lands), plus three unclaimed study-backed `Define` lines (`stir-see` level 6, `deep-time` Earth-history zoom, `water-commissioner` more cases), each checked against `LEVELS` on `origin/main`, open PRs, worktrees and commits (>48h).

Refilled 2026-12-08 (night) from the definitions' later proposals, each checked against the game's level table, `LEVELS` on `origin/main`, its last commit (none within 24 hours) and the open pull requests: Define `sample-safari` level 4, `pollinator-post` level 4, `harbor-orders` two orders on different mornings, `memory-desk` grown-up older cases and `puddle-lens` a staged slide (`2769`–`2809`).

Refilled 2026-12-07 after `time-zoom` levels 1–2 were built, with three routine-eligible lines left: Define `time-zoom` level 3, a third path, from its definition's Later note (checked against `LEVELS` on `origin/main` and the open pull requests).

Refilled 2026-12-08 (morning) from the definitions' later proposals, each checked against the game's level table, `LEVELS` on `origin/main`, its last commit (none within 24 hours apart from repo-wide sweeps) and the open pull requests: Define `shadow-play` school opening, `fence-the-field` *Count the runs*, `jar-clues` picture clue and `truth-bridge` islanders who sometimes lie (`2969`–`2999`).

Refilled 2026-12-08 after Define `truth-bridge` level 5 *Either way*: queued `truth-bridge` level 5 (`3069`) and added Define `picnic-pantry` level 3 (`3079`) and Define `water-commissioner` two springs (`3089`), checked unclaimed against `LEVELS` on `origin/main`, open PRs and commits (>24h), keeping five routine-eligible lines in Next ten.

Refilled 2026-12-08 after Define `picnic-pantry` level 3: queued its build, `picnic-pantry` level 3 *Two wishes* (`3129`).

Refilled 2026-12-08 after Define `silly-scene` level 4 *Fix it*: queued its build (`silly-scene` level 4 *Fix it*) plus four unclaimed study-backed `Define` lines from the definitions' open proposals (`sum-crates` younger two-fruit opening, `word-code` pre-K opening with spoken letters, `animal-charades` level 2 *An animal with an action*, `dream-cards` pre-K opening), each checked unclaimed against `LEVELS` on `origin/main`, open PRs, branches and recent commits.

Refilled 2026-12-09 (early) from the definitions' later proposals, each checked against the game's level table, `LEVELS` on `origin/main`, its last commit (none within 24 hours apart from repo-wide sweeps) and the open pull requests: Define `toy-drawer` level 7 a second L, `two-tablets` seeded case bank, `workshop-detective` scoped claim, `size-parade` mixed line from both dinosaur packs and `time-zoom` free third zoom (`3399`–`3439`). Outcrop Detective's faults and erosion stay out (they wait on the study's model reviewer), and so does Substance Mystery (its Lantern Lake placement is an open decision).

Refilled 2026-12-09 after `animal-charades` level 3 *Four cards* left three unclaimed lines: Define `animal-charades` grown-up family mode and Define `picture-bytes` weights 4, 2, 1 (`3559`–`3569`), from the definitions' later levels, checked against `LEVELS` on `origin/main` and the open pull requests.

Refilled 2026-12-09 after Define `two-tablets` seeded two-step cases: queued its build (`two-tablets` level 6 *Another fresh tablet*) and added Define `down-we-go` grown-up fewest-measurements case from [Down We Go](definitions/down-we-go.md#what-comes-next)'s *What comes next*, checked unclaimed against `LEVELS` on `origin/main`, recent commits (>36 h) and the open pull requests, keeping five routine-eligible lines in Next ten.

Refilled 2026-12-09 after Define `picture-bytes` weights 4, 2, 1 (#3051) left four eligible lines: Define `sorting-machine` level 4 *Either badge* and level 5 *No hat needed* (`3669`–`3679`), from the [how-computers-work study](deep-dives/subjects/how-computers-work.md#first-games-proposed-ladder-sorting-machine)'s draft ladder (IDs 4–7 reserved for them by [Festival Signals](definitions/festival-signals.md)), checked unclaimed against `LEVELS` on `origin/main`, branches and the open pull requests.

Refilled 2026-12-09 (evening) after `sorting-machine` level 4 was built (#3062) left one eligible line: five unclaimed `Define` lines (`3809`–`3849`: `pollinator-post` level 5 *Guess first*, `picnic-pantry` level 4 *One dish for both*, `common-ground` level 7 *Now by the door*, `drops-journey` level 7 *Rain on the leaves*, `forecast-detective` level 9 *Three days of turning wind*), from the definitions' open decisions and later rungs, each checked against the game's level table, `LEVELS` on `origin/main`, branches and the open pull requests.

Refilled 2026-12-09 after Define `common-ground` level 7: queued its build, `common-ground` level 7 *Now by the door* (`3959`).

Refilled 2026-12-09 after Define `picnic-pantry` level 4: queued its build, `picnic-pantry` level 4 *One dish for both* (`3869`).

Refilled 2026-12-09 after Define `forecast-detective` level 9: queued its build, `forecast-detective` level 9 *Three days of turning wind* (`3849`).

Refilled 2026-12-09 after Define `workshop-detective` level 5: queued its build, `workshop-detective` level 5 *Two levers together*, plus three unclaimed study-backed `Define` lines (`logic-grid` upper-school 4 × 4 ordering rung, `sorting-machine` level 6 *Hat, without whiskers*, `crossword` couch levels 5–6), each checked against `LEVELS` / `src/couch/`, open PRs, worktrees and recent commits (>24 h).

From the [Draw a Ramp dive](deep-dives/draw-a-ramp.md#build-slices-in-order) (2026-12-09); its slice 1, more layouts, went to Next ten (levels 4–5 landed; level 6 promoted to [Next ten](ready/next/)).

Refilled 2026-12-10 (early) when every Next ten line was claimed or its game had a commit within 24 hours: three unclaimed `Define` lines (`4510`–`4530`: `trackway-tales` level 4 *A turn*, `fossil-dig` level 3 *A place, not just a picture*, `mixing-room` level 3), from the definitions' and studies' later cases, each checked against the game's level table, `LEVELS` on `origin/main`, its last commit (none within 24 hours apart from repo-wide sweeps), the remote branches and the open pull requests.

Refilled 2026-12-10 (midday) when every unclaimed Next ten line shared a game with a commit in the last 24 hours (`crossword`, `trackway-tales`, `key-it-out`, `draw-a-ramp`) and Queued held nothing eligible: two docs-only `Define` lines (`4660`–`4670`: `species-comeback` level 5 *Two release sites* and `lost-layers` level 4 *A thick plain piece*), both named as later cases in their definitions, each checked against `LEVELS` on `origin/main` (Species Comeback grown-up 1–4, Lost Layers 1–3), open pull requests, remote branches and recent commits. Outcrop Detective's erosion and fault cases were skipped (they wait on the study's model reviewer).

Refilled 2026-12-10 after Define `lost-layers` level 4 *A thick plain piece* (`4700` queued for its build, leaving three unclaimed lines): three unclaimed `Define` lines (`4710`–`4730`: `row-together` *The loop*, `shadow-play` *Lamps that switch one at a time*, `sand-table` *A partial mat*) from their definitions' later proposals, each checked against `LEVELS` on `origin/main`, open pull requests, unmerged remote branches and recent commits (>36 h).

Refilled 2026-12-10 (afternoon) when every Next ten line was claimed by an open pull request (`shadow-play`) or shared a game with a commit in the last 24 hours (`sand-table`, `draw-a-ramp`) and Queued held nothing eligible: three docs-only `Define` lines (`4760`–`4780`: `lift-rounds` level 5 *Step off to wait*, `adventure-walk` level 8 *The friend's wish* and `box-balance` level 6 *A fourth letter*) from their definitions' later proposals, each checked against `LEVELS` on `origin/main`, open pull requests, unmerged remote branches and recent commits ([entry](verification/2026-12-10-refill-next-ten-with-three-definition-lines-afternoon.md)).

Refilled 2026-12-10 after `adventure-walk` level 8 voice clips left one unclaimed line (`4830` *Two lifts*): four docs-only `Define` lines (`4880`–`4910`: `jar-clues` level 7 *Board to 100*, `fence-the-field` level 8 *Play it out*, `truth-bridge` level 6 *Ask a question* and `harbor-orders` soft fewest-mornings check) from their definitions' later proposals, each checked against `LEVELS` on `origin/main`, open pull requests and recent commits (>48 h).

Refilled 2026-12-11 (early) when only two Next ten lines were unclaimed and buildable without a Mac (`4940` *Shadow pictures*, `4995` Define `garden-grow` chance of variation): three docs-only `Define` lines (`5005`–`5025`: `trackway-tales` level 5 *Two creatures*, `photo-safari` Field notes *The bee was right*, and `shadow-play` school *Shadow pictures* after level 9), from their definitions' later proposals, each checked against `LEVELS` on `origin/main`, open pull requests and remote branches.

Refilled 2026-12-11 (midday) when only two Next ten lines were unclaimed and buildable without a Mac (`5065` *Two creatures*, `5075` school *Shadow pictures*; `5055` is claimed by an open pull request): two docs-only `Define` lines (`5105` `frog-hop` level 22 *Three frogs*, `5115` `lantern-lights` level 11 *Five by five, three steps*), from their definitions' *Left for later*, each checked against `LEVELS` on `origin/main`, open pull requests and remote branches.

### Project review (2026-11-28)

From the [project and game review](reviews/PROJECT-REVIEW-2026-11-28.md#items-in-priority-order) (verified against `origin/main` `58fd0fab4`, follow-ups G5–G8 added 2026-11-29); **G1**, **G2**, **G3a**, **G3b**, **G3c**, **G4**, **G5**, **G6**, **G7** and **G8** are built.

### Codebase structure (2026-11-07 review)

Requested by the developer 2026-11-07 to make the code cheaper for AI to write and maintain; evidence and targets are in the [review](reviews/CODEBASE-REVIEW-2026-11-07.md). One item per session, in this order unless an item says otherwise. The sweeps (5, 6) touch every game folder, so each pilots on 2–3 games first and merges while no game PR is open on those files.

- **Split the largest game and shell files by mode and art** (one file per session, when it next comes up for work; that game's tier): [item 9](reviews/CODEBASE-REVIEW-2026-11-07.md#9-split-the-largest-files). (`movie-night`'s strip-round consolidation moved to [Next ten](ready/next/) 2026-11-29 after `movie-night 4` landed.)

### Docs structure (2026-11-18 review)

Left over from the [docs review](reviews/WORKFLOW-REVIEWS.md#docs-review-2026-11-18), which reorganized the session documents; each is docs only and touches a file many links point into, so it runs alone and merges quickly.

### UX review (2026-11-09)

From the [adversarial UX review](reviews/UX-REVIEW-2026-11-09.md#recommendations-in-priority-order); U1 to U5 are built ([definition](definitions/todays-six.md#u5-a-first-six-she-can-start-status-built-2026-11-10)); U6a and U6b are built ([one way to browse](definitions/one-way-to-browse.md)), U7 is defined ([never swallow a tap](definitions/never-swallow-a-tap.md); U7a–U7c are built, and U7d's [classification](definitions/never-swallow-a-tap-lines.md) of the upright-ready games is done, and its fix batch 1, `animal-snack` and `far-lights`, is built) and U8 is built ([the grown-ups' page](definitions/grownups-page.md)) (one item per session); shell tier (typecheck, unit tests, build, the one or two suites that lean on it, `world` if navigation changed).

### Pok Pok review (2026-11-10)

From the [Pok Pok review](reviews/POK-POK.md#proposals), queued at the developer's request the same day; one item per session, in this order. The review's two playtest questions (P2, P3) are in [what the phone playtest can answer](DEVICE-CHECKS.md#what-the-phone-playtest-can-answer-now), P6 is an acceptance line in [RW10](rework/WORK-ITEMS.md#rw10-collection-book-and-chosen-unlock-goals) and P8 is under [RW14's later list](rework/POLISH.md#later-not-sliced-yet). A playtest note that names a sound or a drag still goes under the phone lines in Next ten, ahead of these.

**Lap openings from the toy test (P4).** All of P4's lines are built; see the [definition](definitions/toy-test-lap-openings.md).

### Study follow-ups (docs-only definitions)

Each line is selected for routine dispatch; claim one packet, then enqueue its unblocked builds. [Scope and cadence](STUDY-BACKLOG.md#dispatch-and-closeout).

Refilled 2026-11-17 from the [study backlog](STUDY-BACKLOG.md#completed-studies-next-definition-or-existing-build) rows and dive slices whose next action is a definition with no person or device gate (refilled into Next ten 2026-11-26 and 2026-11-29; `visual-art` VA5 `little-loom` 6–7, `routines-self-care` `ready-for-adventure` 5, and `ecosystems` F4 `Pollinator Post` moved to Next ten 2026-11-29).


### Game research (docs only)

Added 2026-11-05: 21 games built from definitions have no dive and no study row that plans their next levels ([tracker waves 5–7](deep-dives/README.md#suggested-order-non-binding), [backlog](STUDY-BACKLOG.md#unstarted-game-deep-dives)). Her own band first; one game per docs-only session, queuing its first build slice at closeout. No unstarted subject research remains. Every game has a dive or a study row (Pyramid Solitaire's dive, 2026-11-11, was the last of the tracker's waves), but a game built from a definition can still have no plan for its next levels; those found 2026-11-17 are below; Brain Break's dive is done (2026-11-18, [dive](deep-dives/brain-break.md)):

## Not routine picks

Ordinary factual content uses the session source check under the [October 23 standing rules](archive/DECISIONS-2026-10-23.md#standing-rules). The [deferred research scopes](STUDY-BACKLOG.md#research-waiting-on-a-reviewer-decision) are not routine picks. Translations are reviewed by the assistant ([how](definitions/additional-languages.md#assistant-review-of-the-portuguese-2026-11-17)), since the developer has no family reviewer to name (2026-11-17).
