import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../palette';
import { label } from '../../ui/text';
import { block, dim, drum, flatCard, lit, onTop, PlaceIcon, post, stump, tuft } from './kit';

/**
 * Lantern Lake's games drawn as things by the lake ("Next door", the picture redraw of 2026-12-02, Robert chose redraws
 * over easels): a stump with a card pyramid, a raised flower bed, a quilt on a line, a crate of oranges. Each stands with
 * its feet on y = 0 and is about 170 across, so the place's spots fit it like the old flat pictures.
 */

const water = 0x7cc4e8;
const deep = 0x5aaed8;
const stone = 0xb9c3cc;
const grassTop = 0x8fd06a;

const text = (s: string, size: number, x: number, y: number, color = ink, weight: '500' | '600' = '600') => {
  const t = label(s, size, color, weight);
  t.position.set(x, y);
  return t;
};

/** A pond or puddle on the ground, its middle at (cx, cy), with a grassy rim. */
function pool(g: Graphics, cx: number, cy: number, rx: number, ry: number) {
  g.ellipse(cx, cy + 4, rx + 8, ry + 6).fill(grassTop);
  g.ellipse(cx, cy, rx, ry).fill(water);
  g.ellipse(cx - rx * 0.1, cy - ry * 0.15, rx * 0.7, ry * 0.55).fill(lit(water, 0.18));
}

/** Brain Break: a smooth river stone with its number painted on, and two pebbles. */
function stoneOne(): PlaceIcon {
  const g = new Graphics();
  g.ellipse(0, -10, 74, 14).fill(dim(swatch.teal.fill, 0.2));
  g.roundRect(-70, -112, 140, 108, 52).fill(swatch.teal.fill);
  g.ellipse(-8, -96, 46, 14).fill(lit(swatch.teal.fill, 0.3));
  g.ellipse(88, -6, 16, 9).fill(stone).ellipse(-90, -4, 11, 7).fill(lit(stone, 0.2));
  tuft(g, -64, 2, 1.1);
  tuft(g, 70, 4, 0.9);
  const c = new Container();
  c.addChild(g, text('1', 64, 0, -56, cream));
  return new PlaceIcon(c);
}

/** Pyramid Solitaire: a stump with cards laid out on it in a little pyramid. */
function cardStump(): PlaceIcon {
  const g = new Graphics();
  const top = stump(g, 0, 0, 86, 50);
  const rows: [number, number][] = [
    [-16, 1],
    [-1, 2],
    [14, 3],
  ];
  const colors = [
    swatch.teal.fill,
    swatch.red.fill,
    swatch.teal.fill,
    swatch.purple.fill,
    swatch.red.fill,
    swatch.teal.fill,
  ];
  let k = 0;
  for (const [dy, n] of rows)
    for (let i = 0; i < n; i++) {
      const x = top.x + (i - (n - 1) / 2) * 42 - 4;
      const y = top.y + dy;
      flatCard(g, x, y, 38, 40, cream);
      g.circle(x + 3, y - 1, 5.5).fill(colors[k++ % colors.length]);
    }
  tuft(g, -88, 4, 1);
  tuft(g, 84, 2, 0.8);
  return new PlaceIcon(g);
}

/** Number Nook: a wooden cubby shelf with a number block in three of its four holes. */
function cubbyShelf(): PlaceIcon {
  const g = new Graphics();
  const x = -76;
  const w = 136;
  const h = 128;
  block(g, x, 0, w, h, 34, wood.fill);
  const cells = [
    { cx: x + 36, cy: -94, n: '1', c: swatch.green.fill },
    { cx: x + 100, cy: -94, n: '2', c: swatch.purple.fill },
    { cx: x + 36, cy: -34, n: '3', c: swatch.green.fill },
    { cx: x + 100, cy: -34, n: '', c: 0 },
  ];
  const c = new Container();
  c.addChild(g);
  for (const cell of cells) {
    g.rect(cell.cx - 28, cell.cy - 26, 56, 52).fill(dim(wood.fill, 0.35));
    if (!cell.n) continue;
    block(g, cell.cx - 20, cell.cy + 24, 40, 40, 12, cell.c);
    c.addChild(text(cell.n, 30, cell.cx, cell.cy + 4, cream));
  }
  tuft(g, -84, 2, 1);
  return new PlaceIcon(c);
}

