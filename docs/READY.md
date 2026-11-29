# Ready to build now

The pick list for one bounded session each (a game item may batch several related levels and content subtasks): **Next ten** is in priority order (eligible creature-world explorations first, then content slices), and **Queued** holds the other eligible build, definition and research slices grouped by game or study, in the order its dive gives. Take the first line of Next ten that no open PR, branch or worktree claims (`scripts/overlap.sh <game-id> <path>…`), read its dive or definition before claiming, and at closeout remove the landed line (`git rm` its file in `docs/ready/next/`, or delete its Queued line here), add a line for any slice the landing unblocks (the next level of a definition or dive) if it has none, and, when Next ten now holds fewer than five lines that a routine could take (unclaimed and not waiting on a playtest, a reviewer or the developer), refill it in the same closeout from Queued (move the line into a file with `node scripts/ready.mjs add "…"` and delete it from Queued) (eligible RW items first), reserving at least three places for study definitions and one for research when available, and when Queued runs low, refill it from the dives' `## Build slices, in order` sections after checking each against `git log origin/main`.

Decisions made 2026-11-17: the developer delegated the calls the refill had skipped as gated, and the [record](archive/DECISIONS-2026-11-17.md) settles them; the lines they unblock are in Next ten and under *Unblocked by the decisions of 2026-11-17* below. Only the RW08 cutover still waits on the developer; the Portuguese review became the assistant's the same day.

