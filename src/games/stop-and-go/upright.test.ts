import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { CAR_HIT, CAR_PITCH, goLayout, LEVELS, LIGHT_HIT, planFor, smartCards } from './logic';

/**
 * Stop and Go held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * three upright phone views, the captioned one and a short one. The boxes come from `goLayout` (the road, the lights
 * and the waiting lines) and `smartCards`, which the scenes place with; each light's and vehicle's tap box is the
 * scene's own. Level 9 takes a touch anywhere; at the crossings only the two lights are touched.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const cases = (Object.keys(LEVELS) as Band[]).flatMap((band) =>
  levelsInOrder(rangeFor(LEVELS, band)).map((level) => [band, level] as const),
);

const light = (what: string, l: { x: number; y: number; s: number }): Target => ({
  what,
  x: l.x + (LIGHT_HIT.x + LIGHT_HIT.w / 2) * l.s,
  y: l.y + (LIGHT_HIT.y + LIGHT_HIT.h / 2) * l.s,
  w: LIGHT_HIT.w * l.s,
  h: LIGHT_HIT.h * l.s,
});

const line = (what: string, x: number, roadY: number, n: number): Target[] =>
  Array.from({ length: n }, (_, i) => ({
    what: `${what} ${i + 1}`,
    x: x - i * CAR_PITCH,
    y: roadY + 30 + CAR_HIT.y + CAR_HIT.h / 2,
    w: CAR_HIT.w,
    h: CAR_HIT.h,
  }));

describe.each(Object.entries(views))('Stop and Go upright on %s', (_, v) => {
  it.each(cases)('%s level %i: lights, waiting vehicles and buttons fit and are clear', (_band, level) => {
    const mode = planFor(level).mode;
    const L = goLayout(v, mode);
    const t: Target[] = [];
    switch (mode) {
      case 'toy':
      case 'wait':
      case 'send':
        t.push(
          light('the light', L.light),
          ...line('car', L.light.x - L.queueGap, L.roadY, mode === 'send' ? 3 : 1),
        );
        break;
      case 'walk':
        t.push(square('step', { x: v.w / 2, y: v.h - 80 }, 128));
        break;
      case 'lanes':
        t.push(
          light('car light', L.light),
          light('bike light', L.light2),
          ...line('car', L.light.x - L.queueGap, L.laneY.car, 2),
          ...line('bike', L.light2.x - L.queueGap, L.laneY.bike, 2),
        );
        break;
      case 'cross':
      case 'busy':
        t.push(light('east-west light', L.light), light('north-south light', L.light2));
        break;
      case 'smart': {
        const c = smartCards(v);
        t.push(...c.spots.map((p, i) => ({ what: `card ${i + 1}`, ...p, w: c.w, h: c.h })));
        break;
      }
      case 'lamps':
        break;
    }
    expect(uprightProblems(v, t), `${Math.round(v.w)} x ${Math.round(v.h)}`).toEqual([]);
  });
});