/** A faceted gem, its middle at (x, y). */
function gem(g: Graphics, x: number, y: number, r: number, color: number) {
  g.poly([
    x - r,
    y - r * 0.2,
    x - r * 0.5,
    y - r * 0.8,
    x + r * 0.5,
    y - r * 0.8,
    x + r,
    y - r * 0.2,
    x,
    y + r,
  ]).fill(color);
  g.poly([
    x - r * 0.5,
    y - r * 0.8,
    x + r * 0.5,
    y - r * 0.8,
    x + r * 0.3,
    y - r * 0.2,
    x - r * 0.3,
    y - r * 0.2,
  ]).fill(lit(color, 0.35));
}

/** Gem Swap: an open treasure chest heaped with red gems. */
function chest(): PlaceIcon {
  const g = new Graphics();
  // The lid, open and leaning back.
  g.poly([-62, -70, 62, -70, 74, -138, -50, -138]).fill(dim(wood.fill, 0.12));
  g.poly([-54, -76, 54, -76, 64, -130, -44, -130]).fill(dim(wood.fill, 0.4));
  // The heap of gems, peeking over the front.
  gem(g, -30, -88, 22, swatch.red.fill);
  gem(g, 10, -96, 24, swatch.red.fill);
  gem(g, 44, -86, 20, swatch.red.fill);
  block(g, -70, 0, 128, 70, 26, wood.fill);
  g.rect(-70, -48, 128, 10).fill(swatch.yellow.line);
  g.roundRect(-14, -52, 20, 24, 5).fill(swatch.yellow.fill);
  g.circle(-4, -38, 3).fill(ink);
  tuft(g, 80, 2, 1);
  tuft(g, -80, 4, 0.8);
  return new PlaceIcon(g);
}

/** Tile Pairs: a checked picnic blanket with two hearts turned up and two cards face down. */
function blanket(): PlaceIcon {
  const g = new Graphics();
  // The blanket lies on the ground, its near edge on y = 0, running back and to the right.
  const at = (u: number, v: number) => ({ x: -84 + 156 * u + 40 * v, y: -70 * v });
  const n = 4;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const a = at(i / n, j / n);
      const b = at((i + 1) / n, j / n);
      const c = at((i + 1) / n, (j + 1) / n);
      const d = at(i / n, (j + 1) / n);
      g.poly([a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y]).fill(
        (i + j) % 2 ? swatch.pink.light : swatch.yellow.light,
      );
    }
  const cards: [number, number, boolean][] = [
    [0.25, 0.3, true],
    [0.55, 0.3, false],
    [0.38, 0.68, false],
    [0.7, 0.68, true],
  ];
  for (const [u, v, up] of cards) {
    const p = at(u, v);
    flatCard(g, p.x, p.y, 48, 52, up ? cream : swatch.blue.fill);
    if (up) {
      const hx = p.x + 3;
      const hy = p.y - 1;
      g.circle(hx - 4, hy - 2, 5)
        .fill(swatch.blue.fill)
        .circle(hx + 4, hy - 2, 5)
        .fill(swatch.blue.fill);
      g.poly([hx - 9, hy, hx + 9, hy, hx, hy + 8]).fill(swatch.blue.fill);
    }
  }
  tuft(g, -92, 2, 1);
  tuft(g, 104, -40, 0.8);
  return new PlaceIcon(g);
}

/** A paper lantern hanging from (0, 0), as its own piece so it can sway. */
function lantern(r = 18): Container {
  const g = new Graphics();
  g.moveTo(0, 0).lineTo(0, 10).stroke({ width: 2, color: ink });
  g.circle(0, 10 + r * 1.1, r * 1.9).fill({ color: swatch.yellow.light, alpha: 0.35 });
  g.rect(-r * 0.5, 8, r, 6).fill(ink);
  g.ellipse(0, 10 + r * 1.1, r * 0.95, r * 1.15).fill(swatch.orange.fill);
  g.ellipse(0, 10 + r * 1.1, r * 0.45, r * 0.9).fill(swatch.yellow.fill);
  g.rect(-r * 0.5, 8 + r * 2.1, r, 5).fill(ink);
  const c = new Container();
  c.addChild(g);
  return c;
}

