import { expect, it } from 'vitest';
import { pictureBoard } from './creation-art';

it('draws a Butterfly paper copy flipped on the treehouse board, before its turn, and the other copy as usual', () => {
  const board = pictureBoard({
    kind: 'picture',
    stamps: [
      { kind: 'cat', color: 'orange', x: 0.2, y: 0.5, size: 1, turns: 1 },
      { kind: 'cat', color: 'orange', x: 0.8, y: 0.5, size: 1, turns: 3, flip: true },
    ],
  });
  const [plain, flipped] = board.children.slice(-2);
  expect(plain.scale.x).toBeGreaterThan(0);
  expect(flipped.scale.x).toBeLessThan(0);
  expect(Math.abs(flipped.scale.x)).toBeCloseTo(flipped.scale.y);
  expect(flipped.rotation).toBeCloseTo((3 * Math.PI) / 2);
  // The copies sit either side of the board's middle, the same distance away.
  expect(flipped.x).toBeCloseTo(-plain.x);
  board.destroy({ children: true });
});
