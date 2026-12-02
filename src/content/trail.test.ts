import { describe, expect, it } from 'vitest';
import { trailLines } from './trail';

const box = { w: 150, h: 138 };
const view = { w: 768 };
const from = { x: 0, y: 700 };
const to = { x: 768, y: 1600 };
const row = (y: number, xs: number[]) => xs.map((x) => ({ x, y }));

describe('a place’s trail', () => {
  it('runs in from the left edge and out at the right one, along every row', () => {
    for (const rows of [1, 2, 3, 4]) {
      const spots = Array.from({ length: rows }, (_, r) => row(800 + r * 200, [200, 400, 600])).flat();
      const lines = trailLines(spots, box, view, from, to);
      const main = lines[0];
      expect(main[0]).toEqual(from);
      // It ends at the right edge, on the main line or on the branch.
      expect(lines.some((l) => l[l.length - 1] === to)).toBe(true);
      expect(lines.length).toBe(rows % 2 ? 1 : 2);
      // Every row has a stretch of trail just in front of its feet.
      for (let r = 0; r < rows; r++)
        expect(main.filter((p) => Math.abs(p.y - (800 + r * 200 + box.h * 0.3)) < 1).length).toBe(2);
      // It stays on the screen between the edges.
      for (const p of lines.flat()) expect(p.x >= 0 && p.x <= view.w).toBe(true);
    }
  });
});
