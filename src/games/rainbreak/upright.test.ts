import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, thumbPx, type Target } from '../upright-check';
import { LAYOUTS, planRound, rainLayout, type Box } from './logic';

const t = (what: string, b: Box): Target => ({ what, ...b });

const upright = { ...UPRIGHT_VIEWS, ipad: computeView(768, 1024, NO_INSETS, true) };
const sideways = {
  landscape: computeView(1024, 768),
  phone: computeView(844, 390),
  notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  wide: computeView(1366, 768),
};

const plans = Object.keys(LAYOUTS).flatMap((k) => [0.1, 0.9].map((r) => planRound(Number(k), () => r)));

function targets(l: NonNullable<ReturnType<typeof rainLayout>>): Target[] {
  return [
    t('cloud', l.cloud),
    ...l.spots.map((b, i) => t(`circle ${i}`, b)),
    ...l.book.map((b, i) => t(`book ${i}`, b)),
    ...l.word.map((b, i) => t(`word ${i}`, b)),
    ...l.tiles.map((b, i) => t(`tile ${i}`, b)),
  ];
}

describe.each(Object.entries({ ...upright, ...sideways }))('Rainbreak on %s', (name, v) => {
  it.each(plans.map((p) => [`level ${p.level} ${p.fanDir > 0 ? 'as authored' : 'mirrored'}`, p] as const))(
    '%s: every target fits, apart, clear of Home and the guide',
    (_, plan) => {
      const l = rainLayout(v, plan);
      expect(l, name).not.toBeNull();
      expect(l!.upright).toBe(v.h > v.w);
      expect(uprightProblems(v, targets(l!))).toEqual([]);
    },
  );
});

describe('Rainbreak sizes on the phone', () => {
  it('letter tiles are comfortable to a thumb at 390 × 844', () => {
    const l = rainLayout(UPRIGHT_VIEWS.phone, plans[2])!;
    expect(thumbPx(l.tiles[0].w)).toBeGreaterThanOrEqual(52);
  });
});

describe('Rainbreak two paths', () => {
  it.each(Object.entries({ ...upright, ...sideways }))(
    'on %s the bridge lies between the high and low circles, across its lanes',
    (_, v) => {
      for (const plan of plans.filter((p) => p.upper.length)) {
        const l = rainLayout(v, plan)!;
        const b = l.bridge!;
        const spotH = l.spots[0].h;
        expect(b.y - b.h / 2).toBeGreaterThanOrEqual(l.rowY.high + spotH / 2);
        expect(b.y + b.h / 2).toBeLessThanOrEqual(l.rowY.low - spotH / 2);
        expect(l.rowY.low).toBeLessThan(l.pathY - 26);
        expect(l.rowY.high).toBeGreaterThan(l.cloud.y + l.cloud.h / 2);
        for (const lane of plan.upper) {
          expect(l.laneX[lane]).toBeGreaterThan(b.x - b.w / 2);
          expect(l.laneX[lane]).toBeLessThan(b.x + b.w / 2);
        }
        plan.spots.forEach((_, i) => expect(l.spots[i].y).toBe(l.rowY[plan.rows[i]]));
      }
    },
  );

  it('grown-up circles are comfortable to a thumb at 390 × 844', () => {
    const l = rainLayout(
      UPRIGHT_VIEWS.phone,
      plans.find((p) => p.upper.length)!,
    )!;
    expect(thumbPx(l.spots[0].w)).toBeGreaterThanOrEqual(44);
  });
});
