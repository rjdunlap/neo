import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { thumbPx, uprightProblems, UPRIGHT_VIEWS } from '../upright-check';
import { casesLayout, targetsOf } from './layout';

const sideways = {
  sideways: computeView(1024, 768, NO_INSETS),
  wide: captionPlace(computeView(844, 390, NO_INSETS), true).game,
};

// School plays levels 1–2 at 100 units; one layout serves both bands, so every view is held to school's size.
describe.each(Object.entries({ ...UPRIGHT_VIEWS, ...sideways }))('Workshop Cases on %s', (name, v) => {
  it('every target is at least 100 units, inside the view, apart, and clear of Home, help and the guide', () => {
    const L = casesLayout(v);
    expect(L.upright).toBe(!!v.upright);
    expect(uprightProblems(v, targetsOf(L), 100)).toEqual([]);
  });

  it('the table header, track and board sit inside the view without covering a target', () => {
    const L = casesLayout(v);
    expect(L.headerY - 30, name).toBeGreaterThan(0);
    for (const c of L.cells)
      expect(Math.abs(c - L.rows[0].x) + L.cellW / 2, name).toBeLessThanOrEqual(L.rows[0].w / 2);
    const { board } = L;
    const apart = (a: typeof board, b: typeof board) =>
      Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2;
    for (const t of [...L.rows, ...L.tray, L.try, L.hint, L.give]) expect(apart(board, t), name).toBe(true);
    expect(board.x + board.w / 2, name).toBeLessThanOrEqual(v.w);
    for (const t of L.track) {
      expect(t.y + t.h / 2, name).toBeLessThan(L.try.y - L.try.h / 2);
      expect(t.y - t.h / 2, name).toBeGreaterThan(board.y + board.h / 2);
    }
  });
});

it('records the smallest target at 390 × 844: 100 units, 50.8 CSS pixels', () => {
  const smallest = Math.min(...targetsOf(casesLayout(UPRIGHT_VIEWS.phone)).map((t) => Math.min(t.w, t.h)));
  expect(smallest).toBe(100);
  expect(thumbPx(smallest)).toBe(50.8);
});
