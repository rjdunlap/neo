import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { label } from '../../ui/text';
import type { Kind, Quarter } from './logic';

/** Water, stone and the hillside, from the shared palette. */
export const WATER = swatch.blue;
export const STONE = { fill: 0xe8dcc4, line: 0x9c8a6a, dark: 0xc9b896 };
export const CHANNEL = { laid: 0x9c8a6a, mark: 0xc9b896 };

/**
 * A point's stone, by kind: never told apart by colour alone. The spring is a rock with a falling line, a basin a plain
 * ring, a fountain a bowl with a jet, the bath a long pool with steps, a house a roof. Its height numeral sits below.
 * At level 4 a fountain, bath or house flies its quarter's pennant at the top left: west a triangle, east a swallowtail.
 */
export function pointArt(
  kind: Kind,
  height: number,
  size: number,
  style = 0,
  fill = 0,
  quarter?: Quarter,
): Container {
  const c = new Container();
  const r = size / 2;
  const g = new Graphics();
  // The stone disc every point stands on, so its tap area reads as one place.
  g.circle(0, 0, r - 4)
    .fill(0xf6efe0)
    .stroke({ width: 4, color: STONE.line });
  if (kind === 'spring') {
    g.poly([-30, 6, -20, -22, 4, -30, 26, -14, 30, 10, 0, 16])
      .fill(STONE.dark)
      .stroke({ width: 4, color: STONE.line });
    g.moveTo(-2, -10).lineTo(-2, 22).stroke({ width: 7, color: WATER.fill, cap: 'round' });
  } else if (kind === 'basin') {
    g.circle(0, -6, 22).stroke({ width: 7, color: STONE.line });
    if (fill) g.circle(0, -6, 15).fill(WATER.light);
  } else if (kind === 'fountain') {
    g.moveTo(-30, -4)
      .quadraticCurveTo(0, 30, 30, -4)
      .closePath()
      .fill(fill ? WATER.light : STONE.fill)
      .stroke({ width: 5, color: STONE.line });
    g.rect(-6, 14, 12, 12).fill(STONE.dark);
    if (fill) {
      g.moveTo(0, -4).lineTo(0, -30).stroke({ width: 6, color: WATER.fill, cap: 'round' });
      g.circle(-8, -30, 4).fill(WATER.fill).circle(8, -30, 4).fill(WATER.fill);
    }
  } else if (kind === 'bath') {
    g.roundRect(-34, -18, 68, 26, 6)
      .fill(fill ? WATER.light : STONE.fill)
      .stroke({ width: 5, color: STONE.line });
    for (let i = 0; i < 3; i++) g.rect(-34 + i * 8, 8 + i * 0, 6, 8 + i * 4).fill(STONE.dark);
  } else {
    const wall = style ? swatch.peach.fill : swatch.yellow.light;
    g.rect(-22, -4, 44, 28).fill(wall).stroke({ width: 4, color: STONE.line });
    g.poly(style ? [-30, -4, 0, -30, 30, -4] : [-30, -4, -14, -28, 14, -28, 30, -4])
      .fill(swatch.red.fill)
      .stroke({ width: 4, color: swatch.red.line });
    g.rect(-6, 8, 12, 16).fill(fill ? WATER.fill : STONE.line);
  }
  c.addChild(g);
  if (quarter) c.addChild(pennantArt(quarter, r));
  const n = label(String(height), 26, ink);
  n.position.set(r - 18, r - 18);
  const badge = new Graphics()
    .circle(r - 18, r - 18, 17)
    .fill(0xffffff)
    .stroke({ width: 3, color: STONE.line });
  c.addChild(badge, n);
  return c;
}

/** A quarter's pennant on a short pole at a stone's top left: never told apart by colour alone. */
export function pennantArt(quarter: Quarter, r: number): Graphics {
  const g = new Graphics();
  const x = -r + 16;
  const y = -r + 4;
  g.moveTo(x, y + 30)
    .lineTo(x, y - 6)
    .stroke({ width: 4, color: STONE.line, cap: 'round' });
  if (quarter === 'west') g.poly([x, y - 6, x + 26, y + 3, x, y + 12]);
  else g.poly([x, y - 6, x + 28, y - 6, x + 18, y + 3, x + 28, y + 12, x, y + 12]);
  g.fill(quarter === 'west' ? swatch.orange.fill : swatch.purple.fill).stroke({
    width: 3,
    color: ink,
    join: 'round',
  });
  return g;
}

