import { describe, expect, it } from 'vitest';
import { drawnRows, FIELDS } from './logic';
import { meadowPens } from './index';

describe("level 2's lesson (docs/definitions/pet-lessons.md)", () => {
  it('opens level 2 only', () => {
    expect(meadowPens.lessons).toEqual([2]);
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
