import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { square, UPRIGHT_VIEWS, uprightProblems, type Target } from '../upright-check';
import { cardLayout, shaftLayout, TOP, type Box } from './logic';

/**
 * Sea Lift upright (docs/definitions/phone-portrait.md): the shaft runs down the tall screen and the request card (with level
 * 4's number cards) stands on the sand below it. Every landing, the card and the number cards are at least 100 units, inside
 * the view and clear of Home, help and the guide, on the phone views and a short one.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };
const box = (what: string, b: Box): Target => ({
  what,
  x: b.x + b.w / 2,
  y: b.y + b.h / 2,
  w: b.w - 1e-7,
  h: b.h - 1e-7,
});

describe.each(Object.entries(views))('Sea Lift upright on %s', (_, v) => {
  it('lays the eleven landings and the request card apart, the card below the shaft', () => {
    const L = shaftLayout(v)!;
    expect(L).not.toBeNull();
    const landings = [...L.landings.entries()].map(([s, b]) => box(`landing ${s}`, b));
    expect(uprightProblems(v, [...landings, box('request card', L.card)])).toEqual([]);
    expect(L.card.y).toBeGreaterThan(L.stopY(-TOP) + 55);
    // The car is tapped to replay at level 5, so it is checked at its stops too.
    expect(uprightProblems(v, [square('car', { x: L.shaftX, y: L.stopY(0) }, 100)])).toEqual([]);
  });

  it('lays level 4 number cards in a row under the shorter request card', () => {
    const L = shaftLayout(v)!;
    const C = cardLayout(v)!;
    expect(C).not.toBeNull();
    const landings = [...L.landings.entries()].map(([s, b]) => box(`landing ${s}`, b));
    const cards = C.cards.map((b, i) => box(`number card ${i}`, b));
    expect(uprightProblems(v, [...landings, box('request card', C.card), ...cards])).toEqual([]);
    // About 51 px on the 390-wide phone.
    if (v === UPRIGHT_VIEWS.phone)
      expect(Math.min(...C.cards.map((b) => b.h)) * v.scale).toBeGreaterThanOrEqual(44);
  });
});
