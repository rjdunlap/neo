# Time Zoom

<!-- generated: from src/games/time-zoom; edit the text below the end mark (npm run game-docs) -->

**ID:** `time-zoom` · **Land:** Tinker Lab · **Ages:** school–grown-up · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** scale, comparison, science

| Band | Levels, easiest first |
| --- | --- |
| school | 1–4 |
| grown-up | 1–4 |

| Level | Plays like |
| --- | --- |
| 1 | Where did it live? |
| 2 | Older and older |
| 3 | Three in one billion |
| 4 | A closer look |

<!-- end generated -->

**Starts as:** Earth's whole story on one long line, from Earth forming (about 4.5 billion years ago) to now. A painted card's dates are thinner than the card at that scale, so she taps the piece that holds them and presses Zoom in, does it again in the opened billion years, then drags the card onto the 200-million-year close view and presses Hang it.

**Grows into:** level 2, *Older and older*: two cards on different paths; after the first hangs the line zooms back out to Earth's and she finds the second, and the finish shows both dots on one line. Level 3, *Three in one billion*: Anomalocaris, Arthropleura (a giant millipede, 346–290 million years ago, on a fourth path) and a dinosaur all open the last billion years first, so the second zoom tells them apart between neighbouring pieces; the finish stops at that billion with the three dots far apart, oldest first, then zooms out to Earth's line. Level 4, *A closer look*: one card with museum dates (never Stromatolites); after the two judged zooms the close view splits into five 40-million-year pieces and she opens any one, free, to hang the card on that deep line within 2 million years of its dates. Iguanodon and Arthropleura cross a piece end, so either neighbouring piece works and the card's bracket ends in an arrow; a piece with none of the card says which way to look and is never a miss. The finish zooms back out one view at a time.

## Design notes

*Built 2026-12-07 from the [definition](../definitions/time-zoom.md), after the [deep-time study](../deep-dives/subjects/deep-time.md).* Five cards (Stromatolites, Anomalocaris, Stegosaurus, Iguanodon, Tyrannosaurus) on three paths: every dinosaur opens 1 billion–now then 200 million–now; Anomalocaris opens 1 billion–now then 600–400 million; Stromatolites open 4–3 billion then 3,600–3,400 million. Each zoom shows five equal pieces, except Earth's line, whose oldest piece is the half billion from Earth forming to the 4 billion mark. Level 1 never asks the same path twice in a row in a session (`dealForSession`). The opened views stay on screen as thin overview lines at the edge, each with a bracket on its opened piece.

Misses: only Zoom in on a wrong piece (the reason names the piece's ends and "much longer ago", "a bit too long ago" or "not long enough ago") and Hang it outside the card's window (level 8's reason against the nearest numbered mark). Lighting a piece, dragging, Back out and tapping the card are free; the same mistake again counts nothing. Two misses on a step glow its answer, one hint per step (so at most three per card); the pause sheet's Show a hint does the same. Windows at the close view are the dates widened 12 million years at each end (Stromatolites, an "about" date, 50 million).

**Shared parts.** The dated cards, `hangAt`, `windowOf` and the span-aware `pointOn`/`timeOn` live in `src/learning/deep-time/cards.ts`; the card art in `src/art/deep-cards.ts`, shared with Timeline Trail levels 8–9 (Anomalocaris and Stromatolites are drawn there). Tick and mark drawing stays per game, since Time Zoom's views change while Timeline Trail's lines do not.

**Layout.** Upright, the line runs down at x = 260 from y = 210 to 200 above the bottom; landscape, across at y = 300 from x = 170 to 80 from the right. The layout returns null rather than squeeze Tyrannosaurus's 26-million-year window under 100 units at the close view. Earth forming is a small drawn planet at the long-ago post; the island today, with its bird, at the now post. Nothing is saved; no line says anything died out.

**Level 3** was [defined](../definitions/time-zoom-three-in-a-billion.md) and built 2026-12-08. Upright, name chips whose dots sit closer than a chip's height are nudged apart along the line, towards long ago, so level 3's three chips never overlap (rule test 3b).

**Level 4** was [defined](../definitions/time-zoom-closer-look.md) and built 2026-12-09. Choices the definition left open: the upright overview lines moved 10 units left (40, 85, 130), as it allows, because the third line's bracket at 140 reached the deep view's "million" words; the card's range bracket still appears only once it hangs, so the deep-view hang stays a judged reading of the marks, while the pet's "goes on past" line is said on opening a crossing piece; in a piece with none of the card, Hang it gives a soft tick rather than a boing, and the pause sheet's hint there glows Back out and says "Back out and look again."

**Level 4, *A closer look*,** is [defined](../definitions/time-zoom-closer-look.md) 2026-12-09, not yet built: a free third zoom into a 40-million-year piece of the close view, where the card hangs in a window of its dates ±2 million years; Iguanodon and Arthropleura cross a piece end, so either neighbouring piece shows part of them.
