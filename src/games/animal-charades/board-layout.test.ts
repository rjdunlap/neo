import { describe, expect, it } from 'vitest';
import { computeView, DESIGN_H, DESIGN_W, NO_INSETS, UPRIGHT_H, UPRIGHT_W } from '../../engine/view';
import { square, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { boardLayout } from './layout';

/** Level 4's board of eighteen (docs/definitions/animal-charades-family.md#screen-and-controls-layoutts). */
const views = {
  landscape: computeView(DESIGN_W, DESIGN_H),
  wide: computeView(1366, 1024),
  upright: computeView(UPRIGHT_W, UPRIGHT_H, undefined, true),
  ...UPRIGHT_VIEWS,
  short: computeView(375, 601, NO_INSETS, true),
};

describe.each(Object.entries(views))('Animal Charades level 4 board on %s', (_, v) => {
  const l = boardLayout(v);
  const overlap = (a: { x: number; y: number }, b: { x: number; y: number }, s: number, t: number) =>
    Math.abs(a.x - b.x) < (s + t) / 2 && Math.abs(a.y - b.y) < (s + t) / 2;

  it('keeps 18 cards and every button at least 100 units, apart and in view', () => {
    expect(l.cards).toHaveLength(18);
    expect(l.card).toBeGreaterThanOrEqual(100);
    expect(l.radius * 2).toBeGreaterThanOrEqual(100);
    for (const c of l.cards) {
      expect(c.x - l.card / 2).toBeGreaterThanOrEqual(0);
      expect(c.x + l.card / 2).toBeLessThanOrEqual(v.w);
      expect(c.y - l.card / 2).toBeGreaterThanOrEqual(0);
      expect(c.y + l.card / 2).toBeLessThan(l.buttons[0].y - l.radius);
    }
    for (let i = 0; i < 18; i++)
      for (let j = i + 1; j < 18; j++) expect(overlap(l.cards[i], l.cards[j], l.card, l.card)).toBe(false);
    for (const b of l.buttons) expect(b.y + l.radius).toBeLessThanOrEqual(v.h);
    const xs = l.buttons.map((b) => b.x).sort((a, b) => a - b);
    expect(xs[0] - l.radius).toBeGreaterThanOrEqual(190);
    expect(xs[1] - xs[0]).toBeGreaterThanOrEqual(l.radius * 2);
  });

  it('one column per animal and one row per action', () => {
    for (let i = 0; i < 18; i++) {
      expect(l.cards[i].x).toBeCloseTo(l.cards[i % 6].x);
      expect(l.cards[i].y).toBeCloseTo(l.cards[Math.floor(i / 6) * 6].y);
    }
  });

  it('keeps the stage and the pet corner clear of the board', () => {
    expect(l.stage).toBeGreaterThan(100);
    for (const c of l.cards) {
      expect(overlap(c, l.stageC, l.card, l.stage)).toBe(false);
      expect(c.x - l.card / 2 >= 190 || c.y + l.card / 2 <= v.h - 190).toBe(true);
    }
    expect(l.stageC.x - l.stage / 2 >= 190 || l.stageC.y + l.stage / 2 <= v.h - 190).toBe(true);
  });

  it('lays the hand of three at least 150 units, apart and in view', () => {
    expect(l.hand).toBeGreaterThanOrEqual(150);
    for (const h of l.hands) {
      expect(h.x - l.hand / 2).toBeGreaterThanOrEqual(0);
      expect(h.x + l.hand / 2).toBeLessThanOrEqual(v.w);
      expect(h.y + l.hand / 2).toBeLessThan(l.buttons[0].y - l.radius);
    }
    expect(l.hands[1].x - l.hands[0].x).toBeGreaterThanOrEqual(l.hand);
  });

  if (v.h > v.w)
    it('clears Home, help and the guide upright', () => {
      expect(
        uprightProblems(v, [
          ...l.cards.map((c) => square('card', c, l.card)),
          ...l.buttons.map((b) => square('button', b, l.radius * 2)),
        ]),
      ).toEqual([]);
      expect(
        uprightProblems(v, [
          ...l.hands.map((c) => square('hand', c, l.hand)),
          ...l.buttons.map((b) => square('button', b, l.radius * 2)),
        ]),
      ).toEqual([]);
    });
});
