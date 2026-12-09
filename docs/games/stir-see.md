# Stir and See

<!-- generated: from src/games/stir-see; edit the text below the end mark (npm run game-docs) -->

**ID:** `stir-see` · **Land:** Bubble Beach · **Ages:** toddler–school · **Challenge:** noticing · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** mixtures, cause-and-effect, observation, prediction

| Band | Levels, easiest first |
| --- | --- |
| toddler | 1–2 |
| preschool | 1–4 |
| pre-K | 3–4 |
| school | 4–6 |

| Level | Plays like |
| --- | --- |
| 1 | Stir it: tap the spoon to stir sugar, then sand, into a cup of water |
| 2 | Three spoons: stir in three things and see one vanish, one sink and one float |
| 3 | Which one disappears?: three stirred cups; find the one the picture asks for |
| 4 | What will it do?: say what you think, then stir it in and see (a guess is never wrong) |
| 5 | Sort the cups: look in each stirred cup and put it with vanished, sank or floated |
| 6 | How many spoons?: stir in salt until some stays, then sugar, and count |

<!-- end generated -->

**Starts as:** a clear cup of water and a big spoon: each tap stirs something in, and she sees sugar vanish into the water (a faint shimmer says it is still in there) and sand sink to the bottom and stay.

**Grows into:** three spoons with one of each outcome (a leaf floats on top), finding the cup a picture asks for, guessing what a thing will do before stirring it in (never scored), sorting six just-stirred cups into vanished, sank and floated, and (level 6, top of `school`) stirring salt into a cup a spoon at a time until some stays on the bottom, then ten spoons of sugar into the same water, and counting how many salt spoons vanished.

## Design notes

Built from [the definition](../definitions/stir-and-see.md) (levels 1–5) and [level 6's](../definitions/stir-and-see-spoons.md), *How many spoons?*, whose solubility sources and arithmetic are cited there and recomputed in the rule tests.

- **The model** (`logic.ts`): an authored outcome table for six materials, and `stir()`, which keeps a vanished thing as a shimmer, grows a heap in spoons and keeps a floater in one piece. The water level is not state.
- **Level 3 accounting:** a wrong cup is one miss, counted once per question per cup (the same wrong cup again shows it again but counts nothing). Every wrong tap gives the clue for the outcome asked for; the second wrong tap makes the right cup glow and counts one hint; the third is a supported finish (the pet taps the right cup). With only two wrong cups per question, "third wrong tap" counts repeats.
- **Level 5:** a cup arrives still swirling from the stir, so what it holds is hidden until she taps it (always free). Filing before looking is allowed: the cup settles first, then the tray is judged. A wrong tray is one miss each time, the right tray glows from the second (one hint per cup), the pet files it on the third.
- **Level 6** (`SpoonsRound` in `logic.ts`, its own scene in `spoons.ts`): two cups of 2 or 3 scoops of water; `holds()` gives one salt spoon a scoop, and sugar is never taken to its limit (ten spoons at most). `stirInto()` counts vanished spoons in `dissolved` and sends every spoon past the limit to a salt heap, keeping the shimmer. The authored first round is 3 scoops, salt first; seeded rounds draw the size and which powder comes first. After the first powder the spoons give way to three guess pictures (fewer, the same, more; never scored), then the second powder; once both cups are done the guess is answered and three number cards ask how many salt spoons vanished. A wrong card is one miss per card; the second wrong tap (or Show a hint) lights the salt cup's bright beads one by one as the voice counts, glows the right card and counts one hint; the third is a supported finish. A ten-frame under each cup shows a bead per spoon, bright for vanished and marked with a heap for stayed. Later spoons of a powder play a short stir so ten stay brisk. The row swaps between spoons and cards rather than dimming the second spoon beside the cards, so the phone keeps one large row; sideways the row also sits below the cups (the definition put the spoons beside them). Its co-play line and the powder jars beside the cups in the definition are not built: `GameModule` has one shared co-play hint, and the spoons already show each powder.
- **Levels 1, 2 and 4** count nothing. At levels 1–2 a long rest makes the pet tap the spoon, so the round always finishes.
- **Journal:** one entry per outcome she saw (`vanishes`, `settles`, `floats`) `still-there` when she tapped a cup with a shimmer, and at level 6 `only-so-much` when she saw a salt heap appear (with `vanishes`; the salt heap never files `settles`, whose card names sand and a pebble).
- **Look:** upright-ready; upright the cup, cards and spoon are drawn larger than sideways. Shimmer and sparkles stay below the paper pass's alpha so they stay soft.
- **Words:** levels 1–5 never say react, reaction, chemical, melt, taste, eat, drink, sweet, fizz or dissolve (tested). Level 6's lines (`stirsee.spoons.*`) say "dissolves" and are tested against taste, eat, drink, sweet, melt, react, reaction, chemical, fizz, saturated, gram and forever.
- **Speech:** the title and the four journal lines sit under `stirsee.*`, which the rendered-clip set does not include, so they play by device speech (a cloud session cannot render Kokoro clips; rendering on the Mac needs a chosen prefix).
- **Controller:** like the other island touch games, it has no pad controls; pads play only the couch catalog's games.
