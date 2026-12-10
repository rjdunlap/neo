import { Container, Graphics } from 'pixi.js';
import { cream, grass, ink, swatch, wood, type ColorName } from '../../art/palette';
import { Rng } from '../../engine/random';
import {
  CELLS,
  COLS,
  TINTS,
  pickVisit,
  place,
  emptyRoom,
  type Fixture,
  type Friend,
  type Piece,
  type Piece3,
  type Piece4,
  type Room,
  type Side,
} from './logic';
import type { Extra6 } from './logic6';

/** The cushion colours a seed picks from. */
const TINT_NAMES: readonly ColorName[] = ['pink', 'purple', 'orange', 'blue'].slice(0, TINTS) as ColorName[];

/** A soft square cushion with a button, `size` units wide and centred on (0, 0). */
export function cushionArt(size: number, tint = 0): Container {
  const c = swatch[TINT_NAMES[tint % TINT_NAMES.length]];
  const g = new Graphics()
    .roundRect(-size / 2, -size / 2, size, size, size * 0.26)
    .fill(c.fill)
    .stroke({ width: 4, color: c.line })
    .roundRect(-size * 0.36, -size * 0.36, size * 0.72, size * 0.72, size * 0.18)
    .stroke({ width: 3, color: c.light })
    .circle(0, 0, size * 0.07)
    .fill(c.line);
  return new Container().addChild(g);
}

/** A book basket: a woven tub with a few spines showing. */
export function basketArt(size: number): Container {
  const w = size * 0.86,
    h = size * 0.5;
  const g = new Graphics();
  const books = [swatch.red, swatch.blue, swatch.green];
  books.forEach((b, i) => {
    const x = -w * 0.3 + i * w * 0.3;
    g.roundRect(x - size * 0.07, -size * 0.38, size * 0.14, size * 0.4, 4)
      .fill(b.fill)
      .stroke({ width: 3, color: b.line });
  });
  g.roundRect(-w / 2, -size * 0.08, w, h, size * 0.12)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line });
  for (let i = 1; i < 4; i++)
    g.moveTo(-w / 2 + (w * i) / 4, -size * 0.04)
      .lineTo(-w / 2 + (w * i) / 4, size * 0.38)
      .stroke({ width: 3, color: wood.line });
  return new Container().addChild(g);
}

/** A potted plant. */
export function plantArt(size: number): Container {
  const g = new Graphics();
  for (const [dx, dy, r] of [
    [-0.18, -0.2, 0.2],
    [0.18, -0.2, 0.2],
    [0, -0.34, 0.22],
  ] as const)
    g.ellipse(dx * size, dy * size, r * size * 0.8, r * size * 1.1)
      .fill(swatch.green.fill)
      .stroke({ width: 3, color: swatch.green.line });
  g.roundRect(-size * 0.22, -size * 0.02, size * 0.44, size * 0.34, size * 0.06)
    .fill(swatch.orange.fill)
    .stroke({ width: 4, color: swatch.orange.line });
  return new Container().addChild(g);
}

export function pieceArt(piece: Piece, size: number, tint = 0): Container {
  return piece === 'cushion' ? cushionArt(size, tint) : piece === 'basket' ? basketArt(size) : plantArt(size);
}

/** The window on the top wall, `w` wide and `h` tall, centred on (0, 0). */
export function windowArt(w: number, h: number): Container {
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 8)
    .fill(swatch.blue.light)
    .stroke({ width: 6, color: wood.line })
    .moveTo(0, -h / 2)
    .lineTo(0, h / 2)
    .stroke({ width: 4, color: wood.line })
    .circle(-w * 0.22, 0, h * 0.14)
    .fill(swatch.yellow.fill);
  return new Container().addChild(g);
}

/** The door on the bottom wall. */
export function doorArt(w: number, h: number): Container {
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 10)
    .fill(wood.fill)
    .stroke({ width: 6, color: wood.line })
    .circle(w * 0.28, 0, h * 0.09)
    .fill(swatch.yellow.fill);
  return new Container().addChild(g);
}

export const fixtureArt = (f: Fixture, w: number, h: number) =>
  f === 'window' ? windowArt(w, h) : doorArt(w, h);

