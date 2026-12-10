# Mixing Room

<!-- generated: from src/games/mixing-room; edit the text below the end mark (npm run game-docs) -->

**ID:** `mixing-room` · **Land:** Lantern Lake · **Ages:** grown-up · **Challenge:** numbers · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** Combine whole jars so the totals keep a recipe’s proportions at a bigger size, Compare ratios exactly, and fit a mix within a limited space, Scale a recipe to an exact size

| Band | Levels, easiest first |
| --- | --- |
| grown-up | 1–3 |

| Level | Plays like |
| --- | --- |
| 1 | Match the sample: Four jars, two paints: pour whole jars until the vat keeps the sample’s proportions. |
| 2 | Room in the vat: Six jars, three paints and a vat that holds only so many drops: find jars that match and fit. |
| 3 | Fill the order: Six jars, three paints and an order for an exact number of drops: match the sample at three times its size. |

<!-- end generated -->

**Starts as:** Four lettered jars of red and yellow (or red and white) paint and a sample recipe: pour whole jars into the vat until its totals keep the sample's proportions at a bigger size, then tap Check.

**Grows into:** Six jars of three paints and a vat that holds only so many drops (level 2), where a matching pair can still overflow and another set has to fit; then an order for an exact number of drops (level 3, *Fill the order*, [definition](../definitions/mixing-room-3.md)), where a matching mix that is short of the 12-drop order is refused and the sample has to be made three times as big. Further rungs would come from the [ratio and proportion study](../deep-dives/subjects/ratio-proportion.md#build-slices-in-order).

## Design notes

- Built from [the definition](../definitions/mixing-room.md) and [level 3's definition](../definitions/mixing-room-3.md), ratio and proportion slice 6: equivalent ratios compared exactly across different amounts (CCSS 6.RP.A.3a, 7.RP.A.2a; England KS3). Grown-ups only, in Lantern Lake; Paint Mixer is the child's mixing game.
- The six authored cases (orange and pink at level 1, warm and cool at level 2, peach and mint at level 3) live in `logic.ts`; one is chosen per round with the seeded generator. Levels 1–2 have a par of 2 where any exact match finishes; level 3 sets `order: 12` (par 3, with a four-jar finish too, one sample-copy jar and one never-needed jar), and the finish says the jar count and the fewest for the recipe or order, informational only.
- The check is whole-number cross-multiplication (count × target total = target count × vat total, for every paint); swatches are only a picture. Swatches reuse Paint Mixer's drop-weighted `mix`, its pot marks and its glass jar, imported from its `logic.ts` and `art.ts`, never its round.
- A tap pours the whole jar and leaves a dashed, lettered place on the shelf. **Undo**, **Empty**, a spent jar and an overflowing jar (“That jar needs four spaces. You have two.”) are free. An empty Check says “Pour a jar first” and is no miss.
- A wrong Check counts one miss and names one paint with too big or too small a share, says to Undo when nothing left fits, or—when a level 3 vat matches the sample below 12 drops—pulses the meter's unfilled cells and names the short drop count. The second miss starts the guided sequence and counts one hint; **Help** starts it sooner, also one hint. While guided, the glow is recomputed after every edit (Check on a finished vat, the first jar of the smallest finishing addition with ties by letter, else Undo) and further Help presses replay it free. A test follows the glow from every legal pour history to a finish.
- The sample card is a button that speaks the recipe. Voice lines use the unrendered `mixing-room.*` prefix with every count, letter and paint slotted, so they stay on device speech.
- Upright, the sample and vat sit right of Home, the note below them, the shelf in two rows of three and Undo, Empty and Check above the caption; sideways, the sample, vat and note form a column beside the shelf. The smallest target at 390 × 844 is 48.8 CSS px.
