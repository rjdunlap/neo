import { describe, expect, it } from 'vitest';
import { GAMES } from '../games/registry';
import { FLAT_PICTURES, STAND_LIFT, standFor } from './stands';

describe('stands for flat game pictures', () => {
  it('names only games that exist', () => {
    const ids = new Set(GAMES.map((g) => g.id));
    expect([...FLAT_PICTURES].filter((id) => !ids.has(id))).toEqual([]);
  });

  it('stands an upright picture on an easel and a wide one on posts, both lifting it the same height', () => {
    for (const [w, h] of [
      [120, 140],
      [160, 90],
    ]) {
      const s = standFor(w, h);
      expect(s.lift).toBe(STAND_LIFT);
      // Nothing of the stand reaches below the ground line.
      const b = s.back.getLocalBounds();
      expect(b.y + b.height).toBeLessThanOrEqual(4);
    }
  });
});
