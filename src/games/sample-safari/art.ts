import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { cutCloud, sunRays } from '../../art/scenery';
import { label } from '../../ui/text';
import type { Box, ClaimId, Mark, Scope, Stamp, WindowId, Word } from './logic';
import { CLAIMS } from './logic';

/** The side washes: a warm sunny half and a cool shady one, and the pale path across the middle row. */
export const SUN_WASH = 0xfff0b8,
  SUN_LINE = 0xe8c45c,
  SHADE_WASH = 0xc9d8ea,
  SHADE_LINE = 0x8ea6c4,
  PATH = 0xeadcc2,
  PATH_LINE = 0xc2ad86;

/** The critters' paper colours, one per position, so the twelve look like a little crowd. */
const TINTS = [swatch.orange, swatch.pink, swatch.teal, swatch.purple, swatch.brown, swatch.blue];
export const tintAt = (p: number) => TINTS[(p * 5 + 1) % TINTS.length];

/** A leaf mark: an almond with a vein. */
export function leafShape(g: Graphics, x: number, y: number, r: number, rot = -0.5) {
  const c = Math.cos(rot),
    s = Math.sin(rot);
  const pt = (px: number, py: number) => [x + px * c - py * s, y + px * s + py * c] as const;
  const [ax, ay] = pt(-r, 0),
    [bx, by] = pt(r, 0),
    [ux, uy] = pt(0, -r * 0.9),
    [dx, dy] = pt(0, r * 0.9);
  g.moveTo(ax, ay)
    .quadraticCurveTo(ux, uy, bx, by)
    .quadraticCurveTo(dx, dy, ax, ay)
    .closePath()
    .fill(swatch.green.fill)
    .stroke({ width: Math.max(2, r * 0.14), color: swatch.green.line });
  g.moveTo(ax, ay)
    .lineTo(bx, by)
    .stroke({ width: Math.max(1.5, r * 0.08), color: swatch.green.line, cap: 'round' });
}

/** A five-point star mark. */
export function starShape(g: Graphics, x: number, y: number, r: number) {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.poly(pts)
    .fill(swatch.yellow.fill)
    .stroke({ width: Math.max(2, r * 0.12), color: swatch.yellow.line, join: 'round' });
}

export function markShape(g: Graphics, mark: Mark, x: number, y: number, r: number) {
  if (mark === 'leaf') leafShape(g, x, y, r);
  else starShape(g, x, y, r);
}

/** One invented round critter, tinted by position, wearing its mark on its back; about `s` across. */
export function critterArt(mark: Mark, p: number, s: number): Graphics {
  const t = tintAt(p);
  const g = new Graphics();
  const r = s * 0.36;
  // Feet, body, ears.
  g.ellipse(-r * 0.45, r * 0.92, r * 0.28, r * 0.16).fill(t.line);
  g.ellipse(r * 0.45, r * 0.92, r * 0.28, r * 0.16).fill(t.line);
  g.circle(-r * 0.62, -r * 0.78, r * 0.26)
    .fill(t.fill)
    .stroke({ width: 3, color: t.line });
  g.circle(r * 0.62, -r * 0.78, r * 0.26)
    .fill(t.fill)
    .stroke({ width: 3, color: t.line });
  g.ellipse(0, 0, r, r * 0.92)
    .fill(t.fill)
    .stroke({ width: 4, color: t.line });
  g.ellipse(0, r * 0.3, r * 0.6, r * 0.42).fill(t.light);
  // Face.
  g.circle(-r * 0.3, -r * 0.18, r * 0.1).fill(ink);
  g.circle(r * 0.3, -r * 0.18, r * 0.1).fill(ink);
  g.moveTo(-r * 0.14, r * 0.06)
    .quadraticCurveTo(0, r * 0.2, r * 0.14, r * 0.06)
    .stroke({ width: 3, color: ink, cap: 'round' });
  // The mark, on a little cream badge so it reads over any tint.
  g.circle(r * 0.72, r * 0.42, r * 0.44)
    .fill(cream)
    .stroke({ width: 3, color: t.line });
  markShape(g, mark, r * 0.72, r * 0.42, r * 0.34);
  return g;
}

