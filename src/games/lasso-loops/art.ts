// Lasso Loops' drawing: the twilight meadow backdrop, count pads, estimate cards, empty jar outlines, wooden sign,
// leaf, dusk card band and loop trail. Imported only by `game.ts`, so it stays in the game's lazy chunk; what the
// listing (`index.ts`) also draws stays in `common.ts`.

import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { label } from '../../ui/text';
import { Firefly, line } from './common';
import { GUESS_HIT, JAR_H, JAR_W, RANGE_HIT, leafSlot, type Point } from './logic';

const HINT_GLOW = { color: 0xfff3a0, alpha: 0.85 } as const;

export const LASSO_BACKDROP = {
  sky: [swatch.purple.line, swatch.blue.line] as [number, number],
  hills: [swatch.teal.line, swatch.green.line, 0x3f7f2e] as [number, number, number],
  horizon: 0.72,
  clouds: 0,
  sun: false,
  seed: 19,
};

export class Pad extends Container {
  readonly glow = new Graphics().circle(0, 0, 76).fill(HINT_GLOW);

  constructor(readonly value: number) {
    super();
    this.glow.visible = false;
    const n = label(String(value), 52, 0xffffff);
    n.style.stroke = { color: swatch.purple.line, width: 8, join: 'round' };
    this.addChild(
      this.glow,
      new Graphics().circle(0, 0, 60).fill(swatch.purple.fill).stroke(line(swatch.purple.line, 6)),
      n,
    );
    this.hitArea = new Circle(0, 0, 70);
  }
}

/** Estimates use wooden signs, distinct from the purple count pads; level 7's five number cards are a smaller size. */
export class GuessCard extends Container {
  readonly glow: Graphics;

  constructor(
    readonly value: number,
    selected: boolean,
    /** Level 7: the card's place in the row of five, kept as cards leave. */
    readonly slot = -1,
  ) {
    super();
    const small = slot >= 0;
    const w = small ? 120 : 130;
    this.glow = new Graphics().roundRect(-w / 2 - 14, -69, w + 28, 138, 22).fill(HINT_GLOW);
    this.glow.visible = false;
    this.addChild(
      this.glow,
      new Graphics()
        .roundRect(-w / 2, -55, w, 110, 12)
        .fill(wood.fill)
        .stroke(line(wood.line, 5)),
      label(String(value), small ? 48 : 52, ink),
    );
    if (selected) this.addChild(new Graphics().roundRect(-70, -60, 140, 120, 16).stroke(line(0xffffff, 5)));
    const hit = small ? RANGE_HIT : GUESS_HIT;
    this.hitArea = new Rectangle(-hit.w / 2, -hit.h / 2, hit.w, hit.h);
  }
}

/** An empty jar drawn in dots: room on level 7's shelf. A picture, never a target. */
export function jarOutline(): Graphics {
  const g = new Graphics();
  const x0 = -JAR_W / 2;
  const y0 = -JAR_H;
  const dots: Point[] = [];
  for (let x = x0; x <= -x0; x += 18) dots.push({ x, y: y0 }, { x, y: 0 });
  for (let y = y0 + 18; y < 0; y += 18) dots.push({ x: x0, y }, { x: -x0, y });
  for (const d of dots) g.circle(d.x, d.y, 4);
  g.fill({ color: 0xffffff, alpha: 0.75 });
  return g;
}

/** The wooden guess/target sign with a firefly emblem and its number label. */
export function createGuessSign() {
  const sign = new Container();
  const number = label('', 44, ink);
  const bug = new Firefly({ x: 0, y: 0 });
  bug.position.set(-52, 0);
  number.x = 24;
  sign.addChild(
    new Graphics().roundRect(-85, -45, 170, 90, 12).fill(wood.fill).stroke(line(wood.line, 4)),
    bug,
    number,
  );
  return { sign, number };
}

export function createLeafGlow(): Graphics {
  return new Graphics().ellipse(0, -8, 112, 74).fill(HINT_GLOW);
}

export function drawLeaf(g: Graphics) {
  g.clear()
    .moveTo(-90, 0)
    .bezierCurveTo(-60, -70, 60, -70, 90, 0)
    .bezierCurveTo(60, 50, -60, 50, -90, 0)
    .fill(swatch.green.fill)
    .stroke(line(swatch.green.line, 5))
    .moveTo(-80, 0)
    .lineTo(80, 0)
    .stroke(line(swatch.green.line, 4));
}

/** Nine hollow places on the leaf for ones at levels 8 and 9. */
export function drawLeafDots(g: Graphics) {
  for (let k = 0; k < 9; k++) g.circle(leafSlot(k).x, leafSlot(k).y, 11);
  g.stroke({ width: 3, color: 0xffffff, alpha: 0.7 });
}

/** Soft dusk band behind level 7's five number cards when sideways. */
export function drawRangeBand(g: Graphics, spots: readonly Point[]) {
  g.roundRect(
    spots[0].x - RANGE_HIT.w / 2 - 24,
    spots[0].y - RANGE_HIT.h / 2 - 16,
    spots[4].x - spots[0].x + RANGE_HIT.w + 48,
    RANGE_HIT.h + 32,
    28,
  ).fill({ color: swatch.purple.line, alpha: 0.55 });
}

function tracePolyline(g: Graphics, points: readonly Point[], closed: boolean) {
  g.moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) g.lineTo(p.x, p.y);
  if (closed) g.closePath();
}

export function drawTrail(trail: Graphics, points: readonly Point[], closed = false) {
  const g = trail.clear();
  if (points.length < 2) return;
  tracePolyline(g, points, closed);
  g.stroke({ width: 16, color: swatch.yellow.fill, alpha: 0.35, cap: 'round', join: 'round' });
  tracePolyline(g, points, closed);
  g.stroke({ width: 6, color: 0xffffff, alpha: 0.9, cap: 'round', join: 'round' });
}
