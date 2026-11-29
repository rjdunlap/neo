import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { dotLayout, GAP, LEVELS, planFor, UNDO_H, UNDO_W } from './logic';

/**
 * Dot Link held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * upright phone views and a short one. The boxes come from `dotLayout`, which the scene places the board, its sign and
 * Undo with. A finger is caught by the nearest dot, so each dot's box is the square it owns on the board (one gap
 * across), and those squares tile the board without overlapping.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const levels = [
  ...new Set((Object.keys(LEVELS) as Band[]).flatMap((band) => levelsInOrder(rangeFor(LEVELS, band)))),
].sort((a, b) => a - b);

describe.each(Object.entries(views))('Dot Link upright on %s', (_, v) => {
  it.each(levels)('level %i: the dots and Undo fit and are clear', (level) => {
    const plan = planFor(level);
    const L = dotLayout(plan, v.w, v.h, true);
    const pitch = GAP * L.fit;
    const out: Target[] = [];
    for (let r = 0; r < plan.rows; r++)
      for (let c = 0; c < plan.cols; c++)
        out.push({
          what: `dot ${r},${c}`,
          x: L.board.x + c * pitch,
          y: L.board.y + r * pitch,
          w: pitch - 1e-3,
          h: pitch - 1e-3,
        });
    if (plan.mode === 'garden') out.push({ what: 'Undo', ...L.undo, w: UNDO_W, h: UNDO_H });
    expect(uprightProblems(v, out)).toEqual([]);
  });

  it.each(levels)('level %i: the sign stays on the screen, off the board', (level) => {
    const plan = planFor(level);
    const L = dotLayout(plan, v.w, v.h, true);
    const right = L.board.x + (plan.cols - 0.5) * GAP * L.fit;
    if (plan.mode === 'two') expect(L.sign.x - 105).toBeGreaterThanOrEqual(right);
    if (L.above) expect(L.sign.y - 75).toBeGreaterThanOrEqual(210);
  });
});