/** Lantern Lights: three paper lanterns on a string between two posts. */
function lanternString(): PlaceIcon {
  const g = new Graphics();
  post(g, -78, 0, 132);
  post(g, 78, 0, 132);
  const hang = [-40, 0, 40];
  const sag = (x: number) => -124 + 22 * (1 - (x / 78) ** 2);
  g.moveTo(-78, -124);
  for (let x = -78; x <= 78; x += 6) g.lineTo(x, sag(x));
  g.stroke({ width: 3, color: wood.line });
  tuft(g, -90, 2, 1);
  tuft(g, 88, 2, 1);
  const c = new Container();
  c.addChild(g);
  const sway = hang.map((x, i) => {
    const l = lantern(i === 1 ? 20 : 17);
    l.position.set(x, sag(x));
    c.addChild(l);
    return l;
  });
  return new PlaceIcon(c, sway, 0.08);
}

/** A flower seen a little from above, on a short stem, its foot at (x, y). */
function bloom(g: Graphics, x: number, y: number, color: number, s = 1) {
  g.rect(x - 1.5 * s, y - 16 * s, 3 * s, 16 * s).fill(swatch.green.line);
  const cy = y - 18 * s;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    g.ellipse(x + Math.cos(a) * 7 * s, cy + Math.sin(a) * 4.5 * s, 6 * s, 4.5 * s).fill(color);
  }
  g.ellipse(x, cy, 4 * s, 3 * s).fill(swatch.yellow.fill);
}

/** Sudoku Garden: a raised wooden bed with three rows of three flowers, no colour twice in a row. */
function flowerBed(): PlaceIcon {
  const g = new Graphics();
  const [x, w, h, d] = [-82, 150, 36, 90];
  block(g, x, 0, w, h, d, wood.fill);
  // The soil, inside the bed's top.
  const s = (u: number, v: number) => onTop(x, 0, w, h, d, u, v);
  const q = [s(0.05, 0.08), s(0.95, 0.08), s(0.95, 0.92), s(0.05, 0.92)];
  g.poly(q.flatMap((p) => [p.x, p.y])).fill(0x8a5a3c);
  const colors = [swatch.pink.fill, swatch.orange.fill, swatch.purple.fill];
  const grid = [
    [2, 0, 1],
    [1, 2, 0],
    [0, 1, 2],
  ];
  for (let r = 2; r >= 0; r--)
    for (let col = 0; col < 3; col++) {
      const p = s(0.2 + col * 0.3, 0.18 + r * 0.32);
      bloom(g, p.x, p.y + 4, colors[grid[r][col]], 1.05 - r * 0.08);
    }
  tuft(g, -90, 2, 1);
  tuft(g, 92, -20, 0.8);
  return new PlaceIcon(g);
}

/** Picture Logic: a quilt pegged on a line between two posts, its squares making a picture. */
function quiltLine(): PlaceIcon {
  const g = new Graphics();
  post(g, -84, 0, 144);
  post(g, 84, 0, 144);
  g.moveTo(-84, -134).quadraticCurveTo(0, -124, 84, -134).stroke({ width: 3, color: wood.line });
  const pic = [
    [0, 1, 0, 1, 0],
    [1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1],
    [0, 1, 1, 1, 0],
    [0, 0, 1, 0, 0],
  ];
  const size = 23;
  const x0 = -size * 2.5;
  const y0 = -126;
  g.rect(x0 - 6, y0 - 2, size * 5 + 12, size * 5 + 10).fill(cream);
  pic.forEach((row, r) =>
    row.forEach((on, c) => {
      const sway = Math.sin(c * 1.2) * 1.5;
      g.rect(x0 + c * size + 1, y0 + 2 + r * size + sway, size - 2, size - 2).fill(
        on ? swatch.blue.fill : cream,
      );
    }),
  );
  for (const px of [x0 + 6, x0 + size * 5 - 6]) g.roundRect(px - 3, y0 - 8, 6, 14, 2).fill(wood.fill);
  tuft(g, -96, 2, 1);
  tuft(g, 96, 2, 1);
  return new PlaceIcon(g);
}

