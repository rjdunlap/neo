import { describe, expect, it } from 'vitest';
import { captionPlace } from '../../ui/caption-layout';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, thumbPx, uprightProblems, UPRIGHT_VIEWS } from '../upright-check';
import { HEIGHTS } from './compare-logic';
import {
  BUTTON,
  BUTTON_4,
  COMPARE_ADVANCE,
  COMPARE_BUTTON,
  comparisonLayout,
  NUDGE_BUTTON,
  orbitLayout,
  SLIDER_HANDLE,
  sliderLayout,
  sliderPos,
  TOSS_SIZE,
} from './layout';
import { EDGE_R, V_MAX, V_MIN, V_START } from './logic';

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
    // Level 4's nudge buttons and slider handle are 88 units (44.7 CSS pixels).
    expect(thumbPx(NUDGE_BUTTON)).toBeGreaterThanOrEqual(44);
    expect(thumbPx(SLIDER_HANDLE)).toBeGreaterThanOrEqual(44);
  });
});

describe.each(Object.entries({ ...views, ...sideways }))(
  'Orbit Garden level 4 slider layout on %s',
  (_, v) => {
    it('slider handle (at min, start and max), −, + and Toss stay clear, on screen and >= 84 units', () => {
      const L = sliderLayout(v);
      for (const speed of [V_MIN, V_START, V_MAX]) {
        const targets = [
          square('handle', sliderPos(L, speed), SLIDER_HANDLE),
          square('minus', L.minus, NUDGE_BUTTON),
          square('plus', L.plus, NUDGE_BUTTON),
          { what: 'toss', x: L.toss.x, y: L.toss.y, w: TOSS_SIZE.w, h: TOSS_SIZE.h },
        ];
        for (const t of targets) expect(Math.min(t.w, t.h)).toBeGreaterThanOrEqual(84);
        expect(uprightProblems(v, targets, 64)).toEqual([]);
      }
    });

    it('the whole garden edge fits with radius > 200 and clears every control', () => {
      const L = sliderLayout(v);
      const r = EDGE_R * L.scale;
      expect(r).toBeGreaterThan(200);
      expect(L.cx - r).toBeGreaterThanOrEqual(0);
      expect(L.cx + r).toBeLessThanOrEqual(v.w);
      expect(L.cy - r).toBeGreaterThanOrEqual(0);
      for (const speed of [V_MIN, V_START, V_MAX]) {
        const h = sliderPos(L, speed);
        expect(Math.hypot(h.x - L.cx, h.y - L.cy)).toBeGreaterThan(r + SLIDER_HANDLE / 2);
      }
      expect(Math.hypot(L.minus.x - L.cx, L.minus.y - L.cy)).toBeGreaterThan(r + NUDGE_BUTTON / 2);
      expect(Math.hypot(L.plus.x - L.cx, L.plus.y - L.cy)).toBeGreaterThan(r + NUDGE_BUTTON / 2);
      expect(Math.hypot(L.toss.x - L.cx, L.toss.y - L.cy)).toBeGreaterThan(r + TOSS_SIZE.h / 2);
    });
  },
);

const comparisonViews = {
  ...views,
  ...sideways,
  shortPhone: computeView(390, 625, NO_INSETS, true),
  landscapePhone: computeView(844, 390, NO_INSETS),
};

describe.each(Object.entries(comparisonViews))('Orbit Garden levels 5–6 layout on %s', (_, view) => {
  it('preserves equal world scales, basket height separation and room for results, caption and controls', () => {
    const place = captionPlace(view, true);
    const v = place.game;
    const L = comparisonLayout(v);
    const targets = [
      ...L.tosses.map((p, i) => square(`toss ${i + 1}`, p, COMPARE_BUTTON)),
      { what: 'advance', ...L.advance, w: COMPARE_ADVANCE, h: COMPARE_BUTTON },
    ];
    expect(uprightProblems(v, targets, 100)).toEqual([]);
    const [left, right] = L.worlds;
    expect(left.scale).toBe(right.scale);
    expect(left.cy).toBe(right.cy);
    expect((HEIGHTS.higher - HEIGHTS.lower) * left.scale).toBeGreaterThanOrEqual(28 - 1e-6);
    expect(L.radius).toBeGreaterThanOrEqual(98);
    expect(left.cx - L.radius).toBeGreaterThan(130);
    expect(right.cx + L.radius).toBeLessThan(v.w - 24);
    expect(right.cx - left.cx - 2 * L.radius).toBeGreaterThanOrEqual(24);
    expect(left.cy - L.radius - 49).toBeGreaterThan(0);
    const resultsBottom = left.cy + L.radius + 37;
    const bottom = place.mode === 'bubble' ? place.band!.y : v.h - 170;
    expect(resultsBottom).toBeLessThan(bottom);
  });
});
