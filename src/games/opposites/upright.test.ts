import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { CARD_TAP, LEVELS, makeRounds, oppLayout, planFor } from './logic';

/**
 * Opposites held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the three
 * upright phone views, the captioned one and a short one. The boxes come from `oppLayout`, which the scene places its
 * cards, level 8's line and the asked word with.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const cases = (Object.keys(LEVELS) as Band[]).flatMap((band) =>
  levelsInOrder(rangeFor(LEVELS, band)).map((level) => [band, level] as const),
);

describe.each(Object.entries(views))('Opposites upright on %s', (_, v) => {
  it.each(cases)('%s level %i: every card and the asked word fit and are clear', (_band, level) => {
    const plan = planFor(level);
    for (const round of makeRounds(plan, new Rng(level))) {
      const l = oppLayout(v, plan, round.cards.length);
      const size = CARD_TAP * l.s;
      expect(size).toBeGreaterThanOrEqual(100);
      // Level 6's card takes no touch of its own (the whole screen flips it), so only its place in the view counts.
      const targets: Target[] = l.spots.map((p, i) => square(`card ${i + 1}`, p, size));
      if (plan.hidden || plan.mode === 'un' || plan.mode === 'two')
        targets.push({ what: 'the word', ...l.shown, w: 190, h: 190 * l.word });
      expect(uprightProblems(v, targets), `${Math.round(v.w)} x ${Math.round(v.h)}`).toEqual([]);
      if (l.line)
        expect(
          uprightProblems(
            v,
            l.line.xs.map((x, i) => square(`place ${i + 1}`, { x, y: l.line!.y }, size)),
          ),
        ).toEqual([]);
    }
  });
});
