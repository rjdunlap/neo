import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { BASKET, BELLOWS, CRITTER_R, CRITTER_SCALE, SEED_HIT, seedLayout, UNITS, type Unit } from './logic';

/** The critter's body centre above its feet (index.ts `BODY_Y`), where its tap circle sits. */
const BODY_Y = -125;
/**
 * Seed Travelers upright (docs/definitions/phone-portrait.md): the seeds on the hill, the bellows, the waiting critter and
 * level 1's basket are at least 100 units, apart, inside the view and clear of Home, help and the guide, with one seed or
 * both, on the phone views and a short one.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

describe.each(Object.entries(views))('Seed Travelers upright on %s', (_, v) => {
  it.each([[UNITS.slice(0, 1)], [UNITS.slice(1, 2)], [[...UNITS]]] as [Unit[]][])(
    'with %j on the hill, every target stands apart',
    (order) => {
      const L = seedLayout(v, order);
      expect(
        uprightProblems(v, [
          ...order.map((u) => square(`seed ${u}`, L.patch[u], SEED_HIT)),
          square('bellows', L.bellows, BELLOWS),
          square('critter', { x: L.critter.x, y: L.critter.y + BODY_Y * CRITTER_SCALE }, CRITTER_R * 2),
          square('basket', L.basket, BASKET),
        ]),
      ).toEqual([]);
    },
  );
});
