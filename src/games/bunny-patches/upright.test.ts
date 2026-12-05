import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { square, uprightProblems, UPRIGHT_VIEWS } from '../upright-check';
import {
  BUTTON,
  PAR_BUBBLE_W,
  SHELF_BUTTON,
  SHELF_CARD,
  SHELF_NAV,
  bunnyLayout,
  shelfLayout,
} from './layout';
import { sizeOf } from './logic';

const short = computeView(390, 630, NO_INSETS, true);
const views = { ...UPRIGHT_VIEWS, short };
const sideways = computeView(1024, 768, NO_INSETS, false);

function targets(view: ReturnType<typeof computeView>, level: number) {
  const n = sizeOf(level);
  const { cell, first, lamp, hint } = bunnyLayout(view, n);
  const t = Array.from({ length: n * n }, (_, at) =>
    square(`square ${at}`, { x: first.x + (at % n) * cell, y: first.y + Math.floor(at / n) * cell }, cell),
  );
  t.push({ what: 'hint', ...hint, ...BUTTON });
  if (level >= 3) t.push({ what: 'lamp', ...lamp, ...BUTTON });
  return { t, cell, first, n, hint };
}

describe.each(Object.entries(views))('Bunny Patches upright on %s', (_, view) => {
  it.each([1, 2, 3, 4])(
    'fits level %i with squares of 100 units or more (level 4, grown-up: 64)',
    (level) => {
      const { t, cell, first, n, hint } = targets(view, level);
      const floor = level === 4 ? 64 : 100;
      expect(uprightProblems(view, t, floor)).toEqual([]);
      expect(cell).toBeGreaterThanOrEqual(floor);
      const caption = captionPlace(view, true);
      if (caption.mode === 'bubble' && caption.band) {
        expect(first.y + (n - 0.5) * cell).toBeLessThan(caption.band.y);
        expect(hint.y - BUTTON.h / 2).toBeGreaterThan(caption.band.y + caption.band.h);
      }
    },
  );
});

describe('Bunny Patches sideways', () => {
  it.each([1, 2, 3, 4])('fits level %i', (level) => {
    const { t, cell, first, n } = targets(sideways, level);
    expect(cell).toBeGreaterThanOrEqual(level === 4 ? 64 : 100);
    expect(first.x - cell / 2).toBeGreaterThan(115);
    expect(first.y - cell / 2).toBeGreaterThan(70);
    expect(first.y + (n - 0.5) * cell).toBeLessThanOrEqual(sideways.h);
    for (const x of t) {
      expect(x.x - x.w / 2).toBeGreaterThanOrEqual(0);
      expect(x.x + x.w / 2).toBeLessThanOrEqual(sideways.w);
    }
  });
});

describe('Big meadow par board and shelf', () => {
  const screens = {
    compact: computeView(390, 625, NO_INSETS, true),
    shortest: computeView(768, 1024, NO_INSETS, true),
    tall: computeView(390, 844, NO_INSETS, true),
    small: computeView(375, 667, NO_INSETS, true),
    narrowLandscape: computeView(625, 390),
    desktop: computeView(1024, 768),
    wideLandscape: computeView(844, 390),
  };
  it.each(Object.entries(screens))('fits the grown-up targets at %s', (name, screen) => {
    const caption = captionPlace(screen, true, screen.upright ? undefined : PAR_BUBBLE_W);
    const view = caption.game;
    const { t, cell } = targets(view, 5);
    const shelf = shelfLayout(view);
    const cards = shelf.cards.map((p, i) => ({ ...p, ...SHELF_CARD, what: `Meadow ${i}` }));
    const menu = shelf.menu.map((y, i) => ({ x: shelf.x, y, ...SHELF_BUTTON, what: `Menu ${i}` }));
    const navigation = [-shelf.navOffset, 0, shelf.navOffset].map((dx) => ({
      x: shelf.x + dx,
      y: shelf.footer,
      ...SHELF_NAV,
      what: `Navigation ${dx}`,
    }));
    expect(cell).toBeGreaterThanOrEqual(64);
    if (name === 'tall') expect(cell).toBe(80);
    for (const layer of [t, [...cards, ...navigation], menu]) {
      expect(uprightProblems(view, layer, 64)).toEqual([]);
      if (caption.mode !== 'bubble' || !caption.band) continue;
      const { x, y, w, h } = caption.band;
      for (const target of layer) {
        expect(
          target.x + target.w / 2 <= x ||
            target.x - target.w / 2 >= x + w ||
            target.y + target.h / 2 <= y ||
            target.y - target.h / 2 >= y + h,
          target.what,
        ).toBe(true);
      }
    }
  });
});
