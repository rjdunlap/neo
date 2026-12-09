import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { ALL_CARRIERS, ALL_UNITS, planFor, roundFor, travels, unitFor, type Carrier } from './logic';
import { MAPS, pathBetween } from './plan';
import { VOICE } from './voice';
import {
  decides,
  helpersOn,
  resultFor,
  resultOf,
  TEST_CARDS,
  WHY_CASES,
  WHY_PATHS,
  WhyState,
  type Mark,
  type TestCard,
  type WhyTarget,
} from './why';

const MARKS: Mark[] = ['breeze', 'fur', 'stream', 'both'];
const inTest = (i: number) => {
  const s = new WhyState(WHY_CASES[i]);
  s.mark('both');
  return s;
};
const other = (s: WhyState) => s.pair.find((h) => unitFor(h) !== s.whyCase.truth)!;
const truthHelper = (s: WhyState) => s.pair.find((h) => unitFor(h) === s.whyCase.truth)!;

/** Every sequence of up to `n` tests (with repeats). */
function sequences(n: number): TestCard[][] {
  const out: TestCard[][] = [[]];
  let layer: TestCard[][] = [[]];
  for (let k = 0; k < n; k++) {
    layer = layer.flatMap((s) => TEST_CARDS.map((c) => [...s, c]));
    out.push(...layer);
  }
  return out;
}

describe('the cases (rule test 1)', () => {
  it('each case path exists on its board with exactly those two helpers', () => {
    for (const p of WHY_PATHS) {
      const m = pathBetween(p.board, 'hill', p.to);
      expect(m, `${p.board} ${p.to}`).toBeDefined();
      expect([...m!.helpers].sort()).toEqual([...p.pair].sort());
      expect(MAPS[p.board]).toContain(m);
    }
  });
  it('six cases, every truth travels with exactly one helper of its path', () => {
    expect(WHY_CASES).toHaveLength(6);
    for (const c of WHY_CASES) expect(c.path.pair.filter((h) => travels(c.truth, h))).toHaveLength(1);
    // Level 5's table is unchanged: nine answers, one helper per seed.
    for (const u of ALL_UNITS) expect(ALL_CARRIERS.filter((h) => travels(u, h))).toHaveLength(1);
  });
});

describe('the evidence (rule tests 2 and 3)', () => {
  it('together always gets there, none always stays, the two singles disagree', () => {
    for (const c of WHY_CASES) {
      expect(resultOf(c, 'together')).toBe('got');
      expect(resultOf(c, 'none')).toBe('stayed');
      expect(resultOf(c, 'onlyA')).not.toBe(resultOf(c, 'onlyB'));
      expect(TEST_CARDS.filter((t) => decides(c.path.pair, t))).toEqual(['onlyA', 'onlyB']);
      expect(helpersOn(c.path.pair, 'none')).toEqual([]);
    }
  });
  it('stillFits is exactly the consistent explanations for every sequence of tests', () => {
    for (const [i, c] of WHY_CASES.entries())
      for (const seq of sequences(4)) {
        const s = inTest(i);
        for (const t of seq) s.runTest(t);
        const consistent = c.path.pair.filter((h) =>
          seq.every((t) => resultFor(unitFor(h), c.path.pair, t) === resultOf(c, t)),
        );
        const fits = s.stillFits();
        expect(fits).toEqual(consistent);
        expect(fits.length).toBeGreaterThan(0);
        expect(fits).toContain(truthHelper(s));
        expect(fits.length === 1).toBe(seq.includes('onlyA') || seq.includes('onlyB'));
        expect(new Set(s.record).size).toBe(s.record.length);
      }
  });
});

describe('marking (rule tests 4 and 5)', () => {
  it('in first, Both moves on and helpers stay, nothing counts, tests are ignored', () => {
    for (let i = 0; i < 6; i++) {
      const s = new WhyState(WHY_CASES[i]);
      expect(s.runTest('onlyA')).toEqual({ kind: 'first' });
      expect(s.record).toEqual([]);
      for (const h of s.pair) expect(s.mark(h)).toEqual({ kind: 'might' });
      expect(s.step).toBe('first');
      expect(s.mark('both')).toEqual({ kind: 'right' });
      expect(s.step).toBe('test');
      expect([s.misses, s.hints]).toEqual([0, 0]);
    }
  });
  it('before a deciding test every mark is free; after one the truth finishes and the rest miss once', () => {
    for (let i = 0; i < 6; i++) {
      const s = inTest(i);
      for (const t of ['together', 'none'] as const) {
        s.runTest(t);
        for (const m of MARKS) expect(['might', 'still']).toContain(s.mark(m).kind);
      }
      expect(s.mark('both')).toEqual({ kind: 'still', last: 'none' });
      expect(s.misses).toBe(0);
      s.runTest('onlyB');
      const wrong = other(s);
      expect(s.mark(wrong)).toEqual({ kind: 'miss', by: 'onlyB', mark: wrong });
      expect(s.misses).toBe(1);
      expect(s.mark('both')).toMatchObject({ kind: 'miss', by: 'onlyB' });
      expect(s.misses).toBe(2);
      expect(s.mark(truthHelper(s))).toEqual({ kind: 'finish', by: 'onlyB' });
      expect(s.step).toBe('done');
      expect(s.mark('both')).toEqual({ kind: 'none' });
      expect(s.runTest('onlyA')).toEqual({ kind: 'none' });
    }
  });
});