/** Word Search: wooden letter cubes, F R O G in a row, with two more stacked on top. */
function letterCubes(): PlaceIcon {
  const g = new Graphics();
  const c = new Container();
  c.addChild(g);
  const cube = (x: number, y: number, ch: string, fill: number, color = ink) => {
    block(g, x, y, 38, 38, 22, fill);
    c.addChild(text(ch, 26, x + 19, y - 19, color));
  };
  const word = ['F', 'R', 'O', 'G'];
  word.forEach((ch, i) => cube(-86 + i * 40, 0, ch, i === 1 || i === 2 ? swatch.pink.light : cream));
  cube(-62, -40, 'A', swatch.yellow.light, swatch.yellow.line);
  cube(-20, -40, 'K', swatch.teal.light, swatch.teal.line);
  cube(-41, -80, 'W', cream);
  tuft(g, 88, 2, 1);
  return new PlaceIcon(c);
}

/** Island Bridges: two little islands in a pond, each with its number flag, and a plank bridge between them. */
function islands(): PlaceIcon {
  const g = new Graphics();
  pool(g, 0, -30, 88, 30);
  const flag = (x: number, y: number, n: string) => {
    post(g, x, y, 70, 7);
    g.poly([x + 3, y - 70, x + 46, y - 58, x + 3, y - 46]).fill(cream);
    return text(n, 20, x + 18, y - 58);
  };
  drum(g, -50, -7, 32, 18, swatch.yellow.light, grassTop);
  drum(g, 50, -22, 30, 18, swatch.yellow.light, grassTop);
  // The bridge: planks between the two islands.
  for (let k = 0; k < 7; k++) {
    const t = k / 6;
    const x = -24 + 48 * t;
    const y = -36 - 12 * t + Math.sin(t * Math.PI) * 4;
    g.rect(x - 4, y - 7, 8, 14).fill(k % 2 ? wood.fill : wood.light);
  }
  g.moveTo(-24, -44).lineTo(24, -56).stroke({ width: 2, color: wood.line });
  const c = new Container();
  c.addChild(g, flag(-60, -36, '3'), flag(40, -50, '2'));
  return new PlaceIcon(c);
}

/** A duckling on the water, its foot at (0, 0), as its own piece so it can bob. */
function duckling(): Container {
  const g = new Graphics();
  g.ellipse(0, -9, 15, 10).fill(swatch.yellow.fill);
  g.circle(9, -20, 8).fill(swatch.yellow.fill);
  g.poly([16, -21, 24, -18, 16, -16]).fill(swatch.orange.fill);
  g.circle(11, -22, 1.8).fill(ink);
  g.poly([-15, -12, -22, -16, -13, -6]).fill(swatch.yellow.line);
  const c = new Container();
  c.addChild(g);
  return c;
}

/** Pond Conga: a lily pond with a line of ducklings swimming across it. */
function duckPond(): PlaceIcon {
  const g = new Graphics();
  pool(g, 0, -32, 88, 32);
  g.ellipse(52, -48, 20, 8).fill(swatch.green.fill);
  g.poly([52, -48, 72, -52, 70, -44]).fill(water);
  bloom(g, 50, -44, swatch.pink.fill, 0.7);
  tuft(g, -92, -10, 1, swatch.green.line);
  const c = new Container();
  c.addChild(g);
  const ducks = [-44, -10, 24].map((x, i) => {
    const d = duckling();
    d.position.set(x, -24 - i * 3);
    d.scale.set(1 - i * 0.08);
    c.addChild(d);
    return d;
  });
  return new PlaceIcon(c, ducks, 0.08);
}

/** A clay pot, its foot at (x, y). */
function pot(g: Graphics, x: number, y: number, w: number, h: number) {
  const clay = 0xd9774a;
  g.poly([x - w / 2, y - h, x + w / 2, y - h, x + w * 0.38, y, x - w * 0.38, y]).fill(clay);
  g.rect(x - w / 2 - 3, y - h - 8, w + 6, 10).fill(lit(clay, 0.15));
}

/** Word Code: three clay pots with a letter each; a green flower where the letter is right, yellow where it is close, a bare stalk where it is out. */
function letterPots(): PlaceIcon {
  const g = new Graphics();
  const c = new Container();
  c.addChild(g);
  const pots: [number, string, number | null][] = [
    [-56, 'W', swatch.green.fill],
    [0, 'C', swatch.yellow.fill],
    [56, 'D', null],
  ];
  for (const [x, ch, flower] of pots) {
    if (flower !== null) bloom(g, x, -50, flower, 1.6);
    else {
      g.rect(x - 1.5, -74, 3, 26).fill(0x9a9a88);
      g.ellipse(x + 6, -70, 7, 3).fill(0x9a9a88);
    }
    pot(g, x, 0, 50, 48);
    c.addChild(text(ch, 26, x, -24, cream));
  }
  tuft(g, -92, 2, 0.9);
  tuft(g, 92, 2, 0.9);
  return new PlaceIcon(c);
}

