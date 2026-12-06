import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { thumbPx, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { layout, type Box, type Layout } from './layout';

const views = {
  ...UPRIGHT_VIEWS,
  short: computeView(390, 625, NO_INSETS, true),
  sideways: captionPlace(computeView(844, 390), true).game,
  tablet: computeView(1024, 768),
};
const targets = (boxes: Box[], what = 't') => boxes.map((b, i) => ({ what: `${what}${i}`, ...b }));
/** Every target: four piles and the edge on every tray, each seesaw's Share, and the buttons. */
const all = (l: Layout) => [
  ...l.seesaws.flatMap((s, i) => [
    ...s.trays.flatMap((t, j) => targets([...t.piles, t.strip], `seesaw ${i} tray ${j} `)),
    ...targets([s.share, s.double], `share ${i} `),
  ]),
  ...targets(l.buttons, 'button '),
];

describe.each(Object.entries(views))('Box Balance on %s', (_, view) => {
  it.each([1, 2, 3])('fits %i seesaws with piles, tray edges, Share, the note and the buttons', (n) => {
    const l = layout(view, n);
    expect(l.seesaws).toHaveLength(n);
    expect(uprightProblems(view, all(l), 64)).toEqual([]);
    // The note and the bar sit apart from every target.
    expect(
      uprightProblems(view, [...all(l), ...targets([l.note], 'note'), ...targets([l.bar], 'bar')], 64),
    ).toEqual([]);
    const caption = captionPlace(view, true);
    if (view.upright && caption.mode === 'bubble') {
      const bottom = Math.max(...[...all(l), ...targets([l.note])].map((b) => b.y + b.h / 2));
      expect(bottom).toBeLessThanOrEqual(caption.band!.y);
    }
    // Piles are 80 units on the taller upright screens and never under 64.
    const smallest = Math.min(...l.seesaws.flatMap((s) => s.trays.flatMap((t) => t.piles.map((p) => p.h))));
    expect(smallest).toBeGreaterThanOrEqual(view.upright && view.h > 1300 ? 80 : 64);
    expect(l.seesaws[0].trays[0].piles.length).toBeGreaterThanOrEqual(n === 3 ? 3 : 4);
  });
});

it('gives every pile, tray edge and button a comfortable 44 CSS px at 390 × 844', () => {
  const l = layout(UPRIGHT_VIEWS.phone, 2);
  const smallest = Math.min(...all(l).map((b) => Math.min(b.w, b.h)));
  expect(thumbPx(smallest)).toBe(44.7);
});
