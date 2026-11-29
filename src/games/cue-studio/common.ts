import { type Container, Graphics } from 'pixi.js';
import { ink, type ColorName } from '../../art/palette';
import { againIcon } from '../../ui/icons';
import { sendIcon } from './art';
import type { Move } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const CUE_COLOR: Record<Move, ColorName> = { W: 'orange', T: 'purple', S: 'green' };

/** An open hand: the Wave card. */
export function handIcon(color = ink): Graphics {
  const g = new Graphics();
  for (const [x, h] of [
    [-15, 30],
    [-5, 36],
    [5, 36],
    [15, 30],
  ] as const)
    g.roundRect(x - 4.5, -12 - h, 9, h + 8, 4.5).fill(color);
  g.roundRect(-20, -18, 40, 36, 14).fill(color);
  return g.roundRect(14, -14, 9, 26, 4.5).fill(color);
}

/** The Wave, Turn or Send picture, for a card, a slot, the hub icon or a sticker. */
export function cueIcon(cue: Move, color = 0xffffff): Container {
  if (cue === 'S') return sendIcon(color);
  if (cue === 'W') {
    const g = handIcon(color);
    g.position.set(0, 8);
    g.rotation = -0.25;
    return g;
  }
  const g = againIcon(color);
  g.scale.set(1.4);
  return g;
}
