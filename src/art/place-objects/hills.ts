import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../palette';
import { block, dim, drum, lit, onTop, PlaceIcon, post, text, tuft } from './kit';

/**
 * Music Mountain's, Painted Canyon's and the Barnyard's games drawn as things of their place ("Next door", the picture
 * redraw of 2026-12-02): a xylophone, a row of drums, a loom, an outdoor screen, a bead tray, a painted rock, a book on a
 * hay bale, two hoops in the grass. Feet on y = 0, about 170 across.
 */

const hay = 0xf2cf6a;
const rock = 0xd99a6c;
const burlap = 0xc9a77f;

/** A frog sitting, its feet at (0, 0). */
function frog(g: Graphics, x: number, y: number, s = 1) {
  const green = swatch.green.fill;
  g.ellipse(x, y - 14 * s, 22 * s, 15 * s).fill(green);
  g.ellipse(x, y - 10 * s, 13 * s, 9 * s).fill(swatch.green.light);
  for (const d of [-1, 1]) {
    g.circle(x + d * 10 * s, y - 28 * s, 7 * s).fill(green);
    g.circle(x + d * 10 * s, y - 28 * s, 4 * s).fill(cream);
    g.circle(x + d * 10 * s, y - 28 * s, 2 * s).fill(ink);
    g.ellipse(x + d * 18 * s, y - 2 * s, 8 * s, 4 * s).fill(swatch.green.line);
  }
}

/** A chick's head and shoulders, its chin at (x, y). */
function chickHead(g: Graphics, x: number, y: number, s = 1) {
  g.circle(x, y - 18 * s, 20 * s).fill(swatch.yellow.fill);
  g.poly([x - 4 * s, y - 40 * s, x, y - 48 * s, x + 4 * s, y - 40 * s]).fill(swatch.yellow.line);
  g.circle(x - 7 * s, y - 22 * s, 2.5 * s)
    .fill(ink)
    .circle(x + 7 * s, y - 22 * s, 2.5 * s)
    .fill(ink);
  g.poly([x - 5 * s, y - 16 * s, x + 5 * s, y - 16 * s, x, y - 10 * s]).fill(swatch.orange.fill);
}

/** Song Maker: a xylophone on its little legs, its bars in rainbow order, a mallet resting on it. */
function xylophone(): PlaceIcon {
  const g = new Graphics();
  for (const x of [-64, 50]) g.rect(x, -40, 10, 40).fill(wood.line);
  block(g, -76, -36, 144, 12, 60, wood.fill);
  const colors = [
    swatch.red.fill,
    swatch.orange.fill,
    swatch.yellow.fill,
    swatch.green.fill,
    swatch.blue.fill,
    swatch.purple.fill,
  ];
  colors.forEach((c, i) => {
    const len = 0.9 - i * 0.09;
    const a = onTop(-76, -36, 144, 12, 60, 0.06 + i * 0.155, 0.05 + (0.9 - len) / 2);
    block(g, a.x, a.y, 18, 6, 60 * len, c);
  });
  g.moveTo(-40, -70).lineTo(36, -92).stroke({ width: 5, color: wood.line, cap: 'round' });
  g.circle(40, -93, 8).fill(swatch.red.fill);
  tuft(g, -84, 2, 0.9);
  tuft(g, 82, 2, 0.9);
  return new PlaceIcon(g);
}

/** Beat Builder: four drums in a row, two of them lit as the beat, with their sticks. */
function drums(): PlaceIcon {
  const g = new Graphics();
  const tops = [swatch.orange.fill, cream, swatch.teal.fill, cream];
  const bodies = [swatch.red.fill, swatch.blue.fill, swatch.red.fill, swatch.blue.fill];
  [-60, -20, 20, 60].forEach((x, i) => drum(g, x, 0, 20, 34 + (i % 2) * 8, bodies[i], tops[i]));
  g.moveTo(-34, -72)
    .lineTo(-6, -50)
    .moveTo(34, -72)
    .lineTo(6, -50)
    .stroke({ width: 5, color: wood.line, cap: 'round' });
  tuft(g, -88, 2, 0.9);
  tuft(g, 88, 2, 0.9);
  return new PlaceIcon(g);
}

