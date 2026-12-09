import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  ABXYC,
  LEVEL6_OBS,
  LEVELS,
  LOOKS6,
  RIBBONS5,
  afterLook,
  answer,
  check,
  decide,
  describeLevel,
  fitting,
  hint,
  hintStep,
  hintsToFit,
  key,
  look,
  makeRound,
  obsOf,
  openingSet,
  predict,
  rightAnswer,
  start,
  whyNot,
  type Card,
  type Obs,
  type State,
} from './logic';
import { hintLine3, playLines } from './voice';

const r = (s: string): Card[] => s.split('') as Card[];
const histogram = (obs: Obs): number[] => {
  const h = [0, 0, 0, 0, 0];
  for (const rb of RIBBONS5) h[hintsToFit(rb, obs)]++;
  return h;
};

describe('level 6: no look can decide, the model', () => {
  it('opens level 6 to grown-ups only, with nothing hidden and no crossing', () => {
    expect(LEVELS).toEqual({ school: { min: 1, max: 2 }, grownup: { min: 1, max: 6 } });
    expect(describeLevel(6)).toBe('Two rocks that never meet: say when no look can tell');
    for (const d of ['A', 'B', 'C'] as const) {
      expect(LEVEL6_OBS.contacts[d]).toBeDefined();
      expect(LEVEL6_OBS.pale?.[d]).toBeDefined();
    }
    expect(LEVEL6_OBS.cross).toBeUndefined();
  });

  it('accepts exactly the two rock-swapped stories', () => {
    expect(fitting(LEVEL6_OBS).map(key)).toEqual(['ABXYC', 'ABYXC']);
  });

  it('gives the two fitting stories the exact same stack and contacts, differing only in later', () => {
    const a = predict(r('ABXYC'));
    const b = predict(r('ABYXC'));
    expect(a.stack).toEqual(b.stack);
    expect(a.contact).toEqual(b.contact);
    expect(a.cuts).toBe(b.cuts);
    expect(a.pale).toEqual(b.pale);
    expect(a.paleCuts).toBe(b.paleCuts);
    expect(a.later).not.toBe(b.later);
  });

  it('gives every wrong ribbon a reason in the fixed order: 100 stack, 14 cut, 4 cover, 0 cross', () => {
    const wrong = RIBBONS5.filter((rb) => whyNot(rb, LEVEL6_OBS));
    expect(wrong).toHaveLength(118);
    const rules = wrong.map((rb) => whyNot(rb, LEVEL6_OBS)!.rule);
    const n = (k: string) => rules.filter((x) => x === k).length;
    expect([n('stack'), n('cut'), n('cover'), n('cross')]).toEqual([100, 14, 4, 0]);
  });

  it('closes the hint walk in at most four hints with [2, 17, 46, 43, 12] and 46 openings', () => {
    expect(histogram(LEVEL6_OBS)).toEqual([2, 17, 46, 43, 12]);
    const set = openingSet(6);
    expect(set).toHaveLength(46);
    for (const rb of set) expect(hintsToFit(rb, LEVEL6_OBS)).toBe(2);
    expect(hintStep(r('BAYXC'), LEVEL6_OBS)!.target).toEqual(ABXYC);
  });

  it('leaves both stories after every look in LOOKS6, without look-cross or look-sand', () => {
    expect(LOOKS6).not.toContain('look-cross');
    expect(LOOKS6).not.toContain('look-sand');
    for (const l of LOOKS6) {
      expect(fitting(afterLook(LEVEL6_OBS, l, 'cut')).map(key)).toEqual(['ABXYC', 'ABYXC']);
      expect(fitting(afterLook(LEVEL6_OBS, l, 'covers')).map(key)).toEqual(['ABXYC', 'ABYXC']);
    }
  });

  it('draws both sides across seeds and always opens in the 46-ribbon set', () => {
    const set = new Set(openingSet(6).map(key));
    const sides = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) {
      const round = makeRound(6, new Rng(seed));
      expect(round.level).toBe(6);
      expect(round.cross).toBeUndefined();
      expect(round.hidden).toBeUndefined();
      expect(set.has(key(round.opening))).toBe(true);
      expect([...round.looks].sort()).toEqual([...LOOKS6].sort());
      expect(Object.values(round.colour)).not.toContain(round.paleColour);
      sides.add(round.side);
    }
    expect(sides).toEqual(new Set(['left', 'right']));
  });
});