/** A visiting friend, about `size` tall, feet on (0, 0). */
export function friendArt(friend: Friend, size: number): Container {
  const body: ColorName = { bunny: 'white', cat: 'orange', owl: 'brown', mouse: 'lavender' as ColorName }[
    friend
  ] as ColorName;
  const c = swatch[body];
  const r = size * 0.22;
  const g = new Graphics();
  g.ellipse(0, -size * 0.28, size * 0.26, size * 0.3)
    .fill(c.fill)
    .stroke({ width: 4, color: c.line });
  const hy = -size * 0.72;
  const ear = (dx: number) => {
    if (friend === 'bunny')
      g.ellipse(dx * r, hy - r * 1.35, r * 0.34, r * 0.95)
        .fill(c.fill)
        .stroke({ width: 3, color: c.line });
    else if (friend === 'mouse')
      g.circle(dx * r * 1.05, hy - r * 0.7, r * 0.5)
        .fill(swatch.pink.fill)
        .stroke({ width: 3, color: c.line });
    else
      g.poly([dx * r * 1.15, hy - r * 1.3, dx * r * 0.45, hy - r * 0.7, dx * r * 1.15, hy - r * 0.3])
        .fill(c.fill)
        .stroke({ width: 3, color: c.line });
  };
  ear(-1);
  ear(1);
  g.circle(0, hy, r).fill(c.fill).stroke({ width: 4, color: c.line });
  if (friend === 'owl') {
    g.circle(-r * 0.4, hy, r * 0.32)
      .fill(0xffffff)
      .circle(r * 0.4, hy, r * 0.32)
      .fill(0xffffff);
    g.circle(-r * 0.4, hy, r * 0.14)
      .fill(ink)
      .circle(r * 0.4, hy, r * 0.14)
      .fill(ink);
    g.poly([-r * 0.12, hy + r * 0.2, r * 0.12, hy + r * 0.2, 0, hy + r * 0.5]).fill(swatch.yellow.fill);
  } else {
    g.circle(-r * 0.36, hy - r * 0.1, r * 0.11)
      .fill(ink)
      .circle(r * 0.36, hy - r * 0.1, r * 0.11)
      .fill(ink);
    g.ellipse(0, hy + r * 0.28, r * 0.14, r * 0.1).fill(swatch.pink.line);
  }
  return new Container().addChild(g);
}

/** A tick badge on a request bubble, 48 units across. */
export function tickArt(): Container {
  const g = new Graphics()
    .circle(0, 0, 24)
    .fill(swatch.green.fill)
    .stroke({ width: 4, color: swatch.green.line })
    .moveTo(-10, 1)
    .lineTo(-3, 9)
    .lineTo(11, -8)
    .stroke({ width: 6, color: 0xffffff, cap: 'round', join: 'round' });
  return new Container().addChild(g);
}

/** An arrow pointing right, `size` wide. */
function arrow(size: number): Graphics {
  return new Graphics()
    .moveTo(-size / 2, 0)
    .lineTo(size / 2 - 6, 0)
    .stroke({ width: 8, color: swatch.teal.line, cap: 'round' })
    .moveTo(size / 2 - 22, -16)
    .lineTo(size / 2, 0)
    .lineTo(size / 2 - 22, 16)
    .stroke({ width: 8, color: swatch.teal.line, cap: 'round', join: 'round' });
}

/** A request bubble `w` × `h` centred on (0, 0): the cushion with its fixture, or the basket with an arrow to the cushion. */
export function requestArt(
  kind: 'cushion' | 'basket',
  fixture: Fixture,
  w: number,
  h: number,
  tint: number,
): Container {
  const root = new Container();
  root.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 30)
      .fill(cream)
      .stroke({ width: 5, color: swatch.teal.line }),
  );
  const s = h * 0.62;
  if (kind === 'cushion') {
    const c = cushionArt(s, tint);
    c.x = -w * 0.2;
    const f = fixtureArt(
      fixture,
      fixture === 'window' ? s * 1.1 : s * 0.8,
      fixture === 'window' ? s * 0.8 : s * 1.1,
    );
    f.x = w * 0.2;
    const a = arrow(w * 0.16);
    root.addChild(c, a, f);
  } else {
    const b = basketArt(s);
    b.x = -w * 0.26;
    const a = arrow(w * 0.18);
    a.x = 0;
    const c = cushionArt(s * 0.8, tint);
    c.x = w * 0.26;
    root.addChild(b, a, c);
  }
  return root;
}

/** The offset of the previewed side from the cushion, in units of `d`. */
const SIDE_OFFSET: Record<Side, [number, number]> = {
  left: [-1, 0],
  right: [1, 0],
  above: [0, -1],
  below: [0, 1],
};

/**
 * The changed request's bubble, `w` × `h` centred on (0, 0): the cushion with the basket's old side crossed out in a soft
 * colour, then an arrow to the basket, which may go on any other side.
 */
export function changedRequestArt(previewed: Side, w: number, h: number, tint: number): Container {
  const root = new Container();
  root.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 30)
      .fill(cream)
      .stroke({ width: 5, color: swatch.teal.line }),
  );
  const s = h * 0.5;
  const cushion = cushionArt(s, tint);
  cushion.x = -w * 0.2;
  const [dx, dy] = SIDE_OFFSET[previewed];
  const old = basketArt(s * 0.7);
  old.alpha = 0.45;
  old.position.set(cushion.x + dx * s * 0.95, dy * s * 0.72);
  const cross = new Graphics();
  const r = s * 0.3;
  cross
    .moveTo(-r, -r)
    .lineTo(r, r)
    .moveTo(r, -r)
    .lineTo(-r, r)
    .stroke({ width: 8, color: swatch.red.line, cap: 'round' });
  cross.position.set(old.x, old.y);
  const a = arrow(w * 0.16);
  a.x = w * 0.08;
  const b = basketArt(s * 1.1);
  b.x = w * 0.3;
  root.addChild(cushion, old, cross, a, b);
  return root;
}