/** Little Loom: a wooden loom standing on the ground with its threads up and a band of weaving done. */
function loom(): PlaceIcon {
  const g = new Graphics();
  post(g, -60, 0, 140, 12);
  post(g, 60, 0, 140, 12);
  g.rect(-66, -138, 132, 12).fill(wood.fill);
  g.rect(-66, -44, 132, 10).fill(wood.fill);
  for (let x = -50; x <= 50; x += 10) g.rect(x - 1, -126, 2, 82).fill(cream);
  // The woven band: rows of purple and white over and under.
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 10; c++)
      g.rect(-52 + c * 10, -78 + r * 7, 10, 7).fill(
        (r + c) % 2 ? swatch.purple.fill : r % 2 ? cream : swatch.purple.light,
      );
  g.ellipse(70, -12, 16, 12).fill(swatch.purple.fill);
  g.moveTo(58, -14).quadraticCurveTo(40, -30, 44, -46).stroke({ width: 2, color: swatch.purple.line });
  tuft(g, -80, 2, 0.9);
  return new PlaceIcon(g);
}

/** Movie Night: a screen on two posts out under the sky, a play mark on it, and a little projector on a stool. */
function outdoorScreen(): PlaceIcon {
  const g = new Graphics();
  post(g, -70, 0, 136, 10);
  post(g, 62, 0, 136, 10);
  g.rect(-64, -132, 120, 82).fill(cream);
  g.poly([-24, -120, -24, -62, 26, -91]).fill(swatch.red.fill);
  // The beam, faint, from the projector to the screen.
  g.poly([30, -30, -60, -128, 52, -128]).fill({ color: swatch.yellow.light, alpha: 0.35 });
  g.rect(20, -24, 8, 24).fill(wood.line).rect(40, -24, 8, 24).fill(wood.line);
  block(g, 14, -24, 40, 22, 20, 0x4a4458);
  g.circle(30, -34, 7).fill(swatch.yellow.light);
  tuft(g, -84, 2, 0.9);
  return new PlaceIcon(g);
}

/** Stamp Studio: a wooden stamp beside its ink pad, and a sheet on the ground with a flower printed on it. */
function stamping(): PlaceIcon {
  const g = new Graphics();
  // The sheet, lying flat.
  g.poly([-86, -4, 10, -4, 30, -62, -66, -62]).fill(dim(cream, 0.08));
  g.poly([-88, -8, 8, -8, 28, -66, -68, -66]).fill(cream);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    g.ellipse(-30 + Math.cos(a) * 14, -37 + Math.sin(a) * 7, 11, 6).fill(swatch.pink.fill);
  }
  g.ellipse(-30, -37, 7, 4).fill(swatch.yellow.fill);
  // The ink pad.
  block(g, 22, 0, 54, 10, 30, swatch.blue.line);
  const pad = onTop(22, 0, 54, 10, 30, 0.5, 0.5);
  g.ellipse(pad.x, pad.y, 22, 5).fill(swatch.pink.fill);
  // The stamp, standing.
  block(g, 44, -24, 36, 12, 18, wood.fill);
  g.rect(56, -78, 12, 50).fill(wood.fill);
  g.circle(62, -84, 13).fill(swatch.red.fill);
  return new PlaceIcon(g);
}

/** Pixel Pictures: a low canyon wall with a heart set into it in little square tiles. */
function mosaicWall(): PlaceIcon {
  const g = new Graphics();
  const [x, w, h, d] = [-82, 152, 112, 26];
  block(g, x, 0, w, h, d, 0xe8c9a0);
  const heart = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'];
  const size = 15;
  const x0 = x + (w - size * 7) / 2;
  const y0 = -h + (h - size * 6) / 2;
  heart.forEach((row, r) =>
    [...row].forEach((on, c) =>
      g
        .rect(x0 + c * size + 1, y0 + r * size + 1, size - 2, size - 2)
        .fill(on === 'x' ? swatch.red.fill : cream),
    ),
  );
  tuft(g, -88, 2, 0.9, 0xb58a54);
  tuft(g, 84, 2, 0.8, 0xb58a54);
  return new PlaceIcon(g);
}

