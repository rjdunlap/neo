import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, thumbPx, type Target } from '../upright-check';
import { SIDES, herdLayout, planRound, type Box } from './logic';

const t = (what: string, b: Box): Target => ({ what, ...b });

const upright = { ...UPRIGHT_VIEWS, ipad: computeView(768, 1024, NO_INSETS, true) };
const sideways = {
  landscape: computeView(1024, 768),
  'phone sideways': computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  wide: computeView(1366, 768),
};

const plans = [1, 2, 3, 4].flatMap((lv) => [0.1, 0.9].map((r) => planRound(lv, () => r)));

function targets(l: NonNullable<ReturnType<typeof herdLayout>>, stumps: number[]): Target[] {
  return [
    t('back arrow', l.back),
    ...SIDES.map((s) => t(`${s} bell`, l.bells[s])),
    ...l.tiles.map((b, i) => t(`tile ${i}`, b)),
    ...stumps.map((s) => t(`stump ${s}`, l.cells[s])),
  ];
}

describe.each(Object.entries({ ...upright, ...sideways }))('Word Herd on %s', (name, v) => {
  it.each(plans.map((p) => [`level ${p.level} rack ${p.board.rack.join('')}`, p] as const))(
    '%s: every target fits, apart, clear of Home and the guide',
    (_, p) => {
      const l = herdLayout(v, p.board.rack.length);
      expect(l, name).not.toBeNull();
      expect(l!.upright).toBe(v.h > v.w);
      expect(uprightProblems(v, targets(l!, p.board.stumps))).toEqual([]);
    },
  );
});

describe('Word Herd sizes on the phone', () => {
  it('tiles, bells, stumps and the back arrow are comfortable to a thumb at 390 × 844', () => {
    for (const p of plans) {
      const l = herdLayout(UPRIGHT_VIEWS.phone, p.board.rack.length)!;
      for (const b of [
        ...l.tiles,
        ...Object.values(l.bells),
        l.back,
        ...p.board.stumps.map((s) => l.cells[s]),
      ])
        expect(thumbPx(Math.min(b.w, b.h))).toBeGreaterThanOrEqual(52);
    }
  });
});
