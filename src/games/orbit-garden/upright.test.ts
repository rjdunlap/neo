import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, thumbPx, uprightProblems, UPRIGHT_VIEWS } from '../upright-check';
import { BUTTON, orbitLayout } from './layout';
import { EDGE_R } from './logic';

const views = { ...UPRIGHT_VIEWS, minimum: computeView(768, 1024, NO_INSETS, true) };
const sideways = { sideways: computeView(1024, 768, NO_INSETS), wide: computeView(1366, 768, NO_INSETS) };

// Both levels share one layout: the garden and three toss buttons. School's 100-unit floor applies (it is a school game too).
describe.each(Object.entries({ ...views, ...sideways }))('Orbit Garden layout on %s', (_, v) => {
  it('the three toss buttons fit, stand apart and keep clear of Home, help and the guide', () => {
    const L = orbitLayout(v);
    expect(
      uprightProblems(
        v,
        L.buttons.map((b, i) => square(`toss ${i}`, b, BUTTON)),
        100,
      ),
    ).toEqual([]);
  });

  it('the whole garden edge is on screen and clear of the buttons', () => {
    const L = orbitLayout(v);
    const r = EDGE_R * L.scale;
    expect(L.cx - r).toBeGreaterThanOrEqual(0);
    expect(L.cx + r).toBeLessThanOrEqual(v.w);
    expect(L.cy - r).toBeGreaterThanOrEqual(0);
    for (const b of L.buttons) expect(Math.hypot(b.x - L.cx, b.y - L.cy)).toBeGreaterThan(r + BUTTON / 2);
    expect(r).toBeGreaterThan(200);
  });
});

describe('Orbit Garden upright phone', () => {
  it('records its smallest target in CSS pixels at 390 x 844: a toss button', () => {
    expect(orbitLayout(UPRIGHT_VIEWS.phone).upright).toBe(true);
    // 150 units is about 76 CSS pixels: well above a comfortable thumb.
    expect(thumbPx(BUTTON)).toBeGreaterThanOrEqual(44);
  });
});
