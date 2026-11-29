import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/** One flower, drawn so that no two share a silhouette or a color: it fills about `size` units around (0, 0). */
export function flowerArt(kind: number, size: number): Container {
  const r = size / 2;
  const g = new Graphics();
  const stem = (x0: number, y0: number, x1: number, y1: number) =>
    g
      .moveTo(x0, y0)
      .lineTo(x1, y1)
      .stroke({ width: r * 0.14, color: swatch.green.line, cap: 'round' });
  switch (kind % 5) {
    case 0: {
      // Daisy: white petals around a yellow middle.
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        g.circle(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.27);
      }
      g.fill(0xffffff).stroke({ width: r * 0.07, color: swatch.white.line, join: 'round' });
      g.circle(0, 0, r * 0.32)
        .fill(swatch.yellow.fill)
        .stroke({ width: r * 0.07, color: swatch.yellow.line });
      break;
    }
    case 1: {
      // Tulip: a red cup with three points, on a short stem with a leaf.
      stem(0, r * 0.2, 0, r * 0.9);
      g.ellipse(r * 0.3, r * 0.62, r * 0.28, r * 0.12)
        .fill(swatch.green.fill)
        .stroke({ width: r * 0.06, color: swatch.green.line });
      g.poly(
        [-0.5, -0.78, -0.22, -0.46, 0, -0.9, 0.22, -0.46, 0.5, -0.78, 0.46, -0.1, 0, 0.3, -0.46, -0.1].map(
          (v) => v * r,
        ),
      )
        .fill(swatch.red.fill)
        .stroke({ width: r * 0.08, color: swatch.red.line, join: 'round' });
      break;
    }
    case 2: {
      // Rose: a pink bloom curled into a spiral, with two leaves.
      g.ellipse(-r * 0.5, r * 0.55, r * 0.3, r * 0.13)
        .ellipse(r * 0.5, r * 0.55, r * 0.3, r * 0.13)
        .fill(swatch.green.fill)
        .stroke({ width: r * 0.06, color: swatch.green.line });
      g.circle(0, -r * 0.05, r * 0.62)
        .fill(swatch.pink.fill)
        .stroke({ width: r * 0.08, color: swatch.pink.line });
      g.arc(0, -r * 0.05, r * 0.4, Math.PI * 0.1, Math.PI * 1.7).stroke({
        width: r * 0.08,
        color: swatch.pink.line,
        cap: 'round',
      });
      g.moveTo(r * 0.12, -r * 0.05 - r * 0.26)
        .arc(0, -r * 0.05, r * 0.2, Math.PI * 1.5, Math.PI * 3)
        .stroke({ width: r * 0.08, color: swatch.pink.line, cap: 'round' });
      break;
    }
    case 3: {
      // Bluebell: a curved stem with three little hanging bells.
      g.moveTo(-r * 0.05, r * 0.95)
        .bezierCurveTo(-r * 0.05, r * 0.2, r * 0.1, -r * 0.5, -r * 0.35, -r * 0.7)
        .stroke({ width: r * 0.12, color: swatch.green.line, cap: 'round' });
      for (const [x, y] of [
        [-r * 0.38, -r * 0.55],
        [r * 0.12, -r * 0.1],
        [-r * 0.3, r * 0.25],
      ]) {
        g.ellipse(x, y, r * 0.26, r * 0.32)
          .fill(swatch.blue.fill)
          .stroke({ width: r * 0.07, color: swatch.blue.line });
        g.ellipse(x, y + r * 0.3, r * 0.34, r * 0.1)
          .fill(swatch.blue.light)
          .stroke({ width: r * 0.06, color: swatch.blue.line });
      }
      break;
    }
    default: {
      // Sunflower: a ring of yellow petals around a big brown middle.
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        g.circle(Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66, r * 0.2);
      }
      g.fill(swatch.yellow.fill).stroke({ width: r * 0.06, color: swatch.yellow.line, join: 'round' });
      g.circle(0, 0, r * 0.44)
        .fill(swatch.brown.line)
        .stroke({ width: r * 0.06, color: 0x6b4630 });
      for (const [x, y] of [
        [-0.15, -0.1],
        [0.12, -0.18],
        [0.18, 0.1],
        [-0.08, 0.17],
        [0.0, 0.0],
      ])
        g.circle(x * r, y * r, r * 0.05).fill(swatch.brown.fill);
      break;
    }
  }
  const c = new Container();
  c.addChild(g);
  return c;
}
