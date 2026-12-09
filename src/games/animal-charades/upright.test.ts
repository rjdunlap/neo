import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, UPRIGHT_VIEWS, uprightProblems } from '../upright-check';
import { charadesLayout } from './layout';

/**
 * Animal Charades upright (docs/definitions/phone-portrait.md): the two seat buttons, the three or four cards and the three button
 * slots along the bottom are at least 100 units, apart, inside the view and clear of Home, help and the guide, and the cards
 * sit under the stage, on the phone views and a short one.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

describe.each(Object.entries(views))('Animal Charades upright on %s', (_, v) => {
  it.each([3, 4])('lays the seats, %i cards and the buttons apart and clear of the corners', (n) => {
    const l = charadesLayout(v, n);
    expect(l.upright).toBe(true);
    expect(
      uprightProblems(
        v,
        l.seats.map((s) => square('seat', s, l.radius * 2)),
      ),
    ).toEqual([]);
    expect(
      uprightProblems(v, [
        ...l.cards.map((c) => square('card', c, l.card)),
        ...l.buttons.map((b) => square('button', b, l.radius * 2)),
        // The stage is not tapped, but the cards must not cover it.
        square('stage', l.stageC, l.stage),
      ]).filter((p) => !p.startsWith('stage is')),
    ).toEqual([]);
  });
});
