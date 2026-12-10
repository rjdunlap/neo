import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { CARDS, homeOf, kindsOf, makeRound, sections } from './logic';
import { spinnerFair } from './index';

describe("level 3's lesson (docs/definitions/pet-lessons.md)", () => {
  it('opens levels 2, 3 and 4', () => {
    expect(spinnerFair.lessons).toEqual([2, 3, 4]);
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

describe("level 2's lesson: the tallest tower came up most", () => {
  it('has three critters on every wheel, so the pretend towers (3, 1, 1, then 4 on the second) all have a bar', () => {
    for (let seed = 1; seed <= 30; seed++)
      for (const set of makeRound(2, new Rng(seed))) expect(kindsOf(set.wheels[0])).toHaveLength(3);
  });
});

describe("level 4's lesson: sure, maybe and no way", () => {
  it('has one spinner for each card in every set, so the pet can light each in turn and place one', () => {
    for (let seed = 1; seed <= 30; seed++)
      for (const set of makeRound(4, new Rng(seed))) {
        const homes = CARDS.map((c) => homeOf(set, c));
        expect([...homes].sort()).toEqual([0, 1, 2]);
      }
  });
});
