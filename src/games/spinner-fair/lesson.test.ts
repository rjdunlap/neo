import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { makeRound, sections } from './logic';
import { spinnerFair } from './index';

describe("level 3's lesson (docs/definitions/pet-lessons.md)", () => {
  it('opens level 3 only', () => {
    expect(spinnerFair.lessons).toEqual([3]);
  });
  it('lights a section of the favourite on both spinners, bigger on the better one, in every pick', () => {
    for (let seed = 1; seed <= 30; seed++)
      for (const set of makeRound(3, new Rng(seed))) {
        const size = (i: number) => sections(set.wheels[i]).find((s) => s.kind === set.favourite)?.count ?? 0;
        expect(size(0)).toBeGreaterThan(0);
        expect(size(1)).toBeGreaterThan(0);
        expect(size(set.better!)).toBeGreaterThan(size(1 - set.better!));
      }
  });
});