/**
 * Level 7's changed cushion bubble, `w` × `h` centred on (0, 0): the cushion, the old fixture crossed out in a soft colour,
 * then an arrow to the new fixture.
 */
export function changedFixtureArt(from: Fixture, to: Fixture, w: number, h: number, tint: number): Container {
  const root = new Container();
  root.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 30)
      .fill(cream)
      .stroke({ width: 5, color: swatch.teal.line }),
  );
  const s = h * 0.5;
  const fixture = (f: Fixture, k: number) =>
    fixtureArt(f, f === 'window' ? s * 1.1 * k : s * 0.8 * k, f === 'window' ? s * 0.8 * k : s * 1.1 * k);
  const cushion = cushionArt(s, tint);
  cushion.x = -w * 0.32;
  const old = fixture(from, 0.75);
  old.alpha = 0.45;
  old.x = -w * 0.1;
  const r = s * 0.32;
  const cross = new Graphics()
    .moveTo(-r, -r)
    .lineTo(r, r)
    .moveTo(r, -r)
    .lineTo(-r, r)
    .stroke({ width: 8, color: swatch.red.line, cap: 'round' });
  cross.x = old.x;
  const a = arrow(w * 0.14);
  a.x = w * 0.12;
  const now = fixture(to, 1);
  now.x = w * 0.33;
  root.addChild(cushion, old, cross, a, now);
  return root;
}

/** A dashed rounded outline `size` units square, centred on (0, 0): the ghost of the moved piece's old place. Drawing only. */
export function ghostArt(size: number): Graphics {
  const g = new Graphics();
  const h = size / 2,
    dash = 14,
    gap = 10;
  const edge = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    for (let t = 0; t < len; t += dash + gap) {
      const t1 = Math.min(len, t + dash);
      g.moveTo(x0 + ((x1 - x0) * t) / len, y0 + ((y1 - y0) * t) / len).lineTo(
        x0 + ((x1 - x0) * t1) / len,
        y0 + ((y1 - y0) * t1) / len,
      );
    }
  };
  edge(-h, -h, h, -h);
  edge(h, -h, h, h);
  edge(h, h, -h, h);
  edge(-h, h, -h, -h);
  g.stroke({ width: 5, color: swatch.red.line, cap: 'round' });
  return g;
}

/** A curved back arrow for the Undo button, about 56 units across. */
export function undoArt(): Container {
  const g = new Graphics()
    .arc(4, 4, 20, Math.PI * 1.1, Math.PI * 2.3)
    .stroke({ width: 8, color: 0xffffff, cap: 'round' })
    .poly([-26, -8, -6, -26, -2, 0])
    .fill(0xffffff);
  return new Container().addChild(g);
}

/** The cell grid, `cell` units each, centred on (0, 0), with the fixture on its wall and a doormat at the bottom. */
export function floorArt(cell: number): Graphics {
  const w = cell * COLS,
    h = cell * 2;
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 16)
    .fill(wood.light)
    .stroke({ width: 6, color: wood.line });
  for (let i = 0; i < CELLS; i++) {
    const x = -w / 2 + (i % COLS) * cell,
      y = -h / 2 + Math.floor(i / COLS) * cell;
    g.roundRect(x + 6, y + 6, cell - 12, cell - 12, 12).fill((i + Math.floor(i / COLS)) % 2 ? grass : cream);
  }
  return g;
}

/** The sticker: a finished room, drawn from its seed so a kept sticker keeps its picture. */
export function roomSticker(seed: number): Container {
  const rng = new Rng(seed);
  const v = pickVisit(rng);
  const cell = 34;
  const root = new Container();
  root.addChild(floorArt(cell));
  const row = v.fixture === 'window' ? 0 : 1;
  let room: Room = emptyRoom();
  room = place(room, 'cushion', row * COLS + 1);
  room = place(room, 'basket', row * COLS + (rng.chance(0.5) ? 0 : 2));
  if (rng.chance(0.6)) room = place(room, 'plant', (1 - row) * COLS + rng.int(0, 2));
  const f = fixtureArt(v.fixture, 46, v.fixture === 'window' ? 22 : 30);
  f.y = row === 0 ? -cell - 18 : cell + 22;
  root.addChild(f);
  room.forEach((p, i) => {
    if (!p) return;
    const a = pieceArt(p, cell * 0.8, v.tint);
    a.position.set(
      -cell * 1.5 + (i % COLS) * cell + cell / 2,
      -cell + Math.floor(i / COLS) * cell + cell / 2,
    );
    root.addChild(a);
  });
  const friend = friendArt(v.friend, 44);
  const fc = room.indexOf('cushion');
  friend.position.set(
    -cell * 1.5 + (fc % COLS) * cell + cell / 2,
    -cell + Math.floor(fc / COLS) * cell + cell * 0.9,
  );
  root.addChild(friend);
  return root;
}

// ---- Level 3 art (docs/definitions/common-ground-3.md) ----

