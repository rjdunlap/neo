import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS, type View } from '../../engine/view';
import { rangeFor } from '../../progress/difficulty';
import { SCRIPT } from '../../content/voice-script';
import {
  along,
  CARD,
  CARD_HIT,
  centre,
  CLOSE_SPAN,
  closeRect,
  closeSpan,
  DEEP_BAND,
  DEEP_CARDS,
  DEEP_CHIP,
  DEEP_MARKS,
  DEEP_SPAN,
  deepDrop,
  deepGaps,
  deepPlan,
  DEEP_CARDS_2,
  DEEP_PLANS,
  deepLayout,
  deepRopes,
  deepTray,
  hangAt,
  LEVELS,
  planFor,
  Tally,
  timeAt,
  windowLength,
  windowOf,
  type Rect,
} from './logic';

/**
 * Level 8, The long line (docs/definitions/deep-time-window.md): three dinosaur cards hung where their museum dates fall
 * on a line drawn to scale across the last 200 million years. These are the definition's rule tests 1–8.
 */
const landscape = computeView(1024, 768, NO_INSETS);
const upright = computeView(768, 1024, NO_INSETS, true);
const phone = computeView(390, 844, NO_INSETS, true);
const VIEWS = { landscape, upright, phone };
const overlap = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('level 8, the long line', () => {
  it('1: Tyrannosaurus is nearer today than Stegosaurus at every edge of the dates', () => {
    const g = deepGaps();
    expect(g.shortestSteg).toBe(77);
    expect(g.longestToday).toBe(68);
    expect(g.shortestSteg).toBeGreaterThan(g.longestToday);
    const r = deepRopes();
    expect(r.steg).toBeGreaterThan(r.today);
  });

  it('2: every hang point is inside its own window and the interval, in true order', () => {
    const at = DEEP_CARDS.map(hangAt);
    expect(at).toEqual([148.5, 125, 67]);
    DEEP_CARDS.forEach((c, i) => {
      const w = windowOf(c);
      expect(at[i]).toBeLessThanOrEqual(w.old);
      expect(at[i]).toBeGreaterThanOrEqual(w.young);
      expect(w.old).toBeLessThanOrEqual(DEEP_SPAN);
      expect(w.young).toBeGreaterThan(0);
    });
    expect([...at].sort((a, b) => b - a)).toEqual(at);
    expect(windowOf(DEEP_CARDS[2])).toEqual({ old: 80, young: 54 });
  });

  it.each(Object.entries(VIEWS))(
    '3: on %s every window, card and chip is full size and nothing hung overlaps',
    (_, v) => {
      const l = deepLayout(v);
      expect(l).not.toBeNull();
      if (!l) return;
      for (const c of DEEP_CARDS) expect(windowLength(l, c)).toBeGreaterThanOrEqual(100);
      expect(CARD_HIT).toBeGreaterThanOrEqual(150);
      for (const c of l.chips) {
        expect(c.w).toBeGreaterThanOrEqual(DEEP_CHIP.w);
        expect(c.h).toBeGreaterThanOrEqual(DEEP_CHIP.h);
      }
      const boxes = [...l.tray, ...l.chips, ...l.marks.map((m) => m.box)];
      l.hung.forEach((h, i) => {
        for (const o of l.hung.slice(i + 1)) expect(overlap(h, o)).toBe(false);
        for (const o of boxes) expect(overlap(h, o)).toBe(false);
        // A hung card sits beside its own hang point, within the drop band.
        const p = along(l, hangAt(DEEP_CARDS[i]));
        const c = centre(h);
        expect(l.wide ? c.x : c.y).toBeCloseTo(l.wide ? p.x : p.y);
      });
      // The tray is off the line's band, so a card let go where it was is free.
      for (const t of l.tray) expect(deepDrop(l, 0, centre(t)).kind).toBe('free');
      for (const t of [...l.tray, ...l.chips])
        for (const o of [...l.tray, ...l.chips]) if (t !== o) expect(overlap(t, o)).toBe(false);
      expect(l.hung.every((h) => h.w === CARD)).toBe(true);
    },
  );

  it('4: inside the window hangs; outside on the line is a miss told by the nearest mark it does not straddle; off the band is free', () => {
    const l = deepLayout(landscape)!;
    const on = (t: number, off = 0) => ({ x: along(l, t).x, y: l.a.y + off });
    // Tyrannosaurus at 100: older than it lived, so "nearer now than the 100 mark".
    expect(deepDrop(l, 2, on(100))).toMatchObject({ kind: 'miss', mark: 100, side: 'nearer' });
    expect(deepDrop(l, 2, on(30))).toMatchObject({ kind: 'miss', mark: 50, side: 'older' });
    expect(deepDrop(l, 2, on(79))).toEqual({ kind: 'hang' });
    expect(deepDrop(l, 2, on(55, DEEP_BAND - 1))).toEqual({ kind: 'hang' });
    expect(deepDrop(l, 2, on(100, DEEP_BAND + 1))).toEqual({ kind: 'free' });
    // Stegosaurus straddles the 150 mark, so its reasons use 200 or 100.
    expect(deepDrop(l, 0, on(175))).toMatchObject({ kind: 'miss', mark: 200, side: 'nearer' });
    expect(deepDrop(l, 0, on(125))).toMatchObject({ kind: 'miss', mark: 100, side: 'older' });
    expect(deepDrop(l, 1, on(60))).toMatchObject({ kind: 'miss', mark: 50, side: 'older' });
    // Every miss anywhere on the line is a true statement about every year the card lived.
    DEEP_CARDS.forEach((c, i) => {
      for (let t = -5; t <= DEEP_SPAN + 5; t += 0.5) {
        const d = deepDrop(l, i, on(t));
        if (d.kind !== 'miss') continue;
        if (d.side === 'nearer') expect(c.from).toBeLessThan(d.mark);
        else expect(c.to).toBeGreaterThan(d.mark);
        expect(DEEP_MARKS).toContain(d.mark);
      }
    });
    // The same side of the same mark twice is one key, so the tally counts it once.
    const t = new Tally();
    const a = deepDrop(l, 2, on(100)) as { key: number };
    const b = deepDrop(l, 2, on(105)) as { key: number };
    expect(a.key).toBe(b.key);
    t.missed(2, a.key);
    expect(t.missed(2, b.key).counted).toBe(false);
    expect(t.misses).toBe(1);
  });

  it('5: two misses on a card glow its window once, and hints never exceed the cards', () => {
    const t = new Tally();
    for (const card of [0, 1, 2]) {
      expect(t.missed(card, 0).lit).toBe(false);
      expect(t.missed(card, 1).lit).toBe(true);
      expect(t.missed(card, 2).lit).toBe(false);
      t.help(card);
    }
    expect(t.hints).toBe(3);
  });

  it('6: the close-up window shows 30 million years inside the line, and its frame matches', () => {
    for (let t = -10; t <= DEEP_SPAN + 10; t += 1) {
      const s = closeSpan(t);
      expect(s.old - s.young).toBe(CLOSE_SPAN);
      expect(s.old).toBeLessThanOrEqual(DEEP_SPAN);
      expect(s.young).toBeGreaterThanOrEqual(0);
    }
    for (const v of Object.values(VIEWS)) {
      const l = deepLayout(v)!;
      for (const t of [0, 67, 148, 200]) {
        const r = closeRect(l, v, t);
        expect(Math.max(r.w, r.h)).toBe(360);
        expect(Math.min(r.w, r.h)).toBeGreaterThanOrEqual(100);
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w).toBeLessThanOrEqual(v.w);
        expect(r.y + r.h).toBeLessThanOrEqual(v.h);
      }
      // The time read back from a point on the line is the time put in.
      expect(timeAt(l, along(l, 125)).t).toBeCloseTo(125);
    }
  });

  it('7: level 8 is school only', () => {
    expect(planFor(8)).toMatchObject({ level: 8, name: 'The long line', cards: 3 });
    expect(rangeFor(LEVELS, 'school').max).toBeGreaterThanOrEqual(8);
    expect(rangeFor(LEVELS, 'school').min).toBe(2);
    expect(rangeFor(LEVELS, 'prek').max).toBeLessThan(8);
    expect(rangeFor(LEVELS, 'preschool').max).toBeLessThan(8);
  });

  it('8: hanging each tray card at its hang point finishes without a miss (the ghost finger)', () => {
    for (const v of Object.values(VIEWS)) {
      const l = deepLayout(v)!;
      for (let seed = 0; seed < 20; seed++) {
        const tray = deepTray(new Rng(seed));
        expect([...tray].sort()).toEqual([0, 1, 2]);
        for (const i of tray)
          expect(deepDrop(l, i, along(l, hangAt(DEEP_CARDS[i])))).toEqual({ kind: 'hang' });
      }
    }
  });

  it('has every level 8 line in the script, outside the rendered voice prefixes', () => {
    for (const id of [
      'deeptime.instruct',
      'deeptime.ask',
      'deeptime.card',
      'deeptime.nearer',
      'deeptime.older',
      'deeptime.answer',
      'deeptime.guessed',
      'deeptime.surprise',
      'deeptime.birds',
      'deeptime.window',
    ])
      expect(SCRIPT[id as keyof typeof SCRIPT], id).toBeDefined();
  });
});

