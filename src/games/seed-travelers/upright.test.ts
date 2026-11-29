import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import {
  BASKET,
  BELLOWS,
  CARD,
  CRITTER_R,
  CRITTER_SCALE,
  GLASS,
  SEED_HIT,
  seedLayout,
  testLayout,
  UNITS,
  type Unit,
} from './logic';

/** The critter's body centre above its feet (index.ts `BODY_Y`), where its tap circle sits. */
const BODY_Y = -125;
/**
 * Seed Travelers upright (docs/definitions/phone-portrait.md): the seeds on the hill, the bellows, the waiting critter and
 * level 1's basket are at least 100 units, apart, inside the view and clear of Home, help and the guide, with one seed or
 * both, on the phone views and a short one.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

describe.each(Object.entries(views))('Seed Travelers upright on %s', (_, v) => {
  it.each([[UNITS.slice(0, 1)], [UNITS.slice(1, 2)], [[...UNITS]]] as [Unit[]][])(
    'with %j on the hill, every target stands apart',
    (order) => {
      const L = seedLayout(v, order);
      expect(
        uprightProblems(v, [
          ...order.map((u) => square(`seed ${u}`, L.patch[u], SEED_HIT)),
          square('bellows', L.bellows, BELLOWS),
          square('critter', { x: L.critter.x, y: L.critter.y + BODY_Y * CRITTER_SCALE }, CRITTER_R * 2),
          square('basket', L.basket, BASKET),
        ]),
      ).toEqual([]);
    },
  );
});

describe.each(Object.entries(views))('Seed Travelers level 4 upright on %s', (_, v) => {
  it('the three cards and the looking glass are big enough, inside, apart and clear of the chrome', () => {
    const L = testLayout(v);
    expect(
      uprightProblems(v, [
        ...L.cards.map((c, i) => square(`card ${i}`, c, CARD)),
        square('looking glass', L.glass, GLASS),
      ]),
    ).toEqual([]);
  });
  it('the glass is right of the bottom table and the cards are below both tables', () => {
    const L = testLayout(v);
    expect(L.glass.x - GLASS / 2).toBeGreaterThanOrEqual(L.bottom.x + L.bottom.w);
    expect(L.top.y + L.top.h).toBeLessThanOrEqual(L.bottom.y);
    expect(L.cards[0].y - CARD / 2).toBeGreaterThanOrEqual(L.bottom.y + L.bottom.h);
    expect(L.top.x + L.top.w).toBeLessThanOrEqual(v.w);
    expect(L.bottom.y + L.bottom.h).toBeLessThanOrEqual(v.h);
  });
});

describe.each([
  ['1024x768', computeView(1024, 768)],
  ['1366x768', computeView(1366, 768)],
  ['wide phone 844x390', computeView(844, 390)],
])('Seed Travelers level 4 landscape on %s', (_, v) => {
  it('cards, glass and tables are inside the view and do not overlap', () => {
    const L = testLayout(v);
    const table = (what: string, b: { x: number; y: number; w: number; h: number }) => ({
      what,
      x: b.x + b.w / 2,
      y: b.y + b.h / 2,
      w: b.w,
      h: b.h,
    });
    expect(
      uprightProblems(v, [
        table('top table', L.top),
        table('bottom table', L.bottom),
        ...L.cards.map((c, i) => square(`card ${i}`, c, CARD)),
        square('looking glass', L.glass, GLASS),
      ]),
    ).toEqual([]);
  });
});
