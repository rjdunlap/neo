import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../palette';
import {
  block,
  bloom,
  dim,
  flatCard,
  lit,
  onTop,
  PlaceIcon,
  pool,
  post,
  stone,
  stump,
  text,
  tuft,
} from './kit';

/**
 * Cozy Village's, Puzzle Peaks', Story Grove's and Tinker Lab's games drawn as things of their place ("Next door", the
 * picture redraw of 2026-12-02): a weather vane, a finish line, cards on a flat rock, a dial lock in the rock, a
 * cabbage patch, a tent, pots growing in order, a little bed, a hammock, a log by its hole. Feet on y = 0, about 170 across.
 */

const moss = 0x9bcf7a;
const sand = 0xf2d79a;

/** A square of ground seen a little from above: `at(u, v)` gives a point `u` across and `v` back. */
const ground =
  (x0: number, w: number, back: number, lean = 36) =>
  (u: number, v: number) => ({
    x: x0 + w * u + lean * v,
    y: -2 - back * v,
  });

const quad = (g: Graphics, at: (u: number, v: number) => { x: number; y: number }, fill: number) =>
  g.poly([at(0, 0), at(1, 0), at(1, 1), at(0, 1)].flatMap((p) => [p.x, p.y])).fill(fill);

/** A little sun, its middle at (x, y). */
function sun(g: Graphics, x: number, y: number, r: number) {
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    g.poly([
      x + Math.cos(a - 0.2) * r * 1.1,
      y + Math.sin(a - 0.2) * r * 1.1,
      x + Math.cos(a) * r * 1.7,
      y + Math.sin(a) * r * 1.7,
      x + Math.cos(a + 0.2) * r * 1.1,
      y + Math.sin(a + 0.2) * r * 1.1,
    ]).fill(swatch.orange.fill);
  }
  g.circle(x, y, r).fill(swatch.yellow.fill);
}

/** Day by Day: a weather post in the village: a vane on top, the day's sun on its board, a rain gauge beside it. */
function weatherPost(): PlaceIcon {
  const g = new Graphics();
  post(g, -10, 0, 140, 12);
  // The vane: a thin arrow on a pin.
  g.rect(-12, -154, 4, 16).fill(ink);
  g.rect(-46, -152, 64, 4).fill(ink);
  g.poly([18, -158, 32, -150, 18, -142]).fill(ink);
  g.poly([-46, -158, -36, -150, -46, -142, -52, -142, -44, -150, -52, -158]).fill(ink);
  g.rect(-50, -110, 80, 56).fill(cream);
  sun(g, -24, -84, 11);
  g.circle(10, -78, 9).fill(0xffffff).circle(20, -82, 11).fill(0xffffff).circle(28, -76, 8).fill(0xffffff);
  // The rain gauge.
  block(g, 34, 0, 26, 54, 12, lit(swatch.blue.light, 0.3));
  g.rect(36, -18, 22, 16).fill(swatch.blue.fill);
  bloom(g, -62, 2, swatch.pink.fill, 1.4);
  tuft(g, 80, 2, 0.9);
  return new PlaceIcon(g);
}

/** Relay Woods: three stumps along a trail, a rope from each to the next and a pink flag on the last. */
function relayStumps(): PlaceIcon {
  const g = new Graphics();
  const spots = [
    [-62, 0],
    [2, -30],
    [62, -6],
  ];
  const tops = spots.map(([x, y]) => stump(g, x, y, 22, 26 + (y === -30 ? 0 : 6)));
  g.moveTo(tops[0].x, tops[0].y - 4)
    .quadraticCurveTo((tops[0].x + tops[1].x) / 2, tops[0].y + 10, tops[1].x, tops[1].y - 4)
    .quadraticCurveTo((tops[1].x + tops[2].x) / 2, tops[1].y + 14, tops[2].x, tops[2].y - 4)
    .stroke({ width: 3, color: swatch.orange.line });
  g.rect(tops[2].x - 1.5, tops[2].y - 50, 3, 50).fill(wood.line);
  g.poly([tops[2].x + 1, tops[2].y - 50, tops[2].x + 28, tops[2].y - 42, tops[2].x + 1, tops[2].y - 34]).fill(
    swatch.pink.fill,
  );
  g.rect(tops[0].x - 12, tops[0].y - 8, 24, 6).fill(swatch.green.fill);
  return new PlaceIcon(g);
}

