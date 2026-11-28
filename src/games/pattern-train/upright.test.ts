import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { buildTrain, PATTERN_PLANS, TUNNEL_SIZE, trainLayout } from './logic';

/**
 * Pattern Train upright (docs/definitions/phone-portrait.md): every level drawn by the classic train scene (the make and
 * match levels have their own upright tests) lays its cars, tunnel, choices and buttons at least 100 units apart, inside the
 * view and clear of Home, help and the guide, on the phone views and a short one. A long train wraps onto rows of five.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };
const classic = PATTERN_PLANS.map((plan, i) => [i + 1, plan] as const).filter(([, p]) => !p.make && !p.match);

describe.each(Object.entries(views))('Pattern Train upright on %s', (_, v) => {
  it.each(classic)('level %i: cars, choices and buttons stand apart', (_level, plan) => {
    for (let seed = 1; seed <= 20; seed++) {
      const t = buildTrain(plan, new Rng(seed));
      const hidden = t.hidden !== undefined;
      const slots = t.sequence.length + (hidden ? 1 : 0);
      const L = trainLayout(v, slots, t.choices[0].length, !t.rule);
      const cars = t.sequence.map((_v, i) =>
        square(`car ${i}`, L.slots[hidden && i === t.sequence.length - 1 ? i + 1 : i], 110),
      );
      const tunnel = hidden
        ? [{ what: 'tunnel', ...L.slots[t.sequence.length - 1], w: TUNNEL_SIZE.w, h: 110 }]
        : [];
      expect(
        uprightProblems(v, [
          ...cars,
          ...tunnel,
          ...L.choices.map((c) => square('choice', c, 120)),
          square('Hear it again', L.replay, 100),
          ...(plan.kind === 'bell' ? [square('confirm', L.confirm, 100)] : []),
        ]),
      ).toEqual([]);
    }
  });
});
