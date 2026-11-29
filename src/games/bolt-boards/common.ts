import { Container, Graphics } from 'pixi.js';
import { ink, swatch, type ColorName } from '../../art/palette';
import { smallFruit } from '../../art/props';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** Board colours, each with its own pattern so colour is never the only cue; the pet names a board by its colour. */
export const COLORS = [
  'red',
  'blue',
  'yellow',
  'green',
  'purple',
  'orange',
] as const satisfies readonly ColorName[];
export type BoardColor = (typeof COLORS)[number];
export const PATTERN: Record<BoardColor, 'stripes' | 'spots' | 'rings'> = {
  red: 'stripes',
  green: 'spots',
  blue: 'rings',
  purple: 'stripes',
  yellow: 'rings',
  orange: 'spots',
};
/** Each fruit has its own outline (round, pear, oval, dimpled, pointed heart, curved) so shape, not only colour, tells them apart. */
export const FRUITS = ['apple', 'pear', 'plum', 'orange', 'strawberry', 'banana'] as const;
export type Fruit = (typeof FRUITS)[number];

/* ---------------------------------------------------------------------------------------------- */
/* Art                                                                                            */
/* ---------------------------------------------------------------------------------------------- */

export function boltArt(): Container {
  const c = new Container();
  c.addChild(
    new Graphics().circle(2, 4, 26).fill({ color: ink, alpha: 0.2 }),
    new Graphics()
      .circle(0, 0, 26)
      .fill(0xd7dbe3)
      .stroke({ width: 4, color: 0x6b7280 })
      .circle(-7, -7, 7)
      .fill({ color: 0xffffff, alpha: 0.6 })
      .moveTo(-12, 0)
      .lineTo(12, 0)
      .moveTo(0, -12)
      .lineTo(0, 12)
      .stroke({ width: 5, color: 0x6b7280, cap: 'round' }),
  );
  return c;
}

export function boardArt(w: number, h: number, color: BoardColor): Graphics {
  const c = swatch[color];
  const g = new Graphics();
  g.roundRect(-w / 2 + 4, -h / 2 + 8, w, h, 16).fill({ color: ink, alpha: 0.2 });
  g.roundRect(-w / 2, -h / 2, w, h, 16)
    .fill(c.fill)
    .stroke({ width: 5, color: c.line });
  // Wood grain.
  for (let y = -h / 2 + 22; y < h / 2 - 10; y += 26) {
    g.moveTo(-w / 2 + 14, y)
      .bezierCurveTo(-w / 6, y - 6, w / 6, y + 6, w / 2 - 14, y)
      .stroke({ width: 3, color: c.line, alpha: 0.25 });
  }
  const p = PATTERN[color];
  if (p === 'stripes') {
    for (let x = -w / 2 + 30; x < w / 2 - 10; x += 44)
      g.moveTo(x, -h / 2 + 6)
        .lineTo(x - 20, h / 2 - 6)
        .stroke({ width: 9, color: c.light, alpha: 0.75 });
  } else if (p === 'spots') {
    for (let y = -h / 2 + 28; y < h / 2 - 16; y += 46)
      for (let x = -w / 2 + 28 + ((y / 46) % 2 ? 22 : 0); x < w / 2 - 16; x += 46)
        g.circle(x, y, 9).fill({ color: c.light, alpha: 0.85 });
  } else {
    for (let y = -h / 2 + 34; y < h / 2 - 20; y += 60)
      for (let x = -w / 2 + 34; x < w / 2 - 20; x += 60)
        g.circle(x, y, 13).stroke({ width: 5, color: c.light, alpha: 0.85 });
  }
  return g;
}

export function fruitArt(kind: Fruit): Graphics {
  if (kind === 'plum' || kind === 'strawberry' || kind === 'banana') return smallFruit(kind);
  const g = new Graphics();
  const line = (color: number) => ({ width: 4, color, join: 'round' as const });
  if (kind === 'apple') {
    const c = swatch.red;
    g.moveTo(0, -16)
      .bezierCurveTo(-30, -32, -40, 12, -14, 28)
      .bezierCurveTo(-6, 32, 6, 32, 14, 28)
      .bezierCurveTo(40, 12, 30, -32, 0, -16)
      .fill(c.fill)
      .stroke(line(c.line));
  } else if (kind === 'pear') {
    const c = swatch.green;
    g.moveTo(0, -30)
      .bezierCurveTo(14, -30, 12, -6, 24, 10)
      .bezierCurveTo(34, 30, 14, 34, 0, 34)
      .bezierCurveTo(-14, 34, -34, 30, -24, 10)
      .bezierCurveTo(-12, -6, -14, -30, 0, -30)
      .fill(c.fill)
      .stroke(line(c.line));
  } else if (kind === 'orange') {
    const c = swatch.orange;
    g.circle(0, 4, 29).fill(c.fill).stroke(line(c.line));
    for (const [x, y] of [
      [-12, 14],
      [6, 20],
      [14, 2],
      [-2, -6],
      [-16, -4],
    ])
      g.circle(x, y, 2).fill({ color: c.line, alpha: 0.45 });
  }
  g.moveTo(0, -18).lineTo(3, -32).stroke({ width: 5, color: swatch.brown.line, cap: 'round' });
  g.ellipse(13, -30, 10, 5).fill(swatch.green.fill).stroke({ width: 3, color: swatch.green.line });
  g.ellipse(-10, -4, 5, 8).fill({ color: 0xffffff, alpha: 0.4 });
  return g;
}
