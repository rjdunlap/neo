import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { UPRIGHT_VIEWS, uprightProblems, type Target } from '../upright-check';
import {
  BOARD_W,
  boardLayout,
  fallFootprint,
  GRAB_R,
  GRASS,
  PAD,
  padSpots,
  PLANS,
  roundLines,
  SLING,
  TRAY,
} from './logic';

/**
 * Block Topple upright (docs/definitions/phone-portrait.md): the 860-wide board is scaled to the 768-wide phone, the ball's
 * grab circle stays over 100 units, every stack, fall and level 5's tray stay inside the view, and level 5's number pads keep
 * their 110 units in a row below the board, clear of Home, help and the guide, on the phone views and a short one.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

describe.each(Object.entries(views))('Block Topple upright on %s', (_, v) => {
  const o = boardLayout(v);
  const screen = (x: number, y: number) => ({ x: o.x + x * o.scale, y: o.y + y * o.scale });

  it('scales the board to the width and keeps the grab circle and the pads big and clear', () => {
    expect(o.x + BOARD_W * o.scale).toBeLessThanOrEqual(v.w);
    const pads = padSpots(v);
    const padTargets: Target[] = pads.spots.map((p, i) => ({
      what: `pad ${i}`,
      // The pad layer is a child of the board, scaled by `pads.scale`.
      ...screen(p.x * pads.scale, p.y * pads.scale),
      w: PAD,
      h: PAD,
    }));
    const tray = screen((TRAY.x0 + TRAY.x1) / 2, (TRAY.y0 + TRAY.y1) / 2);
    expect(
      uprightProblems(v, [
        {
          what: 'grab circle',
          ...screen(SLING.x, SLING.y),
          w: 2 * GRAB_R * o.scale,
          h: 2 * GRAB_R * o.scale,
        },
        ...padTargets,
      ]),
    ).toEqual([]);
    // The pads stand below the tray, not on it.
    for (const p of padTargets)
      expect(p.y - PAD / 2).toBeGreaterThan(tray.y + ((TRAY.y1 - TRAY.y0) / 2) * o.scale);
  });

  it.each(PLANS.map((_p, i) => i + 1))('level %i: every stack and fall stays inside the view', (level) => {
    for (let seed = 1; seed <= 10; seed++)
      for (const line of roundLines(level, new Rng(seed)))
        for (const s of line.stacks) {
          const f = fallFootprint(s, 0);
          const a = screen(f.x0, f.y0),
            b = screen(f.x1, Math.max(f.y1, GRASS));
          expect(a.x).toBeGreaterThanOrEqual(0);
          expect(b.x).toBeLessThanOrEqual(v.w);
          expect(b.y).toBeLessThanOrEqual(v.h);
        }
  });
});