/** A flat grey rock, its front middle at (0, y). */
function flatRock(g: Graphics, w: number, y = 0) {
  g.poly([
    -w / 2,
    y - 8,
    -w / 2 + 10,
    y,
    w / 2 - 6,
    y,
    w / 2,
    y - 12,
    w / 2 - 10,
    y - 36,
    -w / 2 + 24,
    y - 40,
  ]).fill(dim(stone, 0.12));
  g.poly([
    -w / 2 + 2,
    y - 20,
    -w / 2 + 26,
    y - 44,
    w / 2 - 8,
    y - 40,
    w / 2,
    y - 22,
    w / 2 - 12,
    y - 14,
    -w / 2 + 8,
    y - 12,
  ]).fill(stone);
}

/** Memory Match: cards laid face down on a flat rock, one turned up showing its heart. */
function cardRock(): PlaceIcon {
  const g = new Graphics();
  flatRock(g, 176);
  const spots: [number, number, boolean][] = [
    [-44, -34, false],
    [0, -34, false],
    [44, -30, true],
    [-22, -20, true],
    [22, -20, false],
  ];
  for (const [x, y, up] of spots) {
    flatCard(g, x, y, 36, 34, up ? cream : swatch.purple.fill);
    if (up) {
      g.circle(x - 1, y - 2, 4)
        .fill(swatch.pink.fill)
        .circle(x + 6, y - 2, 4)
        .fill(swatch.pink.fill);
      g.poly([x - 5, y, x + 10, y, x + 3, y + 5]).fill(swatch.pink.fill);
    }
  }
  tuft(g, -92, 2, 0.8);
  return new PlaceIcon(g);
}

/** Puzzle Pals: a little table with a jigsaw half done on it and two loose pieces. */
function jigsawTable(): PlaceIcon {
  const g = new Graphics();
  for (const x of [-64, 50]) g.rect(x, -38, 10, 38).fill(wood.line);
  const [x, y, w, h, d] = [-78, -34, 146, 10, 70];
  block(g, x, y, w, h, d, wood.fill);
  const at = (u: number, v: number) => onTop(x, y, w, h, d, u, v);
  const cells = [
    [0, 0, swatch.green.fill],
    [1, 0, swatch.green.fill],
    [0, 1, swatch.blue.light],
    [1, 1, swatch.blue.light],
    [2, 1, swatch.blue.light],
  ] as const;
  for (const [c, r, col] of cells) {
    const a = at(0.06 + c * 0.24, 0.08 + r * 0.42);
    const b = at(0.06 + (c + 1) * 0.24, 0.08 + r * 0.42);
    const e = at(0.06 + (c + 1) * 0.24, 0.08 + (r + 1) * 0.42);
    const f = at(0.06 + c * 0.24, 0.08 + (r + 1) * 0.42);
    g.poly([a.x, a.y, b.x, b.y, e.x, e.y, f.x, f.y]).fill(col);
    g.circle((a.x + e.x) / 2, (a.y + e.y) / 2, 5).fill(dim(col, 0.15));
  }
  const loose = at(0.86, 0.6);
  flatCard(g, loose.x, loose.y, 26, 24, swatch.green.fill);
  g.circle(loose.x + 13, loose.y, 5).fill(swatch.green.fill);
  tuft(g, -86, 2, 0.9);
  return new PlaceIcon(g);
}

/** Quick Tricks: a boot, a long leaf and a short stick laid side by side on a plank, to see which is longest. */
function lengthPlank(): PlaceIcon {
  const g = new Graphics();
  block(g, -84, 0, 156, 12, 64, wood.fill);
  const at = (u: number, v: number) => onTop(-84, 0, 156, 12, 64, u, v);
  const leaf = at(0.08, 0.75);
  g.ellipse(leaf.x + 60, leaf.y, 62, 9).fill(swatch.green.fill);
  g.moveTo(leaf.x, leaf.y)
    .lineTo(leaf.x + 120, leaf.y)
    .stroke({ width: 2, color: swatch.green.line });
  const stick = at(0.06, 0.4);
  g.rect(stick.x, stick.y - 3, 70, 7).fill(wood.line);
  const boot = at(0.66, 0.2);
  g.poly([
    boot.x,
    boot.y,
    boot.x + 40,
    boot.y,
    boot.x + 40,
    boot.y - 14,
    boot.x + 18,
    boot.y - 18,
    boot.x + 18,
    boot.y - 52,
    boot.x,
    boot.y - 52,
  ]).fill(swatch.yellow.fill);
  g.rect(boot.x - 2, boot.y - 56, 22, 8).fill(swatch.yellow.line);
  tuft(g, -90, 2, 0.9);
  return new PlaceIcon(g);
}

