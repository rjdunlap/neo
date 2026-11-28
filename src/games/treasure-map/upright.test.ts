import { describe, expect, it } from 'vitest';
import { computeView, NO_INSETS } from '../../engine/view';
import { UPRIGHT_VIEWS, uprightProblems, type Target } from '../upright-check';
import { CELL, GAP, mapLayout, OUTLINE, PLANS, TILE } from './logic';

/**
 * Treasure Map upright (docs/definitions/phone-portrait.md): at every level, every square of the map, level 6's card tiles and
 * level 8's outline cards are at least 100 units, inside the view and clear of Home, help and the guide, on the phone views
 * and a short one. Upright the map grows to fill the width and its card or outlines stand below it.
 */
const views = { ...UPRIGHT_VIEWS, short: computeView(375, 601, NO_INSETS, true) };
const at = (what: string, x: number, y: number, w: number, h = w): Target => ({
  what,
  x,
  y,
  w: w - 1e-7,
  h: h - 1e-7,
});

describe.each(Object.entries(views))('Treasure Map upright on %s', (_, v) => {
  it.each(PLANS.map((p, i) => [i + 1, p] as const))(
    'level %i lays its squares and cards apart',
    (_level, plan) => {
      const L = mapLayout(v, plan);
      const side = CELL * L.scale;
      const targets: Target[] = [];
      for (let c = 0; c < plan.size; c++)
        for (let r = 0; r < plan.size; r++)
          targets.push(
            at(`square ${c},${r}`, L.grid.x + (c + 0.5) * side, L.grid.y + (r + 0.5) * side, side),
          );
      if (plan.mode === 'write') {
        const x = (TILE + GAP) / 2;
        for (const [dx, dy] of [
          [-x, -TILE - GAP],
          [x, -TILE - GAP],
          [-x, 0],
          [x, 0],
        ])
          targets.push(at('card tile', L.card.x + dx, L.card.y + dy, TILE));
        targets.push(at('Go', L.card.x, L.card.y + TILE + GAP, TILE * 2, TILE));
      }
      if (plan.mode === 'slide')
        for (const i of [-1, 0, 1])
          targets.push(at('outline card', L.outlines.x + i * (OUTLINE + 12), L.outlines.y, OUTLINE));
      expect(uprightProblems(v, targets)).toEqual([]);
      // The sign (about 300 by 100) stays above the map.
      if (plan.mode !== 'write') expect(L.sign.y + 50).toBeLessThan(L.grid.y - 40 * L.scale);
    },
  );
});
