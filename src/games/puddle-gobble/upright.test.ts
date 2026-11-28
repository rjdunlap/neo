import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  beachLayout,
  fieldFor,
  LEVELS,
  makeBoard,
  MAX_HELD,
  PAIL_BOX,
  pailSpots,
  placeOn,
  planFor,
  puddleStart,
  stripLook,
  stripSpan,
  stripToken,
  thingDiameter,
} from './logic';

/**
 * Puddle Gobble held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * upright phone views and a short one. The puddle goes wherever a finger touches, so the beach's things are places to
 * reach rather than buttons: they lie on the field, clear of Home, help and the guide corner. The buttons are the pails
 * (a tap tips one back) and, on the pail levels, the sum strip's tokens (a tap lets one go), checked with five held.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const levels = [
  ...new Set((Object.keys(LEVELS) as Band[]).flatMap((band) => levelsInOrder(rangeFor(LEVELS, band)))),
].sort((a, b) => a - b);

describe.each(Object.entries(views))('Puddle Gobble upright on %s', (_, v) => {
  it.each(levels)('level %i: pails and strip tokens fit and are clear', (level) => {
    const plan = planFor(level);
    const f = fieldFor(plan, v, true);
    const out: Target[] = pailSpots(plan, f).map((p, i) => ({
      what: `pail ${i + 1}`,
      x: p.x,
      y: p.y - 10,
      w: PAIL_BOX,
      h: PAIL_BOX,
    }));
    if (plan.mode === 'pail') {
      const S = stripLook(true);
      const size = stripToken(plan) + 12;
      let x = stripSpan(plan, MAX_HELD, v.w, true).x0 + S.chip;
      for (let k = 0; k < MAX_HELD; k++) {
        out.push({ what: `token ${k + 1}`, x: x + S.gap + (size - 12) / 2, y: S.y, w: size - 1e-3, h: size });
        x += S.gap + size - 12;
      }
      expect(stripSpan(plan, MAX_HELD, v.w, true).x1).toBeLessThanOrEqual(v.w);
    }
    expect(uprightProblems(v, out)).toEqual([]);
  });

  it.each(levels)('level %i: the beach lies on the field, clear of Home, help and the guide', (level) => {
    const plan = planFor(level);
    const f = fieldFor(plan, v, true);
    for (const seed of [1, 2, 3, 4, 5]) {
      const board = makeBoard(plan, new Rng(seed));
      const placed = beachLayout(board, new Rng(seed), { w: v.w, h: v.h }, true);
      const things: Target[] = placed.map((p) => {
        const t = board.things.find((x) => x.id === p.id)!;
        return square(`thing ${p.id}`, placeOn(f, p), thingDiameter(plan, t));
      });
      // Things are places to steer to, not buttons: size and spacing are the beach's own rules; here only the clearances.
      expect(uprightProblems(v, things, 0).filter((m) => !m.includes('overlaps'))).toEqual([]);
      const start = puddleStart(plan, f, { w: v.w, h: v.h }, true);
      expect(start.y).toBeGreaterThan(f.y0);
      expect(start.y).toBeLessThan(f.y1);
    }
  });
});
