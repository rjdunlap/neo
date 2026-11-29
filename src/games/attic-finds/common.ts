import { Container, Graphics } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { objectOf, type ObjectId, type Pt, type Side } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

export const BRASS = { fill: 0xf2c14e, line: 0xb8862b };
export const GLASS = { fill: 0xbfe8d0, line: 0x4a9a6a };
/** How far the mover rises at the top of a bob, in object units. */
export const RISE: Record<ObjectId, number> = { 'bird-box': 85, 'fish-churn': 70 };
/** Where the mover rests. */
export const REST: Record<ObjectId, number> = { 'bird-box': -62, 'fish-churn': -5 };
export const TURN_TIME = 1.2;

/* Art -------------------------------------------------------------------------------------------- */

export function starPath(g: Graphics, x: number, y: number, r: number): Graphics {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  return g.poly(pts);
}

export function birdArt(): Container {
  const g = new Graphics()
    .ellipse(0, -28, 34, 26)
    .fill(swatch.blue.fill)
    .stroke({ width: 4, color: swatch.blue.line })
    .ellipse(-6, -26, 18, 12)
    .fill(swatch.blue.light)
    .circle(20, -60, 21)
    .fill(swatch.blue.fill)
    .stroke({ width: 4, color: swatch.blue.line })
    .poly([38, -64, 56, -58, 38, -52])
    .fill(swatch.orange.fill)
    .stroke({ width: 3, color: swatch.orange.line, join: 'round' })
    .circle(25, -64, 4)
    .fill(ink);
  const c = new Container();
  c.addChild(g);
  return c;
}

export function fishArt(): Container {
  const g = new Graphics()
    .poly([-40, 0, -66, -20, -66, 20])
    .fill(swatch.orange.fill)
    .stroke({ width: 4, color: swatch.orange.line, join: 'round' })
    .ellipse(0, 0, 46, 26)
    .fill(swatch.orange.fill)
    .stroke({ width: 4, color: swatch.orange.line })
    .moveTo(-6, -22)
    .lineTo(-6, 22)
    .stroke({ width: 3, color: swatch.orange.line, alpha: 0.6 })
    .circle(24, -6, 5)
    .fill(ink);
  const c = new Container();
  c.addChild(g);
  return c;
}

/** The crank's arm, drawn from the hub to the knob. */
export function crankArm(knob: Pt, hub: Pt): Graphics {
  const dx = knob.x - hub.x,
    dy = knob.y - hub.y;
  return new Graphics()
    .moveTo(0, 0)
    .lineTo(dx, dy)
    .stroke({ width: 14, color: wood.line, cap: 'round' })
    .moveTo(0, 0)
    .lineTo(dx, dy)
    .stroke({ width: 8, color: wood.light, cap: 'round' })
    .circle(0, 0, 16)
    .fill(BRASS.fill)
    .stroke({ width: 4, color: BRASS.line })
    .circle(dx, dy, 22)
    .fill(swatch.red.fill)
    .stroke({ width: 4, color: swatch.red.line })
    .ellipse(dx - 6, dy - 8, 7, 4)
    .fill({ color: 0xffffff, alpha: 0.85 });
}

export interface ObjectParts {
  root: Container;
  mover: Container;
  crank: Graphics;
  rod: Graphics | null;
  side: Side;
}

