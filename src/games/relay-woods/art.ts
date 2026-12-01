import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import type { PixelPictureCreation } from '../../content/creations';
import { label } from '../../ui/text';
import type { Piece } from './logic';
export function mosaic(p: PixelPictureCreation, size = 64): Container {
  const n = new Container(),
    g = new Graphics();
  g.roundRect(-size / 2 - 6, -size / 2 - 6, size + 12, size + 12, 8)
    .fill(0xffffff)
    .stroke({ width: 3, color: wood.line });
  const cell = size / 6;
  for (const c of p.pixels) {
    g.rect(-size / 2 + c.x * cell, -size / 2 + c.y * cell, cell, cell).fill(swatch[c.color].fill);
    if (c.color === 'white') g.stroke({ width: Math.max(1, cell * 0.05), color: 0xd8d8e2 });
  }
  n.addChild(g);
  n.eventMode = 'none';
  return n;
}
export function resetArt() {
  const n = new Container(),
    g = new Graphics();
  g.arc(0, -6, 22, 0.3, 5.7)
    .stroke({ width: 6, color: swatch.blue.line })
    .moveTo(23, -20)
    .lineTo(23, 0)
    .lineTo(6, -6)
    .stroke({ width: 6, color: swatch.blue.line });
  n.addChild(g);
  return n;
}
export function helpArt() {
  const n = new Container();
  n.addChild(
    new Graphics()
      .circle(0, -9, 19)
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: ink })
      .moveTo(-11, 17)
      .lineTo(11, 17)
      .stroke({ width: 6, color: ink }),
  );
  return n;
}
export function stump() {
  return new Graphics()
    .roundRect(-54, 17, 108, 42, 17)
    .fill(wood.fill)
    .stroke({ width: 4, color: wood.line })
    .ellipse(0, 18, 54, 18)
    .fill(cream)
    .stroke({ width: 4, color: wood.line });
}
/** A piece's cells drawn `cell` units each, centered on (0, 0). */
export function pieceCells(p: Piece, cell: number): Graphics {
  const g = new Graphics(),
    x0 = (-p.w * cell) / 2,
    y0 = (-p.h * cell) / 2;
  for (const c of p.cells) {
    g.rect(x0 + c.x * cell, y0 + c.y * cell, cell, cell).fill(swatch[c.color].fill);
    if (c.color === 'white') g.stroke({ width: Math.max(1, cell * 0.05), color: 0xd8d8e2 });
  }
  g.eventMode = 'none';
  return g;
}
/** A numbered piece card, `size` units square: the big number above the piece's own cells. */
export function pieceCard(p: Piece, size = 110): Container {
  const n = new Container();
  n.addChild(
    new Graphics()
      .roundRect(-size / 2, -size / 2, size, size, size * 0.14)
      .fill(0xffffff)
      .stroke({ width: 4, color: wood.line }),
  );
  // Below the number there is about half the card's height: a 3 × 3 quarter is limited by height, a strip by width.
  const cells = pieceCells(p, Math.min((size * 0.8) / p.w, (size * 0.48) / p.h));
  cells.y = size * 0.2;
  const num = label(String(p.n), size * 0.4);
  num.y = -size * 0.22;
  n.addChild(cells, num);
  return n;
}
/** One space of the frame, 300 × 100: its number while empty, the piece at full size once filled. */
export function frameSpace(n: number, piece: Piece | null): Container {
  const c = new Container();
  c.addChild(
    new Graphics()
      .rect(-150, -50, 300, 100)
      .fill(piece ? 0xffffff : cream)
      .stroke({ width: 4, color: wood.line }),
  );
  if (piece) c.addChild(pieceCells(piece, 50));
  else {
    const t = label(String(n), 46, wood.line);
    c.addChild(t);
  }
  c.eventMode = 'none';
  return c;
}
/** Level 6's pond between the two arms, where the bumped piece lands. Takes no input. */
export function pond(): Graphics {
  const g = new Graphics()
    .ellipse(0, 0, 62, 26)
    .fill(swatch.blue.fill)
    .stroke({ width: 4, color: swatch.blue.line })
    .ellipse(-18, -6, 16, 5)
    .fill(0xffffff);
  g.alpha = 0.9;
  g.eventMode = 'none';
  return g;
}
/** The friendly passing bird that bumps one piece at level 6: a small round body and two wing strokes. */
export function bird(): Graphics {
  const g = new Graphics()
    .circle(0, 0, 11)
    .fill(swatch.yellow.fill)
    .stroke({ width: 3, color: ink })
    .moveTo(-6, -4)
    .quadraticCurveTo(-20, -22, -30, -8)
    .moveTo(6, -4)
    .quadraticCurveTo(20, -22, 30, -8)
    .stroke({ width: 4, color: ink })
    .moveTo(10, 1)
    .lineTo(18, 3)
    .lineTo(10, 6)
    .fill(swatch.orange.fill);
  g.eventMode = 'none';
  return g;
}
/** The ring of droplets a splash leaves on the pond. */
export function splash(): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI + (i * Math.PI) / 5;
    g.circle(Math.cos(a) * 34, Math.sin(a) * 22 - 8, 6).fill(swatch.blue.line);
  }
  g.eventMode = 'none';
  return g;
}
/** Level 7's frame behind the hill, 210 units square: the quarters the receiver has, each in its own corner. */
export function quarterFrame(all: Piece[], have: ReadonlySet<number>): Container {
  const c = new Container();
  c.addChild(new Graphics().rect(-105, -105, 210, 210).fill(cream).stroke({ width: 4, color: wood.line }));
  for (const p of all) {
    if (!have.has(p.n)) continue;
    const g = pieceCells(p, 35);
    g.position.set(((p.n - 1) % 2) * 105 - 52.5, Math.floor((p.n - 1) / 2) * 105 - 52.5);
    c.addChild(g);
  }
  c.eventMode = 'none';
  return c;
}
/** Level 7's hill, a 330-wide dome 320 tall, hiding the receiver's frame. Takes no input. */
export function hill(): Graphics {
  const g = new Graphics()
    .moveTo(-165, 160)
    .lineTo(-165, 0)
    .bezierCurveTo(-165, -110, -90, -160, 0, -160)
    .bezierCurveTo(90, -160, 165, -110, 165, 0)
    .lineTo(165, 160)
    .closePath()
    .fill(swatch.green.fill)
    .stroke({ width: 4, color: swatch.green.line });
  for (const [x, y] of [
    [-80, -60],
    [40, -100],
    [90, 20],
    [-30, 60],
  ])
    g.moveTo(x - 10, y + 6)
      .lineTo(x - 4, y - 8)
      .moveTo(x, y + 6)
      .lineTo(x + 2, y - 12)
      .moveTo(x + 10, y + 6)
      .lineTo(x + 7, y - 8)
      .stroke({ width: 3, color: swatch.green.line });
  g.eventMode = 'none';
  return g;
}
/** The tick that comes back when a piece reaches the receiver at level 7: a green disc with a white check. */
export function tickMark(r = 20): Graphics {
  const g = new Graphics()
    .circle(0, 0, r)
    .fill(swatch.green.line)
    .stroke({ width: 3, color: 0xffffff })
    .moveTo(-r * 0.45, 0)
    .lineTo(-r * 0.1, r * 0.35)
    .lineTo(r * 0.5, -r * 0.35)
    .stroke({ width: r * 0.22, color: 0xffffff, cap: 'round', join: 'round' });
  g.eventMode = 'none';
  return g;
}
/** Level 8: a postcard, an open card that shows its picture to anyone carrying it. */
export function postcard(p: PixelPictureCreation, size = 110): Container {
  const n = new Container();
  n.addChild(
    new Graphics()
      .roundRect(-size / 2, -size * 0.38, size, size * 0.76, 10)
      .fill(0xffffff)
      .stroke({ width: 4, color: wood.line })
      .moveTo(size * 0.2, -size * 0.28)
      .lineTo(size * 0.2, size * 0.28)
      .stroke({ width: 2, color: 0xd8d8e2 })
      .rect(size * 0.28, -size * 0.3, size * 0.14, size * 0.16)
      .fill(swatch.red.light)
      .stroke({ width: 2, color: swatch.red.line }),
  );
  const m = mosaic(p, size * 0.42);
  m.x = -size * 0.17;
  n.addChild(m);
  n.eventMode = 'none';
  return n;
}
/** Levels 8–9: a closed envelope; with `lock`, a padlock of that colour snapped shut on its flap. */
export function envelope(size = 110, lock?: number): Container {
  const n = new Container(),
    w = size,
    h = size * 0.66;
  n.addChild(
    new Graphics()
      .roundRect(-w / 2, -h / 2, w, h, 8)
      .fill(swatch.yellow.light)
      .stroke({ width: 4, color: wood.line })
      .moveTo(-w / 2 + 4, -h / 2 + 4)
      .lineTo(0, h * 0.12)
      .lineTo(w / 2 - 4, -h / 2 + 4)
      .stroke({ width: 4, color: wood.line }),
  );
  if (lock !== undefined) {
    const l = padlock(lock, true, size * 0.4);
    l.y = h * 0.12;
    n.addChild(l);
  }
  n.eventMode = 'none';
  return n;
}
/** A padlock, `size` units tall: open (shackle lifted) or shut. */
export function padlock(color: number, shut = false, size = 80): Graphics {
  const s = size / 80,
    lift = shut ? 0 : 12 * s;
  const g = new Graphics()
    .moveTo(-16 * s, -6 * s)
    .lineTo(-16 * s, -22 * s - lift)
    .arc(0, -22 * s - lift, 16 * s, Math.PI, 0)
    .lineTo(16 * s, shut ? -6 * s : -18 * s - lift)
    .stroke({ width: 7 * s, color: 0x8a8a99, cap: 'round' })
    .roundRect(-26 * s, -8 * s, 52 * s, 44 * s, 8 * s)
    .fill(color)
    .stroke({ width: 3, color: ink })
    .circle(0, 10 * s, 6 * s)
    .fill(ink)
    .rect(-2 * s, 12 * s, 4 * s, 12 * s)
    .fill(ink);
  g.eventMode = 'none';
  return g;
}
/** Level 9: a key with a coloured bow, the one that opens the padlock of the same colour. */
export function key(color: number, size = 50): Graphics {
  const s = size / 50;
  const g = new Graphics()
    .moveTo(-6 * s, 0)
    .lineTo(24 * s, 0)
    .moveTo(16 * s, 0)
    .lineTo(16 * s, 9 * s)
    .moveTo(22 * s, 0)
    .lineTo(22 * s, 7 * s)
    .stroke({ width: 5 * s, color: 0x8a8a99, cap: 'round' })
    .circle(-14 * s, 0, 11 * s)
    .fill(color)
    .stroke({ width: 3, color: ink });
  g.eventMode = 'none';
  return g;
}
/** A carrier's thought bubble, 90 × 70, holding what the carrier could see; its tail points down at (0, 35). */
export function thought(inside: Container, below = true): Container {
  const n = new Container(),
    tail = below ? 1 : -1;
  n.addChild(
    new Graphics()
      .ellipse(0, 0, 45, 33)
      .fill(0xffffff)
      .stroke({ width: 3, color: wood.line })
      .circle(-14, tail * 42, 6)
      .fill(0xffffff)
      .stroke({ width: 2, color: wood.line }),
    inside,
  );
  n.eventMode = 'none';
  return n;
}
/** Level 10's paper rain cloud, about 150 × 80, centred on (0, 0). */
export function rainCloud(): Graphics {
  const fill = 0xdfe5ee,
    line = 0x8f9cb0;
  const g = new Graphics()
    .ellipse(0, 8, 70, 30)
    .circle(-32, -6, 28)
    .circle(8, -18, 34)
    .circle(42, -2, 24)
    .fill(fill)
    .ellipse(0, 8, 70, 30)
    .circle(-32, -6, 28)
    .circle(8, -18, 34)
    .circle(42, -2, 24)
    .stroke({ width: 4, color: line })
    .ellipse(0, 10, 62, 24)
    .fill(fill);
  g.eventMode = 'none';
  return g;
}
/** Level 10's rain: short blue strokes falling from the cloud, about 120 wide and `h` tall. */
export function rainDrops(h = 70): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 7; i++) {
    const x = -54 + i * 18,
      y = (i % 2) * 18;
    g.moveTo(x, y).lineTo(x - 5, y + Math.min(26, h));
  }
  g.stroke({ width: 5, color: swatch.blue.line, cap: 'round' });
  g.eventMode = 'none';
  return g;
}
/** Level 12's dotted line: where a new path may go, short dashes from `a` to `b`. */
export function dottedLine(g: Graphics, a: { x: number; y: number }, b: { x: number; y: number }) {
  const len = Math.hypot(b.x - a.x, b.y - a.y),
    ux = (b.x - a.x) / len,
    uy = (b.y - a.y) / len;
  // Start and stop clear of the stumps (radius 60), so the dashes read as a gap to fill.
  for (let d = 62; d < len - 62; d += 26) {
    const e = Math.min(d + 14, len - 62);
    g.moveTo(a.x + ux * d, a.y + uy * d).lineTo(a.x + ux * e, a.y + uy * e);
  }
  g.stroke({ width: 8, color: wood.line, cap: 'round' });
}
/**
 * Level 13's box with two hasps, `size` wide: a paper chest with a hasp on each side of its lid. `locks` are the colours
 * of the padlocks snapped shut on it, left hasp first; an empty hasp shows its open ring.
 */
export function lockbox(locks: readonly number[], size = 90): Container {
  const n = new Container(),
    s = size / 90;
  n.addChild(
    new Graphics()
      .roundRect(-45 * s, -24 * s, 90 * s, 50 * s, 8 * s)
      .fill(swatch.yellow.light)
      .stroke({ width: 4, color: wood.line })
      .moveTo(-45 * s, -6 * s)
      .lineTo(45 * s, -6 * s)
      .stroke({ width: 3, color: wood.line }),
  );
  for (const [k, x] of [-22, 22].entries()) {
    const hasp = new Graphics()
      .roundRect((x - 7) * s, -12 * s, 14 * s, 18 * s, 4 * s)
      .fill(0xb8b8c4)
      .stroke({ width: 2, color: ink });
    n.addChild(hasp);
    if (locks[k] !== undefined) {
      const l = padlock(locks[k], true, 34 * s);
      l.position.set(x * s, 6 * s);
      n.addChild(l);
    }
  }
  n.eventMode = 'none';
  return n;
}
