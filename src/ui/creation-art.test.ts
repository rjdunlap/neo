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

it('draws a kept tangram at one uniform scale, mirrored before it turns', () => {
  const board = pictureBoard({
    kind: 'picture',
    medium: 'tangram',
    version: 1,
    pieces: [
      { shape: 'square', color: 'pink', x: 0.5, y: 0.5, turns: 0 },
      { shape: 'roof', color: 'teal', x: 0.25, y: 0.5, turns: 1, flip: true },
    ],
  });
  const [square, roof] = board.children.slice(-2);
  expect(square.x).toBeCloseTo(0);
  expect(square.y).toBeCloseTo(0);
  expect(square.scale.x).toBeCloseTo(square.scale.y);
  expect(roof.scale.x).toBeCloseTo(-square.scale.x);
  expect(roof.scale.y).toBeCloseTo(square.scale.y);
  expect(roof.rotation).toBeCloseTo(Math.PI / 2);
  // A quarter of the board left of the middle: 105 board units, scaled.
  expect(roof.x).toBeCloseTo(-105 * square.scale.y);
  board.destroy({ children: true });
});
