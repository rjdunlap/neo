import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import { RADIUS, type Kind } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw, so neither imports the other.

/** The colours of level 3's three targets, in the order they come. */
export const TARGET_COLORS = ['red', 'blue', 'yellow'] as const;

/**
 * One body seen from above, centred on (0, 0) and filling its circle. Every kind differs in shape as well as colour: a pin
 * has a white head ring, a stone a handle, a target a stripe, the white ball a dot.
 */
export function bodyArt(kind: Kind, colour = 0): Container {
  const r = RADIUS[kind];
  const g = new Graphics();
  if (kind === 'pin') {
    g.circle(0, 0, r)
      .fill(0xffffff)
      .stroke({ width: 3, color: swatch.red.line })
      .circle(0, 0, r * 0.62)
      .stroke({ width: 4, color: swatch.red.fill })
      .circle(0, 0, r * 0.3)
      .fill(0xffffff);
  } else if (kind === 'stone') {
    g.circle(0, 0, r)
      .fill(cream)
      .stroke({ width: 4, color: ink, alpha: 0.6 })
      .circle(0, 0, r * 0.7)
      .fill(swatch.purple.light)
      .roundRect(-r * 0.2, -r * 0.62, r * 0.4, r * 0.9, 6)
      .fill(swatch.red.fill)
      .stroke({ width: 2, color: swatch.red.line });
  } else if (kind === 'target') {
    const c = swatch[TARGET_COLORS[colour % TARGET_COLORS.length]];
    g.circle(0, 0, r).fill(0xffffff).stroke({ width: 3, color: c.line });
    g.rect(-r * 0.92, -r * 0.42, r * 1.84, r * 0.84).fill(c.fill);
    g.circle(0, 0, r).stroke({ width: 3, color: c.line });
  } else if (kind === 'cue') {
    g.circle(0, 0, r)
      .fill(cream)
      .stroke({ width: 3, color: wood.line })
      .circle(0, 0, r * 0.22)
      .fill(ink);
  } else {
    g.circle(0, 0, r)
      .fill(swatch.purple.fill)
      .stroke({ width: 4, color: swatch.purple.line })
      .circle(-r * 0.25, -r * 0.3, r * 0.14)
      .fill(swatch.purple.line)
      .circle(r * 0.22, -r * 0.32, r * 0.14)
      .fill(swatch.purple.line)
      .circle(0, r * 0.05, r * 0.14)
      .fill(swatch.purple.line)
      .circle(-r * 0.4, -r * 0.45, r * 0.18)
      .fill({ color: 0xffffff, alpha: 0.5 });
  }
  return new Container().addChild(g);
}

/** A small wooden table corner with felt, for the hub icon and the sticker. */
export function tableArt(w: number, h: number, felt: number): Graphics {
  return new Graphics()
    .roundRect(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24, 22)
    .fill(wood.fill)
    .stroke({ width: 5, color: wood.line })
    .roundRect(-w / 2, -h / 2, w, h, 14)
    .fill(felt);
}