/** Cut Along: a sheet of yellow paper on a low table, a dashed line on it and the scissors half way along. */
function cutting(): PlaceIcon {
  const g = new Graphics();
  for (const x of [-64, 48]) g.rect(x, -40, 10, 40).fill(wood.line);
  const [x, y, w, h, d] = [-78, -36, 146, 10, 70];
  block(g, x, y, w, h, d, wood.fill);
  const at = (u: number, v: number) => onTop(x, y, w, h, d, u, v);
  const q = [at(0.08, 0.1), at(0.92, 0.1), at(0.92, 0.9), at(0.08, 0.9)];
  g.poly(q.flatMap((p) => [p.x, p.y])).fill(swatch.yellow.fill);
  for (let k = 0; k < 5; k++) {
    const a = at(0.5 + k * 0.08, 0.5);
    g.rect(a.x, a.y - 1.5, 7, 3).fill(swatch.yellow.line);
  }
  const s = at(0.38, 0.5);
  g.poly([s.x, s.y, s.x - 30, s.y - 6, s.x - 30, s.y + 2]).fill(0xb9c3cc);
  g.poly([s.x, s.y, s.x - 28, s.y + 10, s.x - 30, s.y + 4]).fill(0x9fa3a8);
  g.circle(s.x - 38, s.y - 6, 8)
    .fill(swatch.red.fill)
    .circle(s.x - 38, s.y - 6, 3.5)
    .fill(swatch.yellow.fill);
  g.circle(s.x - 36, s.y + 10, 8)
    .fill(swatch.red.fill)
    .circle(s.x - 36, s.y + 10, 3.5)
    .fill(swatch.yellow.fill);
  tuft(g, -86, 2, 0.9);
  return new PlaceIcon(g);
}

/** Draw the Pattern: a flat canyon rock with a zigzag painted on it, the crayon lying at its foot. */
function paintedRock(): PlaceIcon {
  const g = new Graphics();
  const outline = [-80, 0, -84, -70, -64, -112, -10, -124, 50, -114, 80, -86, 84, 0];
  g.poly(outline.map((v, i) => (i % 2 ? v - 4 : v + 10))).fill(dim(rock, 0.2));
  g.poly(outline).fill(rock);
  g.moveTo(-58, -50);
  [
    [-38, -90],
    [-18, -50],
    [2, -90],
    [22, -50],
    [42, -90],
    [58, -60],
  ].forEach(([x, y]) => g.lineTo(x, y));
  g.stroke({ width: 7, color: swatch.purple.fill, cap: 'round', join: 'round' });
  g.circle(-60, -50, 5).fill(swatch.purple.line);
  // The crayon.
  g.poly([20, -6, 64, -16, 66, -8, 22, 2]).fill(swatch.purple.fill);
  g.poly([64, -16, 76, -13, 66, -8]).fill(swatch.purple.line);
  tuft(g, -90, 2, 0.9, 0xb58a54);
  return new PlaceIcon(g);
}

/** A hay bale, its front's bottom-left at (x, y). */
function bale(g: Graphics, x: number, y: number, w: number, h: number, d: number) {
  block(g, x, y, w, h, d, hay);
  for (const k of [0.3, 0.7]) g.rect(x + w * k - 2, y - h, 4, h).fill(swatch.orange.line);
}

/** Look It Up: a big book open on a hay bale, a cow peering at its page. */
function bookBale(): PlaceIcon {
  const g = new Graphics();
  bale(g, -76, 0, 120, 44, 50);
  const mid = onTop(-76, 0, 120, 44, 50, 0.45, 0.5);
  g.poly([mid.x, mid.y + 6, mid.x - 54, mid.y + 2, mid.x - 46, mid.y - 22, mid.x, mid.y - 14]).fill(cream);
  g.poly([mid.x, mid.y + 6, mid.x + 54, mid.y + 2, mid.x + 60, mid.y - 22, mid.x, mid.y - 14]).fill(
    lit(cream, 0.4),
  );
  for (let k = 0; k < 3; k++) {
    g.rect(mid.x - 42, mid.y - 12 + k * 5, 32, 2).fill(swatch.blue.line);
    g.rect(mid.x + 10, mid.y - 12 + k * 5, 32, 2).fill(swatch.blue.line);
  }
  // The cow, round the side.
  const cx = 64;
  const cy = -60;
  g.ellipse(cx, cy, 22, 20).fill(0xffffff);
  g.ellipse(cx + 8, cy - 8, 8, 6).fill(ink);
  g.ellipse(cx, cy + 10, 15, 10).fill(swatch.pink.fill);
  g.circle(cx - 5, cy + 10, 2)
    .fill(ink)
    .circle(cx + 5, cy + 10, 2)
    .fill(ink);
  g.circle(cx - 8, cy - 4, 3)
    .fill(ink)
    .circle(cx + 6, cy - 4, 3)
    .fill(ink);
  g.ellipse(cx - 22, cy - 12, 8, 4)
    .fill(0xffffff)
    .ellipse(cx + 22, cy - 12, 8, 4)
    .fill(0xffffff);
  return new PlaceIcon(g);
}

