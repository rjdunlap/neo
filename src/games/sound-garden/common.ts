import { Container, Graphics } from 'pixi.js';
import { Critter, CRITTERS } from '../../art/critter';
import { ink, swatch, wood } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export type Kind =
  'bird' | 'frog' | 'bunny' | 'turtle' | 'up' | 'down' | 'same' | 'bell' | 'woodpecker' | 'drum';

export const line = (color: number, width = 6) => ({
  width,
  color,
  cap: 'round' as const,
  join: 'round' as const,
});

/** The garden's singers and the answer pictures, all code-drawn. */
export function art(kind: Kind): Container {
  const c = new Container();
  const g = new Graphics();
  c.addChild(g);
  switch (kind) {
    case 'bird':
    case 'woodpecker': {
      const body = kind === 'bird' ? swatch.blue : swatch.brown;
      g.ellipse(0, 0, 58, 50).fill(body.fill).stroke(line(body.line));
      g.ellipse(-14, 8, 30, 20).fill(body.light).stroke(line(body.line, 4));
      g.poly([50, -6, 84, 4, 50, 14]).fill(swatch.orange.fill).stroke(line(swatch.orange.line, 4));
      g.circle(26, -14, 9).fill(0xffffff).circle(28, -14, 5).fill(ink);
      if (kind === 'woodpecker')
        g.moveTo(-10, -48)
          .quadraticCurveTo(10, -76, 30, -44)
          .fill(swatch.red.fill)
          .stroke(line(swatch.red.line, 4));
      g.moveTo(-10, 48).lineTo(-14, 66).moveTo(10, 48).lineTo(12, 66).stroke(line(swatch.orange.line, 5));
      break;
    }
    case 'frog':
      g.ellipse(0, 20, 78, 52).fill(swatch.green.fill).stroke(line(swatch.green.line));
      for (const s of [-1, 1])
        g.circle(s * 34, -26, 24)
          .fill(swatch.green.fill)
          .stroke(line(swatch.green.line))
          .circle(s * 34, -26, 12)
          .fill(0xffffff)
          .circle(s * 34, -24, 7)
          .fill(ink);
      g.moveTo(-36, 26).quadraticCurveTo(0, 50, 36, 26).stroke(line(swatch.green.line, 5));
      break;
    case 'bunny': {
      const b = new Critter(CRITTERS.bunny);
      b.scale.set(0.46);
      b.y = 60;
      c.addChild(b);
      break;
    }
    case 'turtle':
      for (const x of [-46, 46])
        g.ellipse(x, 40, 16, 12).fill(swatch.green.light).stroke(line(swatch.green.line, 4));
      g.ellipse(70, 10, 24, 20)
        .fill(swatch.green.light)
        .stroke(line(swatch.green.line, 4))
        .circle(78, 4, 5)
        .fill(ink);
      g.moveTo(-70, 34)
        .bezierCurveTo(-70, -60, 70, -60, 70, 34)
        .closePath()
        .fill(swatch.brown.fill)
        .stroke(line(swatch.brown.line));
      for (const [x, y] of [
        [-30, 0],
        [0, -24],
        [30, 0],
        [0, 18],
      ])
        g.circle(x, y, 14).fill(swatch.brown.light);
      break;
    case 'up':
    case 'down': {
      const up = kind === 'up';
      const pts: number[] = [];
      for (let i = 0; i < 4; i++) {
        const x = -80 + i * 40;
        const y = up ? 50 - i * 30 : -40 + i * 30;
        pts.push(x, y, x + 40, y);
      }
      g.moveTo(-80, 60).lineTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      g.lineTo(80, 60)
        .closePath()
        .fill(up ? swatch.yellow.light : swatch.pink.light)
        .stroke(line(up ? swatch.yellow.line : swatch.pink.line));
      // A big arrow says which way.
      const ay = up ? -70 : -70;
      const dir = up ? -1 : 1;
      g.moveTo(-40, ay - dir * 20)
        .lineTo(40, ay + dir * 20)
        .stroke(line(ink, 8));
      g.poly(up ? [40, ay - 22, 52, ay - 18, 42, ay - 6] : [40, ay + 22, 52, ay + 18, 42, ay + 6])
        .fill(ink)
        .stroke(line(ink, 6));
      break;
    }
    case 'same':
      g.roundRect(-80, 20, 160, 35, 12).fill(swatch.green.light).stroke(line(swatch.green.line));
      g.moveTo(-60, -40).lineTo(60, -40).stroke(line(ink, 8));
      g.poly([40, -60, 62, -40, 40, -20]).stroke(line(ink, 8));
      break;
    case 'bell':
      g.moveTo(0, 40).lineTo(0, 80).stroke(line(swatch.green.line, 8));
      g.moveTo(-50, 40)
        .bezierCurveTo(-50, -60, 50, -60, 50, 40)
        .quadraticCurveTo(0, 20, -50, 40)
        .closePath()
        .fill(swatch.purple.fill)
        .stroke(line(swatch.purple.line));
      g.circle(0, 44, 10).fill(swatch.yellow.fill);
      break;
    case 'drum':
      g.roundRect(-34, 0, 68, 90, 20).fill(0xfff4e3).stroke(line(wood.line));
      g.moveTo(-110, 10)
        .bezierCurveTo(-110, -100, 110, -100, 110, 10)
        .quadraticCurveTo(0, 30, -110, 10)
        .closePath()
        .fill(swatch.red.fill)
        .stroke(line(swatch.red.line));
      for (const [x, y, r] of [
        [-50, -30, 14],
        [10, -50, 12],
        [55, -22, 16],
        [-10, -10, 9],
      ])
        g.circle(x, y, r).fill(0xffffff);
      break;
  }
  return c;
}