/** Sum Crates: a wooden crate of oranges with its number stencilled on the front. */
function orangeCrate(): PlaceIcon {
  const g = new Graphics();
  const [x, w, h, d] = [-66, 118, 80, 46];
  // Oranges heaped in the top, drawn before the crate so its front hides their lower halves.
  for (const [u, v] of [
    [0.2, 0.7],
    [0.5, 0.75],
    [0.8, 0.7],
    [0.32, 0.3],
    [0.66, 0.3],
  ] as const) {
    const p = onTop(x, 0, w, h, d, u, v);
    g.circle(p.x, p.y - 4, 15).fill(swatch.orange.fill);
    g.circle(p.x - 4, p.y - 9, 4).fill(lit(swatch.orange.fill, 0.4));
  }
  block(g, x, 0, w, h, d, wood.fill);
  for (const yy of [-58, -22]) g.rect(x, yy, w, 4).fill(wood.line);
  g.roundRect(x + w / 2 - 24, -66, 48, 52, 8).fill(cream);
  const c = new Container();
  c.addChild(g, text('7', 40, x + w / 2, -40, swatch.orange.line));
  tuft(g, -78, 2, 1);
  tuft(g, 82, 0, 0.8);
  return new PlaceIcon(c);
}

/** A little sailing boat on the water, its keel at (0, 0). */
function boat(): Container {
  const g = new Graphics();
  g.poly([-22, -10, 22, -10, 14, 0, -14, 0]).fill(swatch.red.fill);
  g.rect(-1.5, -44, 3, 34).fill(wood.line);
  g.poly([2, -42, 22, -14, 2, -14]).fill(cream);
  const c = new Container();
  c.addChild(g);
  return c;
}

/** Tide Tables: a tide post standing in the water, its marks counting up, with a boat bobbing beside it. */
function tidePost(): PlaceIcon {
  const g = new Graphics();
  pool(g, 0, -26, 86, 26);
  g.rect(-40, -140, 22, 120).fill(cream);
  g.rect(-22, -140, 4, 120).fill(dim(cream, 0.15));
  for (let k = 0; k < 6; k++) g.rect(-40, -132 + k * 18, k % 2 ? 10 : 16, 4).fill(swatch.blue.line);
  g.ellipse(-29, -22, 18, 5).fill(deep);
  const c = new Container();
  c.addChild(g);
  const b = boat();
  b.position.set(36, -22);
  c.addChild(b);
  return new PlaceIcon(c, [b], 0.07);
}

/** Truth Bridge: a little wooden bridge arching over a stream, a lantern on its post. */
function archBridge(): PlaceIcon {
  const g = new Graphics();
  g.ellipse(0, -12, 82, 16).fill(water);
  const arch = (x: number) => -26 - 34 * Math.sin(((x + 84) / 168) * Math.PI);
  const deck: number[] = [];
  for (let x = -84; x <= 84; x += 6) deck.push(x, arch(x));
  for (let x = 84; x >= -84; x -= 6) deck.push(x, arch(x) + 16);
  g.poly(deck).fill(wood.fill);
  for (let x = -72; x <= 72; x += 24) g.rect(x - 3, arch(x) - 24, 6, 24).fill(wood.line);
  g.moveTo(-84, arch(-84) - 22);
  for (let x = -84; x <= 84; x += 6) g.lineTo(x, arch(x) - 22);
  g.stroke({ width: 5, color: wood.line });
  post(g, 76, -4, 80, 9);
  const c = new Container();
  c.addChild(g);
  const l = lantern(14);
  l.position.set(76, -84);
  c.addChild(l);
  return new PlaceIcon(c, [l], 0.08);
}

