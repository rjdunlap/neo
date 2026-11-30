// Bouncy Launch's drawing: the spring and its selector cards, the notches, footprints, flags, number line, planet
// scenery, meadow flowers, dotted flight paths and the pull arrow. Imported only by the gameplay (`game.ts`), so it stays
// in the lazy chunk. Each helper draws into what it is given; which shot, mode or phase calls for it stays in the game.
import { Container, Graphics } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { flower } from '../../art/shapes';
import type { View } from '../../engine/view';
import { label } from '../../ui/text';
import { notchPull, PADS, TICKS, type SpringKind } from './logic';
import { SPRING } from './common';

type Point = { x: number; y: number };

export const PET_SCALE = 0.5;
/** The friend is smaller than the pet, so it reads as someone to feed rather than something to land on. */
export const FRIEND_SCALE = 0.42;
/** Couch play: how far the spring squashes straight down at full power, in logical units. */
export const SQUASH = 90;
export type SpringStyle = { label: string; coils: number; wire: number; fill: number; line: number };
export const SPRING_STYLE: Record<SpringKind, SpringStyle> = {
  soft: { label: 'Soft', coils: 9, wire: 6, fill: swatch.blue.fill, line: swatch.blue.line },
  medium: { label: 'Medium', coils: 7, wire: 9, fill: swatch.green.fill, line: swatch.green.line },
  stiff: { label: 'Stiff', coils: 5, wire: 13, fill: swatch.red.fill, line: swatch.red.line },
};

/**
 * The spring from its wooden base up to the plate under the pet. `bare` (level 11 before a spring is picked) draws the
 * base and an empty white plate; `style` is the picked spring's look, or null for the plain red-capped spring.
 */
export function drawSpringArt(
  g: Graphics,
  base: Point,
  top: Point,
  style: SpringStyle | null,
  bare: boolean,
) {
  g.roundRect(base.x - 70, base.y - 22, 140, 30, 12)
    .fill(wood.fill)
    .stroke({ width: 5, color: wood.line });
  if (bare) {
    g.roundRect(top.x - 60, top.y - 2, 120, 22, 10)
      .fill(0xffffff)
      .stroke({ width: 4, color: SPRING.line });
    return;
  }
  const coils = style?.coils ?? 7;
  const wire = style?.wire ?? 10;
  const coilColor = style?.line ?? SPRING.line;
  const cap = style ? { fill: style.fill, line: style.line } : swatch.red;
  g.moveTo(base.x, base.y - 20);
  for (let i = 1; i <= coils; i++) {
    const t = i / coils;
    const x = base.x + (top.x - base.x) * t + (i % 2 ? -34 : 34);
    const y = base.y - 20 + (top.y + 10 - (base.y - 20)) * t;
    g.lineTo(x, y);
  }
  g.lineTo(top.x, top.y + 10);
  g.stroke({ width: wire, color: coilColor, join: 'round', cap: 'round' });
  g.roundRect(top.x - 60, top.y - 2, 120, 22, 10)
    .fill(cap.fill)
    .stroke({ width: 5, color: cap.line });
}

/** Level 11's selector card: a small spring of that kind over its name, on a blank card drawn by `drawSpringCard`. */
export function springButtonArt(s: SpringStyle): Graphics[] {
  const card = new Graphics();
  const icon = new Graphics();
  icon.moveTo(0, 18);
  for (let i = 1; i <= s.coils; i++) {
    const t = i / s.coils;
    icon.lineTo(i % 2 ? -18 : 18, 18 - t * 44);
  }
  icon
    .lineTo(0, -26)
    .stroke({ width: s.wire * 0.7, color: s.line, join: 'round', cap: 'round' })
    .roundRect(-24, -34, 48, 10, 4)
    .fill(s.fill)
    .stroke({ width: 3, color: s.line });
  return [card, icon];
}

/** A selector card: tinted and outlined in the spring's colour when chosen, with a yellow glow when it is the hint. */
export function drawSpringCard(card: Graphics, s: SpringStyle, active: boolean, hinted: boolean) {
  card.clear().roundRect(-70, -56, 140, 112, 18).fill(0xffffff);
  if (active) card.roundRect(-70, -56, 140, 112, 18).fill({ color: s.fill, alpha: 0.22 });
  card.roundRect(-70, -56, 140, 112, 18).stroke({ width: active ? 7 : 4, color: active ? s.line : 0xc5d6e6 });
  if (hinted)
    card.roundRect(-76, -62, 152, 124, 22).stroke({ width: 6, color: swatch.yellow.fill, alpha: 0.95 });
}

/** A flag on a wooden pole planted at (x, y): `tall` up to the pennant, which reaches `wide` to the right. */
export function drawPennant(
  g: Graphics,
  x: number,
  y: number,
  tall: number,
  wide: number,
  color: { fill: number; line: number },
) {
  g.moveTo(x, y)
    .lineTo(x, y - tall)
    .stroke({ width: 6, color: wood.line, cap: 'round' });
  g.poly([x, y - tall, x + wide, y - tall + 16, x, y - tall + 32])
    .fill(color.fill)
    .stroke({ width: 4, color: color.line, join: 'round' });
}