/**
 * A small paper tag hanging below a fountain stone (level 3): blank by default so it gives nothing away; when signed,
 * shows a crayon drop crossed out.
 */
export function dryTagArt(signed: boolean, size: number): Container {
  const c = new Container();
  const w = Math.min(48, size - 12);
  const h = Math.min(50, size - 10);
  const g = new Graphics();
  g.roundRect(-w / 2, -h / 2, w, h, 8)
    .fill(0xfff9ec)
    .stroke({ width: 3, color: STONE.line });
  g.circle(0, -h / 2 + 8, 3.5).fill(STONE.dark);
  if (signed) {
    // Blue drop crossed out with a warm red crayon slash.
    g.moveTo(0, -10)
      .quadraticCurveTo(12, 4, 0, 14)
      .quadraticCurveTo(-12, 4, 0, -10)
      .closePath()
      .fill(WATER.fill);
    g.moveTo(-13, 13)
      .lineTo(13, -13)
      .moveTo(-13, -13)
      .lineTo(13, 13)
      .stroke({ width: 4.5, color: swatch.red.fill, cap: 'round' });
  }
  c.addChild(g);
  return c;
}

export const openIcon = () =>
  new Graphics()
    .moveTo(-20, -24)
    .lineTo(-20, 8)
    .quadraticCurveTo(-20, 24, 0, 24)
    .lineTo(24, 24)
    .stroke({ width: 10, color: WATER.fill, cap: 'round', join: 'round' })
    .poly([-34, -24, -6, -24, -20, -36])
    .fill(STONE.line);
export const showIcon = () =>
  new Graphics()
    .circle(0, -8, 20)
    .fill(swatch.yellow.fill)
    .stroke({ width: 4, color: swatch.yellow.line })
    .roundRect(-11, 12, 22, 14, 4)
    .fill(0xc9ccd6)
    .stroke({ width: 3, color: 0x8c8c9c });
export const clearIcon = () =>
  new Graphics()
    .moveTo(-20, -20)
    .lineTo(20, 20)
    .moveTo(20, -20)
    .lineTo(-20, 20)
    .stroke({ width: 9, color: ink, cap: 'round' });

/** The hub icon: a fountain bowl under a falling channel. */
export function commissionerIcon(): Container {
  const c = new Container();
  const g = new Graphics();
  g.moveTo(-40, -50).lineTo(0, -14).stroke({ width: 12, color: CHANNEL.laid, cap: 'round' });
  g.moveTo(-40, -50).lineTo(0, -14).stroke({ width: 5, color: WATER.fill, cap: 'round' });
  g.moveTo(-34, -6)
    .quadraticCurveTo(0, 34, 34, -6)
    .closePath()
    .fill(WATER.light)
    .stroke({ width: 5, color: STONE.line });
  g.rect(-8, 14, 16, 16).fill(STONE.dark);
  g.moveTo(0, -8).lineTo(0, -30).stroke({ width: 6, color: WATER.fill, cap: 'round' });
  c.addChild(g);
  return c;
}

/** The sticker: three stacked fountain bowls overflowing into each other. */
export function commissionerSticker(): Container {
  const c = new Container();
  const g = new Graphics();
  [-30, 0, 30].forEach((y, i) => {
    const x = (i - 1) * 16;
    g.moveTo(x - 26, y - 6)
      .quadraticCurveTo(x, y + 18, x + 26, y - 6)
      .closePath()
      .fill(WATER.light)
      .stroke({ width: 4, color: STONE.line });
    if (i < 2)
      g.moveTo(x + 24, y - 4)
        .quadraticCurveTo(x + 30, y + 10, x + 22, y + 22)
        .stroke({ width: 5, color: WATER.fill, cap: 'round' });
  });
  c.addChild(g);
  return c;
}
