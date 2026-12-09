import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  LEVELS,
  LOOKS5,
  RIBBONS5,
  answer,
  check,
  describeLevel,
  fitting,
  hint,
  hintStep,
  hintsToFit,
  key,
  level5Obs,
  look,
  makeRound,
  obsOf,
  openingSet,
  rightAnswer,
  sandLooks,
  start,
  swap,
  whyNot,
  type Card,
  type Drift,
  type LookId,
  type Obs,
  type Rock,
  type State,
} from './logic';
import { hintLine5, sureWrong5 } from './voice';

const r = (s: string): Card[] => s.split('') as Card[];
const BRUSHED: Drift[][] = [[], ['cross'], ['cap'], ['cross', 'cap']];
const fitKeys = (obs: Obs) => fitting(obs).map(key);
const histogram = (obs: Obs): number[] => {
  const h = [0, 0, 0, 0, 0];
  for (const rb of RIBBONS5) h[hintsToFit(rb, obs)]++;
  return h;
};

/** The definition's accepted-history table, per hidden rock: none, crossing off, cap off, both off. */
const ACCEPTED: Record<Rock, string[][]> = {
  X: [['ABXYC', 'ABYXC', 'ABYCX'], ['ABYXC', 'ABYCX'], ['ABXYC', 'ABYXC'], ['ABYXC']],
  Y: [['ABXYC', 'ABYXC', 'ABXCY'], ['ABXYC', 'ABXCY'], ['ABXYC', 'ABYXC'], ['ABXYC']],
};
const HISTOGRAMS: Record<Rock, number[][]> = {
  X: [
    [3, 23, 51, 31, 12],
    [2, 18, 52, 48, 0],
    [2, 17, 46, 43, 12],
    [1, 10, 35, 50, 24],
  ],
  Y: [
    [3, 24, 57, 36, 0],
    [2, 18, 52, 48, 0],
    [2, 17, 46, 43, 12],
    [1, 10, 35, 50, 24],
  ],
};
const TRUTH: Record<Rock, string> = { X: 'ABYXC', Y: 'ABXYC' };