describe('hints (rule tests 6 and 7)', () => {
  const apply = (s: WhyState, t: WhyTarget) => ('mark' in t ? s.mark(t.mark) : s.runTest(t.test));
  it('following hintAction from any reachable state finishes within three taps and never misses', () => {
    for (let i = 0; i < 6; i++)
      for (const seq of sequences(3)) {
        for (const start of ['first', 'test'] as const) {
          const s = new WhyState(WHY_CASES[i], ['none', 'onlyB', 'together', 'onlyA']);
          if (start === 'test') {
            s.mark('both');
            for (const t of seq) s.runTest(t);
          }
          let taps = 0;
          while (s.step !== 'done' && taps < 5) {
            apply(s, s.hintAction()!);
            taps++;
          }
          expect(s.step).toBe('done');
          expect(taps).toBeLessThanOrEqual(3);
          expect(s.misses).toBe(0);
        }
      }
  });
  it('the hint follows the seeded card order', () => {
    const s = new WhyState(WHY_CASES[0], ['none', 'onlyB', 'together', 'onlyA']);
    expect(s.hintAction()).toEqual({ mark: 'both' });
    s.mark('both');
    expect(s.hintAction()).toEqual({ test: 'onlyB' });
  });
  it('the second miss starts the glow and counts one hint; a requested hint then counts nothing', () => {
    const s = inTest(0);
    s.runTest('onlyA');
    s.mark(other(s));
    expect([s.glow, s.hints]).toEqual([false, 0]);
    s.mark('both');
    expect([s.glow, s.hints]).toEqual([true, 1]);
    expect(s.askHint()).toEqual({ mark: truthHelper(s) });
    expect(s.hints).toBe(1);
  });
  it('a requested hint counts at most once a round, never while a glow is up, and survives restart', () => {
    const s = inTest(3);
    expect(s.askHint()).toMatchObject({ test: expect.any(String) });
    expect(s.hints).toBe(1);
    s.glow = false;
    s.askHint();
    expect(s.hints).toBe(1);
    s.restart();
    expect([s.step, s.record, s.hints]).toEqual(['first', [], 1]);
    s.mark('both');
    s.runTest('onlyA');
    s.mark(other(s));
    s.mark('both');
    expect([s.misses, s.hints, s.glow]).toEqual([2, 1, true]);
  });
  it('two tests in a row that rule nothing out start a free glow; a deciding test clears it', () => {
    const s = inTest(1);
    s.runTest('together');
    expect(s.glow).toBe(false);
    s.runTest('together');
    expect(s.glow).toBe(true);
    expect(s.hints).toBe(0);
    expect(s.hintAction()).toEqual({ test: 'onlyA' });
    s.runTest('onlyA');
    expect(s.glow).toBe(false);
    s.runTest('none');
    s.runTest('none');
    expect(s.glow).toBe(false);
    expect(s.hints).toBe(0);
  });
});

describe('rounds (rule test 8)', () => {
  it('seeds 0–199 reach all six cases and put each card first', () => {
    const cases = new Set<number>();
    const firsts = new Set<TestCard>();
    for (let seed = 0; seed < 200; seed++) {
      const r = roundFor(new Rng(seed), 7);
      cases.add(r.why!.case);
      firsts.add(r.why!.tests[0]);
      expect([...r.why!.tests].sort()).toEqual([...TEST_CARDS].sort());
      expect(roundFor(new Rng(seed), 7)).toEqual(r);
    }
    expect(cases.size).toBe(6);
    expect(firsts.size).toBe(4);
  });
  it('level 7 leaves levels 1–6 as they were', () => {
    expect(planFor(7)).toMatchObject({ level: 7, name: 'What would tell us?' });
    for (let level = 1; level <= 6; level++) {
      expect(planFor(level).level).toBe(level);
      expect(roundFor(new Rng(11), level).why).toBeUndefined();
    }
  });
});

describe('voice (rule test 9)', () => {
  const raw = import.meta.glob<string>('./why-scene.ts', { query: '?raw', import: 'default', eager: true });
  it('every seedwhy line the scene uses exists in voice.ts', () => {
    const src = raw['./why-scene.ts'];
    const used = new Set([...src.matchAll(/'(seedwhy\.[\w.-]+)'/g)].map((m) => m[1]));
    // Lines built from a key: the three asks, the six "alone" lines and the three reveals.
    for (const c of WHY_CASES) {
      used.add(`seedwhy.ask.${c.path.pair.join('-')}`);
      for (const h of c.path.pair as readonly Carrier[])
        for (const r of ['got', 'stayed']) used.add(`seedwhy.alone.${r}.${h}`);
      used.add(`seedwhy.reveal.${c.truth}`);
    }
    expect(used.size).toBeGreaterThan(20);
    for (const id of used) expect(VOICE, id).toHaveProperty([id]);
  });
});
