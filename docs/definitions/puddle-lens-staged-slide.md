# Puddle Lens, level 12: Move the slide (definition)

**Built:** level 12 (PR #2962, 2026-12-08); to change it, read “Accounting, help and finishing”, then `src/games/puddle-lens/levels12.test.ts`.

**Defined:** 2026-12-07, grown-up band, docs only. Level 12 is the fourth Slide Files rung, after [level 11](puddle-lens.md#slide-files-levels-911-definition-2026-11-16) *Open cases*. It answers [open item 5](puddle-lens.md#open-items-for-slide-files) (a staged slide, the study's "power and stage") and the [study's grown-up row](../deep-dives/subjects/cells-microbes.md#an-answer-for-every-audience) ("pick the next power and stage until only one candidate survives"). Written against the built game (`src/games/puddle-lens/files.ts` via `logic.ts`: `FILE_SAMPLES`, `survivors`, `judgeCase`, `OPEN_CASE_IDS`, `helpFor`, `lensLayout`, `LEVELS.grownup = {9,11}`). No code, voice line, band or save field changes in this definition. The build widens `grownup` to `{9,12}`; nothing is renumbered.

## Why this rung

At levels 9–11 every file is one fixed spot: the thing on the slide is always in the middle of the view, so the only question is how close to look. A real microscope view is a small circle of a bigger slide, and the closer the stop, the smaller that circle. A view with nothing in it says only that **this part** of the slide is empty. Level 12 adds the stage: the thing is somewhere else on the slide, the first microscope view is plain water, and she moves the slide to find it before she can decide anything. The new mistake the level is for is closing a file on one empty view: "nothing here" is not "not enough evidence".

That keeps the [identity test](../deep-dives/subjects/cells-microbes.md) (the central decision is still what the view can show), and the October 23 decision applies as at levels 9–11: this session's source check stands in for a biology reader.

## Source check (this session)

| Claim the level relies on | Source | How it was read |
| --- | --- | --- |
| Going to a higher-power objective makes the field of view smaller ("every time you increase the power of the objective, the field gets smaller"); a lower power has the greater field of view, which is why observation starts at the lowest power; the slide is moved "using the stage control knobs to center your specimen" | [LibreTexts, General Biology Laboratory Manual, 3.2: Total Magnification, Calculating Field of View, and Estimating Specimen Size](https://bio.libretexts.org/Courses/Northeast_Wisconsin_Technical_College/General_Biology_Laboratory_Manual/Laboratory_03:_Introduction_to_Light_Microscopy/3.02:_Total_Magnification_Calculating_Field_of_View_and_Estimating_Specimen_Size) | Opened 2026-12-07 (CC BY 4.0). Supports the stage control, the empty first view, and the hint that scans at stop 3 rather than stop 4 |
| The diameter of the field of view is inversely proportional to the magnification | [University of Wisconsin Botany 130, *Calculating the Diameter of the Field of View*](https://botit.botany.wisc.edu/botany_130/microscope/diameter.html) | Opened 2026-12-07: "inversely proportional". Supports the how-to note, which says "smaller" and gives no number |

Every claim about what each sample shows at each stop is unchanged from levels 9–11 and their opened sources. **Not used:** a measured field width, a magnification number, or any claim that a hand lens or the eye can or cannot find the thing on the slide (no opened source gives it for these sizes, so stops 1–2 give no clue where the thing lies).

## What you do

- A case folder and three field-guide cards, as at levels 9 and 11, with the can't-tell button (the folder button at stop 4).
- **The stage.** Two large arrow buttons move the slide one spot left or right. The slide has **three spots** in a row; a small strip of three dots under the lens shows which spot is under the microscope (a picture; touch-down speaks "The slide is at the left", "…in the middle", "…at the right"). Moving is free at every stop and never a miss.
- **Stops 1–2** show the whole drop, as built, with a thin ring on it marking the part the microscope stops will show. The ring moves with the stage. Nothing on the drop at stops 1–2 shows where the thing is.
- **Stops 3–4** show only the spot under the microscope: the built drawing of the sample if it is there, plain water if not.
- **Every file starts at the middle spot, and the thing is never there** (left or right by seed), so the first microscope view is always plain water.

## The model, added beside the Slide Files rules (`files.ts`, re-exported from `logic.ts`)

- **A staged case** is a level 9 or 11 case plus the spot where its unknown lies: `{ case, at: 'left' | 'right' }`. The other two spots are plain water. No decoy (a bubble beside the sample would rule out cards about the thing, so it is left for a later rung; [open items](#open-items)).
- **One new view mark, `clear`:** nothing in this part of the slide. It is not `none`. `none` means the thing is there but shows no evidence yet (the green ball at stop 3); `clear` means the thing is not in the view.
- **`viewAt(staged, stop, spot)`**: at stops 1–2 the whole drop (the built evidence, none); at stops 3–4 the unknown's built evidence at that stop if `spot === at`, else `clear`.
- **`survivorsAt(staged, stop, spot)`**: on a `clear` view, **all three cards** (an empty part of the slide rules nothing out); otherwise the built `survivors(case, stop)`. A test checks that it equals `survivors` whenever the spot is the thing's spot.
- **`judgeStaged(staged, stop, spot, answer)`**: the built `judgeCase` on the thing's spot. On a `clear` view the judge says nothing about any card, because the view holds no evidence and an earlier view of the thing may already have ruled a card out (the judge stays stateless, as at levels 9–11):
  - **every press is free** and speaks `lens.file.see.clear` ("Look: nothing in this part of the slide. Move the slide and look again."): a card, or can't tell yet below stop 4. Never the built `lens.could-be` or "right for now", which would be false about a card an earlier view ruled out;
  - **except not enough evidence at stop 4, which is a miss** with the same line. This is the level's one new miss. On an open case's own spot at stop 4 the folder button is right, as at level 11.
- **Cases.** The staged pool is the nine cases whose drawings fit one spot: N1–N6 (level 9) and O1, O2, O5 (level 11). O3 and O4 are left out: cork and onion skin are sheets of cells that fill the whole slide, so there is no empty spot to move away from.

| Staged case | Unknown | Closes at | Right close on its spot | What an empty spot teaches |
| --- | --- | --- | --- | --- |
| S1 (N1) | green ball | 4 | green ball | a dot at stop 3 is not plain water |
| S2 (N2) | bubble | 3 | bubble | |
| S3 (N3) | cheek cells | 3 | animal cells | |
| S4 (N4) | onion skin | 3 | living plant cells | |
| S5 (N5) | silt | 4 | silt | |
| S6 (N6) | swimmer | 3 | swimmer | |
| S7 (O1) | tiny dot, drifting | 4 | **not enough evidence** | the folder is wrong on plain water and right on the dot |
| S8 (O2) | tiny dot, jiggling | 4 | **not enough evidence** | as S7 |
| S9 (O5) | green ball | 4 | green ball | as S1 |

- **Rounds.** Three files from S1–S9, no unknown twice, **at most one** open case (S7 or S8), and at least one that closes at stop 4. Seeded from `ctx.rng`: the cases, their order, `at` for each, the card order and positions. Because every file starts in the middle and the thing is never there, each file needs at least one stage move.
- **Motion** as built (at most 30 units a second, still while a finger is down). A moving thing stays inside its own spot's view; it never drifts into a neighbouring spot.

## First round (authored)

S2, S7, S1, with the bubble at the right, the drifting dot at the left and the green ball at the right: one open case, one stop-4 close, no unknown twice. Replays are seeded.

- **The bubble file.** Stop 3 in the middle is plain water. She taps **an air bubble**: free, "Look: nothing in this part of the slide. Move the slide and look again." One press of the right arrow and the thick edge with an empty middle is in view; **an air bubble** closes the file.
- **The drifting dot.** She turns to stop 4 in the middle: plain water. She presses **not enough evidence**: a boing and the plain-water line (one miss). She moves left; the faint dot drifts at stop 4; **not enough evidence** is now right: "Right. Even this close, two cards fit. This lens can't settle it."
- **The green ball.** Show a hint at stop 1 in the middle: the dial turns to stop 3, the right arrow glows, and the companion says the plain-water line (one hint). She moves right: a dot. At stop 4 an edge and parts inside show, and **a green ball** closes the file.

A rule test plays this story through `judgeStaged` and `helpFor`: one miss and one hint.

## Screen and controls

- **The stage pair.** Two arrow buttons, each at least 110 units, sit below the lens view at its left and right edges (landscape) or between the view and the answers (upright), clear of the stop buttons, the four answers, the pause corner and the pet corner. `lensLayout(v, 12)` returns a `stage: Rect[]` and checks it with the other targets. The stage takes room from the lens view, never from a target: the view shrinks first, and `lensLayout` returns null rather than put a stage button under 87 units (the four answers' fallback size; the `grownup` floor is 64). The build records the lens radius and the smallest target at the four `lands.test.ts` views and on a 390 × 844 phone in the [thumb table](phone-portrait.md).
- **The spot strip** (three dots, the current one filled) is a picture under the lens, not a target. At an end spot the arrow that would leave the slide is dimmed, and a press on it boings softly and says "This is the end of the slide." It is never a miss.
- **A stage move** slides the view sideways in a short scene-owned tween (the built view drawings, not a continuous pan); a second press during the tween jumps to the settled spot. At stops 1–2 only the ring moves.
- **Answers, cards, the folder button and the folder stamp** are level 11's, unchanged.

## Accounting, help and finishing

As level 11, with one addition:

- **Misses:** level 11's, plus the folder button on plain water at stop 4. One per press.
- **Free:** every stage move and dial turn, and every press on plain water except the folder at stop 4 (each speaks `see.clear`); on the thing's spot, what level 11 makes free.
- **Glow:** after two misses on one file, the right answer glows; on plain water the arrow toward the thing glows first (it names a direction, not an answer), then the answer once the thing is in view.
- **Hints:** at most one counted per file. `helpFor(12, file, stop, spot)` returns `{ do: 'move', toward }` while the thing is not in view (the hint turns to stop 3 first if the dial is at 1, 2 or 4, because the lower microscope stop is the one to scan at, and the companion says `lens.file.see.clear`), then `{ do: 'turn', stop }` at the closing stop as at levels 9 and 11.
- **Finish:** after the third file, `ctx.finish({ misses, hints })`, one sticker, no journal entry (decision 7). The shell's rule steps within `{9,12}`.

## Speech (`voice.ts`)

New `lens.file.*` lines, device speech until clips are rendered:

- `instruct.stage`: "What is on this slide? It isn't in the middle. Move the slide to find it, then look closer."
- `see.clear`: "Look: nothing in this part of the slide. Move the slide and look again."
- `stage.left`, `stage.middle`, `stage.right`: "The slide is at the left." / "…in the middle." / "…at the right."
- `stage.end`: "This is the end of the slide."

Every other line is level 9's or 11's. None says microbe, bacteria, germ, a species, a magnification, a field width or where a slide came from (the level 11 test extends to these keys). Run `node scripts/content-barrels.mjs` after `voice.ts` and `howto.ts` change.

## Rule tests (`logic.test.ts`, or a new `levels12.test.ts` beside `levels11.test.ts`)

- **Views:** for every staged case, stop and spot, `viewAt` is `clear` exactly when the stop is 3–4 and the spot is not the thing's; stops 1–2 are the built evidence at every spot.
- **Empty spots rule nothing out:** `survivorsAt` on every `clear` view is all three cards; on the thing's spot it equals `survivors`.
- **The new miss:** the folder button at stop 4 on plain water is a miss for every staged case, and on S7 and S8 it is right on the thing's spot; every other press on plain water, at every stop, is free and speaks `see.clear`, never `lens.could-be` or a right-for-now line.
- **No case closes without a move:** for every round across 500 seeds, each file's `at` is left or right; no unknown twice; at most one open case; at least one stop-4 close.
- **Help converges:** following `helpFor` from the middle at stop 1 reaches the right close for every staged case, moving at most twice and turning to stop 3 before moving; a scripted file (folder on plain water, hint, right close) counts one miss and one hint.
- **Layout:** `lensLayout(v, 12)` at the four `lands.test.ts` views and 390 × 844 has two stage buttons of at least 87 units, overlapping nothing and clear of both corners; registry, lands, how-to and voice tests pass with `grownup: {9,12}`.

## Ghost finger and how-to card

- **Ghost finger:** `autotouch()` at level 12 follows `helpFor`: turn to stop 3, press the arrow toward the thing, turn to the closing stop, tap the right close.
- **How-to card:** step "Move the slide until the thing is in view, then look closer and choose a card" `{ from: 12, to: 12 }`; the finish "All three files closed" and the free-looking note widen to `{9,12}`; a new note `{ from: 12, to: 12 }`: "A microscope sees a small part of the slide, and the closer stop sees less. Nothing in view means nothing in this part, so move the slide before you close the file." The level 11 notes on open cases widen to 12.
- **Plan name** (`PLANS`, 12th): "Move the slide: find the thing on the slide, then name it or close the file". `describeLevel(12)` follows from it.
- **Co-play and off-screen:** unchanged (the scale-bar tip stays the `grownup` off-screen line).

## Check tier for the build

A new interaction (the stage) on a built game: `npm run typecheck`, the rule tests above with registry, lands, how-to and voice tests, one filtered scripted play at level 12 (`BROWSER_SUITE` for Puddle Lens, filtered to level 12) with the folder pressed on plain water (one miss), Show a hint (one hint), a stage move and the right close, one 390 × 844 portrait screenshot of a file at stop 3 on plain water with the stage pair, `fingerdemo` at 12, and `npm run build` (shared lands and how-to files change).

## Open items

None block the build. The defaults:

1. **Three spots.** Default: three, so a file needs one or two moves. Alternative: five, which makes scanning a chore without teaching more.
2. **No location clue at stops 1–2.** Default: none, because no opened source says what the eye or a hand lens shows of a 10 µm ball or a 1 µm dot on a slide. A later rung could show a fleck at the hand lens for the large swimmer only, once a source for its visibility is opened.
3. **A decoy beside the thing** (a bubble in one spot and the sample in another): left out, because the cards describe the whole slide and a decoy's view would rule them out. It needs cards that describe "what is in this part" and its own definition.
4. **Cork and onion sheets** stay unstaged (they fill the slide).
