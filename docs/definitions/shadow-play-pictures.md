# Shadow Play, Shadow pictures: level 9 (definition)

**Built:** level 9 (PR #3161); nothing left to build here (the school-band pictures are [their own definition](shadow-play-school-pictures.md), level 10).

**Status:** defined 2026-12-10 (docs only, branch `claude/define-shadow-play-silhouettes`, [PR #3158](https://github.com/rjdunlap/neo/pull/3158)) from [Shadow Play's](shadow-play.md#build-batches) later proposal "picture silhouettes (an animal or a boat that comes alive), which need authored cut-out sets and their own one-answer check". Built 2026-12-11 ([PR #3161](https://github.com/rjdunlap/neo/pull/3161)), grown-up only, order 1, 2, 3, 9, 4, 8, 5. As built: 5 pictures and a 189-board pool whose counts match this definition; `rulesOf(9)` is 3; the ramp and slope pieces are tallest at one edge; on a resize during the coming-alive animation the figure is hidden and the still shadow returns; 86 slot-free spoken lines (`shadowpic`), rendered as clips 2026-12-11 ([PR #3174](https://github.com/rjdunlap/neo/pull/3174)).

**Fun action and purpose:** tonight the outline on the screen is not a skyline but a **picture**: a sailing boat, a duck, a whale, a snail or a camel. Its three cut-outs are that picture's own pieces (the boat's stern, sail and bow; the duck's tail, body and head), each on its own rail. She slides each piece and turns it, exactly as at level 3, until the shadow fills the picture. Then the picture **comes alive**: the boat rocks and sails, the duck bobs, the whale spouts. The learning goal is level 3's rule (nearer the lamp is bigger, and the shadow is the cut-out times 12 ÷ its mark), read on pieces that are **not symmetric**. Two new pieces, the *ramp* and the *slope*, are tallest at one edge, not in the middle. So the outline's height, which gives the mark, has to be read off the piece's tall edge. The picture also makes the proportions meaningful: a duck whose head comes out smaller than its body does not look like a duck.

## Identity and overlap

- **Tangram Town** (`tangram-town`) fills authored picture outlines with fixed pieces placed on the outline. Here nothing is placed: every piece stays on its rail, and the outline is filled by choosing each piece's **distance from the lamp** and its turn.
- **Levels 1–4 and 8** use skylines of the twelve block, tent and dome cut-outs. Level 9 keeps their screen, rails, marks, turn, Light and accounting, and changes only the cut-out sets and the reward.
- **Not here:** hand shadows; named puppet traditions (the [parent definition](shadow-play.md#identity-and-overlap) keeps them out); pieces that move on the screen during play; a free-form "make your own animal" mode (a later proposal below).

## Where it sits

Level 9, `grownup` only, the next free ID. It plays **after level 3 and before level 4**, because its controls are level 3's (marks and turns on fixed rails) and it asks for no swap:

```ts
export const LEVELS: BandLevels = {
  school: { min: 6, max: 7 },
  grownup: { min: 1, max: 9, order: [1, 2, 3, 9, 4, 8, 5] },
};
```

No saved level or pin is renumbered. Stepping up from 3 reaches 9 and from 9 reaches 4; stepping down from 4 lands on 9. A 6 or 7 carried into `grownup` still lands on level 1 through `landing` (`src/progress/difficulty.ts`). `describeLevel(9)`: "Shadow pictures: set each piece's mark and turn until the shadow fills a picture of an animal or a boat, then watch it come alive".

## The light model (`logic.ts`)

Unchanged: one point lamp, the screen 12 marks away, marks 2, 3, 4 and 6, the 24 × 12 grid, spots 6, 12 and 18, the turn (half as wide), the 96-column comparison and the coverage-based `oneAnswer`. Two **new shapes**, both straight-edged, for picture pieces only:

- **ramp:** height rises in a straight line from nothing at the left edge to *H* at the right edge, then drops straight down. With *s* = (*x* − centre) ÷ (*W* ÷ 2), its height is *H* × (1 + *s*) ÷ 2 for |*s*| < 1.
- **slope:** the mirror image, *H* at the left edge falling to nothing at the right: *H* × (1 − *s*) ÷ 2.

A turned ramp or slope is half as wide and keeps its tall edge on the same side. `Shape` widens to `'block' | 'tent' | 'dome' | 'ramp' | 'slope'`, but `SHAPES` and `CUTOUTS` **stay the three shapes and twelve cut-outs**, so the pools of levels 1–8 and their counts are untouched. The new shapes live only in the picture sets below. `partHeight` gains the two cases.

## The pictures

Each picture is an authored set of three named pieces, one per rail, left to right, every one facing right. A piece's size is in cut-out squares (wide × tall).

| Picture | Left rail | Middle rail | Right rail | Reads as the picture when (part sizes on the screen) | Boards |
| --- | --- | --- | --- | --- | --- |
| boat | stern, block 2 × 1 | sail, tent 2 × 2 | bow, slope 2 × 1 | the sail is taller than the stern and the bow, and the stern and the bow are equally tall | 35 |
| duck | tail, slope 2 × 1 | body, dome 2 × 1 | head, dome 1 × 2 | the body is at least as wide as the tail and wider than the head; the head is taller than the body; the tail is no taller than the body | 32 |
| whale | tail, slope 2 × 2 | body, dome 2 × 2 | head, slope 2 × 1 | the body is taller than the tail and the head, and at least as wide as each | 36 |
| snail | foot, ramp 2 × 1 | shell, dome 2 × 2 | head, block 1 × 2 | the shell is at least as wide as the foot and wider than the head; the shell and the head are both taller than the foot | 38 |
| camel | back hump, dome 2 × 1 | front hump, dome 2 × 1 | neck, block 1 × 2 | the neck is taller than both humps | 48 |

**A picture's pool** is every arrangement of its three pieces (each at one of 4 marks, face-on or turned: 512) that passes all of these, in this order:

1. **Whole squares:** every part's width and height is a whole number of squares (the existing `wholeSquares`).
2. **Joined:** both neighbouring pairs of parts touch or overlap (the existing `joined`).
3. **Reads as the picture:** the condition in the table, on the parts' widths and heights.
4. **Every piece shows:** each piece is strictly the tallest part in at least 8 of the 96 columns (2 squares of the bottom line), using the same rounded column heights the comparison uses. Without this, a duck's tail or a snail's foot can hide almost wholly behind the body.
5. **One answer:** no other of the 512 arrangements casts the same shadow (the existing coverage check, with turns).

Face-on boards are allowed: unlike level 3, a picture board need not turn a piece. The pool is **189 boards**: boat 35, duck 32, whale 36, snail 38, camel 48 (face-on and turned: 10 and 25, 14 and 18, 18 and 18, 17 and 21, 19 and 29). Before filter 4 the counts were 36, 40, 60, 56 and 52. Filter 5 removes none of the boards that pass 1–4; the rule test still runs it. These counts come from a brute-force enumeration made while writing this definition, whose model first reproduced level 3's 51,627. The building session's rule tests re-derive them; they are not taken on trust.

**Round.** One board a round. The seeded RNG picks a picture, never the previous round's picture, then a board from that picture's pool by rejection. Each piece starts face-on at a seeded mark that is not its solution mark (`startFor`, level-3 behaviour). Redisplay the same board, arrangement and lamp state through resize and rotation.

## Routing in code

- `rulesOf(9)` returns **3**. Through it level 9 gets turns (`turns`), the single rail order (`cutoutOrders`), level-3 start positions, the hint cap of 6 steps, and the short spoken Light feedback (`missLine` reads `rulesOf(level) >= 3`, giving `shadow.check.{rail}.{fault}`). `lampsAt(9)` is the single lamp; `litAt(9)` and `steppingAt(9)` are false; `takingTurnsAt(9)` is false.
- A new `picturesAt(level)` (true only for 9) switches the pool: `boardFor` samples a picture and then a board with a new `inPicturePool(picture, arrangement)` instead of `inPool`, and `poolCandidate` is not used at 9 (its level-3 branch would demand a turned piece and the twelve cut-outs). `Board` gains an optional `picture` name.
- **Raw level tests in `game.ts`.** The instruction chain (`level === 1 … level === 4`) gains a level-9 branch, `shadowpic.start`. The swap chip (`level === 4`) stays hidden at 9. The done line gains a picture branch. The acceptance sequence (the skyline's windows) is replaced at 9 by the picture coming alive. `this.rules = rulesOf(level)` needs nothing new.
- **Drawing pieces.** The cut-out drawing (`shape === 'block'` / `'tent'`, else dome) gains ramp and slope polygons, on the handles, the rail chips and the shadow parts.

## Screen, controls and the picture coming alive

- **Unchanged:** level 3's screen, rails, handles, numbered marks, the turn tap, Help and Light, the dashed outline and the soft dark shadow, and the hatching on a wrong Light. Upright phone first at 390 × 625 with captions and the guide, landscape screen-left. Targets stay at the grown-up minimum of 64, aiming for 100.
- **What is new on screen:** each handle shows its piece's outline (a little sail, a duck's head). The outline itself carries no label; the picture is announced by voice and its name never has to be read.
- **Coming alive** (only on acceptance, drawn in Pixi `Graphics` with palette colours, run on `ctx.tw` and released in `destroy()`): an eye dot appears on the head piece's top (not on the boat), then for about three seconds: the **boat** rocks gently (±4°) and sails a few squares right and back over three drawn wave lines; the **duck** bobs twice and gives a two-note pentatonic quack; the **whale** rises and settles, and `ctx.particles` sprays from the top of its head; the **snail** creeps 2 squares right and back, its head nodding; the **camel** walks in place, bobbing with each step. Then the round finishes through the shell as now. Acceptance never depends on the animation, so scripted play and the ghost finger stay deterministic.

## Accounting, help and finishing

As at level 3:

- **Light on a wrong arrangement** shows the real shadow over the outline and names the first rail from the left whose part differs (too tall, too short, too wide, too narrow). One miss per distinct wrong arrangement; relighting is free. The fault "wrong shape" cannot happen, because every piece stays on its rail.
- **Help** and the second counted miss walk the rails left to right, mark then turn, and reach the solution in at most 6 steps. The **mark** hint speaks the piece by name: "The sail's outline is 8 tall. The sail is 2 tall. 8 is 4 times 2, and 12 divided by 4 is 3. Slide it to mark 3." For a ramp or slope the hint adds where to read it: "The bow's outline is 6 tall at its tall edge." The **turn** hint reuses level 3's lines.
- **On acceptance** the picture comes alive, the pet says the picture's done line, and the round finishes with misses and hints: one sticker.

## Rule tests (`logic.test.ts`)

- ramp and slope heights at their edges and centre (nothing, half, *H*), and a turned ramp keeps its tall edge on the same side;
- `SHAPES` and `CUTOUTS` are unchanged, and level 1–5 pool counts still pass;
- each picture's pool count (35, 32, 36, 38, 48), and for every pooled board: whole squares, joined, the picture's condition, every piece strictly tallest in at least 8 columns, and one answer;
- `rulesOf(9)` is 3, `picturesAt` is true only for 9, `litAt(9)` false, `lampsAt(9)` the single lamp;
- `boardFor(9)` never repeats the previous picture, and every board it deals is in its picture's pool;
- `LEVELS.grownup.order` is [1, 2, 3, 9, 4, 8, 5]; stepping up from 3 reaches 9 and from 9 reaches 4;
- the hint walk on sampled boards of every picture finishes in at most 6 steps, and every mark hint key exists in `voice.ts`;
- the how-to board below is in the boat's pool; `describeLevel(9)`.

## Ghost finger, how-to card, voice and registration

**How-to card (level 9):** the boat with every piece face-on at mark 3 (stern 8 × 4, sail 8 × 8, bow 8 × 4), in the boat's pool. The card shows the sail sliding from mark 6 to mark 3 while its shadow doubles, then Light, then the boat rocking. The card text says "picture" and "pieces" and never mentions other levels (`howto.test` refuses "later", "earlier" and "levels").

**Ghost finger:** follows the hint order on the seeded board, then taps Light.

**Voice.** New `shadowpic.*` lines, a finite list of 86, all slot-free:

- `shadowpic.start`: "Tonight the shadow makes a picture. Set each piece's mark and turn, then tap Light."
- `shadowpic.{picture}` (5): "Tonight's picture is a boat." and so on, said after the instruction.
- `shadowpic.size.{picture}.{piece}` (15), said when a handle is first touched: "The boat's sail: a tent, 2 wide and 2 tall."
- `shadowpic.hint.{picture}.{piece}.{mark}` (60: 15 pieces × 4 marks), in the form above.
- `shadowpic.{picture}.done` (5): "The boat sails away!", "The duck says hello!", "The whale blows a spout!", "The snail is off for a slow walk!", "The camel sets off across the sand!"

Everything else reuses rendered `shadow.*` lines: `shadow.check.{rail}.{fault}`, `shadow.hint.turn.*` (every picture width, 2 to 12 squares, is already listed), `shadow.hint.done`. The clip render is a separate voice pass (needs a Mac); device speech covers the lines until then.

**Registration:** none new; the game is already on Lantern Lake. The game page's level table regenerates with `npm run game-docs`.

## Co-play and off-screen

**Co-play:** one person names the picture and says which piece looks too big or too small; the other works out its mark from the grid. **Off-screen:** cut a boat or a duck from card in three pieces, tape each to a stick, and stand them between a torch and a wall at different distances until the shadow looks right.

## Source check

Nothing new was opened: the model is [level 3's](shadow-play.md#the-light-model) with two straight-edged shapes added, and the shadow of a flat shape parallel to the screen is still the shape enlarged by the screen's distance over its own. The pictures, their pieces, the "reads as" conditions and the 2-square visibility rule are game rules chosen for this definition, checked by drawing the first, middle and last pool board of each picture as text. The wording never calls the game a physics simulation.

## Check tier

**New level on an existing interaction** (two new shapes in the model, authored picture pools, a new reward animation, 86 new lines): typecheck; `npx vitest run src/games/shadow-play src/content/howto.test.ts src/content/game-docs.test.ts src/games/upright-catch-up.test.ts`; the filtered `shadowplay` browser suite extended with one level-9 case (one wrong Light, one hint, finish and watch the picture come alive); `BROWSER_SUITE=fingerdemo FINGER_ONLY=shadow-play FINGER_LEVELS=9`; one 390 × 625 upright screenshot of each of the five pictures accepted, to confirm each reads as its animal or boat at phone size.

### Expected files

`src/games/shadow-play/logic.ts` (`LEVELS`, `rulesOf`, `picturesAt`, ramp and slope, `PICTURES`, `inPicturePool`, `boardFor`, description, picture hint keys), `game.ts` (ramp and slope drawing, picture instruction and size lines, coming alive), `howto.ts`, `voice.ts`, `logic.test.ts`, `voice.test.ts`, the shadow-play browser suite, `docs/games/shadow-play.md`.

## Open decisions

None blocking. Later, not here: a school form with the lamp lit and face-on pieces only (the face-on boards above, 78 of them, finish by themselves as at levels 6–7), **defined** 2026-12-11 as school level 10, [school *Shadow pictures*](shadow-play-school-pictures.md); pictures at level 4's swap rung, which would need pieces that look alike; a free "make your own creature" stage with no outline, judged by nothing.
