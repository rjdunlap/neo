# Zoom Walk

<!-- generated: from src/games/zoom-walk; edit the text below the end mark (npm run game-docs) -->

**ID:** `zoom-walk` · **Land:** Tinker Lab · **Ages:** school · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** scale, comparison, measurement, science

| Band | Levels, easiest first |
| --- | --- |
| school | 1–3 |

| Level | Plays like |
| --- | --- |
| 1 | Slide from a garden ant out to the Sun, tapping each thing to hear how it compares |
| 2 | Guess how many of a smaller thing fit along a bigger one, then watch them line up (three pairs, never wrong) |
| 3 | Pick how many fit (a few, tens or hundreds) and press the tick (three pairs) |

<!-- end generated -->

**Starts as:** a big slider pulls the view back from a garden ant on a leaf, past a grown-up, a blue whale, the tallest mountain, the Moon and the Earth, out to the Sun; she taps each thing to hear its name and a rounded comparison with the thing before it.

**Grows into:** guessing how many of the smaller thing fit along the bigger one (a few, tens or hundreds) and watching the copies line up (level 2, never wrong), then answering with the tick (level 3, a wrong tick shows the answer).

## Design notes

- Built from the [definition](../definitions/zoom-walk.md). The learning purpose is that neighbouring things differ in size by very different amounts; no number, unit or power of ten is drawn or spoken.
- Seven stops with one rounded model length each, every one inside its sources' range; each neighbour pair's bucket holds at both ends of that range (`logic.test.ts`). Between stops the scale is interpolated in log length, so every stop gets the same slider travel.
- The Moon, Earth and Sun sit side by side on a dark band with a dashed "apart" badge, and the pet says they are really very far apart the first time she reaches the Moon in a round. Distances are out of these levels.
- Levels 1–2 count no misses (the shell has no exploratory flag), so a player steps up after two rounds without a hint; the how-to card says these levels are for looking.
- Layout in `zoomLayout`: upright from the first build (slider above the guide's corner, cards in a row, scene above); on a short upright view such as an iPad the scene sits beside Home's column instead of below it. Things are touched through one scene hit area: the nearest stop's thing and the one just below it, each at least 120 across.
