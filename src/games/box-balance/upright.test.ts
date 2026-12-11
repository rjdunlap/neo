import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { captionPlace } from '../../ui/caption-layout';
import { thumbPx, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { barPlaces, layout, type Box, type Layout } from './layout';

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

describe.each(Object.entries(views))('Box Balance with four seesaws on %s', (name, view) => {
  const l = layout(view, 4);
  const board = l.seesaws.flatMap((s, i) => [
    ...s.trays.flatMap((t, j) => targets([...t.piles, t.strip], `seesaw ${i} tray ${j} `)),
    ...targets([s.share], `share ${i} `),
  ]);
  const chrome = [...targets(l.buttons, 'button '), ...targets([l.note], 'note'), ...targets([l.bar], 'bar')];

  it('slides only on the two short captioned phones', () => {
    expect(!!l.slide).toBe(name === 'captioned' || name === 'short');
  });

  it('keeps every target at least 64 units and apart, with the board inside its window', () => {
    expect(l.seesaws).toHaveLength(4);
    if (!l.slide) {
      expect(uprightProblems(view, [...board, ...chrome], 64)).toEqual([]);
      return;
    }
    const w = l.slide;
    // The board's own targets, on a view as tall as the board, then the chrome on its own.
    expect(uprightProblems({ w: view.w, h: view.h + w.maxY }, board, 64)).toEqual([]);
    expect(uprightProblems(view, chrome, 64)).toEqual([]);
    // The window sits under the note and over the buttons and the caption.
    expect(w.top).toBeGreaterThanOrEqual(l.note.y + l.note.h / 2);
    expect(w.bottom).toBeLessThanOrEqual(Math.min(...l.buttons.map((b) => b.y - b.h / 2)));
    const caption = captionPlace(view, true);
    if (caption.mode === 'bubble') expect(w.bottom).toBeLessThanOrEqual(caption.band!.y);
    // Unslid, the first seesaw starts in the window; slid all the way, the last ends in it.
    expect(Math.min(...board.map((b) => b.y - b.h / 2))).toBeGreaterThanOrEqual(w.top);
    expect(Math.max(...board.map((b) => b.y + b.h / 2)) - w.maxY).toBeLessThanOrEqual(w.bottom);
    // The slide stays a little over one seesaw at most.
    expect(w.maxY).toBeGreaterThan(0);
    expect(w.maxY).toBeLessThan(200);
  });

  it('leaves room for each plank above the next seesaw’s piles', () => {
    for (let i = 1; i < 4; i++) {
      const above = l.seesaws[i - 1].pivot.y + 15;
      const next = Math.min(...l.seesaws[i].trays.flatMap((t) => t.piles.map((p) => p.y - p.h / 2)));
      expect(next).toBeGreaterThanOrEqual(above);
    }
  });

  it('keeps four tags on the bar clear of the move count', () => {
    const places = barPlaces(l.bar, 4);
    // The count is about 150 units wide; each tag's box icon reaches about 50 units left of the tag's place.
    expect(places.tags[0] - 50).toBeGreaterThan(places.moves + 75);
    expect(places.tags[3] + 52).toBeLessThanOrEqual(l.bar.w / 2);
  });
});

describe.each(Object.entries(views))('Box Balance level 7 on %s', (_, view) => {
  const l = layout(view, 2);

  it('keeps Same on both and Share at least 64 units and apart, with the other targets', () => {
    expect(uprightProblems(view, all(l), 64)).toEqual([]);
  });

  it('fits nine number tiles in one row over each seesaw, clear of the chrome and the caption', () => {
    for (const [i, s] of l.seesaws.entries()) {
      expect(s.tiles).toHaveLength(9);
      // The row over a seesaw lies over its own piles; it must clear everything else on the screen.
      const rest = [
        ...targets(l.buttons, 'button '),
        ...targets([l.note], 'note'),
        ...targets([l.bar], 'bar'),
        ...l.seesaws.flatMap((o, j) => targets([o.share, o.double], `middle ${j} `)),
        ...l.seesaws
          .filter((_, j) => j !== i)
          .flatMap((o, j) => o.trays.flatMap((t, k) => targets([...t.piles, t.strip], `other ${j} ${k} `))),
      ];
      expect(uprightProblems(view, [...targets(s.tiles, 'tile '), ...rest], 64)).toEqual([]);
      const caption = captionPlace(view, true);
      if (view.upright && caption.mode === 'bubble')
        expect(Math.max(...s.tiles.map((b) => b.y + b.h / 2))).toBeLessThanOrEqual(caption.band!.y);
    }
  });
});
