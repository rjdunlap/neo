# Paint Mixer, level 9: Rescue the bucket (definition)

**Built:** 2026-11-29, grown-up band. Paint Mixer now lists `school` (levels 1–6, unchanged) and `grownup` (level 9). Levels 7–8 stay free for the ratio study's school top (per hundred, the painter's log; [study](../deep-dives/subjects/ratio-proportion.md)). The rules are in `src/games/paint-mixer/logic.ts` (`rescueStarts`, `fewestMultiple`, `rescueCounts`, the `rescue` branch of `check` and the glow); the scene is levels 1–5's `PaintMixer` with a bucket that starts full.

## Why this rung

Levels 1–6 build a ratio forward: copy it, scale it, compare it. A grown-up meets the harder everyday version: a mix that is already wrong, and paint that can't come out. The fix is the smallest whole number of batches that holds every pot already poured, the maximum of ⌈poured ÷ share⌉ over the pots. The pot with the most paint is often not the one that decides it.

## What you do

A sample jar and its row of drops, as before, and a bucket someone already poured: "The bucket has 3 red and 6 white already." Add the fewest drops that make the jar's colour, then tap Check.

- The drop rows are hidden. A card on the bucket shows each pot's count, with her added drops as a green "+n".
- Undo takes back her own drops only. There is no Tip out.
- A third pot that isn't in the sample stands with the pair, as at levels 3–4.

## The buckets

The pool is levels 3–4's six ratios plus 2:5, 3:4 and 3:5 each way. For a ratio, `rescueStarts` lists every fair start in a fixed order, and the seed picks one. A fair start:

- needs k ≥ 2 batches, with k batches within the 24-drop cap;
- is not already a match, and holds at least one whole batch of drops;
- needs 2 to 10 added drops;
- leaves some pot short by more than one batch's share, so finishing a started row is never the answer.

A round is three buckets, each a different pair.

## Misses and help

- Check that isn't the colour is a miss naming one pot: short ("It needs more red"), too much ("Undo some") or a stray pot.
- Check with the colour but a bigger batch count is a miss: "That's the colour, but fewer drops would do it."
- The second miss lights the glow (one hint): Undo while any pot is past the fix, then each short pot, then Check. Show me lights it, and asking again pours the rest.

## Screen

The level 1–5 layout. Pots are 120 units, the jar 150, Undo and Check 110 high (55.9 CSS pixels on a 390 × 844 phone, [thumb table](phone-portrait.md)).

## Words

New lines use the `pm9.` prefix (device speech until clips are rendered): `instruct`, `has`, `short`, `too-many`, `stray`, `fewer`, `full`, `done`. The how-to card has level 9 steps, finish and note.

## Checks

`logic.test.ts` ("level 9: rescue the bucket"), `grownup-thumbs`, `PAINT_LEVELS=9 BROWSER_SUITE=paintmixer` on a 390 × 844 touch phone, and `fingerdemo` at level 9.
