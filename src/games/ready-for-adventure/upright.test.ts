import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { makeRound, readyLayout, type Rect } from './logic';
import { reviseLayout } from './revise';

/**
 * Ready for Adventure held upright (chunk 31, docs/definitions/phone-portrait.md): levels 1–4 (every level it has) on the
 * upright phone views and a short one. The boxes come from `readyLayout` and `reviseLayout`, which the scenes place every
 * object, the bag, the shelf and Check with.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };
const box = (what: string, r: Rect): Target => ({ what, x: r.x + r.w / 2, y: r.y + r.h / 2, w: r.w, h: r.h });

describe.each(Object.entries(views))('Ready for Adventure upright on %s', (_, v) => {
  it.each([1, 2, 3])('level %i: the objects and the bag fit and are clear', (level) => {
    for (let seed = 1; seed <= 12; seed++) {
      const round = makeRound(level, new Rng(seed));
      const l = readyLayout(v, level, round.order);
      expect(l, `seed ${seed}`).not.toBeNull();
      expect(
        uprightProblems(v, [...l!.slots.map((s, i) => box(`object ${i + 1}`, s)), box('bag', l!.bag)]),
      ).toEqual([]);
    }
  });

  it('level 4: the bench, the shelf, the bag and Check fit and are clear', () => {
    const l = reviseLayout(v);
    expect(l).not.toBeNull();
    expect(
      uprightProblems(v, [
        ...l!.slots.map((s, i) => box(`bench ${i + 1}`, s)),
        ...l!.shelf.map((s, i) => box(`shelf ${i + 1}`, s)),
        box('bag', l!.bag),
        box('Check', l!.check),
      ]),
    ).toEqual([]);
  });
});