/** A big leaf lying over a hidden card. */
export function coverArt(w: number, h: number): Graphics {
  const g = new Graphics();
  g.roundRect(-w / 2, -h / 2, w, h, 22)
    .fill(0x9ed47e)
    .stroke({ width: 4, color: 0x5f9a45 });
  const r = Math.min(w, h) * 0.42;
  g.moveTo(-r, r * 0.5)
    .quadraticCurveTo(-r * 0.2, -r * 1.05, r, -r * 0.5)
    .quadraticCurveTo(r * 0.2, r * 1.05, -r, r * 0.5)
    .closePath()
    .fill(0x6fb84f)
    .stroke({ width: 4, color: 0x4a8a34 });
  g.moveTo(-r * 0.9, r * 0.45)
    .lineTo(r * 0.9, -r * 0.45)
    .stroke({ width: 3, color: 0x4a8a34, cap: 'round' });
  return g;
}

/** A small paw print (Pip's look), about `r` across. */
export function pawArt(r: number): Graphics {
  const g = new Graphics();
  const c = swatch.brown;
  g.ellipse(0, r * 0.18, r * 0.42, r * 0.34)
    .fill(c.fill)
    .stroke({ width: 2, color: c.line });
  for (const [dx, dy] of [
    [-0.42, -0.3],
    [-0.14, -0.5],
    [0.14, -0.5],
    [0.42, -0.3],
  ])
    g.circle(dx * r, dy * r, r * 0.15)
      .fill(c.fill)
      .stroke({ width: 2, color: c.line });
  return g;
}

/** A place: the sun for the sunny side, a cloud for the shady one, stepping stones for the path, both for the meadow. */
export function placeShape(g: Graphics, place: WindowId | Scope, x: number, y: number, s: number) {
  if (place === 'sun') {
    sunRays(g, x, y, s / 130);
    g.circle(x, y, s * 0.24)
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: swatch.yellow.line });
  } else if (place === 'shade') {
    cutCloud(g, x, y + s * 0.06, s / 170, 0xdfe6f0, 0x9aaac0);
  } else if (place === 'path') {
    for (const [dx, dy, r] of [
      [-0.3, 0.2, 0.15],
      [0, 0, 0.16],
      [0.3, -0.2, 0.15],
    ])
      g.ellipse(x + dx * s, y + dy * s, r * s * 1.3, r * s)
        .fill(PATH)
        .stroke({ width: 3, color: PATH_LINE });
  } else {
    sunRays(g, x - s * 0.2, y - s * 0.08, s / 240);
    g.circle(x - s * 0.2, y - s * 0.08, s * 0.15)
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: swatch.yellow.line });
    cutCloud(g, x + s * 0.16, y + s * 0.1, s / 260, 0xdfe6f0, 0x9aaac0);
  }
}

/** The word as a picture: six dots, all filled for every, four for most, one for some, three for half. */
export function wordShape(g: Graphics, word: Word, x: number, y: number, s: number) {
  const filled = { every: 6, most: 4, some: 1, half: 3 }[word];
  const d = s * 0.28;
  for (let i = 0; i < 6; i++) {
    const cx = x + ((i % 3) - 1) * d,
      cy = y + (Math.floor(i / 3) - 0.5) * d;
    const on = i < filled;
    g.circle(cx, cy, d * 0.36)
      .fill(on ? swatch.purple.fill : cream)
      .stroke({ width: 2.5, color: on ? swatch.purple.line : 0xb8aecb });
  }
}

const WORD_TEXT: Record<Word, string> = { most: 'most', every: 'every', some: 'some', half: 'half' };

/** A rounded paper panel. */
export function panel(w: number, h: number, fill: number, line: number, r = 22): Graphics {
  return new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, r)
    .fill(fill)
    .stroke({ width: 4, color: line });
}

/**
 * A claim as pictures in a row (place, word dots, mark) with its words small underneath, for the claim card and the
 * fix chips. Navigation never needs the words: the claim is spoken, and tapping it says it again.
 */