/** A drawing easel with a picture on it, `size` wide, centred on (0, 0). */
export function easelArt(size: number, tint = 0): Container {
  const c = swatch[TINT_NAMES[tint % TINT_NAMES.length]];
  const g = new Graphics()
    .moveTo(-size * 0.3, size * 0.46)
    .lineTo(-size * 0.08, -size * 0.2)
    .moveTo(size * 0.3, size * 0.46)
    .lineTo(size * 0.08, -size * 0.2)
    .moveTo(0, size * 0.46)
    .lineTo(0, size * 0.1)
    .stroke({ width: 5, color: wood.line, cap: 'round' })
    .roundRect(-size * 0.4, -size * 0.46, size * 0.8, size * 0.6, 8)
    .fill(0xffffff)
    .stroke({ width: 5, color: wood.line })
    .circle(-size * 0.12, -size * 0.22, size * 0.09)
    .fill(swatch.yellow.fill)
    .poly([
      -size * 0.3,
      size * 0.06,
      -size * 0.04,
      -size * 0.1,
      size * 0.1,
      size * 0.02,
      size * 0.3,
      size * 0.06,
    ])
    .fill(c.fill);
  return new Container().addChild(g);
}

/** A big drum with sticks, `size` wide, centred on (0, 0). */
export function drumsArt(size: number): Container {
  const r = swatch.red;
  const g = new Graphics()
    .moveTo(size * 0.1, -size * 0.46)
    .lineTo(size * 0.34, -size * 0.1)
    .moveTo(size * 0.34, -size * 0.46)
    .lineTo(size * 0.12, -size * 0.1)
    .stroke({ width: 6, color: wood.line, cap: 'round' })
    .roundRect(-size * 0.42, -size * 0.12, size * 0.84, size * 0.5, size * 0.12)
    .fill(r.fill)
    .stroke({ width: 5, color: r.line })
    .ellipse(0, -size * 0.12, size * 0.42, size * 0.13)
    .fill(cream)
    .stroke({ width: 5, color: r.line });
  for (let i = -1; i <= 1; i++)
    g.moveTo(i * size * 0.26 - size * 0.06, -size * 0.04)
      .lineTo(i * size * 0.26 + size * 0.06, size * 0.36)
      .stroke({ width: 3, color: r.line });
  return new Container().addChild(g);
}

export const piece3Art = (piece: Piece3, size: number, tint = 0): Container =>
  piece === 'drawing' ? easelArt(size, tint) : drumsArt(size);

/** A small wooden shelf with two books, `w` wide: the shelf corner of the room. */
export function shelfArt(w: number): Container {
  const g = new Graphics()
    .roundRect(-w / 2, -w * 0.12, w, w * 0.12, 4)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line })
    .roundRect(-w * 0.32, -w * 0.4, w * 0.18, w * 0.28, 3)
    .fill(swatch.blue.fill)
    .stroke({ width: 3, color: swatch.blue.line })
    .roundRect(-w * 0.1, -w * 0.46, w * 0.18, w * 0.34, 3)
    .fill(swatch.green.fill)
    .stroke({ width: 3, color: swatch.green.line });
  return new Container().addChild(g);
}

/** A star badge, `r` radius, filled when `lit` and a dotted-looking pale outline when not. Drawing only. */
export function starArt(r: number, lit: boolean): Graphics {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  const g = new Graphics().poly(pts);
  if (lit) g.fill(swatch.yellow.fill).stroke({ width: 4, color: swatch.yellow.line, join: 'round' });
  else g.stroke({ width: 3, color: swatch.teal.line, join: 'round' });
  g.alpha = lit ? 1 : 0.45;
  return g;
}

/** A diagonal "not right beside" bar over a picture of `size`, used in the drummer's need. */
function notBeside(size: number): Graphics {
  return new Graphics()
    .moveTo(-size * 0.5, -size * 0.5)
    .lineTo(size * 0.5, size * 0.5)
    .stroke({ width: 7, color: swatch.red.line, cap: 'round' });
}

/**
 * One friend's request card, `w` × `h` centred on (0, 0): the friend on the left, then a *need* row (solid) and a *wish* row
 * (a dotted-star picture). The need ticks and the wish star are returned so the round can switch them on and off.
 */
