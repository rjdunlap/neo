import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS } from '../upright-check';
import { cardSpot, duckHomes, homeSpot, LEVELS, makeRound, mamaStart, paradePond, planFor } from './logic';

/**
 * Duckling Parade held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * three upright phone views, the captioned one and a short one, over many rounds. A finger steers Mama anywhere on the
 * meadow, so the places that matter are where the ducklings wait (each a reach Mama walks into), Mama's start, the pond
 * and the card of colors: inside the view, clear of Home, "?" and the corner guide, and no duckling in the water.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const cases = (Object.keys(LEVELS) as Band[]).flatMap((band) =>
  levelsInOrder(rangeFor(LEVELS, band)).map((level) => [band, level] as const),
);

describe.each(Object.entries(views))('Duckling Parade upright on %s', (_, v) => {
  it.each(cases)('%s level %i: ducklings, Mama, the pond and the card fit and are clear', (_band, level) => {
    const plan = planFor(level);
    const pond = paradePond(v);
    const where = `${Math.round(v.w)} x ${Math.round(v.h)}`;
    expect(
      uprightProblems(v, [
        { what: 'the pond', x: pond.x, y: pond.y, w: 2 * pond.rx + 20, h: 2 * pond.ry + 16 },
        square('Mama', mamaStart(v), 120),
      ]),
      where,
    ).toEqual([]);
    // The card is 54 units a dot; the longest (a pattern of ten and its two reference units) stays clear of Home.
    const card = cardSpot(v);
    expect(
      uprightProblems(v, [{ what: 'the card', x: card.x, y: card.y, w: 12 * 54 + 80, h: 68 }], 60),
      where,
    ).toEqual([]);
    for (let seed = 1; seed <= 20; seed++) {
      const rng = new Rng(seed * 101 + level);
      const round = makeRound(plan, rng);
      for (const [i, home] of duckHomes(round.ducklings.length, rng).entries()) {
        const p = homeSpot(v, home);
        expect(uprightProblems(v, [square(`duckling ${i + 1}`, p, 100)]), where).toEqual([]);
        // Out of the water and its lily pads.
        expect(
          ((p.x - pond.x) / (pond.rx + 60)) ** 2 + ((p.y - pond.y) / (pond.ry + 60)) ** 2,
          where,
        ).toBeGreaterThan(1);
      }
    }
  });
});
