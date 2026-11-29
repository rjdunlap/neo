import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { label } from '../../ui/text';
import { sizeLook } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** A snowball in its size's look. The drawing sits in one inner container, so a join can squash and pop it without
 * fighting the outer node's scale, which follows the cell size. */
export function snowball(value: number, radius = sizeLook(value).radius) {
  const c = new Container(),
    body = new Container(),
    look = sizeLook(value),
    shade = swatch[look.color];
  c.eventMode = body.eventMode = 'none';
  const g = new Graphics()
    .circle(0, 4, radius)
    .fill(shade.line)
    .circle(0, 0, radius)
    .fill(shade.light)
    .stroke({ width: 3, color: shade.line })
    .ellipse(-radius * 0.3, -radius * 0.35, radius * 0.28, radius * 0.16)
    .fill(swatch.white.fill);
  if (look.scarf)
    g.roundRect(-radius * 0.68, radius * 0.48, radius * 1.36, radius * 0.2, radius * 0.1)
      .fill(swatch.red.fill)
      .roundRect(radius * 0.25, radius * 0.55, radius * 0.2, radius * 0.45, radius * 0.08)
      .fill(swatch.red.line);
  if (look.face)
    g.circle(-radius * 0.34, -radius * 0.56, radius * 0.09)
      .circle(radius * 0.34, -radius * 0.56, radius * 0.09)
      .fill(ink);
  body.addChild(g, label(String(value), radius * 0.8, ink));
  c.addChild(body);
  return c;
}
