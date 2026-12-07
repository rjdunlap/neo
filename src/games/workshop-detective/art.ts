import { Container, Graphics, Rectangle } from 'pixi.js';
import { ink, swatch, wood } from '../../art/palette';
import { onTap } from '../../engine/input';
import { label } from '../../ui/text';
import type { Box } from './layout';
import type { PAIRS } from './logic';
import type { Lever3 } from './logic3';

/** The bench's drawing helpers, shared by level 1 (`index.ts`) and level 2 (`round3.ts`). */

export type Symbol = (typeof PAIRS)[keyof typeof PAIRS][number] | Lever3;

/** A carved lever picture about 40 units across at scale 1, centred on (x, y). */
export function carve(g: Graphics, kind: Symbol, x: number, y: number, s: number) {
  const c = swatch.brown;
  if (kind === 'shell') {
    g.moveTo(x - 18 * s, y + 8 * s)
      .arc(x, y + 8 * s, 18 * s, Math.PI, 0)
      .closePath()
      .fill(swatch.peach.fill)
      .stroke({ color: c.line, width: 2.5 * s });
    for (const a of [-0.6, -0.2, 0.2, 0.6])
      g.moveTo(x, y + 12 * s)
        .lineTo(x + Math.sin(a) * 16 * s, y + 8 * s - Math.cos(a) * 16 * s)
        .stroke({ color: c.line, width: 2 * s });
    g.roundRect(x - 5 * s, y + 8 * s, 10 * s, 7 * s, 2 * s).fill(c.line);
  } else if (kind === 'feather') {
    g.ellipse(x, y, 8 * s, 20 * s)
      .fill(swatch.white.fill)
      .stroke({ color: c.line, width: 2.5 * s });
    g.moveTo(x, y + 24 * s)
      .lineTo(x, y - 18 * s)
      .stroke({ color: c.line, width: 2 * s });
    for (const k of [-10, -2, 6]) {
      g.moveTo(x, y + k * s)
        .lineTo(x - 7 * s, y + (k - 5) * s)
        .stroke({ color: c.line, width: 1.5 * s });
      g.moveTo(x, y + k * s)
        .lineTo(x + 7 * s, y + (k - 5) * s)
        .stroke({ color: c.line, width: 1.5 * s });
    }
  } else if (kind === 'star') {
    g.star(x, y, 5, 19 * s, 8 * s)
      .fill(swatch.yellow.fill)
      .stroke({ color: c.line, width: 2.5 * s });
  } else if (kind === 'leaf') {
    g.moveTo(x, y + 20 * s)
      .quadraticCurveTo(x - 22 * s, y, x, y - 20 * s)
      .quadraticCurveTo(x + 22 * s, y, x, y + 20 * s)
      .closePath()
      .fill(swatch.green.fill)
      .stroke({ color: c.line, width: 2.5 * s });
    g.moveTo(x, y + 24 * s)
      .lineTo(x, y - 14 * s)
      .stroke({ color: c.line, width: 2 * s });
  } else if (kind === 'sun') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.moveTo(x + Math.cos(a) * 13 * s, y + Math.sin(a) * 13 * s)
        .lineTo(x + Math.cos(a) * 21 * s, y + Math.sin(a) * 21 * s)
        .stroke({ color: c.line, width: 2.5 * s, cap: 'round' });
    }
    g.circle(x, y, 11 * s)
      .fill(swatch.orange.fill)
      .stroke({ color: c.line, width: 2.5 * s });
  } else {
    g.circle(x, y, 17 * s)
      .fill(swatch.lavender.fill)
      .stroke({ color: c.line, width: 2.5 * s });
    g.circle(x + 9 * s, y - 5 * s, 14 * s).fill(swatch.white.light);
  }
}