/** Secret Code: a little door set into the rock with a lock of three coloured dials. */
function dialDoor(): PlaceIcon {
  const g = new Graphics();
  g.poly([-86, 0, -80, -90, -40, -132, 30, -138, 76, -100, 86, 0]).fill(0xb89a7a);
  g.roundRect(-46, -112, 92, 112, 40).fill(wood.fill);
  g.rect(-46, -60, 92, 60).fill(wood.fill);
  for (const x of [-22, 0, 22]) g.rect(x - 1, -104, 2, 104).fill(wood.line);
  g.roundRect(-40, -70, 80, 30, 8).fill(0x6c6c7a);
  [swatch.red.fill, swatch.blue.fill, swatch.yellow.fill].forEach((c, i) => {
    g.circle(-24 + i * 24, -55, 10).fill(c);
    g.rect(-25 + i * 24, -63, 2, 8).fill(cream);
  });
  g.circle(30, -24, 4).fill(swatch.yellow.line);
  tuft(g, -90, 2, 0.9);
  tuft(g, 88, 2, 0.8);
  return new PlaceIcon(g);
}

/** Logic Grid: a square of ground marked out in nine, stones on two and stick crosses on two. */
function stickGrid(): PlaceIcon {
  const g = new Graphics();
  const at = ground(-80, 146, 72);
  quad(g, at, sand);
  for (let i = 1; i < 3; i++) {
    const a = at(i / 3, 0);
    const b = at(i / 3, 1);
    const c = at(0, i / 3);
    const d = at(1, i / 3);
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).moveTo(c.x, c.y).lineTo(d.x, d.y);
  }
  g.stroke({ width: 3, color: dim(sand, 0.25) });
  const cell = (c: number, r: number) => at((c + 0.5) / 3, (r + 0.5) / 3);
  for (const [c, r] of [
    [2, 2],
    [1, 0],
  ]) {
    const p = cell(c, r);
    g.ellipse(p.x, p.y, 15, 8).fill(swatch.green.fill);
  }
  for (const [c, r] of [
    [1, 1],
    [2, 0],
  ]) {
    const p = cell(c, r);
    g.moveTo(p.x - 14, p.y - 6)
      .lineTo(p.x + 14, p.y + 6)
      .moveTo(p.x + 14, p.y - 6)
      .lineTo(p.x - 14, p.y + 6)
      .stroke({ width: 5, color: wood.line, cap: 'round' });
  }
  tuft(g, -88, 2, 0.9);
  return new PlaceIcon(g);
}

/** Garden Rows: a long planter with three rows of flowers, daisies, tulips and roses, no kind twice in a row. */
function planter(): PlaceIcon {
  const g = new Graphics();
  const [x, w, h, d] = [-84, 154, 30, 70];
  block(g, x, 0, w, h, d, 0xd9774a);
  const at = (u: number, v: number) => onTop(x, 0, w, h, d, u, v);
  const q = [at(0.04, 0.08), at(0.96, 0.08), at(0.96, 0.92), at(0.04, 0.92)];
  g.poly(q.flatMap((p) => [p.x, p.y])).fill(0x8a5a3c);
  const kinds = [0xffffff, swatch.red.fill, swatch.pink.fill];
  const plan = [
    [0, 1, 2],
    [2, 0, 1],
    [1, 2, 0],
  ];
  for (let r = 2; r >= 0; r--)
    for (let c = 0; c < 3; c++) {
      const p = at(0.18 + c * 0.32, 0.18 + r * 0.32);
      bloom(g, p.x, p.y + 4, kinds[plan[r][c]], 1.05 - r * 0.08);
    }
  tuft(g, -90, 2, 0.9);
  return new PlaceIcon(g);
}

