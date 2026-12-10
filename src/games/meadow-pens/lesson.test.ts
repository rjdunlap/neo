import { describe, expect, it } from 'vitest';
import { cellOf, inGrid, drawnRows, fenceEdges, FIELDS, makeTasks, penOf, planFor } from './logic';
import { Rng } from '../../engine/random';
import { meadowPens } from './index';

describe("level 2's lesson (docs/definitions/pet-lessons.md)", () => {
  it('opens levels 2 and 3', () => {
    expect(meadowPens.lessons).toEqual([2, 3]);
  });
  it('counts a 3 by 4 field, which leaves at least one whole row painted before her last row either way up', () => {
    const f = FIELDS.find((x) => x.rows === 3 && x.cols === 4)!;
    expect(f.right).toBe(12);
    for (const tall of [false, true]) {
      const rows = drawnRows(f, tall);
      expect(rows.length).toBeGreaterThanOrEqual(3);
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      expect(rows.length * rows[0].length).toBe(f.right);
    }
  });
});

describe("level 3's lesson: the same grass, a different fence", () => {
  const fence = (cells: number[]) => fenceEdges(penOf(cells)).length;
  it('counts 10 pieces round four squares in a line and 8 round the same four packed in a square', () => {
    expect(fence([1, 2, 3, 4].map((x) => cellOf(x, 1)))).toBe(10);
    expect(fence([cellOf(1, 1), cellOf(2, 1), cellOf(1, 2), cellOf(2, 2)])).toBe(8);
  });
  it('paints only cells on the meadow', () => {
    for (const [x, y] of [
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
      [1, 2],
      [2, 2],
    ])
      expect(inGrid(x, y)).toBe(true);
  });
  it('shows four squares, never the six a level 3 friend asks for', () => {
    for (let seed = 1; seed <= 10; seed++)
      for (const t of makeTasks(planFor(3), new Rng(seed), 3))
        expect(t.kind === 'pen' && t.request.squares).toBe(6);
  });
});
