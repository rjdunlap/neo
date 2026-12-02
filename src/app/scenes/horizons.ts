import { Graphics } from 'pixi.js';
import { RAINBOW, swatch, toward, wood } from '../../art/palette';
import type { LandId } from '../../content/lands';
import type { View } from '../../engine/view';

/**
 * Each place's far view (the scenery pass, 2026-12-02): the thing on its skyline that says where she is, drawn between
 * the corner buttons and the ground over the land's sky and hills, so the sky is not left empty. It takes no touches.
 * `sky` is the band it may use: from just under the buttons to just above the far hill.
 */
type Sky = { top: number; bottom: number; h: number; k: number };
type Horizon = (g: Graphics, view: View, ground: number, sky: Sky) => void;

const white = 0xfffdf6;

function balloon(g: Graphics, x: number, y: number, s: number, colors: number[]) {
  const r = 40 * s;
  g.moveTo(x - 14 * s, y + r * 0.9)
    .lineTo(x - 8 * s, y + r + 26 * s)
    .moveTo(x + 14 * s, y + r * 0.9)
    .lineTo(x + 8 * s, y + r + 26 * s)
    .stroke({ color: wood.line, width: 2 * s });
  g.circle(x, y, r).fill(colors[0]);
  g.ellipse(x, y, r * 0.45, r).fill(colors[1]);
  g.ellipse(x, y, r * 0.12, r * 0.98).fill(colors[0]);
  g.roundRect(x - 12 * s, y + r + 24 * s, 24 * s, 18 * s, 4 * s).fill(wood.fill);
}

function gull(g: Graphics, x: number, y: number, s: number) {
  g.moveTo(x - 14 * s, y)
    .quadraticCurveTo(x - 7 * s, y - 8 * s, x, y)
    .quadraticCurveTo(x + 7 * s, y - 8 * s, x + 14 * s, y)
    .stroke({ color: 0x5c6b7a, width: 3 * s, cap: 'round' });
}

function peak(g: Graphics, x: number, base: number, w: number, h: number, rock: number, snow = true) {
  g.poly([
    x - w / 2,
    base,
    x - w * 0.08,
    base - h * 0.96,
    x,
    base - h,
    x + w * 0.1,
    base - h * 0.94,
    x + w / 2,
    base,
  ]).fill(rock);
  if (snow)
    g.poly([
      x - w * 0.17,
      base - h * 0.62,
      x - w * 0.08,
      base - h * 0.96,
      x,
      base - h,
      x + w * 0.1,
      base - h * 0.94,
      x + w * 0.2,
      base - h * 0.6,
      x + w * 0.08,
      base - h * 0.68,
      x - w * 0.02,
      base - h * 0.58,
      x - w * 0.1,
      base - h * 0.68,
    ]).fill(white);
}

function lantern(g: Graphics, x: number, y: number, s: number) {
  g.circle(x, y, 26 * s).fill({ color: 0xffe08a, alpha: 0.35 });
  g.roundRect(x - 11 * s, y - 15 * s, 22 * s, 30 * s, 8 * s).fill(0xff9a3c);
  g.rect(x - 7 * s, y - 19 * s, 14 * s, 5 * s).fill(0xc2563a);
  g.rect(x - 7 * s, y + 14 * s, 14 * s, 5 * s).fill(0xc2563a);
  g.ellipse(x, y, 5 * s, 9 * s).fill(0xfff0b3);
}

function note(g: Graphics, x: number, y: number, s: number, color: number) {
  g.ellipse(x, y, 13 * s, 10 * s).fill(color);
  g.rect(x + 9 * s, y - 44 * s, 5 * s, 44 * s).fill(color);
  g.poly([
    x + 14 * s,
    y - 44 * s,
    x + 32 * s,
    y - 32 * s,
    x + 30 * s,
    y - 24 * s,
    x + 14 * s,
    y - 32 * s,
  ]).fill(color);
}

function bunting(g: Graphics, x0: number, y0: number, x1: number, y1: number, sag: number, s: number) {
  g.moveTo(x0, y0)
    .quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1)
    .stroke({ color: wood.line, width: 2 * s });
  const n = Math.max(4, Math.round(Math.abs(x1 - x0) / (40 * s)));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * ((y0 + y1) / 2 + sag) + t * t * y1;
    g.poly([x - 10 * s, y, x + 10 * s, y, x, y + 22 * s]).fill(swatch[RAINBOW[i % RAINBOW.length]].fill);
  }
}

