import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { typingLayout } from './logic';

/**
 * Pond Typing upright (docs/definitions/phone-portrait.md): typed on a keyboard, so nothing is tapped, but the bubble, the
 * picture, the typed line and the key coach stay inside the view, apart and clear of Home, help and the guide, on the phone
 * views and a short one.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

describe.each(Object.entries(views))('Pond Typing upright on %s', (_, v) => {
  it('stacks the bubble, picture, line and coach clear of the corners', () => {
    const L = typingLayout(v.w, v.h);
    const box = (what: string, r: { x: number; y: number; w: number; h: number }) => ({
      what,
      x: r.x + r.w / 2,
      y: r.y + r.h / 2,
      w: r.w,
      h: r.h,
    });
    expect(
      uprightProblems(v, [
        box('bubble', L.bubble),
        box('picture', L.picture),
        box('line', L.line),
        box('coach', L.coach),
      ]),
    ).toEqual([]);
  });
});
