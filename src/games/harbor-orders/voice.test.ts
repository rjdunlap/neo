import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  arrangement,
  emptyPlan,
  fallback,
  fewest,
  generate,
  nextHint,
  send,
  type Hint,
  type Send,
} from './logic';
import { VOICE } from './voice';
import clips from '../../content/voice-clips.json';

describe('Harbor Orders voice', () => {
  it('names every supported kind of fault or hint, plus the fewer-mornings question', () => {
    const outcomes: Record<Hint['kind'] | Exclude<Send['kind'], 'ready'> | 'fewer', true> = {
      short: true,
      fewer: true,
      spare: true,
      add: true,
      remove: true,
      send: true,
      row: true,
    };
    for (const kind of Object.keys(outcomes)) expect(VOICE).toHaveProperty([`harbor-orders.${kind}`]);
  });

  it('has a line for every result and hint a level 5 board can give', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { order, solution } = generate(5, new Rng(seed));
      const empty = emptyPlan(2, 3);
      const full = solution.plans[0].map((counts) => arrangement(counts, 3));
      for (const kind of [send(order, solution, empty).kind, nextHint(order, solution, empty).kind]) {
        if (kind !== 'ready') expect(VOICE).toHaveProperty([`harbor-orders.${kind}`]);
      }
      expect(send(order, solution, full).kind).toBe('ready');
      expect(VOICE).toHaveProperty(['harbor-orders.done']);
    }
  });

  it('has a line for every result and hint a level 6 board can give', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { order, solution } = generate(6, new Rng(seed));
      const plans = [emptyPlan(3, 1), emptyPlan(3, solution.mornings), emptyPlan(3, solution.mornings + 1)];
      for (const plan of plans)
        for (const kind of [send(order, solution, plan).kind, nextHint(order, solution, plan).kind]) {
          if (kind !== 'ready') expect(VOICE).toHaveProperty([`harbor-orders.${kind}`]);
        }
      const best = solution.plans[0].map((counts) => arrangement(counts, solution.mornings, true));
      expect(send(order, solution, best).kind).toBe('ready');
      const spare = best.map((row) => [...row, 0]);
      expect(send(order, solution, spare).kind).toBe('spare');
    }
  });

  it('has a line for every result and hint a level 7 board can give, including the Wheel row', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { order, solution } = generate(7, new Rng(seed));
      const plans = [emptyPlan(4, 1), emptyPlan(4, solution.mornings), emptyPlan(4, solution.mornings + 1)];
      for (const plan of plans)
        for (const kind of [send(order, solution, plan).kind, nextHint(order, solution, plan).kind]) {
          if (kind !== 'ready') expect(VOICE).toHaveProperty([`harbor-orders.${kind}`]);
        }
      const best = solution.plans[0].map((counts) => arrangement(counts, solution.mornings));
      expect(send(order, solution, best).kind).toBe('ready');
      const spare = best.map((row) => [...row, 0]);
      expect(send(order, solution, spare).kind).toBe('spare');
    }
    // A hint on the Wheel's row (row 3) speaks harbor-orders.row directly without a Wheel clip.
    const fb = fallback(7);
    const sol = fewest(fb)!;
    const plan = sol.plans[0].map((counts, row) => (row === 3 ? [null, null, null] : arrangement(counts, 3)));
    const hint = nextHint(fb, sol, plan);
    expect(hint).toEqual({ kind: 'row', row: 3, counts: [3, 0] });
    expect(VOICE).toHaveProperty(['harbor-orders.row']);
  });

  it.each(Object.keys(VOICE))('precaches the recorded wording for %s', (id) => {
    for (const line of VOICE[id as keyof typeof VOICE])
      expect((clips.clips as Record<string, string>)[line]).toMatch(/^[a-f0-9]+$/);
  });
});
