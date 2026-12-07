import { Container, Graphics } from 'pixi.js';
import { cream, ink, shadow, swatch, type Swatch } from '../../art/palette';
import { toScreen, type OrbitLayout } from './layout';
import { type Flight, type Point, pointAt } from './logic';

/** The little round garden world: a green disk with a few tufts, drawn at radius r around (0, 0). */
export function drawWorld(g: Graphics, r: number) {
  g.circle(0, 0, r * 1.12).fill({ color: swatch.teal.light, alpha: 0.45 });
  g.circle(0, 0, r)
    .fill(swatch.green.fill)
    .stroke({ width: Math.max(3, r * 0.06), color: swatch.green.line });
  g.circle(-r * 0.3, -r * 0.25, r * 0.28).fill({ color: swatch.green.light, alpha: 0.55 });
  for (const [a, k] of [
    [0.3, 0.55],
    [2.2, 0.45],
    [4.1, 0.6],
  ]) {
    const x = Math.cos(a) * r * k;
    const y = Math.sin(a) * r * k;
    g.circle(x, y, r * 0.1).fill(swatch.brown.fill);
  }
}

/** The seed pod: a small brown seed with a leaf. */
export function podArt(size = 16): Container {
  const g = new Graphics();
  g.ellipse(0, 0, size, size * 0.8)
    .fill(swatch.brown.fill)
    .stroke({ width: 3, color: swatch.brown.line });
  g.ellipse(size * 0.5, -size * 0.8, size * 0.55, size * 0.28).fill(swatch.green.fill);
  return new Container().addChild(g);
}

/** A flower where a soft toss touched down. */
export function flowerArt(color: Swatch, size = 14): Graphics {
  const g = new Graphics();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.circle(Math.cos(a) * size * 0.7, Math.sin(a) * size * 0.7, size * 0.55).fill(color.fill);
  }
  return g.circle(0, 0, size * 0.45).fill(swatch.yellow.fill);
}

/** The basket the pod is tossed from and comes back to; its rim is at (0, 0). */
export function basketArt(size = 34): Graphics {
  const g = new Graphics();
  g.roundRect(-size, -4, size * 2, size * 0.9, size * 0.3)
    .fill(swatch.orange.light)
    .stroke({ width: 4, color: swatch.brown.line });
  for (let i = -1; i <= 1; i++) g.moveTo(i * size * 0.5, 0).lineTo(i * size * 0.5, size * 0.8);
  g.stroke({ width: 3, color: swatch.brown.line, alpha: 0.6 });
  return g;
}

/** A toss button: a cream tile with the toss's trail colour, a pod and one, two or three swooshes. */
export function drawTossButton(g: Graphics, size: number, color: Swatch, swooshes: number, pressed: boolean) {
  const h = size / 2;
  g.clear();
  g.roundRect(-h + 4, -h + 8, size, size, 28).fill({ color: shadow, alpha: 0.18 });
  const lift = pressed ? 6 : 0;
  g.roundRect(-h, -h + lift, size, size, 28)
    .fill(pressed ? color.light : cream)
    .stroke({ width: 7, color: color.line });
  g.roundRect(-h + 14, h - 30 + lift, size - 28, 14, 7).fill(color.fill);
  const podX = h * 0.38;
  g.ellipse(podX, -8 + lift, 15, 12)
    .fill(swatch.brown.fill)
    .stroke({ width: 3, color: swatch.brown.line });
  for (let i = 0; i < swooshes; i++) {
    const y = -8 + lift + (i - (swooshes - 1) / 2) * 20;
    g.moveTo(podX - 26, y)
      .quadraticCurveTo(podX - 50, y - 4, podX - 76, y + 2)
      .stroke({ width: 6, color: ink, alpha: 0.7, cap: 'round' });
  }
}

/** A dotted ring for the garden's edge. */
export function dottedRing(g: Graphics, r: number, color: number, alpha = 0.5) {
  const n = Math.max(24, Math.round(r / 9));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    g.circle(Math.cos(a) * r, Math.sin(a) * r, 3).fill({ color, alpha });
  }
}

/** The hub icon and sticker: the world with a looping trail and a pod on it. */
export function picture(size = 90): Container {
  const g = new Graphics();
  drawWorld(g, size * 0.3);
  g.circle(0, 0, size * 0.55).stroke({ width: 5, color: swatch.purple.fill, alpha: 0.8 });
  const c = new Container().addChild(g);
  const pod = podArt(size * 0.12);
  pod.position.set(size * 0.39, -size * 0.39);
  c.addChild(pod);
  return c;
}

