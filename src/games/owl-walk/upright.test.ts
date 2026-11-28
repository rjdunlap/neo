import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import type { Band } from '../../progress/bands';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { square, uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { LEVELS, NEST_REACH, owlLayout, planFor, stoneReach } from './logic';

/**
 * Owl Walk held upright (chunk 31, docs/definitions/phone-portrait.md): every level of every band it lists, on the
 * upright phone views and a short one. The boxes come from `owlLayout`, which the scene places the stones, the nest and
 * the card row with. A touch means the nearest stone (within its reach) or the nest, so each stone's box is its reach.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };

const levels = [
  ...new Set((Object.keys(LEVELS) as Band[]).flatMap((band) => levelsInOrder(rangeFor(LEVELS, band)))),
].sort((a, b) => a - b);

describe.each(Object.entries(views))('Owl Walk upright on %s', (_, v) => {
  it.each(levels)('level %i: stones, nest and cards fit and are clear', (level) => {
    const plan = planFor(level);
    const L = owlLayout(plan.stones, v.w, v.h, true);
    const reach = stoneReach(plan);
    const path: Target[] = [
      ...L.stones.map((s, i) => square(`stone ${i + 1}`, s, 2 * reach)),
      square('nest', L.nestPoint, 2 * NEST_REACH),
    ];
    const cards: Target[] = [
      square('seat', L.seat, 124),
      square('deck', L.deck, 180),
      { what: 'shown card', ...L.shown, w: 124, h: 168 },
      square('go', L.go, 152),
    ];
    expect(uprightProblems(v, [...path, ...cards])).toEqual([]);
    // Level 7's two cards replace the deck and the shown card.
    const pair = [0, 1].map((k) => ({
      what: `card ${k + 1}`,
      x: L.pairRow.x + k * 150,
      y: L.pairRow.y,
      w: 124,
      h: 168,
    }));
    expect(uprightProblems(v, [...pair, square('go', L.go, 152), ...path])).toEqual([]);
    // Owls stand on the stones, about 140 tall: the top row's stay under the card row.
    expect(Math.min(...L.stones.map((s) => s.y)) - 140).toBeGreaterThan(125 + 84);
  });
});
