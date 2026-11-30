import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { layout } from './layout';

/**
 * Little Loom held upright (chunk 31, docs/definitions/phone-portrait.md): levels 1–5 on the upright phone views and a
 * short one, with the controls each level shows (as the scene's `resize` puts them), against the loom's frame and the
 * sample cloth, neither of which takes a touch.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

describe.each(Object.entries(views))('Little Loom upright on %s', (_, v) => {
  const l = layout(v);
  const t = (what: string, b: { x: number; y: number; w: number; h: number }): Target => ({ what, ...b });
  const shown: Record<number, Target[]> = {
    2: [t('shuttle', l.shuttle), ...l.pots.map((b, i) => t(`pot ${i + 1}`, b))],
    3: [t('shuttle', l.shuttle), ...l.pedals.map((b, i) => t(`pedal ${i + 1}`, b))],
    4: [
      t('shuttle', l.shuttle45),
      t('Undo', l.undo),
      ...l.pots4.map((b, i) => t(`pot ${i + 1}`, b)),
      ...l.pedals4.map((b, i) => t(`pedal ${i + 1}`, b)),
    ],
    5: [t('shuttle', l.shuttle45), t('Undo', l.undo), ...l.pedals5.map((b, i) => t(`pedal ${i + 1}`, b))],
    6: [
      t('shuttle', l.shuttle67),
      t('Undo', l.undo6),
      t('Check', l.check),
      ...l.holes.map((b, i) => t(`hole ${i + 1}`, b)),
    ],
    7: [
      t('shuttle', l.shuttle67),
      t('Check', l.check),
      ...l.holes.map((b, i) => t(`warp tile ${i + 1}`, b)),
      ...l.rack.map((b, i) => t(`weft tile ${i + 1}`, b)),
    ],
  };
  const frameOf = (loom: { x: number; y: number; cell: number }) => ({
    x0: loom.x - 30,
    y0: loom.y - 35,
    x1: loom.x + 6 * loom.cell + 30,
    y1: loom.y + 8 * loom.cell + 30,
  });
  const frame = frameOf(l.loom);
  const sample = {
    x0: l.sample.x - 5,
    y0: l.sample.y - 5,
    x1: l.sample.x + 6 * l.sample.cell + 5,
    y1: l.sample.y + 8 * l.sample.cell + 5,
  };

  it.each([2, 3, 4, 5, 6, 7])(
    'level %i: its controls fit, clear of each other, the loom and the sample',
    (level) => {
      const set = shown[level];
      expect(uprightProblems(v, set)).toEqual([]);
      for (const b of set)
        for (const r of [level === 7 ? frameOf(l.loom7) : frame, sample])
          expect(
            b.x + b.w / 2 + 16 <= r.x0 ||
              r.x1 + 16 <= b.x - b.w / 2 ||
              b.y + b.h / 2 + 16 <= r.y0 ||
              r.y1 + 16 <= b.y - b.h / 2,
            `${b.what}`,
          ).toBe(true);
    },
  );

  it('the loom and the sample sit on the screen, under Home and help, apart', () => {
    expect(
      uprightProblems(v, [
        {
          what: 'loom',
          x: (frame.x0 + frame.x1) / 2,
          y: (frame.y0 + frame.y1) / 2,
          w: frame.x1 - frame.x0,
          h: frame.y1 - frame.y0,
        },
        {
          what: 'sample',
          x: (sample.x0 + sample.x1) / 2,
          y: (sample.y0 + sample.y1) / 2,
          w: sample.x1 - sample.x0,
          h: sample.y1 - sample.y0,
        },
      ]),
    ).toEqual([]);
    expect(l.pedals5[1].x - l.pedals5[0].x - 140).toBeGreaterThanOrEqual(100);
    expect(l.pedals[1].x - l.pedals[0].x - 140).toBeGreaterThanOrEqual(100);
    // Level 1: a touch anywhere on the free area, which stays under Home and help.
    expect(l.free.y).toBeGreaterThanOrEqual(210);
  });
});
