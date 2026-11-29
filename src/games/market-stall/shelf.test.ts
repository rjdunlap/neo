import { describe, expect, it } from 'vitest';
import { levelsInOrder } from '../../progress/difficulty';
import { marketStall } from './index';
import {
  GAPS,
  TRAYS,
  ShelfState,
  canPay,
  gapRows,
  gapWords,
  nearbyAttempt,
  nearestPayable,
  payExample,
  rightJudgement,
} from './shelf-logic';

const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);
const ALL = Array.from({ length: 15 }, (_, i) => i + 1);
const enumPayable = (p: number) => {
  for (let t = 0; t * 3 <= p; t++)
    for (let f = 0; f * 5 + t * 3 <= p; f++) if (t * 3 + f * 5 === p) return true;
  return false;
};

describe('shelf rules', () => {
  it('canPay matches direct enumeration and the gaps are 1, 2, 4, 7', () => {
    for (const p of ALL) expect(canPay(p), `price ${p}`).toBe(enumPayable(p));
    expect(GAPS).toEqual([1, 2, 4, 7]);
    expect(ALL.filter((p) => !enumPayable(p))).toEqual([1, 2, 4, 7]);
  });

  it('payExample sums to the price with at most 4 coins of 3 or 5', () => {
    for (const p of ALL) {
      const c = payExample(p);
      if (!canPay(p)) {
        expect(c).toEqual([]);
        continue;
      }
      expect(sum(c), `price ${p}`).toBe(p);
      expect(c.length).toBeLessThanOrEqual(4);
      expect(c.every((x) => x === 3 || x === 5)).toBe(true);
    }
  });

  it('gapRows has one row per feasible fives count and straddles the price', () => {
    for (const p of GAPS) {
      const rows = gapRows(p);
      expect(rows.map((r) => r.fives)).toEqual(Array.from({ length: Math.floor(p / 5) + 1 }, (_, k) => k));
      for (const r of rows) {
        const last = r.totals[r.totals.length - 1];
        expect(sum(r.coins)).toBe(last);
        expect(r.totals[0]).toBe(0);
        expect(r.coins.filter((c) => c === 5).length).toBe(r.fives);
        expect(last).toBeLessThanOrEqual(p);
        expect(last).not.toBe(p);
        expect(p).toBeLessThan(r.overshoot);
        expect(r.overshoot).toBe(last + 3);
      }
    }
  });

  it('the 7 case is rows 0,3,6 (outline 9) and 5 (outline 8)', () => {
    const rows = gapRows(7);
    expect(rows).toHaveLength(2);
    expect(rows[0].coins).toEqual([3, 3]);
    expect(rows[0].totals).toEqual([0, 3, 6]);
    expect(rows[0].overshoot).toBe(9);
    expect(rows[1].coins).toEqual([5]);
    expect(rows[1].totals).toEqual([0, 5]);
    expect(rows[1].overshoot).toBe(8);
  });

  it('gap rows for 1 and 2 are the empty mat with outline 3', () => {
    for (const p of [1, 2]) {
      const rows = gapRows(p);
      expect(rows).toHaveLength(1);
      expect(rows[0].coins).toEqual([]);
      expect(rows[0].overshoot).toBe(3);
    }
  });

  it('nearestPayable follows distance with ties to the lower total', () => {
    expect(nearestPayable(4)).toBe(3);
    expect(nearestPayable(7)).toBe(6);
    expect(nearestPayable(1)).toBe(3);
    expect(nearestPayable(2)).toBe(3);
    for (const p of GAPS) {
      const n = nearestPayable(p);
      expect(canPay(n)).toBe(true);
      const best = Math.min(
        ...Array.from({ length: 40 }, (_, i) => i + 1)
          .filter(canPay)
          .map((t) => Math.abs(t - p)),
      );
      expect(Math.abs(n - p)).toBe(best);
      if (canPay(p - best) && p - best > 0 && canPay(p + best)) expect(n).toBeLessThan(p);
    }
  });

  it('nearbyAttempt shows the price itself when payable, else the nearest total, with matching coins', () => {
    for (const p of ALL) {
      const a = nearbyAttempt(p);
      expect(a.total).toBe(canPay(p) ? p : nearestPayable(p));
      expect(sum(a.coins)).toBe(a.total);
      if (canPay(p)) expect(a.coins).toEqual(payExample(p));
    }
  });

  it('gapWords(7) is the specified sentence', () => {
    expect(gapWords(7)).toBe(
      'Threes reach 6, then jump to 9. With one five, the next coin takes us to 8. Two fives already make 10.',
    );
    for (const p of GAPS) expect(gapWords(p).length).toBeGreaterThan(0);
  });
});

