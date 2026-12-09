import { Container, Graphics, Text } from 'pixi.js';
import { CRITTERS, Critter } from '../../art/critter';
import { frogArt, penguinArt, platypusArt, turtleArt } from '../../art/animals';
import { ink, swatch } from '../../art/palette';
import { Rng } from '../../engine/random';
import type { Beach, Dir } from './logic';

export const SEA = 0x6cc3e8;
export const SEA_DARK = 0x4aa6d3;
export const SAND = 0xf3dc9c;
export const SAND_LINE = 0xd9b964;
export const WALL = 0xb8aec8;
export const WALL_LINE = 0x7f7596;
export const WOOD = 0xd9a066;
export const WOOD_LINE = 0x9b6a3a;
export const FOG = 0xf4f7fb;

/** A broad chevron for a current, drawn round (x, y) in a cell of size `s`: shape, never colour alone. */
export function arrow(g: Graphics, x: number, y: number, s: number, d: Dir, alpha = 1, turn = 0) {
  const a = (d === 'e' ? 0 : d === 's' ? Math.PI / 2 : Math.PI) + turn;
  const cos = Math.cos(a),
    sin = Math.sin(a);
  const p = (u: number, v: number) => [x + u * cos - v * sin, y + u * sin + v * cos];
  const k = s / 100;
  const pts = [
    p(-30 * k, -26 * k),
    p(4 * k, -26 * k),
    p(30 * k, 0),
    p(4 * k, 26 * k),
    p(-30 * k, 26 * k),
    p(-4 * k, 0),
  ].flat();
  g.poly(pts)
    .fill({ color: 0xffffff, alpha: 0.85 * alpha })
    .stroke({ color: SEA_DARK, width: 3, join: 'round', alpha });
}

/** The little wooden drift card with its number, centred on (0, 0). */
export function cardArt(n: number, scale = 1): Container {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-26, -18, 52, 36, 6).fill(WOOD).stroke({ color: WOOD_LINE, width: 3 });
  g.moveTo(-18, -8)
    .lineTo(18, -8)
    .moveTo(-18, 8)
    .lineTo(10, 8)
    .stroke({ color: WOOD_LINE, width: 1.5, alpha: 0.5 });
  const t = new Text({
    text: String(n),
    style: { fontFamily: 'Nunito, sans-serif', fontSize: 28, fontWeight: '800', fill: ink },
  });
  t.anchor.set(0.5);
  c.addChild(g, t);
  c.scale.set(scale);
  return c;
}

/** A little boat on the harbour wall, its feet (keel) on (0, 0), about 100 wide. */
export function boatArt(color = swatch.red): Graphics {
  const g = new Graphics();
  g.moveTo(-48, -22)
    .lineTo(48, -22)
    .lineTo(34, 0)
    .lineTo(-34, 0)
    .closePath()
    .fill(color.fill)
    .stroke({ color: color.line, width: 4, join: 'round' });
  g.rect(-3, -78, 6, 56).fill(WOOD_LINE);
  g.poly([3, -76, 36, -32, 3, -32]).fill(0xffffff).stroke({ color: 0xc9c9d6, width: 3, join: 'round' });
  return g;
}

/** The friend on each beach: turtle, frog, duck and penguin, standing on (0, 0), about 90 tall. */
export function friendArt(beach: Beach): Container {
  const c = new Container();
  if (beach === 'W') {
    const t = turtleArt(110);
    t.rotation = -Math.PI / 2 + 0.3;
    t.y = -40;
    c.addChild(t);
  } else if (beach === 'S' || beach === 'SW') {
    const f = frogArt();
    f.scale.set(1.1);
    f.y = -8;
    c.addChild(f);
  } else if (beach === 'I') {
    // The island's finder, smaller than the coast friends (about 55 units, so the sand and palm still show on a phone).
    const p = platypusArt();
    p.scale.set(0.72);
    p.y = -24;
    c.addChild(p);
  } else if (beach === 'E') {
    const p = penguinArt();
    p.scale.set(1.1);
    p.y = -42;
    c.addChild(p);
  } else {
    const d = new Critter(CRITTERS.duck);
    d.alive = false;
    d.scale.set(0.36);
    c.addChild(d);
  }
  return c;
}