/** Animal Charades: a stage of hay bales with a red curtain, and the frog on it acting something out. */
function baleStage(): PlaceIcon {
  const g = new Graphics();
  // The curtain behind.
  g.rect(-56, -140, 120, 10).fill(wood.fill);
  for (let k = 0; k < 6; k++)
    g.rect(-54 + k * 20, -130, 18, 86).fill(k % 2 ? swatch.red.fill : swatch.red.line);
  bale(g, -84, 0, 84, 40, 40);
  bale(g, 2, 0, 84, 40, 40);
  frog(g, 2, -58, 1.3);
  tuft(g, -90, 2, 0.8);
  return new PlaceIcon(g);
}

/** Who Am I?: a sack in the farmyard with a chick peeping out of it and a question tag tied on. */
function sack(): PlaceIcon {
  const g = new Graphics();
  chickHead(g, 4, -86, 1.1);
  g.poly([-50, 0, 56, 0, 64, -40, 44, -86, -36, -86, -58, -40]).fill(burlap);
  g.poly([-40, -86, 46, -86, 40, -96, -34, -96]).fill(lit(burlap, 0.2));
  g.rect(-34, -82, 74, 6).fill(dim(burlap, 0.2));
  g.moveTo(40, -80).lineTo(62, -56).stroke({ width: 2, color: ink });
  g.circle(68, -46, 14).fill(cream);
  const c = new Container();
  c.addChild(g, text('?', 20, 68, -46, swatch.purple.fill));
  tuft(g, -66, 2, 1);
  tuft(g, 84, 2, 0.8);
  return new PlaceIcon(c);
}

/** Orchard Rows: a little orchard, two rows of fruit trees on a square of grass. */
function orchard(): PlaceIcon {
  const g = new Graphics();
  const at = (u: number, v: number) => ({ x: -84 + 156 * u + 36 * v, y: -1 - 72 * v });
  const q = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
  g.poly(q.flatMap((p) => [p.x, p.y])).fill(swatch.green.light);
  for (let r = 1; r >= 0; r--)
    for (let c = 0; c < 3; c++) {
      const p = at(0.17 + c * 0.33, 0.25 + r * 0.5);
      g.rect(p.x - 3, p.y - 26, 6, 26).fill(wood.line);
      g.circle(p.x, p.y - 38, 20).fill(swatch.green.fill);
      g.circle(p.x - 6, p.y - 44, 4)
        .fill(swatch.orange.fill)
        .circle(p.x + 8, p.y - 36, 4)
        .fill(swatch.orange.fill);
    }
  return new PlaceIcon(g);
}

/** Critter Sort: two hoops lying in the grass, overlapping, an otter sitting where they cross. */
function hoops(): PlaceIcon {
  const g = new Graphics();
  g.ellipse(-30, -30, 56, 24).stroke({ width: 8, color: swatch.orange.fill });
  g.ellipse(30, -30, 56, 24).stroke({ width: 8, color: swatch.teal.fill });
  const brown = swatch.brown.fill;
  g.ellipse(0, -36, 16, 18).fill(brown);
  g.circle(0, -60, 13).fill(brown);
  g.ellipse(0, -55, 7, 5).fill(swatch.brown.light);
  g.circle(-5, -63, 2).fill(ink).circle(5, -63, 2).fill(ink).circle(0, -58, 2).fill(ink);
  g.circle(-11, -70, 4).fill(brown).circle(11, -70, 4).fill(brown);
  g.moveTo(14, -24).quadraticCurveTo(34, -20, 30, -40).stroke({ width: 6, color: brown, cap: 'round' });
  tuft(g, -94, 2, 0.8);
  tuft(g, 92, -4, 0.8);
  return new PlaceIcon(g);
}

export const HILLS_PICTURES = {
  'song-maker': xylophone,
  'beat-builder': drums,
  'little-loom': loom,
  'movie-night': outdoorScreen,
  'stamp-studio': stamping,
  'pixel-pictures': mosaicWall,
  'cut-along': cutting,
  'draw-the-pattern': paintedRock,
  'look-it-up': bookBale,
  'animal-charades': baleStage,
  'who-am-i': sack,
  'orchard-rows': orchard,
  'critter-sort': hoops,
} as const;
