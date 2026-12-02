import { describe, expect, it } from 'vitest';
import { GUIDE_CORNER } from '../../creatures/home-layout';
import { computeView } from '../../engine/view';
import { twoLayout } from './logic';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';

describe('Frog Hop level 21 (Two frogs) upright and landscape fit', () => {
  it.each(Object.entries(UPRIGHT_VIEWS))('fits all 25 pads and sign cleanly on %s', (_, v) => {
    const L = twoLayout(v, GUIDE_CORNER.w);
    const targets: Target[] = L.pads.map((p, i) => ({
      what: `pad ${i}`,
      x: p.x,
      y: p.y,
      w: L.hit.w,
      h: L.hit.h,
    }));
    expect(uprightProblems(v, targets, 100)).toEqual([]);
    expect(L.sign.x).toBeGreaterThanOrEqual(115);
    expect(L.sign.x + L.sign.w).toBeLessThanOrEqual(v.w);
    expect(L.sign.y).toBeGreaterThanOrEqual(0);
    for (const p of L.pads) expect(L.sign.y + L.sign.h).toBeLessThanOrEqual(p.y - L.hit.h / 2);
  });

  it('fits on 844×390 phone landscape without overlap or guide collision', () => {
    const v = computeView(844, 390);
    const L = twoLayout(v, GUIDE_CORNER.w);
    expect(L.pads).toHaveLength(25);
    for (const p of L.pads) {
      expect(p.x - L.hit.w / 2).toBeGreaterThanOrEqual(0);
      expect(p.x + L.hit.w / 2).toBeLessThanOrEqual(v.w);
      expect(p.y - L.hit.h / 2).toBeGreaterThanOrEqual(0);
      expect(p.y + L.hit.h / 2).toBeLessThanOrEqual(v.h);
    }
  });
});
