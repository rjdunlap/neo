import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  ABXYC,
  CROSSES,
  LEVEL3_OBS,
  LEVELS,
  LOOKS3,
  RIBBONS5,
  answer,
  check,
  crossObs,
  fitting,
  hint,
  hintStep,
  hintsToFit,
  informative,
  key,
  look,
  makeRound,
  openingSet,
  predict,
  start,
  whyNot,
  type Card,
  type Cross,
  type Obs,
  type State,
} from './logic';

const r = (s: string): Card[] => s.split('') as Card[];
const STATES3: [string, Obs][] = [
  ['sand', LEVEL3_OBS],
  ['pale cuts dark', crossObs('pale-cuts-dark')],
  ['dark cuts pale', crossObs('dark-cuts-pale')],
];
const histogram = (obs: Obs): number[] => {
  const h = [0, 0, 0, 0, 0];
  for (const rb of RIBBONS5) h[hintsToFit(rb, obs)]++;
  return h;
};

describe('level 3: two rocks, the model', () => {
  it('has 120 distinct five-card ribbons, ABXYC first; grown-ups reach level 4, school stays at 2', () => {
    expect(new Set(RIBBONS5.map(key)).size).toBe(120);
    expect(key(RIBBONS5[0])).toBe('ABXYC');
    expect(LEVELS.grownup).toEqual({ min: 1, max: 4 });
    expect(LEVELS.school).toEqual({ min: 1, max: 2 });
  });

  it('predicts the stack, each rock contact and which rock cuts the other, edge previews included', () => {
    for (const rb of RIBBONS5) {
      const p = predict(rb);
      expect(p.stack).toEqual(rb.filter((c) => c !== 'X' && c !== 'Y'));
      for (const d of ['A', 'B', 'C'] as const) {
        expect(p.contact[d]).toBe(rb.indexOf(d) < rb.indexOf('X') ? 'cut' : 'covers');
        expect(p.pale![d]).toBe(rb.indexOf(d) < rb.indexOf('Y') ? 'cut' : 'covers');
      }
      expect(p.later).toBe(rb.indexOf('Y') > rb.indexOf('X') ? 'Y' : 'X');
    }
    // Both rocks first: two lumps, the later cuts the earlier.
    expect(predict(r('XYABC'))).toMatchObject({ cuts: 0, paleCuts: 0, later: 'Y' });
    // One first, the other last: the last cuts all three layers and the first rock.
    expect(predict(r('YABCX'))).toMatchObject({ cuts: 3, paleCuts: 0, later: 'X' });
    // Both last: both reach the top.
    expect(predict(r('ABCYX'))).toMatchObject({ cuts: 3, paleCuts: 3, later: 'X' });
  });

  it('accepts exactly the histories in the definition table', () => {
    expect(fitting(LEVEL3_OBS).map(key)).toEqual(['ABXYC', 'ABYXC']);
    expect(fitting(crossObs('pale-cuts-dark')).map(key)).toEqual(['ABXYC']);
    expect(fitting(crossObs('dark-cuts-pale')).map(key)).toEqual(['ABYXC']);
  });

  it('gives every wrong ribbon a reason in the fixed order: 100 stack, 14 cut, 4 cover, 1 crossing with the sand off', () => {
    for (const [, obs] of STATES3) {
      const wrong = RIBBONS5.filter((rb) => whyNot(rb, obs));
      expect(wrong.length).toBe(120 - fitting(obs).length);
      const rules = wrong.map((rb) => whyNot(rb, obs)!.rule);
      const n = (k: string) => rules.filter((x) => x === k).length;
      expect([n('stack'), n('cut'), n('cover'), n('cross')]).toEqual(
        obs.cross ? [100, 14, 4, 1] : [100, 14, 4, 0],
      );
    }
    // The dark rock's cuts come before the pale rock's; covers after every cut; the crossing last.
    expect(whyNot(r('AXBYC'), LEVEL3_OBS)).toMatchObject({ rule: 'cut', layer: 'B', rock: 'X' });
    expect(whyNot(r('AYBXC'), LEVEL3_OBS)).toMatchObject({ rule: 'cut', layer: 'B', rock: 'Y' });
    expect(whyNot(r('YABXC'), LEVEL3_OBS)).toMatchObject({ rule: 'cut', layer: 'A', rock: 'Y', first: true });
    expect(whyNot(r('ABXCY'), LEVEL3_OBS)).toMatchObject({
      rule: 'cover',
      layer: 'C',
      rock: 'Y',
      last: true,
    });
    expect(whyNot(r('ABYXC'), crossObs('pale-cuts-dark'))).toEqual({ rule: 'cross', later: 'Y' });
    expect(whyNot(r('ABXYC'), crossObs('dark-cuts-pale'))).toEqual({ rule: 'cross', later: 'X' });
  });

  it('only the crossing look is informative, and each of its outcomes leaves one story', () => {
    expect(LOOKS3.filter((l) => informative(LEVEL3_OBS, l))).toEqual(['look-cross']);
    for (const c of CROSSES) expect(fitting(crossObs(c))).toHaveLength(1);
  });

  it('the hint walk closes in at most four hints, with the definition counts', () => {
    expect(histogram(LEVEL3_OBS)).toEqual([2, 17, 46, 43, 12]);
    for (const c of CROSSES) expect(histogram(crossObs(c))).toEqual([1, 10, 35, 50, 24]);
    // Ties go to ABXYC before the look.
    expect(hintStep(r('BAYXC'), LEVEL3_OBS)!.target).toEqual(ABXYC);
  });

  it('draws a fair seeded round: the opening in the 46, both truths, both sides, a pale colour no layer has', () => {
    expect(openingSet(3)).toHaveLength(46);
    const set = new Set(openingSet(3).map(key));
    const crosses = new Set<Cross>();
    const sides = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) {
      const round = makeRound(3, new Rng(seed));
      expect(round.level).toBe(3);
      expect(set.has(key(round.opening))).toBe(true);
      expect([...round.looks].sort()).toEqual([...LOOKS3].sort());
      expect(Object.values(round.colour)).not.toContain(round.paleColour);
      expect(round.paleColour).toBeGreaterThanOrEqual(0);
      crosses.add(round.cross!);
      sides.add(round.side);
    }
    expect(crosses.size).toBe(2);
    expect(sides.size).toBe(2);
  });
});