export function claimArt(
  id: ClaimId,
  w: number,
  h: number,
  opts: { pip?: boolean; text: string; tally?: PipTally; look?: WindowId; branch?: boolean },
): Container {
  const c = CLAIMS[id];
  const node = new Container();
  node.addChild(panel(w, h, cream, 0xb89a6a));
  const g = new Graphics();
  // With Pip's tally the claim's pictures and words move up to leave its row along the bottom.
  const t = opts.tally;
  const s = t ? Math.min(h * 0.36, 56) : Math.min(h * 0.62, 90);
  const cy = t ? -h * 0.27 : -h * 0.1;
  const step = Math.min(w * 0.2, s * 1.2);
  placeShape(g, c.scope, -step, cy, s);
  wordShape(g, c.word, 0, cy, s);
  markShape(g, c.mark, step, cy, s * 0.34);
  node.addChild(g);
  const size = t ? Math.min(20, h * 0.15) : Math.min(26, h * 0.2);
  const words = label(opts.text, size, ink, '500');
  words.position.set(0, t ? -h * 0.02 : h / 2 - size * 0.85);
  if (words.width > w - 24) words.scale.set((w - 24) / words.width);
  node.addChild(words);
  if (t) {
    const row = tallyArt(t, h * 0.3);
    row.position.set(0, h * 0.3);
    if (row.width > w - 40) row.scale.set((w - 40) / row.width);
    node.addChild(row);
  }
  if (opts.pip) {
    const paw = pawArt(h * 0.22);
    paw.position.set(-w / 2 + h * 0.26, -h / 2 + h * 0.26);
    node.addChild(paw);
    if (opts.look) {
      // Where Pip looked, small beside the paw.
      const lg = new Graphics();
      placeShape(lg, opts.look, -w / 2 + h * 0.26, h * 0.12, h * 0.34);
      node.addChild(lg);
    }
    if (opts.branch) {
      // Level 6: the branch still lies across two of the cards Pip's look meant to show.
      const b = branchArt(h * 0.42, h * 0.2);
      b.position.set(-w / 2 + h * 0.26, h * 0.16);
      node.addChild(b);
    }
  }
  return node;
}

/** Pip's level 4 tally as pictures: which mark Pip added from the path, and whether that extra still stands. */
export interface PipTally {
  mark: Mark;
  extra: boolean;
}

/**
 * Pip's tally, pictures only, centred on 0 and about `rh` tall: the sun with five leaves and one star, the cloud with one
 * leaf and five stars, then the path with "+1" and Pip's mark (faded once the doubled critter is found).
 */
export function tallyArt(t: PipTally, rh: number): Container {
  const node = new Container();
  const r = rh * 0.3,
    d = r * 2.3,
    gap = rh * 0.7;
  const groups: { place: WindowId; marks: Mark[] }[] = [
    { place: 'sun', marks: ['leaf', 'leaf', 'leaf', 'leaf', 'leaf', 'star'] },
    { place: 'shade', marks: ['leaf', 'star', 'star', 'star', 'star', 'star'] },
  ];
  const widthOf = (n: number) => rh + rh * 0.3 + n * d;
  const pathW = rh + rh * 0.3 + rh * 0.9 + d;
  const total = groups.reduce((a, gr) => a + widthOf(gr.marks.length), 0) + pathW + 2 * gap;
  let x = -total / 2;
  const g = new Graphics();
  for (const gr of groups) {
    placeShape(g, gr.place, x + rh / 2, 0, rh);
    gr.marks.forEach((m, i) => markShape(g, m, x + rh * 1.3 + d / 2 + i * d, 0, r));
    x += widthOf(gr.marks.length) + gap;
  }
  node.addChild(g);
  const path = new Container();
  const pg = new Graphics();
  placeShape(pg, 'path', x + rh / 2, 0, rh);
  markShape(pg, t.mark, x + rh * 1.3 + rh * 0.9 + d / 2, 0, r);
  path.addChild(pg);
  const plus = label('+1', rh * 0.62, ink, '600');
  plus.position.set(x + rh * 1.3 + rh * 0.45, 0);
  path.addChild(plus);
  path.alpha = t.extra ? 1 : 0.25;
  node.addChild(path);
  return node;
}

export const claimWords = (id: ClaimId) => {
  const c = CLAIMS[id];
  const place = c.scope === 'sun' ? 'sunny' : c.scope === 'shade' ? 'shady' : 'meadow';
  return `${WORD_TEXT[c.word]} ${place} · ${c.mark}`;
};

/** A window button: its place picture and name on a tinted panel. */
export function windowArt(wid: WindowId, w: number, h: number): Container {
  const node = new Container();
  const [fill, line] =
    wid === 'sun' ? [SUN_WASH, SUN_LINE] : wid === 'shade' ? [SHADE_WASH, SHADE_LINE] : [PATH, PATH_LINE];
  node.addChild(panel(w, h, fill, line));
  const g = new Graphics();
  placeShape(g, wid, -w * 0.26, 0, h * 0.62);
  node.addChild(g);
  const name = label(wid === 'sun' ? 'Sunny' : wid === 'shade' ? 'Shady' : 'Path', 26, ink, '600');
  name.position.set(w * 0.16, 0);
  node.addChild(name);
  return node;
}