/** Slider track between `a` (0.50) and `b` (1.50), with 0.25 tick marks and an optional glowing hint band. */
export function drawSliderTrack(
  g: Graphics,
  a: Point,
  b: Point,
  hint?: { a: Point; b: Point; glow: number },
) {
  g.clear();
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  // Shadow and cream track groove.
  g.moveTo(a.x + 2, a.y + 5)
    .lineTo(b.x + 2, b.y + 5)
    .stroke({ width: 22, color: shadow, alpha: 0.16, cap: 'round' })
    .moveTo(a.x, a.y)
    .lineTo(b.x, b.y)
    .stroke({ width: 22, color: swatch.blue.line, cap: 'round' })
    .moveTo(a.x, a.y)
    .lineTo(b.x, b.y)
    .stroke({ width: 14, color: cream, cap: 'round' });
  // Non-interactive ticks at 0.50, 0.75, 1.00, 1.25, 1.50.
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    const tx = a.x + dx * t;
    const ty = a.y + dy * t;
    const span = i === 2 ? 16 : 11;
    g.moveTo(tx - nx * span, ty - ny * span)
      .lineTo(tx + nx * span, ty + ny * span)
      .stroke({ width: i === 2 ? 4 : 3, color: swatch.blue.line, alpha: 0.65, cap: 'round' });
  }
  if (hint) {
    g.moveTo(hint.a.x, hint.a.y)
      .lineTo(hint.b.x, hint.b.y)
      .stroke({ width: 28, color: swatch.yellow.light, alpha: 0.55 + 0.35 * hint.glow, cap: 'round' })
      .moveTo(hint.a.x, hint.a.y)
      .lineTo(hint.b.x, hint.b.y)
      .stroke({ width: 14, color: swatch.yellow.fill, alpha: 0.85, cap: 'round' });
  }
}

/** Slider handle thumb: rounded tactile puck with a tiny seed accent. */
export function drawSliderHandle(g: Graphics, size: number, active: boolean) {
  const r = size * 0.4;
  g.clear();
  g.circle(2, 5, r).fill({ color: shadow, alpha: 0.22 });
  g.circle(0, 0, r)
    .fill(active ? swatch.blue.light : cream)
    .stroke({ width: 6, color: swatch.blue.line });
  g.ellipse(0, 0, r * 0.34, r * 0.26)
    .fill(swatch.brown.fill)
    .stroke({ width: 2.5, color: swatch.brown.line });
}

/** Square `−` or `+` nudge button. */
export function drawNudgeButton(g: Graphics, size: number, kind: 'minus' | 'plus', pressed: boolean) {
  const h = size / 2;
  const lift = pressed ? 4 : 0;
  g.clear();
  g.roundRect(-h + 3, -h + 6, size, size, 22).fill({ color: shadow, alpha: 0.18 });
  g.roundRect(-h, -h + lift, size, size, 22)
    .fill(pressed ? swatch.blue.light : cream)
    .stroke({ width: 6, color: swatch.blue.line });
  const arm = size * 0.22;
  g.moveTo(-arm, lift).lineTo(arm, lift).stroke({ width: 7, color: ink, cap: 'round' });
  if (kind === 'plus') {
    g.moveTo(0, -arm + lift)
      .lineTo(0, arm + lift)
      .stroke({ width: 7, color: ink, cap: 'round' });
  }
}

/** Wide `Toss` launch button for level 4. */
export function drawTossActionButton(g: Graphics, w: number, h: number, pressed: boolean) {
  const lift = pressed ? 5 : 0;
  g.clear();
  g.roundRect(-w / 2 + 4, -h / 2 + 7, w, h, 28).fill({ color: shadow, alpha: 0.18 });
  g.roundRect(-w / 2, -h / 2 + lift, w, h, 28)
    .fill(pressed ? swatch.green.light : cream)
    .stroke({ width: 7, color: swatch.green.line });
  g.roundRect(-w / 2 + 16, h / 2 - 22 + lift, w - 32, 10, 5).fill(swatch.green.fill);
}

/** Pill backing behind the numeric speed readout. */
export function drawReadoutPill(g: Graphics, w: number, h: number) {
  g.clear();
  g.roundRect(-w / 2, -h / 2, w, h, h / 2)
    .fill(cream)
    .stroke({ width: 4, color: swatch.blue.line });
}

/** Draw the travelled part of a precomputed path in its current view. */
export function drawFlightTrail(
  g: Graphics,
  layout: Pick<OrbitLayout, 'cx' | 'cy' | 'scale'>,
  flight: Flight,
  t: number,
  color: Swatch,
) {
  g.clear();
  const upto = Math.min(flight.points.length - 1, Math.ceil(t / flight.dt));
  const start = toScreen(layout, flight.points[0]);
  g.moveTo(start.x, start.y);
  for (let i = 4; i < upto; i += 4) {
    const p = toScreen(layout, flight.points[i]);
    g.lineTo(p.x, p.y);
  }
  const end = toScreen(layout, pointAt(flight, t));
  g.lineTo(end.x, end.y);
  g.stroke({ width: 7, color: color.fill, cap: 'round', join: 'round', alpha: 0.9 });
}
