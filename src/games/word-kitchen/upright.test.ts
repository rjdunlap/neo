import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, thumbPx, type Target } from '../upright-check';
import { LEVEL_BOARDS, kitchenLayout, type Box } from './logic';

const t = (what: string, b: Box): Target => ({ what, ...b });

const upright = { ...UPRIGHT_VIEWS, ipad: computeView(768, 1024, NO_INSETS, true) };
const sideways = {
  landscape: computeView(1024, 768),
  'phone sideways': computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  wide: computeView(1366, 768),
};

const racks = [...new Set(Object.values(LEVEL_BOARDS).flatMap((l) => l.boards.map((b) => b.rack.length)))];

function targets(l: NonNullable<ReturnType<typeof kitchenLayout>>): Target[] {
  return [
    ...l.cards.map((b, i) => t(`order ${i}`, b)),
    ...l.slots.map((b, i) => t(`tray ${i}`, b)),
    t('back arrow', l.back),
    ...l.tiles.map((b, i) => t(`tile ${i}`, b)),
  ];
}

describe.each(Object.entries({ ...upright, ...sideways }))('Word Kitchen on %s', (name, v) => {
  it.each(racks)('a rack of %i: every target fits, apart, clear of Home and the guide', (n) => {
    const l = kitchenLayout(v, n);
    expect(l, name).not.toBeNull();
    expect(l!.upright).toBe(v.h > v.w);
    expect(uprightProblems(v, targets(l!))).toEqual([]);
  });
});

describe('Word Kitchen sizes on the phone', () => {
  it('tiles, tray slots and the back arrow are comfortable to a thumb at 390 × 844', () => {
    for (const n of racks) {
      const l = kitchenLayout(UPRIGHT_VIEWS.phone, n)!;
      for (const b of [...l.tiles, ...l.slots, l.back])
        expect(thumbPx(Math.min(b.w, b.h))).toBeGreaterThanOrEqual(52);
    }
  });
});
