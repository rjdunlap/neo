import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { levelsInOrder } from '../../progress/difficulty';
import { marketStall } from './index';
import {
  ODD_LEVEL,
  TARGET_MAX,
  fewest,
  makeOrders,
  missKind,
  oddPayTouch,
  paymentFor,
  planFor,
  sum,
  target,
  teachLine,
  usesFewestCoins,
} from './logic';

const descending = (coins: number[]) => [...coins].sort((a, b) => b - a);

function biggestFirst(price: number, coins: number[]): number[] {
  const payment: number[] = [];
  for (const value of descending(coins)) {
    const count = Math.floor(price / value);
    payment.push(...Array<number>(count).fill(value));
    price -= value * count;
  }
  return payment;
}

/** Enumerate coin counts, visiting ties with more of the larger coins first. */
function exhaustivePayment(price: number, coins: number[]): number[] {
  const values = descending(coins);
  let best: number[] | undefined;
  function visit(remaining: number, index: number, payment: number[]) {
    if (remaining === 0) {
      if (!best || payment.length < best.length) best = payment;
      return;
    }
    if (index === values.length) return;
    const value = values[index];
    for (let count = Math.floor(remaining / value); count >= 0; count--) {
      visit(remaining - count * value, index + 1, [...payment, ...Array<number>(count).fill(value)]);
    }
  }
  visit(price, 0, []);
  return best ?? [];
}

describe('Market Stall minimum payments', () => {
  it('agrees with exhaustive exact payments, including a purse that cannot make every price', () => {
    const purses = [[1], [1, 2], [1, 2, 5], [1, 2, 5, 10], [1, 3, 4], [2, 3, 4], [3, 5]];
    for (const coins of purses) {
      for (let price = 0; price <= TARGET_MAX; price++) {
        const label = `${price} with ${coins.join(', ')}`;
        expect(fewest(price, coins), label).toEqual(exhaustivePayment(price, coins));
      }
    }
    expect(fewest(7, [3, 5])).toEqual([]);
  });

  it('keeps the original largest-first payments and tie choices for the younger purses', () => {
    const originalPurses = [[1], [1, 2], [1, 2, 5], [1, 2, 5, 10]];
    for (const coins of originalPurses) {
      for (let price = 0; price <= TARGET_MAX; price++) {
        expect(fewest(price, coins)).toEqual(biggestFirst(price, coins));
      }
    }
    expect(fewest(6, [2, 3, 4])).toEqual([4, 2]);
  });
});

describe('Market Stall Odd coins', () => {
  const plan = planFor(ODD_LEVEL);

  it('opens the grown-up window at level 17 (with the shelf at 18) and preserves the previous band orders', () => {
    expect(ODD_LEVEL).toBe(17);
    expect(plan.mode).toBe('odd');
    expect(marketStall.bands).toEqual(['preschool', 'prek', 'school', 'grownup']);
    expect(levelsInOrder(marketStall.levels('preschool'))).toEqual([1, 2, 14]);
    expect(levelsInOrder(marketStall.levels('prek'))).toEqual([2, 14, 15, 3, 4]);
    expect(levelsInOrder(marketStall.levels('school'))).toEqual([3, 4, 5, 6, 7, 8, 16, 9, 10, 11, 13, 12]);
    expect(levelsInOrder(marketStall.levels('grownup'))).toEqual([ODD_LEVEL, ODD_LEVEL + 1]);
  });

  it('starts at six and gives three distinct, reproducible prices where biggest first uses extra coins', () => {
    expect(plan.coins).toEqual([1, 3, 4]);
    const sequences = new Set<string>();
    for (let seed = 1; seed <= 100; seed++) {
      const orders = makeOrders(plan, new Rng(seed));
      expect(orders).toEqual(makeOrders(plan, new Rng(seed)));
      expect(orders).toHaveLength(plan.orders);
      const prices = orders.map((order) => target(plan, order));
      expect(prices[0]).toBe(6);
      expect([...prices].sort((a, b) => a - b)).toEqual([6, 10, 14]);
      sequences.add(prices.join(', '));
      for (const price of prices) {
        const greedy = biggestFirst(price, plan.coins);
        const best = fewest(price, plan.coins);
        expect(sum(greedy)).toBe(price);
        expect(sum(best)).toBe(price);
        expect(best.length).toBeLessThan(greedy.length);
      }
    }
    expect(sequences.size).toBe(2);
  });

  it('suggests an optimal payment the ghost finger can finish and treats longer exact payments as correct amounts', () => {
    expect(teachLine(plan, null)).toBeNull();
    for (const order of makeOrders(plan, new Rng(5))) {
      const price = target(plan, order);
      const best = exhaustivePayment(price, plan.coins);
      const idea = paymentFor(plan, order, null);
      expect(idea).toEqual(best);
      const mat: number[] = [];
      for (const value of best) {
        expect(oddPayTouch(idea, mat)).toEqual({ coin: value });
        mat.push(value);
      }
      expect(oddPayTouch(idea, mat)).toBe('bell');
      expect(usesFewestCoins(price, plan.coins, mat)).toBe(true);
      const longerExact = biggestFirst(price, plan.coins);
      expect(usesFewestCoins(price, plan.coins, longerExact)).toBe(false);
      expect(missKind(plan, order, longerExact)).toBeNull();
      expect(missKind(plan, order, longerExact.slice(1))).not.toBeNull();
    }
    expect(fewest(6, plan.coins)).toEqual([3, 3]);
  });

  it('guides the next tap from a payment already on the mat', () => {
    const best = [3, 3];
    expect(oddPayTouch(best, [4, 1])).toEqual({ remove: 0 });
    expect(oddPayTouch(best, [3, 4])).toEqual({ remove: 1 });
    expect(oddPayTouch(best, [3])).toEqual({ coin: 3 });
    expect(oddPayTouch(best, [4, 1, 1])).toBe('bell');
    expect(oddPayTouch(best, [3, 3])).toBe('bell');
  });

  it('can guide any mat of up to five existing coins to an exact payment', () => {
    const starts: number[][] = [[]];
    let rows = starts.slice();
    for (let length = 1; length <= 5; length++) {
      rows = rows.flatMap((row) => plan.coins.map((coin) => [...row, coin]));
      starts.push(...rows);
    }

    for (const order of makeOrders(plan, new Rng(5))) {
      const price = target(plan, order);
      const best = paymentFor(plan, order, null);
      for (const start of starts) {
        const mat = [...start];
        for (let step = 0; step < start.length + best.length; step++) {
          const touch = oddPayTouch(best, mat);
          if (touch === 'bell') break;
          if ('remove' in touch) {
            expect(touch.remove).toBeGreaterThanOrEqual(0);
            expect(touch.remove).toBeLessThan(mat.length);
            mat.splice(touch.remove, 1);
          } else {
            expect(plan.coins).toContain(touch.coin);
            mat.push(touch.coin);
          }
        }
        expect(sum(mat), `${price} starting with [${start}]`).toBe(price);
        expect(oddPayTouch(best, mat)).toBe('bell');
      }
    }
  });
});