export function residentCardArt(
  role: 'drawer' | 'drummer',
  friend: Friend,
  w: number,
  h: number,
  tint: number,
): { root: Container; needTick: Container; wishStar: Container } {
  const root = new Container();
  root.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 30)
      .fill(cream)
      .stroke({ width: 5, color: swatch.teal.line }),
  );
  const f = friendArt(friend, h * 0.46);
  f.position.set(-w / 2 + 38, h * 0.2);
  const rowH = h / 2;
  const s = rowH * 0.62;
  const x0 = -w / 2 + 84;
  const needY = -h / 4 - 2,
    wishY = h / 4 + 2;
  const main = role === 'drawer' ? easelArt(s, tint) : drumsArt(s);
  main.position.set(x0 + 22, needY);
  const need = new Container();
  need.addChild(main);
  if (role === 'drawer') {
    const win = windowArt(s * 1.1, s * 0.8);
    win.position.set(x0 + 130, needY);
    const a = arrow(s * 0.7);
    a.position.set(x0 + 76, needY);
    need.addChild(a, win);
  } else {
    const other = easelArt(s * 0.8, tint);
    other.position.set(x0 + 130, needY);
    const bar = notBeside(s * 0.9);
    bar.position.set(x0 + 76, needY);
    need.addChild(other, bar);
  }
  // The wish row: a dotted star badge then a small picture of the wished place.
  const wishPic = new Container();
  const star = starArt(14, false);
  star.position.set(x0 + 10, wishY);
  const place = role === 'drawer' ? shelfArt(s * 1.1) : doorArt(s * 0.55, s * 0.9);
  place.position.set(x0 + 130, wishY + (role === 'drawer' ? s * 0.25 : 0));
  const piece = role === 'drawer' ? easelArt(s * 0.7, tint) : drumsArt(s * 0.7);
  piece.position.set(x0 + 62, wishY);
  const dots = new Graphics();
  for (let i = 0; i < 4; i++) dots.circle(x0 + 88 + i * 8 - 8, wishY, 2.5).fill(swatch.teal.line);
  wishPic.addChild(piece, dots, place);
  const needTick = tickArt();
  needTick.scale.set(0.6);
  needTick.position.set(w / 2 - 28, needY);
  needTick.visible = false;
  const wishStar = new Container();
  wishStar.addChild(starArt(22, true));
  wishStar.position.set(w / 2 - 28, wishY);
  wishStar.visible = false;
  root.addChild(f, need, wishPic, star, needTick, wishStar);
  return { root, needTick, wishStar };
}

// ---- Level 4, three residents ----

/** A reading armchair with an open book on the seat, `size` wide, centred on (0, 0). */
export function chairArt(size: number, tint = 0): Container {
  const c = swatch[TINT_NAMES[(tint + 1) % TINT_NAMES.length]];
  const s = size;
  const g = new Graphics()
    .roundRect(-s * 0.36, -s * 0.44, s * 0.72, s * 0.5, s * 0.14)
    .fill(c.fill)
    .stroke({ width: 5, color: c.line })
    .roundRect(-s * 0.46, -s * 0.1, s * 0.2, s * 0.46, s * 0.08)
    .fill(c.fill)
    .stroke({ width: 5, color: c.line })
    .roundRect(s * 0.26, -s * 0.1, s * 0.2, s * 0.46, s * 0.08)
    .fill(c.fill)
    .stroke({ width: 5, color: c.line })
    .roundRect(-s * 0.28, s * 0.02, s * 0.56, s * 0.3, s * 0.08)
    .fill(c.light)
    .stroke({ width: 4, color: c.line })
    // The open book on the seat.
    .poly([
      -s * 0.18,
      s * 0.06,
      0,
      s * 0.12,
      s * 0.18,
      s * 0.06,
      s * 0.18,
      s * 0.22,
      0,
      s * 0.27,
      -s * 0.18,
      s * 0.22,
    ])
    .fill(0xffffff)
    .stroke({ width: 3, color: ink })
    .moveTo(0, s * 0.12)
    .lineTo(0, s * 0.27)
    .stroke({ width: 3, color: ink });
  return new Container().addChild(g);
}

/** A standing lamp with a warm shade, `h` tall, feet on (0, h/2). */
export function lampArt(h: number): Container {
  const g = new Graphics()
    .moveTo(0, -h * 0.2)
    .lineTo(0, h * 0.45)
    .stroke({ width: 5, color: wood.line, cap: 'round' })
    .ellipse(0, h * 0.46, h * 0.16, h * 0.05)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line })
    .poly([-h * 0.2, -h * 0.18, h * 0.2, -h * 0.18, h * 0.12, -h * 0.48, -h * 0.12, -h * 0.48])
    .fill(swatch.yellow.fill)
    .stroke({ width: 4, color: swatch.yellow.line, join: 'round' });
  return new Container().addChild(g);
}

/** A music poster on the wall: a frame with two notes, `w` wide. */
export function posterArt(w: number): Container {
  const h = w * 1.25;
  const g = new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 6)
    .fill(swatch.purple.light)
    .stroke({ width: 5, color: swatch.purple.line })
    .circle(-w * 0.14, h * 0.18, w * 0.12)
    .fill(ink)
    .circle(w * 0.18, h * 0.1, w * 0.12)
    .fill(ink)
    .moveTo(-w * 0.03, h * 0.18)
    .lineTo(-w * 0.03, -h * 0.28)
    .lineTo(w * 0.29, -h * 0.34)
    .lineTo(w * 0.29, h * 0.1)
    .stroke({ width: 4, color: ink });
  return new Container().addChild(g);
}

export const piece4Art = (piece: Piece4, size: number, tint = 0): Container =>
  piece === 'drawing' ? easelArt(size, tint) : piece === 'drums' ? drumsArt(size) : chairArt(size, tint);

/** Level 4's 3 × 3 floor. */
export function floor4Art(cell: number): Graphics {
  const w = cell * 3;
  const g = new Graphics()
    .roundRect(-w / 2, -w / 2, w, w, 16)
    .fill(wood.light)
    .stroke({ width: 6, color: wood.line });
  for (let i = 0; i < 9; i++) {
    const x = -w / 2 + (i % 3) * cell,
      y = -w / 2 + Math.floor(i / 3) * cell;
    g.roundRect(x + 6, y + 6, cell - 12, cell - 12, 12).fill((i + Math.floor(i / 3)) % 2 ? grass : cream);
  }
  return g;
}

