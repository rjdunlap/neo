import { Container, Graphics } from 'pixi.js';
import { ink, swatch } from '../../art/palette';
import { label } from '../../ui/text';
import type { WordId } from './logic';

/** Eight clay stamps: each a shape and its own clay colour, so a sign never rests on colour alone. */
const CLAY = [
  swatch.orange,
  swatch.blue,
  swatch.green,
  swatch.purple,
  swatch.red,
  swatch.teal,
  swatch.yellow,
  swatch.pink,
];

/** A stamped sign of the given shape (0..7), centered on (0, 0), `r` to its farthest point. */
export function signShape(shape: number, r: number, face?: number, line?: number): Graphics {
  const g = new Graphics();
  const k = ((shape % 8) + 8) % 8;
  const sw = CLAY[k];
  switch (k) {
    case 0:
      g.circle(0, 0, r);
      break;
    case 1:
      g.roundRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7, r * 0.15);
      break;
    case 2:
      g.poly([0, -r, r * 0.95, r * 0.8, -r * 0.95, r * 0.8]);
      break;
    case 3:
      g.poly([0, -r, r * 0.8, 0, 0, r, -r * 0.8, 0]);
      break;
    case 4: {
      const pts: number[] = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 ? r * 0.45 : r;
        pts.push(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      g.poly(pts);
      break;
    }
    case 5:
      g.poly([
        -r * 0.3,
        -r,
        r * 0.3,
        -r,
        r * 0.3,
        -r * 0.3,
        r,
        -r * 0.3,
        r,
        r * 0.3,
        r * 0.3,
        r * 0.3,
        r * 0.3,
        r,
        -r * 0.3,
        r,
        -r * 0.3,
        r * 0.3,
        -r,
        r * 0.3,
        -r,
        -r * 0.3,
        -r * 0.3,
        -r * 0.3,
      ]);
      break;
    case 6: {
      const pts: number[] = [];
      for (let i = 0; i < 6; i++) pts.push(Math.cos((i * Math.PI) / 3) * r, Math.sin((i * Math.PI) / 3) * r);
      g.poly(pts);
      break;
    }
    default:
      g.poly([-r, r * 0.7, -r, -r * 0.1, 0, -r, r, -r * 0.1, r, r * 0.7, 0, r * 0.2]);
  }
  return g.fill(face ?? sw.fill).stroke({ width: 4, color: line ?? sw.line });
}

/** A clay cell holding a sign, `size` across; `known` shows it stamped, otherwise a pale blank. */
export function signCell(shape: number, size: number, known = true): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-size / 2, -size / 2, size, size, size * 0.18)
      .fill(known ? 0xf3e2bd : 0xe9dcc0)
      .stroke({ width: 4, color: 0xb59b66 }),
    signShape(shape, size * 0.3),
  );
  return c;
}

