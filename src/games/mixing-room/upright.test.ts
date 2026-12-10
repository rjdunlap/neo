import { describe, expect, it } from 'vitest';
import { computeView } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { thumbPx, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { layout, type Box, type Layout } from './layout';
import { CASES } from './logic';

const views = {
  ...UPRIGHT_VIEWS,
  sideways: captionPlace(computeView(844, 390), true).game,
  tablet: computeView(1024, 768),
};
const targets = (boxes: Box[], what: string) => boxes.map((b, i) => ({ what: `${what}${i}`, ...b }));
/** Every target: the sample card, each jar and the three buttons. */
const all = (l: Layout) => [
  ...targets([l.sample], 'sample'),
  ...targets(l.jars, 'jar '),
  ...targets(l.buttons, 'button '),
];

describe.each(Object.entries(views))('Mixing Room on %s', (_, view) => {
  it.each([4, 6])('fits %i jars, the sample, the vat, the note and the buttons', (n) => {
    const l = layout(view, n);
    expect(l.jars).toHaveLength(n);
    expect(uprightProblems(view, all(l), 64)).toEqual([]);
    // The vat and the note sit apart from every target.
    expect(
      uprightProblems(view, [...all(l), ...targets([l.vat], 'vat'), ...targets([l.note], 'note')], 64),
    ).toEqual([]);
    const caption = captionPlace(view, true);
    if (view.upright && caption.mode === 'bubble') {
      const bottom = Math.max(...[...all(l), ...targets([l.note], 'note')].map((b) => b.y + b.h / 2));
      expect(bottom).toBeLessThanOrEqual(caption.band!.y);
    }
    // A whole jar card stays at least 120 units, room for its glass and its counts.
    expect(Math.min(...l.jars.map((j) => Math.min(j.w, j.h)))).toBeGreaterThanOrEqual(120);
  });
});

it('gives every jar and button at least 44 CSS px at 390 × 844 across levels 1–3', () => {
  for (const level of [1, 2, 3]) {
    const l = layout(UPRIGHT_VIEWS.phone, CASES[level][0].jars.length);
    const smallest = Math.min(...all(l).map((b) => Math.min(b.w, b.h)));
    expect(thumbPx(smallest)).toBe(48.8);
  }
});
