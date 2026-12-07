import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { describeLevel, LEVELS } from './logic';
import {
  biggest,
  difference,
  differencePad,
  METRIC,
  misread,
  mixedTasks,
  numeral,
  slips,
  smallest,
  written,
} from './mixed-logic';

describe('Measuring Post level 5, mixed units', () => {
  const rounds = Array.from({ length: 400 }, (_, seed) => mixedTasks(new Rng(seed)));
  const tasks = rounds.flat();

  it('is the grown-up band, with a name', () => {
    expect(LEVELS.grownup).toEqual({ min: 5, max: 6 });
    expect(describeLevel(5)).toBe('Mixed units: the biggest, and by how much');
    expect(describeLevel(4)).toMatch(/How many little ones/);
  });

  it('brings one task of each kind a round', () => {
    for (const r of rounds) expect(r.map((t) => t.attribute).sort()).toEqual(['capacity', 'length', 'mass']);
  });

  it('labels each thing in a real unit, mixing the two, with at most two decimal places', () => {
    for (const t of tasks) {
      const m = METRIC[t.attribute];
      const big = t.things.filter((x) => x.inBig).length;
      expect(big).toBeGreaterThanOrEqual(1);
      expect(big).toBeLessThanOrEqual(2);
      for (const x of t.things) {
        expect(x.amount % m.step).toBe(0);
        expect(x.amount).toBeGreaterThanOrEqual(m.min);
        expect(x.amount).toBeLessThanOrEqual(m.max);
        const n = numeral(t.attribute, x);
        expect(Number(n) * (x.inBig ? m.per : 1)).toBeCloseTo(x.amount, 6);
        expect(n.split('.')[1]?.length ?? 0).toBeLessThanOrEqual(2);
        if (x.inBig) expect(x.amount).toBeGreaterThanOrEqual(m.per / 10);
      }
    }
    const t = { attribute: 'mass' as const, things: [{ amount: 1200, inBig: true }], options: [] };
    expect(written('mass', t.things[0])).toBe('1.2 kg');
    expect(misread('mass', t.things[0])).toBe(1002);
  });

  it('has one clear biggest and smallest, never the biggest numeral', () => {
    for (const t of tasks) {
      const sorted = t.things.map((x) => x.amount).sort((a, b) => a - b);
      expect(sorted[1]).toBeGreaterThanOrEqual(sorted[0] * 1.15);
      expect(sorted[2]).toBeGreaterThanOrEqual(sorted[1] * 1.15);
      const numerals = t.things.map((x) => Number(numeral(t.attribute, x)));
      expect(numerals.indexOf(Math.max(...numerals))).not.toBe(biggest(t));
      expect(biggest(t)).not.toBe(smallest(t));
    }
  });

  it('offers the difference and two wrong amounts, the slips first', () => {
    let slipped = 0;
    for (const t of tasks) {
      expect(t.options).toHaveLength(3);
      expect(new Set(t.options).size).toBe(3);
      for (const o of t.options) {
        expect(Number.isInteger(o)).toBe(true);
        expect(o).toBeGreaterThan(0);
      }
      expect(t.options[differencePad(t)]).toBe(difference(t));
      const s = slips(t).filter((x) => x !== difference(t));
      if (s.length && t.options.includes(s[0])) slipped++;
    }
    // Nearly every task offers a real slip, not only a near miss.
    expect(slipped / tasks.length).toBeGreaterThan(0.9);
  });

  it('is the same for the same seed', () => {
    expect(mixedTasks(new Rng(9))).toEqual(mixedTasks(new Rng(9)));
  });
});
