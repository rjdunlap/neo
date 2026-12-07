# Orbit Garden

<!-- generated: from src/games/orbit-garden; edit the text below the end mark (npm run game-docs) -->

**ID:** `orbit-garden` · **Land:** Tinker Lab · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** forces, models, cause-and-effect

| Band | Levels, easiest first |
| --- | --- |
| school | 1, 2, 3, 5, 6 |
| grown-up | 1–6 |

| Level | Plays like |
| --- | --- |
| 1 | Soft, middle or hard: which toss goes all the way round? |
| 2 | Three hoops: dip closer or stay wider |
| 3 | Two hoops, one trail: find the toss that goes through both |
| 4 | Speed slider: dial in a toss speed that sweeps through the hoop |
| 5 | Two worlds, one toss: compare what goes round. |
| 6 | A second starting height: compare a higher and a lower toss. |

<!-- end generated -->

**Starts as:** toss a seed pod soft, middle or hard round a tiny garden world: too soft falls in and grows a flower, too hard flies away, just right goes all the way round through the hoop and back to the basket (level 1)

**Grows into:** three gardens whose hoops sit on loops of three round-going tosses, read from the trails already made: a softer toss dips closer, a harder one stays wider (level 2); four tosses and two hoops on one trail, where the one toss through both is the second or third and the pet explains how to adjust the toss (level 3); a grown-up speed slider and a tighter hoop gate (level 4); two worlds side by side to compare what a shared toss does under different pulls (level 5); and two identical worlds with a higher and a lower basket to compare how starting height changes the path (level 6)

## Design notes

*Space slice 6 of the [space study](../deep-dives/subjects/space.md), [definition](../definitions/orbit-garden.md); built 2026-12-01.* A fixed round world pulls toward its centre (inverse square); the pod starts straight above it moving sideways at one of three authored speeds. `logic.ts` precomputes each whole flight with velocity Verlet at 2000 steps per circle (limit 3000) and the scene only plays it back at one circle per five seconds, so the pod visibly speeds up near the world. A flight ends at the first of landing (r ≤ 0.25), leaving the garden (r ≥ 1.4) or a full turn; the full turn's crossing is interpolated (within 0.007 of the start) and the pod is then put back exactly in the basket. Hoops are gates with a half-width of 0.08, at the target toss's own formula radius. Rule tests cover endings and accuracy at 2000 and 4000 steps, energy drift, mirroring, margins, the return and every seeded garden having exactly one finishing toss that the hint names. The game is in Tinker Lab with the logic challenge and bubbles music.

**Level 1, *Round and round*.** One garden, hoop on the circle at a seeded 90°, 180° or 270°, toss direction seeded. Soft lands at about 76°, hard leaves at about 58°, so only middle reaches the hoop. **Level 2, *Dip to the hoop*.** Three gardens, the tosses dip (0.75), middle-dip (0.87) and round (1.0), every one a loop; each toss's hoop once per round in seeded order at 120°, 180° or 240°. A finished garden's trails stay faint for the rest of the round, and the direction is one per round so the faint trails line up with the next hoop.

**Level 3, *Two hoops, one trail*** (built 2026-12-01, [PR #2599](https://github.com/rjdunlap/neo/pull/2599)). Four round-going tosses (0.80, 0.87, 0.94, 1.00) and two gardens a round, one finished by the 2nd button and one by the 3rd, in seeded order. Each garden has a near hoop (105° or 120°) and a far hoop (240° or 255°) of half-width 0.14, each straddling two neighbouring trails (centred on the mean of their formula radii), so the finisher is the one toss both hoops share. Because the trails never cross, a miss is inside every hoop it misses or wide of every one, and its line says one way: through one and inside or wide of the other, or inside or wide of both. A garden holds a list of hoops, each with its own half-width, so levels 1–2 are one hoop of 0.08. The ghost finger tosses the first button (never the finisher) and then the finisher.

**Level 4, *Speed slider* (grown-up)** (built 2026-12-04, [PR #2816](https://github.com/rjdunlap/neo/pull/2816)). Replaces the preset buttons with a continuous `0.50–1.50` toss-speed slider (`0.01` steps, `V_START = 0.60`), `−`/`+` nudge buttons (`88 × 88` units, keeping the smallest target at 44.7 CSS px on a `390 × 844` phone above `grownup-thumbs`' 44 px comfort floor), and a `Toss` button (`180 × 104`). `flightSpeed(v, dir)` runs the velocity Verlet loop for any speed and `flight` delegates to it; each round has three gardens across disjoint regimes (`0.72`/`0.78`, `0.85`/`0.92`, `1.00`/`1.04`) at three distinct angles (`120°..240°`) with `HOOP_HALF_4 = 0.06`. Up to four live trails stay visible (newest at `0.9` alpha, older at `0.45`), and each winning trail moves to `faint` (`0.35`) while the player's speed carries into the next garden. Show a hint glows the exact contiguous passing `speedBand` on the slider track; `autotouch()` tries `0.60` once on garden 0, then slides/nudges into the band and taps `Toss`.

**Level 5, *Two worlds, one toss*.** Launch both pods with the same toss and compare what happens under weaker and stronger pulls. Each world uses the same solver at its exact normalized speed and the two paths play from the same clock. The pod that ends first holds its result while the other flies. Across the two garden pairs, the spoken instruction identifies the weaker side, and world labels, pull marks and trails keep their identities through rotation. Try all three speeds in any order to reveal Next garden or Finish. Replays are free. Help lights up an untried toss or the advance button and counts once per garden. The ghost finger tries all six paired tosses and taps both advance buttons.

**Level 6, *A second starting height*** ([PR #2857](https://github.com/rjdunlap/neo/pull/2857)). One board with two identical worlds (`GM = 1`) and baskets at two heights: higher (`r₀ = 1.00`) and lower (`r₀ = 0.60`), with the lower side and toss direction seeded once per round. `normalizedFlight` accepts `startR = 1` (keyed into its memo cache) so the shared velocity Verlet solver runs at both radii; speeds `0.45`, `0.70`, and `1.45` produce matching landings (`0.45`), higher round / lower landed (`0.70`), and higher away / lower round (`1.45`). Try all three speeds in any order, then tap Finish.

**Every toss is a free try.** A landing, a leaving or a loop that misses the hoop gets no boing and no miss, only a line saying what happened and which way to change; `misses` is always 0. Show a hint (the pause sheet) glows the finishing toss at levels 1–3, the passing speed band at level 4 or the next action at levels 5–6, with at most one counted hint per garden. Two choices made while building: the pod flies on touch-down rather than on release (`onTap` answers on touch-down, and a toss needs no aim); and the lines use the scaffold's `orbit-garden.` prefix rather than the definition's `orbit.` (still outside the rendered clip prefixes, so device speech carries them). The ghost finger tosses soft, then hard, then middle at level 1, and the hoop's toss at level 2. Off-screen: a talk prompt only.

**Layout.** Upright: the garden in the top part and three 150-unit toss buttons in a row below it, shifted right of the guide's corner; sideways: the garden left and the buttons in a column on the right. The garden scales with the view; the buttons never scale with it (about 76 CSS pixels on a 390 × 844 phone). Level 3's four buttons are 130 units at a pitch of 150 (about 66 CSS pixels). `upright.test.ts` checks the buttons across upright and sideways views. Levels 5–6 keep both gardens side by side with a shared scale, three 116-unit toss buttons and a reserved 180 × 116 advance button, leaving at least 28 logical units between the higher and lower basket heights.
