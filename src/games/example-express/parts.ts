/** Example Express's buttons and the drawings its rounds place on screen. Imported only by `game.ts`, so they
 * stay in the lazy chunk; `art.ts` holds the parcel, dock and rule art the hub emblem also uses. */
import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { onTap } from '../../engine/input';
import { finish } from '../../ui/buttons';
import { RULES, type Dock, type Example } from './logic';
import type { Box } from './layout';
import { dockArt, featureArt, parcelArt } from './art';

export function text(value: string, size = 23) {
  const t = new Text({
    text: value,
    style: {
      fontFamily: 'Nunito, sans-serif',
      fontSize: size,
      fontWeight: '800',
      fill: ink,
      align: 'center',
    },
  });
  t.anchor.set(0.5);
  t.eventMode = 'none';
  return t;
}
export function clear(c: Container) {
  for (const n of c.removeChildren()) n.destroy({ children: true });
}
export class Button extends Container {
  readonly face = new Container();
  readonly pic = new Container();
  readonly caption: Text;
  readonly ring = new Graphics();
  constructor(label: string, fn: () => void, w = 140, h = 100) {
    super();
    this.addChild(finish({ w, h, corner: 18 }, swatch.blue, cream), this.face, this.ring);
    this.caption = text(label, 21);
    this.caption.y = h / 2 - 22;
    this.face.addChild(this.pic, this.caption);
    this.pic.y = -15;
    this.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    onTap(this, () => {
      this.face.y = 4;
      fn();
    });
    this.ring.eventMode = 'none';
    this.face.eventMode = 'none';
  }
  outline(on: boolean) {
    this.ring.clear();
    if (on) {
      const r = this.hitArea as Rectangle;
      this.ring
        .roundRect(r.x + 3, r.y + 3, r.width - 6, r.height - 6, 16)
        .stroke({ color: swatch.orange.line, width: 6 });
    }
  }
}
/** Replaces a button's picture with its control icon. */
export function icon(b: Button, kind: string) {
  clear(b.pic);
  const g = new Graphics();
  const stroke = { color: ink, width: 4 };
  if (kind === 'test' || kind === 'send') g.poly([-20, -19, 22, 0, -20, 19]).fill(ink);
  else if (kind === 'stop') g.rect(-18, -18, 36, 36).fill(ink);
  else if (kind === 'check')
    g.rect(-27, -25, 54, 48).stroke(stroke).moveTo(-14, 0).lineTo(-3, 12).lineTo(20, -13).stroke(stroke);
  else if (kind === 'finish')
    g.moveTo(-26, 0).lineTo(-5, 20).lineTo(28, -20).stroke({ color: swatch.green.line, width: 7 });
  else if (kind === 'back' || kind === 'prev')
    g.moveTo(22, 0).lineTo(-22, 0).lineTo(-5, -18).moveTo(-22, 0).lineTo(-5, 18).stroke(stroke);
  else if (kind === 'next')
    g.moveTo(-22, 0).lineTo(22, 0).lineTo(5, -18).moveTo(22, 0).lineTo(5, 18).stroke(stroke);
  else if (kind === 'undo' || kind === 'reset')
    g.arc(0, 0, 25, 0.4, 5.1).lineTo(0, -24).moveTo(10, -23).lineTo(12, -7).stroke(stroke);
  else if (kind === 'remove')
    g.rect(-24, -6, 48, 24)
      .stroke(stroke)
      .moveTo(0, 5)
      .lineTo(0, -26)
      .lineTo(-10, -16)
      .moveTo(0, -26)
      .lineTo(10, -16)
      .stroke(stroke);
  else if (kind === 'help')
    g.circle(0, -14, 8)
      .fill(ink)
      .moveTo(0, -5)
      .lineTo(0, 20)
      .moveTo(-14, 5)
      .lineTo(0, 14)
      .lineTo(16, -2)
      .stroke(stroke);
  else if (kind === 'sound')
    g.poly([-25, -9, -12, -9, 0, -22, 0, 22, -12, 9, -25, 9])
      .fill(ink)
      .moveTo(10, -16)
      .quadraticCurveTo(30, 0, 10, 16)
      .stroke(stroke);
  else for (const x of [-23, 0, 23]) g.roundRect(x - 7, -17, 14, 34, 4).stroke(stroke);
  b.pic.addChild(g);
}
/** Levels 1–3 and 5's request: circles to the tree, squares to the house, written above two pictured pairs. */
export function addShapeRequest(into: Container, at: { x: number; y: number }) {
  const req = text('Request: circles to the tree • squares to the house', 25);
  req.position.set(at.x, at.y - 47);
  into.addChild(req);
  for (const [i, shape] of ['circle', 'square'].entries()) {
    const x = at.x + (i ? 140 : -140),
      s = featureArt('shape', shape, 18),
      d = dockArt(i ? 'house' : 'tree', 20);
    s.position.set(x - 45, at.y);
    d.position.set(x + 45, at.y);
    into.addChild(
      s,
      d,
      new Graphics()
        .moveTo(x - 15, at.y)
        .lineTo(x + 15, at.y)
        .stroke({ color: ink, width: 3 }),
    );
  }
}
/** Level 4's request: blue or circle to the tree, the rest to the house, with three pictured pairs. */
export function addRequest4(into: Container, at: { x: number; y: number }) {
  const req = text('Request: blue or circle → tree • rest → house', 24);
  req.position.set(at.x, at.y - 47);
  into.addChild(req);
  const reqPairs: readonly {
    color: 'blue' | 'yellow';
    shape: 'circle' | 'square';
    dock: Dock;
    dx: number;
  }[] = [
    { color: 'blue', shape: 'square', dock: 'tree', dx: -185 },
    { color: 'yellow', shape: 'circle', dock: 'tree', dx: 0 },
    { color: 'yellow', shape: 'square', dock: 'house', dx: 185 },
  ];
  for (const item of reqPairs) {
    const x = at.x + item.dx,
      col = swatch[item.color],
      g = new Graphics();
    if (item.shape === 'circle')
      g.circle(x - 42, at.y, 16)
        .fill(col.fill)
        .stroke({ color: col.line, width: 3 });
    else
      g.roundRect(x - 58, at.y - 16, 32, 32, 4)
        .fill(col.fill)
        .stroke({ color: col.line, width: 3 });
    g.moveTo(x - 16, at.y)
      .lineTo(x + 12, at.y)
      .stroke({ color: ink, width: 3 });
    const d = dockArt(item.dock, 19);
    d.position.set(x + 42, at.y);
    into.addChild(g, d);
  }
}
/** A lesson slot's example: the parcel, then its dock or a question mark while it has none. */
export function addExample(pic: Container, e: Example) {
  const p = parcelArt(e.id, 27);
  p.x = -23;
  pic.addChild(p);
  if (e.dock) {
    const d = dockArt(e.dock, 19);
    d.position.set(35, 8);
    pic.addChild(d);
  } else {
    const q = text('?', 29);
    q.x = 37;
    pic.addChild(q);
  }
}
/** Level 4's stand-in dock while a tray runs: ringed orange where the sorter sent the parcel, green where the
 * request wanted it. */
