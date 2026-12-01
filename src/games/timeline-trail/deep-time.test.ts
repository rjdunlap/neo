import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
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

  it('7: level 8 is the school top only', () => {
    expect(planFor(8)).toMatchObject({ level: 8, name: 'The long line', cards: 3 });
    expect(rangeFor(LEVELS, 'school').max).toBe(8);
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
