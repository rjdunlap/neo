import { Container, Graphics } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { colourOf, silhouetteOf, RADIUS } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const SHADOW_Y = RADIUS - 6;

/** A kind's picture, about 70 units across, centred on (0, 0): its silhouette in its colour. */
export function kindArt(kind: number): Graphics {
  const c = swatch[colourOf(kind)];
  const g = new Graphics();
  const line = { width: 4, color: c.line, join: 'round' as const, cap: 'round' as const };
  switch (silhouetteOf(kind)) {
    case 0: // shell: a ridged fan on a little hinge
      g.moveTo(-32, 4)
        .bezierCurveTo(-34, -36, 34, -36, 32, 4)
        .lineTo(10, 22)
        .lineTo(-10, 22)
        .closePath()
        .fill(c.fill)
        .stroke(line);
      for (const x of [-20, -8, 4, 16])
        g.moveTo(0, 20)
          .lineTo(x * 1.3 + 2, -20)
          .stroke({ width: 3, color: c.line, alpha: 0.7 });
      g.roundRect(-12, 20, 24, 10, 4).fill(c.fill).stroke(line);
      break;
    case 1: // acorn: a nut under a bumpy cap, with a stem
      g.ellipse(0, 10, 22, 24).fill(c.light).stroke(line);
      g.moveTo(-28, -6).bezierCurveTo(-28, -30, 28, -30, 28, -6).closePath().fill(c.fill).stroke(line);
      for (const x of [-16, -4, 8, 18]) g.circle(x, -14, 3).fill(c.line);
      g.moveTo(0, -24).lineTo(4, -34).stroke({ width: 5, color: c.line, cap: 'round' });
      break;
    case 2: // apple: two lobes, a stem and a leaf
      g.moveTo(0, -16)
        .bezierCurveTo(-30, -32, -40, 12, -14, 28)
        .bezierCurveTo(-6, 32, 6, 32, 14, 28)
        .bezierCurveTo(40, 12, 30, -32, 0, -16)
        .fill(c.fill)
        .stroke(line);
      g.moveTo(0, -16).lineTo(2, -30).stroke({ width: 5, color: swatch.brown.line, cap: 'round' });
      g.ellipse(12, -28, 10, 5).fill(swatch.green.fill).stroke({ width: 3, color: swatch.green.line });
      g.ellipse(-12, -6, 5, 8).fill({ color: 0xffffff, alpha: 0.4 });
      break;
    case 3: // star: a sea star with five arms
      g.star(0, 2, 5, 34, 15).fill(c.fill).stroke(line);
      for (const [x, y] of [
        [0, -14],
        [-12, 0],
        [12, 0],
        [-7, 14],
        [7, 14],
        [0, 2],
      ])
        g.circle(x, y, 2.5).fill(c.line);
      break;
    case 4: // leaf: a pointed leaf with a midrib and a stalk
      g.moveTo(0, -34)
        .bezierCurveTo(30, -18, 26, 18, 0, 30)
        .bezierCurveTo(-26, 18, -30, -18, 0, -34)
        .fill(c.fill)
        .stroke(line);
      g.moveTo(0, -28).lineTo(0, 36).stroke({ width: 3, color: c.line, cap: 'round' });
      for (const y of [-12, 2, 16])
        g.moveTo(0, y)
          .lineTo(12, y - 8)
          .moveTo(0, y)
          .lineTo(-12, y - 8)
          .stroke({ width: 2, color: c.line });
      break;
    case 5: // toy duck: a round body, a head and a beak
      g.ellipse(4, 12, 30, 18).fill(c.fill).stroke(line);
      g.circle(-12, -12, 15).fill(c.fill).stroke(line);
      g.poly([-26, -12, -40, -6, -26, -4])
        .fill(swatch.orange.fill)
        .stroke({ width: 3, color: swatch.orange.line, join: 'round' });
      g.circle(-14, -16, 3).fill(ink);
      g.moveTo(4, 8).bezierCurveTo(14, 2, 24, 6, 28, 14).stroke({ width: 3, color: c.line });
      break;
    case 6: // flower: five petals round a yellow middle
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        g.circle(Math.cos(a) * 18, Math.sin(a) * 18, 14)
          .fill(c.fill)
          .stroke({ width: 3, color: c.line });
      }
      g.circle(0, 0, 11).fill(swatch.yellow.fill).stroke({ width: 3, color: swatch.yellow.line });
      break;
    case 7: // mushroom: a spotted cap on a pale stem
      g.roundRect(-10, -2, 20, 32, 8).fill(0xfff6e8).stroke({ width: 4, color: swatch.brown.line });
      g.moveTo(-34, 2).bezierCurveTo(-34, -40, 34, -40, 34, 2).closePath().fill(c.fill).stroke(line);
      for (const [x, y, r] of [
        [-16, -12, 5],
        [6, -20, 6],
        [18, -6, 4],
      ])
        g.circle(x, y, r).fill(0xffffff);
      break;
    case 8: // feather: a curved quill with barbs either side
      g.moveTo(-6, 36)
        .bezierCurveTo(-30, 10, -22, -24, 14, -36)
        .bezierCurveTo(26, -14, 18, 18, -6, 36)
        .closePath()
        .fill(c.fill)
        .stroke(line);
      g.moveTo(-10, 40)
        .bezierCurveTo(-4, 10, 2, -14, 12, -32)
        .stroke({ width: 3, color: c.line, cap: 'round' });
      for (const [x, y] of [
        [-4, 16],
        [0, 2],
        [4, -12],
      ])
        g.moveTo(x, y)
          .lineTo(x - 14, y - 4)
          .moveTo(x, y)
          .lineTo(x + 12, y - 10)
          .stroke({ width: 2, color: c.line });
      break;
    case 9: {
      // sock: a leg with a ribbed top, bent at the ankle into a foot, with a heel and toe in another colour
      const patch = c.fill === swatch.white.fill ? swatch.blue : swatch.white;
      g.moveTo(-14, -34)
        .lineTo(10, -34)
        .lineTo(10, 6)
        .lineTo(30, 18)
        .bezierCurveTo(40, 24, 34, 38, 22, 36)
        .lineTo(-6, 26)
        .bezierCurveTo(-18, 22, -16, 12, -14, 6)
        .closePath()
        .fill(c.fill)
        .stroke(line);
      g.moveTo(-14, 6).bezierCurveTo(-18, 20, -10, 26, -2, 26).lineTo(-2, 14).closePath().fill(patch.fill);
      g.moveTo(24, 20).bezierCurveTo(36, 24, 36, 36, 22, 36).lineTo(20, 22).closePath().fill(patch.fill);
      for (const y of [-28, -22])
        g.moveTo(-14, y).lineTo(10, y).stroke({ width: 3, color: c.line, alpha: 0.7 });
      g.moveTo(-14, -34)
        .lineTo(10, -34)
        .lineTo(10, 6)
        .lineTo(30, 18)
        .bezierCurveTo(40, 24, 34, 38, 22, 36)
        .lineTo(-6, 26)
        .bezierCurveTo(-18, 22, -16, 12, -14, 6)
        .closePath()
        .stroke(line);
      break;
    }
  }
  return g;
}

