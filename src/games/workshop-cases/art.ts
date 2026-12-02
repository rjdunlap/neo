/**
 * Workshop Cases' code-drawn pieces. The cart, sockets, path tiles and the nine familiar parts are Gadget Bench's own
 * drawings; the three workshop parts (float skids, storm hood, splash prow) are drawn here in the same style.
 */
import { Container, Graphics } from 'pixi.js';
import { cream, shadow, swatch, wood } from '../../art/palette';
import { checkIcon, crossIcon } from '../../ui/icons';
import {
  FLOAT,
  GLOW,
  cartArt,
  conditionTile as benchTile,
  partArt as benchPart,
  socketArt,
  standingCritter,
} from '../gadget-bench/art';
import type { PartId as BenchPart } from '../gadget-bench/logic';
import { SOCKET, socketOffset } from './layout';
import { PARTS, SOCKETS, type Condition, type Gadget, type Neighbor, type PartId } from './logic';

const line = (color: number, width = 5) => ({ width, color, join: 'round' as const, cap: 'round' as const });

export { cartArt, socketArt, standingCritter };
export const conditionTile = (c: Condition, size = 96, shaking = false) => benchTile(c, size, shaking);

/** Any part, fitting a `size` square centred on (0, 0). */
export function partArt(id: PartId, size = 100): Graphics {
  if (id !== 'skids' && id !== 'stormhood' && id !== 'prow') return benchPart(id as BenchPart, size);
  const g = new Graphics();
  const s = size / 100;
  if (id === 'skids') {
    // A low float with two wooden runners underneath: bumps and puddles, and short enough for the gate.
    g.roundRect(-40 * s, -20 * s, 80 * s, 26 * s, 13 * s)
      .fill(FLOAT.fill)
      .stroke(line(FLOAT.line, 4 * s));
    for (const x of [-20, 0, 20])
      g.moveTo(x * s, -16 * s)
        .lineTo(x * s, 2 * s)
        .stroke(line(FLOAT.stripe, 4 * s));
    for (const y of [16, 28])
      g.moveTo(-42 * s, y * s)
        .lineTo(34 * s, y * s)
        .quadraticCurveTo(46 * s, y * s, 44 * s, (y - 10) * s)
        .stroke(line(wood.line, 6 * s));
  } else if (id === 'stormhood') {
    // A flat hood that keeps the rain off, with a glow stone set in its front.
    g.moveTo(-42 * s, 14 * s)
      .quadraticCurveTo(-40 * s, -24 * s, 0, -26 * s)
      .quadraticCurveTo(40 * s, -24 * s, 42 * s, 14 * s)
      .closePath()
      .fill(swatch.teal.fill)
      .stroke(line(swatch.teal.line, 4 * s));
    g.moveTo(-42 * s, 14 * s)
      .lineTo(42 * s, 14 * s)
      .stroke(line(swatch.teal.line, 6 * s));
    g.circle(0, -2 * s, 15 * s).fill({ color: GLOW.halo, alpha: 0.8 });
    g.circle(0, -2 * s, 9 * s)
      .fill(GLOW.stone)
      .stroke(line(swatch.yellow.line, 2 * s));
    for (const x of [-30, 30])
      g.moveTo(x * s, 24 * s)
        .lineTo((x - 3) * s, 32 * s)
        .stroke(line(FLOAT.line, 3 * s));
  } else {
    // A pointed splash prow with spray curling off it.
    g.moveTo(-30 * s, -26 * s)
      .lineTo(34 * s, 0)
      .lineTo(-30 * s, 26 * s)
      .closePath()
      .fill(swatch.blue.fill)
      .stroke(line(swatch.blue.line, 4 * s));
    g.moveTo(-18 * s, -12 * s)
      .lineTo(10 * s, 0)
      .lineTo(-18 * s, 12 * s)
      .stroke(line(FLOAT.stripe, 3 * s));
    for (const [x, y, r] of [
      [-38, -30, 7],
      [-42, 30, 6],
      [-26, 38, 5],
    ])
      g.circle(x * s, y * s, r * s)
        .fill(FLOAT.fill)
        .stroke(line(FLOAT.line, 2 * s));
  }
  return g;
}