/**
 * A 112-unit square of sea with arrows bending a card round to a sandy corner. The hub icon at seed 0; a sticker turns the
 * arrows and moves the card from its seed.
 */
export function iconArt(seed = 0): Container {
  const rng = new Rng(seed + 47);
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-56, -56, 112, 112, 22).fill(SEA).stroke({ color: SEA_DARK, width: 3 });
  g.moveTo(-56, 30)
    .lineTo(56, 30)
    .lineTo(56, 44)
    .quadraticCurveTo(56, 56, 44, 56)
    .lineTo(-44, 56)
    .quadraticCurveTo(-56, 56, -56, 44)
    .closePath()
    .fill(SAND);
  const dirs: Dir[] = seed
    ? [rng.pick(['e', 's'] as Dir[]), 's', rng.pick(['e', 'w'] as Dir[])]
    : ['e', 's', 'w'];
  arrow(g, -30, -28, 40, dirs[0]);
  arrow(g, 0, -28, 40, dirs[1]);
  arrow(g, 0, 4, 40, dirs[2]);
  g.moveTo(-36, -2)
    .quadraticCurveTo(10, -50, 6, 18)
    .stroke({ color: 0xffffff, width: 4, cap: 'round', alpha: 0.7 });
  const card = cardArt(seed ? rng.int(1, 9) : 1, 0.6);
  card.position.set(seed ? rng.range(-24, 24) : 18, 40);
  card.rotation = seed ? rng.range(-0.3, 0.3) : -0.15;
  c.addChild(g, card);
  return c;
}

/**
 * Level 5's paper island, centred on (0, 0) and filling about 80% of a `cell`-wide square: a thin pale ring of shallow
 * water, a sand blob with a darker crayon outline of its own colour, and a two-leaf palm toward the back.
 */
export function drawIsland(g: Graphics, cell: number) {
  const r = cell * 0.4;
  g.ellipse(0, 0, r * 1.08, r * 0.98).fill({ color: 0xffffff, alpha: 0.45 });
  g.poly([
    -r,
    0.1 * r,
    -0.7 * r,
    -0.72 * r,
    0.1 * r,
    -0.88 * r,
    0.82 * r,
    -0.55 * r,
    r * 0.95,
    0.25 * r,
    0.5 * r,
    0.86 * r,
    -0.4 * r,
    0.82 * r,
  ])
    .fill(SAND)
    .stroke({ color: SAND_LINE, width: 4, join: 'round' });
  // The palm leans up and right from the back of the sand, behind where the platypus stands.
  const bx = r * 0.45,
    by = -r * 0.2;
  g.moveTo(bx, by)
    .quadraticCurveTo(bx + r * 0.05, by - r * 0.5, bx + r * 0.22, by - r * 0.85)
    .stroke({ color: swatch.brown.line, width: 6, cap: 'round' });
  const tx = bx + r * 0.22,
    ty = by - r * 0.85;
  g.ellipse(tx - r * 0.3, ty + r * 0.02, r * 0.34, r * 0.13)
    .ellipse(tx + r * 0.3, ty + r * 0.04, r * 0.34, r * 0.13)
    .fill(swatch.green.fill)
    .stroke({ color: swatch.green.line, width: 3 });
}

