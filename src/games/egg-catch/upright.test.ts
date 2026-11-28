import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { BIN_HIT, eggLayout, GATE_HIT, GO_RADIUS, HEN_HIT_UP, LEVELS, planFor } from './logic';

/**
 * Egg Catch held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * upright phone views and a short one. The boxes come from `eggLayout`, which the scene places the hens, the gates, the
 * green arrow, the bins and the sorting gate's peg with. The catching levels steer the basket by a touch anywhere low on
 * the screen, so their only targets are the hens on the tap level.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const levels = [
  ...new Set((Object.keys(LEVELS) as Band[]).flatMap((band) => levelsInOrder(rangeFor(LEVELS, band)))),
].sort((a, b) => a - b);

function targets(level: number, w: number, h: number): Target[] {
  const plan = planFor(level);
  const L = eggLayout(plan, w, h, true);
  if (plan.oneHen || plan.mode === 'catch' || plan.mode === 'brown' || plan.mode === 'lane') return [];
  if (plan.mode === 'tap')
    return L.lanes.map((x, i) => square(`hen ${i + 1}`, { x, y: L.shelfY - HEN_HIT_UP }, 2 * L.henHit));
  const out: Target[] = L.route.gate.map((g, i) => square(`gate ${i + 1}`, g, 2 * GATE_HIT));
  if (plan.mode === 'predict')
    out.push(...L.route.bin.map((b, i) => ({ what: `bin ${i + 1}`, x: b.x, y: b.y, ...BIN_HIT })));
  else out.push(square('green arrow', L.go, 2 * GO_RADIUS));
  if (plan.mode === 'sorter') out.push(square('sorting gate peg', L.peg, 2 * GATE_HIT));
  return out;
}

describe.each(Object.entries(views))('Egg Catch upright on %s', (_, v) => {
  it.each(levels)('level %i: its targets fit and are clear', (level) => {
    expect(uprightProblems(v, targets(level, v.w, v.h))).toEqual([]);
  });

  it.each(levels)('level %i: the basket and hay stand clear of the guide corner, under the hens', (level) => {
    const L = eggLayout(planFor(level), v.w, v.h, true);
    expect(L.floor + 60).toBeLessThanOrEqual(v.h - 170);
    expect(L.shelfY).toBeLessThan(L.floor - 400);
    for (const b of L.route.bin) expect(b.y + 60).toBeLessThanOrEqual(v.h - 170);
    // The routing board sits in the middle of a tall screen, not under the hen at the top.
    if (v.h > 1300) expect(L.top).toBeGreaterThan(300);
  });
});

describe('Egg Catch sideways keeps its places', () => {
  it('hens at 152, ground at the bottom edge, board from 210', () => {
    const L = eggLayout(planFor(4), 1024, 768);
    expect([L.shelfY, L.floor, L.top, L.go.x, L.go.y]).toEqual([152, 698, 210, 929, 95]);
    expect(L.route.bin[0].y).toBe(678);
  });
});
