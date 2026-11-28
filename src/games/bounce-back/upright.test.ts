import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS } from '../upright-check';
import { courtBox, UPRIGHT_TABLE_H } from './logic';

/**
 * Bounce Back held upright (chunk 31, docs/definitions/phone-portrait.md). A finger anywhere on its half of the table
 * steers a paddle (a touch anywhere on the lap levels), so the table itself is the target: it runs nearly the whole
 * width, sits in the middle of a tall screen clear of Home, help and the guide corner, and stays about as tall as it is
 * wide so a rally plays as it does sideways. The score row sits just above it. Every level uses the same table.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

describe.each(Object.entries(views))('Bounce Back upright on %s', (_, v) => {
  const b = courtBox(v.w, v.h, true);
  it('the table fits, clear of Home, help and the guide', () => {
    const table = {
      what: 'table',
      x: (b.x0 + b.x1) / 2,
      y: (b.y0 + b.y1) / 2,
      w: b.x1 - b.x0,
      h: b.y1 - b.y0,
    };
    // The drawn rim runs 14 past the box.
    expect(uprightProblems(v, [{ ...table, w: table.w + 28, h: table.h + 28 }])).toEqual([]);
  });
  it('is wide and about square, in the middle of the screen', () => {
    expect(b.x1 - b.x0).toBeGreaterThanOrEqual(600);
    expect(b.y1 - b.y0).toBeGreaterThanOrEqual(560);
    expect(b.y1 - b.y0).toBeLessThanOrEqual(UPRIGHT_TABLE_H);
    expect(Math.abs((b.y0 + b.y1) / 2 - v.h / 2)).toBeLessThan(120);
    expect(b.scoreY - 20).toBeGreaterThan(0);
  });
});

it('Bounce Back keeps its sideways table', () => {
  expect(courtBox(1024, 768)).toEqual({ x0: 180, x1: 984, y0: 90, y1: 728, scoreY: 52 });
});
