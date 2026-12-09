import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { UPRIGHT_VIEWS, uprightProblems, type Target } from '../upright-check';
import { colourPetalWidth, dialPetalWidth } from './art';
import { downLayout } from './layout';

const views = {
  sideways: computeView(1024, 768, NO_INSETS),
  minimum: computeView(768, 1024, NO_INSETS, true),
  ...UPRIGHT_VIEWS,
};

describe.each(Object.entries(views))('Down We Go layout on %s', (_, v) => {
  it.each([3, 4, 5])('fits %i knots with 100-unit targets clear of the chrome', (n) => {
    const L = downLayout(v, n);
    expect(L).not.toBeNull();
    const t: Target[] = [
      ...L!.ledges.map((p, k) => ({ what: `ledge ${k}`, x: p.x, y: p.y, w: L!.ledge.w, h: L!.ledge.h })),
      ...L!.knots.map((p, k) => ({ what: `knot ${k}`, x: p.x, y: p.y, w: 120, h: L!.band })),
    ];
    expect(L!.band).toBeGreaterThanOrEqual(112);
    expect(uprightProblems(v, t, 100)).toEqual([]);
  });

  it('keeps level 3 plates and level 4 cards at their sizes, clear of each other and the chrome', () => {
    const L = downLayout(v, 5)!;
    const plates: Target[] = L.plates.map((p, k) => ({
      what: `plate ${k}`,
      x: p.x,
      y: p.y,
      w: L.plate.w,
      h: L.plate.h,
    }));
    const cards: Target[] = L.cards.map((p, k) => ({
      what: `card ${k}`,
      x: p.x,
      y: p.y,
      w: L.card.w,
      h: L.card.h,
    }));
    expect(L.plate.w).toBeGreaterThanOrEqual(150);
    expect(L.plate.h).toBeGreaterThanOrEqual(130);
    expect(L.card.w).toBeGreaterThanOrEqual(150);
    expect(L.card.h).toBeGreaterThanOrEqual(150);
    expect(uprightProblems(v, plates, 100)).toEqual([]);
    expect(uprightProblems(v, cards, 100)).toEqual([]);
    // Level 6: 16-petal dials fit inside their band and view, and petals are narrower than 8-petal yet >= 7 units wide.
    expect(L.dialR6).toBe(Math.min(60, Math.floor(L.band / 2) - 4));
    expect(L.dialR6).toBeLessThanOrEqual(Math.floor(L.band / 2) - 4);
    expect(dialPetalWidth(L.dialR6, 16)).toBeGreaterThanOrEqual(7);
    expect(dialPetalWidth(L.dialR6, 16)).toBeLessThan(dialPetalWidth(L.dialR6, 8));
    expect(dialPetalWidth(62, 16)).toBeGreaterThanOrEqual(7);
    for (const d of L.dials) {
      expect(d.x - L.dialR6).toBeGreaterThanOrEqual(0);
      expect(d.x + L.dialR6).toBeLessThan(L.ropeX - L.lantern / 2);
      expect(d.y - L.dialR6).toBeGreaterThanOrEqual(L.seaTop);
      expect(d.y + L.dialR6).toBeLessThanOrEqual(v.h);
    }
  });

  it('fits level 7: five ledges and knots, the plates, wide colour petals and the fish card clear of the chrome', () => {
    const L = downLayout(v, 5)!;
    const t: Target[] = [
      ...L.ledges.map((p, k) => ({ what: `ledge ${k}`, x: p.x, y: p.y, w: L.ledge.w, h: L.ledge.h })),
      ...L.plates.map((p, k) => ({ what: `plate ${k}`, x: p.x, y: p.y, w: L.plate.w, h: L.plate.h })),
    ];
    expect(uprightProblems(v, t, 100)).toEqual([]);
    expect(L.plate.w).toBeGreaterThanOrEqual(150);
    expect(L.plate.h).toBeGreaterThanOrEqual(130);
    expect(colourPetalWidth(L.dialR)).toBeGreaterThanOrEqual(12);
    expect(colourPetalWidth(44)).toBeGreaterThanOrEqual(12);
    // The fish card (220 × 112 round the need card's spot) stays on screen and above the sea.
    expect(L.needCard.x + 110).toBeLessThanOrEqual(v.w);
    expect(L.needCard.y + 56).toBeLessThanOrEqual(L.seaTop);
    for (const d of L.dials) expect(d.x - L.dialR).toBeGreaterThanOrEqual(0);
  });

  it('fits level 8: nine knots at the grown-up 64-unit floor, the tally and the scaled need card clear of everything', () => {
    const L = downLayout(v, 9, { grownup: true })!;
    expect(L).not.toBeNull();
    expect(L.band).toBeGreaterThanOrEqual(64);
    const t: Target[] = [
      ...L.ledges.map((p, k) => ({ what: `ledge ${k}`, x: p.x, y: p.y, w: L.ledge.w, h: L.ledge.h })),
      ...L.knots.map((p, k) => ({ what: `knot ${k}`, x: p.x, y: p.y, w: 120, h: L.band })),
    ];
    expect(uprightProblems(v, t, 64)).toEqual([]);
    expect(L.lantern).toBeLessThanOrEqual(L.band);
    const box = (x: number, y: number, w: number, h: number) => ({
      x0: x - w / 2,
      y0: y - h / 2,
      x1: x + w / 2,
      y1: y + h / 2,
    });
    const tally = box(L.tally.x, L.tally.y, L.tallyBox.w, L.tallyBox.h);
    const card = box(L.needCard.x, L.needCard.y, 220 * L.needScale, 112 * L.needScale);
    const boat = { x0: L.boat.x - 80, y0: L.boat.y - 72, x1: L.boat.x + 80, y1: L.boat.y + 34 };
    const chrome = [
      { x0: 0, y0: 0, x1: 115, y1: 210 },
      { x0: 0, y0: v.h - 170, x1: 150, y1: v.h },
      boat,
      ...t.map((x) => box(x.x, x.y, x.w, x.h)),
    ];
    const hit = (a: typeof tally, b: typeof tally) =>
      a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    for (const b of [tally, card]) {
      expect(b.x0).toBeGreaterThanOrEqual(0);
      expect(b.x1).toBeLessThanOrEqual(v.w);
      expect(b.y0).toBeGreaterThanOrEqual(0);
      for (const c of chrome) expect(hit(b, c)).toBe(false);
    }
    expect(hit(tally, card)).toBe(false);
    expect(L.tallyBox.w).toBeGreaterThanOrEqual(280);
    for (const d of L.dials) {
      expect(d.x - L.dialR).toBeGreaterThanOrEqual(0);
      expect(d.y - L.dialR).toBeGreaterThanOrEqual(d.y - L.band / 2);
      expect(d.y + L.dialR).toBeLessThanOrEqual(d.y + L.band / 2);
    }
  });

  it.each([4, 5])(
    'fits level 5 with %i knots: the hood and every friend slot clear of each other, the knots and the chrome',
    (n) => {
      const L = downLayout(v, n)!;
      const t: Target[] = [
        { what: 'hood', x: L.hood.x, y: L.hood.y, w: L.hoodSize, h: L.hoodSize },
        ...L.knots.map((p, k) => ({ what: `knot ${k}`, x: p.x, y: p.y, w: 120, h: L.band })),
        ...L.friendSlots.flatMap((pair, k) =>
          pair.map((p, i) => ({ what: `friend ${k}.${i}`, x: p.x, y: p.y, w: L.friend, h: L.friend })),
        ),
      ];
      expect(L.hoodSize).toBeGreaterThanOrEqual(120);
      expect(L.friend).toBeGreaterThanOrEqual(110);
      expect(uprightProblems(v, t, 100)).toEqual([]);
      // The friends waiting by the boat stay clear of the hood.
      for (const w of L.waiting) expect(w.x + 40).toBeLessThan(L.hood.x - L.hoodSize / 2);
    },
  );
});

it('returns null rather than squeeze a band under 112 units, or a grown-up band under 64', () => {
  expect(downLayout({ w: 1024, h: 500 }, 5)).toBeNull();
  expect(downLayout({ w: 1024, h: 700 }, 9)).toBeNull();
  expect(downLayout({ w: 1024, h: 700 }, 9, { grownup: true })).toBeNull();
  expect(downLayout({ w: 1024, h: 768 }, 9, { grownup: true })!.band).toBe(68);
});
