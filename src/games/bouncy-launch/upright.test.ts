import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { cloudAt, cloudCount, launchLayout, LEVELS, PAD_W, planFor } from './logic';

/**
 * Bouncy Launch held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * upright phone views and a short one. The boxes come from `launchLayout`, which the scene places the spring, the
 * landing line, the clouds, the round button and Pick a spring's three cards with. The grass starts at 0.78 of the
 * height, as the scene's backdrop draws it. A pull grabs the pet anywhere near it, and the number line (level 10) and the
 * planets (level 12) take a tap anywhere along the line, so those are not boxes here.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };
const HORIZON = 0.78;

const levels = [
  ...new Set((Object.keys(LEVELS) as Band[]).flatMap((band) => levelsInOrder(rangeFor(LEVELS, band)))),
].sort((a, b) => a - b);

function targets(level: number, w: number, h: number): Target[] {
  const plan = planFor(level);
  const L = launchLayout(w, h, h * HORIZON, true);
  const landX = (f: number) => L.strip.x0 + f * (L.strip.x1 - L.strip.x0);
  const out: Target[] = [square('round button', L.replay, 136)];
  if (plan.mode === 'predict' || plan.mode === 'between')
    for (let i = 0; i < cloudCount(plan); i++)
      out.push({
        what: `cloud ${i + 1}`,
        x: landX(cloudAt(plan, i)),
        y: L.strip.y - 20,
        w: PAD_W * 0.85,
        h: 100,
      });
  if (plan.mode === 'spring')
    for (let i = 0; i < 3; i++)
      out.push({
        what: `spring ${i + 1}`,
        x: w / 2 - 156 + i * 156,
        y: Math.max(175, L.seat.y - 310),
        w: 140,
        h: 112,
      });
  return out;
}

describe.each(Object.entries(views))('Bouncy Launch upright on %s', (_, v) => {
  it.each(levels)('level %i: its targets fit and are clear', (level) => {
    expect(uprightProblems(v, targets(level, v.w, v.h))).toEqual([]);
  });
  it('a full pull keeps the pet on the screen, and the clouds sit right of the spring', () => {
    const L = launchLayout(v.w, v.h, v.h * HORIZON, true);
    expect(L.seat.x - 170).toBeGreaterThanOrEqual(0);
    expect(L.strip.x0).toBeGreaterThan(L.seat.x + 60);
    // Every cloud, drawn whole, stays on the screen.
    expect(L.strip.x0 + 0.1 * (L.strip.x1 - L.strip.x0) - (PAD_W * 0.85) / 2).toBeGreaterThan(L.seat.x + 60);
    expect(L.strip.x0 + 0.9 * (L.strip.x1 - L.strip.x0) + PAD_W / 2).toBeLessThanOrEqual(v.w);
  });
});

it('Bouncy Launch keeps its sideways spring and line', () => {
  expect(launchLayout(1024, 768, 600)).toEqual({
    seat: { x: 210, y: 480 },
    strip: { x0: 380, x1: 944, y: 640 },
    replay: { x: 210, y: 632 },
  });
});