/** The five notches around the seat in the back-and-down quarter, the first `reached` of them lit yellow. */
export function drawNotchArcs(g: Graphics, seat: Point, reached: number) {
  // One arc per notch, so a pull in any direction crosses them.
  for (let i = 0; i < PADS; i++) {
    const on = i < reached;
    g.arc(seat.x, seat.y, notchPull(i), Math.PI * 0.5, Math.PI).stroke({
      width: on ? 9 : 6,
      color: on ? swatch.yellow.fill : 0xffffff,
      alpha: on ? 1 : 0.75,
      cap: 'round',
    });
  }
}

/** A soft footprint puff on the grass, centred at x on the strip at y. */
export function drawFootprint(g: Graphics, x: number, y: number) {
  g.ellipse(x, y + 18, 38, 11)
    .fill({ color: 0xffffff, alpha: 0.75 })
    .stroke({ width: 4, color: 0xbfe0f4 });
  g.ellipse(x - 8, y + 15, 14, 4).fill({ color: 0xffffff, alpha: 0.9 });
}

/** Every third point of a flight path as a dot: the last flight's faint trail, or the hint's preview. */
export function drawDots(g: Graphics, pts: Point[], r: number, color: number, alpha: number) {
  for (let i = 2; i < pts.length; i += 3) g.circle(pts[i].x, pts[i].y, r).fill({ color, alpha });
}

/**
 * Level 10's number line from `left` to `right` at y: ten ticks at `tickX(i)` numbered 1 to 10 into `numbers`, the pick
 * ringed under its number, and the gap from pick to landing in yellow.
 */
export function drawNumberLine(
  g: Graphics,
  numbers: Container,
  tickX: (i: number) => number,
  left: number,
  right: number,
  y: number,
  pick: number | undefined,
  gap: { said: number; landed: number } | undefined,
) {
  const x = tickX;
  g.moveTo(left, y).lineTo(right, y).stroke({ width: 8, color: ink, alpha: 0.75, cap: 'round' });
  for (let i = 0; i < TICKS; i++)
    g.moveTo(x(i), y - 16)
      .lineTo(x(i), y + 16)
      .stroke({ width: 6, color: ink, alpha: 0.75, cap: 'round' });
  if (gap && gap.said !== gap.landed)
    g.moveTo(x(gap.said), y)
      .lineTo(x(gap.landed), y)
      .stroke({ width: 14, color: swatch.yellow.fill, alpha: 0.9, cap: 'round' });
  if (pick !== undefined)
    g.circle(x(pick), y + 50, 27).stroke({ width: 6, color: swatch.yellow.fill, alpha: 0.95 });
  for (let i = 0; i < TICKS; i++) {
    const n = label(String(i + 1), 34, ink);
    n.anchor.set(0.5);
    n.position.set(x(i), y + 50);
    numbers.addChild(n);
  }
}

/** Level 12's planet scenery: purple rocks and a floating island on the light planet, a ringed moon on the heavy one. */
export function drawPlanetScenery(g: Graphics, v: View, stripY: number, light: boolean) {
  if (light) {
    for (const f of [0.15, 0.5, 0.85])
      g.ellipse(v.w * f, stripY + 75, 40, 12)
        .fill(swatch.purple.fill)
        .stroke({ width: 3, color: swatch.purple.line });
    const x = v.w * 0.75;
    g.ellipse(x, 130, 60, 17).fill(swatch.green.fill);
    g.poly([x - 58, 135, x, 170, x + 58, 135]).fill(wood.fill);
  } else {
    const x = v.w * 0.78,
      y = v.h * 0.56;
    g.circle(x, y, 52).fill(swatch.purple.light).stroke({ width: 4, color: swatch.purple.line });
    g.ellipse(x, y + 8, 90, 18).stroke({ width: 8, color: swatch.purple.fill });
  }
}

/** Level 13's meadow flower: a stem with a leaf and a flower head, its foot at the origin. */
export function flowerArt(color: { fill: number; line: number }): Container {
  const art = new Container();
  const stem = new Graphics()
    .moveTo(0, 0)
    .lineTo(0, -48)
    .stroke({ width: 8, color: swatch.green.line, cap: 'round' })
    .ellipse(14, -20, 14, 7)
    .fill(swatch.green.fill)
    .stroke({ width: 3, color: swatch.green.line });
  const head = flower(new Graphics(), 30, color.fill, color.line);
  head.y = -62;
  art.addChild(stem, head);
  return art;
}

/** After two empty pulls: a pulsing yellow arrow pointing back and down from the seat, the way to pull. */
export function drawPullArrow(g: Graphics, seat: Point, clock: number) {
  const x = seat.x - 65,
    y = seat.y + 55;
  g.moveTo(x + 30, y - 30)
    .lineTo(x, y)
    .lineTo(x + 28, y + 3)
    .moveTo(x, y)
    .lineTo(x + 3, y - 28)
    .stroke({
      width: 9,
      color: swatch.yellow.fill,
      alpha: 0.65 + 0.3 * Math.sin(clock * 4),
      cap: 'round',
      join: 'round',
    });
}
