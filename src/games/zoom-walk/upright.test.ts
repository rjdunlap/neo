import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, thumbPx, type Target } from '../upright-check';
import { planOf, row, tickX, zoomLayout, type Box } from './logic';

const t = (what: string, b: Box): Target => ({ what, ...b });

const ipad = { ipad: computeView(768, 1024, NO_INSETS, true) };

const sideways = {
  landscape: computeView(1024, 768),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  wide: computeView(1366, 768),
};

describe.each(Object.entries({ ...UPRIGHT_VIEWS, ...ipad, ...sideways }))('Zoom Walk on %s', (name, v) => {
  it.each([1, 2, 3, 4, 5, 6, 7])(
    'level %i: every target fits, apart, clear of Home and the guide',
    (level) => {
      const l = zoomLayout(v, level);
      expect(l, name).not.toBeNull();
      expect(l!.upright).toBe(v.h > v.w);
      // Level 5 is grown-up only, so its cards may go under 100 (to 96); level 4 is also a school level.
      const min = level === 5 ? 64 : 100;
      const { first, last } = planOf(level);
      for (let s = first; s <= last; s++) {
        const handle = t(`handle at tick ${s}`, {
          x: tickX(l!, s),
          y: l!.track.y,
          w: l!.handle,
          h: l!.handle,
        });
        expect(uprightProblems(v, [handle], min)).toEqual([]);
        // Check sits under the slider upright at level 5: never under the handle.
        if (l!.check) expect(uprightProblems(v, [handle, t('check', l!.check)], min)).toEqual([]);
      }
      const fixed = [
        ...l!.cards.map((c, i) => t(`card ${i}`, c)),
        ...(l!.check ? [t('check', l!.check)] : []),
      ];
      expect(uprightProblems(v, fixed, min)).toEqual([]);
      for (let p = first; p <= last; p++) {
        const touch = row(l!.scene, p, last, first).touch.map((x) => t(`thing ${x.stop} at ${p}`, x.box));
        expect(uprightProblems(v, touch, min)).toEqual([]);
      }
    },
  );
});

describe('Zoom Walk sizes on the phone', () => {
  it('records the smallest target at 390 x 844', () => {
    let smallest = Infinity;
    for (const level of [1, 2, 3, 4, 6, 7]) {
      const l = zoomLayout(UPRIGHT_VIEWS.phone, level)!;
      const boxes: Box[] = [
        { x: 0, y: 0, w: l.handle, h: l.handle },
        ...l.cards,
        ...(l.check ? [l.check] : []),
      ];
      const { first, last } = planOf(level);
      for (let p = first; p <= last; p++) boxes.push(...row(l.scene, p, last, first).touch.map((x) => x.box));
      for (const b of boxes) smallest = Math.min(smallest, thumbPx(Math.min(b.w, b.h)));
    }
    console.log(`Zoom Walk smallest target at 390x844: ${smallest} CSS px`);
    expect(smallest).toBeGreaterThanOrEqual(52);
  });

  it('keeps level 5 (grown-up only) at least 96 units, about 48 CSS px', () => {
    const l = zoomLayout(UPRIGHT_VIEWS.phone, 5)!;
    for (const b of [...l.cards, l.check!]) expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(96);
  });
});