describe('level 3: the steps', () => {
  const at3 = (opening: string, cross: Cross): State =>
    start({ ...makeRound(3, new Rng(5)), opening: r(opening), cross });

  it('a fitting story, Not enough to tell, the crossing look, then the one story closes the case', () => {
    let s = at3('ABXYC', 'dark-cuts-pale');
    let res = check(s);
    expect(res.events[0]).toEqual({ kind: 'fit', last: false });
    s = res.state;
    s = answer(s, 'unsure').state;
    expect(s.step).toBe('look');
    res = look(s, 'look-low');
    expect(res.events[0]).toMatchObject({ kind: 'look-wrong', counted: true });
    s = res.state;
    res = look(s, 'look-cross');
    expect(res.events[0]).toEqual({ kind: 'look-cross', cross: 'dark-cuts-pale', stillFits: false });
    s = res.state;
    expect(s.step).toBe('again');
    res = check(s);
    expect(res.events[0]).toMatchObject({ kind: 'wrong', reason: { rule: 'cross', later: 'X' } });
    s = hint(res.state).state;
    expect(s.ribbon).toEqual(r('ABYXC'));
    res = check(s);
    expect(res.events[0]).toEqual({ kind: 'fit', last: true });
    expect([res.state.misses, res.state.hints]).toEqual([2, 1]);
  });

  it('a wrong Yes swaps to the other story that fits (one miss); a second swaps back, free', () => {
    let s = check(at3('ABXYC', 'pale-cuts-dark')).state;
    let res = answer(s, 'yes');
    expect(res.state.ribbon).toEqual(r('ABYXC'));
    expect(res.state.misses).toBe(1);
    s = res.state;
    res = answer(s, 'yes');
    expect(res.state.ribbon).toEqual(r('ABXYC'));
    expect(res.state.misses).toBe(1);
  });
});
