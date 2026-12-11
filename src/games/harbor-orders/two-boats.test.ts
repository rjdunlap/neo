import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { levelsInOrder, rangeFor, stepLevel } from '../../progress/difficulty';
import {
  LEVELS,
  RoundCredit,
  TWO_BOATS,
  arrangement,
  deliveries,
  describeLevel,
  emptyPlan,
  fewest,
  fullPlans,
  generate,
  givenMornings,
  nextHint,
  planCounts,
  planFills,
  planKey,
  send,
  sendWorking,
  shape,
  splitCounts,
  splitRowWords,
  twoBoats,
  type Counts,
  type Order,
  type Plan,
} from './logic';

/** The definition's table: each case's mornings, its one best plan (C crates, B boats, first morning before the bar), and how many fewest-morning plans fill the totals. */
const TABLE: [number, string, number][] = [
  [4, 'B|CCC B|CBB C|CCC', 2],
  [3, 'B|BB C|BB C|CC', 4],
  [3, 'B|CC B|CC C|CC', 2],
  [3, 'C|BB C|CC B|BB', 2],
  [4, 'C|CCC B|CCC B|BBB', 2],
  [3, 'C|BB B|CB C|CC', 2],
  [3, 'B|CB B|CC C|CC', 2],
  [3, 'C|CC C|BB B|BB', 3],
  [3, 'C|BB B|BB C|CB', 2],
  [4, 'C|CCC B|CCC B|CCB', 2],
  [3, 'C|CB B|BB B|CC', 2],
  [3, 'C|CC B|CC B|CB', 2],
];
const parse = (plan: string): Plan =>
  plan.split(' ').map((row) => [...row.replace('|', '')].map((c) => (c === 'C' ? 0 : 1)));
const sum = (c: Counts) => c.reduce((a, b) => a + b, 0);
/** The same board with one boat taking both orders' totals. */
const together = (order: Order): Order => ({
  rates: order.rates,
  wanted: order.wanted.map((n, g) => n + order.early!.wanted[g]),
});

