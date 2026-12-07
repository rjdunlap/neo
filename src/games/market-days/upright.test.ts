import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, thumbPx, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { marketLayout, townSpot } from './layout';
import { mirror, planFor } from './logic';

const views = { ...UPRIGHT_VIEWS, minimum: computeView(768, 1024, NO_INSETS, true) };
const sideways = computeView(1024, 768, NO_INSETS);
/** Every mirror a round can draw: each puts the map's towns on different lattice spots (level 4's town 0 on a corner). */
const MIRRORS = [false, true].flatMap((fx) => [false, true].map((fy) => [fx, fy] as const));

function targets(level: number, v: Parameters<typeof marketLayout>[0], fx: boolean, fy: boolean): Target[] {
  const plan = planFor(level);
  const L = marketLayout(v, plan.offered);
  const t: Target[] = mirror(plan.map, fx, fy).towns.map((town, i) =>
    square(`town ${i}`, townSpot(L, town), L.town),
  );
  L.tray.forEach((p, i) => t.push(square(`banner ${i}`, p, L.banner)));
  L.buttons.slice(0, level >= 3 ? 4 : 3).forEach((p, i) => t.push(square(`button ${i}`, p, L.button)));
  return t;
}

describe.each(Object.entries(views))('Market Days upright on %s', (_, v) => {
  [1, 2, 3, 4].forEach((level) => {
    it(`level ${level}: towns, banners and buttons fit, stand apart and clear the corners in every mirror`, () => {
      for (const [fx, fy] of MIRRORS)
        expect(uprightProblems(v, targets(level, v, fx, fy), 100), `mirror ${fx} ${fy}`).toEqual([]);
      expect(thumbPx(marketLayout(v, 3).town)).toBeGreaterThanOrEqual(44);
    });
  });
});

describe('Market Days sideways (1024 × 768)', () => {
  [1, 2, 3, 4].forEach((level) => {
    it(`level ${level} fits and stands apart in every mirror`, () => {
      for (const [fx, fy] of MIRRORS)
        expect(
          uprightProblems(sideways, targets(level, sideways, fx, fy), 100),
          `mirror ${fx} ${fy}`,
        ).toEqual([]);
    });
  });
});
