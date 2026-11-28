import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { friendChoices, OPTION_HIT, wardrobeTray } from './logic';

/**
 * Weather Wardrobe upright (docs/definitions/phone-portrait.md): the tray's things to wear or sky cards (one to six), and
 * level 10's four things under the friends, are at least 100 units, apart, inside the view and clear of Home, help and the
 * guide, and the pet stands above the tray, on the phone views and a short one. (Levels 12 and 13 lay out their own rows.)
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

describe.each(Object.entries(views))('Weather Wardrobe upright on %s', (_, v) => {
  it.each([1, 2, 3, 4, 5, 6])('a tray of %i stands apart, under the pet', (n) => {
    const T = wardrobeTray(v, n);
    expect(
      uprightProblems(
        v,
        T.slots.map((s) => square('thing', s, OPTION_HIT)),
      ),
    ).toEqual([]);
    for (const s of T.slots) expect(s.y - OPTION_HIT / 2).toBeGreaterThanOrEqual(T.tray.y);
    expect(T.standY).toBeLessThan(T.tray.y);
  });

  it('level 10: the four things under the friends stand apart', () => {
    expect(
      uprightProblems(
        v,
        friendChoices(v).map((x) => square('thing', { x, y: v.h - 90 }, OPTION_HIT)),
      ),
    ).toEqual([]);
  });
});
