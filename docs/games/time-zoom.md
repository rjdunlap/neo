# Time Zoom

<!-- generated: from src/games/time-zoom; edit the text below the end mark (npm run game-docs) -->

**ID:** `time-zoom` · **Land:** Tinker Lab · **Ages:** school–grown-up · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** scale, comparison, science

| Band | Levels, easiest first |
| --- | --- |
| school | 1–2 |
| grown-up | 1–2 |

| Level | Plays like |
| --- | --- |
| 1 | Where did it live? |
| 2 | Older and older |

<!-- end generated -->

**Starts as:** Earth's whole story on one long line, from Earth forming (about 4.5 billion years ago) to now. A painted card's dates are thinner than the card at that scale, so she taps the piece that holds them and presses Zoom in, does it again in the opened billion years, then drags the card onto the 200-million-year close view and presses Hang it.

**Grows into:** level 2, *Older and older*: two cards on different paths; after the first hangs the line zooms back out to Earth's and she finds the second, and the finish shows both dots on one line.

## Design notes

*Built 2026-12-07 from the [definition](../definitions/time-zoom.md), after the [deep-time study](../deep-dives/subjects/deep-time.md).* Five cards (Stromatolites, Anomalocaris, Stegosaurus, Iguanodon, Tyrannosaurus) on three paths: every dinosaur opens 1 billion–now then 200 million–now; Anomalocaris opens 1 billion–now then 600–400 million; Stromatolites open 4–3 billion then 3,600–3,400 million. Each zoom shows five equal pieces, except Earth's line, whose oldest piece is the half billion from Earth forming to the 4 billion mark. Level 1 never asks the same path twice in a row in a session (`dealForSession`). The opened views stay on screen as thin overview lines at the edge, each with a bracket on its opened piece.

Misses: only Zoom in on a wrong piece (the reason names the piece's ends and "much longer ago", "a bit too long ago" or "not long enough ago") and Hang it outside the card's window (level 8's reason against the nearest numbered mark). Lighting a piece, dragging, Back out and tapping the card are free; the same mistake again counts nothing. Two misses on a step glow its answer, one hint per step (so at most three per card); the pause sheet's Show a hint does the same. Windows at the close view are the dates widened 12 million years at each end (Stromatolites, an "about" date, 50 million).

**Shared parts.** The dated cards, `hangAt`, `windowOf` and the span-aware `pointOn`/`timeOn` live in `src/learning/deep-time/cards.ts`; the card art in `src/art/deep-cards.ts`, shared with Timeline Trail levels 8–9 (Anomalocaris and Stromatolites are drawn there). Tick and mark drawing stays per game, since Time Zoom's views change while Timeline Trail's lines do not.

**Layout.** Upright, the line runs down at x = 260 from y = 210 to 200 above the bottom; landscape, across at y = 300 from x = 170 to 80 from the right. The layout returns null rather than squeeze Tyrannosaurus's 26-million-year window under 100 units at the close view. Earth forming is a small drawn planet at the long-ago post; the island today, with its bird, at the now post. Nothing is saved; no line says anything died out.

**Defined next:** [level 3, *Three in one billion*](../definitions/time-zoom-three-in-a-billion.md) (2026-12-08, not built): Arthropleura (346–290 million years ago) opens a fourth path through 400–200 million, and level 3 deals Anomalocaris, Arthropleura and a dinosaur, which share the first zoom and split across neighbouring pieces at the second.
