import { Graphics } from 'pixi.js';
import { ink, swatch } from './palette';

/**
 * The shut jar and the sun that melts what is in it, shared by Melt and Freeze's sealed jar (level 9) and Seesaw Balance's
 * Weigh It (level 18). The jar stands on (0, 0): its glass is about 100 wide and 128 tall, the lid reaches 150.
 */

/** Ice's colours: a pale blue-white body, the blue outline, a white shine. */
export const ICE = { fill: 0xd6f1ff, line: swatch.blue.line, light: swatch.white.fill } as const;

/** A big warm sun, about 110 units across, centred on (0, 0). */
export function sunArt(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.moveTo(Math.cos(a) * 40, Math.sin(a) * 40).lineTo(Math.cos(a) * 56, Math.sin(a) * 56);
  }
  g.stroke({ width: 10, color: swatch.orange.fill, cap: 'round' });
  g.circle(0, 0, 36).fill(swatch.yellow.fill).stroke({ width: 5, color: swatch.orange.line });
  g.circle(-12, -4, 4).fill(ink).circle(12, -4, 4).fill(ink);
  g.moveTo(-12, 10).quadraticCurveTo(0, 20, 12, 10).stroke({ width: 4, color: ink, cap: 'round' });
  return g;
}

/** The jar's glass, about 100 units wide and 128 tall, standing on (0, 0). */
export function jarGlassArt(): Graphics {
  const glass = swatch.blue;
  return new Graphics()
    .roundRect(-50, -128, 100, 128, 20)
    .fill({ color: glass.light, alpha: 0.35 })
    .stroke({ width: 5, color: glass.line })
    .roundRect(-34, -112, 10, 70, 5)
    .fill({ color: 0xffffff, alpha: 0.55 });
}

/** The jar's lid, shut: a screw cap over the rim, drawn over the glass. */
export function jarLidArt(): Graphics {
  return new Graphics()
    .roundRect(-58, -150, 116, 28, 10)
    .fill(swatch.red.fill)
    .stroke({ width: 5, color: swatch.red.line })
    .moveTo(-40, -136)
    .lineTo(40, -136)
    .stroke({ width: 3, color: swatch.red.line, alpha: 0.6 });
}

/**
 * What is inside the jar, drawn between the glass and the lid: 1 to 4 small ice cubes stacked on its floor, or, melted,
 * a layer of water whose height grows with how many cubes made it. Never sized to suggest a weight.
 */
export function jarIceArt(cubes: number, melted: boolean): Graphics {
  const g = new Graphics();
  const n = Math.max(1, Math.min(4, Math.round(cubes)));
  if (melted) {
    const h = 8 + 7 * n;
    g.roundRect(-44, -6 - h, 88, h, 10)
      .fill({ color: ICE.fill, alpha: 0.85 })
      .stroke({ width: 4, color: ICE.line, alpha: 0.8 });
    g.ellipse(-16, -2 - h, 18, 4).fill({ color: ICE.light, alpha: 0.7 });
    return g;
  }
  // Two cubes side by side on the floor, the third and fourth on top of them.
  const spots = [
    [-20, -6],
    [20, -6],
    [-20, -46],
    [20, -46],
  ].slice(0, n);
  for (const [x, y] of spots) {
    g.roundRect(x - 18, y - 36, 36, 36, 7)
      .fill({ color: ICE.fill, alpha: 0.9 })
      .stroke({ width: 4, color: ICE.line });
    g.roundRect(x - 12, y - 31, 7, 14, 3).fill({ color: ICE.light, alpha: 0.9 });
  }
  return g;
}
