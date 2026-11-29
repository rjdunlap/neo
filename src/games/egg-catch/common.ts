import { Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { swatch, wood } from '../../art/palette';
import { SHELL, type Shell } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function eggArt(shell: Shell): Graphics {
  const c = SHELL[shell];
  const g = new Graphics()
    .ellipse(0, 0, 26, 33)
    .fill(c.fill)
    .stroke({ width: 4, color: c.line })
    .ellipse(-8, -12, 6, 9)
    .fill({ color: 0xffffff, alpha: 0.6 });
  if (shell === 'speckled')
    for (const [x, y] of [
      [-14, 5],
      [8, 16],
      [14, -10],
      [-4, -24],
      [-6, 24],
    ])
      g.circle(x, y, 3).fill(c.line);
  return g;
}

export function hen(): Critter {
  const h = new Critter({ ...CRITTERS.duck, color: 'white' });
  const comb = new Graphics()
    .circle(-14, -258, 14)
    .circle(4, -266, 16)
    .circle(22, -256, 13)
    .fill(swatch.red.fill)
    .stroke({ width: 4, color: swatch.red.line });
  h.attach(comb);
  return h;
}

export function basketArt(): Graphics {
  return new Graphics()
    .moveTo(-80, -40)
    .lineTo(80, -40)
    .lineTo(62, 34)
    .lineTo(-62, 34)
    .closePath()
    .fill(wood.fill)
    .stroke({ width: 6, color: wood.line, join: 'round' })
    .moveTo(-70, -12)
    .lineTo(70, -12)
    .moveTo(-66, 12)
    .lineTo(66, 12)
    .stroke({ width: 3, color: wood.line, alpha: 0.5 });
}
