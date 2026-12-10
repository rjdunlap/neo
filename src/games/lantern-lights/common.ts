import { Container, Graphics } from 'pixi.js';
import { swatch } from '../../art/palette';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const WATER = 0x25315f;
export const WATER_LINE = 0x151d3d;

/**
 * One paper lantern, lit, half lit (level 10) or dark, with its string above and its tassel below; it fills about
 * `size` units around (0, 0). Each shape is outlined in a darker shade of its own colour.
 */
export function lanternArt(lit: boolean | 'half', size: number): Container {
  const c = new Container();
  const g = new Graphics(),
    w = size * 0.6,
    h = size * 0.66,
    half = lit === 'half',
    warm = lit !== false;
  const body = lit === true ? swatch.orange.fill : half ? swatch.yellow.fill : 0x56648c,
    line = lit === true ? swatch.orange.line : half ? swatch.yellow.line : 0x39456b,
    cap = lit === true ? 0xb4561c : half ? 0x9a7a2a : 0x2c3556;
  g.moveTo(0, -h / 2 - size * 0.18)
    .lineTo(0, -h / 2)
    .stroke({ width: 3, color: line });
  g.ellipse(0, 0, w / 2, h / 2)
    .fill(body)
    .stroke({ width: 4, color: line });
  for (const k of [0.62, 0.3])
    g.ellipse(0, 0, (w / 2) * k, h / 2).stroke({ width: 2, color: line, alpha: 0.55 });
  g.roundRect(-w * 0.3, -h / 2 - 4, w * 0.6, 12, 5).fill(cap);
  g.roundRect(-w * 0.3, h / 2 - 8, w * 0.6, 12, 5).fill(cap);
  g.moveTo(0, h / 2 + 4)
    .lineTo(0, h / 2 + size * 0.15)
    .stroke({ width: 3, color: line });
  g.circle(0, h / 2 + size * 0.17, 5).fill(warm ? swatch.yellow.fill : 0x6d7bab);
  if (lit === true) {
    g.ellipse(0, 0, w * 0.3, h * 0.34).fill({ color: 0xfff6c8, alpha: 0.95 });
    g.ellipse(-w * 0.13, -h * 0.12, w * 0.08, h * 0.12).fill({ color: 0xffffff, alpha: 0.7 });
  } else if (half) {
    // A small flame behind pale paper: about half the lit core, at about half its brightness.
    g.ellipse(0, h * 0.08, w * 0.15, h * 0.18).fill({ color: 0xfff6c8, alpha: 0.6 });
    g.ellipse(0, h * 0.12, w * 0.07, h * 0.09).fill({ color: swatch.orange.fill, alpha: 0.55 });
  }
  c.addChild(g);
  return c;
}