export function dockFrame4(box: Box, dock: Dock, ring: 'sent' | 'wanted' | null) {
  const frame = new Container();
  frame.position.set(box.x, box.y);
  frame.addChild(finish({ w: box.w, h: box.h, corner: 18 }, swatch.blue, cream));
  const d = dockArt(dock, 28);
  d.y = -13;
  const lbl = text(dock === 'tree' ? 'Tree dock' : 'House dock', 20);
  lbl.y = box.h / 2 - 22;
  frame.addChild(d, lbl);
  if (ring === 'sent') {
    frame.addChild(
      new Graphics()
        .roundRect(-box.w / 2 + 3, -box.h / 2 + 3, box.w - 6, box.h - 6, 16)
        .stroke({ color: swatch.orange.line, width: 6 }),
    );
  } else if (ring === 'wanted') {
    frame.addChild(
      new Graphics()
        .roundRect(-box.w / 2 + 3, -box.h / 2 + 3, box.w - 6, box.h - 6, 16)
        .stroke({ color: swatch.green.line, width: 4 }),
    );
  }
  frame.eventMode = 'none';
  return frame;
}
/** One of the chosen level 4 lesson's three training cards. */
export function lessonCard4(box: Box, e: Example & { dock: Dock }) {
  const card = new Container();
  card.position.set(box.x, box.y);
  card.addChild(finish({ w: box.w, h: box.h, corner: 16 }, swatch.blue, cream));
  const p = parcelArt(e.id, 26);
  p.position.set(-28, -10);
  const arrow = new Graphics().moveTo(-2, -10).lineTo(14, -10).stroke({ color: ink, width: 3 });
  const d = dockArt(e.dock, 19);
  d.position.set(36, -6);
  const lbl = text(e.dock === 'tree' ? 'Tree' : 'House', 19);
  lbl.y = box.h / 2 - 20;
  card.addChild(p, arrow, d, lbl);
  card.eventMode = 'none';
  return card;
}
/** A level 4 lesson button's picture: its three examples, small. */
export function addLessonMini(pic: Container, examples: readonly (Example & { dock: Dock })[]) {
  examples.forEach((e, j) => {
    const ox = (j - 1) * 52,
      p = parcelArt(e.id, 13),
      d = dockArt(e.dock, 8);
    p.position.set(ox - 8, -2);
    d.position.set(ox + 12, 5);
    pic.addChild(p, d);
  });
}
/** Level 5's sorter card picture: the rule's two features, each with a line to its dock. */
export function miniRule(rule: number) {
  const c = new Container(),
    [feature, first] = RULES[rule],
    other = RULES[rule ^ 1][1];
  for (const [i, value] of [first, other].entries()) {
    const x = i ? 58 : -58,
      f = featureArt(feature, value, 15),
      d = dockArt(i ? 'house' : 'tree', 15);
    f.x = x - 30;
    d.x = x + 28;
    c.addChild(
      f,
      d,
      new Graphics()
        .moveTo(x - 10, 0)
        .lineTo(x + 8, 0)
        .stroke({ color: ink, width: 3 }),
    );
  }
  c.eventMode = 'none';
  return c;
}
/** Level 5's mark under a sorter card for one labelled example: a green tick if the card fits it, else an orange
 * cross. */
export function fitMark(x: number, ok: boolean) {
  const g = new Graphics();
  if (ok)
    g.moveTo(x - 9, 24)
      .lineTo(x - 2, 31)
      .lineTo(x + 10, 17)
      .stroke({ color: swatch.green.line, width: 5 });
  else
    g.moveTo(x - 8, 17)
      .lineTo(x + 8, 33)
      .moveTo(x + 8, 17)
      .lineTo(x - 8, 33)
      .stroke({ color: swatch.orange.line, width: 5 });
  return g;
}
