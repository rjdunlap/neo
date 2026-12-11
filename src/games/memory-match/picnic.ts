import type { Graphics } from 'pixi.js';
import { petSage, swatch } from '../../art/palette';
import type { View } from '../../engine/view';
import { tile } from '../shared';

// Memory Match's surroundings and card backs, cut from paper: the cards lie on a gingham picnic blanket out on the
// lawn rather than on a bare cream sheet, and each face-down card has a patterned back with a sprout on a cream
// medallion rather than a flat purple slab with a star. Scenery only: nothing here takes taps, and the backdrop is
// redrawn behind the cards on each resize (the paper pass bakes it once it holds still).

const LAWN = 0xcfe9b6;
const LAWN_DARK = 0x8cbf72;
const BLANKET = 0xfff4e3;
const CHECK = 0xe8806e;
const BLANKET_LINE = 0xc25f4f;
const WICKER = 0xd9a066;
const WICKER_LINE = 0x9c6b3c;

/** The cards' outer edge in view units. */
export interface CardBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const hair = (color: number, width: number, alpha: number) => ({
  width,
  color,
  alpha,
  cap: 'round' as const,
  join: 'round' as const,
});

/** A small repeatable scatter: the same lawn every time for the same view. */
function scatter(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * The lawn and picnic blanket behind the cards. A picnic basket and an apple sit beside the blanket, only where the
 * room is clear of the cards.
 */
export function drawPicnic(g: Graphics, v: Pick<View, 'w' | 'h'>, cards: CardBox) {
  g.clear()
    .rect(-8, -8, v.w + 16, v.h + 16)
    .fill(LAWN);

  const pad = Math.max(18, Math.min(34, (cards.right - cards.left) * 0.06));
  const b = {
    x: cards.left - pad,
    y: cards.top - pad,
    w: cards.right - cards.left + pad * 2,
    h: cards.bottom - cards.top + pad * 2,
  };

  // Grass tufts and daisies on the lawn, kept off the blanket.
  const rand = scatter(Math.round(v.w * 7 + v.h * 13) || 1);
  const clear = (x: number, y: number, m: number) =>
    x < b.x - m || x > b.x + b.w + m || y < b.y - m - 26 || y > b.y + b.h + m;
  const step = 92;
  for (let row = 0, y = 40; y < v.h + 20; row++, y += step * 0.8) {
    for (let x = (row % 2) * (step / 2) + 20; x < v.w + 20; x += step) {
      const px = x + (rand() - 0.5) * 50;
      const py = y + (rand() - 0.5) * 40;
      if (!clear(px, py, 30)) continue;
      if (rand() < 0.22) daisy(g, px, py, 0.8 + rand() * 0.4);
      else tuft(g, px, py, 0.8 + rand() * 0.5);
    }
  }

  // The blanket's shadow, its cloth, the gingham check and a hem.
  g.roundRect(b.x + 6, b.y + 10, b.w, b.h, 18).fill({ color: LAWN_DARK, alpha: 0.35 });
  g.roundRect(b.x, b.y, b.w, b.h, 18).fill(BLANKET).stroke({ width: 4, color: BLANKET_LINE });
  gingham(g, b.x, b.y, b.w, b.h);
  hem(g, b.x + 11, b.y + 11, b.w - 22, b.h - 22);
  fringe(g, b.x, b.y, b.w, b.h);

  // The basket and an apple, below the blanket on an upright phone or beside it on a wide one.
  const below = v.h - (b.y + b.h);
  const side = Math.min(b.x, v.w - (b.x + b.w));
  if (below >= 230) {
    const k = Math.min(1.15, below / 260);
    const y = b.y + b.h + Math.min(150, below * 0.4);
    const x = Math.min(v.w - 90 * k, b.x + b.w - 80 * k);
    basket(g, x, y, k);
    apple(g, x - 130 * k, y + 30 * k, k);
  } else if (side >= 170) {
    const k = Math.min(1, side / 220);
    const x = b.x - side / 2;
    if (b.y + b.h - 70 > 300) basket(g, x, b.y + b.h - 70, k);
    apple(g, b.x + b.w + side / 2, b.y + b.h - 50, k);
  }
}

/** Crossed see-through bands: where two cross the check is darker, as on a real gingham cloth. */
function gingham(g: Graphics, x: number, y: number, w: number, h: number) {
  const cell = Math.max(26, Math.min(40, Math.min(w, h) / 9));
  const inset = 6;
  for (let sx = x + inset + cell * 0.5; sx < x + w - inset - cell * 0.3; sx += cell * 2)
    g.rect(sx, y + inset, Math.min(cell, x + w - inset - sx), h - inset * 2);
  for (let sy = y + inset + cell * 0.5; sy < y + h - inset - cell * 0.3; sy += cell * 2)
    g.rect(x + inset, sy, w - inset * 2, Math.min(cell, y + h - inset - sy));
  g.fill({ color: CHECK, alpha: 0.28 });
}

/** A running stitch just inside the blanket's edge. */
function hem(g: Graphics, x: number, y: number, w: number, h: number) {
  const dash = 12;
  const gap = 9;
  for (let s = x + 12; s < x + w - 12; s += dash + gap) {
    const e = Math.min(s + dash, x + w - 12);
    g.moveTo(s, y).lineTo(e, y);
    g.moveTo(s, y + h).lineTo(e, y + h);
  }
  for (let s = y + 12; s < y + h - 12; s += dash + gap) {
    const e = Math.min(s + dash, y + h - 12);
    g.moveTo(x, s).lineTo(x, e);
    g.moveTo(x + w, s).lineTo(x + w, e);
  }
  g.stroke(hair(BLANKET_LINE, 2.5, 0.55));
}

/** Little tassels along the blanket's top and bottom edges. */
function fringe(g: Graphics, x: number, y: number, w: number, h: number) {
  for (let s = x + 22; s < x + w - 16; s += 16) {
    g.moveTo(s, y).lineTo(s - 2, y - 11);
    g.moveTo(s, y + h).lineTo(s + 2, y + h + 11);
  }
  g.stroke(hair(BLANKET_LINE, 3, 0.7));
}

/** Three crayon blades of grass. */
function tuft(g: Graphics, x: number, y: number, k: number) {
  g.moveTo(x - 8 * k, y)
    .quadraticCurveTo(x - 10 * k, y - 10 * k, x - 14 * k, y - 16 * k)
    .moveTo(x, y)
    .quadraticCurveTo(x + 1 * k, y - 14 * k, x + 2 * k, y - 22 * k)
    .moveTo(x + 8 * k, y)
    .quadraticCurveTo(x + 10 * k, y - 9 * k, x + 15 * k, y - 14 * k)
    .stroke(hair(LAWN_DARK, 3.5 * k, 0.85));
}

/** A white daisy with a yellow middle. */
function daisy(g: Graphics, x: number, y: number, k: number) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.ellipse(x + Math.cos(a) * 7 * k, y + Math.sin(a) * 7 * k, 5 * k, 5 * k);
  }
  g.fill({ color: 0xffffff, alpha: 0.95 });
  g.circle(x, y, 4.5 * k).fill(swatch.yellow.fill);
}

