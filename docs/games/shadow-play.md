# Shadow Play

<!-- generated: from src/games/shadow-play; edit the text below the end mark (npm run game-docs) -->

**ID:** `shadow-play` · **Land:** Lantern Lake · **Ages:** school–grown-up · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** how a point of light scales a shadow with distance, reading a joined outline back into its parts, how turning a cut-out changes its shadow’s width

| Band | Levels, easiest first |
| --- | --- |
| school | 6, 7, 10 |
| grown-up | 1, 2, 3, 9, 4, 8, 5 |

| Level | Plays like |
| --- | --- |
| 1 | Near and far: the lamp is lit; slide three cut-outs along their rails until the shadow fills the outline |
| 2 | Lamp out: work out each cut-out’s mark from the grid, then light the lamp to check |
| 3 | Turn it: use the height to find the mark and turn a cut-out to make its shadow half as wide |
| 4 | Which goes where?: swap cut-outs between rails, then set their marks and turns to fill the outline |
| 5 | A second lamp: two lamps make two shadows; set the marks and turns so the dark and pale shadow fills the outline |
| 6 | Near and far (school): the lamp is lit; slide three cut-outs until their shadows fill a skyline with gaps |
| 7 | Joined skyline (school): the lamp is lit; slide the cut-outs until the shadow fills a skyline whose parts touch |
| 8 | Lamps that take turns: two lamps light one at a time, so each cut-out’s shadow hops; set the marks and turns so each lamp’s shadow fills its outline |
| 9 | Shadow pictures: set each piece’s mark and turn until the shadow fills a picture of an animal or a boat, then watch it come alive |
| 10 | Shadow pictures (school): the lamp is lit; slide each piece until the shadow fills a picture of an animal or a boat, then watch it come alive |

<!-- end generated -->

**Starts as:** a lit lamp, a cloth screen and three flat cut-outs on rails; slide each cut-out nearer the lamp or the screen until its shadow fills the outline of tonight's skyline.

**Grows into:** read the skyline with the lamp out, set each cut-out's mark and turn, then swap cut-outs between rails to fit the outline. Level 5, *A second lamp*, lights two lamps side by side, so every cut-out throws a dark core and a paler half-shadow. Level 8, *Lamps that take turns*, played between levels 4 and 5, lights the two lamps one at a time so each shadow hops sideways. Level 9, *Shadow pictures*, played between levels 3 and 4, makes the outline a boat or an animal built from its own three pieces, which comes alive when the shadow fills it. At school, levels 6–7 keep the lamp lit and step a cut-out one mark nearer the lamp with a tap, and level 10 plays the pictures the same way.

## Design notes

On Lantern Night the islanders put on a shadow show. The lamp is a point at one end of the table and the screen stands 12 marks away, so a cut-out at mark *d* casts a shadow 12 ÷ *d* times its size: ×6 at mark 2, ×4 at mark 3, ×3 at mark 4 and ×2 at mark 6. The twelve cut-outs are a block, a tent and a dome, each 1 or 2 squares wide and 1 or 2 tall, and each rail's shadow stays centred on its own spot on the screen's 24 × 12 grid. The whole model is in `logic.ts`; it is a game rule built on similar triangles, not a physics simulation.

A level 1 round is two boards whose three shadow parts stand apart (44,496 boards), with the lamp lit: the shadow follows every slide, a board finishes by itself, and nothing can be a miss. Levels 2–4 each use one joined skyline with the lamp out until Light. Level 2 has 30,516 boards with one answer among 64 arrangements. Level 3 adds a turn that halves the width while keeping the height (51,627 boards, 512 arrangements each). Level 4 lets three different cut-outs change rails, with at least two cut-outs of the same shape (38,050 boards, 3,072 arrangements each). Each level draws from its own pool without repeating the previous board. The rule tests re-derive the counts.

Drag a cut-out along its rail or tap a mark to move it. At levels 1–2 a tap where the cut-out stands repeats its size. At levels 3–4 tap the handle to turn it, or tap the numbered marks below it to slide. At level 4 tap two chips to swap their cut-outs. Each cut-out carries its mark and turn to the new rail. Tap the selected chip again to clear it. These moves are free.

Light on a wrong arrangement shows the real shadow over the dashed outline, with upright strokes where shadow falls outside the outline and level strokes where the outline is left uncovered. The voice names the first rail that differs. Level 2 speaks the calculation. At levels 3–4 a full numeric script would exceed 600 lines, so a short spoken reason accompanies a comparison on the highlighted rail. Each distinct wrong arrangement lit is one miss. Checking it again repeats the feedback for free. Help and the second counted miss lead from left to right, choosing the cut-out, mark or turn one step at a time. Repeating the same hint without changing the arrangement is free. [Definition](../definitions/shadow-play.md)