/** A stamp: a green tick for Yes, a red cross for No, a magnifier with a question mark for Can't tell yet. */
export function stampArt(s: Stamp, w: number, h: number): Container {
  const node = new Container();
  node.addChild(panel(w, h, 0xfffaf0, 0xb89a6a));
  const g = new Graphics();
  const r = h * 0.3;
  const x = -w * 0.24;
  if (s === 'yes') {
    g.circle(x, 0, r).fill(swatch.green.fill).stroke({ width: 4, color: swatch.green.line });
    g.moveTo(x - r * 0.45, 0)
      .lineTo(x - r * 0.1, r * 0.38)
      .lineTo(x + r * 0.5, -r * 0.36)
      .stroke({ width: 7, color: 0xffffff, cap: 'round', join: 'round' });
  } else if (s === 'no') {
    g.circle(x, 0, r).fill(swatch.red.fill).stroke({ width: 4, color: swatch.red.line });
    g.moveTo(x - r * 0.38, -r * 0.38)
      .lineTo(x + r * 0.38, r * 0.38)
      .moveTo(x + r * 0.38, -r * 0.38)
      .lineTo(x - r * 0.38, r * 0.38)
      .stroke({ width: 7, color: 0xffffff, cap: 'round' });
  } else {
    g.moveTo(x + r * 0.5, r * 0.5)
      .lineTo(x + r * 1.05, r * 1.0)
      .stroke({ width: 10, color: swatch.brown.line, cap: 'round' });
    g.circle(x - r * 0.08, -r * 0.08, r * 0.78)
      .fill(swatch.blue.light)
      .stroke({ width: 6, color: swatch.blue.line });
    const q = label('?', r * 1.1, swatch.blue.line, '600');
    q.position.set(x - r * 0.08, -r * 0.06);
    node.addChild(g, q);
  }
  if (s !== 'cant') node.addChild(g);
  const text = label(
    s === 'yes' ? 'Yes' : s === 'no' ? 'No' : "Can't tell\nyet",
    s === 'cant' ? 22 : 28,
    ink,
    '600',
  );
  text.position.set(w * 0.16, 0);
  node.addChild(text);
  return node;
}

/** The meadow behind the cards: its sunny half, shady half and the path strip across the middle row. */
export function meadowArt(m: Box, cards: Box[], sunLeft: boolean): Graphics {
  const g = new Graphics();
  const x0 = m.x - m.w / 2,
    y0 = m.y - m.h / 2;
  const half = m.w / 2;
  const [lf, ll, rf, rl] = sunLeft
    ? [SUN_WASH, SUN_LINE, SHADE_WASH, SHADE_LINE]
    : [SHADE_WASH, SHADE_LINE, SUN_WASH, SUN_LINE];
  g.roundRect(x0, y0, half, m.h, 26).fill(lf).stroke({ width: 4, color: ll });
  g.roundRect(x0 + half, y0, half, m.h, 26)
    .fill(rf)
    .stroke({ width: 4, color: rl });
  const mid = cards[4];
  g.roundRect(x0 + 6, mid.y - mid.h / 2 - 6, m.w - 12, mid.h + 12, 18)
    .fill(PATH)
    .stroke({ width: 3, color: PATH_LINE });
  return g;
}

/**
 * Level 6's fallen branch, centred on 0 and `w` × `h`: a brown bough with a twig and two leaves. A drawing, never a
 * target; it lies across the two cards it hides.
 */
export function branchArt(w: number, h: number): Graphics {
  const g = new Graphics();
  const c = swatch.brown;
  const t = h * 0.42;
  g.roundRect(-w / 2, -t / 2, w, t, t / 2)
    .fill(c.fill)
    .stroke({ width: 4, color: c.line });
  g.moveTo(-w * 0.32, -t * 0.05)
    .lineTo(w * 0.28, t * 0.05)
    .stroke({ width: 3, color: c.line, cap: 'round' });
  g.moveTo(w * 0.12, -t / 2)
    .lineTo(w * 0.2, -h / 2 + 4)
    .stroke({ width: t * 0.3, color: c.line, cap: 'round' });
  for (const [x, y, rot] of [
    [w * 0.24, -h / 2 + 6, -0.9],
    [-w * 0.3, t * 0.55, 0.5],
  ]) {
    leafShape(g, x, y, h * 0.3, rot);
  }
  return g;
}

/** The hub icon and sticker: a magnifier over a leaf-marked critter. */
export function iconArt(mark: Mark = 'leaf'): Container {
  const node = new Container();
  const critter = critterArt(mark, 2, 92);
  critter.position.set(-6, 6);
  const g = new Graphics();
  g.moveTo(22, 22).lineTo(44, 44).stroke({ width: 10, color: swatch.brown.line, cap: 'round' });
  g.circle(8, 8, 24)
    .fill({ color: swatch.blue.light, alpha: 0.45 })
    .stroke({ width: 6, color: swatch.blue.line });
  node.addChild(critter, g);
  return node;
}