/** A piece: the picture on a round tile, with a shade drawn over it while something lies on top. */
export class Piece extends Container {
  readonly shade = new Graphics();
  readonly shadow = new Graphics().ellipse(0, 0, RADIUS - 6, 10).fill({ color: ink, alpha: 0.15 });
  constructor(readonly kind: number) {
    super();
    const c = swatch[colourOf(kind)];
    this.shadow.y = SHADOW_Y;
    this.addChild(
      this.shadow,
      new Graphics()
        .circle(0, 0, RADIUS - 4)
        .fill(0xffffff)
        .stroke({ width: 4, color: c.line })
        .circle(0, 0, RADIUS - 12)
        .fill(c.light),
      kindArt(kind),
      this.shade.circle(0, 0, RADIUS - 2).fill({ color: ink, alpha: 0.3 }),
    );
    this.eventMode = 'none';
  }
}

export function basketArt(w: number, h: number): Graphics {
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2 + 18, w, h - 18, 22)
    .fill(wood.fill)
    .stroke({ width: 5, color: wood.line });
  for (let y = -h / 2 + 34; y < h / 2 - 8; y += 18)
    g.moveTo(-w / 2 + 8, y)
      .lineTo(w / 2 - 8, y)
      .stroke({ width: 3, color: wood.line, alpha: 0.6 });
  g.moveTo(-w / 2 + 20, -h / 2 + 20)
    .bezierCurveTo(-w / 2 + 20, -h / 2 - 22, w / 2 - 20, -h / 2 - 22, w / 2 - 20, -h / 2 + 20)
    .stroke({ width: 7, color: wood.line, cap: 'round' });
  return g;
}