/** A shell lying on the sand, its middle at (x, y). */
function shell(g: Graphics, x: number, y: number, c: number) {
  g.poly([x - 11, y + 3, x - 9, y - 7, x, y - 11, x + 9, y - 7, x + 11, y + 3]).fill(c);
  g.rect(x - 4, y + 2, 8, 4).fill(dim(c, 0.15));
  for (const dx of [-5, 0, 5]) g.moveTo(x, y + 3).lineTo(x + dx * 1.6, y - 8);
  g.stroke({ width: 1.5, color: dim(c, 0.25) });
}

/** Shell Rows: a sand box marked in rows, shells set on some squares. */
function shellBox(): PlaceIcon {
  const g = new Graphics();
  const [x, w, h, d] = [-80, 146, 18, 100];
  block(g, x, 0, w, h, d, wood.fill);
  const at = (u: number, v: number) => onTop(x, 0, w, h, d, u, v);
  const q = [at(0.04, 0.06), at(0.96, 0.06), at(0.96, 0.94), at(0.04, 0.94)];
  g.poly(q.flatMap((p) => [p.x, p.y])).fill(sand);
  for (let i = 1; i < 3; i++) {
    const a = at(0.04 + (i / 3) * 0.92, 0.06);
    const b = at(0.04 + (i / 3) * 0.92, 0.94);
    const c = at(0.04, 0.06 + (i / 3) * 0.88);
    const e = at(0.96, 0.06 + (i / 3) * 0.88);
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).moveTo(c.x, c.y).lineTo(e.x, e.y);
  }
  g.stroke({ width: 2, color: wood.fill });
  const cell = (c: number, r: number) => at(0.04 + ((c + 0.5) / 3) * 0.92, 0.06 + ((r + 0.5) / 3) * 0.88);
  for (const [c, r] of [
    [0, 2],
    [2, 1],
    [1, 0],
  ]) {
    const p = cell(c, r);
    shell(g, p.x, p.y, swatch.pink.light);
  }
  const p = cell(2, 2);
  g.ellipse(p.x, p.y, 12, 7).fill(0x8c8c9c);
  tuft(g, -88, 2, 0.9);
  return new PlaceIcon(g);
}

/** Mossy Path: a turtle on a path of mossy stepping stones that winds back on itself. */
function mossyStones(): PlaceIcon {
  const g = new Graphics();
  const stones = [
    [-70, -10],
    [-34, -10],
    [2, -10],
    [38, -12],
    [64, -30],
    [36, -48],
    [0, -50],
    [-36, -52],
  ];
  for (const [x, y] of stones.slice().reverse()) {
    g.ellipse(x, y + 3, 17, 8).fill(dim(moss, 0.25));
    g.ellipse(x, y, 17, 8).fill(moss);
  }
  // The turtle, on a middle stone.
  const [tx, ty] = [2, -14];
  g.circle(tx + 30, ty - 14, 9).fill(swatch.green.fill);
  g.circle(tx + 33, ty - 16, 2).fill(ink);
  for (const dx of [-18, 16]) g.ellipse(tx + dx, ty - 2, 7, 4).fill(swatch.green.fill);
  g.ellipse(tx, ty - 12, 26, 16).fill(swatch.teal.fill);
  g.ellipse(tx, ty - 16, 16, 9).fill(lit(swatch.teal.fill, 0.3));
  bloom(g, -36, -54, swatch.pink.fill, 0.9);
  tuft(g, 86, 2, 0.9);
  return new PlaceIcon(g);
}

