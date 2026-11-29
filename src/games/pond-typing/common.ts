import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { label } from '../../ui/text';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** A big soap bubble with a shine, centred on its origin. */
export function bubbleArt(r: number): Graphics {
  return new Graphics()
    .circle(0, 0, r)
    .fill({ color: 0xe8f7ff, alpha: 0.85 })
    .stroke({ width: 6, color: swatch.blue.line, alpha: 0.7 })
    .ellipse(-r * 0.42, -r * 0.45, r * 0.22, r * 0.12)
    .fill({ color: 0xffffff, alpha: 0.9 });
}

/** A keyboard key cap, centred on its origin. */
export function keyCap(text: string, w: number, h: number, glow: boolean): Container {
  const c = new Container();
  const g = new Graphics();
  if (glow)
    g.roundRect(-w / 2 - 10, -h / 2 - 10, w + 20, h + 20, 22).fill({
      color: swatch.yellow.light,
      alpha: 0.9,
    });
  g.roundRect(-w / 2, -h / 2 + 6, w, h, 16)
    .fill(0x9aa3b5)
    .roundRect(-w / 2, -h / 2, w, h, 16)
    .fill(cream)
    .stroke({ width: 4, color: 0x9aa3b5 });
  const t = label(text, Math.min(54, h * 0.55), ink);
  t.anchor.set(0.5);
  c.addChild(g, t);
  return c;
}
