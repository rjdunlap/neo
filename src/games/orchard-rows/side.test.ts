import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import {
  basketLayout,
  botStep,
  gcd,
  hintTarget,
  isBasketLevel,
  isSide,
  makeRound,
  MIN_CELL,
  planFor,
  SIDE_PAIRS,
  sideAnswer,
  sideBeds,
  sideCell,
  sideRange,
  startPlay,
  step,
  type PlayState,
} from './logic';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 11);
const pairOf = (s: PlayState) => s.tasks[s.index].baskets;
/** Walk the arrows to `rows` (free moves). */
function goTo(s: PlayState, rows: number): PlayState {
  while (s.rows !== rows) s = step(s, { kind: s.rows < rows ? 'up' : 'down' }).state;
  return s;
}

describe('Orchard Rows level 11: side by side', () => {
  it('is a grown-up basket level that is not a choosing level', () => {
    expect(isBasketLevel(11) && isSide(11)).toBe(true);
    expect(planFor(11).mode).toBe('side');
  });
  it("lists the definition's 14 pairs, each answer its greatest common factor inside the arrows with a one-basket near miss above it", () => {
    expect(SIDE_PAIRS.map((p) => p.join('&'))).toEqual([
      '18&24',
      '18&30',
      '20&24',
      '20&28',
      '20&32',
      '20&36',
      '24&28',
      '24&30',
      '24&32',
      '27&36',
      '28&32',
      '28&36',
      '30&36',
      '32&36',
    ]);
    expect(new Set(SIDE_PAIRS.map(sideAnswer))).toEqual(new Set([4, 6, 8, 9]));
    for (const p of SIDE_PAIRS) {
      const g = sideAnswer(p),
        { min, max } = sideRange(p);
      expect(g).toBe(gcd(p[1], p[0]));
      expect(g >= min && g <= max).toBe(true);
      expect(p[0] % p[1] !== 0 && p[1] % p[0] !== 0).toBe(true);
      const near = Array.from({ length: max - g }, (_, i) => g + 1 + i).filter(
        (r) => (p[0] % r === 0) !== (p[1] % r === 0),
      );
      expect(near.length, p.join('&')).toBeGreaterThan(0);
    }
  });
  it('a round has two pairs with different answers, each opening on a row count that does not fit both', () => {
    const orders = new Set<boolean>();
    for (const seed of SEEDS) {
      const r = makeRound(11, new Rng(seed));
      expect(r.tasks).toHaveLength(2);
      const [a, b] = r.tasks.map((t) => t.baskets);
      expect(sideAnswer(a)).not.toBe(sideAnswer(b));
      for (const t of r.tasks) {
        const { min, max } = sideRange(t.baskets);
        expect(t.open >= min && t.open <= max).toBe(true);
        expect(t.baskets.every((n) => n % t.open === 0)).toBe(false);
        orders.add(t.baskets[0] < t.baskets[1]);
      }
    }
    expect(orders.size).toBe(2);
  });
  it('arrows stay inside 3 to half the smaller basket', () => {
    let s = startPlay(makeRound(11, new Rng(5)));
    const { min, max } = sideRange(pairOf(s));
    for (let i = 0; i < 30; i++) s = step(s, { kind: 'up' }).state;
    expect(s.rows).toBe(max);
    expect(step(s, { kind: 'up' }).outcome).toBe('end');
    for (let i = 0; i < 30; i++) s = step(s, { kind: 'down' }).state;
    expect(s.rows).toBe(min);
    expect(s.misses).toBe(0);
  });
  it('a short row is a miss once, a smaller shared count is a miss, a second miss glows; the answer finishes the pair', () => {
    for (const seed of SEEDS.slice(0, 60)) {
      let s = startPlay(makeRound(11, new Rng(seed)));
      for (let t = 0; t < 2; t++) {
        const pair = pairOf(s),
          g = sideAnswer(pair);
        const { min, max } = sideRange(pair);
        const short = Array.from({ length: max - min + 1 }, (_, i) => min + i).find((r) =>
          pair.some((n) => n % r !== 0),
        )!;
        s = goTo(s, short);
        const misses = s.misses,
          hints = s.hints;
        let o = step(s, { kind: 'claim' });
        expect(o.outcome).toBe('sideleft');
        s = o.state;
        expect(s.misses).toBe(misses + 1);
        o = step(s, { kind: 'claim' });
        expect(o.outcome).toBe('sideleft');
        expect(o.state.misses).toBe(misses + 1);
        expect(o.state.glowing).toBe(false);
        // A smaller row count both share (3 for 18 & 24), when the pair has one.
        const smaller = [3, 4, 6].find((r) => r < g && r >= min && pair.every((n) => n % r === 0));
        if (smaller) {
          s = goTo(s, smaller);
          o = step(s, { kind: 'claim' });
          expect(o.outcome).toBe('sidefewer');
          s = o.state;
          expect(s.glowing).toBe(true);
          expect(s.hints).toBe(hints + 1);
        }
        s = goTo(s, g);
        o = step(s, { kind: 'claim' });
        expect(o.outcome).toBe('claimright');
        s = o.state;
      }
      expect(s.done).toBe(true);
    }
  });
  it('the hint walks the arrows to the answer, and the bot finishes every round without a miss', () => {
    for (const seed of SEEDS) {
      let s = startPlay(makeRound(11, new Rng(seed)));
      for (let i = 0; i < 100 && !s.done; i++) {
        const h = hintTarget(s);
        const g = sideAnswer(pairOf(s));
        expect(h).toBe(g === s.rows ? 'claim' : g > s.rows ? 'up' : 'down');
        s = step(s, botStep(s)!).state;
      }
      expect(s.done).toBe(true);
      expect(s.misses + s.hints).toBe(0);
      expect(hintTarget(s)).toBeNull();
    }
  });
  it('the split bed keeps every cell at or above the minimum, upright and sideways, without touching the controls', () => {
    for (const v of [
      computeView(390, 844),
      computeView(844, 390),
      computeView(768, 1024),
      computeView(1024, 768),
      computeView(768, 1365),
      computeView(1365, 768),
      computeView(1024, 1365),
    ]) {
      const L = basketLayout(v, 11);
      expect(L, `${v.w}x${v.h}`).not.toBeNull();
      if (!L) continue;
      expect(L.baskets).toHaveLength(2);
      for (const b of [L.up, L.down, L.card, L.act]) expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(100);
      const [a, b] = sideBeds(L);
      if (L.portrait) expect(b.y).toBeGreaterThanOrEqual(a.y + a.h + 30);
      else expect(b.x).toBeGreaterThanOrEqual(a.x + a.w + 30);
      for (const p of SIDE_PAIRS) {
        const { min, max } = sideRange(p);
        for (let r = min; r <= max; r++)
          expect(sideCell(L, p, r), `${v.w}x${v.h} ${p.join('&')} r${r}`).toBeGreaterThanOrEqual(MIN_CELL);
      }
    }
  });
});