/** Bunny Patches: a cabbage patch, a bunny's ears and eyes peeping up from one row. */
function cabbagePatch(): PlaceIcon {
  const g = new Graphics();
  const at = ground(-82, 148, 66);
  quad(g, at, 0x8a5a3c);
  const cab = (u: number, v: number) => {
    const p = at(u, v);
    g.circle(p.x, p.y - 8, 13).fill(swatch.green.fill);
    g.circle(p.x, p.y - 10, 8).fill(swatch.green.light);
  };
  for (let r = 2; r >= 0; r--)
    for (let c = 0; c < 3; c++) {
      if (r === 1 && c === 1) continue;
      cab(0.17 + c * 0.33, 0.17 + r * 0.33);
    }
  const b = at(0.5, 0.5);
  for (const dx of [-7, 7]) {
    g.ellipse(b.x + dx, b.y - 38, 5, 16).fill(0xffffff);
    g.ellipse(b.x + dx, b.y - 38, 2.5, 11).fill(swatch.pink.light);
  }
  g.ellipse(b.x, b.y - 14, 15, 12).fill(0xffffff);
  g.circle(b.x - 5, b.y - 16, 2)
    .fill(ink)
    .circle(b.x + 5, b.y - 16, 2)
    .fill(ink);
  return new PlaceIcon(g);
}

/** Campsite: a little tent by a tree, a flag on its pole and a campfire ring of stones. */
function tent(): PlaceIcon {
  const g = new Graphics();
  // The tree.
  g.rect(-66, -60, 10, 60).fill(wood.line);
  g.circle(-61, -82, 30).fill(swatch.green.fill);
  // The tent: a front and a side.
  g.poly([30, -96, 80, -6, 58, 0]).fill(dim(swatch.orange.fill, 0.18));
  g.poly([-18, 0, 30, -96, 58, 0]).fill(swatch.orange.fill);
  g.poly([12, 0, 30, -50, 40, 0]).fill(dim(swatch.orange.fill, 0.4));
  g.rect(28.5, -120, 3, 26).fill(wood.line);
  g.poly([31, -120, 52, -114, 31, -108]).fill(swatch.blue.fill);
  // The fire ring.
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    g.ellipse(-28 + Math.cos(a) * 14, -10 + Math.sin(a) * 6, 5, 3.5).fill(stone);
  }
  g.poly([-34, -10, -28, -30, -22, -10]).fill(swatch.orange.fill);
  tuft(g, 88, 2, 0.9);
  return new PlaceIcon(g);
}

/** A clay pot, its foot at (x, y). */
function pot(g: Graphics, x: number, y: number) {
  const clay = 0xd9774a;
  g.poly([x - 18, y - 32, x + 18, y - 32, x + 13, y, x - 13, y]).fill(clay);
  g.rect(x - 20, y - 38, 40, 8).fill(lit(clay, 0.15));
}

/** Story Steps: three pots on a plank in order: a seed just planted, a sprout, a flower. */
function growingPots(): PlaceIcon {
  const g = new Graphics();
  block(g, -86, 0, 156, 12, 34, wood.fill);
  const xs = [-58, -6, 46];
  xs.forEach((x, i) => {
    const y = -16;
    if (i === 1) {
      g.rect(x - 1.5, y - 56, 3, 20).fill(swatch.green.line);
      g.ellipse(x - 7, y - 54, 7, 4)
        .fill(swatch.green.fill)
        .ellipse(x + 7, y - 56, 7, 4)
        .fill(swatch.green.fill);
    }
    if (i === 2) {
      g.rect(x - 1.5, y - 70, 3, 34).fill(swatch.green.line);
      g.ellipse(x - 8, y - 50, 8, 4).fill(swatch.green.fill);
      bloom(g, x, y - 58, swatch.pink.fill, 1.5);
    }
    pot(g, x, y);
    if (i === 0) g.ellipse(x, y - 34, 4, 3).fill(wood.line);
  });
  tuft(g, -92, 2, 0.8);
  return new PlaceIcon(g);
}

