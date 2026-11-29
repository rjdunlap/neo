import { Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { puffs } from '../../art/shapes';
import type { CoverKind } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const GRASS = 0x9edb86;
export const SAND = 0xf3dba0;
export const BEACH: readonly CoverKind[] = ['umbrella', 'sandcastle', 'bucket', 'towel'];
export const RUG = 0xf3c9b0;
export const BEDROOM: readonly CoverKind[] = ['blanket', 'toybox', 'curtain', 'bed'];
export const CRITTER_SCALE = 0.55;
/** Where a critter's feet sit, relative to the bottom of its cover. The cover's top is at -150. */
// `top` (levels 10–11) shows only the top of the head over the cover: ears, horns or a tuft, never the face.
export const POSE = { hidden: 90, top: -48, peek: -82, out: -145 };

export const line = (color: number, width = 6) => ({
  width,
  color,
  join: 'round' as const,
  cap: 'round' as const,
});

export const ground = (kind: CoverKind) =>
  BEACH.includes(kind) ? SAND : BEDROOM.includes(kind) ? RUG : GRASS;

/** Something to hide behind, about 230 wide and 150 tall, standing on (0, 0). */
export function drawCover(kind: CoverKind, grass = true): Graphics {
  const g = new Graphics();
  switch (kind) {
    case 'hay':
      g.moveTo(-118, 0)
        .bezierCurveTo(-118, -120, -60, -152, 0, -152)
        .bezierCurveTo(60, -152, 118, -120, 118, 0)
        .closePath();
      g.fill(0xf2c94c).stroke(line(0xc99a2e));
      for (const [x, y] of [
        [-70, -40],
        [-30, -90],
        [20, -60],
        [60, -100],
        [80, -36],
        [-10, -124],
      ]) {
        g.moveTo(x, y)
          .lineTo(x + 18, y - 10)
          .stroke(line(0xc99a2e, 4));
      }
      break;
    case 'bush':
      puffs(
        g,
        [
          [-70, -58, 58],
          [0, -86, 66],
          [70, -58, 58],
          [-92, -26, 36],
          [92, -26, 36],
          [0, -40, 60],
        ],
        0x7cc463,
        0x4e9e3a,
      );
      for (const [x, y] of [
        [-60, -80],
        [30, -110],
        [74, -50],
        [-20, -40],
      ])
        g.circle(x, y, 8).fill(swatch.red.fill);
      break;
    case 'crate':
      g.roundRect(-110, -150, 220, 150, 10).fill(wood.fill).stroke(line(wood.line));
      g.moveTo(-100, -100).lineTo(100, -100).moveTo(-100, -50).lineTo(100, -50).stroke(line(wood.line, 4));
      g.moveTo(-96, -140).lineTo(96, -10).stroke(line(wood.line, 5));
      break;
    case 'flowerpot':
      g.poly([-100, -140, 100, -140, 72, 0, -72, 0])
        .fill(swatch.orange.fill)
        .stroke(line(swatch.orange.line));
      g.roundRect(-116, -150, 232, 30, 8).fill(swatch.orange.light).stroke(line(swatch.orange.line));
      g.circle(0, -65, 23).fill(swatch.yellow.fill);
      break;
    case 'sunflower':
      g.roundRect(-105, -150, 210, 150, 16).fill(swatch.green.fill).stroke(line(swatch.green.line));
      for (const x of [-65, 0, 65]) {
        g.moveTo(x, -10).lineTo(x, -98).stroke(line(swatch.green.line, 8));
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          g.circle(x + Math.cos(a) * 22, -110 + Math.sin(a) * 22, 14).fill(swatch.yellow.fill);
        }
        g.circle(x, -110, 18).fill(swatch.brown.fill).stroke(line(swatch.brown.line, 3));
      }
      break;
    case 'wheelbarrow':
      g.circle(-62, -10, 30).fill(swatch.brown.line).stroke(line(wood.line));
      g.circle(-62, -10, 12).fill(swatch.white.light);
      g.moveTo(56, -70).lineTo(92, 0).moveTo(65, -115).lineTo(125, -125).stroke(line(wood.line, 12));
      g.poly([-115, -150, 100, -150, 68, -42, -74, -42])
        .fill(swatch.teal.fill)
        .stroke(line(swatch.teal.line));
      break;
    case 'rock':
      g.poly([-116, 0, -110, -95, -62, -145, 48, -150, 106, -105, 120, 0])
        .fill(swatch.white.line)
        .stroke(line(swatch.brown.line));
      g.poly([-110, -95, -62, -145, 48, -150, 10, -94]).fill(swatch.white.light);
      g.moveTo(10, -94).lineTo(48, -34).lineTo(106, -105).stroke(line(swatch.brown.line, 4));
      break;
    case 'blanket':
      g.roundRect(-112, -150, 224, 150, 20).fill(swatch.purple.fill).stroke(line(swatch.purple.line));
      for (const [x, y] of [
        [-70, -105],
        [0, -60],
        [70, -105],
        [-60, -35],
        [60, -35],
        [0, -125],
      ])
        g.circle(x, y, 11).fill(swatch.purple.light);
      g.roundRect(-112, -150, 224, 28, 14).fill(swatch.white.light).stroke(line(swatch.purple.line, 4));
      break;
    case 'toybox':
      g.roundRect(-108, -140, 216, 140, 8).fill(swatch.blue.fill).stroke(line(swatch.blue.line));
      g.roundRect(-116, -150, 232, 30, 8).fill(swatch.yellow.fill).stroke(line(swatch.yellow.line));
      g.circle(-50, -70, 20).fill(swatch.red.fill);
      g.rect(10, -92, 36, 36).fill(swatch.green.fill);
      g.poly([-12, -40, 12, -40, 0, -18]).fill(swatch.yellow.light);
      break;
    case 'curtain':
      g.roundRect(-118, -150, 236, 150, 6).fill(swatch.teal.light).stroke(line(swatch.teal.line));
      g.moveTo(-118, -142)
        .bezierCurveTo(-60, -110, -40, -50, -34, 0)
        .lineTo(-118, 0)
        .closePath()
        .fill(swatch.teal.fill)
        .stroke(line(swatch.teal.line, 4));
      g.moveTo(118, -142)
        .bezierCurveTo(60, -110, 40, -50, 34, 0)
        .lineTo(118, 0)
        .closePath()
        .fill(swatch.teal.fill)
        .stroke(line(swatch.teal.line, 4));
      g.moveTo(-120, -150).lineTo(120, -150).stroke(line(wood.line, 8));
      break;
    case 'bed':
      g.roundRect(-116, -150, 232, 150, 12).fill(wood.fill).stroke(line(wood.line));
      g.roundRect(-100, -104, 200, 98, 10).fill(swatch.pink.light).stroke(line(swatch.pink.line, 4));
      g.roundRect(-92, -128, 80, 40, 16).fill(swatch.white.light).stroke(line(swatch.white.line, 4));
      g.roundRect(-100, -70, 200, 64, 10).fill(swatch.pink.fill);
      break;
    case 'umbrella':
      g.moveTo(0, 0).lineTo(0, -140).stroke(line(wood.line, 10));
      g.moveTo(-118, -70)
        .bezierCurveTo(-118, -170, 118, -170, 118, -70)
        .closePath()
        .fill(swatch.red.fill)
        .stroke(line(swatch.red.line));
      g.moveTo(-40, -148)
        .bezierCurveTo(-60, -120, -62, -92, -50, -72)
        .lineTo(-8, -72)
        .bezierCurveTo(-8, -100, -8, -126, -8, -158)
        .closePath()
        .fill(swatch.white.light);
      g.moveTo(40, -148)
        .bezierCurveTo(60, -120, 62, -92, 50, -72)
        .lineTo(8, -72)
        .bezierCurveTo(8, -100, 8, -126, 8, -158)
        .closePath()
        .fill(swatch.white.light);
      break;
    case 'sandcastle':
      // The wall stands as high as the side towers, so nothing shows between them in the top pose (levels 10–11).
      g.roundRect(-110, -130, 220, 130, 8).fill(swatch.yellow.light).stroke(line(swatch.yellow.line));
      for (const x of [-80, 80]) {
        g.roundRect(x - 30, -130, 60, 130, 6)
          .fill(swatch.yellow.light)
          .stroke(line(swatch.yellow.line));
        for (const d of [-20, 0, 20])
          g.rect(x + d - 6, -146, 12, 16)
            .fill(swatch.yellow.light)
            .stroke(line(swatch.yellow.line, 3));
      }
      g.roundRect(-30, -150, 60, 150, 6).fill(swatch.yellow.light).stroke(line(swatch.yellow.line));
      g.poly([-38, -148, 0, -190, 38, -148]).fill(swatch.red.fill).stroke(line(swatch.red.line, 4));
      g.roundRect(-14, -50, 28, 50, 14).fill(swatch.yellow.line);
      break;
    case 'bucket':
      g.moveTo(-70, -150).bezierCurveTo(-40, -250, 40, -250, 70, -150).stroke(line(swatch.white.line, 7));
      g.poly([-100, -140, 100, -140, 72, 0, -72, 0]).fill(swatch.blue.fill).stroke(line(swatch.blue.line));
      g.roundRect(-108, -150, 216, 24, 8).fill(swatch.blue.light).stroke(line(swatch.blue.line));
      g.circle(0, -66, 20).fill(swatch.yellow.fill);
      break;
    case 'towel':
      g.roundRect(-112, -150, 224, 150, 10).fill(swatch.pink.fill).stroke(line(swatch.pink.line));
      for (const x of [-72, -24, 24, 72]) g.rect(x - 11, -150, 22, 150).fill(swatch.white.light);
      for (const x of [-100, -80, 80, 100]) g.moveTo(x, 0).lineTo(x, 12).stroke(line(swatch.pink.line, 4));
      break;
    case 'door':
      g.roundRect(-110, -150, 220, 150, 8).fill(0xd9534f).stroke(line(0x9e2f2c));
      g.roundRect(-96, -136, 192, 122, 6).stroke(line(0xffffff, 6));
      g.moveTo(-96, -136).lineTo(96, -14).moveTo(96, -136).lineTo(-96, -14).stroke(line(0xffffff, 6));
      break;
  }
  // A strip of grass in front hides anything tucked down below.
  return grass ? g.roundRect(-130, -6, 260, 120, 20).fill(ground(kind)) : g;
}
