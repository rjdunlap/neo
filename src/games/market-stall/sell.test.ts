import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { Rng } from '../../engine/random';
import { landing, levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS } from '../upright-check';
import { marketStall } from './index';
import {
  fewest,
  GOOD_HIT,
  LEVELS,
  makeOrders,
  MAT_BOX,
  MORE_BUTTON,
  moreButtonAt,
  PLANS,
  planFor,
  PURSE_MAX,
  sellAnswer,
  sellCountUp,
  sellJudge,
  SELL_LEVEL,
  showsTotal,
  stallLayout,
  sum,
  type SellOrder,
} from './logic';

const plan = planFor(SELL_LEVEL);
const orders = (seed: number) => makeOrders(plan, new Rng(seed)) as SellOrder[];

describe('Market Stall 16: Is it enough?', () => {
  it('is level 16, school only, after level 8 and before level 9', () => {
    expect(SELL_LEVEL).toBe(PLANS.length);
    expect(plan.mode).toBe('sell');
    const school = levelsInOrder(rangeFor(LEVELS, 'school'));
    expect(school).toEqual([3, 4, 5, 6, 7, 8, 16, 9, 10, 11, 13, 12]);
    expect(school).not.toContain(14);
    expect(school).not.toContain(15);
    expect(levelsInOrder(rangeFor(LEVELS, 'prek'))).not.toContain(16);
    expect(levelsInOrder(rangeFor(LEVELS, 'preschool'))).not.toContain(16);
    expect(marketStall.describeLevel(16)).toMatch(/^Is it enough\?/);
    expect(showsTotal(plan)).toBe(false);
  });

  it('still carries a saved entry level to the school band’s easiest level', () => {
    expect(landing(14, rangeFor(LEVELS, 'school'), marketStall.entryLevels)).toBe(3);
    expect(landing(15, rangeFor(LEVELS, 'school'), marketStall.entryLevels)).toBe(3);
    expect(landing(16, rangeFor(LEVELS, 'school'), marketStall.entryLevels)).toBe(16);
  });

  it('makes fair orders on every seed', () => {
    for (let seed = 0; seed < 200; seed++) {
      const round = orders(seed);
      expect(round).toHaveLength(4);
      let exact = 0;
      round.forEach((o, i) => {
        const price = o.prices[0];
        expect(o.prices).toHaveLength(1);
        expect(price).toBeGreaterThanOrEqual(4);
        expect(price).toBeLessThanOrEqual(12);
        if (i) expect(price).not.toBe(round[i - 1].prices[0]);
        const { paid, more } = o.sell;
        expect(paid.length).toBeGreaterThanOrEqual(2);
        expect(paid.length).toBeLessThanOrEqual(PURSE_MAX);
        expect(paid.some((c) => c > 1)).toBe(true);
        expect(paid).toEqual([...paid].sort((a, b) => b - a));
        expect(paid.length).toBeLessThan(sum(paid));
        for (const c of [...paid, ...more]) expect(plan.coins).toContain(c);
        const gap = price - sum(paid);
        if (gap === 0) {
          exact++;
          expect(more).toEqual([]);
          expect(sellAnswer(o)).toBe('sell');
        } else {
          expect(gap).toBeGreaterThanOrEqual(1);
          expect(gap).toBeLessThanOrEqual(5);
          expect(more).toEqual(fewest(gap, plan.coins));
          expect(sellAnswer(o)).toBe('more');
        }
        expect(sum([...paid, ...more])).toBe(price);
        expect(paid.length + more.length).toBeLessThanOrEqual(12);
      });
      expect(exact).toBe(2);
    }
  });

  it('is reproducible from the seed and varies between seeds', () => {
    expect(orders(7)).toEqual(orders(7));
    const seen = new Set<string>();
    for (let seed = 0; seed < 30; seed++) seen.add(JSON.stringify(orders(seed)));
    expect(seen.size).toBeGreaterThan(20);
  });

  it('judges selling and asking, and an ask is right only on a short payment', () => {
    const exact: SellOrder = { prices: [9], sell: { paid: [5, 2, 1, 1], more: [] } };
    const short: SellOrder = { prices: [9], sell: { paid: [5, 2], more: [2] } };
    expect(sellJudge(exact, false, 'sell')).toBe('sold');
    expect(sellJudge(exact, false, 'more')).toBe('enough');
    expect(sellJudge(short, false, 'sell')).toBe('short');
    expect(sellJudge(short, false, 'more')).toBe('count-on');
    expect(sellJudge(short, true, 'sell')).toBe('sold');
    expect(sellJudge(short, true, 'more')).toBe('enough');
  });

  it('counts on from the payment to the price as the added coins land', () => {
    expect(sellCountUp({ prices: [9], sell: { paid: [5, 2], more: [2] } })).toEqual([7, 8, 9]);
    for (let seed = 0; seed < 200; seed++)
      for (const o of orders(seed)) {
        const words = sellCountUp(o);
        if (!o.sell.more.length) {
          expect(words).toEqual([]);
          continue;
        }
        expect(words[0]).toBe(sum(o.sell.paid));
        expect(words.at(-1)).toBe(o.prices[0]);
        words.slice(1).forEach((w, i) => expect(w).toBeGreaterThan(words[i]));
      }
  });

  it.each(Object.entries({ ...UPRIGHT_VIEWS, tallest: computeView(360, 800, NO_INSETS, true) }))(
    'keeps the good, the mat and More, please whole, apart and clear on %s',
    (_, v) => {
      const { cx, cy, stockX } = stallLayout(v);
      expect(MORE_BUTTON).toBeGreaterThanOrEqual(140);
      expect(GOOD_HIT.w).toBeGreaterThanOrEqual(120);
      expect(GOOD_HIT.h).toBeGreaterThanOrEqual(150);
      const t = [
        { what: 'good', x: stockX, y: cy + GOOD_HIT.y, w: GOOD_HIT.w, h: GOOD_HIT.h },
        { what: 'mat', x: cx - 50, y: cy + 140, w: MAT_BOX.w, h: MAT_BOX.h },
        square('More, please', moreButtonAt(v), MORE_BUTTON),
      ];
      expect(uprightProblems(v, t)).toEqual([]);
    },
  );
});
