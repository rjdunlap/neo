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
  ALL_UNITS,
  BOARD_HEAD,
  ISLAND_HALF,
  SEED_HIT,
  seedLayout,
  testLayout,
  UNITS,
  WHEEL,
  type Unit,
} from './logic';
import { GO_H, GO_W, PATCH_HIT, PLAN_SEED, planLayout, STOP_HIT } from './plan';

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

/**
 * Level 5 (docs/definitions/seed-travelers-5.md): three seeds, the bellows, the critter and the water wheel stand apart and
 * clear of the chrome, upright and sideways; the trial board clears every target; the island and its tray are on screen.
 */
describe.each(
  Object.entries({
    ...views,
    '1024x768': computeView(1024, 768),
    '1366x768': computeView(1366, 768),
    'wide phone 844x390': computeView(844, 390),
  }),
)('Seed Travelers level 5 on %s', (_, v) => {
  const L = seedLayout(v, ALL_UNITS);
  const w = L.water!;
  const targets = [
    ...ALL_UNITS.map((u) => square(`seed ${u}`, L.patch[u], SEED_HIT)),
    square('bellows', L.bellows, BELLOWS),
    square('critter', { x: L.critter.x, y: L.critter.y + BODY_Y * CRITTER_SCALE }, CRITTER_R * 2),
    square('water wheel', w.wheel, WHEEL),
  ];
  it('every target is big enough, inside, apart and clear of the chrome', () => {
    expect(uprightProblems(v, targets)).toEqual([]);
  });
  it('the 3×3 board clears every target and the view', () => {
    const side = L.cell * (BOARD_HEAD + 3);
    expect(L.cell).toBe(76);
    const board = { what: 'board', x: L.board.x + side / 2, y: L.board.y + side / 2, w: side, h: side };
    const clash = uprightProblems(v, [...targets, board], 0).filter((p) => p.includes('board'));
    expect(clash).toEqual([]);
  });
  it('the island and its tray are on screen, right of the wheel and below the ground', () => {
    expect(w.island.x + ISLAND_HALF).toBeLessThanOrEqual(v.w);
    expect(w.island.y + 50).toBeLessThanOrEqual(v.h);
    expect(w.island.x).toBeGreaterThan(w.wheel.x + WHEEL);
    expect(w.top).toBeGreaterThan(L.ground);
  });
});

it('levels 1–4 keep their layout (no water, the same spots)', () => {
  for (const v of [computeView(1024, 768), UPRIGHT_VIEWS.phone]) {
    const L = seedLayout(v, UNITS);
    expect(L.water).toBeNull();
    expect(L.cell).toBe(96);
    expect(L.patch.plume.x).toBe(v.w < 900 ? 110 : 185);
  }
});

/**
 * Level 6 (docs/definitions/seed-travelers-6.md): the three seeds, two stops, two patches and Go are big enough, inside, apart
 * and clear of the chrome, upright and sideways; the definition's numbers hold at 1024 × 768.
 */
describe.each(
  Object.entries({
    ...views,
    '768x1024': { w: 768, h: 1024, scale: 1 },
    '1024x768': computeView(1024, 768),
    '1366x768': computeView(1366, 768),
    'wide phone 844x390': computeView(844, 390),
  }),
)('Seed Travelers level 6 on %s', (_, v) => {
  it('every target is big enough, inside, apart and clear of the chrome', () => {
    const L = planLayout(v, ALL_UNITS);
    expect(
      uprightProblems(v, [
        ...L.seeds.map((p, i) => square(`seed ${i}`, p, PLAN_SEED)),
        square('stump', L.at.stump, STOP_HIT),
        square('bank', L.at.bank, STOP_HIT),
        square('garden', L.at.garden, PATCH_HIT),
        square('island', L.at.island, PATCH_HIT),
        { what: 'Go', x: L.go.x, y: L.go.y, w: GO_W, h: GO_H },
      ]),
    ).toEqual([]);
  });
});

it('level 6 matches the definition at 1024x768 and 768x1024', () => {
  const side = planLayout({ w: 1024, h: 768 });
  expect(side.seeds.map((p) => Math.round(p.x))).toEqual([362, 512, 662]);
  expect(side.at.stump).toEqual({ x: 1024 / 3, y: 384 });
  expect(Math.round(side.at.garden.y)).toBe(607);
  expect(side.go).toEqual({ x: 900, y: side.at.island.y });
  const up = planLayout({ w: 768, h: 1024 });
  expect(up.seeds.map((p) => Math.round(p.x))).toEqual([234, 384, 534]);
  expect(Math.round(up.at.stump.x)).toBe(230);
  expect(Math.round(up.at.bank.x)).toBe(538);
  expect(Math.round(up.at.garden.y)).toBe(696);
  expect(Math.round(up.go.y)).toBe(881);
});