describe('level 5: two sandy places, the model', () => {
  it('opens level 5 to grown-ups only', () => {
    expect(LEVELS).toEqual({ school: { min: 1, max: 2 }, grownup: { min: 1, max: 6 } });
    expect(describeLevel(5)).toBe('Sand hides two places: look twice before you are sure');
  });

  it('accepts exactly the definition’s stories in every brushed state, for both hidden rocks', () => {
    for (const hidden of ['X', 'Y'] as const)
      BRUSHED.forEach((b, i) => {
        expect(fitKeys(level5Obs(hidden, b)).sort(), `${hidden} ${b}`).toEqual(
          [...ACCEPTED[hidden][i]].sort(),
        );
        // Brushing order never matters.
        expect(fitKeys(level5Obs(hidden, [...b].reverse()))).toEqual(fitKeys(level5Obs(hidden, b)));
      });
  });

  it('gives every wrong ribbon a first broken rule, with the definition’s counts', () => {
    const counts = (obs: Obs) => {
      const rules = RIBBONS5.map((rb) => whyNot(rb, obs)?.rule).filter(Boolean);
      const n = (k: string) => rules.filter((x) => x === k).length;
      return [rules.length, n('stack'), n('cut'), n('cover'), n('cross')];
    };
    for (const hidden of ['X', 'Y'] as const) {
      expect(counts(level5Obs(hidden, []))).toEqual([117, 100, 14, 3, 0]);
      expect(counts(level5Obs(hidden, ['cross']))).toEqual([118, 100, 14, 3, 1]);
      expect(counts(level5Obs(hidden, ['cap']))).toEqual([118, 100, 14, 4, 0]);
      // A hidden rock cutting C is never visible at level 5.
      for (const b of BRUSHED)
        for (const rb of RIBBONS5) {
          const why = whyNot(rb, level5Obs(hidden, b));
          if (why?.rule === 'cut') expect(why.layer).not.toBe('C');
        }
    }
  });

  it('closes the hint walk in at most four hints, with the definition’s histograms and openings', () => {
    for (const hidden of ['X', 'Y'] as const) {
      BRUSHED.forEach((b, i) =>
        expect(histogram(level5Obs(hidden, b)), `${hidden} ${b}`).toEqual(HISTOGRAMS[hidden][i]),
      );
      const set = openingSet(5, hidden);
      expect(set).toHaveLength(hidden === 'X' ? 51 : 57);
    }
  });

  it('from every seeded opening, each single look leaves two stories and both leave the truth', () => {
    for (const hidden of ['X', 'Y'] as const) {
      expect(fitKeys(level5Obs(hidden, ['cross']))).toHaveLength(2);
      expect(fitKeys(level5Obs(hidden, ['cap']))).toHaveLength(2);
      expect(fitKeys(level5Obs(hidden, ['cross', 'cap']))).toEqual([TRUTH[hidden]]);
    }
  });

  it('draws both hidden rocks across seeds; the truth is always the middle story', () => {
    const seen = new Set<Rock>();
    for (let seed = 1; seed <= 80; seed++) {
      const round = makeRound(5, new Rng(seed));
      expect(round.level).toBe(5);
      const hidden = round.hidden!;
      seen.add(hidden);
      expect(round.cross).toBe(hidden === 'Y' ? 'pale-cuts-dark' : 'dark-cuts-pale');
      expect([...round.looks].sort()).toEqual([...LOOKS5].sort());
      expect(new Set(openingSet(5, hidden).map(key)).has(key(round.opening))).toBe(true);
      expect(Object.values(round.colour)).not.toContain(round.paleColour);
      const s = start(round);
      expect(fitKeys(level5Obs(hidden, ['cross', 'cap']))).toEqual([TRUTH[hidden]]);
      expect(fitKeys(obsOf(s))).toContain(TRUTH[hidden]);
    }
    expect(seen).toEqual(new Set(['X', 'Y']));
  });
});

