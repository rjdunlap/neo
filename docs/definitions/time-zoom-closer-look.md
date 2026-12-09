# Time Zoom level 4, *A closer look* (definition)

Defined 2026-12-09 from the [Later note](time-zoom-three-in-a-billion.md#later) of [Time Zoom](time-zoom.md) level 3 ("a free third zoom inside the close view"), as the Next ten line asked: a third zoom inside the 200-million-year close view, where she chooses again where to look. **Built 2026-12-09** ([verification](../verification/2026-12-09-time-zoom-level-4-a-closer-look.md)). It is not the piece-size level; that page explains why a piece-size choice would not vary with today's cards. Game page: [Time Zoom](../games/time-zoom.md).

**What "free" means here, and why the zoom still matters.** [Who owns it](time-zoom.md#who-owns-it) turned down an unjudged zoom because nothing judged needed it. So at this level the **hang moves to a deeper view**, 40 million years across, and each card's window there is its dates widened by only **2 million years** at each end. That window is too narrow to be a target at the close view: Tyrannosaurus's comes to 6 million years, about 23 units on the shortest close-view line. She has to open a deeper piece to hang the card, so the zoom is needed. *Choosing* that piece is free. Any piece can be opened, and opening one that holds none of the card is never a miss. The pet says which way to look, and Back out is free. The judged moments are the first two zooms, as built, and the hang.

**Fun action and purpose.** The round starts like level 1's: one card, two judged zooms. Then the 200-million-year view splits into five pieces of 40 million years, and she opens one: *look closer*. Two of the cards lived across a piece end. Iguanodon (140 to 110 million years ago) runs over the 120 mark, and Arthropleura (346 to 290) over the 320 mark. For those two cards, **two pieces are both good places to look**. In either one the card's bracket runs off the edge with an arrow, and the pet says its time goes on into the next piece. At the deep view a million years is about 19 units. Tyrannosaurus's 2 million years, a speck at the close view, becomes a bar she can see, and she hangs the card there. Then everything zooms back out until the card is a tiny sliver on Earth's line.

The learning purpose is the game's own: **nested scales on a number line**. This level adds a third division by five (200 → 40 million) and **a range that crosses a piece end** (an interval can overlap two neighbouring pieces, and either one shows part of it) ([4.NBT.A.2](https://www.thecorestandards.org/Math/Content/4/NBT/), [5.NBT.A.1](https://www.thecorestandards.org/Math/Content/5/NBT/)). Within the study's boundary ([MS-ESS1-4](https://www.nextgenscience.org/pe/ms-ess1-4-earths-place-universe)), the dates are the museum figures already printed on the cards.

## Cards and dates

No new card and no new date: the level deals the five cards whose dates are museum ranges (Anomalocaris, Arthropleura, Stegosaurus, Iguanodon and Tyrannosaurus), with the sources already recorded in [Time Zoom](time-zoom.md#the-dates-and-where-they-come-from) and [level 3](time-zoom-three-in-a-billion.md#the-new-card-and-its-dates). **Stromatolites are left out.** Their date is "about 3.5 billion years ago", and a hang to within 2 million years would claim precision the date does not have. Dimetrodon still waits for two loading sources.

## The fourth view

Levels 1–3 keep their three views unchanged. At level 4 the close view gets pieces, and a fourth view, **deep**, opens from it:

| View | Span | Numbered marks | Ticks | Pieces | What happens |
| --- | --- | --- | --- | --- | --- |
| Earth, billion | as built | as built | as built | as built | Choose a piece, Zoom in (judged) |
| Close (level 4) | the opened 200 million | **every 40 million** (the piece ends) | every 10 million | five of 40 million | Choose a piece, Zoom in (**free**) |
| Deep | the opened 40 million | every 10 million | every 2 million | none | Hang the card, Hang it (judged) |

At level 4 only, the close view numbers its piece ends instead of every 50 million. That way every piece she can open has numbered ends, and the spoken view line ("From 160 to 120 million years ago") matches what she sees. Levels 1–3 keep their 50-million marks, so their hang reasons are unchanged.

**Deep windows** are each card's dates widened by 2 million years at each end, then cut to the opened piece:

| Card | Dates | Deep window | Close-view piece(s) that show it | Hangs at |
| --- | --- | --- | --- | --- |
| Anomalocaris | 510–505 | 512–503 | 520–480 | 507.5 |
| Arthropleura | 346–290 | 348–288 | **360–320** (shows 348–320) or **320–280** (shows 320–288) | 333 or 305 |
| Stegosaurus | 152–145 | 154–143 | 160–120 | 148.5 |
| Iguanodon | 140–110 | 142–108 | **160–120** (shows 142–120) or **120–80** (shows 120–108) | 130 or 115 |
| Tyrannosaurus | 68–66 | 70–64 | 80–40 | 67 |

The card hangs at the middle of the part of its **dates** that the opened piece shows: the range middle when the whole range is in view, otherwise the middle of what is in view. On the shortest line (about 769 units, the layout's `MIN_LINE`), a million years is about 19 units at the deep view. The narrowest window shown is Tyrannosaurus's 6 million years, about 115 units, and the narrowest cut window is Iguanodon's 120–108, about 230 units: every window shown is at least 100 units at both layouts (a rule test). Every piece that shows part of a card's window also shows part of its dates, so no piece holds only padding (a rule test).

## The round

Steps 1–2 are levels 1–2's, unchanged: light a piece, **Zoom in** (judged) at Earth's line, then the same at the billion view, with Back out free. Then:

3. **Look closer.** The close view shows its five 40-million pieces, and the pet says `timezoom.lookCloser`. Lighting a piece is free, and so is **Zoom in**: it always opens the lit piece, with the same rising sweep. With no piece lit it says "Tap the piece where you want to look." and counts nothing.
4. **In a piece that holds the card.** The card's bracket is drawn on the line. If the card's life goes past the view's edge, the bracket runs to the edge and ends in an arrow, and the pet says `timezoom.goesOn` ("Iguanodon's time goes on past 120 million years ago, into the next piece."). She drags the card from the tray and presses **Hang it**. The judging is as built:
   - **Inside the cut window:** the card slides to its hang point, the pet reads its dates and a note rises.
   - **Outside it:** a boing and the built reason against the nearest numbered mark (now a 10-million mark: "... That is nearer now than the 140 mark."). The card stays where she put it, and that is a miss.
5. **In a piece that holds none of it.** The line shows its marks and nothing else. The pet says the built reason from the piece's ends and the card's dates, followed by "Back out and look again." ("Tyrannosaurus lived 68 to 66 million years ago. This piece is 120 to 80 million years ago, a bit too long ago. Back out and look again."). That is **not a miss**. She can still drag and drop the card (free). Pressing Hang it there repeats the same line and counts nothing, so looking in the wrong place never costs anything. **Back out** returns to the close view with the piece she came from still lit.
6. **Finish.** At the deep view the pet says `timezoom.finish4` for a card whose whole range is in view (Stegosaurus, Tyrannosaurus, Anomalocaris: "Up close, Tyrannosaurus's 2 million years take up this much of the line. On Earth's whole line, they are a tiny sliver.") or `timezoom.finish4long` for a card that crosses a piece end (Iguanodon, Arthropleura: "Iguanodon's 30 million years are too long for one piece up close. On Earth's whole line, they are a tiny sliver."). The views then zoom back out one at a time to Earth's line, where the card shrinks to its dot. Next comes level 1's finish line for the card's path (the dinosaur line, then `timezoom.birds` as the dot reaches the *now* post; or the Anomalocaris or Arthropleura line), then the shell's celebration and one sticker.

**The deal.** One card per round, as at level 1, from the five cards above. `dealForSession` never deals the same path twice in a row; there are three paths here (dinosaur, Anomalocaris, Arthropleura). Across seeds all five cards come up, both crossing cards included.

**Help.** The card still has three steps, and three hints at most. Step 3 is the look and the hang together. Two misses on a step glow that step's answer, and `hints` goes up once for that step. For step 3, only a judged miss counts, meaning a hang outside the window. Empty looks are not misses, so they never bring the glow; the spoken reason already points the way. **Show a hint** on the pause sheet glows the current step's answer and counts one hint. At the close view the answer is the piece, or both pieces for Iguanodon and Arthropleura. At the deep view it is the cut window. In a piece that holds none of the card, it glows Back out.

**Accounting.** The only misses are Zoom in on a wrong piece at the first two zooms and Hang it outside the cut window in a piece that shows part of the card. Everything else is free: choosing and opening a piece at the close view, empty looks, Hang it in an empty piece, dropping and moving the card, Back out, and tapping the card. `ctx.finish({ misses, hints })` once; nothing is saved.

## Bands and the ladder

| Level | Name | Bands | Round |
| --- | --- | --- | --- |
| 1–3 | as built | school, grown-up | unchanged |
| 4 | ***A closer look*** | school, grown-up | One card from the five range cards; two judged zooms, a free third zoom into a 40-million piece, the hang at that deep view |

`LEVELS = { school: { min: 1, max: 4 }, grownup: { min: 1, max: 4 } }`; no `order`. Level 4 is the new school top, still under the how-to card's "About 10 and up" note, with no gate. `LEVEL_NAMES` gains *A closer look* and `levelName` clamps to 4. Its round has more steps than level 3's, but each step is smaller and one of them is free, so it follows level 3 and does not replace it.

## Layout

- **A third overview line.** At the deep view the three views before it nest as overview lines: Earth's, the billion, then the close view, each with a bracket on its opened piece and faint lines to the next. Upright they run down the left edge at x = 50, 95 and **140**. In landscape they run across the top at y = 48, 92 and **136**, between the corner buttons. The third line and its bracket stay clear of the deep view's mark numbers (left of the line upright, above it in landscape), the pet's corner and the corner buttons. If the numbers at x = 140 do not fit upright, the building session moves all three lines 10 units left, never under 40.
- **The deep view's numbers** ("150", "140", …) use the same size as the close view's. Twenty ticks at 2 million are about 38 units apart on the shortest line.
- The arrow at a cut bracket's end points along the line, off the view's edge. It is not a target.
- Nothing else moves: the tray, Zoom in / Hang it and Back out keep their built places.

## Words (`voice.ts`)

- `timezoom.instruct4`: "Zoom in to where it lived, then look closer and hang it." The pet repeats it at level 4.
- `timezoom.lookCloser`: "Now look closer. Open any piece you like."
- `timezoom.pickLook`: "Tap the piece where you want to look."
- `timezoom.lookAgain`: "Back out and look again." It is spoken after the built `timezoom.older` / `timezoom.younger` reason.
- `timezoom.goesOn`: "{name}'s time goes on past {edge} years ago, into the next piece."
- `timezoom.finish4`: "Up close, {name}'s {n} million years take up this much of the line. On Earth's whole line, they are a tiny sliver." Only for a card whose whole range is inside the opened piece: Stegosaurus (7), Tyrannosaurus (2) and Anomalocaris (5).
- `timezoom.finish4long`: "{name}'s {n} million years are too long for one piece up close. On Earth's whole line, they are a tiny sliver." For the two crossing cards: Iguanodon (30) and Arthropleura (56).
- Each {n} is worked out from the card's dates, never typed in.
- Every other line is reused as built. Every number is spoken, and no reading skill is claimed.

## Rule tests (`logic.test.ts`)

Extend the built tests rather than adding a parallel set:

1. (extend) At level 4 the close view has five 40-million pieces that tile it with no gap or overlap, and its numbered marks are exactly the piece ends. At levels 1–3 the close view has no pieces and its marks are every 50 million, as built.
2. (new) For each of the five range cards: the deep window is the dates widened by 2. The pieces showing part of the window are exactly the ones in the table (one, or two for Iguanodon and Arthropleura). Each of those pieces also shows part of the dates. The hang point is the middle of the dates in view.
3. (new) At both layouts every deep-view window shown (cut to its piece) is at least 100 units along the line. Tyrannosaurus's window at the close view is under 100, which is why the hang moves deeper.
4. (new) At level 4, Zoom in at the close view never counts a miss, whichever piece is lit. In a piece that holds none of the card, Hang it counts nothing, and its line gives the direction towards the card's dates.
5. (extend) Hang it inside the cut window hangs at the hang point; outside it is a miss whose reason names the nearest 10-million mark and the right side of it.
6. (extend) At level 4, `dealForSession` deals only the five range cards (never Stromatolites), never the same path twice in a row, and all five across seeds.
7. (extend) At both layouts the third overview line and its bracket stay clear of the deep view's numbers, the tray, the buttons, the pet's corner and the corner buttons.
8. (extend) Hints never exceed three per card. Empty looks add no misses and no hints; Show a hint adds one.
9. (extend) `rangeFor(LEVELS, band)` gives 1–4 for school and grown-up and nothing for younger bands. `levelName(4)` is *A closer look*. Each finish line's {n} matches the card's dates, and `timezoom.finish4` ("this much of the line") is chosen only when the card's whole range lies inside the opened piece; otherwise `timezoom.finish4long`.
10. (extend) The ghost finger finishes level 4 without a miss: for a crossing card it opens the piece holding its window's middle (Iguanodon 160–120, Arthropleura 320–280).

## Ghost finger, how-to card, game page

`autotouch()` gains the third zoom and reads the piece from the plan. The how-to card gains a level-4 entry: a 40-million piece swelling, then the card hanging on the deep line. In `docs/games/time-zoom.md`, the *Grows into* line names level 4 and `npm run game-docs` regenerates the block. Run `node scripts/content-barrels.mjs` after the `voice.ts` and `howto.ts` changes.

## Check tier

This is a new interaction (a free zoom and a fourth view) on a built game, so the checks are:
- `npm run typecheck` and Time Zoom's rule tests.
- One filtered scripted play of level 4, with one empty look, one hang outside the window and one hint, using Iguanodon or Arthropleura so the cut bracket is seen.
- `fingerdemo` at level 4.
- One portrait screenshot of the deep view with three overview lines.

No `npm run build` unless a shared file changes (`src/learning/deep-time/cards.ts` or `src/art/deep-cards.ts`).

## Later

Dimetrodon, once two loading pages give its dates. A grown-up piece-size level stays parked for the reason [level 3's note](time-zoom-three-in-a-billion.md#later) gives. A level that deals two crossing cards and asks which piece shows **both** at once (none does today: Iguanodon and Arthropleura are far apart) would need a new card pair whose ranges share a piece end.
