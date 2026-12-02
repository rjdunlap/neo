import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../palette';
import {
  block,
  boat,
  deep,
  dim,
  drum,
  lantern,
  lit,
  onTop,
  PlaceIcon,
  post,
  stone,
  text,
  tuft,
  water,
} from './kit';

/**
 * Counting Cove's and Bubble Beach's games drawn as things on the shore ("Next door", the picture redraw of 2026-12-02):
 * a pie on a little table, block towers, a 3 drawn in the sand, pinwheels in a sand mound, a bottle washed up. Feet on
 * y = 0, about 170 across, like the lake's.
 */

const sand = 0xf2d79a;

/** A patch of sand on the ground, its middle at (cx, cy). */
function sandPatch(g: Graphics, cx: number, cy: number, rx: number, ry: number) {
  g.ellipse(cx, cy + 3, rx, ry).fill(dim(sand, 0.08));
  g.ellipse(cx, cy, rx, ry).fill(sand);
}

/** Pet Kitchen: a little table with a pie on it, cut into four equal shares. */
function pieTable(): PlaceIcon {
  const g = new Graphics();
  for (const x of [-60, 46]) g.rect(x, -54, 12, 54).fill(wood.line);
  block(g, -76, -48, 140, 14, 50, wood.fill);
  const mid = onTop(-76, -48, 140, 14, 50, 0.5, 0.5);
  g.ellipse(mid.x, mid.y + 2, 56, 20).fill(cream);
  g.ellipse(mid.x, mid.y - 4, 44, 15).fill(swatch.orange.line);
  g.ellipse(mid.x, mid.y - 8, 40, 13).fill(swatch.orange.light);
  g.moveTo(mid.x - 40, mid.y - 8)
    .lineTo(mid.x + 40, mid.y - 8)
    .moveTo(mid.x - 10, mid.y - 21)
    .lineTo(mid.x + 10, mid.y + 5)
    .stroke({ width: 3, color: swatch.orange.line });
  g.circle(mid.x - 18, mid.y - 13, 3.5)
    .fill(swatch.red.fill)
    .circle(mid.x + 18, mid.y - 4, 3.5)
    .fill(swatch.red.fill);
  tuft(g, -84, 2, 0.9);
  tuft(g, 80, 2, 0.9);
  return new PlaceIcon(g);
}

/** Picture Graph: three towers of toy blocks on a plank, each a different height. */
function blockTowers(): PlaceIcon {
  const g = new Graphics();
  block(g, -84, 0, 150, 10, 34, wood.fill);
  const cols: [number, number, number][] = [
    [-74, 3, swatch.orange.fill],
    [-24, 5, swatch.teal.fill],
    [26, 2, swatch.pink.fill],
  ];
  for (const [x, n, c] of cols)
    for (let k = 0; k < n; k++) block(g, x, -12 - k * 24, 36, 22, 18, k % 2 ? lit(c, 0.12) : c);
  tuft(g, -88, 2, 0.9);
  tuft(g, 88, 2, 0.9);
  return new PlaceIcon(g);
}

/** Number Trails: a 3 drawn in the wet sand with a stick, which lies beside it. */
function sandNumber(): PlaceIcon {
  const g = new Graphics();
  sandPatch(g, 0, -34, 86, 34);
  // The 3, squashed as if lying on the ground: two bumps opening to the left.
  const pts: number[] = [];
  for (let t = 0; t <= 1.001; t += 0.05) {
    const a = -Math.PI * 0.75 + t * Math.PI * 1.25;
    pts.push(-6 + Math.cos(a) * 26, -48 + Math.sin(a) * 9);
  }
  for (let t = 0; t <= 1.001; t += 0.05) {
    const a = -Math.PI / 2 + t * Math.PI * 1.25;
    pts.push(-6 + Math.cos(a) * 30, -30 + Math.sin(a) * 11);
  }
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.stroke({ width: 9, color: swatch.purple.fill, cap: 'round', join: 'round' });
  g.moveTo(40, -14).lineTo(82, -46).stroke({ width: 6, color: wood.line, cap: 'round' });
  g.ellipse(-62, -24, 9, 4).fill(dim(sand, 0.15)).ellipse(-50, -14, 9, 4).fill(dim(sand, 0.15));
  g.circle(60, -24, 6).fill(swatch.pink.light);
  return new PlaceIcon(g);
}

