import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  BOARD_H,
  BOARD_W,
  boardOrigin,
  FRIEND_MAX,
  FRIEND_MIN,
  GROW,
  growAt,
  LEVELS,
  MOUTH_Y,
  planFor,
  whereLayout,
  whereOrigin,
  type Box,
} from './logic';

/**
 * Vine Snip held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * three upright phone views, the captioned one and a short one. A snip is a stroke or tap anywhere, so what must fit is
 * the 720 by 600 board (never scaled; `boardOrigin` centres it), Grow back (`growAt`) and level 6's leaves, Snip, Again
 * and Done buttons (`whereLayout` on `whereOrigin`).
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const cases = (Object.keys(LEVELS) as Band[]).flatMap((band) =>
  levelsInOrder(rangeFor(LEVELS, band)).map((level) => [band, level] as const),
);

const at = (o: { x: number; y: number }, what: string, b: Box): Target => ({
  what,
  x: o.x + b.x + b.w / 2,
  y: o.y + b.y + b.h / 2,
  w: b.w,
  h: b.h,
});

describe.each(Object.entries(views))('Vine Snip upright on %s', (_, v) => {
  it.each(cases)('%s level %i: the board and its buttons fit and are clear', (_band, level) => {
    const where = `${Math.round(v.w)} x ${Math.round(v.h)}`;
    if (planFor(level).mode === 'where') {
      const o = whereOrigin(v);
      const l = whereLayout();
      const t = [
        ...l.leaves.map((b, i) => at(o, `leaf ${i + 1}`, b)),
        at(o, 'Snip', l.snip),
        at(o, 'Again', l.replay),
        at(o, 'Done', l.finish),
      ];
      expect(uprightProblems(v, t), where).toEqual([]);
      expect(o.x + BOARD_W, where).toBeLessThanOrEqual(v.w);
      return;
    }
    const o = boardOrigin(v);
    // The whole board in view, and the friends' catch band (their mouths, between the outermost friend places) clear.
    expect(o.x, where).toBeGreaterThanOrEqual(0);
    expect(o.x + BOARD_W, where).toBeLessThanOrEqual(v.w);
    expect(o.y + BOARD_H, where).toBeLessThanOrEqual(v.h);
    const band: Target = {
      what: 'the friends',
      x: o.x + (FRIEND_MIN + FRIEND_MAX) / 2,
      y: o.y + MOUTH_Y,
      w: FRIEND_MAX - FRIEND_MIN + 100,
      h: 200,
    };
    expect(uprightProblems(v, [band, square('Grow back', growAt(v), GROW)]), where).toEqual([]);
  });
});