describe('level 6: the steps and accounting', () => {
  const at6 = (opening = 'ABXYC'): State => start({ ...makeRound(6, new Rng(7)), opening: r(opening) });

  it('runs order, sure, decide, done cleanly with zero misses and zero hints', () => {
    let s = at6();
    expect(s.record).toBe('seen');
    expect(rightAnswer(s)).toBe('unsure');
    let res = check(s);
    expect(res.events[0]).toEqual({ kind: 'fit', last: false });
    s = res.state;
    expect(s.step).toBe('sure');
    res = answer(s, 'unsure');
    expect(res.events[0]).toEqual({ kind: 'sure-right' });
    s = res.state;
    expect(s.step).toBe('decide');
    res = decide(s, 'none');
    expect(res.events[0]).toEqual({ kind: 'decide-none' });
    expect(res.state.step).toBe('done');
    expect([res.state.misses, res.state.hints]).toEqual([0, 0]);
  });

  it('runs order, sure, decide, look, decide, done with free looks and ignores repeated look cards', () => {
    let s = answer(check(at6()).state, 'unsure').state;
    expect(s.step).toBe('decide');
    for (const id of LOOKS6) {
      let res = decide(s, 'look');
      expect(res.events[0]).toEqual({ kind: 'decide-look' });
      s = res.state;
      expect(s.step).toBe('look');
      res = look(s, id);
      expect(res.events[0]).toEqual({ kind: 'look-same', look: id });
      s = res.state;
      expect(s.step).toBe('decide');
      expect(s.misses).toBe(0);
    }
    // After all three looks are committed, One more look is ignored.
    expect(decide(s, 'look')).toEqual({ state: s, events: [{ kind: 'ignored' }] });
    // Re-entering look via direct call ignores an already-committed card.
    expect(look({ ...s, step: 'look' }, 'look-gap').events[0]).toEqual({ kind: 'ignored' });
    const doneRes = decide(s, 'none');
    expect(doneRes.state.step).toBe('done');
    expect([doneRes.state.misses, doneRes.state.hints]).toEqual([0, 0]);
  });

  it('counts a wrong Yes once, swaps to the other story and swaps back free', () => {
    let s = check(at6('ABXYC')).state;
    let res = answer(s, 'yes');
    expect(res.state.misses).toBe(1);
    expect(key(res.state.ribbon)).toBe('ABYXC');
    expect(res.state.step).toBe('sure');
    res = answer(res.state, 'yes');
    expect(res.state.misses).toBe(1);
    expect(key(res.state.ribbon)).toBe('ABXYC');
    expect(res.events[0]).toMatchObject({ kind: 'sure-wrong', counted: false });
  });

  it('counts hint at decide once per press that changes something, and returns from look to decide', () => {
    let s = answer(check(at6()).state, 'unsure').state;
    let res = hint(s);
    expect(res.events[0]).toEqual({ kind: 'hint', step: null, counted: true });
    expect(res.state.glowed).toBe(true);
    expect(res.state.hints).toBe(1);
    // Repeat at decide changes nothing.
    res = hint(res.state);
    expect(res.events[0]).toEqual({ kind: 'hint', step: null, counted: false });
    expect(res.state.hints).toBe(1);
    // From look, hint returns to decide and glows.
    s = decide(res.state, 'look').state;
    expect(s.step).toBe('look');
    res = hint(s);
    expect(res.state.step).toBe('decide');
    expect(res.state.glowed).toBe(true);
    expect(res.events[0]).toEqual({ kind: 'hint', step: null, counted: true });
    expect(res.state.hints).toBe(2);
  });

  it('never names a rock order in hintLine3(…, null) or a crossing in playLines(r, { apart: true })', () => {
    for (const rb of RIBBONS5) {
      const step = hintStep(rb, obsOf(at6()));
      if (step) expect(hintLine3(step, null)).not.toMatch(/hint\.(later|earlier)/);
      for (const id of playLines(rb, { apart: true })) expect(id).not.toMatch(/\.cross\./);
    }
  });
});