/** A picture of one of the words, about `size` across, centered on (0, 0). */
export function wordPicture(word: WordId, size: number): Container {
  const c = new Container();
  const u = size / 100;
  const g = new Graphics();
  if (word === 'ladder') {
    g.rect(-24 * u, -40 * u, 8 * u, 80 * u)
      .fill(0xa97b50)
      .rect(16 * u, -40 * u, 8 * u, 80 * u)
      .fill(0xa97b50);
    for (const y of [-26, -8, 10, 28]) g.rect(-20 * u, y * u, 40 * u, 7 * u).fill(0xc79a6a);
  } else if (word === 'table') {
    g.roundRect(-40 * u, -18 * u, 80 * u, 14 * u, 4 * u)
      .fill(0xc79a6a)
      .stroke({ width: 3, color: 0x8f6142 });
    g.rect(-34 * u, -4 * u, 9 * u, 40 * u)
      .fill(0xa97b50)
      .rect(25 * u, -4 * u, 9 * u, 40 * u)
      .fill(0xa97b50);
    g.circle(0, -30 * u, 10 * u).fill(swatch.red.fill);
  } else if (word === 'baby') {
    g.circle(0, 0, 32 * u)
      .fill(0xffd9b8)
      .stroke({ width: 3, color: 0xd9a77f });
    g.circle(-11 * u, -4 * u, 4 * u)
      .fill(ink)
      .circle(11 * u, -4 * u, 4 * u)
      .fill(ink);
    g.arc(0, 8 * u, 9 * u, 0.2, Math.PI - 0.2).stroke({ width: 3, color: ink });
    g.circle(0, -34 * u, 6 * u).fill(0xffd9b8);
  } else if (word === 'rider') {
    g.ellipse(0, 14 * u, 36 * u, 18 * u)
      .fill(0xb8845a)
      .rect(26 * u, -18 * u, 10 * u, 28 * u)
      .fill(0xb8845a);
    g.circle(34 * u, -22 * u, 10 * u).fill(0xb8845a);
    g.circle(-6 * u, -18 * u, 11 * u)
      .fill(0xffd9b8)
      .rect(-12 * u, -8 * u, 12 * u, 20 * u)
      .fill(swatch.blue.fill);
  } else if (word === 'sunset') {
    g.rect(-44 * u, -34 * u, 88 * u, 52 * u).fill(swatch.peach.light);
    g.arc(0, 18 * u, 24 * u, Math.PI, 0).fill(swatch.orange.fill);
    for (const a of [-2.6, -2.1, -1.57, -1.05, -0.55])
      g.moveTo(Math.cos(a) * 30 * u, 18 * u + Math.sin(a) * 30 * u)
        .lineTo(Math.cos(a) * 40 * u, 18 * u + Math.sin(a) * 40 * u)
        .stroke({ width: 4, color: swatch.orange.line, cap: 'round' });
    g.rect(-44 * u, 18 * u, 88 * u, 16 * u).fill(swatch.blue.fill);
  } else if (word === 'cupcake') {
    g.poly([-24 * u, 0, 24 * u, 0, 16 * u, 34 * u, -16 * u, 34 * u])
      .fill(swatch.pink.fill)
      .stroke({ width: 3, color: swatch.pink.line });
    g.ellipse(0, -6 * u, 30 * u, 14 * u)
      .fill(0xfff4f8)
      .ellipse(0, -20 * u, 20 * u, 11 * u)
      .fill(0xfff4f8);
    g.circle(0, -34 * u, 7 * u).fill(swatch.red.fill);
  } else if (word === 'pancake') {
    for (const y of [24, 10, -4])
      g.ellipse(0, y * u, 38 * u, 10 * u)
        .fill(0xe9b871)
        .stroke({ width: 3, color: 0xb9813f });
    g.roundRect(-10 * u, -20 * u, 20 * u, 10 * u, 3 * u).fill(swatch.yellow.light);
    g.moveTo(-24 * u, -6 * u)
      .bezierCurveTo(-30 * u, 10 * u, -20 * u, 14 * u, -22 * u, 26 * u)
      .stroke({ width: 5, color: 0x8f5a2a, cap: 'round' });
  } else if (word === 'starfish') {
    g.star(0, 0, 5, 40 * u, 17 * u)
      .fill(swatch.orange.fill)
      .stroke({ width: 3, color: swatch.orange.line });
    for (const [x, y] of [
      [0, -18],
      [16, -4],
      [-16, -4],
      [10, 14],
      [-10, 14],
    ])
      g.circle(x * u, y * u, 3 * u).fill(swatch.orange.line);
  } else if (word === 'sunfish') {
    g.poly([30 * u, 0, 46 * u, -16 * u, 46 * u, 16 * u]).fill(swatch.yellow.line);
    g.ellipse(0, 0, 34 * u, 26 * u)
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: swatch.yellow.line });
    g.poly([-4 * u, -24 * u, 10 * u, -40 * u, 14 * u, -22 * u]).fill(swatch.yellow.line);
    g.circle(-18 * u, -6 * u, 5 * u).fill(ink);
  } else if (word === 'starlight') {
    g.roundRect(-44 * u, -34 * u, 88 * u, 68 * u, 8 * u).fill(0x2f3f72);
    for (const [x, y, r] of [
      [-18, -12, 12],
      [16, 8, 9],
      [22, -20, 6],
      [-22, 18, 5],
    ])
      g.star(x * u, y * u, 5, r * u, r * 0.45 * u).fill(swatch.yellow.light);
  } else if (word === 'sunlight') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      g.moveTo(Math.cos(a) * 26 * u, Math.sin(a) * 26 * u)
        .lineTo(Math.cos(a) * 42 * u, Math.sin(a) * 42 * u)
        .stroke({ width: 5, color: swatch.yellow.line, cap: 'round' });
    }
    g.circle(0, 0, 20 * u)
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: swatch.yellow.line });
  } else if (word === 'snowman') {
    const snow = { fill: 0xf7fbff, line: 0x7f9ab0 };
    for (const [y, r] of [
      [24, 17],
      [-2, 13],
      [-24, 10],
    ])
      g.circle(0, y * u, r * u)
        .fill(snow.fill)
        .stroke({ width: 3, color: snow.line });
    g.rect(-9 * u, -42 * u, 18 * u, 10 * u)
      .rect(-13 * u, -33 * u, 26 * u, 4 * u)
      .fill(0x3a3a48)
      .stroke({ width: 2, color: 0x1f1f2a });
    g.circle(-4 * u, -26 * u, 2 * u)
      .fill(ink)
      .circle(4 * u, -26 * u, 2 * u)
      .fill(ink);
    g.poly([0, -22 * u, 14 * u, -20 * u, 0, -18 * u])
      .fill(swatch.orange.fill)
      .stroke({ width: 2, color: swatch.orange.line });
    for (const y of [-6, 2, 18, 28]) g.circle(0, y * u, 2.4 * u).fill(0x3a3a48);
  } else if (word === 'snowball') {
    const pts: number[] = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = (30 + (i % 3 === 0 ? 4 : i % 2 ? -1 : 2)) * u;
      pts.push(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.poly(pts).fill(0xf7fbff).stroke({ width: 3, color: 0x7f9ab0 });
    for (const [x, y] of [
      [-12, -10],
      [10, -16],
      [14, 8],
      [-6, 14],
      [2, -2],
    ])
      g.circle(x * u, y * u, 2.5 * u).fill(swatch.blue.fill);
  } else if (word === 'snowflake') {
    const blue = swatch.blue.line;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      const x = (d: number, t: number) => Math.cos(a) * d - Math.sin(a) * t;
      const y = (d: number, t: number) => Math.sin(a) * d + Math.cos(a) * t;
      g.moveTo(0, 0)
        .lineTo(x(40, 0) * u, y(40, 0) * u)
        .stroke({ width: 5, color: blue, cap: 'round' });
      for (const [d, t] of [
        [18, 10],
        [28, 8],
      ])
        g.moveTo(x(d - 6, 0) * u, y(d - 6, 0) * u)
          .lineTo(x(d, t) * u, y(d, t) * u)
          .moveTo(x(d - 6, 0) * u, y(d - 6, 0) * u)
          .lineTo(x(d, -t) * u, y(d, -t) * u)
          .stroke({ width: 4, color: blue, cap: 'round' });
    }
    g.circle(0, 0, 6 * u)
      .fill(swatch.blue.light)
      .stroke({ width: 3, color: blue });
  } else if (word === 'football') {
    const pts: number[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = -1 + i / 10;
      pts.push(t * 42 * u, -Math.cos((t * Math.PI) / 2) * 24 * u);
    }
    for (let i = 19; i > 0; i--) {
      const t = -1 + i / 10;
      pts.push(t * 42 * u, Math.cos((t * Math.PI) / 2) * 24 * u);
    }
    g.poly(pts).fill(0xa8643a).stroke({ width: 3, color: 0x6e3b1e });
    g.moveTo(-16 * u, 0)
      .lineTo(16 * u, 0)
      .stroke({ width: 3, color: 0xfff8e6, cap: 'round' });
    for (const x of [-12, -4, 4, 12])
      g.moveTo(x * u, -6 * u)
        .lineTo(x * u, 6 * u)
        .stroke({ width: 3, color: 0xfff8e6, cap: 'round' });
  } else if (word === 'footprint') {
    const print = { fill: 0x8f6142, line: 0x5e3d28 };
    g.ellipse(0, 12 * u, 15 * u, 26 * u)
      .fill(print.fill)
      .stroke({ width: 3, color: print.line });
    for (const [x, y, r] of [
      [-12, -24, 7.5],
      [-1, -29, 6],
      [8, -27, 5],
      [15, -22, 4.2],
      [20, -15, 3.6],
    ])
      g.circle(x * u, y * u, r * u)
        .fill(print.fill)
        .stroke({ width: 2, color: print.line });
  } else if (word === 'handprint') {
    const paint = swatch.red;
    g.roundRect(-16 * u, -4 * u, 32 * u, 36 * u, 12 * u)
      .fill(paint.fill)
      .stroke({ width: 3, color: paint.line });
    for (const [x, h] of [
      [-13, 30],
      [-4, 36],
      [5, 34],
      [13, 26],
    ])
      g.roundRect((x - 3.5) * u, (-4 - h) * u, 7 * u, (h + 6) * u, 3.5 * u)
        .fill(paint.fill)
        .stroke({ width: 3, color: paint.line });
    g.roundRect(-36 * u, 4 * u, 24 * u, 8 * u, 4 * u)
      .fill(paint.fill)
      .stroke({ width: 3, color: paint.line });
  } else if (word === 'handbag') {
    g.arc(0, -10 * u, 16 * u, Math.PI, 0).stroke({ width: 6, color: swatch.purple.line, cap: 'round' });
    g.poly([-26 * u, -10 * u, 26 * u, -10 * u, 36 * u, 30 * u, -36 * u, 30 * u])
      .fill(swatch.purple.fill)
      .stroke({ width: 3, color: swatch.purple.line });
    g.roundRect(-6 * u, -2 * u, 12 * u, 8 * u, 2 * u).fill(swatch.yellow.fill);
  } else {
    g.rect(-44 * u, -34 * u, 88 * u, 68 * u).fill(0xdff1f7);
    for (const y of [-14, 8, 28])
      g.moveTo(-44 * u, y * u)
        .bezierCurveTo(-20 * u, (y - 14) * u, 10 * u, (y + 14) * u, 44 * u, y * u)
        .stroke({ width: 5, color: swatch.blue.fill });
  }
  c.addChild(g);
  return c;
}