/** The middle of the window: a window with a dot in its middle pane, for the drawer's wish. */
function windowMiddle(s: number): Container {
  const c = new Container();
  c.addChild(windowArt(s * 1.1, s * 0.8), new Graphics().circle(0, 0, s * 0.12).fill(swatch.red.fill));
  return c;
}

/**
 * One level-4 friend's card, `w` × `h` centred on (0, 0), narrow enough for three in a row: the friend on the left, the
 * need row (piece, arrow or bar, place) and the wish row (a dotted star, the piece, dots, the wished place). The need tick
 * and the wish star are returned so the round can switch them.
 */
export function resident4CardArt(
  piece: Piece4,
  friend: Friend,
  w: number,
  h: number,
  tint: number,
  second: 'wish' | Extra6 | null = 'wish',
): { root: Container; needTick: Container; wishStar: Container } {
  const root = new Container();
  root.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 26)
      .fill(cream)
      .stroke({ width: 5, color: swatch.teal.line }),
  );
  const f = friendArt(friend, h * 0.34);
  f.position.set(-w / 2 + 30, h * 0.14);
  const s = h * 0.3;
  const x0 = -w / 2 + 66;
  const needY = -h / 4,
    wishY = h / 4;
  const own = () => piece4Art(piece, s, tint);
  const main = own();
  main.position.set(x0 + 12, needY);
  const need = new Container().addChild(main);
  if (piece === 'drawing') {
    const a = arrow(s * 0.7);
    a.position.set(x0 + 50, needY);
    const win = windowArt(s * 1.1, s * 0.8);
    win.position.set(x0 + 96, needY);
    need.addChild(a, win);
  } else {
    // Not right beside: the drums keep off the easel, the chair keeps off the drums.
    const other = piece === 'drums' ? easelArt(s * 0.8, tint) : drumsArt(s * 0.8);
    other.position.set(x0 + 92, needY);
    const bar = notBeside(s * 0.8);
    bar.position.set(x0 + 52, needY);
    need.addChild(other, bar);
  }
  const wishPic = new Container();
  const star = starArt(12, false);
  star.position.set(x0 - 2, wishY);
  star.visible = second === 'wish';
  if (second === 'wish') {
    const small = piece4Art(piece, s * 0.7, tint);
    small.position.set(x0 + 30, wishY);
    const dots = new Graphics();
    for (let i = 0; i < 3; i++) dots.circle(x0 + 54 + i * 8, wishY, 2.5).fill(swatch.teal.line);
    const place =
      piece === 'drawing' ? windowMiddle(s) : piece === 'drums' ? posterArt(s * 0.6) : lampArt(s * 1.1);
    place.position.set(x0 + 98, wishY);
    wishPic.addChild(small, dots, place);
  } else if (second) wishPic.addChild(extra6Row(second, piece, s, tint, x0, wishY));
  const needTick = tickArt();
  needTick.scale.set(0.5);
  needTick.position.set(w / 2 - 20, needY);
  needTick.visible = false;
  const wishStar = new Container().addChild(starArt(18, true));
  wishStar.position.set(w / 2 - 20, wishY);
  wishStar.visible = false;
  root.addChild(f, need, wishPic, star, needTick, wishStar);
  return { root, needTick, wishStar };
}

// ---- Level 5, Guess or ask ----

/** Solid speech-bubble + checkmark icon for the Real need button, about 56 units across. */
export function needIconArt(): Container {
  const g = new Graphics()
    .roundRect(-24, -20, 48, 34, 12)
    .fill(0xffffff)
    .poly([-12, 12, -20, 24, -2, 12])
    .fill(0xffffff)
    .moveTo(-11, -3)
    .lineTo(-3, 5)
    .lineTo(13, -11)
    .stroke({ width: 6, color: swatch.green.line, cap: 'round', join: 'round' });
  const c = new Container();
  c.addChild(g);
  return c;
}

/** Thought-cloud with `?` icon for the Ask first button, about 56 units across. */
export function askIconArt(): Container {
  const g = new Graphics()
    .circle(-11, -4, 12)
    .circle(0, -10, 14)
    .circle(12, -4, 12)
    .roundRect(-18, -5, 36, 18, 9)
    .fill(0xffffff)
    .circle(-14, 18, 4.5)
    .fill(0xffffff)
    .circle(-21, 24, 3)
    .fill(0xffffff)
    .arc(0, -7, 7, Math.PI, Math.PI * 2.25)
    .lineTo(0, 1)
    .stroke({ width: 4.5, color: swatch.orange.line, cap: 'round' })
    .circle(0, 8, 2.8)
    .fill(swatch.orange.line);
  const c = new Container();
  c.addChild(g);
  return c;
}

