import { Container, Graphics } from 'pixi.js';
import { cream, ink, shadow, swatch, type Swatch } from '../../art/palette';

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
