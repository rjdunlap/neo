import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, thumbPx, type Target } from '../upright-check';
import { MAPS, planRound, trailLayout, type Box } from './logic';

const t = (what: string, b: Box): Target => ({ what, ...b });

const upright = { ...UPRIGHT_VIEWS, ipad: computeView(768, 1024, NO_INSETS, true) };
const sideways = {
  landscape: computeView(1024, 768),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  wide: computeView(1366, 768),
};

const plans = Object.keys(MAPS).flatMap((k) => [0.1, 0.9].map((r) => planRound(Number(k), () => r)));

function targets(l: NonNullable<ReturnType<typeof trailLayout>>): Target[] {
  return [
    t('go', l.go),
    t('back arrow', l.undo),
    ...l.cells.flatMap((col, c) => col.map((b, r) => t(`square ${c},${r}`, b))),
    ...l.word.map((b, i) => t(`word ${i}`, b)),
    ...l.tiles.map((b, i) => t(`tile ${i}`, b)),
  ];
}

describe.each(Object.entries({ ...upright, ...sideways }))('Word Trails on %s', (name, v) => {
  it.each(plans.map((p) => [`level ${p.level} ${p.start.word}`, p] as const))(
    '%s: every target fits, apart, clear of Home and the guide',
    (_, plan) => {
      const l = trailLayout(v, plan);
      expect(l, name).not.toBeNull();
      expect(l!.upright).toBe(v.h > v.w);
      expect(uprightProblems(v, targets(l!))).toEqual([]);
    },
  );
});

describe('Word Trails sizes on the phone', () => {
  it('map squares and letter tiles are comfortable to a thumb at 390 × 844', () => {
    const l = trailLayout(UPRIGHT_VIEWS.phone, plans[4])!;
    expect(thumbPx(l.cells[0][0].w)).toBeGreaterThanOrEqual(52);
    expect(thumbPx(l.tiles[0].w)).toBeGreaterThanOrEqual(52);
  });
});