/** Goodnight Room: a little bed out under the grove's night, a bear asleep in it and a moon lamp at its head. */
function littleBed(): PlaceIcon {
  const g = new Graphics();
  // The headboard.
  g.roundRect(-80, -100, 24, 100, 8).fill(wood.fill);
  block(g, -70, 0, 140, 30, 40, wood.fill);
  // The bear's head on the pillow.
  const brown = swatch.brown.fill;
  g.ellipse(-36, -46, 24, 10).fill(cream);
  g.circle(-36, -58, 17).fill(brown);
  g.circle(-48, -70, 6).fill(brown).circle(-24, -70, 6).fill(brown);
  g.ellipse(-36, -54, 8, 6).fill(swatch.brown.light);
  g.moveTo(-43, -61)
    .lineTo(-39, -60)
    .moveTo(-33, -60)
    .lineTo(-29, -61)
    .stroke({ width: 2, color: ink, cap: 'round' });
  // The blanket.
  g.poly([-22, -30, 70, -30, 86, -48, -2, -50]).fill(swatch.blue.fill);
  g.rect(-22, -34, 92, 10).fill(swatch.blue.fill);
  for (let k = 0; k < 4; k++) g.circle(4 + k * 20, -40, 3).fill(swatch.yellow.light);
  // The moon lamp.
  post(g, 84, -2, 70, 5);
  const c = new Container();
  c.addChild(g);
  const moon = new Graphics().circle(0, 0, 14).fill(swatch.yellow.light).circle(6, -4, 12).fill(0x3b3a6e);
  moon.position.set(84, -84);
  c.addChild(moon);
  const z = text('z', 18, -12, -86, swatch.purple.fill);
  c.addChild(z);
  return new PlaceIcon(c);
}

/** Read and Do: a bench in the grove with an open book on it and the cat curled up asleep beside it. */
function readingBench(): PlaceIcon {
  const g = new Graphics();
  for (const x of [-64, 50]) g.rect(x, -38, 10, 38).fill(wood.line);
  block(g, -78, -32, 146, 12, 42, wood.fill);
  const top = onTop(-78, -32, 146, 12, 42, 0.3, 0.5);
  g.poly([top.x, top.y + 4, top.x - 38, top.y + 2, top.x - 32, top.y - 16, top.x, top.y - 10]).fill(cream);
  g.poly([top.x, top.y + 4, top.x + 38, top.y + 2, top.x + 42, top.y - 16, top.x, top.y - 10]).fill(
    lit(cream, 0.4),
  );
  for (let k = 0; k < 2; k++)
    g.rect(top.x - 28, top.y - 8 + k * 5, 22, 2)
      .fill(swatch.blue.line)
      .rect(top.x + 8, top.y - 8 + k * 5, 22, 2)
      .fill(swatch.blue.line);
  const cat = onTop(-78, -32, 146, 12, 42, 0.78, 0.5);
  g.ellipse(cat.x, cat.y - 12, 26, 15).fill(swatch.orange.fill);
  g.circle(cat.x - 18, cat.y - 16, 12).fill(swatch.orange.fill);
  g.poly([cat.x - 28, cat.y - 22, cat.x - 26, cat.y - 34, cat.x - 20, cat.y - 26]).fill(swatch.orange.fill);
  g.poly([cat.x - 16, cat.y - 26, cat.x - 10, cat.y - 34, cat.x - 8, cat.y - 22]).fill(swatch.orange.fill);
  g.moveTo(cat.x - 24, cat.y - 16)
    .lineTo(cat.x - 20, cat.y - 15)
    .moveTo(cat.x - 16, cat.y - 15)
    .lineTo(cat.x - 12, cat.y - 16)
    .stroke({ width: 2, color: ink, cap: 'round' });
  g.moveTo(cat.x + 22, cat.y - 6)
    .quadraticCurveTo(cat.x + 10, cat.y + 2, cat.x - 8, cat.y - 2)
    .stroke({ width: 6, color: swatch.orange.line, cap: 'round' });
  const c = new Container();
  c.addChild(g, text('z', 18, cat.x + 4, cat.y - 44, swatch.blue.fill));
  tuft(g, -88, 2, 0.9);
  return new PlaceIcon(c);
}

/** Crossword: letter blocks laid on the grass in a cross, a word down and a word across sharing their A. */
function letterCross(): PlaceIcon {
  const g = new Graphics();
  const c = new Container();
  c.addChild(g);
  const cube = (x: number, y: number, ch: string, fill = cream) => {
    block(g, x, y, 34, 30, 20, fill);
    c.addChild(text(ch, 22, x + 17, y - 15));
  };
  // C A T down, from the back row to the front; H A T across the middle row.
  cube(-38, -68, 'C');
  cube(-76, -34, 'H');
  cube(-38, -34, 'A', swatch.yellow.light);
  cube(0, -34, 'T');
  cube(-38, 0, 'T');
  tuft(g, 30, 2, 0.9);
  tuft(g, -80, 2, 0.8);
  return new PlaceIcon(c);
}

