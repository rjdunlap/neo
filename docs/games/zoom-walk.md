# Zoom Walk

<!-- generated: from src/games/zoom-walk; edit the text below the end mark (npm run game-docs) -->

**ID:** `zoom-walk` · **Land:** Tinker Lab · **Ages:** school–grown-up · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** scale, comparison, measurement, science

| Band | Levels, easiest first |
| --- | --- |
| school | 1, 2, 3, 6, 7, 4 |
| grown-up | 4–5 |

| Level | Plays like |
| --- | --- |
| 1 | Slide from a garden ant out to the Sun, tapping each thing to hear how it compares |
| 2 | Guess how many of a smaller thing fit along a bigger one, then watch them line up (three pairs, never wrong) |
| 3 | Pick how many fit (a few, tens or hundreds) and press the tick (three pairs) |
| 4 | Slide on past the Sun to the planets' paths, our galaxy and all the galaxies we can see, tapping each |
| 5 | Pick how many fit, from a few to millions, and press the tick (three pairs, some past the Sun) |
| 6 | Slide the other way from the ant, to a pond swimmer, a red blood cell and a tiny living thing, tapping each |
| 7 | Pick how many fit (a few, tens or hundreds) and press the tick (three pairs, two of them smaller than an ant) |

<!-- end generated -->

**Starts as:** a big slider pulls the view back from a garden ant on a leaf, past a grown-up, a blue whale, the tallest mountain, the Moon and the Earth, out to the Sun; she taps each thing to hear its name and a rounded comparison with the thing before it.

**Grows into:** guessing how many of the smaller thing fit along the bigger one (a few, tens or hundreds) and watching the copies line up (level 2, never wrong), then answering with the tick (level 3, a wrong tick shows the answer). Past the Sun (level 4, school and grown-up) the slider runs on to the planets' paths, our galaxy and all the galaxies we can see; level 5 (grown-up) answers from five cards, a few to millions. Small stops (levels 6–7, school) run the other way from the ant, to a pond swimmer, a red blood cell and a tiny living thing (level 6 slides in and taps; level 7 checks three pairs, two of them smaller than an ant).

## Design notes

- Built from the [definition](../definitions/zoom-walk.md). The learning purpose is that neighbouring things differ in size by very different amounts; no number, unit or power of ten is drawn or spoken.
- Seven stops with one rounded model length each, every one inside its sources' range; each neighbour pair's bucket holds at both ends of that range (`logic.test.ts`). Between stops the scale is interpolated in log length, so every stop gets the same slider travel.
- The Moon, Earth and Sun sit side by side on a dark band with a dashed "apart" badge, and the pet says they are really very far apart the first time she reaches the Moon in a round. Distances are out of these levels.
- Levels 1–2 count no misses (the shell has no exploratory flag), so a player steps up after two rounds without a hint; the how-to card says these levels are for looking.
- Layout in `zoomLayout`: upright from the first build (slider above the guide's corner, cards in a row, scene above); on a short upright view such as an iPad the scene sits beside Home's column instead of below it. Things are touched through one scene hit area: the nearest stop's thing and the one just below it, each at least 120 across.
- Levels 4–5 (*Galaxy stops*) are built from [their definition](../definitions/zoom-walk-galaxy-stops.md): three stops appended after the Sun (twice Neptune's semimajor axis, 100,000 light-years, 93 billion light-years) and two buckets, `thousands` (1,000–999,999) and `millions`. `stopCount(level)` is 7 at levels 1–3 and 10 at 4–5, and `row(scene, p, count)` lays out only that many things, so levels 1–3 are unchanged (tested). Past the Sun the planets, stars and galaxies are drawn far too big; a dashed frame with a magnifier replaces the side-by-side badge and the pet says so once per round. A bigger thing still coming into view is drawn no bigger than three scene-heights (`PEEK`), since the next thing past the Sun is millions of times bigger.
- Level 5's pairs: the authored Sun → planets' paths first, then two seeded from the other eight with at least one before the Sun. The definition also asked for three buckets in every round, but with the first pair a `thousands` one and a pair before the Sun required, that rule makes the galaxy → all-we-can-see pair (the only other `thousands` pair) impossible; so a round that asks that pair may use two buckets, and every round without it uses three. All nine pairs come up across seeds (tested).
- Level 5 layout differs from the definition: upright, the five 120 × 96 cards sit in one row and Check sits in the bottom-right corner under the slider, beside the guide (above the last card would leave an iPad or captioned view under the 420-high scene); sideways the cards make a two-column grid at the right with Check last (one column of five plus Check does not fit a 768-high view). Level 5 is grown-up only, so the 96-high cards are under the school minimum of 100 on purpose.
- Levels 6–7 (*Small stops*) are built from [their definition](../definitions/zoom-walk-small-stops.md): three stops numbered 0, −1 and −2 below the ant, so the built stops keep their numbers, and school's order becomes `[1, 2, 3, 6, 7, 4]` (grown-up stays 4–5, the definition's default). One `PLANS` table in `logic.ts` now gives every level its mode, first and last stop, start, goal, cards and pairs, in place of the old level thresholds that appended levels would have fallen through (tested that levels 1–5 read exactly what they did). The slider's ticks run from the level's first stop (`ZoomLayout.first`); level 6 walks *in* toward its goal (falling notes, the hint glides one stop left), and level 7's closing slide runs to the tiny living thing and back. From the pond swimmer down the ground becomes a pale water band and the side-by-side badge returns, with the pet's "they live in very different places" line once per round. The pond swimmer reuses Puddle Lens's `swimmerArt` (the bean shape with hairs), as the definition asked. The ant's leg filling the view near stop 1 is not drawn separately: the ant is cropped like any big thing coming into view.
