import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import {
  groundSpots,
  LEVELS,
  makeRounds,
  MAX_TILT,
  PAD_R,
  padSpots,
  planFor,
  seesawGeo,
  SUN_R,
  sunSpot,
  thingHit,
} from './logic';

/**
 * Seesaw Balance held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * three upright phone views, the captioned one and a short one, over several seeded rounds. The places come from
 * `seesawGeo` (the plank and trays, drawn from it), `groundSpots` (the things waiting on the grass, each with the
 * scene's own touch box from `thingHit`) and `padSpots` (the number pads).
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const cases = (Object.keys(LEVELS) as Band[]).flatMap((band) =>
  levelsInOrder(rangeFor(LEVELS, band)).map((level) => [band, level] as const),
);

describe.each(Object.entries(views))('Seesaw Balance upright on %s', (_, v) => {
  it.each(cases)(
    '%s level %i: the seesaw, the things on the grass and the pads fit and are clear',
    (_band, level) => {
      const plan = planFor(level);
      const where = `${Math.round(v.w)} x ${Math.round(v.h)}`;
      const g = seesawGeo(v);
      // Both trays stay in the view level and tipped all the way.
      for (const a of [0, MAX_TILT]) {
        const reach = g.arm * Math.cos(a) + g.trayW / 2;
        expect(g.pivot.x - reach, where).toBeGreaterThanOrEqual(0);
        expect(g.pivot.x + reach, where).toBeLessThanOrEqual(v.w);
      }
      const pads = padSpots(v).map((p, i) => square(`pad ${i + 1}`, p, 2 * PAD_R));
      expect(uprightProblems(v, pads), where).toEqual([]);
      // Level 18: the sun waits above the jar's end, clear of the pads, the guide and the jar's lid.
      if (plan.mode === 'jar')
        for (const side of ['left', 'right'] as const) {
          const sun = sunSpot(v, side);
          expect(uprightProblems(v, [...pads, square('sun', sun, 2 * SUN_R)]), where).toEqual([]);
          expect(sun.y + SUN_R, where).toBeLessThan(g.pivot.y - 64 - 10 - 120);
        }
      for (let seed = 1; seed <= 5; seed++)
        for (const round of makeRounds(plan, new Rng(seed * 13 + level))) {
          const loose = [...round.offered, ...(round.across ?? [])];
          const spots = groundSpots(v, plan.mode, loose);
          const t: Target[] = loose.map((thing, i) => {
            const h = thingHit(thing);
            return {
              what: `${thing.kind} ${i + 1}`,
              x: spots[i].x + h.x + h.w / 2,
              y: spots[i].y + h.y + h.h / 2,
              w: h.w,
              h: h.h,
            };
          });
          expect(uprightProblems(v, t), where).toEqual([]);
          // The grass stays below the seesaw's stand.
          for (const p of spots) expect(p.y - 120, where).toBeGreaterThan(g.pivot.y + 120);
        }
    },
  );
});
