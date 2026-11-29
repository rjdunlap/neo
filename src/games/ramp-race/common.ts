import { Container, Graphics } from 'pixi.js';
import { ink } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function carGraphic(color: number): Graphics {
  const g = new Graphics();
  g.roundRect(-34, -30, 68, 24, 10).fill(color).stroke({ width: 4, color: ink, alpha: 0.4 });
  g.roundRect(-18, -46, 36, 20, 8).fill(color).stroke({ width: 4, color: ink, alpha: 0.4 });
  g.circle(-18, -4, 9).circle(18, -4, 9).fill(ink).circle(-18, -4, 3).circle(18, -4, 3).fill(0xffffff);
  return g;
}

export function carArt(color: number): Container {
  const c = new Container();
  c.addChild(carGraphic(color));
  return c;
}