/** A crib picture card or a candidate card: the picture with its name under it. */
export function pictureCard(word: WordId, size: number, tint = 0xfff8e6): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-size / 2, -size / 2, size, size, size * 0.14)
      .fill(tint)
      .stroke({ width: 4, color: 0xb59b66 }),
  );
  const p = wordPicture(word, size * 0.6);
  p.position.set(0, -size * 0.1);
  const name = label(word, 22, ink);
  name.anchor.set(0.5);
  name.position.set(0, size * 0.36);
  c.addChild(p, name);
  return c;
}

/** One key-table cell: the sign and, once it is known, its sound written beneath. */
export function keyCellArt(shape: number, size: number, sound: string | null): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .roundRect(-size / 2, -size / 2, size, size, 12)
      .fill(sound ? 0xf3e2bd : 0xe9dcc0)
      .stroke({ width: 3, color: sound ? 0x8f7a46 : 0xc9b98f }),
  );
  const sg = signShape(shape, size * 0.2);
  sg.position.set(0, -size * 0.16);
  c.addChild(sg);
  const t = label(sound ?? '?', 22, sound ? ink : 0x9a8b66);
  t.anchor.set(0.5);
  t.position.set(0, size * 0.27);
  c.addChild(t);
  return c;
}

/** The hub icon and sticker: two clay tablets side by side. */
export function tabletsPicture(): Container {
  const c = new Container();
  c.addChild(
    new Graphics().roundRect(-52, -30, 48, 62, 8).fill(0xe3c98f).stroke({ width: 4, color: 0x8f7a46 }),
    new Graphics().roundRect(2, -38, 48, 62, 8).fill(0xf0dca8).stroke({ width: 4, color: 0x8f7a46 }),
  );
  const a = signShape(0, 10);
  a.position.set(-28, -8);
  const b = signShape(4, 11);
  b.position.set(26, -10);
  c.addChild(a, b);
  return c;
}
