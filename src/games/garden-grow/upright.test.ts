import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { UPRIGHT_VIEWS, uprightProblems, type Target } from '../upright-check';
import { CLOUD, gardenLayout, GRID_BED, PACKET, ROW_BED } from './logic';

/**
 * Garden Grow upright (docs/definitions/phone-portrait.md), levels 1–11's planting garden: the six beds, the rain cloud and
 * up to three seed packets are at least 100 units, apart, inside the view and clear of Home, help and the guide, in the row
 * and grid plans, on the phone views and a short one. Upright the row of six stands as two rows of three. (Level 8's big bed
 * takes a touch anywhere; levels 12–15 have their own scenes.)
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };
const box = (
  what: string,
  p: { x: number; y: number },
  b: { x: number; y: number; w: number; h: number },
): Target => ({
  what,
  x: p.x + b.x + b.w / 2,
  y: p.y + b.y + b.h / 2,
  w: b.w,
  h: b.h,
});

describe.each(Object.entries(views))('Garden Grow upright on %s', (_, v) => {
  it.each([
    ['row', false],
    ['grid', true],
  ] as const)('the %s of beds, the cloud and the packets stand apart', (_plan, grid) => {
    for (let packets = 0; packets <= 3; packets++) {
      const L = gardenLayout(v, grid, packets);
      expect(
        uprightProblems(v, [
          ...L.beds.map((b, i) => box(`bed ${i}`, b, grid ? GRID_BED : ROW_BED)),
          { what: 'cloud', ...L.cloud, ...CLOUD },
          ...L.packets.map((p) => ({ what: 'packet', ...p, ...PACKET })),
        ]),
      ).toEqual([]);
    }
  });
});