/** A lamp of height about 120 × s, centred on (x, y): bright with rays, dim without, or a question mark before a try. */
export function drawLamp(g: Graphics, x: number, y: number, s: number, shade: number, light: boolean | null) {
  if (light) {
    g.circle(x, y + 6 * s, 52 * s).fill({ color: swatch.yellow.light, alpha: 0.9 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.moveTo(x + Math.cos(a) * 44 * s, y + 6 * s + Math.sin(a) * 44 * s)
        .lineTo(x + Math.cos(a) * 60 * s, y + 6 * s + Math.sin(a) * 60 * s)
        .stroke({ color: swatch.yellow.line, width: 5 * s, cap: 'round' });
    }
  }
  const glass = light ? swatch.yellow : swatch.white;
  g.circle(x, y + 8 * s, 24 * s)
    .fill(light === false ? swatch.white.light : glass.fill)
    .stroke({ color: light === false ? swatch.white.line : glass.line, width: 3 * s });
  // The shade above the glass, in the round's colour.
  g.poly([x - 38 * s, y - 6 * s, x + 38 * s, y - 6 * s, x + 18 * s, y - 40 * s, x - 18 * s, y - 40 * s])
    .fill(shade)
    .stroke({ color: wood.line, width: 3 * s });
  g.roundRect(x - 22 * s, y + 34 * s, 44 * s, 12 * s, 4 * s).fill(wood.line);
}

export function icon() {
  const g = new Graphics();
  g.roundRect(-54, 30, 108, 14, 6).fill(wood.fill);
  drawLamp(g, 0, -6, 0.7, swatch.teal.fill, true);
  for (const side of [-1, 1]) {
    g.moveTo(side * 40, 30)
      .lineTo(side * 48, 2)
      .stroke({ color: wood.line, width: 5, cap: 'round' });
    g.circle(side * 48, 0, 6).fill(swatch.brown.fill);
  }
  g.circle(30, -26, 13).stroke({ color: ink, width: 4 });
  g.moveTo(39, -17).lineTo(50, -6).stroke({ color: ink, width: 5, cap: 'round' });
  return new Container().addChild(g);
}

export function button(root: Container, run: () => void, size = 26) {
  const node = new Container();
  const panel = new Graphics();
  const text = label('', size);
  panel.eventMode = text.eventMode = 'none';
  node.addChild(panel, text);
  onTap(node, run);
  root.addChild(node);
  return { node, panel, text };
}

export type Button = ReturnType<typeof button>;

export function place({ node }: Button, { x, y, w, h }: Box) {
  node.position.set(x, y);
  node.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
}

export function frame(
  b: Button,
  { w, h }: Box,
  color: { fill: number; line: number; light: number },
  strong = false,
) {
  b.panel
    .clear()
    .roundRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 18)
    .fill(color.light)
    .stroke({ color: color.line, width: strong ? 6 : 3 });
}

/** A small up or down arrow beside a lever picture. */
export function arrow(g: Graphics, x: number, y: number, s: number, up: boolean) {
  const d = up ? -1 : 1;
  g.poly([x - 8 * s, y + 2 * d * s, x + 8 * s, y + 2 * d * s, x, y + 12 * d * s]).fill(ink);
  g.rect(x - 3 * s, Math.min(y - 10 * d * s, y + 2 * d * s), 6 * s, 12 * s).fill(ink);
}

/** A carved wooden peg joining two neighbouring lever handles, with an optional hint glow. */
export function drawPeg(g: Graphics, ax: number, bx: number, y: number, glow: boolean) {
  if (glow) {
    g.roundRect(ax - 22, y - 15, bx - ax + 44, 30, 14)
      .fill(swatch.yellow.light)
      .stroke({ color: swatch.yellow.line, width: 4 });
  }
  g.roundRect(ax - 16, y - 9, bx - ax + 32, 18, 8)
    .fill(wood.fill)
    .stroke({ color: wood.line, width: 3 });
  for (const x of [ax, bx]) {
    g.circle(x, y, 5).fill(swatch.brown.fill).stroke({ color: wood.line, width: 2 });
  }
}
