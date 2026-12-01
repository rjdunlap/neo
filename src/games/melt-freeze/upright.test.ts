import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  DIAL_SETTINGS,
  dialLayout,
  jarLayout,
  LEVELS,
  meltPlan,
  STATES_TOOLS,
  statesLayout,
  tableLayout,
  type Box,
} from './logic';

/**
 * Melt and Freeze held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * three upright phone views, the captioned one and a short one. The boxes come from `tableLayout`, which the scene places
 * the things, the sun and snowflake, level 6's guess cards and level 7's bins with; level 5's big cube takes a touch
 * anywhere, and its snowflake stands under the table.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const cases = (Object.keys(LEVELS) as Band[]).flatMap((band) =>
  levelsInOrder(rangeFor(LEVELS, band)).map((level) => [band, level] as const),
);

const COUNT = {
  watch: 1,
  turn: 3,
  make: 1,
  tray: 4,
  tap: 1,
  predict: 1,
  sort: 1,
  states: 1,
  jar: 1,
  dial: 1,
} as const;

const HIT = 160;
/** A button's tap area: 160 units square (its `hitArea`) about the center of its box. */
const box = (what: string, b: Box): Target => ({ what, x: b.x + b.w / 2, y: b.y + b.h / 2, w: HIT, h: HIT });

describe.each(Object.entries(views))('Melt and Freeze upright on %s', (_, v) => {
  it.each(cases)('%s level %i: things, tools and cards fit and are clear', (_band, level) => {
    const mode = meltPlan(level).mode;
    const L = tableLayout(v, COUNT[mode]);
    const targets: Target[] = [];
    if (mode === 'states') {
      // Level 8's three tools (`statesLayout`); the strip and the sample are pictures, not targets.
      const S = statesLayout(v);
      targets.push(...STATES_TOOLS.map((t) => box(t, S.tools[t])));
    } else if (mode === 'dial') {
      // Level 10's four dial settings and Try, or Try again in its place (`dialLayout`).
      const D = dialLayout(v);
      targets.push(...DIAL_SETTINGS.map((s) => box(`dial ${s}`, D.dial[s])), box('try', D.go));
    } else if (mode === 'jar') {
      // Level 9's three guess cards, then the sun, or Replay and Done in its row after the test (`jarLayout`).
      const J = jarLayout(v);
      targets.push(...J.cards.map((c, i) => box(`guess ${i + 1}`, c)), box('sun', J.sun));
      expect(uprightProblems(v, [box('replay', J.replay), box('done', J.done)])).toEqual([]);
    } else if (mode === 'tap') {
      // The snowflake under the big cube (`place` in index.ts).
      const t = L.table;
      targets.push({ what: 'snowflake', x: L.spots[0].x, y: t.y + t.h + 110, w: HIT, h: HIT });
    } else {
      targets.push(
        ...L.spots.map((p, i) => ({ what: `thing ${i + 1}`, x: p.x, y: p.y, w: L.thing, h: L.thing })),
      );
      if (mode !== 'sort')
        targets.push(box('sun', mode === 'predict' ? { ...L.sun, x: v.w / 2 - L.sun.w / 2 } : L.sun));
      if (mode !== 'predict')
        targets.push(box('snowflake', mode === 'sort' ? { ...L.snow, x: v.w / 2 - L.snow.w / 2 } : L.snow));
      if (mode === 'predict') targets.push(...L.cards.map((c, i) => box(`guess ${i + 1}`, c)));
      if (mode === 'sort') targets.push(...L.bins.map((b, i) => box(`bin ${i + 1}`, b)));
    }
    expect(uprightProblems(v, targets), `${Math.round(v.w)} x ${Math.round(v.h)}`).toEqual([]);
  });
});