/** Fog over a two-row patch, its top-left at (0, 0): soft clouds, or with her patch laid in, only a dashed edge. */
export function fogArt(cell: number, open: boolean, width = 2): Graphics {
  const g = new Graphics();
  const w = cell * width;
  const h = cell * 2;
  if (!open) {
    g.roundRect(2, 2, w - 4, h - 4, 18).fill(FOG);
    for (const [u, v, r] of [
      [0.25, 0.3, 0.26],
      [0.7, 0.25, 0.24],
      [0.3, 0.72, 0.25],
      [0.72, 0.7, 0.27],
      [0.5, 0.5, 0.22],
    ]) {
      g.circle(u * w, v * h, r * h).fill({ color: 0xffffff, alpha: 0.7 });
    }
    g.roundRect(2, 2, w - 4, h - 4, 18).stroke({ color: 0xc9d3df, width: 3 });
    return g;
  }
  // Her patch is in: a dashed orange edge marks the arrows she chose.
  const dash = 14;
  for (let x = 0; x < w; x += dash * 2) {
    const end = Math.min(w, x + dash);
    g.moveTo(x, 2)
      .lineTo(end, 2)
      .moveTo(x, h - 2)
      .lineTo(end, h - 2);
  }
  for (let y = 0; y < h; y += dash * 2) {
    const end = Math.min(h, y + dash);
    g.moveTo(2, y)
      .lineTo(2, end)
      .moveTo(w - 2, y)
      .lineTo(w - 2, end);
  }
  g.stroke({ color: swatch.orange.line, width: 5, cap: 'round' });
  return g;
}

/** A centred patch card showing the arrows in their grid; `children[0]` is the ring shown while it is in the fog. */
export function patchCardArt(patch: readonly Dir[], label?: string): Container {
  const c = new Container();
  const cols = patch.length / 2;
  const half = cols === 3 ? 66 : 76;
  const labelAt = -half + 12;
  const ring = new Graphics()
    .roundRect(-half - 10, -half - 10, half * 2 + 20, half * 2 + 20, 26)
    .stroke({ color: swatch.orange.line, width: 8 });
  ring.visible = false;
  const g = new Graphics();
  g.roundRect(-half, -half, half * 2, half * 2, 20)
    .fill(SEA)
    .stroke({ color: SEA_DARK, width: 4 });
  const inset = half - 6;
  const spacing = (2 * inset) / cols;
  g.moveTo(-inset, 0).lineTo(inset, 0);
  for (let col = 1; col < cols; col++) {
    const x = -inset + col * spacing;
    g.moveTo(x, -inset).lineTo(x, inset);
  }
  g.stroke({ color: SEA_DARK, width: 2, alpha: 0.5 });
  patch.forEach((dir, i) => {
    const x = -inset + ((i % cols) + 0.5) * spacing;
    const y = ((i < cols ? -1 : 1) * inset) / 2;
    arrow(g, x, y, spacing - 4, dir);
  });
  c.addChild(ring, g);
  if (label) {
    const badge = new Graphics()
      .circle(labelAt, labelAt, 16)
      .fill(0xffffff)
      .stroke({ color: SEA_DARK, width: 2 });
    const letter = new Text({
      text: label,
      style: { fontFamily: 'Nunito, sans-serif', fontSize: 22, fontWeight: '800', fill: ink },
    });
    letter.anchor.set(0.5);
    letter.position.set(labelAt, labelAt);
    c.addChild(badge, letter);
  }
  return c;
}

/** Check: a 130-unit green button with a tick, centred on (0, 0). */
export function checkArt(drop = false): Graphics {
  const g = new Graphics();
  g.roundRect(-62, -62, 124, 124, 28).fill(swatch.green.fill).stroke({ color: swatch.green.line, width: 5 });
  if (drop) {
    g.roundRect(-23, -36, 46, 30, 6).fill(WOOD).stroke({ color: WOOD_LINE, width: 3 });
    g.moveTo(0, 5)
      .lineTo(0, 34)
      .moveTo(-13, 22)
      .lineTo(0, 35)
      .lineTo(13, 22)
      .stroke({ color: 0xffffff, width: 8, cap: 'round', join: 'round' });
    return g;
  }
  g.moveTo(-30, 2)
    .lineTo(-8, 26)
    .lineTo(32, -24)
    .stroke({ color: 0xffffff, width: 14, cap: 'round', join: 'round' });
  return g;
}
