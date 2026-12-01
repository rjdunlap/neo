import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, thumbPx, uprightProblems, UPRIGHT_VIEWS } from '../upright-check';
import { BUTTON, BUTTON_4, orbitLayout } from './layout';
import { EDGE_R } from './logic';

const views = { ...UPRIGHT_VIEWS, minimum: computeView(768, 1024, NO_INSETS, true) };
const sideways = { sideways: computeView(1024, 768, NO_INSETS), wide: computeView(1366, 768, NO_INSETS) };

// One layout: the garden and three toss buttons (levels 1–2) or four smaller ones (level 3). School's 100-unit floor
// applies (it is a school game too).
const cases = Object.entries({ ...views, ...sideways }).flatMap(([name, v]) =>
  [3, 4].map((count) => [`${name}, ${count} buttons`, v, count] as const),
);
describe.each(cases)('Orbit Garden layout on %s', (_, v, count) => {
  const size = count === 4 ? BUTTON_4 : BUTTON;

  it('the toss buttons fit, stand apart and keep clear of Home, help and the guide', () => {
    const L = orbitLayout(v, count);
    expect(L.buttons).toHaveLength(count);
    expect(L.button).toBe(size);
    expect(
      uprightProblems(
        v,
        L.buttons.map((b, i) => square(`toss ${i}`, b, size)),
        100,
      ),
    ).toEqual([]);
  });

  it('the whole garden edge is on screen and clear of the buttons', () => {
    const L = orbitLayout(v, count);
    const r = EDGE_R * L.scale;
    expect(L.cx - r).toBeGreaterThanOrEqual(0);
    expect(L.cx + r).toBeLessThanOrEqual(v.w);
    expect(L.cy - r).toBeGreaterThanOrEqual(0);
    for (const b of L.buttons) expect(Math.hypot(b.x - L.cx, b.y - L.cy)).toBeGreaterThan(r + size / 2);
    expect(r).toBeGreaterThan(200);
  });
});

describe('Orbit Garden upright phone', () => {
  it('records its smallest target in CSS pixels at 390 x 844: a toss button', () => {
    expect(orbitLayout(UPRIGHT_VIEWS.phone).upright).toBe(true);
    // 150 units is about 76 CSS pixels: well above a comfortable thumb.
    expect(thumbPx(BUTTON)).toBeGreaterThanOrEqual(44);
    // Level 3's four 130-unit buttons are about 66 CSS pixels.
    expect(thumbPx(BUTTON_4)).toBeGreaterThanOrEqual(44);
  });
});
