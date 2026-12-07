# Little Loom levels 1–3 (VA1)

Defined 2026-10-25 from the [visual-art study](../deep-dives/subjects/visual-art.md#a-first-games-ladder-little-loom), [recommendations](../deep-dives/subjects/RECOMMENDATIONS.md#visual-art-recommendations) and its adopted 2026-10-23 decisions. Worker `01a172be-55d8-7bd1-8b37-28f2695f581d`, branch `codex/little-loom-va1-definition`, [PR #965](https://github.com/rjdunlap/neo/pull/965). **Docs only; no game, asset, registration or save is delivered.** VA2 is a separately admitted build; review, actual placement/layout and person/device evidence remain below.

Fun action: send a shuttle across a wooden loom and see the beater pack each new ribbon into a scarf for the companion. Learning purpose: see individual threads interlace, freely choose stripe colors, then alternate two lifts to make successive rows. This is an island toy model, not evidence of real textile strength or a developmental threshold. Pattern Train owns copying/continuing a color sequence; level 2 never asks for one.

## Slice and entry windows

Proposed stable ID `little-loom`, art subject `treehouse`, land Painted Canyon (stable land ID `treehouse`, formerly Paint Pier). VA2 ranges: toddler 1–2, preschool 2–3, prek 3–3; default at range minimum. School 4–7 belongs to later definitions/builds and must not be advertised by a three-level module. Lap 1 stays absent until a person/device check shows a lap child manages it; the October23 decision did not open that gate. Add no grownup range. No renumbering later.

| Level / description for grown-ups | Whole round | Child's choice | Finish |
| --- | --- | --- | --- |
| 1 Zoom the shuttle — send eight rows across an automatically alternating loom | Six warp threads, eight rows, one weft yarn; any eligible play-surface tap throws once | Cause and effect; no correct answer to choose | Eighth accepted row is beaten in; scarf cut off automatically |
| 2 Pick the yarn — freely choose the color of each of eight rows | Same automatic lifts; three endlessly reusable marked yarn pots and a separate shuttle | Any yarn at any row; repeated or changing colors are equally valid | Same eight-row finish; no color target |
| 3 Two pedals — alternate two thread lifts before sending each row | Same cloth; two pedals, fixed weft, separate shuttle | First pedal either; each next row needs the other lift | Eight held rows, with retries/support always available |

The shell owns instruction replay, how-to, adaptation, round record, sticker, result and optional Keep. Use `ctx.companion()`; the completed scarf rests beside the companion, with no rig/wardrobe dependency. One sticker even with help. No timer, scarce yarn, lost rows while away or required return. Co-play: take turns choosing a yarn or pressing a pedal and sending the shuttle; no simultaneous hold required. Off-screen suggestion here is only “Find a stripe on your clothes together.” Paper Weaving instructions, craft materials, Gallery Walk, Loom Logic, levels 4–7, unlocks and wearable/home-project hooks are excluded.

## Drawdown and the island's holding rule

Use inspectable pure rules in the eventual `logic.ts`. VA2 uses exactly `cols=6`, `rows=8`; the study's 8×8 maximum is a future bound, not extra VA2 content. Index columns left to right `c=0..5`, rows in making order `r=0..7`. Display row 0 at the finished cloth's top, growing downward; shuttle direction alternates left/right without reversing column indices. `lift[r][c]=true` means warp on top, independent of shuttle direction. Visible cell is `lift[r][c] ? warp[c] : weft[r]`. Different-colored yarns can reveal structure; equal colors may look the same without changing validity.

A candidate lift is an exact six-boolean vector. Reject malformed input before rendering; it is not a child mistake. For a well-formed row, evaluate in this order:

1. At least one true and at least one false (otherwise `all-together`).
2. Not exactly the preceding **committed** lift (otherwise `repeat`). No preceding row means this check passes.
3. In every horizontal row and every vertical column of committed lifts plus the candidate, neither true nor false may form a consecutive run longer than three (`long-float`). Exactly three is allowed. Count structure booleans, never visible colors. Do not wrap at edges; do not join the end of one row to the next. An incomplete column uses only its existing rows. No diagonal check.

These are explicitly **the island's rules**, not a general physical theorem about looms. The study's same-shed explanation is recalled, not opened; child wording says the island's toy row slipped, and does not claim a real repeated shed must always fail. Preserve the building-session source review before implementation.

Two pedals: A lifts displayed threads 1,3,5 (`101010`), B lifts 2,4,6 (`010101`). A/B are mutually exclusive latched selections, not hold gestures. Both are valid for row 0. Auto modes choose A then B repeatedly; level 3 accepts either phase. Their alternating plans cannot trigger a float failure. No individual thread control, lift cards, arbitrary lifts or float puzzle is exposed at 1–3.

### Finite acceptance fixtures for later rule tests

`1` means lifted. W and F below denote visibly distinguishable warp/weft yarn IDs; expected visible rows follow the same left-to-right indices even on a right-to-left shuttle pass.

| Case | Committed history / candidate | Expected |
| --- | --- | --- |
| First A or first B | empty / `101010` or `010101` | accept either |
| Other pedal | `101010` / `010101` | accept; no miss |
| Same pedal | `101010` / `101010` | reject `repeat`; history stays length 1 |
| Whole shed together | empty / `000000` or `111111` | reject `all-together` |
| Horizontal boundary | empty / `111000` | accept (runs of three) |
| Horizontal overflow | empty / `111100` | reject `long-float` (four true) |
| False overflow | empty / `100000` | reject `long-float` (five false) |
| Vertical boundary | `101010`, `100101` / `101001` | accept; first column has three true |
| Vertical overflow | previous three rows above / `100110` | reject `long-float`; first column would have four true, although candidate differs and its horizontal runs pass |
| Drawdown A | warp `[W,W,W,W,W,W]`, weft F / `101010` | `[W,F,W,F,W,F]` |
| Drawdown B | same yarns / `010101` | `[F,W,F,W,F,W]`, regardless of shuttle direction |
| Equal yarns | warp and weft W / either valid pedal | six W cells, still a valid structure |
| Full scarf | eight rows of A/B or B/A alternating | eight commits, 48 visible cells, exactly one finish |

Exhaust all 64 row masks for first-row horizontal/mixed validity, all four A/B adjacent pairs, and all 256 eight-pedal plans (exactly two finish without rejection). Check every rejection leaves history/yarn/direction unchanged; following the other pedal after rejection succeeds. For levels 1–2 every eight-yarn schedule is valid (3^8 at level 2); color does not affect structure. These are proposed tests, not tests run in VA1.

## Touch, commit, retry and support

One eligible tap starts one transaction: immediate shuttle touch-down squash, throw on release, ribbon crosses, beater packs automatically, then commit. The beater is animated scenery, not a third required button. Row selection (lift and weft) is snapshotted at throw. While a throw/beater/return is busy, extra taps are ignored, never queued or counted; a held finger cannot weave multiple rows. Respect shell controls, palm rejection, pointer cancellation and leaving the canvas. Use `onTap`; free play taps never cover Home, guide or pause UI. A cancelled tap before throw changes nothing. Once thrown, scene-owned animation completes one transaction unless the scene is destroyed; destruction saves no partial row and cannot finish afterward.

Levels 1–2 choose their next lift automatically. Level 2 starts with the first pot selected and it stays selected until another pot is tapped; pot selection alone never throws. Touch-down highlights the pot, release selects and speaks its color once per yarn per round. Any number of free switches before a throw is welcome. No misses/hints at 1–2; replay is support, not assessment.

Level 3 begins with no selection. A pedal press sinks immediately and previews raised threads; release latches it. Releasing another pedal replaces the preview. Pressing the same pedal again before a throw is free. Shuttle with no selection gently cues the pedals (`loom.choose-pedal`), without miss/help debt. The shuttle deliberately submits a selected lift: a repeated committed lift makes the ribbon visibly slide loose, boings gently and returns the shuttle to its original side. Count exactly one miss for that submitted row, never for pedal exploration. Do not commit its color, advance row, beat the cloth, flip direction or finish. Clear selection after the return (also after each successful commit); retry starts from the same last committed row. Pressing during busy return does nothing.

Consecutive failed submissions at the current row reset only on a successful commit (not on pedal changes or replay). After two repeat failures, glow the other pedal and count one hint **once for this row**. Manual Show a hint gives that same valid pedal glow, and counts the same row's one hint if not already given; repeated manual/automatic help or replay does not count again. Row 0 help glows A (B remains accepted). Keep the glow until a successful commit; it must have `eventMode=none` so it cannot swallow pedal input. A new row gets a fresh cap. Replay the instruction freely; no time-based hint or wrong-answer timer. No auto-throw or forced finish. Thus two smooth rounds can adapt by the existing shell policy, but a supported completion is not independent mastery.

No Undo is required in this first slice: free color choices cannot be wrong, and invalid rows never commit. The study's general free Undo belongs to later target-matching levels. Restart remains available through the shell, with no penalty.

## Proposed layout and yarn presentation

Layout from safe `view` in `resize`, with no window-size reads. The following are **design rectangles, not measured implementation proof**. Reference logical views are landscape 1024×768 and portrait 1024×1365; interpolate extra space, without shrinking controls. Reserve top 120 for shell/title; reserve bottom-left `x=0..260, y=h-270..h` for the guide and replay, plus the shell's actual corner control bounds. Validate those against actual shell geometry at build time.

| Element | Landscape reference | Portrait reference |
| --- | --- | --- |
| Loom/warp/cloth, noninteractive | x 280..740, y 160..500 | x 250..774, y 240..850 |
| Beater sweep, noninteractive | inside loom, y 400..500 | inside loom, y 710..830 |
| Level 1 eligible play surface | remaining canvas below title, minus actual shell/guide bounds; loom itself included | same rule; use roomy center and upper loom |
| Shuttle hit target (levels 2–3) | center (850,390), 180×120 | center (810,960), 180×120 |
| Level 2 pots (only at 2) | centers (430,620), (620,620), (810,620), each 120×120 | centers (420,1160), (610,1160), (800,1160), each 120×120 |
| Level 3 pedals (only at 3) | centers (510,620), (750,620), each 140×120 | centers (490,1160), (730,1160), each 140×120 |

Pedal edges have at least 100 units between them (centers at least 240 apart), satisfying the study’s separation without overlapping hit areas. Pot centers 190 apart. Shuttle hit target stays on the same comfortable right-hand control pad even as the animated shuttle rests at either loom edge; both pad and shuttle show direction with a broad arrow. No moving-target chase. Pedals show raised thread groups with alternating line glyphs and a depressed/outlined selected state. Cloth cells and thin warp threads are not touch targets. Every required hit target stays ≥100 units on screen after scaling, with actual hit-bound and guide-clearance assertions in both orientations; a layout that cannot fit must be redesigned, not shrunk.

Reuse `src/art/palette.ts`; choose three palette IDs with fixed marks (dot, stripe, ring), repeated on pots, shuttle yarn and exposed woven segments. Give marks a dark/light outline; color-name speech supplements marks. Mark texture follows the yarn, so which strand sits on top remains visible in equal-colored cells. Light/dark separation reveals over-under; contour gaps/shadows distinguish neighboring cells. Build chooses exact palette IDs and records them: evaluate relative luminance, require ≥3:1 between each distinct warp/weft pair used to demonstrate top/bottom, and ≥3:1 for mark/background or its outline; reject a seeded palette pairing that fails. Free matching yarn choices remain legal and never miss. Do not assert every palette pair has sufficient contrast. Later rule/render tests cover the selected finite palette set, grayscale/marks, selection and sound-off state. No new art assets required: Graphics, synthesized pentatonic row sound and scene-owned animation.

## Speech, level-scoped how-to and ghost finger

Reserve these IDs in the eventual `src/content/voice-script.ts`; none are added in VA1. `ctx.instruct` sets replayable instruction; `ctx.say` speaks state feedback. State-specific replay at level 3 cues pedals when unselected, shuttle when selected; after a slip it explains the other pedal. Feedback/replay never changes counters. Cancel speech/animations on destruction through shell contracts; no clips or device acceptance claimed.

| Proposed ID | Text / use |
| --- | --- |
| `game.little-loom` | “Little Loom!” — spoken title |
| `loom.zoom` | “Tap to send the shuttle across!” — level 1 instruction |
| `loom.yarn` | “Pick a yarn. Tap the shuttle to make a scarf!” — level 2 instruction |
| `loom.pedals` | “Press a pedal, then tap the shuttle. Next row, use the other pedal!” — level 3 instruction |
| `loom.choose-pedal` | “Press a pedal to lift some threads.” — no selection |
| `loom.send` | “Now tap the shuttle.” — selected-state replay |
| `loom.slip-repeat` | “That row slipped. On our island loom, use the other pedal for the next row.” — one failed submission |
| `loom.help` | “This pedal lifts the other threads. Try it, then tap the shuttle.” — glow feedback |
| `loom.color` | “{color} yarn.” — valid palette color names only, once per chosen yarn per round |
| `loom.done` | “A scarf you made!” — before shell finish |

No unreachable all-together/float child lines required for VA2's two pedals; programmer-invalid candidates are not spoken as child errors. Grown-up how-to names the island rule explicitly.

| How-to scope | Shown steps | Demonstration |
| --- | --- | --- |
| Level 1 only | Tap the loom; watch a row cross and pack; eight rows make the scarf | Finger taps central eligible area eight times, waiting for idle/committed count after each |
| Level 2 only | Choose any marked yarn; tap shuttle; keep or change yarn until scarf ends | Select dot, send two rows; stripe, send three; ring, send three; no target sequence claimed |
| Level 3 only | Press either pedal then shuttle; use the other pedal next row; a slipped row comes back to try again | Alternate A/B for eight rows; same state machine as touch, never mutate game state |

How-to co-play tip invites turn-taking. Normal `autotouch()` completes every reachable level from exposed current state, chooses the opposite last committed pedal, waits through busy state, and respects cancellation/resize. Demo never intentionally misses; the regression play separately submits A twice, verifies one miss and unchanged row, repeats to earn one hint, replays/help again to prove the cap, then uses B and finishes. Test the bot's plan against the same holding rule; no solver or answer bypass needed.

## Placement and bounded Keep contract

Source base `3a2e29b9` (unchanged through coordinator dispatch `bb747ad6`) has **eight** Painted Canyon games: Rainbow Fingers, Fluffy Salon, Stamp Studio, Pixel Pictures, Cut Along, Draw the Pattern, Recipe Workshop and Gear Garden. The study's “Paint Pier holds four” is historical. Before Loom, age-and-younger visible counts are lap 5, toddler 7, preschool/pre-K/school 8 (games remain reachable when their highest band is younger); Loom would make these 5/8/9/9/9. With one host and a conservative signpost reservation that is at most 11 spots, below current `LAND_SPOTS=13`. This is a source-count capacity budget, **not** a passing layout test. Queued Movie Night and other future additions are not built slots: re-count at VA2, test every actual band/view/side/page and both root/classic return origins, and use `landPages` if necessary. Never squeeze targets or invent a workshop fallback because a proposed place has not shipped. Preserve stable land/game IDs and `go.*` origin routes.

Adopted Keep decision: a bounded cloth on the shared picture board, until a separate rework wardrobe definition. Existing pixel pictures are square 4–6 grids; do **not** truncate or stretch a six-by-eight scarf into that schema. Proposed new picture variant (notation only): `kind:'picture', medium:'cloth', version:1, cols:6, rows:8, cells:[48 palette indices]`. Cells are row-major visible drawdown, palette indices reference a fixed versioned allowlist of at most six existing palette IDs; no raw RGB, URLs, arbitrary objects, warp/lift history, names or bitmap. Store/render exactly those 48 cells with yarn marks derived from palette identity. It is a visual keepsake, not an editable draft or proof of structure/mastery.

VA2 must add the union/validation/render/backup handling and tests together: require exact literal dimensions/version/medium, exactly 48 integer indices in the allowlist; reject the whole malformed cloth to null (including missing/extra cells, invalid colors and unknown versions), preserve another valid picture/tune, and use existing two-slot current/previous picture ownership semantics. Keep only after completed round and explicit shell Keep, never each row or on navigation. No automatic discovery, equipment, wardrobe item or typed story result. Profile isolation and backup/restore/offline round trip remain required. Development saves may reset/reseed explicitly rather than migrate; define a clear current-format reset path at implementation cutover. This definition resets nothing.

## Build gates and proportionate proof

VA2 is one declared same-game batch of three modes plus voice/how-to/bot, placement and Keep. Before edits, repeat overlap/admission, inspect full applicable integration/pitfall/reuse contracts and review the study's cited weaving source and adopted island simplification against these fixtures. This packet adds no research or new claim of textile accuracy. Actual control/pet/land layout, palette choices, creation validation/rendering and implementation are still unproven. If Keep's shared persistence work cannot fit one bounded build, split named complete parts before claiming and explicitly retain the unbuilt Keep contract; do not silently drop it.

Future checks: typecheck, unit tests (finite rules, color independence, commit idempotency/cancellation, capped help, bot plans, registry/lands/how-to and creation validation). One filtered browser play covers each distinct entry layout/input at 1,2,3, wrong pedal, two misses/one hint and supported finish, with one portrait screenshot and ghost-finger completion at all three levels. Shared Keep/assets/catalog touch means build plus focused picture-board/profile/backup and navigation coverage, `world` for catalog navigation and production offline verification on current served build, within the browser budget. Record tested commit, exact filters, URL and not-run gaps. Do not run broad release/couch/story suites for this definition.

At VA2 finish retain iPad touch/speech/mark contrast/over-under readability and child enjoyment/comprehension checks. Lap remains a person/device gate before registration; no browser proof opens it. Living/Indigenous traditions remain excluded pending the study's community-source/reviewer gate. Paper Weaving's source/practical review and later-level/wardrobe dependencies stay separate. VA1 proves only an inspectable definition and documentation consistency.

## VA2 build claim

Worker `01a17605-b3cb-7d00-ac29-7e4ba1721a2c`, branch `codex/little-loom-va2`: claims the whole levels 1–3 batch, including bounded cloth Keep, validation/rendering, backup/profile/offline and catalog/control/route proof. Expected files: `src/games/little-loom/`, registry, lands, voice-script, howto, creations and creation-art with their tests; browser/offline scripts; README, GAMES, DESIGN, READY, ROADMAP, verification and queue closeout. Base `1775f1cb`; claim `1e5b8c64`, [PR #979](https://github.com/rjdunlap/neo/pull/979). Full allowance admitted privately; no competing Loom claim. Interrupted Scoop Shop #977/7918 stays untouched. All lap/device/later/tradition gates retained.

## VA2 building-session review (2026-10-25)

Reopened [NPS Weaving Patterns](https://www.nps.gov/articles/000/weaving-patterns.htm): plain weave has two alternating sheds and the next pick reverses over/under. The repeated-lift rejection and maximum-three float constraints remain explicitly island toy rules, not textile-strength claims; the recalled same-shed claim was not promoted to a source finding. Reviewed DESIGN integration rows, reuse map, input/rendering pitfalls, actual shell home/help/guide geometry, current creations/store/backup and picture-board rendering before implementation. Self-review only, as dispatch prohibits subagents.

Current source Painted Canyon has nine games after Movie Night. Loom is tenth; all bands, sides/pages and reference orientations fit through existing landPages/landLayout, preserving stable IDs and classic/root origins. Controls remain unscaled 120×120 yarn pots, 140×120 pedals (100-unit edge separation) and 180×120 fixed shuttle pad; the free surface excludes the shell/guide left strip. A cancelled press never submits. onTap owns immediate down feedback; release handlers own deliberate submission, with native cancel/outside/blur/resize cleanup.

Version1 cloth palette indices are purple/blue/red/white. Colored yarn uses the existing swatch outline shade, white warp uses its fill. Each distinct weft/warp demonstration pair measures at least 3:1; two-tone dot/stripe/ring marks and white-warp crosses survive without color. The save contains only the 48 visible row-major palette indices, never lift history or a bitmap. The board letterboxes six-by-eight cells without stretching. Strict malformed-cloth rejection preserves valid previous pictures and tunes. Existing current/previous ownership, explicit shell Keep, profile writes and backup format remain; no migration is needed. A developer can reseed with the existing grown-up Reset progress (undo snapshot retained), or use a new isolated profile; this implementation resets no real save.

Implementation title uses `loom.title` rather than the reserved `game.little-loom` so it remains on device speech with the rest of this game under the existing clip-selection policy. No recorded/generated audio or art assets were added. Lap, actual iPad speech/touch/readability, child/coplayer, later levels, wardrobe and tradition gates remain open.

## Little Loom 4–5 (VA4)

Defined 2026-11-24 from the [visual-art study](../deep-dives/subjects/visual-art.md#a-first-games-ladder-little-loom) levels 4–5 and the adopted window decision (pre-K 3–4, school 4–7), branch `claude/define-little-loom-4-5`. **Definition only; nothing playable, registered or saved by this packet.** VA5 (a separately admitted build) carries the gates below. Where this section is more specific than the study's table it wins: the sample is a fixed authored cloth, so every level here has exactly one accepted plan, and level 5's sample can also turn the line back.

Fun action: weave a scarf that comes out like the sample on the little cloth. Learning purpose: a cloth's look comes from a plan, the warp, the weft yarn of each row and which threads lift, and a plan can be read off a picture and revised row by row. This is an island toy model of color-and-weave and twill, not evidence of real textile structure or a developmental threshold. Pattern Train owns copying a color sequence; the overlap test below keeps this level from becoming that.

Same ID `little-loom`, art subject and land; ranges become toddler 1–2, preschool 2–3, **prek 3–4, school 4–5**, defaults at the range minimum (so school opens at 4 and reaches 5 after two smooth rounds). Levels 6–7, lap and grown-up stay absent. No save field, creation shape or palette change: the Keep is today's 48 visible cells, using two of the four allowed palette indices at both levels. No recorded audio, no new art assets (`Graphics`).

### Cloth, yarn and samples

Same loom as levels 1–3: `cols=6`, `rows=8`, the island holding rule unchanged (`rejection`), the same transaction (pedal latched, then the shuttle pad throws once). `L` and `D` below are a light and a dark yarn; the build picks the pair from the palette it already uses and records it. It must measure at least 3:1 relative luminance between L and D, and the two keep their dot and stripe marks, so the check never depends on hue.

Level 4 *Checks* uses two pedals A (`101010`) and B (`010101`), a fixed two-color warp, and two yarn pots (L and D) that stay selected until another is tapped. Level 5 *Diagonal* uses a fixed dark warp (all `D`), a fixed light weft (all `L`, no pots) and three pedals that each lift every third thread: P1 threads 1 and 4 (`100100`), P2 threads 2 and 5 (`010010`), P3 threads 3 and 6 (`001001`). Every pedal leaves at least one thread down and none repeats the one before it; the island rule is the same code path as level 3.

A sample is a fixed authored 6×8 grid shown beside the loom, listed here as `rows 0–7` with the visible cell colors left to right. Seeded RNG picks one sample per round and may vary only harmless scenery, never a sample, its row order or the yarn marks.

| Sample | Warp | Plan (pedal, weft yarn per row) | Rows of the sample |
| --- | --- | --- | --- |
| 4a Steps | `LLDDLL` | A B A B A B A B, weft `LLDDLLDD` | LLDLLL · LLLDLL · LDDDLD · DLDDDL, then the same four again |
| 4b Bands | `LDLDLD` | A B A B A B A B, weft `LLDDLLDD` | LLLLLL · LDLDLD · LDLDLD · DDDDDD, then again |
| 4c Steps, other way | `LLDDLL` | B A B A B A B A, weft `LLDDLLDD` | LLLDLL · LLDLLL · DLDDDL · LDDDLD, then again |
| 5a Climb right | all `D` | P1 P2 P3 P1 P2 P3 P1 P2, weft all `L` | DLLDLL · LDLLDL · LLDLLD, repeating, 8 rows |
| 5b Climb left | all `D` | P3 P2 P1 P3 P2 P1 P3 P2 | LLDLLD · LDLLDL · DLLDLL, repeating, 8 rows |
| 5c Turn back | all `D` | P1 P2 P3 P2 P1 P2 P3 P2 | DLLDLL · LDLLDL · LLDLLD · LDLLDL · DLLDLL · LDLLDL · LLDLLD · LDLLDL |

Scripts written for this packet checked the table. Each sample has **exactly one accepted plan** over every pedal choice the island rule allows and every yarn choice (the first row's pedal and yarn are fixed by the sample, so there is no free first row), and each 5x plan passes the island rule at every row. Acceptance is the drawdown: a woven row is right if its six visible cells equal the sample row at the same index (`drawdown(warp, weft, lift)`, as in the existing logic). Rotating the pedal order does not match unless the cells match. The build's tests re-derive all six counts and fail if a sample is added with more than or fewer than one plan.

**Pattern Train overlap test (decided here).** Pattern Train asks her to copy or continue a color sequence read off a line. Little Loom passes only if, for every level 4 sample, the weft yarn plan is not equal to any single column of the sample (checked on the three samples above: the weft `LLDDLLDD` against each column, no column matches), and for level 5 no weft choice exists at all, so the choice there is always structure. The sample is read as a whole cloth, the cell colors come from warp, weft and lift together, and nothing asks her to name or continue a sequence.

### Rows, mistakes, Undo and help

Rows are judged at throw, against the sample row at the next row index. Re-using level 3's states: no pedal selected cues the pedals, a selected pedal and the shuttle submit.

- A repeated pedal, or at level 5 a row that breaks the float rule (for example P1 P2 P1 P2: the fourth row would leave thread 3 down for four rows): the ribbon slips and the shuttle returns, as at level 3. The row is not woven; one miss. The float slip gets its own line, below.
- A row that is allowed but differs from the sample row (the wrong yarn at level 4, the wrong pedal at either level, or both): the row **is woven**, the island shows how it came out, the sample row pulses, one miss. It stays on the loom. It never cuts a scarf, never locks anything and is easy to undo.
- **Undo row** (a pictured 120×120 button) removes the last woven row and restores the previous pedal, yarn and direction; free at any depth and any time, never a miss or a hint. Restart and replay are free as before.
- A row matching the sample row is woven with the usual beat. The scarf is cut off only when eight rows are woven **and all match**. Rows woven above a standing mismatch are judged against their own sample row (so they cost a miss only if they differ themselves); if the eighth row is woven while any earlier row differs, nothing finishes, the earliest differing row pulses, the pet says “Look at the sample again.” and Undo pulses. No count changes for that.
- Accounting follows level 3: one miss per judged row that slips or differs, counting by submitted row, never for pedal or yarn exploration. After two misses at the same row index, with the loom on a matching prefix, one hint glows the right control for that row (the pedal if the pedal is wrong, otherwise the yarn at level 4); it counts **once for that row index** and is kept until the row matches. Manual **Show a hint** gives the same glow with the same one-per-row cap. If a mismatch stands, help pulses Undo instead and counts no hint. A new row index gets a fresh cap; replay is free; no time-based hint. Supported completion is not independent mastery, and the sticker is the shell's, once.

### Layout and touch

Same transaction, `onTap` for down feedback, release for deliberate submission, native cancel, outside and blur cleanup, and scene-owned timing as in levels 1–3. Active targets stay at least 100×100 logical units after scaling with at least 16 units between controls and are never shrunk; the sample and the cloth are not touch targets. These are **design rectangles, not measured proof**, on the 1024×768 landscape and 1024×1365 portrait references with the top 120 and the bottom-left guide strip (`x 0..260, y h−270..h`) reserved; the build checks them against the real shell geometry at every phone view and checkpoints for a placement decision instead of shrinking a target.

| Element | Landscape | Portrait |
| --- | --- | --- |
| Loom (as VA2) | x 280..740, y 160..500 | x 250..774, y 240..850 |
| Sample cloth, noninteractive, 35-unit cells | x 40..250, y 240..520 | x 30..240, y 300..580 |
| Shuttle pad 180×120 | center (880,220) | center (810,960) |
| Undo row 120×120 | center (880,520) | center (950,800) |
| Level 4 pots 120×120 | (824,360), (960,360) | (420,1190), (610,1190) |
| Level 4 pedals 140×120 | (400,660), (640,660) | (380,1010), (620,1010) |
| Level 5 pedals 140×120 (100 apart) | (360,660), (600,660), (840,660) | (340,1170), (580,1170), (820,1170) |

Tight spots to confirm first: the landscape pots end 4 units from the right edge, and the portrait level 4 pedals sit 30 units from the shuttle pad. Pedals show their raised threads with line glyphs (level 5: every third thread) and a depressed state when latched.

### Speech, how-to and ghost finger

New lines for `voice.ts`, drafts to be reworded as spoken: `loom.checks` “Make a cloth like the sample! Pick a pedal and a yarn, then tap the shuttle.” (level 4); `loom.diagonal` “Make the line climb, like the sample!” (level 5); `loom.differs` “This row looks different. Look at the sample again.”; `loom.slip-float` “That row slipped. On our island loom, try a different pedal.”; `loom.help-yarn` “Try this yarn.” and `loom.help-pedal` “Try this pedal.” (glow lines); `loom.same` “Just like the sample!” before the shell finish. `loom.slip-repeat` and `loom.color` are reused; the unreachable `loom.choose-pedal` and `loom.send` cues carry over. Level-scoped how-to cards: level 4 “Look at the sample. Pick the pedal and the yarn that make each row.”; level 5 “Press the pedals in the order that makes the line climb.” Co-play: one reads the sample, the other presses. Off-screen suggestion: “Find a checked or striped cloth at home together.”

`autotouch()` follows the shown sample through public input with the ghost finger: pedal, yarn (level 4), shuttle, for eight rows. Regression plays (filtered, not the demo) at each level: a wrong row, Undo, two misses at one row to earn exactly one hint, a repeated pedal slip, at level 5 the P1 P2 P1 P2 float slip, then a clean finish.

### Build gates for VA5

Build tier: new levels on an existing interaction, with the new school band range, so typecheck, `npm run format:check`, rule tests (re-derive the six one-plan counts and the Pattern Train assertion, row judging by index, the miss and hint accounting, Undo restoring pedal, yarn and direction, finish only when all eight match, every authored sample passes the island rule), the layout test (`layout.test.ts`) at every phone view and orientation for both levels, registry, lands and how-to tests (the school band now lists Little Loom; the land page must still fit one screen), one filtered browser play of level 5 and level 4 with a wrong row, Undo, two misses to one hint and a clean finish, one portrait screenshot at level 5 and `fingerdemo` at 4 and 5. Not run for this definition: any code, browser, layout or contrast measurement. Still open and parked: real speech, whether the sample reads at 35-unit cells on a phone, and any child or co-player observation; lap stays unclaimed, and levels 6–7 are [defined below](#little-loom-67).

### VA5 build claim

Branch `claude/little-loom-4-5` (Claude routine A, 2026-11-24) claims the whole levels 4–5 build: `src/games/little-loom/` (logic, layout, index, voice, howto, tests), the school and prek ranges, `docs/games/little-loom.md`, a browser play case, READY and verification closeout. No save, creation or palette change.

## Little Loom 6–7

Defined 2026-11-30 from the [visual-art study](../deep-dives/subjects/visual-art.md#a-first-games-ladder-little-loom) levels 6–7 and the adopted decisions (school 4–7; at 6–7 only a pressed Check can miss), branch `claude/define-little-loom-6-7`. This is the study's **VA5 definition** (the study numbers the 4–5 build VA5 too; the sections above call it that); its build is **VA6**. **Definition only; nothing playable, registered or saved by this packet.** Where this section is more specific than the study's table it wins.

Fun action: punch a card for each row, send the shuttle and see a picture appear in the cloth (level 6); dress the loom in light and dark threads and watch the same weave turn into lines, stripes or steps (level 7). Learning purpose: what shows on top is decided by which threads lift **and** by the colors of both thread sets, so a card is a plan for structure, not a copy of the picture; and the same structure with a different color order makes a different look. An island toy model of lift-card weaving and color-and-weave, not evidence of real textile strength or a developmental threshold.

Same ID `little-loom`, art subject and land. Ranges become toddler 1–2, preschool 2–3, prek 3–4, **school 4–7**, default at the range minimum; lap and grown-up stay absent. **Cloth size:** the study's level 6 names a 6 × 6 cloth; this packet keeps **6 × 8** at both levels, so the Keep stays today's 48 visible cells (two of the four allowed palette indices, the level 4–5 light and dark pair, `LIGHT` and `DARK`). No save field, creation shape or palette change; no recorded audio or new art assets (`Graphics`).

### Level 6 *Lift cards*

Each row is woven from a **lift card**: six holes, one per warp thread, punched or not (`lift[r][c]`). The island holding rule is unchanged and is the same code path as levels 3–5 (`rejection`). The warp is striped light and dark and the weft changes color by row, so for each cell:

- **forced** where warp and weft differ: the target's color decides the hole (lift where the target shows the warp's color);
- **free** where warp and weft match: the cell shows that color either way, and the holding rule decides which choices are allowed.

Targets are fixed authored 6 × 8 pictures (rows 0–7, cells left to right, `L` light, `D` dark). Seeded RNG picks one per round and may vary only harmless scenery.

| Target | Warp | Weft by row | Rows of the target | Card sets that weave it |
| --- | --- | --- | --- | --- |
| 6a Diamond | `LLDDLL` | `LLDDDDLL` | LLDDLL · LLDDLL · LDDDDL · DLDDLD · DLDDLD · LDDDDL · LLDDLL · LLDDLL | 42,336 |
| 6b Hourglass | `LLDDLL` | `DDLLLLDD` | DDDDDD · LDDDDL · LLDDLL · LLLDLL · LLDLLL · LLDDLL · LDDDDL · DDDDDD | 29,529 |
| 6c Zigzag | `LLLDDD` | `LLLLDDDD` | LLLDLL · LLLLDL · LLLLLD · LLLLDL · DLDDDD · DDLDDD · DLDDDD · LDDDDD | 458,325 |

Each target has 24 forced and 24 free cells. 6a and 6b share a warp, so the weft order alone turns a diamond into an hourglass. A heart was tried and is not reachable on 6 × 8 with stripes (its free cells would need the other color), so the study's heart is dropped. Acceptance is the drawdown: a cloth is right if all 48 visible cells equal the target, by any card set that passes the holding rule; the count above is how many such sets exist.

**Picture Bytes overlap test (restated against the built game).** Picture Bytes, [Pixel Pictures levels 11–12](picture-bytes.md), reads a card as a key: 1 is a filled square, 0 an empty one, left to right. On a loom with one solid warp and one solid weft, a lift card is exactly that key (a hole is a dark cell), so it would be Picture Bytes. Level 6 passes because, for every target above: (1) a card set punched as the target's dark cells does not weave the target, and neither does one punched as its light cells; (2) leaving every free cell down breaks the holding rule somewhere, and so does lifting every free cell, so the free cells need thought; (3) in 6c the rule alone decides two free cells (row 3 thread 0 and row 4 thread 3 must be lifted). Scripts written for this packet checked (1)–(3) and every count in the table. **A build that drops the striped warp or the row-changing weft moves this rung to Picture Bytes**; the build's tests fail if any target loses these properties. Pixel Pictures level 14 ([Two keys](pixel-pictures-two-keys.md), defined 2026-12-07) adds a two-colour key, the solid-warp case exactly; this test is unchanged by it.

**Touch and weaving.** The current row's card shows six holes; tapping a hole toggles it with immediate down feedback and lifts that thread on the loom as a preview. A fresh card starts as the **inverse of the previous row's card** (row 0 starts as `101010`), so the loom begins as plain weave and she changes only what the picture needs. The inverse always passes the holding rule (it is never all-together, never a repeat, keeps the same horizontal runs, and makes every column alternate), and a rule test pins that. The shuttle pad weaves the card as the next row, with the usual transaction and beat. A card the rule refuses slips and the shuttle returns, **free**, with a spoken reason (`loom.slip-all`, `loom.slip-card`, `loom.slip-float-card` below). Each row index keeps its card: **Undo row** (free, any depth) unweaves the last row and puts its card back in the slot, and a row woven again offers its remembered card, so fixing an early row is undo, change, then shuttle taps. A remembered card that no longer passes the rule simply slips, free.

**Check, misses and help.** Weaving to look is free and quiet: no row is judged when it is woven. **Check** (a pictured 120 × 120 button) appears once all eight rows are woven. All 48 cells match: `loom.same`, then the shell finish. Otherwise one miss, the differing cells glow and the pet says `loom.check-differs`. A wrong cell is always a forced cell, so the hole to change is known. After two wrong checks in a round, one hint: Undo pulses until the loom is back at the earliest differing row, then that row's holes to change glow (`loom.help-hole`). It counts **once per row index**; manual Show a hint gives the same glow under the same cap, and before any wrong check it glows the earliest differing woven row the same way. Undo, hole changes, slips and replay never count.

### Level 7 *Same cards, new yarns*

The cards are fixed and shown on the loom (not touch targets): **plain weave** (`101010`, `010101` alternating) or level 5's **twill** (P1 P2 P3 repeating). She chooses the colors instead: six **warp tiles**, one per thread, and a **weft rack** whose tiles repeat down the cloth, four tiles at plain weave (so two-and-two orders are possible) and three at twill (one per card). Every tile toggles light and dark on tap, with its dot or stripe mark; all start light. The cloth always weaves: the shuttle pad weaves all eight rows from the current plan in one animated pass (about 0.3 s a row; taps while busy are ignored), **free**. Changing any tile after weaving clears the cloth back to bare warp, free, so the next pass shows the new plan.

| Target | Card | Order that makes it | Rows of the target |
| --- | --- | --- | --- |
| 7a Fine lines | plain | warp `LDLDLD`, weft `DLDL` | LDLDLD in every row |
| 7b Thin stripes | plain | warp `LDLDLD`, weft `LDLD` | LLLLLL · DDDDDD, alternating |
| 7c Little steps | plain | warp `LLDDLL`, weft `LLDD` | LLDLLL · LLLDLL · LDDDLD · DLDDDL, then again |
| 7d Dashes | twill | warp `DLLDLL`, weft `LDD` | DLLDLL · DLDDLD · DDLDDL, repeating, 8 rows |

7a and 7b are the lesson in one pair: the same yarns on the same card, in a different weft order, turn vertical lines into horizontal ones. 7c is level 4's *Steps* cloth, now reached by choosing the order rather than the rows. An exhaustive search over every warp (64) and every weft rack (16 at plain weave, 8 at twill) found **exactly one accepted order** for each target, so the hint is never ambiguous; acceptance is still the drawdown, and the build's tests fail if a target gains or loses an accepted order.

**Pattern Train overlap test.** Pattern Train owns copying a color sequence. No accepted order here can be read **both** off a row of the target (the warp) **and** off a column (the weft, repeated to eight rows). That is all the test claims: in 7a the warp alone equals every row, and in 7b the weft alone equals every column, so one half can be copied, never the whole plan.

**Check, misses and help.** Check appears once a cloth is woven. A match finishes as level 6. Otherwise one miss, the differing cells glow, `loom.check-order`. After two wrong checks, one wrong tile glows (the first tile, warp left to right then weft top to bottom, that differs from the one accepted order; `loom.help-tile`); a hint counts **once per tile**, and manual Show a hint gives the same glow under the same cap. Tile changes, weaving and replay never count.

### Layout and touch

Design positions (centers, in the units `layout.ts` uses), **not measured proof**; the build places them in `sideLayout` and `uprightLayout` and extends `layout.test.ts` and `upright.test.ts` for both levels at every phone view, and stops at a placement checkpoint rather than shrinking a target. Holes and tiles are 100 × 100 with centers 116 apart (16 between edges). Thin lines run from each hole or warp tile to its thread, since the 116 spacing is wider than the loom's threads. The target sits where levels 4–5 show the sample; the shuttle pad is `shuttle45`.

| Element | Phone held upright (768 wide) | Sideways (1024 reference) | Tall sideways plan |
| --- | --- | --- | --- |
| Card holes (6) or warp tiles (7), six in a row | x 94 + 116i, row A | x dx + 352 + 116i, y h − 125 | x dx + 222 + 116i, y 840 |
| Undo (6 only) | (200, row B) | (dx + 880, 500), as 4–5 | (dx + 380, 1000) |
| Check | (380, row B) | (dx + 880, 360) | (dx + 560, 1000) |
| Shuttle pad | (600, row B) | (dx + 880, 220), as 4–5 | (dx + 800, 1000) |
| Weft rack (7 only), 4 or 3 tiles down | x 704, y loom.y + 60 + 116i, with the loom moved to x 260 | x dx + 640, y 175 + 116i | x dx + 750, y 300 + 116i |

Row A and row B are the existing `uprightLayout` rows (`loom.y + 8·cell + 110`, then 150 lower). Tight spots to confirm first: sideways, the fourth weft tile ends 20 above the warp tiles and the first starts 5 below the reserved top 120; upright, the weft rack ends 14 from the right edge and needs the loom 10 units left of where levels 1–5 put it.

### Speech, how-to and ghost finger

New lines for `voice.ts`, drafts to be reworded as spoken: `loom.cards` “Punch holes to lift threads. Make a cloth like the picture!” (level 6); `loom.orders` “Make each thread light or dark, then weave a cloth like the picture!” (level 7); `loom.slip-all` “That row slipped. Lift some threads and leave some down.”; `loom.slip-card` “That row slipped. Make this card different from the last one.”; `loom.slip-float-card` “That row slipped. A thread stayed up or down too long, so change a hole.”; `loom.check-ready` “All eight rows! Press Check to compare.”; `loom.check-differs` “Some squares look different. Undo back to that row and change its card.”; `loom.check-order` “Some squares look different. Try light or dark somewhere else.”; `loom.help-hole` “Try this hole.”; `loom.help-tile` “Try this one.” `loom.same` is reused. How-to cards: level 6 “Punch the holes that make each row look like the picture. Weave all eight rows, then press Check.”; level 7 “Tap a thread or a weft yarn to make it light or dark. Weave, then press Check.” Co-play: one reads the picture aloud, the other punches or taps. Off-screen suggestion: “Look closely at a woven cloth together: which threads are on top?” Grown-up descriptions: 6 “Lift cards: punch which threads lift in each row so the cloth matches a picture, under the loom's rules”; 7 “Same cards, new yarns: choose the order of light and dark threads that turns a fixed weave into a target look”.

`autotouch()` follows a stored solution through public input with the ghost finger: at 6, a valid card set per target (its own rule test: it weaves the target and passes the holding rule), punching only the holes that differ from the prefilled card, eight shuttle taps, then Check; at 7, the accepted order's tiles, one weave, then Check. Regression plays (filtered, not the demo): at 6 a slipped card, a wrong Check, Undo back and fix, a second wrong Check earning exactly one hint, then a clean finish; at 7 a wrong Check, two wrong checks to one tile glow, then a clean finish.

### Build gates for VA6

Build tier: a new interaction (lift cards, tiles, Check) on the existing game, with the school band widened, so typecheck, `npm run format:check`, lint, rule tests (re-derive the three card-set counts, the mask and free-all failures and 6c's two rule-decided cells; the prefill inverse always passes; exactly one accepted order per level 7 target and the never-both-strips test; drawdown acceptance; Check accounting and the per-row and per-tile hint caps; Undo keeping cards; the bot plans), `layout.test.ts` and `upright.test.ts` for both levels at every phone view, registry, lands and how-to tests (school now 4–7; the land page must still fit one screen), one filtered browser play of levels 6 and 7 with the regression steps above, one upright phone screenshot at level 6 and `fingerdemo` at 6 and 7. Not run for this definition: any code, browser, layout or contrast measurement. Still open and parked: real speech, whether 116-spaced holes read as one card per row on a phone, and any child or co-player observation; lap stays unclaimed.

### VA6 build claim

**Built 2026-11-30** ([PR #2547](https://github.com/rjdunlap/neo/pull/2547); [verification](../verification/2026-11-30-little-loom-levels-6-7-va6.md)); every count and one-order result above reproduced in `cards.test.ts`. Branch `claude/little-loom-6-7` (Claude routine A, 2026-11-30) claimed the whole levels 6–7 build: `src/games/little-loom/` (logic, layout, game, index, voice, howto, tests), the school range 4–7, `docs/games/little-loom.md`, a browser play case, READY and verification closeout. No save, creation or palette change.
