import { Container, Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { GAMES } from '../../games/registry';
import { PLACE_PICTURES } from '.';

/** The drawing's box from its shapes alone (text cannot be measured without a canvas). */
function shapes(c: Container) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  const walk = (n: Container) => {
    if (n instanceof Graphics) {
      const b = n.getBounds();
      [x0, y0, x1, y1] = [
        Math.min(x0, b.x),
        Math.min(y0, b.y),
        Math.max(x1, b.x + b.width),
        Math.max(y1, b.y + b.height),
      ];
    }
    n.children.forEach((k) => walk(k as Container));
  };
  walk(c);
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

describe('games drawn as things of their place', () => {
  const ids = Object.keys(PLACE_PICTURES);

  it('draws each one as that game’s own picture', () => {
    expect(ids.length).toBeGreaterThanOrEqual(35);
    for (const id of ids) {
      const game = GAMES.find((g) => g.id === id);
      expect(game, id).toBeDefined();
      expect(shapes(game!.hubIcon()), id).toEqual(shapes(PLACE_PICTURES[id]()));
    }
  });

  it('stands each one on the ground at about the size of a place’s spot', () => {
    for (const id of ids) {
      const b = shapes(PLACE_PICTURES[id]());
      expect(b.y + b.height, id).toBeGreaterThan(-4);
      expect(b.y + b.height, id).toBeLessThan(12);
      expect(b.width, id).toBeLessThan(220);
      expect(b.height, id).toBeLessThan(180);
      expect(b.width, id).toBeGreaterThan(120);
    }
  });
});