/** Levels 2–3's mark on a tall part: a small arch with an up arrow, at the part's top right. */
export function tallBadge(size: number): Graphics {
  const g = new Graphics();
  const r = size * 0.16;
  g.circle(0, 0, r).fill(0xffffff).stroke(line(swatch.orange.line, 3));
  g.moveTo(0, r * 0.55)
    .lineTo(0, -r * 0.55)
    .moveTo(-r * 0.4, -r * 0.15)
    .lineTo(0, -r * 0.55)
    .lineTo(r * 0.4, -r * 0.15)
    .stroke(line(swatch.orange.line, 3));
  g.position.set(size * 0.38, -size * 0.38);
  return g;
}

/** A tick in a green disc or a cross in a coral one: shape and colour both say it. */
export function resultMark(ok: boolean, size: number): Container {
  const c = new Container();
  const r = size / 2;
  c.addChild(
    new Graphics()
      .circle(0, 0, r)
      .fill(ok ? swatch.green.light : swatch.red.light)
      .stroke(line(ok ? swatch.green.line : swatch.red.line, 3)),
  );
  const mark = ok ? checkIcon(swatch.green.line) : crossIcon(swatch.red.line);
  mark.scale.set(size / 60);
  c.addChild(mark);
  return c;
}

/** A little cart with its parts in place, about `size` wide: the table's prototypes and the runner on the track. */
export function miniCart(g: Gadget, size: number): Container {
  const c = new Container();
  const w = size;
  const h = size * 0.75;
  const cart = cartArt(w * 0.9, null);
  c.addChild(cart);
  for (const s of SOCKETS) {
    const part = g[s];
    if (!part) continue;
    const o = socketOffset(s, w, h);
    const art = partArt(part, size * 0.4);
    art.position.set(o.x * 0.8, o.y * 0.85);
    c.addChild(art);
  }
  c.eventMode = 'none';
  return c;
}

/** The bench board behind the cart and its sockets: a wooden plate (w × h) centred on (0, 0). */
export function boardArt(w: number, h: number): Graphics {
  const g = new Graphics();
  g.roundRect(-w / 2 + 6, -h / 2 + 8, w, h, 26).fill({ color: shadow, alpha: 0.12 });
  g.roundRect(-w / 2, -h / 2, w, h, 26)
    .fill(wood.light)
    .stroke(line(wood.line, 5));
  return g;
}

/** A part sitting in a socket, a little smaller than it, with the tall badge when the gate matters. */
export function partInSocket(id: PartId, badge: boolean): Graphics {
  const g = partArt(id, SOCKET * 0.86);
  if (badge && PARTS[id].tall) g.addChild(tallBadge(SOCKET * 0.86));
  return g;
}

/** The hub icon: a cart wearing the storm hood, with a tick. Feet on (0, 0). */
export function iconArt(size = 150): Container {
  const c = new Container();
  const cart = cartArt(size, null);
  cart.position.set(0, -size * 0.26);
  const hood = partArt('stormhood', size * 0.42);
  hood.position.set(-size * 0.05, -size * 0.48);
  const skids = partArt('skids', size * 0.36);
  skids.position.set(-size * 0.05, -size * 0.08);
  const tick = resultMark(true, size * 0.28);
  tick.position.set(size * 0.42, -size * 0.62);
  c.addChild(cart, skids, hood, tick);
  return c;
}

/** The sticker: a finished cart and its four ticks. */
export function stickerArt(): Container {
  const c = new Container();
  c.addChild(new Graphics().roundRect(-120, -120, 240, 240, 36).fill(cream));
  const cart = iconArt(170);
  cart.position.set(0, 60);
  c.addChild(cart);
  return c;
}

/** A neighbor's head-and-shoulders badge, `height` tall, feet at (0, 0). */
export const neighborBadge = (n: Neighbor, height: number) =>
  standingCritter({ ...n, cargo: 'apples' }, height);
