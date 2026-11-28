import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { arrowSpot, LEVELS, makeNight, nightLayout, planFor, SLEEPER_R, type Thing } from './logic';

/**
 * Goodnight Room held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * three upright phone views, the captioned one and a short one, in every room a round can open. The spots come from
 * `nightLayout`, which the scene stands the friends in; each friend's tap area is the scene's own (a critter's circle
 * above its feet, the lamp's tall box, an object's circle), at the friends' scale. Level 11 takes a touch anywhere.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const cases = (Object.keys(LEVELS) as Band[]).flatMap((band) =>
  levelsInOrder(rangeFor(LEVELS, band)).map((level) => [band, level] as const),
);

/** The friends drawn as critters (the teddy is a bear), whose tap circle sits above their feet. */
const CRITTERS = new Set<Thing>(['teddy', 'kitten', 'puppy', 'cow', 'pig', 'duck', 'bunny', 'cat']);

function tapArea(thing: Thing, p: { x: number; y: number }, k: number): Target {
  if (thing === 'lamp') return { what: thing, x: p.x, y: p.y - 125 * k, w: 150 * k, h: 270 * k };
  if (CRITTERS.has(thing)) return square(thing, { x: p.x, y: p.y - 60 * k }, 160 * k);
  return square(thing, p, 2 * SLEEPER_R * k);
}

describe.each(Object.entries(views))('Goodnight Room upright on %s', (_, v) => {
  it.each(cases)('%s level %i: every friend fits and is clear', (_band, level) => {
    const plan = planFor(level);
    if (plan.mode === 'big') return;
    const { k, spots } = nightLayout(v);
    for (let seed = 1; seed <= 12; seed++) {
      const night = makeNight(plan, new Rng(seed * 31 + level));
      for (const room of night.tour) {
        const things = night.room.length && room === night.tour[0] ? night.room : [...room.friends];
        const targets = things.map((t) =>
          tapArea(t, spots[(room.friends as readonly Thing[]).indexOf(t)], k),
        );
        if (plan.mode === 'tour') targets.push(square('the arrow', arrowSpot(v), 210));
        expect(uprightProblems(v, targets), `${room.id} on ${Math.round(v.w)} x ${Math.round(v.h)}`).toEqual(
          [],
        );
      }
    }
  });
});