/** Pond Typing: a pond with a lily pad for each of three letters, a frog sitting on the A. */
function letterPads(): PlaceIcon {
  const g = new Graphics();
  pool(g, 0, -32, 88, 32);
  const c = new Container();
  c.addChild(g);
  const pads: [number, number, string][] = [
    [-50, -28, 'A'],
    [0, -42, 'B'],
    [46, -24, 'C'],
  ];
  for (const [x, y, ch] of pads) {
    g.ellipse(x, y, 22, 9).fill(swatch.green.fill);
    g.poly([x, y, x + 22, y - 3, x + 20, y + 4]).fill(0x7cc4e8);
    c.addChild(text(ch, 18, x - 2, y - 1, cream));
  }
  return new PlaceIcon(c);
}

/** Dream Cards: a hammock slung between two posts with a pillow and a blanket, a little dream cloud above it. */
function hammock(): PlaceIcon {
  const g = new Graphics();
  post(g, -76, 0, 110, 10);
  post(g, 76, 0, 110, 10);
  g.moveTo(-76, -100)
    .quadraticCurveTo(0, -20, 76, -100)
    .lineTo(76, -92)
    .quadraticCurveTo(0, -4, -76, -92)
    .fill(swatch.teal.fill);
  g.moveTo(-40, -66)
    .quadraticCurveTo(10, -28, 52, -70)
    .lineTo(52, -62)
    .quadraticCurveTo(10, -18, -40, -58)
    .fill(swatch.purple.light);
  g.ellipse(-48, -74, 16, 8).fill(cream);
  const cloud = new Graphics()
    .circle(-14, 0, 12)
    .fill(0xffffff)
    .circle(0, -6, 15)
    .fill(0xffffff)
    .circle(15, 0, 11)
    .fill(0xffffff);
  cloud.position.set(0, -132);
  g.circle(-30, -100, 4).fill(0xffffff).circle(-20, -112, 6).fill(0xffffff);
  const c = new Container();
  c.addChild(g, cloud);
  tuft(g, -88, 2, 0.9);
  tuft(g, 88, 2, 0.9);
  return new PlaceIcon(c, [cloud], 0.05);
}

/** Log Roll: a log lying on a wooden deck, a hole cut in the deck where it has to roll to. */
function logDeck(): PlaceIcon {
  const g = new Graphics();
  const at = ground(-84, 150, 70);
  for (let k = 0; k < 5; k++) {
    const a = at(k / 5, 0);
    const b = at((k + 1) / 5, 0);
    const e = at((k + 1) / 5, 1);
    const f = at(k / 5, 1);
    g.poly([a.x, a.y, b.x, b.y, e.x, e.y, f.x, f.y]).fill(k % 2 ? wood.light : wood.fill);
  }
  const hole = at(0.78, 0.6);
  g.ellipse(hole.x, hole.y, 22, 10).fill(0x3b3a4e);
  // The log, lying across, seen end on at its right.
  const p = at(0.12, 0.3);
  g.rect(p.x, p.y - 34, 70, 30).fill(wood.line);
  g.ellipse(p.x + 70, p.y - 19, 10, 15).fill(wood.light);
  g.ellipse(p.x + 70, p.y - 19, 5, 8).fill(wood.fill);
  g.rect(p.x + 8, p.y - 28, 50, 3).fill(dim(wood.line, 0.15));
  return new PlaceIcon(g);
}

export const UPLAND_PICTURES = {
  'day-by-day': weatherPost,
  'relay-woods': relayStumps,
  'memory-match': cardRock,
  'puzzle-pals': jigsawTable,
  'quick-tricks': lengthPlank,
  'secret-code': dialDoor,
  'logic-grid': stickGrid,
  'garden-rows': planter,
  'shell-rows': shellBox,
  'mossy-path': mossyStones,
  'bunny-patches': cabbagePatch,
  campsite: tent,
  'story-steps': growingPots,
  'goodnight-room': littleBed,
  'read-do': readingBench,
  crossword: letterCross,
  'pond-typing': letterPads,
  'dream-cards': hammock,
  'log-roll': logDeck,
} as const;