Level 5, *A second lamp*, puts two lamps one square each side of centre, so each cut-out at mark *d* casts two shadows whose centres sit shifted 12 ÷ *d* − 1 squares each way (nearly together at mark 6, ten squares apart at mark 2). Where both lamps are blocked the screen is a dark core; where one is blocked it is a hatched pale half-shadow. The outline is dashed outside and dotted around the core, and Light lights both lamps. It keeps levels 2–3's set mark and turn (512 arrangements each), the lamps out until Light, and the same miss and hint accounting. Its pool is the 17,928 level-3 boards whose both shadows lie wholly on the screen, each with one answer; the rule test re-derives it. Its `shadowtwo.*` voice lines are unrendered, so they stay silent until the clips are made. Sliding works at levels 2–5 and the turn handle at levels 3–5, as before. [Definition](../definitions/shadow-play-second-lamp.md)

Level 8, *Lamps that take turns* (grown-up order 1, 2, 3, 4, 8, 5), uses level 3's boards, marks and turns with two lamps that light one at a time: each glows 1.6 s, then a 0.4 s cross-fade hands over to the other, run from the round's `update(dt)`. Each lamp throws one plain shadow, and the shadow hops sideways at each changeover by 24 ÷ mark − 2 squares (10, 6, 4 and 2 at marks 2, 3, 4 and 6). The outline is dashed teal for the left lamp and dotted purple for the right, each with a small lamp marker at its top; the lit lamp's outline is strong and the other faint. A wrong Light is marked against the lit lamp's outline. The hint is hop-based (`shadowhop.mark.{rail}.{mark}`). Its opening, hop explanation and mark hints play rendered `shadowhop.*` clips. A wrong Light uses the existing rendered rail comparisons. Screenshots: [start](../screenshots/shadow-play-8/level-8-start-phone.png), [left lamp](../screenshots/shadow-play-8/level-8-left-lamp-phone.png), [right lamp](../screenshots/shadow-play-8/level-8-right-lamp-phone.png). [Definition](../definitions/shadow-play-switching-lamps.md)

Levels 6–7 open the game to the top of `school` (about 11 and up) with the lamp lit and every cut-out face-on: level 6 *Near and far* plays level 1's 44,496 apart boards and level 7 *Joined skyline* level 2's 30,516 joined boards, two boards a round, each finishing by itself when the shadow fills the outline. Nothing can be a miss; Help gives level 1–2's worked mark hint and counts once. `rulesOf` maps 6 and 7 to levels 1 and 2's rules and `litAt` keeps the lamp lit, so no turn, swap or Light reaches them. A school layout widens every handle to 100 units (sideways the chip becomes a 52-unit label with the lamp right after it), and a tap anywhere on a handle steps its cut-out one mark nearer the lamp (6 → 4 → 3 → 2, then back to 6), so every mark is reachable through a 100-unit target; a row tap outside the handle still goes to the nearest mark. A 6 or 7 carried into `grownup` starts that band at level 1 (`entryLevels`). Its opening line `shadow.start.school` plays a rendered Kokoro clip. [Definition](../definitions/shadow-play-school.md)

Level 9, *Shadow pictures* (grown-up order 1, 2, 3, 9, 4, 8, 5), keeps level 3's screen, rails, marks, turn, Light and accounting (`rulesOf(9)` is 3) and changes the cut-outs and the reward. The outline is one of five pictures, a boat, duck, whale, snail or camel, and each rail holds that picture's own piece; two of the pieces, the ramp and the slope, are tallest at one edge, so the mark is read off the tall edge. The pool is 189 boards with one answer each, the same counts as the definition. A correct Light plays the picture coming alive (the boat rocks, the duck bobs, the whale spouts), and a resize mid-animation hides the figure and returns the still shadow. A wrong Light and Help count once, as at level 3. The 86 `shadowpic` lines in `voice.ts` have rendered clips (82 distinct texts, 2026-12-11, PR #3174). [Definition](../definitions/shadow-play-pictures.md); screenshots in `docs/screenshots/shadow-play-9/`.

Level 10, *Shadow pictures* at school (school order 6, 7, 10), plays level 9's five pictures with the lamp lit and every piece face-on: `rulesOf(10)` is 2, so there is no turn, Light or miss, and `pictureBoardFor` deals only the face-on boards of level 9's pools (10, 14, 18, 17 and 19, 78 in all; each alone among its picture's 64 face-on arrangements). A round is two pictures, never the same one twice in a row. It keeps levels 6–7's school layout and stepping handle; each picture comes alive by itself when the shadow fills it, then the second opens with `shadowpicschool.next` and its name. Help gives level 9's tall-edge mark hint and counts once; every board finishes within three hints from any start. A 10 carried into `grownup` starts that band at level 1. Its two new lines, `shadowpicschool.start` and `shadowpicschool.next`, have their own prefix and play on device speech until their clips are rendered. [Definition](../definitions/shadow-play-school-pictures.md); screenshots: [a picture alive](../screenshots/shadow-play-10/level-10-alive-phone.png), [Help sideways](../screenshots/shadow-play-10/level-10-help-sideways.png).