Refilled 2026-11-17 after the queue ran nearly dry: every candidate was checked against `origin/main` (level tables, code and `git log`), because the [batch rules](SESSION-GUIDE.md#same-game-batches) turned out to be fully built and many dive slice lines still carry a "decision" label that each dive's own *Decided 2026-10-23* note settled. The [entry](verification/2026-11-17-ready-refill.md) lists what was skipped as gated.

Queue reconciled with `origin/main` 2026-10-21; related game work is grouped in [same-game batches](SESSION-GUIDE.md#same-game-batches) (the built plans are [archived](archive/GAME-BATCHES-2026-11-23.md)). Settled October 23 identity/accounting/reviewer decisions use the [decision record](archive/DECISIONS-2026-10-23.md#standing-rules): building-session source and actual capacity checks still apply; practical-care and sensitive cultural content remain deferred. Study follow-ups and research were selected by the developer the same day; see the [study backlog](STUDY-BACKLOG.md). Each line keeps its check tier in parentheses; being ready for a rework exploration does not authorize its downstream implementation (RW02b's candidate generation runs through the [art request queue](rework/art-requests/QUEUE.md), not a session slice, and RW06–RW12 wait on the packets above them in the [sequence](rework/WORK-ITEMS.md#sequence)). Definitions and research below are explicitly selected for routine dispatch; their downstream builds still need their own ready packet. Never number Queued lines by hand; Next ten's file numbers leave gaps on purpose (a playtest fix takes `node scripts/ready.mjs add --before=NNN`).

**Current focus (the developer, 2026-11-09):** a good phone experience for the two grown-ups who are playing now, so the phone lines lead Next ten and stay there; a fix or wish from a [playtest note](OBSERVATIONS.md) goes in directly under them, ahead of other content, as one bounded line (`node scripts/ready.mjs add --before=<the first non-phone file's number> "…"`). iPad, child and controller checks are [parked](DEVICE-CHECKS.md): no line waits on one, and no line or closeout repeats them.

## Next ten

**One file per line, in [`ready/next/`](ready/next/), in filename order** (`010-…`, `020-…`): `node scripts/ready.mjs` prints them in pick order. Take the first file whose line no open PR, branch or worktree claims, exactly as you would take the first line of a list. Each file is one line, written the same way as the Queued lines below (links in it are relative to `docs/ready/next/`; `node scripts/ready.mjs add "…"` takes a line copied from Queued and adjusts them). A separate file per line means sessions landing neighbouring lines never conflict: this list held 37 of 41 READY conflicts when it was one list (2026-11-09 to 12). `scripts/ready.test.mjs` fails `npm test` if a line is written here instead.

## Queued

- **Grown-up rungs for the last school-only games** (found 2026-11-29, after #2438, #2440, Meadow Pens level 8 and Paint Mixer level 9 gave Campsite, Fruit Sums, Meadow Pens, Paint Mixer and six others a grown-up band): Lemonade Stand, Orchard Rows, Sea Lift, Bond Beads and the 3-level games (Dream Cards, Example Express, Food Web Workshop, Measuring Post, Memory Desk, Pond Typing, Story Weaver) top out at school difficulty, so a band alone would be thin; each needs its own definition for a real grown-up level. Bond Beads' table fits at most seven beads (`beadLayout` returns null at eight), so a bigger reaction such as methane burning needs smaller grown-up beads first.










### Phone play

A playtest fix goes in Next ten under the phone lines.


### Puzzle-page follow-ups


### Unblocked by the decisions of 2026-11-17

Each was skipped as gated by the refill and is settled in the [record](archive/DECISIONS-2026-11-17.md). A slice that names a probe runs it first, in the same session, and stops with a note in the dive if it fails.



















### Game slices from the dives (refilled 2026-11-17)

From the 2026-11-23 reconciliation of the dives' slice lists (each checked against the game's level table and `git log origin/main`); the tier is the dive's where it states one.

(Refilled into Next ten 2026-11-26; `frog-hop` level 18, Define Duck Pond and the `market-stall` bakery stall moved there 2026-11-28 (the bakery built the same day, [PR #2400](https://github.com/rjdunlap/neo/pull/2400), with `market-stall` *Is it enough?* and G1 *Odd coins* moved after it); `stamp-studio` *The pet tells it back*, `frog-hop` level 19 and, after it, level 20 moved there the same day; `story-steps` level 0b moved there the same day.)

Refilled into Next ten again 2026-11-28 (710–750) when every Queued slice shared a game with an open pull request: `memory-match` level 10's five-pair board, `rainbow-fingers`' journal source and then *Two pots*, the `block-tower` level 8 definition and `letter-trails` level 18, each checked against `LEVELS` on `origin/main`, the open pull requests and its dive's *Decided 2026-10-23* note ([entry](verification/2026-11-28-refill-next-ten-from-the-dives-second-pass.md)).

Refilled a third time 2026-11-28 (880–920) because the grown-up definition lines that filled Next ten are not build slices: `splish-splash` levels 12 and 13, `puzzle-pals` level 13, `pet-says` level 14 and `dot-link`'s boards with empty cells, checked the same way ([entry](verification/2026-11-28-refill-next-ten-from-the-dives-third-pass.md)).

Refilled 2026-11-27 from the dives' slice lists, each checked against the game's `LEVELS` table on `origin/main` and the open PRs (`day-by-day` level 8 moved to Next ten 2026-11-27; `clock-tower` level 11 and `letter-trails` level 16 moved there the same day):


Refilled 2026-11-28 from the dives' slice lists, each checked against the game's level table in `docs/games/` and `LEVELS` on `origin/main` and the open pull requests (stale slice lines in the dives were marked built the same day). A line that follows another of the same game waits for that one to merge, since both take the next free ID:

- **`clock-tower`, preschool 1–1** (younger-band opening tier): after level 11's pull request merges; copy a visible model with one hand (decided 2026-10-23), band and inventory counts, a scoped card, registry and lands rules. [Dive slice 8](deep-dives/clock-tower.md#build-slices-in-order).

- **Define Market Stall G2, *The shelf you cannot pay*** (docs only): a shelf of prices to check with only 3- and 5-shell coins, with a bounded first round, a visible explanation for an unpayable price, an upright target layout and a supported finish. [Dive slice 11](deep-dives/market-stall.md#build-slices-in-order).














One game per session; each line's placement or band was settled by its dive's *Decided 2026-10-23* note, so a "decision" label on the slice line is stale and is corrected at closeout. A new level takes the next free ID where the dive's number has since been used.
















### Project review (2026-11-28)

From the [project and game review](reviews/PROJECT-REVIEW-2026-11-28.md#items-in-priority-order) (verified against `origin/main` `58fd0fab4`); **G1**, **G2** and **G3a** are built, and the remaining slices sit below in priority order, one item per session:

- **G3b: convert remaining production creature, wearable and portrait PNGs to WebP** (shell, assets and offline tier): run `scripts/creature-art/to-webp.mjs` on `src/art/creatures/illustrated/`, `src/art/creatures/wearables/` and `src/creatures/art/` (~6.7 MB to ~0.6 MB), switch `illustrated.ts`, `wearables.ts` and `companion.ts` to import `.webp` (keeping source PNGs out of the build like `cast.ts`), and verify home/hatch/dress plus offline. [Review](reviews/PROJECT-REVIEW-2026-11-28.md#g3b-convert-remaining-production-creature-wearable--portrait-pngs-to-webp)
- **G3c: split game metadata from lazy gameplay chunks and lazy-load `CouchScene`** (shell, build and offline tier; pilot first, then sweep): dynamic-import `CouchScene` in `src/app/routes.ts` and pilot a lightweight game metadata + lazy `create()` seam on 2–3 games before sweeping the 206-game catalog out of the >10 MiB main bundle (`vite.config.ts`). [Review](reviews/PROJECT-REVIEW-2026-11-28.md#g3c-split-game-metadata-from-lazy-gameplay-chunks--lazy-load-couchscene)
- **G4: docs, `Starts as` and lint suppression cleanup** (typecheck, lint, format, unit tests and links): fill the four broken **Starts as** lines (`seed-travelers`, `rain-garden`, `circuit-garden`, `measuring-post`) and run `npm run game-docs`, clear the 26 suppressions in `eslint-suppressions.json` (`npm run lint:prune`), and remove stale pre-cutover `classic/` / RW08 slice 3 text from `docs/ROADMAP.md` and `docs/READY.md`. [Review](reviews/PROJECT-REVIEW-2026-11-28.md#g4-docs-starts-as--lint-suppression-cleanup)

### Codebase structure (2026-11-07 review)

Requested by the developer 2026-11-07 to make the code cheaper for AI to write and maintain; evidence and targets are in the [review](reviews/CODEBASE-REVIEW-2026-11-07.md). One item per session, in this order unless an item says otherwise. The sweeps (5, 6) touch every game folder, so each pilots on 2–3 games first and merges while no game PR is open on those files.

- **Split the largest game and shell files by mode and art** (one file per session, when it next comes up for work; that game's tier): [item 9](reviews/CODEBASE-REVIEW-2026-11-07.md#9-split-the-largest-files).

### Docs structure (2026-11-18 review)

Left over from the [docs review](reviews/WORKFLOW-REVIEWS.md#docs-review-2026-11-18), which reorganized the session documents; each is docs only and touches a file many links point into, so it runs alone and merges quickly.


### UX review (2026-11-09)

From the [adversarial UX review](reviews/UX-REVIEW-2026-11-09.md#recommendations-in-priority-order); U1 to U5 are built ([definition](definitions/todays-six.md#u5-a-first-six-she-can-start-status-built-2026-11-10)); U6a and U6b are built ([one way to browse](definitions/one-way-to-browse.md)), U7 is defined ([never swallow a tap](definitions/never-swallow-a-tap.md); U7a–U7c are built, and U7d's [classification](definitions/never-swallow-a-tap-lines.md) of the upright-ready games is done, and its fix batch 1, `animal-snack` and `far-lights`, is built) and U8 is built ([the grown-ups' page](definitions/grownups-page.md)) (one item per session); shell tier (typecheck, unit tests, build, the one or two suites that lean on it, `world` if navigation changed).




### Pok Pok review (2026-11-10)

From the [Pok Pok review](reviews/POK-POK.md#proposals), queued at the developer's request the same day; one item per session, in this order. The review's two playtest questions (P2, P3) are in [what the phone playtest can answer](DEVICE-CHECKS.md#what-the-phone-playtest-can-answer-now), P6 is an acceptance line in [RW10](rework/WORK-ITEMS.md#rw10-collection-book-and-chosen-unlock-goals) and P8 is under [RW14's later list](rework/POLISH.md#later-not-sliced-yet). A playtest note that names a sound or a drag still goes under the phone lines in Next ten, ahead of these.

**Lap openings from the toy test (P4).** All of P4's lines are built; see the [definition](definitions/toy-test-lap-openings.md).



### Study follow-ups (docs-only definitions)

Each line is selected for routine dispatch; claim one packet, then enqueue its unblocked builds. [Scope and cadence](STUDY-BACKLOG.md#dispatch-and-closeout).

Refilled 2026-11-17 from the [study backlog](STUDY-BACKLOG.md#completed-studies-next-definition-or-existing-build) rows and dive slices whose next action is a definition with no person or device gate (refilled into Next ten 2026-11-26).


### Subject research (docs only)

### Game research (docs only)

Added 2026-11-05: 21 games built from definitions have no dive and no study row that plans their next levels ([tracker waves 5–7](deep-dives/README.md#suggested-order-non-binding), [backlog](STUDY-BACKLOG.md#unstarted-game-deep-dives)). Her own band first; one game per docs-only session, queuing its first build slice at closeout. No unstarted subject research remains. Every game has a dive or a study row (Pyramid Solitaire's dive, 2026-11-11, was the last of the tracker's waves), but a game built from a definition can still have no plan for its next levels; those found 2026-11-17 are below; Brain Break's dive is done (2026-11-18, [dive](deep-dives/brain-break.md)):



## Blocked work (not routine picks)

- **Rework RW08 slice 3, the cutover** (approved by the developer 2026-10-23; starts only when they say go ([waiting](WAITING-ON-DEVELOPER.md#still-waiting)), so no routine picks it up; shell, save and navigation tier): delete `classic/`, the map, age places and `?preview`. [Slice 3](rework/RW08-CUTOVER.md#slice-3-the-cutover-approved-starts-when-the-developer-has-played-slices-12)

Ordinary factual content uses the session source check under the [October 23 standing rules](archive/DECISIONS-2026-10-23.md#standing-rules). The [deferred research scopes](STUDY-BACKLOG.md#research-waiting-on-a-reviewer-decision) are not routine picks. Translations are reviewed by the assistant ([how](definitions/additional-languages.md#assistant-review-of-the-portuguese-2026-11-17)), since the developer has no family reviewer to name (2026-11-17).
