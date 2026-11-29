import { Container, Graphics } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { prop } from '../../art/props';
import type { Food } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export function foodArt(food: Food): Container {
  const c = new Container();
  const g = new Graphics();
  const line = (color: number, width = 4) => ({
    width,
    color,
    join: 'round' as const,
    cap: 'round' as const,
  });
  switch (food) {
    case 'hay':
      g.roundRect(-34, -24, 68, 48, 10).fill(swatch.yellow.fill).stroke(line(swatch.yellow.line));
      for (const y of [-12, 0, 12])
        g.moveTo(-28, y)
          .lineTo(28, y + 3)
          .stroke(line(swatch.yellow.line, 3));
      g.rect(-4, -24, 8, 48).fill(swatch.red.fill);
      break;
    case 'grass':
      // A tuft of long blades on a clump of earth: darker than the meadow so it reads on any scene.
      g.ellipse(0, 22, 30, 10).fill(wood.fill).stroke(line(wood.line, 3));
      for (const [x, tip, lean] of [
        [-20, -18, -10],
        [-10, -30, -4],
        [0, -36, 2],
        [10, -30, 6],
        [20, -18, 12],
      ]) {
        g.poly([x - 6, 20, x + 6, 20, x + lean, tip])
          .fill(swatch.green.fill)
          .stroke(line(swatch.green.line, 3));
      }
      break;
    case 'bone':
      g.roundRect(-26, -7, 52, 14, 7).fill(0xffffff).stroke(line(swatch.white.line));
      for (const x of [-28, 28])
        for (const y of [-8, 8]) g.circle(x, y, 10).fill(0xffffff).stroke(line(swatch.white.line));
      break;
    case 'fish':
      g.poly([18, 0, 36, -14, 36, 14]).fill(swatch.blue.fill).stroke(line(swatch.blue.line));
      g.ellipse(0, 0, 26, 15)
        .fill(swatch.blue.fill)
        .stroke(line(swatch.blue.line))
        .circle(-12, -3, 3.5)
        .fill(ink);
      break;
    case 'seeds':
      g.ellipse(0, 14, 34, 12).fill(wood.light);
      for (const [x, y] of [
        [-16, 8],
        [-4, 2],
        [10, 8],
        [20, 14],
        [-10, 16],
        [4, 14],
        [0, -4],
        [-20, 16],
      ])
        g.ellipse(x, y, 5, 3).fill(wood.line);
      break;
    case 'apple':
      c.addChild(prop('apple', 'red'));
      return c;
    case 'oats':
      // A red feed bucket heaped with pale oat flakes.
      g.ellipse(0, -14, 30, 10).fill(0xf6e7c1).stroke(line(0xc9b07a, 3));
      for (const [x, y] of [
        [-14, -18],
        [-2, -22],
        [10, -18],
        [18, -12],
        [-20, -10],
        [4, -12],
      ])
        g.ellipse(x, y, 6, 4).fill(0xe8d29a);
      g.poly([-30, -12, 30, -12, 22, 26, -22, 26]).fill(swatch.red.fill).stroke(line(swatch.red.line));
      g.moveTo(-26, 0).lineTo(26, 0).stroke(line(swatch.red.line, 3));
      break;
    case 'corn':
      // A cob of yellow kernels in green husks.
      for (const side of [-1, 1])
        g.moveTo(0, 30)
          .quadraticCurveTo(side * 30, 10, side * 16, -24)
          .quadraticCurveTo(side * 8, 4, 0, 30)
          .fill(swatch.green.fill)
          .stroke(line(swatch.green.line, 3));
      g.ellipse(0, -2, 13, 30).fill(swatch.yellow.fill).stroke(line(swatch.yellow.line));
      for (const y of [-20, -8, 4, 16]) for (const x of [-5, 5]) g.circle(x, y, 3).fill(swatch.yellow.line);
      break;
    case 'grain':
      // Two ears of golden grain on thin stalks.
      for (const [x, lean] of [
        [-10, -0.2],
        [10, 0.2],
      ]) {
        const tipX = x + lean * 40;
        g.moveTo(x, 34).lineTo(tipX, -2).stroke(line(wood.line, 4));
        for (let k = 0; k < 4; k++) {
          const t = k * 9;
          for (const side of [-1, 1])
            g.ellipse(tipX + lean * t + side * 6, -6 - t, 5, 8)
              .fill(swatch.yellow.light)
              .stroke(line(wood.line, 2));
        }
      }
      break;
    case 'honey':
      g.roundRect(-26, -18, 52, 46, 14).fill(swatch.yellow.fill).stroke(line(swatch.orange.line));
      g.rect(-28, -26, 56, 12).fill(wood.fill).stroke(line(wood.line, 3));
      g.moveTo(-26, -4).quadraticCurveTo(-18, 8, -10, -4).stroke(line(swatch.orange.fill, 6));
      break;
  }
  c.addChild(g);
  return c;
}