/** Bubble Beach and the cove: a pinwheel on its stick, turning on its own piece. */
function pinwheel(color: number, r = 22): Container {
  const g = new Graphics();
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    g.poly([0, 0, c * r - s * r * 0.2, s * r + c * r * 0.2, c * r * 0.4 - s * r, s * r * 0.4 + c * r]).fill(
      k % 2 ? color : lit(color, 0.35),
    );
  }
  g.circle(0, 0, 3.5).fill(cream);
  const c = new Container();
  c.addChild(g);
  return c;
}

/** Peg Garden: a mound of sand with pinwheels stuck in it. */
function pinwheelMound(): PlaceIcon {
  const g = new Graphics();
  g.ellipse(0, -12, 84, 22).fill(dim(sand, 0.08));
  g.ellipse(0, -26, 72, 28).fill(sand);
  const c = new Container();
  c.addChild(g);
  const spots: [number, number, number][] = [
    [-50, -16, swatch.orange.fill],
    [-16, -36, swatch.purple.fill],
    [20, -22, swatch.teal.fill],
    [52, -36, swatch.pink.fill],
  ];
  const sticks = new Graphics();
  c.addChild(sticks);
  const wheels = spots.map(([x, y, col]) => {
    sticks.rect(x - 1, y - 58, 2, 58).fill(wood.line);
    const p = pinwheel(col);
    p.position.set(x, y - 58);
    c.addChild(p);
    return p;
  });
  return new PlaceIcon(c, wheels, 0.5);
}

/** Bounce Back: two beach paddles stuck in the sand and a ball between them. */
function paddles(): PlaceIcon {
  const g = new Graphics();
  g.ellipse(0, -6, 88, 14).fill(sand);
  const paddle = (x: number, tilt: number, c: number) => {
    const p = new Graphics();
    p.rect(-4, -40, 8, 40).fill(wood.line);
    p.roundRect(-24, -104, 48, 68, 22).fill(c);
    p.roundRect(-16, -96, 20, 50, 10).fill(lit(c, 0.25));
    p.position.set(x, -4);
    p.rotation = tilt;
    return p;
  };
  const ball = new Graphics().circle(0, -46, 16).fill(swatch.yellow.fill).circle(-5, -51, 5).fill(cream);
  const c = new Container();
  c.addChild(g, paddle(-56, -0.15, swatch.pink.fill), paddle(56, 0.15, swatch.blue.fill), ball);
  return new PlaceIcon(c, [ball], 0.1);
}

/** Bumper Garden: three round flower bumpers on the sand, and a ladybird on her way between them. */
function bumpers(): PlaceIcon {
  const g = new Graphics();
  g.ellipse(0, -30, 88, 32).fill(sand);
  const flower = (x: number, y: number, c: number) => {
    drum(g, x, y, 22, 22, swatch.green.fill, swatch.green.light);
    const top = y - 22 * 0.34 - 22;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      g.ellipse(x + Math.cos(a) * 12, top + Math.sin(a) * 5, 9, 5).fill(c);
    }
    g.ellipse(x, top, 7, 4).fill(swatch.yellow.fill);
  };
  flower(-48, -36, swatch.purple.fill);
  flower(44, -42, swatch.pink.fill);
  flower(-2, -4, swatch.orange.fill);
  // The ladybird.
  g.ellipse(48, -6, 13, 9).fill(swatch.red.fill);
  g.circle(60, -8, 5).fill(ink);
  g.circle(44, -9, 2.5).fill(ink).circle(50, -3, 2.5).fill(ink);
  return new PlaceIcon(g);
}

/** Sink or Float: a glass tank on the sand, a boat floating on top and a stone sitting on the bottom. */
function floatTank(): PlaceIcon {
  const g = new Graphics();
  const [x, w, h, d] = [-74, 132, 100, 40];
  block(g, x, 0, w, h, d, 0xd8eef8);
  g.rect(x + 4, -h + 24, w - 8, h - 28).fill(water);
  g.rect(x + 4, -h + 24, w - 8, 6).fill(lit(water, 0.3));
  g.ellipse(x + 92, -14, 18, 11).fill(stone);
  g.ellipse(x + 30, -10, 8, 4).fill(dim(water, 0.15));
  g.rect(x + 14, -60, 4, 36).fill(swatch.green.fill);
  const c = new Container();
  c.addChild(g);
  const b = boat();
  b.position.set(x + 46, -h + 26);
  c.addChild(b);
  tuft(g, -84, 2, 0.9);
  return new PlaceIcon(c, [b], 0.07);
}

