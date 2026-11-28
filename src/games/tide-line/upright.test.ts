import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  BAND_LEVELS,
  chartLayout,
  CREATURES,
  creatureSpot,
  dayLayout,
  hitSize,
  JOB_CARD,
  KNOB,
  lineTray,
  shoreLayout,
  stripLayout,
  tidePlan,
  THINGS,
  type Box,
} from './logic';

/**
 * Tide Line held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * three upright phone views, the captioned one and a short one. The boxes come from the scenes' own layouts
 * (`shoreLayout` and `creatureSpot`, `lineTray`, `stripLayout`, `dayLayout`, `chartLayout`) with the scenes' touch boxes.
 * Level 1's sea takes a pull anywhere along its crest.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const cases = (Object.keys(BAND_LEVELS) as Band[]).flatMap((band) =>
  levelsInOrder(rangeFor(BAND_LEVELS, band)).map((level) => [band, level] as const),
);

const box = (what: string, b: Box): Target => ({ what, x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h });
/** A touch box given about a thing's foot. */
const foot = (what: string, p: { x: number; y: number }, r: Box): Target =>
  box(what, { ...r, x: p.x + r.x, y: p.y + r.y });

describe.each(Object.entries(views))('Tide Line upright on %s', (_, v) => {
  it.each(cases)('%s level %i: every touch target fits and is clear', (_band, level) => {
    const mode = tidePlan(level).mode;
    const L = shoreLayout(v);
    const t: Target[] = [];
    switch (mode) {
      case 'wave':
        t.push(
          ...CREATURES.map((c) => foot(c.kind, creatureSpot(L, v, c), { x: -55, y: -80, w: 110, h: 100 })),
        );
        break;
      case 'pail':
        t.push(foot('pail', L.tray, { x: -62, y: -128, w: 124, h: 132 }));
        break;
      case 'line': {
        const tray = lineTray(L, v);
        t.push(box('wave button', tray.button));
        for (const th of THINGS) {
          const s = hitSize(th);
          t.push(foot(th, tray.spots[th], { x: -s.w / 2, y: -s.h, w: s.w, h: s.h + 6 }));
        }
        break;
      }
      case 'cycle': {
        const S = stripLayout(v);
        t.push(
          ...S.pics.map((b, i) => box(`picture ${i + 1}`, b)),
          ...S.cards.map((b, i) => box(`card ${i + 1}`, b)),
        );
        break;
      }
      case 'day': {
        const D = dayLayout(v);
        t.push(
          ...D.stops.map((b, i) => box(`stop ${i + 1}`, b)),
          square('marker', { x: D.track.x0, y: D.track.y }, KNOB),
          box('flag button', D.button),
        );
        break;
      }
      case 'chart': {
        const C = chartLayout(v);
        t.push(...C.windows.map((b, i) => box(`window ${i + 1}`, b)), square('job card', C.card, JOB_CARD));
        break;
      }
    }
    expect(uprightProblems(v, t), `${Math.round(v.w)} x ${Math.round(v.h)}`).toEqual([]);
  });
});
