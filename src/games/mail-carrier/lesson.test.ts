import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { makeLetters, makeStreet, parity, planFor } from './logic';
import { mailCarrier } from './index';

describe("level 11's lesson (docs/definitions/pet-lessons.md)", () => {
  it('opens level 11 only', () => {
    expect(mailCarrier.lessons).toEqual([11]);
  });
  it('walks a top side of odd numbers and a bottom side of even ones, each up by twos, for every street size', () => {
    const plan = planFor(11);
    for (const p of [plan, { ...plan, houses: 6, top: 12 }])
      for (let seed = 1; seed <= 20; seed++) {
        const street = makeStreet(p, new Rng(seed));
        const half = street.length / 2;
        const top = street.slice(0, half).map((h) => h.number),
          bottom = street.slice(half).map((h) => h.number);
        expect(top.every((n) => parity(n) === 'odd')).toBe(true);
        expect(bottom.every((n) => parity(n) === 'even')).toBe(true);
        for (const side of [top, bottom]) side.slice(1).forEach((n, i) => expect(n - side[i]).toBe(2));
        // The first letter is on the street, so the pet can count along its side to one house short.
        expect(makeLetters(p, street, new Rng(seed))[0]).toBeLessThan(street.length);
      }
  });
});
