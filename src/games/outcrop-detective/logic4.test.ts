import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  CROSSES,
  LEVEL4_DARK_LAST,
  LEVEL4_PALE_LAST,
  LEVELS,
  RIBBONS5,
  answer,
  brokenNeighbour,
  check,
  describeLevel,
  fitting,
  hintsToFit,
  key,
  level4Obs,
  makeRound,
  obsOf,
  openingSet,
  rightAnswer,
  start,
  whyNot,
  type Card,
  type Cross,
  type Obs,
  type State,
} from './logic';

const r = (s: string): Card[] => s.split('') as Card[];
const STATES4: [Cross, Obs][] = [
  ['pale-cuts-dark', LEVEL4_PALE_LAST],
  ['dark-cuts-pale', LEVEL4_DARK_LAST],
];
const histogram = (obs: Obs): number[] => {
  const h = [0, 0, 0, 0, 0];
  for (const rb of RIBBONS5) h[hintsToFit(rb, obs)]++;
  return h;
};

describe('level 4: nothing to change, the model', () => {
  it('opens levels 4–5 to grown-up only and uses level4Obs without setting cross on obs', () => {
    expect(LEVELS).toEqual({ school: { min: 1, max: 2 }, grownup: { min: 1, max: 5 } });
    expect(describeLevel(4)).toBe(
      'Sand on the cliff, one story fits: say when a hidden place changes nothing',
    );
    expect(level4Obs('pale-cuts-dark')).toEqual(LEVEL4_PALE_LAST);
    expect(level4Obs('dark-cuts-pale')).toEqual(LEVEL4_DARK_LAST);
    expect(LEVEL4_PALE_LAST.cross).toBeUndefined();
    expect(LEVEL4_DARK_LAST.cross).toBeUndefined();
  });

  it('accepts exactly one ribbon in each level-4 observation state', () => {
    expect(fitting(LEVEL4_PALE_LAST).map(key)).toEqual(['ABXCY']);
    expect(fitting(LEVEL4_DARK_LAST).map(key)).toEqual(['ABYCX']);
  });

  it('gives every wrong ribbon a reason: 100 stack, 17 cut (including layer C), 2 cover, 0 cross', () => {
    for (const [, obs] of STATES4) {
      const wrong = RIBBONS5.filter((rb) => whyNot(rb, obs));
      expect(wrong).toHaveLength(119);
      const rules = wrong.map((rb) => whyNot(rb, obs)!.rule);
      const n = (k: string) => rules.filter((x) => x === k).length;
      expect([n('stack'), n('cut'), n('cover'), n('cross')]).toEqual([100, 17, 2, 0]);
    }
    expect(whyNot(r('ABYCX'), LEVEL4_PALE_LAST)).toEqual({
      rule: 'cut',
      layer: 'C',
      first: false,
      last: false,
      rock: 'Y',
    });
    expect(whyNot(r('ABXCY'), LEVEL4_DARK_LAST)).toEqual({
      rule: 'cut',
      layer: 'C',
      first: false,
      last: false,
      rock: 'X',
    });
    expect(whyNot(r('ABCXY'), LEVEL4_PALE_LAST)).toEqual({
      rule: 'cover',
      layer: 'C',
      last: false,
      rock: 'X',
    });
  });

  it('closes the hint walk in at most 4 hints with [1, 10, 35, 50, 24] and 35 openings', () => {
    for (const [cross, obs] of STATES4) {
      expect(histogram(obs)).toEqual([1, 10, 35, 50, 24]);
      const set = openingSet(4, cross);
      expect(set).toHaveLength(35);
      for (const rb of set) expect(hintsToFit(rb, obs)).toBe(2);
    }
  });

  it('draws a fair seeded level-4 round from openingSet(4, cross) across both crosses', () => {
    const crosses = new Set<Cross>();
    const sides = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) {
      const round = makeRound(4, new Rng(seed));
      expect(round.level).toBe(4);
      const valid = new Set(openingSet(4, round.cross!).map(key));
      expect(valid.has(key(round.opening))).toBe(true);
      expect(Object.values(round.colour)).not.toContain(round.paleColour);
      crosses.add(round.cross!);
      sides.add(round.side);
    }
    expect(crosses).toEqual(new Set(CROSSES));
    expect(sides.size).toBe(2);
  });
});

describe('level 4: the steps', () => {
  const at4 = (opening: string, cross: Cross): State =>
    start({ ...makeRound(4, new Rng(9)), opening: r(opening), cross });

  it('answers Yes directly to done even with sand on the cliff', () => {
    let s = at4('ABXCY', 'pale-cuts-dark');
    expect(s.record).toBe('sand');
    expect(rightAnswer(s)).toBe('yes');
    const chk = check(s);
    expect(chk.events[0]).toEqual({ kind: 'fit', last: false });
    s = chk.state;
    expect(s.step).toBe('sure');
    const ans = answer(s, 'yes');
    expect(ans.events[0]).toEqual({ kind: 'sure-right' });
    expect(ans.state.step).toBe('done');
    expect(ans.state.misses).toBe(0);
  });

  it('counts a wrong Not enough to tell once, keeps step sure and ribbon intact, and shows the swapped-rocks broken C cut', () => {
    for (const cross of CROSSES) {
      const fit = cross === 'pale-cuts-dark' ? 'ABXCY' : 'ABYCX';
      const swapped = cross === 'pale-cuts-dark' ? 'ABYCX' : 'ABXCY';
      let s = check(at4(fit, cross)).state;
      expect(brokenNeighbour(obsOf(s), 4)).toEqual(r(swapped));
      const first = answer(s, 'unsure');
      expect(first.state.step).toBe('sure');
      expect(first.state.misses).toBe(1);
      expect(key(first.state.ribbon)).toBe(fit);
      expect(first.events[0]).toEqual({ kind: 'sure-wrong', counted: true, other: r(swapped) });
      const shown = first.events[0].kind === 'sure-wrong' ? first.events[0].other! : [];
      expect(whyNot(shown, obsOf(first.state))).toEqual({
        rule: 'cut',
        layer: 'C',
        first: false,
        last: false,
        rock: cross === 'pale-cuts-dark' ? 'Y' : 'X',
      });
      // Re-answering Not enough to tell is free.
      const second = answer(first.state, 'unsure');
      expect(second.state.misses).toBe(1);
      expect(second.events[0]).toEqual({ kind: 'sure-wrong', counted: false, other: r(swapped) });
      // Answering Yes closes directly.
      expect(answer(second.state, 'yes').state.step).toBe('done');
    }
  });
});