/** Shadow Play: a puppet booth with a striped roof and a lit screen with a bird's shadow on it. */
function puppetBooth(): PlaceIcon {
  const g = new Graphics();
  block(g, -66, 0, 120, 72, 30, swatch.red.fill);
  g.rect(-66, -72, 120, 8).fill(swatch.red.line);
  // The screen frame above the base.
  g.rect(-58, -144, 104, 72).fill(wood.fill);
  g.rect(-50, -136, 88, 60).fill(swatch.yellow.light);
  // A bird's shadow.
  g.ellipse(-6, -104, 18, 10).fill(0x4a4458);
  g.circle(14, -112, 8).fill(0x4a4458);
  g.poly([20, -114, 30, -110, 20, -107]).fill(0x4a4458);
  g.poly([-10, -110, 6, -130, 4, -104]).fill(0x4a4458);
  // The striped roof.
  for (let k = 0; k < 6; k++) {
    const x = -70 + k * 22;
    g.poly([x, -144, x + 22, -144, x + 22, -158, x, -158]).fill(k % 2 ? cream : swatch.red.fill);
    g.circle(x + 11, -144, 11).fill(k % 2 ? cream : swatch.red.fill);
  }
  tuft(g, -78, 2, 1);
  tuft(g, 74, 2, 0.8);
  return new PlaceIcon(g);
}

/** Fence the Field: a patch of meadow with a row of posts, a fence round one corner of it and a lantern inside. */
function fieldFence(): PlaceIcon {
  const g = new Graphics();
  const at = (u: number, v: number) => ({ x: -84 + 160 * u + 36 * v, y: -2 - 76 * v });
  const corners = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
  g.poly(corners.flatMap((p) => [p.x, p.y])).fill(swatch.green.light);
  const n = 3;
  // The fenced corner: a rope round the posts from (0,0) to (2,2).
  const ring = [at(0, 1 / 3), at(2 / 3, 1 / 3), at(2 / 3, 1), at(0, 1)];
  const c = new Container();
  c.addChild(g);
  const l = lantern(10);
  const mid = at(1 / 3, 2 / 3);
  l.position.set(mid.x, mid.y - 34);
  const back = new Graphics();
  for (let j = n; j >= 0; j--)
    for (let i = 0; i <= n; i++) {
      const p = at(i / n, j / n);
      post(back, p.x, p.y, 28 - j * 3, 9);
    }
  back.moveTo(ring[0].x, ring[0].y - 18);
  for (const p of [...ring.slice(1), ring[0]]) back.lineTo(p.x, p.y - 18);
  back.stroke({ width: 4, color: swatch.orange.line });
  c.addChild(back, l);
  return new PlaceIcon(c, [l], 0.06);
}

/** Key It Out: a signpost with two arms, the way a key splits in two, and a beetle at its foot. */
function forkSign(): PlaceIcon {
  const g = new Graphics();
  post(g, 0, 0, 140, 14);
  g.poly([-6, -126, -80, -126, -94, -112, -80, -98, -6, -98]).fill(cream);
  g.poly([6, -88, 80, -88, 94, -74, 80, -60, 6, -60]).fill(cream);
  g.circle(-62, -112, 7).fill(swatch.teal.fill).rect(-52, -114, 34, 5).fill(swatch.teal.line);
  // A spotted beetle pictured on the right arm.
  g.ellipse(50, -74, 14, 9).fill(swatch.teal.fill);
  g.circle(64, -74, 5).fill(swatch.teal.line);
  g.circle(45, -76, 2.5).fill(ink).circle(54, -72, 2.5).fill(ink);
  // The beetle itself, at the foot.
  g.ellipse(44, -6, 14, 8).fill(swatch.teal.fill);
  g.circle(58, -8, 5).fill(swatch.teal.line);
  g.circle(40, -8, 2.5).fill(ink).circle(48, -4, 2.5).fill(ink);
  tuft(g, -18, 2, 1);
  tuft(g, -62, 2, 0.8);
  return new PlaceIcon(g);
}

/** Harbor Orders: crates and a barrel on the dock, an order slip pinned to the top crate. */
function dockCrates(): PlaceIcon {
  const g = new Graphics();
  // Dock planks under them.
  for (let k = 0; k < 5; k++)
    g.poly([-90 + k * 36, 2, -56 + k * 36, 2, -40 + k * 36, -22, -74 + k * 36, -22]).fill(
      k % 2 ? wood.light : wood.fill,
    );
  drum(g, 58, 0, 26, 60, swatch.blue.fill);
  g.rect(32, -48, 52, 5).fill(swatch.blue.line).rect(32, -24, 52, 5).fill(swatch.blue.line);
  block(g, -80, -4, 76, 60, 26, wood.fill);
  block(g, -66, -64, 56, 48, 20, lit(wood.fill, 0.1));
  // The order slip.
  g.rect(-52, -104, 30, 34).fill(cream);
  g.rect(-47, -96, 20, 3)
    .fill(swatch.blue.line)
    .rect(-47, -88, 14, 3)
    .fill(swatch.blue.line)
    .rect(-47, -80, 18, 3)
    .fill(swatch.blue.line);
  g.circle(-37, -102, 3).fill(swatch.red.fill);
  return new PlaceIcon(g);
}

