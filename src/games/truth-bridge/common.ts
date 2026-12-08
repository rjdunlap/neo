import type { Graphics } from 'pixi.js';
import { cream, grass, swatch, wood } from '../../art/palette';
import type { Box } from './layout';
import { PLANKS, type Plank } from './logic';

// What both the listing (`index.ts`) and the gameplay (`game.ts`) draw or read, so neither imports the other.

/**
 * A lantern about 44 units tall at scale 1, centred on (x, y): upright for Straight, upside down for Topsy, and on its
 * side for Either (level 5), so each kind reads by its shape alone.
 */
export function lantern(
  g: Graphics,
  x: number,
  y: number,
  s: number,
  upside: boolean | 'side' = false,
  lit = true,
) {
  const glass = lit ? swatch.yellow : swatch.white;
  if (upside === 'side') {
    g.moveTo(x - 16 * s, y - 7 * s)
      .quadraticCurveTo(x - 30 * s, y, x - 16 * s, y + 7 * s)
      .stroke({ color: wood.line, width: 3 * s, cap: 'round' });
    g.roundRect(x - 21 * s, y - 11 * s, 6 * s, 22 * s, 2 * s).fill(wood.line);
    g.roundRect(x - 14 * s, y - 13 * s, 28 * s, 26 * s, 7 * s)
      .fill(glass.fill)
      .stroke({ color: glass.line, width: 3 * s });
    g.roundRect(x + 12 * s, y - 9 * s, 6 * s, 18 * s, 2 * s).fill(wood.line);
    if (lit) g.ellipse(x + 2 * s, y, 6 * s, 4 * s).fill(swatch.orange.fill);
    return;
  }
  const d = upside ? -1 : 1;
  g.moveTo(x - 7 * s, y - 16 * s * d)
    .quadraticCurveTo(x, y - 30 * s * d, x + 7 * s, y - 16 * s * d)
    .stroke({ color: wood.line, width: 3 * s, cap: 'round' });
  g.roundRect(x - 11 * s, y - 18 * s * d - 3 * s, 22 * s, 6 * s, 2 * s).fill(wood.line);
  g.roundRect(x - 13 * s, y - 14 * s, 26 * s, 28 * s, 7 * s)
    .fill(glass.fill)
    .stroke({ color: glass.line, width: 3 * s });
  g.roundRect(x - 9 * s, y + 15 * s * d - 3 * s, 18 * s, 6 * s, 2 * s).fill(wood.line);
  if (lit) g.ellipse(x, y + 2 * s * d, 4 * s, 6 * s).fill(swatch.orange.fill);
}

/** Where the rope bridge runs in the scene box: `t` from the near bank (0) to the far bank (1). */
export function bridgePoint(scene: Box, t: number, plank: Plank | null = null) {
  const x0 = scene.x - scene.w / 2 + scene.w * 0.16;
  const x1 = scene.x + scene.w / 2 - scene.w * 0.2;
  const lane = plank ? PLANKS.indexOf(plank) - 1 : 0;
  return {
    x: x0 + (x1 - x0) * t,
    y: scene.y + scene.h * 0.08 + scene.h * (0.14 + lane * 0.13) * 4 * t * (1 - t),
  };
}

/** The lake, both banks, the rope bridge and one lantern post per islander on the far bank. */
export function drawScene(
  g: Graphics,
  scene: Box,
  posts: number,
  lit: number,
  withPlanks = false,
  chosen: Plank | null = null,
) {
  const { x, y, w, h } = scene;
  const left = x - w / 2;
  const top = y - h / 2;
  g.clear()
    .roundRect(left, top, w, h, 22)
    .fill(swatch.lavender.light)
    .roundRect(left, y + h * 0.1, w, h * 0.4, 22)
    .fill(swatch.blue.light);
  g.ellipse(left + w * 0.09, y + h * 0.32, w * 0.15, h * 0.3).fill(grass);
  g.ellipse(left + w * 0.9, y + h * 0.32, w * 0.2, h * 0.3).fill(grass);
  g.circle(left + w * 0.5, top + h * 0.22, h * 0.1).fill(cream);
  const steps = 12;
  for (const plank of withPlanks ? PLANKS : [null])
    for (let i = 0; i <= steps; i++) {
      const p = bridgePoint(scene, i / steps, plank);
      const color = plank && plank === chosen ? swatch.yellow.line : wood.fill;
      g.roundRect(p.x - w * 0.02, p.y - 3, w * 0.04, 7, 3).fill(color);
    }
  for (const lift of [0, h * 0.16]) {
    const a = bridgePoint(scene, 0);
    const b = bridgePoint(scene, 1);
    const mid = bridgePoint(scene, 0.5);
    g.moveTo(a.x, a.y - lift)
      .quadraticCurveTo(mid.x, 2 * mid.y - (a.y + b.y) / 2 - lift, b.x, b.y - lift)
      .stroke({ color: wood.line, width: 3 });
  }
  for (const end of [0, 1]) {
    const p = bridgePoint(scene, end);
    g.roundRect(p.x - 4, p.y - h * 0.2, 8, h * 0.24, 3).fill(wood.line);
  }
  for (let i = 0; i < posts; i++)
    lantern(g, x + w / 2 - w * 0.15 + i * w * 0.05, y - h * 0.12, h / 150, false, i < lit);
}
