import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS, type View } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { square, uprightProblems, UPRIGHT_VIEWS } from '../upright-check';
import { BUTTON, SIGN, campLayout } from './layout';
import { N } from './logic';

const views = { ...UPRIGHT_VIEWS, short: computeView(390, 630, NO_INSETS, true) };
const sideways = computeView(1024, 768, NO_INSETS, false);

function targets(view: View, n = N) {
  const lay = campLayout(view, n);
  const { cell, first } = lay;
  const t = Array.from({ length: n * n }, (_, s) =>
    square(`square ${s}`, { x: first.x + (s % n) * cell, y: first.y + Math.floor(s / n) * cell }, cell),
  );
  t.push({ what: 'check camp', ...lay.check, ...BUTTON }, { what: 'hint', ...lay.hint, ...BUTTON });
  return { t, lay };
}

describe.each(Object.entries(views))('Campsite upright on %s', (_, view) => {
  it('fits the camp, its signs and buttons with squares of 100 units or more', () => {
    const { t, lay } = targets(view);
    expect(uprightProblems(view, t)).toEqual([]);
    expect(lay.cell).toBeGreaterThanOrEqual(100);
    // Signs sit inside the view, above and right of the camp, and the supply above the signs.
    expect(lay.rowSignX + SIGN.w / 2).toBeLessThanOrEqual(view.w);
    expect(lay.colSignY - SIGN.h / 2).toBeGreaterThan(lay.supply.y);
    expect(lay.supply.y).toBeGreaterThan(lay.heading.y);
    const caption = captionPlace(view, true);
    if (caption.mode === 'bubble' && caption.band) {
      expect(lay.first.y + (N - 0.5) * lay.cell).toBeLessThan(caption.band.y);
      expect(lay.check.y - BUTTON.h / 2).toBeGreaterThan(caption.band.y + caption.band.h);
    }
  });
});

describe('Campsite sideways', () => {
  it('fits the camp left of the buttons, clear of the Home column', () => {
    const { t, lay } = targets(sideways);
    expect(lay.cell).toBeGreaterThanOrEqual(100);
    expect(lay.first.x - lay.cell / 2).toBeGreaterThan(115);
    expect(lay.first.y + (N - 0.5) * lay.cell).toBeLessThanOrEqual(sideways.h);
    expect(lay.supply.y).toBeGreaterThan(lay.heading.y + 30);
    expect(lay.rowSignX + SIGN.w / 2).toBeLessThan(lay.check.x - BUTTON.w / 2);
    for (const x of t) {
      expect(x.x - x.w / 2).toBeGreaterThanOrEqual(0);
      expect(x.x + x.w / 2).toBeLessThanOrEqual(sideways.w);
      expect(x.y + x.h / 2).toBeLessThanOrEqual(sideways.h);
    }
  });
});

describe.each(Object.entries(views))('Campsite level 2 (7 × 7) upright on %s', (_, view) => {
  it('fits the big camp, its signs and buttons with squares of at least the grown-up 64 units', () => {
    const { t, lay } = targets(view, 7);
    expect(uprightProblems(view, t, 64)).toEqual([]);
    expect(lay.cell).toBeGreaterThanOrEqual(64);
    expect(lay.rowSignX + SIGN.w / 2).toBeLessThanOrEqual(view.w);
    expect(lay.colSignY - SIGN.h / 2).toBeGreaterThan(lay.supply.y);
    const caption = captionPlace(view, true);
    if (caption.mode === 'bubble' && caption.band)
      expect(lay.first.y + 6.5 * lay.cell).toBeLessThan(caption.band.y);
  });
});

describe('Campsite level 2 sideways', () => {
  it('fits the big camp left of the buttons at 64 units or more', () => {
    const { t, lay } = targets(sideways, 7);
    expect(lay.cell).toBeGreaterThanOrEqual(64);
    expect(lay.first.x - lay.cell / 2).toBeGreaterThan(115);
    expect(lay.first.y + 6.5 * lay.cell).toBeLessThanOrEqual(sideways.h);
    expect(lay.rowSignX + SIGN.w / 2).toBeLessThan(lay.check.x - BUTTON.w / 2);
    for (const x of t) {
      expect(x.x - x.w / 2).toBeGreaterThanOrEqual(0);
      expect(x.x + x.w / 2).toBeLessThanOrEqual(sideways.w);
      expect(x.y + x.h / 2).toBeLessThanOrEqual(sideways.h);
    }
  });
});

describe.each(Object.entries(views))('Campsite level 3 (5 × 5) upright on %s', (_, view) => {
  it('fits the bigger camp, its signs and buttons with squares of 64 units or more', () => {
    const { t, lay } = targets(view, 5);
    expect(uprightProblems(view, t, 64)).toEqual([]);
    expect(lay.cell).toBeGreaterThanOrEqual(64);
    expect(lay.rowSignX + SIGN.w / 2).toBeLessThanOrEqual(view.w);
    expect(lay.colSignY - SIGN.h / 2).toBeGreaterThan(lay.supply.y);
    const caption = captionPlace(view, true);
    if (caption.mode === 'bubble' && caption.band)
      expect(lay.first.y + 4.5 * lay.cell).toBeLessThan(caption.band.y);
  });
});

describe('Campsite level 3 sideways', () => {
  it('fits the bigger camp left of the buttons at 64 units or more', () => {
    const { t, lay } = targets(sideways, 5);
    expect(lay.cell).toBeGreaterThanOrEqual(64);
    expect(lay.first.x - lay.cell / 2).toBeGreaterThan(115);
    expect(lay.first.y + 4.5 * lay.cell).toBeLessThanOrEqual(sideways.h);
    expect(lay.rowSignX + SIGN.w / 2).toBeLessThan(lay.check.x - BUTTON.w / 2);
    for (const x of t) {
      expect(x.x - x.w / 2).toBeGreaterThanOrEqual(0);
      expect(x.x + x.w / 2).toBeLessThanOrEqual(sideways.w);
      expect(x.y + x.h / 2).toBeLessThanOrEqual(sideways.h);
    }
  });
});