describe('ShelfState', () => {
  const finishTray = (s: ShelfState) => {
    for (const p of [...s.prices]) {
      if (s.checked.has(p)) continue;
      s.choose(p);
      expect(s.answer(rightJudgement(p))).toBe('right');
    }
  };

  it('visits all 15 prices once with right answers and nextTray', () => {
    const s = new ShelfState();
    const seen: number[] = [];
    for (let t = 0; t < TRAYS.length; t++) {
      for (let p = s.firstOpen(); p !== null; p = s.firstOpen()) {
        expect(s.selected).toBe(p);
        seen.push(p);
        expect(s.answer(rightJudgement(p))).toBe('right');
        s.choose(s.firstOpen() ?? p);
      }
      expect(s.trayDone).toBe(true);
      if (t < TRAYS.length - 1) expect(s.nextTray()).toBe(true);
    }
    expect(seen).toEqual(ALL);
    expect(s.allDone).toBe(true);
    expect(s.misses).toBe(0);
    expect(s.hints).toBe(0);
  });

  it('revisiting a checked tag leaves misses and hints unchanged', () => {
    const s = new ShelfState();
    expect(s.answer('can')).toBe('wrong'); // 1 cannot be paid
    expect(s.answer('cannot')).toBe('right');
    s.choose(1);
    expect(s.canAnswer).toBe(false);
    const before = { m: s.misses, h: s.hints };
    expect(s.answer('can')).toBe('ignored');
    expect(s.answer('cannot')).toBe('ignored');
    expect(s.reveal()).toBe(false);
    expect({ m: s.misses, h: s.hints }).toEqual(before);
  });

  it('keeps the two-miss threshold per price across switching tags', () => {
    const t = new ShelfState();
    finishTray(t);
    t.nextTray();
    t.choose(7);
    expect(t.answer('can')).toBe('wrong');
    t.choose(6);
    t.choose(7);
    expect(t.answer('can')).toBe('reveal');
    expect(t.misses).toBe(2);
    expect(t.hints).toBe(1);
    // 6 is unaffected: a single miss there is just wrong
    t.choose(6);
    expect(t.answer('cannot')).toBe('wrong');
    expect(t.hints).toBe(1);
  });

  it('counts one hint per price only once', () => {
    const s = new ShelfState();
    s.choose(4);
    expect(s.reveal()).toBe(true);
    expect(s.reveal()).toBe(false);
    expect(s.hints).toBe(1);
    expect(s.answer('can')).toBe('wrong');
    expect(s.answer('can')).toBe('reveal'); // second miss: already shown, no new hint
    expect(s.hints).toBe(1);
    s.choose(5);
    expect(s.reveal()).toBe(true);
    expect(s.hints).toBe(2);
  });

  it('nextTray refuses until the tray is done and on the last tray', () => {
    const s = new ShelfState();
    expect(s.nextTray()).toBe(false);
    s.answer(rightJudgement(1));
    expect(s.nextTray()).toBe(false);
    s.choose(2);
    s.choose(3);
    expect(s.tray).toBe(0);
    finishTray(s);
    expect(s.nextTray()).toBe(true);
    expect(s.tray).toBe(1);
    expect(s.selected).toBe(6);
    expect(s.nextTray()).toBe(false);
    finishTray(s);
    expect(s.nextTray()).toBe(true);
    expect(s.allDone).toBe(false);
    finishTray(s);
    expect(s.allDone).toBe(true);
    expect(s.nextTray()).toBe(false);
    expect(s.tray).toBe(2);
  });

  it('every tray is completable with help (Show me, then the right answer)', () => {
    const s = new ShelfState();
    for (let t = 0; t < TRAYS.length; t++) {
      for (const p of [...s.prices]) {
        s.choose(p);
        s.reveal();
        expect(s.answer(rightJudgement(p))).toBe('right');
      }
      expect(s.trayDone).toBe(true);
      if (t < TRAYS.length - 1) expect(s.nextTray()).toBe(true);
    }
    expect(s.allDone).toBe(true);
    expect(s.hints).toBe(15);
    expect(s.misses).toBe(0);
  });

  it('every tray is completable after wrong answers too', () => {
    const s = new ShelfState();
    for (let t = 0; t < TRAYS.length; t++) {
      for (const p of [...s.prices]) {
        s.choose(p);
        const wrong = rightJudgement(p) === 'can' ? 'cannot' : 'can';
        s.answer(wrong);
        s.answer(wrong);
        expect(s.answer(rightJudgement(p))).toBe('right');
      }
      if (t < TRAYS.length - 1) expect(s.nextTray()).toBe(true);
    }
    expect(s.allDone).toBe(true);
    expect(s.misses).toBe(30);
    expect(s.hints).toBe(15);
  });
});

describe('market stall levels', () => {
  it('still lists grownup levels 17 and 18', () => {
    expect(levelsInOrder(marketStall.levels('grownup'))).toEqual([17, 18]);
  });
});