describe('Harbor Orders level 6, Two boats', () => {
  it('is a grown-up level after 4 that never offers the school form', () => {
    const grownup = levelsInOrder(rangeFor(LEVELS, 'grownup'));
    expect(grownup.slice(0, 5)).toEqual([1, 2, 3, 4, 6]);
    expect(grownup).not.toContain(5);
    expect(stepLevel(4, 1, rangeFor(LEVELS, 'grownup'))).toBe(6);
    expect(stepLevel(6, -1, rangeFor(LEVELS, 'grownup'))).toBe(4);
    expect(rangeFor(LEVELS, 'school')).toEqual({ min: 5, max: 5 });
    expect(shape(6)).toEqual({ workshops: 3, goods: 2 });
    expect(givenMornings(6)).toBe(false);
    expect(describeLevel(6)).toBe(
      'Two boats: the early boat leaves after the first morning, so plan what each workshop makes first.',
    );
  });

  it.each(TABLE.map((row, i) => [i + 1, ...row] as const))(
    'case %i has one best plan in %i mornings, as the definition says',
    (i, mornings, best, totalsPlans) => {
      const order = twoBoats(i - 1);
      const solution = fewest(order)!;
      expect(solution.mornings).toBe(mornings);
      expect(fullPlans(solution)).toHaveLength(1);
      expect(solution.plans).toEqual([parse(best).map((row) => splitCounts(row))]);
      // The early boat bites: some plans fill both orders' totals in as few mornings but miss the early boat.
      const alone = fewest(together(order))!;
      expect(alone.mornings).toBe(mornings);
      const full = fullPlans(alone);
      expect(full).toHaveLength(totalsPlans);
      const missing = full.filter(
        // No first-morning arrangement of these counts fills the early boat.
        (plan) => !arrangementsOf(plan, mornings).some((p) => planFills(order, planCounts(order, p))),
      );
      expect(missing).toHaveLength(totalsPlans - 1);
      // The best plan gives some workshop a different first job from all its later ones.
      const rows = solution.plans[0];
      expect(rows.some((c) => c.slice(0, 2).some((n, g) => n === 1 && c[2 + g] === 0))).toBe(true);
      // Most-of (every workshop on its better good every morning) never fills.
      const mostOf = order.rates.map((r) => Array<number>(mornings).fill(r[0] > r[1] ? 0 : 1));
      expect(order.rates.every((r) => r[0] !== r[1])).toBe(true);
      expect(planFills(order, planCounts(order, mostOf))).toBe(false);
      // Balanced.
      expect(Math.min(...order.early!.wanted)).toBeGreaterThanOrEqual(2);
      const both = together(order).wanted;
      expect(Math.max(...both)).toBeLessThanOrEqual(3 * Math.min(...both));
    },
  );

  it('splits the delivery: the early boat takes from the first morning, the last boat the rest', () => {
    const order = twoBoats(1); // case 2: Oar 3·4, Anchor 1·3, Bell 5·4; early 6·4, last 9·12
    const best = parse('B|BB C|BB C|CC');
    expect(deliveries(order, planCounts(order, best))).toEqual({ early: [6, 4], last: [10, 14] });
    expect(planFills(order, planCounts(order, best))).toBe(true);
    // The worked example's trap: Anchor on boats from the start fills the totals but not the early boat.
    const trap = parse('B|BB B|BB C|CC');
    expect(deliveries(order, planCounts(order, trap))).toEqual({ early: [5, 4], last: [10, 17] });
    expect(planFills(order, planCounts(order, trap))).toBe(false);
    expect(send(order, fewest(order)!, trap)).toEqual({ kind: 'short', good: 0, missing: 1, boat: 'early' });
    expect(sendWorking(send(order, fewest(order)!, trap))).toBe('The early boat still needs 1 crate.');
  });

  it('counts a first-morning swap as a different plan, a later swap as the same', () => {
    const order = twoBoats(1);
    const a = parse('B|BB C|BB C|CC');
    const swappedLater: Plan = a.map((row) => [row[0], row[2], row[1]]);
    const swappedFirst = parse('B|BB B|CB C|CC');
    expect(planKey(swappedLater, 2, true)).toBe(planKey(a, 2, true));
    expect(planKey(swappedFirst, 2, true)).not.toBe(planKey(a, 2, true));
    expect(planKey(swappedFirst, 2)).toBe(planKey(a, 2));
    const credit = new RoundCredit(2, true);
    const plan = [...a.map((r) => [...r, 0])];
    const solution = fewest(order)!;
    const spare = send(order, solution, plan);
    expect(spare.kind).toBe('spare');
    expect(credit.miss(plan, spare)).toEqual({ kind: 'ask', ask: true, hint: false });
    expect(sendWorking(spare, true)).toMatch(/Could it take fewer mornings\?$/);
    expect(sendWorking(spare, true)).not.toMatch(new RegExp(`\\b${solution.mornings} mornings\\b`));
    expect(
      credit.miss(
        plan.map((row) => [row[0], row[2], row[1], row[3]]),
        spare,
      ),
    ).toEqual({ kind: 'again', ask: true, hint: false });
    expect(credit.score).toEqual({ misses: 0, hints: 0 });
    expect(
      credit.miss(
        plan.map((row) => [row[1], row[0], row[2], row[3]]),
        spare,
      ),
    ).toEqual({ kind: 'miss', ask: false, hint: false });
    expect(credit.score).toEqual({ misses: 1, hints: 0 });
    expect(
      credit.miss(
        plan.map((row) => [row[1], row[0], row[2], 1]),
        spare,
      ),
    ).toEqual({ kind: 'miss', ask: false, hint: true });
    expect(credit.score).toEqual({ misses: 2, hints: 0 });
  });

  it('names the early shortfall first, then the last boat, and puts the first job first', () => {
    const order = twoBoats(1);
    const solution = fewest(order)!;
    expect(send(order, solution, emptyPlan(3, 3))).toEqual({
      kind: 'short',
      good: 0,
      missing: 6,
      boat: 'early',
    });
    const lastShort = parse('B|BB C|BB C|BB');
    const result = send(order, solution, lastShort);
    expect(result).toMatchObject({ kind: 'short', boat: 'last' });
    expect(sendWorking(result)).toMatch(/^The last boat still needs /);
    expect(arrangement([0, 1, 2, 0], 3, true)).toEqual([1, 0, 0]);
    expect(arrangement([1, 0, 0, 3], 4, true)).toEqual([0, 1, 1, 1]);
    expect(splitRowWords(1, [1, 0, 0, 2])).toBe(
      'The Anchor: crates in the first morning, then two mornings of boats.',
    );
    expect(splitRowWords(2, [0, 1, 1, 1])).toBe(
      'The Bell: boats in the first morning, then one morning of crates and one morning of boats.',
    );
  });

  it('draws one of the twelve cases from the seed', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const { order, solution } = generate(6, new Rng(seed));
      expect(order.early).toEqual({ wanted: expect.any(Array), after: 1 });
      expect(fullPlans(solution)).toHaveLength(1);
      seen.add(JSON.stringify(order));
    }
    expect(seen.size).toBe(TWO_BOATS.length);
  });

  it('walks the hints from sampled plans to the one best plan', () => {
    const rng = new Rng(66);
    for (let trial = 0; trial < 300; trial++) {
      const order = twoBoats(trial % TWO_BOATS.length);
      const solution = fewest(order)!;
      const start = rng.int(1, 6);
      const plan: Plan = emptyPlan(3, start).map((row) => row.map(() => [null, 0, 1][rng.int(0, 2)]));
      let rows = 0;
      for (let step = 0; step < 12; step++) {
        const hint = nextHint(order, solution, plan);
        if (hint.kind === 'send') break;
        if (hint.kind === 'add') plan.forEach((row) => row.push(null));
        else if (hint.kind === 'remove') plan.forEach((row) => row.pop());
        else if (hint.kind === 'row') {
          rows++;
          plan[hint.row] = arrangement(hint.counts, plan[0].length, true);
        }
      }
      expect(nextHint(order, solution, plan)).toEqual({ kind: 'send' });
      expect(send(order, solution, plan).kind).toBe('ready');
      expect(rows).toBeLessThanOrEqual(3);
      expect(sum(planCounts(order, plan).flat())).toBe(3 * solution.mornings);
    }
  });
});

/** Every arrangement of a plan's total counts, with any one of each row's goods in its first morning. */
function arrangementsOf(plan: Counts[], mornings: number): Plan[] {
  const options = plan.map((counts) =>
    counts.flatMap((n, first) => {
      if (!n) return [];
      const later = counts.map((m, g) => (g === first ? m - 1 : m));
      return [[first, ...arrangement(later, mornings - 1)]];
    }),
  );
  return options.reduce<Plan[]>((plans, rows) => plans.flatMap((p) => rows.map((r) => [...p, r])), [[]]);
}
