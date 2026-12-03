import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, thumbPx, type Target } from '../upright-check';
import { LEVEL_BOARDS, packLayout, type Box } from './logic';

const t = (what: string, b: Box): Target => ({ what, ...b });

const upright = { ...UPRIGHT_VIEWS, ipad: computeView(768, 1024, NO_INSETS, true) };
const sideways = {
  landscape: computeView(1024, 768),
  'phone sideways': computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  wide: computeView(1366, 768),
};

const shapes = [
  ...new Set(
    Object.values(LEVEL_BOARDS).flatMap((l) => l.boards.map((b) => `${b.stops.length}/${l.stamps.length}`)),
  ),
].map((s) => s.split('/').map(Number) as [number, number]);

function targets(l: NonNullable<ReturnType<typeof packLayout>>): Target[] {
  return [
    ...l.slots.map((b, i) => t(`slot ${i}`, b)),
    ...l.stamps.map((b, i) => t(`stamp ${i}`, b)),
    t('go', l.go),
  ];
}

describe.each(Object.entries({ ...upright, ...sideways }))('Pack & Unpack on %s', (name, v) => {
  it.each(shapes)('%i stops, %i stamps: every target fits, apart, clear of Home and the guide', (n, k) => {
    const l = packLayout(v, n, k);
    expect(l, name).not.toBeNull();
    expect(l!.upright).toBe(v.h > v.w);
    expect(uprightProblems(v, targets(l!))).toEqual([]);
  });
});

describe('Pack & Unpack sizes on the phone', () => {
  it('slots, stamps and Go are comfortable to a thumb at 390 × 844', () => {
    for (const [n, k] of shapes) {
      const l = packLayout(UPRIGHT_VIEWS.phone, n, k)!;
      for (const b of [...l.slots, ...l.stamps, l.go])
        expect(thumbPx(Math.min(b.w, b.h))).toBeGreaterThanOrEqual(52);
    }
  });
});
