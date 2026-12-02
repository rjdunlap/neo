import { Container, Graphics } from 'pixi.js';
import type { HubIcon } from '../../games/types';
import { toward, wood } from '../palette';

/**
 * Small drawing helpers for a game's picture drawn as a thing that stands in its place ("Next door", the picture redraw of
 * 2026-12-02): boxes and logs seen a little from above, so the top shows, with their feet on y = 0. The paper pass gives
 * every fill its crayon edge, so nothing here draws outlines of its own.
 */

/** How far back a box's top runs, as a share of its depth: right and up, like a toy seen from a little above. */
const BACK = { x: 0.45, y: 0.5 };

export const lit = (c: number, t = 0.25) => toward(c, 0xffffff, t);
export const dim = (c: number, t = 0.15) => toward(c, 0x000000, t);

/** A box with its front's bottom-left at (x, y): the front `w` by `h`, a lighter top and a darker right side `d` deep. */
export function block(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  d: number,
  fill: number,
): Graphics {
  const dx = d * BACK.x;
  const dy = d * BACK.y;
  g.poly([x + w, y, x + w + dx, y - dy, x + w + dx, y - h - dy, x + w, y - h]).fill(dim(fill, 0.18));
  g.poly([x, y - h, x + w, y - h, x + w + dx, y - h - dy, x + dx, y - h - dy]).fill(lit(fill, 0.22));
  g.rect(x, y - h, w, h).fill(fill);
  return g;
}

/** Where a point on the top of a block lands: `u` across (0 to 1) and `v` back (0 front edge, 1 back edge). */
export function onTop(x: number, y: number, w: number, h: number, d: number, u: number, v: number) {
  return { x: x + w * u + d * BACK.x * v, y: y - h - d * BACK.y * v };
}

/** A round thing standing up, seen from a little above: a body `h` tall with an oval top, the front of its foot at (cx, y). */
export function drum(
  g: Graphics,
  cx: number,
  y: number,
  rx: number,
  h: number,
  fill: number,
  top = lit(fill),
): Graphics {
  const ry = rx * 0.34;
  // The near edge of its foot sits on y.
  const base = y - ry;
  g.ellipse(cx, base, rx, ry).fill(dim(fill, 0.12));
  g.rect(cx - rx, base - h, rx * 2, h).fill(fill);
  g.ellipse(cx, base - h, rx, ry).fill(top);
  return g;
}

/** A tree stump with its rings, foot centre at (cx, y). Returns the middle of its top. */
export function stump(g: Graphics, cx: number, y: number, rx: number, h: number) {
  drum(g, cx, y, rx, h, wood.line, wood.light);
  // Roots at its feet.
  g.poly([cx - rx - 10, y + 2, cx - rx + 4, y - 16, cx - rx + 14, y + 4]).fill(wood.line);
  g.poly([cx + rx + 10, y + 2, cx + rx - 4, y - 18, cx + rx - 14, y + 4]).fill(wood.line);
  const ry = rx * 0.34;
  const top = y - ry - h;
  g.ellipse(cx, top, rx * 0.62, ry * 0.62).fill(lit(wood.light, 0.25));
  g.ellipse(cx, top, rx * 0.28, ry * 0.28).fill(wood.light);
  return { x: cx, y: top };
}

/** A tuft of grass, its foot at (x, y). */
export function tuft(g: Graphics, x: number, y: number, s = 1, color = 0x6fb35a): Graphics {
  g.poly([x - 9 * s, y, x - 7 * s, y - 14 * s, x - 3 * s, y]).fill(color);
  g.poly([x - 3 * s, y, x, y - 20 * s, x + 3 * s, y]).fill(dim(color, 0.08));
  g.poly([x + 3 * s, y, x + 8 * s, y - 13 * s, x + 9 * s, y]).fill(color);
  return g;
}

/** A card or tile lying flat on a surface, its middle at (cx, cy): a `w` by `h` card seen from above, squashed and sheared. */
export function flatCard(
  g: Graphics,
  cx: number,
  cy: number,
  w: number,
  h: number,
  fill: number,
  edge = dim(fill, 0.25),
) {
  const hh = h * 0.42;
  const sh = w * 0.18;
  const pts = [
    cx - w / 2,
    cy + hh / 2,
    cx + w / 2,
    cy + hh / 2,
    cx + w / 2 + sh,
    cy - hh / 2,
    cx - w / 2 + sh,
    cy - hh / 2,
  ];
  g.poly(pts.map((v, i) => (i % 2 ? v + 4 : v))).fill(edge);
  g.poly(pts).fill(fill);
  return g;
}

/** A wooden post, its foot at (x, y). */
export function post(g: Graphics, x: number, y: number, h: number, w = 12): Graphics {
  g.rect(x - w / 2, y - h, w, h).fill(wood.fill);
  g.rect(x + w / 2 - 4, y - h, 4, h).fill(wood.line);
  g.ellipse(x, y - h, w / 2, w * 0.2).fill(wood.light);
  return g;
}

/**
 * A place's picture of a game: a thing standing on the ground, still except for the part given as `sway`, which rocks
 * gently on its own pivot (a lantern on its string, a flag, a duckling). The thing itself never wobbles, so it reads as
 * standing in the world.
 */
export class PlaceIcon extends Container implements HubIcon {
  private clock = 0;
  constructor(
    art: Container,
    private readonly sway: readonly Container[] = [],
    private readonly amount = 0.06,
  ) {
    super();
    this.addChild(art);
  }
  update(dt: number) {
    this.clock += dt;
    this.sway.forEach((s, i) => {
      s.rotation = Math.sin(this.clock * 1.8 + i * 1.3) * this.amount;
    });
  }
}