const HORIZONS: Partial<Record<LandId, Horizon>> = {
  // A kite over the sea, gulls, and a lighthouse on a far point.
  'bubble-beach': (g, v, ground, { top, h, k }) => {
    const lx = v.w * 0.84;
    const base = ground - 104;
    g.ellipse(lx, base + 6, 70 * k, 14 * k).fill(0xa8dc8f);
    g.poly([
      lx - 16 * k,
      base,
      lx - 11 * k,
      base - 120 * k,
      lx + 11 * k,
      base - 120 * k,
      lx + 16 * k,
      base,
    ]).fill(white);
    for (const t of [0.25, 0.6])
      g.rect(lx - 14 * k, base - 120 * k * (1 - t) - 12 * k, 28 * k, 14 * k).fill(swatch.red.fill);
    g.rect(lx - 13 * k, base - 140 * k, 26 * k, 20 * k).fill(0xfff0b3);
    g.poly([lx - 18 * k, base - 140 * k, lx, base - 160 * k, lx + 18 * k, base - 140 * k]).fill(
      swatch.red.fill,
    );
    const kx = v.w * 0.55;
    const ky = top + h * 0.28;
    g.moveTo(kx, ky + 34 * k)
      .bezierCurveTo(kx - 30 * k, ky + 90 * k, kx + 30 * k, ky + 130 * k, kx - 10 * k, ky + 190 * k)
      .stroke({ color: wood.line, width: 2 });
    g.poly([kx, ky - 40 * k, kx + 30 * k, ky, kx, ky + 34 * k, kx - 30 * k, ky]).fill(swatch.blue.fill);
    g.poly([kx, ky - 40 * k, kx + 30 * k, ky, kx, ky]).fill(swatch.yellow.fill);
    for (const [x, y] of [
      [0.28, 0.55],
      [0.36, 0.48],
      [0.74, 0.7],
    ])
      gull(g, v.w * x, top + h * y, k);
  },
  // A rock with an arch standing in the sea, a sail, and gulls.
  'counting-cove': (g, v, ground, { top, h, k }) => {
    const x = v.w * 0.72;
    const base = ground - 96;
    const w = 190 * k;
    const tall = Math.min(h * 0.75, 210 * k);
    g.poly([
      x - w / 2,
      base,
      x - w * 0.42,
      base - tall * 0.7,
      x - w * 0.2,
      base - tall,
      x + w * 0.25,
      base - tall * 0.92,
      x + w / 2,
      base,
    ]).fill(0xc9c2d6);
    const arch: number[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = Math.PI + (i / 12) * Math.PI;
      arch.push(x + Math.cos(t) * w * 0.2, base + Math.sin(t) * tall * 0.45);
    }
    g.poly(arch).fill(0x8fd9df);
    g.ellipse(x - w * 0.1, base - tall * 0.95, w * 0.3, 14 * k).fill(0xa8dc8f);
    const sx = v.w * 0.3;
    g.poly([sx, base - 10 * k, sx, base - 90 * k, sx + 50 * k, base - 14 * k]).fill(white);
    g.poly([
      sx - 34 * k,
      base - 6 * k,
      sx + 52 * k,
      base - 6 * k,
      sx + 40 * k,
      base + 10 * k,
      sx - 24 * k,
      base + 10 * k,
    ]).fill(swatch.orange.fill);
    gull(g, v.w * 0.5, top + h * 0.4, k);
    gull(g, v.w * 0.58, top + h * 0.5, k * 0.8);
  },
  // Paper lanterns drifting up over the lake.
  'lantern-lake': (g, v, _ground, { top, h, k }) => {
    const spots = [
      [0.42, 0.62, 1],
      [0.55, 0.38, 0.8],
      [0.66, 0.7, 0.9],
      [0.3, 0.32, 0.7],
      [0.86, 0.5, 0.75],
      [0.16, 0.66, 0.85],
      [0.5, 0.15, 0.6],
    ];
    for (const [x, y, s] of spots) lantern(g, v.w * x, top + h * y, s * k * 2);
  },
  // One tall snowy peak behind the rest, a flag of puzzle colours on top, and a balloon.
  'puzzle-peaks': (g, v, ground, { top, h, k }) => {
    const x = v.w * 0.6;
    const base = ground - 100;
    const tall = Math.min(h * 0.9, 300 * k);
    peak(g, x, base, tall * 1.3, tall, 0xb3c7f2);
    g.rect(x - 2, base - tall - 50 * k, 4, 50 * k).fill(wood.line);
    for (let i = 0; i < 4; i++)
      g.rect(
        x + 2 + (i % 2) * 18 * k,
        base - tall - 50 * k + Math.floor(i / 2) * 14 * k,
        18 * k,
        14 * k,
      ).fill(swatch[(['red', 'yellow', 'blue', 'green'] as const)[i]].fill);
    balloon(g, v.w * 0.24, top + h * 0.42, k, [swatch.purple.fill, swatch.yellow.fill]);
  },
  // A big mountain with music drifting off it: notes floating up in every colour.
  'music-mountain': (g, v, ground, { top, h, k }) => {
    const x = v.w * 0.62;
    const base = ground - 100;
    const tall = Math.min(h * 0.85, 280 * k);
    peak(g, x, base, tall * 1.5, tall, 0xc9b5ec);
    const notes = [
      [0.3, 0.6],
      [0.4, 0.35],
      [0.82, 0.45],
      [0.9, 0.2],
      [0.5, 0.12],
    ];
    notes.forEach(([nx, ny], i) => note(g, v.w * nx, top + h * ny, k * 1.1, swatch[RAINBOW[i]].fill));
  },
  // A tall striped butte and a balloon over the canyon.
  treehouse: (g, v, ground, { top, h, k }) => {
    const base = ground - 100;
    for (const [x, w, tall] of [[0.8, 130, 0.95]] as const) {
      const ht = Math.min(h * tall, 260 * k * tall);
      const cx = v.w * x;
      const ww = w * k;
      g.poly([
        cx - ww / 2 - 16 * k,
        base,
        cx - ww / 2,
        base - ht,
        cx + ww / 2,
        base - ht,
        cx + ww / 2 + 16 * k,
        base,
      ]).fill(0xe07a4e);
      for (let i = 1; i < 4; i++)
        g.rect(cx - ww / 2 - 2, base - ht + (ht * i) / 4, ww + 4, 10 * k).fill(0xf2956b);
      g.rect(cx - ww / 2, base - ht, ww, 10 * k).fill(0xf6b38a);
    }
    balloon(g, v.w * 0.52, top + h * 0.35, k, [swatch.red.fill, swatch.yellow.fill]);
  },
  // A windmill on the far field and a few birds.
  barnyard: (g, v, ground, { top, h, k }) => {
    const x = v.w * 0.84;
    const base = ground - 70;
    const tall = Math.min(h * 0.7, 190 * k);
    g.poly([x - 24 * k, base, x - 14 * k, base - tall, x + 14 * k, base - tall, x + 24 * k, base]).fill(
      white,
    );
    g.poly([x - 20 * k, base - tall, x, base - tall - 30 * k, x + 20 * k, base - tall]).fill(swatch.red.fill);
    const hub = { x, y: base - tall + 6 * k };
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const len = 100 * k;
      const wd = 14 * k;
      g.poly([
        hub.x - s * wd * 0.3,
        hub.y + c * wd * 0.3,
        hub.x + c * len - s * wd,
        hub.y + s * len + c * wd,
        hub.x + c * len,
        hub.y + s * len,
        hub.x + s * wd * 0.3,
        hub.y - c * wd * 0.3,
      ]).fill(toward(wood.fill, white, 0.4));
    }
    g.circle(hub.x, hub.y, 7 * k).fill(wood.line);
    gull(g, v.w * 0.4, top + h * 0.45, k * 0.8);
    gull(g, v.w * 0.48, top + h * 0.38, k * 0.7);
  },
  // A clock tower over the roofs and bunting strung across the street's sky.
  'cozy-village': (g, v, ground, { top, h, k }) => {
    const x = v.w * 0.66;
    const base = ground - 60;
    const tall = Math.min(h * 0.8, 240 * k);
    const w = 54 * k;
    g.rect(x - w / 2, base - tall, w, tall).fill(0xffe6b8);
    g.poly([x - w / 2 - 8 * k, base - tall, x, base - tall - 60 * k, x + w / 2 + 8 * k, base - tall]).fill(
      swatch.blue.fill,
    );
    g.circle(x, base - tall + 34 * k, 18 * k).fill(white);
    g.moveTo(x, base - tall + 34 * k)
      .lineTo(x, base - tall + 22 * k)
      .moveTo(x, base - tall + 34 * k)
      .lineTo(x + 9 * k, base - tall + 34 * k)
      .stroke({ color: 0x2b2b3a, width: 3 * k, cap: 'round' });
    g.roundRect(x - 9 * k, base - 40 * k, 18 * k, 40 * k, 9 * k).fill(wood.fill);
    bunting(g, -10, top + h * 0.45, x - w / 2, base - tall + 60 * k, 50 * k, k);
    bunting(g, x + w / 2, base - tall + 60 * k, v.w + 10, top + h * 0.5, 40 * k, k);
  },
};

/** The rainbow, the trees and the blossom hedge of Rainbow Meadow are drawn with its meadow (`meadowHorizon`). */
export function drawHorizon(g: Graphics, id: LandId, view: View, ground: number): boolean {
  g.clear();
  const draw = HORIZONS[id];
  if (!draw) return false;
  const top = 150;
  const bottom = ground - 90;
  const h = bottom - top;
  if (h < 80) return false;
  draw(g, view, ground, { top, bottom, h, k: Math.max(0.45, Math.min(1, h / 380)) });
  return true;
}
