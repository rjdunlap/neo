import { Graphics } from 'pixi.js';
import { ink, swatch, wood, type ColorName } from '../../art/palette';
import type { SeedKind, Shape } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function paper(shape: Shape, color: ColorName): Graphics {
  const g = new Graphics(),
    c = swatch[color];
  if (shape === 'flatten') g.roundRect(-80, -12, 160, 30, 8);
  else if (shape === 'slope') g.poly([-80, -28, 80, 14, 80, 34, -80, 34]);
  else if (shape === 'scoop')
    g.moveTo(-48, -30)
      .quadraticCurveTo(-45, 48, 0, 48)
      .quadraticCurveTo(45, 48, 48, -30)
      .lineTo(30, -30)
      .quadraticCurveTo(25, 20, 0, 20)
      .quadraticCurveTo(-25, 20, -30, -30)
      .closePath();
  else g.poly([-45, 34, -42, -34, -22, -18, 0, -42, 22, -18, 42, -34, 45, 34]);
  g.fill(c.fill).stroke({ width: 4, color: c.line, join: 'round' });
  const y = shape === 'flatten' ? 2 : shape === 'slope' ? 14 : shape === 'scoop' ? 34 : 0;
  g.circle(-12, y, 4)
    .circle(12, y, 4)
    .fill(ink)
    .moveTo(-6, y + 9)
    .quadraticCurveTo(0, y + 15, 6, y + 9)
    .stroke({ width: 2, color: ink });
  g.eventMode = 'none';
  return g;
}
/** A bean is a brown kidney, a sunflower seed a striped grey teardrop, an acorn a nut under its wooden cap. */
export function seedArt(kind: SeedKind = 'bean') {
  const g = new Graphics();
  if (kind === 'sunflower') {
    g.moveTo(0, -18)
      .quadraticCurveTo(13, -4, 9, 10)
      .quadraticCurveTo(0, 20, -9, 10)
      .quadraticCurveTo(-13, -4, 0, -18)
      .closePath()
      .fill(swatch.white.line)
      .stroke({ width: 3, color: ink });
    g.moveTo(-4, -8)
      .lineTo(-5, 12)
      .moveTo(4, -8)
      .lineTo(5, 12)
      .stroke({ width: 2, color: swatch.white.light });
  } else if (kind === 'acorn') {
    g.ellipse(0, 4, 11, 14).fill(swatch.brown.fill).stroke({ width: 3, color: swatch.brown.line });
    g.roundRect(-14, -14, 28, 13, 6)
      .fill(wood.fill)
      .stroke({ width: 3, color: wood.line })
      .moveTo(0, -14)
      .lineTo(2, -20)
      .stroke({ width: 3, color: wood.line });
  } else
    g.moveTo(-6, -16)
      .quadraticCurveTo(12, -20, 12, 0)
      .quadraticCurveTo(12, 20, -6, 16)
      .quadraticCurveTo(-14, 12, -10, 4)
      .quadraticCurveTo(-4, 0, -10, -4)
      .quadraticCurveTo(-14, -12, -6, -16)
      .closePath()
      .fill(swatch.brown.fill)
      .stroke({ width: 3, color: swatch.brown.line });
  return g;
}
