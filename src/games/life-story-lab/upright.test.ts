import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { BASKET, CAMERA, HANDLE, lifeLayout, xAtT } from './logic';

/** Life Story Lab layout: the ribbon handle at both ends and the camera (level 2) or basket (level 1) stand apart, inside, clear of the chrome. */
const views = {
  ...UPRIGHT_VIEWS,
  short: computeView(375, 601, NO_INSETS, true),
  'landscape 1024x768': computeView(1024, 768),
  'phone landscape 844x390': computeView(844, 390),
};

describe.each(Object.entries(views))('Life Story Lab layout on %s', (_, v) => {
  it.each([
    [1, false, 'basket', BASKET],
    [2, true, 'camera', CAMERA],
  ] as const)(
    'level %i: the handle at both ends and the %s are big enough, inside and apart',
    (_l, snaps, name, size) => {
      const L = lifeLayout(v, snaps);
      for (const t of [0, 1]) {
        expect(
          uprightProblems(v, [
            square(`handle t=${t}`, { x: xAtT(L, t), y: L.ribbon.y }, HANDLE),
            square(name, L.button, size),
          ]),
        ).toEqual([]);
      }
    },
  );

  it('the ribbon runs left to right with room to slide', () => {
    const L = lifeLayout(v, true);
    expect(L.ribbon.x1 - L.ribbon.x0).toBeGreaterThan(HANDLE);
  });
});