/** One side of an attic thing, with its moving parts named so the game can turn the crank and bob the mover. */
export function buildObject(id: ObjectId, side: Side, opts: { wheels?: boolean } = {}): ObjectParts {
  const o = objectOf(id);
  const root = new Container();
  const back = side === 'back';
  const { hub, knob } = o.crank[side];
  const mover = id === 'bird-box' ? birdArt() : fishArt();
  if (back) mover.scale.x = -1;
  mover.y = REST[id];
  let rod: Graphics | null = null;
  const body = new Graphics();
  if (id === 'bird-box') {
    root.addChild(mover);
    body.roundRect(-130, -105, 260, 245, 14).fill(wood.fill).stroke({ width: 6, color: wood.line });
    body.roundRect(-142, -122, 284, 24, 8).fill(wood.light).stroke({ width: 5, color: wood.line });
    if (back) {
      body.roundRect(-108, -84, 216, 200, 10).fill(0x7a5434).stroke({ width: 4, color: wood.line });
      body.circle(-80, 116, 6).fill(BRASS.fill).circle(80, 116, 6).fill(BRASS.fill);
    } else {
      starPath(body, -45, 40, 38)
        .fill(swatch.yellow.fill)
        .stroke({ width: 4, color: swatch.yellow.line, join: 'round' });
      body.moveTo(-110, -70).lineTo(110, -70).stroke({ width: 3, color: wood.line, alpha: 0.4 });
    }
    body
      .roundRect(hub.x - (back ? -2 : 22), hub.y - 16, 20, 32, 5)
      .fill(wood.light)
      .stroke({ width: 4, color: wood.line });
    root.addChild(body);
  } else {
    body.roundRect(-104, -132, 208, 286, 40).fill({ color: GLASS.fill, alpha: 0.55 });
    root.addChild(body);
    root.addChild(mover);
    const front = new Graphics()
      .roundRect(-104, -132, 208, 286, 40)
      .stroke({ width: 6, color: GLASS.line })
      .roundRect(-118, -160, 236, 32, 10)
      .fill(swatch.green.fill)
      .stroke({ width: 5, color: swatch.green.line })
      .moveTo(-70, -100)
      .lineTo(-70, 100)
      .stroke({ width: 8, color: 0xffffff, alpha: 0.35, cap: 'round' });
    if (!back) {
      front
        .roundRect(-34, 70, 68, 62, 8)
        .fill(swatch.green.light)
        .stroke({ width: 4, color: swatch.green.line })
        .circle(22, 101, 6)
        .fill(BRASS.fill)
        .stroke({ width: 3, color: BRASS.line })
        .moveTo(34, 101)
        .arc(34, 112, 11, -Math.PI / 2, Math.PI / 2)
        .stroke({ width: 3, color: BRASS.line });
    }
    root.addChild(front);
  }
  if (back) {
    rod = new Graphics();
    root.addChild(rod);
  }
  if (opts.wheels) {
    const y = id === 'bird-box' ? 150 : 165;
    root.addChild(
      new Graphics()
        .circle(-70, y, 26)
        .circle(70, y, 26)
        .fill(ink)
        .circle(-70, y, 9)
        .circle(70, y, 9)
        .fill(0xcccccc),
    );
  }
  const crank = crankArm(knob, hub);
  crank.position.set(hub.x, hub.y);
  root.addChild(crank);
  const parts = { root, mover, crank, rod, side };
  drawRod(parts, id);
  return parts;
}

/** The rod on the back: from the crank's shaft to the joint, then up or down to the mover, following it as it bobs. */
export function drawRod(p: ObjectParts, id: ObjectId) {
  if (!p.rod) return;
  const o = objectOf(id);
  const joint = o.clues.find((c) => c.kind === 'rod')!.at;
  const hub = o.crank.back.hub;
  const end = { x: 0, y: p.mover.y + (id === 'bird-box' ? -10 : 0) };
  p.rod
    .clear()
    .moveTo(hub.x, hub.y)
    .lineTo(id === 'bird-box' ? joint.x - 40 : joint.x, id === 'bird-box' ? hub.y : hub.y + 30)
    .lineTo(joint.x, joint.y)
    .lineTo(end.x, end.y)
    .stroke({ width: 9, color: BRASS.line, cap: 'round', join: 'round' })
    .moveTo(hub.x, hub.y)
    .lineTo(id === 'bird-box' ? joint.x - 40 : joint.x, id === 'bird-box' ? hub.y : hub.y + 30)
    .lineTo(joint.x, joint.y)
    .lineTo(end.x, end.y)
    .stroke({ width: 4, color: BRASS.fill, cap: 'round', join: 'round' })
    .circle(joint.x, joint.y, 12)
    .fill(BRASS.fill)
    .stroke({ width: 4, color: BRASS.line });
}