/** A dotted/dashed rounded card outline `w` × `h` centred on (0, 0) for unconfirmed guess cards. */
function dottedCardBorder(w: number, h: number): Graphics {
  const g = new Graphics().roundRect(-w / 2, -h / 2, w, h, 26).fill(swatch.orange.light);
  const rx = w / 2,
    ry = h / 2,
    dash = 10,
    gap = 8;
  const seg = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    for (let t = 0; t < len; t += dash + gap) {
      const t1 = Math.min(len, t + dash);
      g.moveTo(x0 + ((x1 - x0) * t) / len, y0 + ((y1 - y0) * t) / len).lineTo(
        x0 + ((x1 - x0) * t1) / len,
        y0 + ((y1 - y0) * t1) / len,
      );
    }
  };
  const r = 22;
  seg(-rx + r, -ry, rx - r, -ry);
  seg(rx, -ry + r, rx, ry - r);
  seg(rx - r, ry, -rx + r, ry);
  seg(-rx, ry - r, -rx, -ry + r);
  return g.stroke({ width: 5, color: swatch.orange.line, cap: 'round' });
}

/** Small `?` badge for an unresolved assumption card header. */
function questionBadge(): Graphics {
  return new Graphics()
    .circle(0, 0, 13)
    .fill(swatch.orange.fill)
    .stroke({ width: 3, color: swatch.orange.line })
    .arc(0, -2, 5, Math.PI, Math.PI * 2.25)
    .lineTo(0, 3)
    .stroke({ width: 3, color: 0xffffff, cap: 'round' })
    .circle(0, 8, 1.8)
    .fill(0xffffff);
}

/** Small solid confirmation seal on the card header, distinct from Phase 2's room-rule green tick. */
function confirmSealArt(): Graphics {
  return new Graphics()
    .circle(0, 0, 12)
    .fill(swatch.blue.fill)
    .stroke({ width: 3, color: swatch.blue.line })
    .moveTo(-5, 0)
    .lineTo(-1, 4)
    .lineTo(6, -4)
    .stroke({ width: 3.5, color: 0xffffff, cap: 'round', join: 'round' });
}

/**
 * One level-5 statement card, `w` × `h` centred on (0, 0). An assumption starts with a dotted border, `?` badge, the
 * guesser's mini-portrait and the guessed restriction; calling `showConfirmed()` flips it to the solid confirmed card
 * with the resident's portrait and true need (no wish row).
 */
export function resident5CardArt(
  piece: Piece4,
  resident: Friend,
  guesser: Friend,
  isGuess: boolean,
  w: number,
  h: number,
  tint: number,
): {
  root: Container;
  selectOutline: Graphics;
  seal: Container;
  needTick: Container;
  showConfirmed: () => void;
} {
  const root = new Container();
  const s = h * 0.34;
  const x0 = -w / 2 + 68;
  const rowY = 2;

  const guessView = new Container();
  if (isGuess) {
    guessView.addChild(dottedCardBorder(w, h));
    const gf = friendArt(guesser, h * 0.3);
    gf.position.set(-w / 2 + 30, h * 0.14);
    const badge = questionBadge();
    badge.position.set(w / 2 - 22, -h / 2 + 20);
    const main = piece4Art(piece, s, tint);
    main.position.set(x0 + 12, rowY);
    guessView.addChild(gf, badge, main);
    if (piece === 'drawing') {
      const bar = notBeside(s * 0.72);
      bar.position.set(x0 + 52, rowY);
      const win = windowMiddle(s);
      win.position.set(x0 + 98, rowY);
      guessView.addChild(bar, win);
    } else if (piece === 'drums') {
      const a = arrow(s * 0.65);
      a.position.set(x0 + 52, rowY);
      const door = doorArt(s * 0.58, s * 0.92);
      door.position.set(x0 + 98, rowY);
      guessView.addChild(a, door);
    } else {
      const bar = notBeside(s * 0.72);
      bar.position.set(x0 + 52, rowY);
      const win = windowArt(s * 1.1, s * 0.8);
      win.position.set(x0 + 98, rowY);
      guessView.addChild(bar, win);
    }
  }
  guessView.visible = isGuess;

  const realView = new Container();
  realView.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 26)
      .fill(cream)
      .stroke({ width: 5, color: swatch.teal.line }),
  );
  const rf = friendArt(resident, h * 0.34);
  rf.position.set(-w / 2 + 30, h * 0.14);
  const realMain = piece4Art(piece, s, tint);
  realMain.position.set(x0 + 12, rowY);
  realView.addChild(rf, realMain);
  if (piece === 'drawing') {
    const a = arrow(s * 0.65);
    a.position.set(x0 + 52, rowY);
    const win = windowArt(s * 1.1, s * 0.8);
    win.position.set(x0 + 98, rowY);
    realView.addChild(a, win);
  } else {
    const other = piece === 'drums' ? easelArt(s * 0.8, tint) : drumsArt(s * 0.8);
    other.position.set(x0 + 94, rowY);
    const bar = notBeside(s * 0.78);
    bar.position.set(x0 + 52, rowY);
    realView.addChild(bar, other);
  }
  realView.visible = !isGuess;

  const selectOutline = new Graphics()
    .roundRect(-w / 2 - 5, -h / 2 - 5, w + 10, h + 10, 30)
    .stroke({ width: 6, color: swatch.yellow.line });
  selectOutline.visible = false;

  const seal = new Container().addChild(confirmSealArt());
  seal.position.set(w / 2 - 22, -h / 2 + 20);
  seal.visible = false;

  const needTick = tickArt();
  needTick.scale.set(0.5);
  needTick.position.set(w / 2 - 22, h / 2 - 24);
  needTick.visible = false;

  root.addChild(guessView, realView, selectOutline, seal, needTick);
  return {
    root,
    selectOutline,
    seal,
    needTick,
    showConfirmed: () => {
      guessView.visible = false;
      realView.visible = true;
    },
  };
}

