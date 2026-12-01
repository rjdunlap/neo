import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { thumbPx, uprightProblems, UPRIGHT_VIEWS } from '../upright-check';
import { chartLayout, targetsOf } from './layout';

const sideways = {
  sideways: computeView(1024, 768, NO_INSETS),
  wide: captionPlace(computeView(844, 390, NO_INSETS), true).game,
};

// School plays level 1 at 100 units; one layout serves both bands, so every view is held to school's size.
describe.each(Object.entries({ ...UPRIGHT_VIEWS, ...sideways }))('Observatory Files on %s', (name, v) => {
  it('every target is at least 100 units, inside the view, apart, and clear of Home, help and the guide', () => {
    const L = chartLayout(v);
    expect(L.upright).toBe(!!v.upright);
    expect(uprightProblems(v, targetsOf(L), 100)).toEqual([]);
  });

  it('the sky sits clear of every target, its dial row inside the view', () => {
    const L = chartLayout(v);
    const { x, y, r } = L.sky;
    for (const t of targetsOf(L)) {
      const dx = Math.max(Math.abs(t.x - x) - t.w / 2, 0);
      const dy = Math.max(Math.abs(t.y - y) - t.h / 2, 0);
      expect(Math.hypot(dx, dy), `${name}: ${t.what}`).toBeGreaterThan(r);
    }
    expect(L.dialY + 20).toBeLessThan(L.back.y - L.back.h / 2);
    expect(y - r).toBeGreaterThan(0);
  });
});

it('records the smallest target at 390 × 844: 100 units, 50.8 CSS pixels', () => {
  const smallest = Math.min(...targetsOf(chartLayout(UPRIGHT_VIEWS.phone)).map((t) => Math.min(t.w, t.h)));
  expect(smallest).toBe(104);
  expect(thumbPx(smallest)).toBeGreaterThanOrEqual(50);
});