/** A wicker picnic basket with its handle up and a checked cloth peeping out. */
function basket(g: Graphics, x: number, y: number, k: number) {
  // The handle, behind the basket.
  g.moveTo(x - 46 * k, y - 18 * k)
    .bezierCurveTo(x - 44 * k, y - 92 * k, x + 44 * k, y - 92 * k, x + 46 * k, y - 18 * k)
    .stroke({ width: 10 * k, color: WICKER_LINE, cap: 'round' });
  // The cloth peeping over the rim.
  g.poly([
    x - 40 * k,
    y - 18 * k,
    x - 20 * k,
    y - 40 * k,
    x + 4 * k,
    y - 22 * k,
    x + 30 * k,
    y - 38 * k,
    x + 44 * k,
    y - 18 * k,
  ])
    .fill(BLANKET)
    .stroke({ width: 3, color: BLANKET_LINE, join: 'round' });
  // The basket's body, a little wider at the top.
  g.poly([x - 62 * k, y - 20 * k, x + 62 * k, y - 20 * k, x + 50 * k, y + 44 * k, x - 50 * k, y + 44 * k])
    .fill(WICKER)
    .stroke({ width: 3, color: WICKER_LINE, join: 'round' });
  // The weave: rows across and a few uprights.
  for (const dy of [0, 15, 30]) {
    const t = (dy + 20) / 64;
    const half = 62 - 12 * t;
    g.moveTo(x - half * k, y + dy * k).lineTo(x + half * k, y + dy * k);
  }
  for (const dx of [-36, -12, 12, 36]) g.moveTo(x + dx * k, y - 20 * k).lineTo(x + dx * 0.82 * k, y + 44 * k);
  g.stroke(hair(WICKER_LINE, 2.5 * k, 0.55));
  // The rim.
  g.roundRect(x - 66 * k, y - 26 * k, 132 * k, 14 * k, 6 * k)
    .fill(0xe8b47c)
    .stroke({ width: 3, color: WICKER_LINE });
}