/** Tide Line: the edge of the sea on the sand, with a line of seaweed and shells left behind, a bucket and a starfish. */
function tideEdge(): PlaceIcon {
  const g = new Graphics();
  g.ellipse(0, -34, 90, 34).fill(sand);
  // The sea at the back, with a scalloped edge.
  const wave: number[] = [-86, -50];
  for (let x = -86; x <= 86; x += 4) wave.push(x, -48 - Math.sin(x / 9) * 3);
  wave.push(70, -66, -70, -66);
  g.poly(wave).fill(water);
  g.moveTo(-80, -32);
  for (let x = -80; x <= 80; x += 6) g.lineTo(x, -32 + Math.sin(x / 11) * 3);
  g.stroke({ width: 4, color: swatch.green.line });
  g.circle(-40, -30, 6).fill(swatch.pink.light).circle(24, -32, 5).fill(cream);
  // A bucket.
  g.poly([16, -48, 56, -48, 52, -6, 20, -6]).fill(swatch.red.fill);
  g.ellipse(36, -48, 20, 6).fill(swatch.red.line);
  g.moveTo(16, -46).quadraticCurveTo(36, -74, 56, -46).stroke({ width: 3, color: ink });
  // A starfish.
  const star: number[] = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 ? 5 : 13;
    star.push(-46 + Math.cos(a) * r, -10 + Math.sin(a) * r * 0.6);
  }
  g.poly(star).fill(swatch.orange.fill);
  return new PlaceIcon(g);
}

/** Drift Cards: a bottle washed up on the sand with a note rolled inside and a numbered tag on its neck. */
function bottle(): PlaceIcon {
  const g = new Graphics();
  g.ellipse(0, -14, 88, 18).fill(sand);
  g.moveTo(-88, -18)
    .quadraticCurveTo(-40, -30, 0, -22)
    .quadraticCurveTo(40, -14, 88, -24)
    .stroke({ width: 5, color: water });
  // The bottle lying on its side.
  g.roundRect(-64, -58, 96, 44, 22).fill(0xbfe6d8);
  g.rect(28, -46, 30, 20).fill(0xbfe6d8);
  g.rect(56, -48, 10, 24).fill(wood.fill);
  g.roundRect(-48, -48, 60, 22, 6).fill(cream);
  g.rect(-40, -42, 40, 3).fill(swatch.blue.line).rect(-40, -35, 30, 3).fill(swatch.blue.line);
  g.roundRect(-50, -54, 70, 8, 4).fill(lit(0xbfe6d8, 0.4));
  // The tag, hanging from the neck.
  g.moveTo(44, -26).lineTo(46, -16).stroke({ width: 2, color: ink });
  g.roundRect(34, -18, 26, 22, 4).fill(wood.light);
  const c = new Container();
  c.addChild(g, text('1', 16, 47, -7));
  return new PlaceIcon(c);
}

/** Down We Go: a tall tank of sea getting darker toward the bottom, a lantern let down on its line to the middle. */
function seaColumn(): PlaceIcon {
  const g = new Graphics();
  const [x, w, d] = [-54, 96, 30];
  const bands = [lit(water, 0.25), water, deep, 0x3b78b8, 0x2b4f8a];
  const bh = 26;
  block(g, x, 0, w, bh * bands.length, d, bands[0]);
  bands.forEach((c, i) => g.rect(x, -bh * bands.length + i * bh, w, bh).fill(c));
  for (let i = 1; i < bands.length; i++)
    g.rect(x + w - 14, -bh * bands.length + i * bh - 1, 14, 3).fill(cream);
  post(g, x + w / 2, -bh * bands.length - 8, 26, 6);
  g.moveTo(x + w / 2, -bh * bands.length - 30)
    .lineTo(x + w / 2, -70)
    .stroke({ width: 2, color: cream });
  g.rect(x + 20, -16, 3, 14)
    .fill(swatch.green.fill)
    .rect(x + 28, -20, 3, 18)
    .fill(swatch.green.fill);
  const c = new Container();
  c.addChild(g);
  const l = lantern(12);
  l.position.set(x + w / 2, -70);
  c.addChild(l);
  tuft(g, -70, 2, 0.9);
  tuft(g, 74, 2, 0.9);
  return new PlaceIcon(c, [l], 0.05);
}

export const SHORE_PICTURES = {
  'pet-kitchen': pieTable,
  'picture-graph': blockTowers,
  'number-trails': sandNumber,
  'peg-garden': pinwheelMound,
  'bounce-back': paddles,
  'bumper-garden': bumpers,
  'sink-float': floatTank,
  'tide-line': tideEdge,
  'drift-cards': bottle,
  'down-we-go': seaColumn,
} as const;
