import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { levelsInOrder } from '../../progress/difficulty';
import { cleanPicture } from '../../content/creations';
import {
  buildFor,
  clampToBoard,
  ENTRY_LEVELS,
  LEVELS,
  PICTURE_BOX,
  pieceVertices,
  planFor,
  snapPlacement,
  SNAP_EDGE,
  toCreation,
  TRAY_COLORS,
  VERTICES,
  type PlacedTangramPiece,
  type Shape,
} from './logic';

const SHAPES = Object.keys(VERTICES) as Shape[];
const inside = (vs: { x: number; y: number }[]) =>
  vs.every(
    (v) =>
      v.x >= -PICTURE_BOX.x - 1e-6 &&
      v.x <= PICTURE_BOX.x + 1e-6 &&
      v.y >= PICTURE_BOX.top - 1e-6 &&
      v.y <= PICTURE_BOX.bottom + 1e-6,
  );

describe('Build and keep (level 12)', () => {
  it('is school only, after level 9, and never an entry level', () => {
    expect(LEVELS.school).toEqual({ min: 5, max: 12, order: [5, 6, 7, 8, 9, 12] });
    expect(levelsInOrder(LEVELS.school!)).toEqual([5, 6, 7, 8, 9, 12]);
    expect([...ENTRY_LEVELS]).toEqual([10, 11]);
    for (const band of ['toddler', 'preschool', 'prek'] as const)
      expect(levelsInOrder(LEVELS[band]!)).not.toContain(12);
    expect(planFor(12).freeBuild).toBe(true);
    for (let l = 1; l <= 11; l++) expect(planFor(l).freeBuild).toBeFalsy();
  });

  it('offers four stacks: square, roof, right triangle and one seeded fourth shape, no targets', () => {
    const fourth = new Set<Shape>();
    for (let seed = 1; seed <= 40; seed++) {
      const b = buildFor(12, new Rng(seed));
      expect(b.targets).toEqual([]);
      expect(b.trayShapes?.slice(0, 3)).toEqual(['square', 'roof', 'triangle']);
      fourth.add(b.trayShapes![3]);
    }
    expect([...fourth].sort()).toEqual(['hull', 'parallelogram', 'rectangle']);
    expect(TRAY_COLORS).toEqual(['pink', 'teal', 'yellow', 'purple']);
  });

  it('keeps every corner of every shape, turn and flip on the board', () => {
    for (const shape of SHAPES)
      for (let turns = 0; turns < 4; turns++)
        for (const flip of [false, true])
          for (const [x, y] of [
            [-400, -400],
            [400, 400],
            [0, 0],
            [500, -10],
            [-10, 300],
          ]) {
            const p = { shape, turns, flip };
            const at = clampToBoard(p, x, y);
            expect(inside(pieceVertices(p, at.x, at.y)), `${shape} ${turns} ${flip} at ${x},${y}`).toBe(true);
          }
    // A shape already on the board is not moved.
    expect(clampToBoard({ shape: 'square', turns: 0 }, 0, 0)).toEqual({ x: 0, y: 0 });
  });

  it('mirrors before turning, as the game draws it', () => {
    const vs = pieceVertices({ shape: 'triangle', turns: 1, flip: true }, 0, 0);
    // Corner (-70, -70) mirrors to (70, -70), then a quarter turn takes (x, y) to (-y, x): (70, 70).
    expect(vs[0].x).toBeCloseTo(70);
    expect(vs[0].y).toBeCloseTo(70);
  });

  it('snaps a roof flush onto a square under it', () => {
    const square = { shape: 'square' as const, turns: 0, x: 0, y: 70 };
    const at = snapPlacement({ shape: 'roof', turns: 0 }, 0, -50, [square]);
    expect(at.snapped).toBe(true);
    expect(at.x).toBeCloseTo(0);
    expect(at.y).toBeCloseTo(-60);
    // Slid a little sideways, it still lines up its middle with the square's.
    const slid = snapPlacement({ shape: 'roof', turns: 0 }, 4, -45, [square]);
    expect(slid.x).toBeCloseTo(0);
    expect(slid.y).toBeCloseTo(-60);
    // Slid further, the nearer alignment wins: its left eave end lines up with the square's left side.
    const end = snapPlacement({ shape: 'roof', turns: 0 }, 15, -45, [square]);
    expect(end.x).toBeCloseTo(20);
    expect(end.y).toBeCloseTo(-60);
  });

  it('snaps two right triangles together along their long side into a square', () => {
    const a = { shape: 'triangle' as const, turns: 0, x: 0, y: 0 };
    const at = snapPlacement({ shape: 'triangle', turns: 2 }, 12, 8, [a]);
    expect(at.snapped).toBe(true);
    expect(at.x).toBeCloseTo(0);
    expect(at.y).toBeCloseTo(0);
  });

  it('snaps a triangle leg flush against a square side', () => {
    const square = { shape: 'square' as const, turns: 0, x: 0, y: 0 };
    // The triangle's left leg is x = -70 from its centre; set it near the square's right side (x = 70).
    const at = snapPlacement({ shape: 'triangle', turns: 0 }, 140 + SNAP_EDGE - 2, 4, [square]);
    expect(at.snapped).toBe(true);
    expect(at.x).toBeCloseTo(140);
    expect(at.y).toBeCloseTo(0);
  });

  it('leaves a shape where it lands away from every edge and corner', () => {
    const square = { shape: 'square' as const, turns: 0, x: -120, y: 0 };
    const at = snapPlacement({ shape: 'square', turns: 0 }, 100, 60, [square]);
    expect(at).toEqual({ x: 100, y: 60, snapped: false });
    expect(snapPlacement({ shape: 'roof', turns: 0 }, 0, 0, [])).toEqual({ x: 0, y: 0, snapped: false });
  });

  it('never snaps a shape off the board', () => {
    const rng = new Rng(5);
    for (let i = 0; i < 400; i++) {
      const others = Array.from({ length: rng.int(1, 4) }, () => {
        const p = { shape: rng.pick(SHAPES), turns: rng.int(0, 3), flip: rng.int(0, 1) === 1 };
        return { ...p, ...clampToBoard(p, rng.int(-250, 250), rng.int(-250, 250)) };
      });
      const p = { shape: rng.pick(SHAPES), turns: rng.int(0, 3), flip: rng.int(0, 1) === 1 };
      const at = snapPlacement(p, rng.int(-300, 300), rng.int(-300, 300), others);
      expect(inside(pieceVertices(p, at.x, at.y))).toBe(true);
    }
  });

  it('exports at least two shapes as board fractions, at most twelve, keeping only a true flip', () => {
    const piece = (x: number, flip = false): PlacedTangramPiece => ({
      shape: 'square',
      color: 'pink',
      turns: 5,
      x,
      y: PICTURE_BOX.top,
      ...(flip ? { flip } : {}),
    });
    expect(toCreation([])).toBeNull();
    expect(toCreation([piece(0)])).toBeNull();
    const two = toCreation([piece(-PICTURE_BOX.x), piece(PICTURE_BOX.x, true)])!;
    expect(two.pieces).toEqual([
      { shape: 'square', color: 'pink', x: 0, y: 0, turns: 1 },
      { shape: 'square', color: 'pink', x: 1, y: 0, turns: 1, flip: true },
    ]);
    const many = toCreation(Array.from({ length: 15 }, (_, i) => piece(i * 10)))!;
    expect(many.pieces).toHaveLength(12);
    // What the game hands over is exactly what the treehouse keeps.
    expect(cleanPicture(many)).toEqual(many);
  });
});