// ---- Level 6, Will it all fit? ----

/**
 * A level-6 extra need, drawn as a second solid row: a plus, the piece, an arrow and the place (a window, or the window
 * with its middle marked), or for `veryQuiet` the chair and the drums with a crossed ring between them (not even corner
 * to corner).
 */
function extra6Row(e: Extra6, piece: Piece4, s: number, tint: number, x0: number, y: number): Container {
  const c = new Container();
  const plus = new Graphics()
    .moveTo(-8, 0)
    .lineTo(8, 0)
    .moveTo(0, -8)
    .lineTo(0, 8)
    .stroke({ width: 5, color: swatch.teal.line, cap: 'round' });
  plus.position.set(x0 - 4, y);
  c.addChild(plus);
  if (e === 'veryQuiet') {
    const chair = chairArt(s * 0.7, tint);
    chair.position.set(x0 + 26, y);
    const ring = new Graphics()
      .circle(0, 0, s * 0.32)
      .stroke({ width: 4, color: swatch.teal.line })
      .moveTo(-s * 0.32, -s * 0.32)
      .lineTo(s * 0.32, s * 0.32)
      .stroke({ width: 6, color: swatch.red.line, cap: 'round' });
    ring.position.set(x0 + 62, y);
    const drums = drumsArt(s * 0.62);
    drums.position.set(x0 + 98, y);
    c.addChild(chair, ring, drums);
    return c;
  }
  const small = piece4Art(piece, s * 0.7, tint);
  small.position.set(x0 + 26, y);
  const a = arrow(s * 0.55);
  a.position.set(x0 + 58, y);
  const place = e.endsWith('Middle') ? windowMiddle(s * 0.9) : windowArt(s, s * 0.72);
  place.position.set(x0 + 98, y);
  c.addChild(small, a, place);
  return c;
}

/** The Won't fit button's picture: a room outline with a fourth chair crossed out, about 56 units across. */
export function wontFitIconArt(): Container {
  const g = new Graphics()
    .roundRect(-24, -20, 34, 40, 6)
    .stroke({ width: 5, color: 0xffffff })
    .rect(-18, -12, 9, 9)
    .rect(-3, -12, 9, 9)
    .rect(-18, 4, 9, 9)
    .fill(0xffffff)
    .rect(14, 2, 12, 12)
    .fill(0xffffff)
    .moveTo(10, -4)
    .lineTo(30, 20)
    .moveTo(30, -4)
    .lineTo(10, 20)
    .stroke({ width: 5, color: swatch.red.line, cap: 'round' });
  return new Container().addChild(g);
}

/** The Porch button's picture: a little roofed step. */
export function porchIconArt(): Container {
  const g = new Graphics()
    .poly([-26, -6, 0, -24, 26, -6])
    .fill(0xffffff)
    .rect(-20, -6, 4, 22)
    .rect(16, -6, 4, 22)
    .fill(0xffffff)
    .roundRect(-26, 14, 52, 10, 3)
    .fill(0xffffff);
  return new Container().addChild(g);
}

/** The Later button's picture: a crescent moon over a little room. */
export function laterIconArt(): Container {
  const g = new Graphics()
    .circle(-6, -10, 13)
    .fill(0xffffff)
    .circle(0, -15, 11)
    .fill(swatch.blue.fill)
    .roundRect(-6, 4, 30, 20, 4)
    .stroke({ width: 5, color: 0xffffff })
    .poly([-10, 6, 9, -8, 28, 6])
    .fill(0xffffff);
  return new Container().addChild(g);
}

/** The porch outside the floor's right wall: a roofed step, `w` wide, a drawing only (never a drop target). */
export function porchArt(w: number): Container {
  const h = w * 0.5;
  const g = new Graphics()
    .roundRect(-w / 2, h / 2 - 12, w, 14, 4)
    .fill(wood.fill)
    .stroke({ width: 3, color: wood.line })
    .rect(-w / 2 + 6, -h / 2 + 8, 6, h - 16)
    .rect(w / 2 - 12, -h / 2 + 8, 6, h - 16)
    .fill(wood.line)
    .poly([-w / 2 - 6, -h / 2 + 10, 0, -h / 2 - 8, w / 2 + 6, -h / 2 + 10])
    .fill(swatch.red.fill)
    .stroke({ width: 3, color: swatch.red.line });
  return new Container().addChild(g);
}