/** A red apple with a leaf. */
function apple(g: Graphics, x: number, y: number, k: number) {
  g.moveTo(x, y - 20 * k)
    .lineTo(x + 3 * k, y - 34 * k)
    .stroke({ width: 5 * k, color: 0x7d4a2a, cap: 'round' });
  g.ellipse(x + 14 * k, y - 32 * k, 11 * k, 6 * k).fill(swatch.green.fill);
  g.circle(x - 11 * k, y, 21 * k)
    .circle(x + 11 * k, y, 21 * k)
    .fill(swatch.red.fill);
  g.ellipse(x, y + 2 * k, 30 * k, 22 * k)
    .fill(swatch.red.fill)
    .stroke({ width: 3, color: swatch.red.line });
  g.ellipse(x - 13 * k, y - 8 * k, 5 * k, 8 * k).fill({ color: 0xffffff, alpha: 0.45 });
}

/**
 * A face-down card, 140 units square like the card fronts: a purple card with a cream frame, a little diamond lattice
 * and a sprout on a cream medallion in the middle (the pet's own leaf), so a face-down card reads as the back of a
 * real picture card.
 */
export function cardBack(): Graphics {
  const p = swatch.purple;
  const g = tile(140, 140, 'purple');
  // The frame.
  g.roundRect(-56, -56, 112, 112, 12).stroke({ width: 4, color: p.light, alpha: 0.9 });
  // The lattice: two sets of diagonal lines clipped by hand to the frame.
  const r = 52;
  for (let c = -2 * r; c <= 2 * r; c += 26) {
    const a = Math.max(-r, c - r);
    const b = Math.min(r, c + r);
    g.moveTo(a, a - c).lineTo(b, b - c);
    g.moveTo(a, c - a).lineTo(b, c - b);
  }
  g.stroke(hair(p.line, 2.5, 0.35));
  // Little diamonds where the frame meets the middle of each side.
  for (const [dx, dy] of [
    [0, -56],
    [56, 0],
    [0, 56],
    [-56, 0],
  ])
    g.poly([dx, dy - 7, dx + 7, dy, dx, dy + 7, dx - 7, dy]).fill(p.light);
  // The medallion and its sprout.
  g.circle(0, 0, 33).fill(0xfff4e3).stroke({ width: 4, color: p.line });
  g.moveTo(0, 18).quadraticCurveTo(-2, 4, 0, -6).stroke({ width: 4, color: petSage.line, cap: 'round' });
  g.moveTo(0, -4)
    .bezierCurveTo(-6, -18, -20, -20, -24, -12)
    .bezierCurveTo(-18, -2, -6, -2, 0, -4)
    .fill(petSage.fill)
    .stroke({ width: 2.5, color: petSage.line, join: 'round' });
  g.moveTo(0, -6)
    .bezierCurveTo(4, -22, 18, -26, 23, -18)
    .bezierCurveTo(18, -6, 6, -4, 0, -6)
    .fill(petSage.fill)
    .stroke({ width: 2.5, color: petSage.line, join: 'round' });
  // A little patch of ground under the sprout.
  g.ellipse(0, 19, 13, 4).fill(swatch.brown.light);
  return g;
}
