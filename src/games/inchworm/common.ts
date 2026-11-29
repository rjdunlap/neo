import { Container, Graphics } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import type { Thing } from './logic';
import { U } from './layout';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function wormArt(): Container {
  const c = new Container();
  const g = new Graphics();
  for (let k = 0; k < 5; k++)
    g.circle(-U / 2 + 12 + k * 16, 0, 11)
      .fill(k === 4 ? swatch.green.fill : swatch.green.light)
      .stroke({ width: 3, color: swatch.green.line });
  g.circle(U / 2 - 12, -3, 2.5).fill(ink);
  c.addChild(g);
  return c;
}

export function thingArt(thing: Thing, length: number, unit = U): Graphics {
  const w = length * unit;
  const g = new Graphics();
  if (thing === 'leaf') {
    g.moveTo(0, 0)
      .quadraticCurveTo(w / 2, -34, w, 0)
      .quadraticCurveTo(w / 2, 34, 0, 0)
      .fill(swatch.green.fill)
      .stroke({ width: 4, color: swatch.green.line });
    g.moveTo(4, 0)
      .lineTo(w - 4, 0)
      .stroke({ width: 3, color: swatch.green.line });
  } else if (thing === 'pencil') {
    g.rect(0, -14, w - 30, 28)
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: swatch.yellow.line });
    g.poly([w - 30, -14, w, 0, w - 30, 14])
      .fill(wood.light)
      .stroke({ width: 3, color: wood.line })
      .poly([w - 9, -4, w, 0, w - 9, 4])
      .fill(ink);
    g.rect(0, -14, 14, 28).fill(swatch.pink.fill);
  } else if (thing === 'snake') {
    g.roundRect(0, -14, w, 28, 14).fill(swatch.purple.fill).stroke({ width: 3, color: swatch.purple.line });
    for (let x = 20; x < w - 20; x += 30) g.circle(x, 0, 5).fill(swatch.purple.light);
    g.circle(w - 14, -4, 3).fill(ink);
  } else if (thing === 'crayon') {
    g.poly([w - 26, -14, w - 3, -4, w - 3, 4, w - 26, 14])
      .fill(swatch.blue.fill)
      .stroke({ width: 3, color: swatch.blue.line });
    g.roundRect(0, -14, w - 24, 28, 6)
      .fill(swatch.blue.fill)
      .stroke({ width: 3, color: swatch.blue.line });
    g.rect(12, -14, Math.max(10, w - 54), 28)
      .fill(swatch.blue.light)
      .stroke({ width: 2, color: swatch.blue.line });
  } else if (thing === 'carrot') {
    // Leaves sprout from the wide end at the start; the root tapers to its tip at the end.
    for (const a of [-0.5, 0, 0.5])
      g.ellipse(-12, a * 26, 14, 6)
        .fill(swatch.green.fill)
        .stroke({ width: 2, color: swatch.green.line });
    g.moveTo(0, -18)
      .quadraticCurveTo(w * 0.6, -14, w, 0)
      .quadraticCurveTo(w * 0.6, 14, 0, 18)
      .closePath()
      .fill(swatch.orange.fill)
      .stroke({ width: 3, color: swatch.orange.line });
    for (let x = 24; x < w * 0.8; x += 34)
      g.moveTo(x, -8)
        .lineTo(x + 10, -6)
        .stroke({ width: 2, color: swatch.orange.line });
  } else if (thing === 'rope') {
    g.roundRect(0, -11, w, 22, 11).fill(wood.light).stroke({ width: 3, color: wood.line });
    for (let x = 10; x < w - 10; x += 14)
      g.moveTo(x, -10)
        .lineTo(x + 9, 10)
        .stroke({ width: 2, color: wood.line });
  } else if (thing === 'paintbrush') {
    g.roundRect(0, -8, w - 58, 16, 8)
      .fill(swatch.red.fill)
      .stroke({ width: 3, color: swatch.red.line });
    g.rect(w - 60, -12, 22, 24)
      .fill(swatch.white.light)
      .stroke({ width: 3, color: swatch.white.line });
    g.moveTo(w - 38, -12)
      .quadraticCurveTo(w - 8, -12, w, 0)
      .quadraticCurveTo(w - 8, 12, w - 38, 12)
      .closePath()
      .fill(wood.light)
      .stroke({ width: 3, color: wood.line });
    g.moveTo(w - 14, -7)
      .quadraticCurveTo(w - 4, -5, w, 0)
      .quadraticCurveTo(w - 4, 5, w - 14, 7)
      .closePath()
      .fill(swatch.purple.fill);
  } else if (thing === 'feather') {
    // The vane hugs the quill, which runs the whole length.
    g.moveTo(w * 0.18, 0)
      .quadraticCurveTo(w * 0.5, -30, w, 0)
      .quadraticCurveTo(w * 0.5, 30, w * 0.18, 0)
      .fill(swatch.teal.light)
      .stroke({ width: 3, color: swatch.teal.line });
    for (let x = w * 0.28; x < w * 0.92; x += 18)
      g.moveTo(x, 0)
        .lineTo(x + 10, -14)
        .moveTo(x, 0)
        .lineTo(x + 10, 14)
        .stroke({ width: 2, color: swatch.teal.line });
    g.moveTo(0, 0).lineTo(w, 0).stroke({ width: 4, color: swatch.teal.line });
  } else {
    g.roundRect(0, -10, w, 20, 10).fill(wood.fill).stroke({ width: 3, color: wood.line });
  }
  return g;
}
