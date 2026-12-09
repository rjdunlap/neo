import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { targets, workshopLayout } from './logic';

/**
 * Recipe Workshop held upright (chunk 31, docs/definitions/phone-portrait.md): levels 1–5 (every level it has) on the
 * upright phone views and a short one. The boxes come from `workshopLayout`, which the scene places the card, the pots,
 * the toppers, the bowls, the spoon, Undo, Serve and the request bubbles with.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

describe.each(Object.entries(views))('Recipe Workshop upright on %s', (_, v) => {
  it.each([1, 2, 3, 4, 5])('level %i: every target fits and is clear', (level) => {
    const L = workshopLayout(v, level);
    expect(L).not.toBeNull();
    const boxes: Target[] = targets(L!).map((b, i) => ({
      what: `target ${i + 1}`,
      x: b.x + b.w / 2,
      y: b.y + b.h / 2,
      w: b.w,
      h: b.h,
    }));
    expect(uprightProblems(v, boxes)).toEqual([]);
  });
});

it('Recipe Workshop keeps its sideways layout', () => {
  const L = workshopLayout(computeView(1024, 768), 1)!;
  expect(L.bowls[0]).toEqual({ x: 362, y: 400, w: 300, h: 200 });
});