// Keep the card size the definition names.
it('cards are the game’s 150 card', () => expect(CARD).toBe(150));

/**
 * Level 9, A second long line (docs/definitions/timeline-trail-second-long-line.md): 80 million years, all three cards
 * in one row, the woolly mammoth hung beside the now post.
 */
describe('level 9, a second long line', () => {
  const plan = deepPlan(9);
  const cards = plan.cards;
  const layoutOf = (v: View) => {
    const l = deepLayout(v, plan);
    expect(l).not.toBeNull();
    return l!;
  };

  it('picks its plan for level 9 and up, level 8 below', () => {
    expect(deepPlan(9)).toBe(DEEP_PLANS[1]);
    expect(deepPlan(12)).toBe(DEEP_PLANS[1]);
    expect(deepPlan(8)).toBe(DEEP_PLANS[0]);
    expect(planFor(9)).toMatchObject({ level: 9, name: 'A second long line', cards: 3 });
    expect(plan.cards).toBe(DEEP_CARDS_2);
  });

  it('1: the answer holds at every edge of the dates (65.6 > 0.4), and the far rope is longer', () => {
    const g = deepGaps(plan);
    expect(g.shortestSteg).toBeCloseTo(65.6);
    expect(g.longestToday).toBeCloseTo(0.4);
    expect(g.shortestSteg).toBeGreaterThan(g.longestToday);
    const r = deepRopes(plan);
    expect(r.steg).toBeGreaterThan(r.today);
  });

  it('2: every hang point is inside its own window and [0, 80], in true order', () => {
    const at = cards.map(hangAt);
    expect(at[0]).toBeCloseTo(67);
    expect(at[1]).toBeCloseTo(37.5);
    expect(at[2]).toBeCloseTo(0.202);
    cards.forEach((c, i) => {
      const w = windowOf(c, plan.pad);
      expect(at[i]).toBeLessThanOrEqual(w.old);
      expect(at[i]).toBeGreaterThanOrEqual(w.young);
      expect(at[i]).toBeGreaterThanOrEqual(0);
      expect(at[i]).toBeLessThanOrEqual(80);
    });
    expect([...at].sort((a, b) => b - a)).toEqual(at);
  });

  it.each(Object.entries(VIEWS))(
    '3: on %s windows, hit areas and chips are full size and nothing hung overlaps',
    (_, v) => {
      const l = layoutOf(v);
      for (const c of cards) expect(windowLength(l, c)).toBeGreaterThanOrEqual(100);
      expect(CARD_HIT).toBeGreaterThanOrEqual(150);
      for (const c of l.chips) {
        expect(c.w).toBeGreaterThanOrEqual(DEEP_CHIP.w);
        expect(c.h).toBeGreaterThanOrEqual(DEEP_CHIP.h);
      }
      const boxes = [...l.tray, ...l.chips, ...l.marks.map((m) => m.box), l.now.pic, l.now.label];
      expect(l.hung).toHaveLength(3);
      l.hung.forEach((h, i) => {
        expect(h.w).toBe(CARD);
        for (const o of l.hung.slice(i + 1)) expect(overlap(h, o), `hung ${i}`).toBe(false);
        boxes.forEach((o, j) => expect(overlap(h, o), `hung ${i} vs box ${j}`).toBe(false));
        const p = along(l, hangAt(cards[i]));
        expect(l.wide ? centre(h).x : centre(h).y).toBeCloseTo(l.wide ? p.x : p.y);
      });
      // One row: every hung card sits at the same depth from the line.
      const depth = (r: Rect) => (l.wide ? r.y : r.x);
      expect(new Set(l.hung.map(depth)).size).toBe(1);
      // The tray and chips are off the band, and none of them overlap each other or the line's labels.
      for (const t of l.tray) expect(deepDrop(l, 0, centre(t)).kind).toBe('free');
      const pick = [...l.tray, ...l.chips];
      pick.forEach((t, i) => {
        for (const o of pick.slice(i + 1)) expect(overlap(t, o)).toBe(false);
        for (const o of [...l.marks.map((m) => m.box), l.now.pic, l.now.label])
          expect(overlap(t, o)).toBe(false);
      });
      // The now picture and its word stay apart.
      expect(overlap(l.now.pic, l.now.label)).toBe(false);
      // Upright, a close look near now leaves them in sight.
      if (!l.wide)
        for (const o of [l.now.pic, l.now.label]) expect(overlap(closeRect(l, v, 0), o)).toBe(false);
      // Everything is inside the view.
      for (const r of [...l.hung, ...pick, ...l.marks.map((m) => m.box), l.now.pic, l.now.label]) {
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w).toBeLessThanOrEqual(v.w);
        expect(r.y + r.h).toBeLessThanOrEqual(v.h);
      }
      // Both finish ropes fit in view.
      for (const p of l.ropes) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(v.w);
        expect(p.y).toBeLessThanOrEqual(v.h);
      }
      const r = deepRopes(plan);
      for (const len of [r.steg, r.today]) {
        const end = l.wide ? l.ropes[0].x + len * l.per : l.ropes[0].y + len * l.per;
        expect(end).toBeLessThanOrEqual(l.wide ? v.w : v.h);
      }
    },
  );

  it('4: inside the window hangs; elsewhere on the line misses with a true statement; off the band or past the posts is free', () => {
    for (const v of Object.values(VIEWS)) {
      const l = layoutOf(v);
      const on = (t: number, off = 0) => {
        const p = along(l, t);
        return l.wide ? { x: p.x, y: p.y + off } : { x: p.x + off, y: p.y };
      };
      cards.forEach((c, i) => {
        const w = windowOf(c, plan.pad);
        expect(deepDrop(l, i, on(hangAt(c)))).toEqual({ kind: 'hang' });
        expect(deepDrop(l, i, on(hangAt(c), DEEP_BAND - 1))).toEqual({ kind: 'hang' });
        expect(deepDrop(l, i, on(hangAt(c), DEEP_BAND + 1))).toEqual({ kind: 'free' });
        for (let t = -5; t <= 85; t += 0.25) {
          const d = deepDrop(l, i, on(t));
          const inside = t <= w.old && t >= w.young;
          if (inside) expect(d, `${c.id} at ${t}`).toEqual({ kind: 'hang' });
          else if (t < -10 || t > 90) expect(d.kind).toBe('free');
          else {
            expect(d.kind, `${c.id} at ${t}`).toBe('miss');
            if (d.kind !== 'miss') continue;
            expect(plan.marks).toContain(d.mark);
            // Not straddled, and true of every year the animal lived.
            expect(d.mark > c.from || d.mark < c.to).toBe(true);
            if (d.side === 'nearer') expect(c.from).toBeLessThan(d.mark);
            else expect(c.to).toBeGreaterThan(d.mark);
            // It is the nearest such mark to where the card was dropped.
            const valid = plan.marks.filter((m) => m > c.from || m < c.to);
            for (const m of valid) expect(Math.abs(d.mark - t)).toBeLessThanOrEqual(Math.abs(m - t) + 1e-9);
          }
        }
        expect(deepDrop(l, i, on(-10.5)).kind).toBe('free');
        expect(deepDrop(l, i, on(90.5)).kind).toBe('free');
      });
      // Named cases: Woolly mammoth dropped at 20 is older than the 20 mark's side, i.e. nearer than the 20 mark.
      expect(deepDrop(l, 2, on(20))).toMatchObject({ kind: 'miss', mark: 20, side: 'nearer' });
      expect(deepDrop(l, 0, on(20))).toMatchObject({ kind: 'miss', mark: 20, side: 'older' });
      // The same side of the same mark twice is one key, counted once.
      const a = deepDrop(l, 2, on(20)) as { key: number };
      const b = deepDrop(l, 2, on(25)) as { key: number };
      expect(a.key).toBe(b.key);
      const t = new Tally();
      t.missed(2, a.key);
      expect(t.missed(2, b.key).counted).toBe(false);
      expect(t.misses).toBe(1);
    }
  });

  it('5: the close look is 12 wide inside [0, 80], and its frame stays in view', () => {
    for (let t = -10; t <= 90; t += 0.5) {
      const s = closeSpan(t, plan);
      expect(s.old - s.young).toBeCloseTo(12);
      expect(s.old).toBeLessThanOrEqual(80);
      expect(s.young).toBeGreaterThanOrEqual(0);
    }
    for (const v of Object.values(VIEWS)) {
      const l = layoutOf(v);
      for (const t of [0, 0.2, 37.5, 67, 80]) {
        const r = closeRect(l, v, t);
        expect(Math.max(r.w, r.h)).toBe(plan.closeSpan * plan.closePer);
        expect(Math.min(r.w, r.h)).toBeGreaterThanOrEqual(100);
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w).toBeLessThanOrEqual(v.w);
        expect(r.y + r.h).toBeLessThanOrEqual(v.h);
      }
      expect(timeAt(l, along(l, 37.5)).t).toBeCloseTo(37.5);
    }
  });

  it('6: level 9 is school only', () => {
    expect(rangeFor(LEVELS, 'school')).toEqual({ min: 2, max: 9 });
    expect(rangeFor(LEVELS, 'prek').max).toBeLessThan(9);
    expect(rangeFor(LEVELS, 'preschool').max).toBeLessThan(9);
  });

  it('7: hanging each tray card at its hang point finishes without a miss', () => {
    for (const v of Object.values(VIEWS)) {
      const l = layoutOf(v);
      for (let seed = 0; seed < 20; seed++) {
        const tray = deepTray(new Rng(seed));
        expect([...tray].sort()).toEqual([0, 1, 2]);
        for (const i of tray) expect(deepDrop(l, i, along(l, hangAt(cards[i])))).toEqual({ kind: 'hang' });
      }
    }
  });

  it('8: every deeptime2 line the level uses is in the script', () => {
    for (const k of ['instruct', 'ask', 'chip', 'card', 'nearer', 'older', 'help', 'answer'])
      expect(SCRIPT[`${plan.voice}.${k}` as keyof typeof SCRIPT], k).toBeDefined();
    expect(plan.voice).toBe('deeptime2');
  });
});
