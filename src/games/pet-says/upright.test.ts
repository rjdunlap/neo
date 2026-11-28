import { describe, expect, it } from 'vitest';
import { bodyBox } from '../../creatures/companion';
import { SPECIES_IDS } from '../../creatures/species';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { LEVELS, NEXT_R, ONCE_MORE_MODES, ONCE_MORE_R, petGrow, planFor, saysLayout } from './logic';

/**
 * Pet Says held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the three
 * upright phone views, the captioned one and a short one, with every friend. The boxes come from `saysLayout`, which the
 * scene places the pet, the arrow, the hold-to-repeat button and the sign with. The friend's drawing is its pinned body
 * with 60 units around it for ears, a leaf and a tail. The corner guide steps out in this game, so the pet only has to
 * keep clear of Home and the buttons.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const cases = (Object.keys(LEVELS) as Band[]).flatMap((band) =>
  levelsInOrder(rangeFor(LEVELS, band)).map((level) => [band, level] as const),
);

describe.each(Object.entries(views))('Pet Says upright on %s', (_, v) => {
  it.each(cases)(
    '%s level %i: the pet, the arrow and the repeat button fit and are clear',
    (_band, level) => {
      const plan = planFor(level);
      for (const species of SPECIES_IDS) {
        const body = bodyBox(species);
        const b = { width: body.width + 120, height: body.height + 120 };
        const grow = petGrow(b);
        const l = saysLayout(v, b, grow);
        const buttons: Target[] = [square('arrow', l.next, 2 * NEXT_R)];
        if (ONCE_MORE_MODES.includes(plan.mode))
          buttons.push(square('once more', l.onceMore, 2 * ONCE_MORE_R));
        const pet: Target = {
          what: `the ${species}`,
          x: v.w / 2,
          y: l.feet - (b.height * l.s) / 2,
          w: b.width * l.s,
          h: b.height * l.s,
        };
        const where = `${species} on ${Math.round(v.w)} x ${Math.round(v.h)}`;
        expect(uprightProblems(v, [...buttons, pet]), where).toEqual([]);
        // Arms held wide reach 80 units past each side of the drawing, and still stay on screen.
        expect((b.width + 160) * l.s, where).toBeLessThanOrEqual(v.w);
        // It stands larger upright than it did sideways at the same height.
        expect(l.s, where).toBeGreaterThanOrEqual(Math.min(1.15 * grow, (v.w - 60) / (b.width + 200)));
      }
    },
  );
});