/** Outcrop Detective: a rock outcrop in bands of colour, a shell in one band and a magnifying glass leaning on it. */
function outcrop(): PlaceIcon {
  const g = new Graphics();
  const rock = [-84, 0, -78, -60, -52, -100, -10, -122, 34, -110, 70, -76, 84, 0];
  g.poly(rock).fill(0xb89a7a);
  const bands = [
    { y: -24, c: 0xa07e62 },
    { y: -50, c: 0xc9a77f },
    { y: -78, c: 0x9fa3a8 },
    { y: -102, c: 0xd2b68f },
  ];
  // Each band is the rock below a wavy line, clipped by drawing it inside the outline's width at that height.
  for (const b of bands) {
    const half = (y: number) => 84 - Math.max(0, -y - 30) * 0.6;
    g.poly([
      -half(b.y) + 4,
      b.y,
      -30,
      b.y - 6,
      10,
      b.y + 3,
      half(b.y) - 6,
      b.y - 4,
      half(b.y + 22) - 4,
      b.y + 22,
      -half(b.y + 22) + 4,
      b.y + 22,
    ]).fill(b.c);
  }
  // A shell fossil.
  g.circle(-18, -60, 10).fill(cream).circle(-18, -60, 5).fill(0xd2b68f);
  // The magnifying glass, leaning.
  g.moveTo(52, -8).lineTo(30, -44).stroke({ width: 7, color: wood.line, cap: 'round' });
  g.circle(24, -58, 18).fill({ color: swatch.blue.light, alpha: 0.8 });
  g.circle(24, -58, 18).stroke({ width: 5, color: ink });
  tuft(g, -92, 2, 1);
  tuft(g, 92, 2, 0.9);
  return new PlaceIcon(g);
}

/** One standing stone tablet, its foot at (x, 0). */
function tablet(g: Graphics, x: number, w: number, h: number) {
  const s = 0xc9ced4;
  g.roundRect(x - w / 2 + 8, -h - 4, w, h + 4, w / 2.4).fill(dim(s, 0.2));
  g.roundRect(x - w / 2, -h, w, h, w / 2.4).fill(s);
  g.ellipse(x, -4, w / 2 + 10, 7).fill(0x6fb35a);
}

/** Two Tablets: two stone tablets standing in the grass, one carved with a circle and one with a star. */
function tablets(): PlaceIcon {
  const g = new Graphics();
  tablet(g, -44, 62, 106);
  tablet(g, 44, 62, 92);
  g.circle(-44, -62, 16).fill(swatch.orange.fill);
  const star: number[] = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 ? 8 : 18;
    star.push(44 + Math.cos(a) * r, -54 + Math.sin(a) * r);
  }
  g.poly(star).fill(swatch.red.fill);
  tuft(g, -86, 2, 1);
  tuft(g, 4, 2, 0.8);
  tuft(g, 88, 2, 1);
  return new PlaceIcon(g);
}

const PICTURES = {
  'brain-break': stoneOne,
  'pyramid-solitaire': cardStump,
  'number-nook': cubbyShelf,
  'gem-swap': chest,
  'tile-pairs': blanket,
  'lantern-lights': lanternString,
  'sudoku-garden': flowerBed,
  'picture-logic': quiltLine,
  'word-search': letterCubes,
  'island-bridges': islands,
  'pond-conga': duckPond,
  'word-code': letterPots,
  'sum-crates': orangeCrate,
  'tide-tables': tidePost,
  'truth-bridge': archBridge,
  'shadow-play': puppetBooth,
  'fence-the-field': fieldFence,
  'key-it-out': forkSign,
  'harbor-orders': dockCrates,
  'outcrop-detective': outcrop,
  'two-tablets': tablets,
} as const;

export type LakeGame = keyof typeof PICTURES;

/** A Lantern Lake game's picture as a thing by the lake. */
export const lakePicture = (id: LakeGame) => PICTURES[id]();