describe('level 5: the steps', () => {
  const at5 = (hidden: Rock, opening = TRUTH[hidden]): State =>
    start({
      ...makeRound(5, new Rng(hidden === 'X' ? 3 : 4)),
      hidden,
      cross: hidden === 'Y' ? 'pale-cuts-dark' : 'dark-cuts-pale',
      opening: r(opening),
    });
  const lookAt = (s: State, id: LookId) => look(s, id);

  for (const firstLook of ['look-cross', 'look-cap'] as const)
    for (const hidden of ['X', 'Y'] as const)
      it(`runs order, sure, look, again, sure, look, again, done (${hidden} hidden, ${firstLook} first)`, () => {
        const second: LookId = firstLook === 'look-cross' ? 'look-cap' : 'look-cross';
        let s = at5(hidden);
        expect(rightAnswer(s)).toBe('unsure');
        let res = check(s);
        expect(res.events[0]).toEqual({ kind: 'fit', last: false });
        s = answer(res.state, 'unsure').state;
        expect(s.step).toBe('look');
        expect(sandLooks(s).sort()).toEqual(['look-cap', 'look-cross']);
        res = lookAt(s, firstLook);
        expect(res.events[0].kind).toBe(firstLook);
        s = res.state;
        expect(s.step).toBe('again');
        res = check(s);
        expect(res.events[0]).toEqual({ kind: 'fit', last: false, still: true });
        s = res.state;
        expect(s.step).toBe('sure');
        expect(rightAnswer(s)).toBe('unsure');
        s = answer(s, 'unsure').state;
        expect(s.step).toBe('look');
        expect(sandLooks(s)).toEqual([second]);
        // The brushed card is no longer a target.
        expect(lookAt(s, firstLook)).toEqual({ state: s, events: [{ kind: 'ignored' }] });
        s = lookAt(s, second).state;
        res = check(s);
        expect(res.events[0]).toEqual({ kind: 'fit', last: true });
        expect(res.state.step).toBe('done');
        expect(res.state.misses).toBe(0);
        expect(res.state.hints).toBe(0);
      });

  it('counts a wrong Yes once per sure step, swapping to another fitting story each time', () => {
    for (const hidden of ['X', 'Y'] as const) {
      let s = check(at5(hidden)).state;
      let res = answer(s, 'yes');
      expect(res.state.misses).toBe(1);
      expect(res.state.step).toBe('sure');
      expect(key(res.state.ribbon)).not.toBe(TRUTH[hidden]);
      expect(fitKeys(obsOf(res.state))).toContain(key(res.state.ribbon));
      res = answer(res.state, 'yes');
      expect(res.state.misses).toBe(1);
      expect(res.events[0]).toMatchObject({ kind: 'sure-wrong', counted: false });
      s = answer(res.state, 'unsure').state;
      s = look(s, 'look-cross').state;
      // Make the ribbon fit the brushed record again, then a wrong Yes counts once more at the second sure.
      while (hintStep(s.ribbon, obsOf(s))) s = hint(s).state;
      s = check(s).state;
      expect(s.step).toBe('sure');
      expect(s.sureMissed).toBe(false);
      const misses = s.misses;
      res = answer(s, 'yes');
      expect(res.state.misses).toBe(misses + 1);
      expect(res.events[0]).toMatchObject({ kind: 'sure-wrong', counted: true });
    }
  });

  it('counts look-low once per round across both look steps', () => {
    let s = answer(check(at5('X')).state, 'unsure').state;
    s = look(s, 'look-low').state;
    expect(s.misses).toBe(1);
    s = look(s, 'look-low').state;
    expect(s.misses).toBe(1);
    s = look(s, 'look-cap').state;
    s = answer(check(s).state, 'unsure').state;
    s = look(s, 'look-low').state;
    expect(s.misses).toBe(1);
  });

  it('keys wrong ribbons by the drifts brushed off', () => {
    let s = at5('X', 'BAXYC');
    s = check(s).state;
    expect(s.misses).toBe(1);
    s = check(s).state;
    expect(s.misses).toBe(1);
    s = swap(s, 0, 1);
    s = answer(check(s).state, 'unsure').state;
    s = look(s, 'look-cap').state;
    s = swap(s, 0, 1);
    s = check(s).state;
    expect(s.misses).toBe(2);
    expect(s.counted).toEqual(['none:BAXYC', 'cap:BAXYC']);
  });

  it('glows the sand cards still open at a look step', () => {
    let s = answer(check(at5('Y')).state, 'unsure').state;
    s = hint(s).state;
    expect(s.glowed).toBe(true);
    expect(s.hints).toBe(1);
  });
});

describe('level 5: hint and swap words', () => {
  it('never says C came last with the cap in place, nor the hidden rock’s C contact before the cap is off', () => {
    for (const hidden of ['X', 'Y'] as const)
      for (const b of BRUSHED) {
        const obs = level5Obs(hidden, b);
        for (const rb of RIBBONS5) {
          const step = hintStep(rb, obs);
          if (!step) continue;
          const id = hintLine5(step, hidden, b);
          if (!b.includes('cap')) {
            expect(id).not.toBe('outcrop3.hint.C');
            expect(id).not.toBe(`outcrop3.hint.${hidden}.between`);
          }
          if (!b.includes('cross')) expect(id).not.toMatch(/hint\.(later|earlier)/);
        }
      }
  });

  it('names the drift still in place after a wrong Yes', () => {
    expect(sureWrong5('X', [])).toBe('outcrop5.sure.wrong.2');
    expect(sureWrong5('Y', ['cross'])).toBe('outcrop5.sure.wrong.cap.Y');
    expect(sureWrong5('X', ['cap'])).toBe('outcrop3.sure.wrong');
  });
});
