import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { cutCloud } from '../../art/scenery';
import { label } from '../../ui/text';
import type { Helper, Plan, RainLayout } from './logic';
import { WORD } from './logic';

const GROUND = 0xc9e6a8,
  GROUND_LINE = 0x8fbf6a,
  STONE = 0xd8c9ae,
  STONE_LINE = 0xa8946f,
  WATER = swatch.blue,
  RAIN_CLOUD = 0xb9c4d6,
  RAIN_UNDER = 0x8d9ab0,
  PLANK = swatch.brown.light,
  PLANK_LINE = swatch.brown.line;

/** A leaf about 2r long, turned by `rot`. */
export function leaf(g: Graphics, x: number, y: number, r: number, rot = -0.5, tint = swatch.orange) {
  const c = Math.cos(rot),
    s = Math.sin(rot);
  const pt = (px: number, py: number) => [x + px * c - py * s, y + px * s + py * c] as const;
  const [ax, ay] = pt(-r, 0),
    [bx, by] = pt(r, 0),
    [ux, uy] = pt(0, -r * 0.85),
    [dx, dy] = pt(0, r * 0.85);
  g.moveTo(ax, ay)
    .quadraticCurveTo(ux, uy, bx, by)
    .quadraticCurveTo(dx, dy, ax, ay)
    .closePath()
    .fill(tint.fill)
    .stroke({ width: Math.max(2, r * 0.14), color: tint.line });
  g.moveTo(ax, ay)
    .lineTo(bx, by)
    .stroke({ width: Math.max(1.5, r * 0.08), color: tint.line, cap: 'round' });
  return g;
}

/** A water drop about 2r tall. */
export function drop(g: Graphics, x: number, y: number, r: number) {
  g.moveTo(x, y - r * 1.3)
    .quadraticCurveTo(x + r, y - r * 0.1, x + r * 0.8, y + r * 0.35)
    .quadraticCurveTo(x, y + r * 1.25, x - r * 0.8, y + r * 0.35)
    .quadraticCurveTo(x - r, y - r * 0.1, x, y - r * 1.3)
    .closePath()
    .fill(WATER.fill)
    .stroke({ width: Math.max(2, r * 0.16), color: WATER.line });
  return g;
}

/** A helper picture about `s` across, centred: the dam's log wall, the net on its hoop, the fan's paper blades. */
export function helperArt(h: Helper, s: number, dir: 1 | -1 = 1): Graphics {
  const g = new Graphics();
  const k = s / 100;
  if (h === 'dam') {
    for (let i = 0; i < 3; i++) {
      const y = (-22 + i * 22) * k;
      g.roundRect(-44 * k, y - 10 * k, 88 * k, 20 * k, 10 * k)
        .fill(swatch.brown.fill)
        .stroke({ width: 3 * k, color: swatch.brown.line });
      g.circle(-44 * k + 10 * k, y, 6 * k)
        .fill(swatch.brown.light)
        .stroke({ width: 2 * k, color: swatch.brown.line });
    }
    g.ellipse(-30 * k, 38 * k, 14 * k, 9 * k)
      .fill(STONE)
      .stroke({ width: 2.5 * k, color: STONE_LINE });
    g.ellipse(8 * k, 40 * k, 18 * k, 10 * k)
      .fill(STONE)
      .stroke({ width: 2.5 * k, color: STONE_LINE });
    g.ellipse(36 * k, 37 * k, 11 * k, 8 * k)
      .fill(STONE)
      .stroke({ width: 2.5 * k, color: STONE_LINE });
  } else if (h === 'net') {
    g.moveTo(10 * k, 14 * k)
      .lineTo(40 * k, 46 * k)
      .stroke({ width: 7 * k, color: swatch.brown.line, cap: 'round' });
    g.circle(-8 * k, -6 * k, 34 * k)
      .fill(swatch.teal.light)
      .stroke({ width: 5 * k, color: swatch.teal.line });
    for (let i = -2; i <= 2; i++) {
      g.moveTo(-8 * k + i * 12 * k, -38 * k)
        .lineTo(-8 * k + i * 12 * k, 26 * k)
        .stroke({ width: 1.6 * k, color: swatch.teal.line, alpha: 0.7 });
      g.moveTo(-40 * k, -6 * k + i * 12 * k)
        .lineTo(24 * k, -6 * k + i * 12 * k)
        .stroke({ width: 1.6 * k, color: swatch.teal.line, alpha: 0.7 });
    }
    g.circle(-8 * k, -6 * k, 34 * k).stroke({ width: 5 * k, color: swatch.teal.line });
  } else {
    g.moveTo(0, 6 * k)
      .lineTo(0, 46 * k)
      .stroke({ width: 7 * k, color: swatch.brown.line, cap: 'round' });
    const tints = [swatch.pink, swatch.yellow, swatch.purple, swatch.teal];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.3;
      const c = Math.cos(a),
        sn = Math.sin(a);
      const r = 34 * k;
      g.poly([0, -6 * k, c * r - sn * 14 * k, -6 * k + sn * r + c * 14 * k, c * r, -6 * k + sn * r])
        .fill(tints[i].fill)
        .stroke({ width: 3 * k, color: tints[i].line, join: 'round' });
    }
    g.circle(0, -6 * k, 7 * k)
      .fill(cream)
      .stroke({ width: 2.5 * k, color: swatch.brown.line });
    // Puffs of air the way it blows.
    for (let i = 0; i < 3; i++) {
      const y = (-26 + i * 18) * k;
      const x0 = dir * 44 * k;
      g.moveTo(x0, y)
        .quadraticCurveTo(x0 + dir * 8 * k, y - 6 * k, x0 + dir * 16 * k, y)
        .stroke({ width: 3 * k, color: swatch.blue.line, cap: 'round', alpha: 0.8 });
    }
  }
  return g;
}

/** A helper card for the book: its picture over its word, on cream paper. */
export function bookCard(h: Helper, w: number, hh: number, dir: 1 | -1) {
  const c = new Container();
  const g = new Graphics()
    .roundRect(-w / 2, -hh / 2, w, hh, 18)
    .fill(cream)
    .stroke({ width: 4, color: swatch.brown.line });
  c.addChild(g);
  const pic = helperArt(h, hh * 0.62, dir);
  pic.position.set(-w * 0.2, 0);
  c.addChild(pic);
  const t = label(WORD[h], Math.min(36, hh * 0.34));
  t.position.set(w * 0.22, 0);
  c.addChild(t);
  return c;
}

/** A letter tile from the rack, or an empty space of the word line. */
export function tileArt(letter: string | null, s: number, glow = false) {
  const c = new Container();
  const g = new Graphics();
  if (letter === null) {
    g.roundRect(-s / 2 + 4, -s / 2 + 4, s - 8, s - 8, 16)
      .fill({ color: cream, alpha: 0.55 })
      .stroke({ width: 4, color: swatch.brown.light });
    c.addChild(g);
    return c;
  }
  g.roundRect(-s / 2, -s / 2 + 5, s, s - 5, 18).fill(swatch.brown.line);
  g.roundRect(-s / 2, -s / 2, s, s - 5, 18)
    .fill(glow ? swatch.yellow.light : cream)
    .stroke({ width: 4, color: swatch.brown.line });
  c.addChild(g);
  const t = label(letter, s * 0.5, ink);
  t.y = -3;
  c.addChild(t);
  return c;
}

/** A build circle: a pale patch of ground with a dashed ring. */
export function spotArt(s: number) {
  const g = new Graphics();
  g.circle(0, 0, s / 2 - 4).fill({ color: 0xf3ead2, alpha: 0.85 });
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2,
      a1 = a0 + (Math.PI * 2) / n / 2;
    g.moveTo(Math.cos(a0) * (s / 2 - 4), Math.sin(a0) * (s / 2 - 4))
      .arc(0, 0, s / 2 - 4, a0, a1)
      .stroke({ width: 5, color: swatch.brown.line, cap: 'round' });
  }
  return g;
}

/** The rain cloud to tap, about w × h. */
export function cloudArt(w: number, h: number) {
  const g = new Graphics();
  const k = Math.min(w / 200, h / 110);
  cutCloud(g, 0, -6 * k, k, RAIN_CLOUD, RAIN_UNDER);
  for (let i = 0; i < 4; i++) drop(g, (-54 + i * 36) * k, (46 + (i % 2) * 10) * k, 7 * k);
  return g;
}

/** A little round friend who wants to cross the path, about `s` tall. */
export function friendArt(s: number, tint = swatch.pink) {
  const g = new Graphics();
  const k = s / 100;
  g.ellipse(-16 * k, -34 * k, 9 * k, 20 * k)
    .fill(tint.fill)
    .stroke({ width: 3 * k, color: tint.line });
  g.ellipse(14 * k, -34 * k, 9 * k, 20 * k)
    .fill(tint.fill)
    .stroke({ width: 3 * k, color: tint.line });
  g.circle(0, 8 * k, 34 * k)
    .fill(tint.fill)
    .stroke({ width: 4 * k, color: tint.line });
  g.circle(-11 * k, 2 * k, 4 * k).fill(ink);
  g.circle(11 * k, 2 * k, 4 * k).fill(ink);
  g.moveTo(-7 * k, 16 * k)
    .quadraticCurveTo(0, 22 * k, 7 * k, 16 * k)
    .stroke({ width: 3 * k, color: ink, cap: 'round' });
  return g;
}

/** The garden: ground, each lane's stream or leaf track from the cloud to the path, the path's stones and a picnic blanket. */
export function gardenArt(l: RainLayout, plan: Plan) {
  const g = new Graphics();
  const { scene } = l;
  const x0 = scene.x - scene.w / 2,
    y0 = scene.y - scene.h / 2;
  g.roundRect(x0, y0, scene.w, scene.h, 28).fill(GROUND).stroke({ width: 5, color: GROUND_LINE });
  const laneW = scene.w / plan.lanes.length;
  const top = l.cloud.y + l.cloud.h / 2 - 6;
  plan.lanes.forEach((t, i) => {
    const x = l.laneX[i];
    if (t === 'water') {
      // A stream bed: a wavy blue ribbon from under the cloud to the path.
      const pts: number[] = [];
      const steps = 12;
      for (let j = 0; j <= steps; j++) {
        const y = top + ((l.pathY - 30 - top) * j) / steps;
        pts.push(x + Math.sin(j * 1.3) * 8, y);
      }
      for (let j = 0; j < pts.length - 2; j += 2)
        g.moveTo(pts[j], pts[j + 1])
          .lineTo(pts[j + 2], pts[j + 3])
          .stroke({ width: 26, color: WATER.light, cap: 'round' });
      for (let j = 0; j < pts.length - 2; j += 2)
        g.moveTo(pts[j], pts[j + 1])
          .lineTo(pts[j + 2], pts[j + 3])
          .stroke({ width: 8, color: WATER.fill, cap: 'round', alpha: 0.6 });
    } else {
      // A breezy track: three drifting leaves and dashes of wind.
      for (let j = 0; j < 3; j++) {
        const y = top + 40 + j * ((l.pathY - top - 120) / 3);
        leaf(g, x + (j % 2 ? 14 : -14), y, 13, -0.4 + j * 0.5, j % 2 ? swatch.yellow : swatch.orange);
        g.moveTo(x - laneW * 0.28, y + 24)
          .quadraticCurveTo(x, y + 14, x + laneW * 0.28, y + 26)
          .stroke({ width: 3, color: GROUND_LINE, cap: 'round', alpha: 0.8 });
      }
    }
  });
  if (l.bridge) bridgeArt(g, l.bridge);
  // The path: a band of stones across the garden, from the friend on one side to the blanket on the other.
  const py = l.pathY;
  g.roundRect(x0 + 16, py - 26, scene.w - 32, 52, 26)
    .fill(0xe8dcbf)
    .stroke({ width: 3, color: STONE_LINE });
  const stones = Math.max(4, Math.round((scene.w - 60) / 70));
  for (let i = 0; i < stones; i++) {
    const x = x0 + 40 + ((scene.w - 150) * i) / (stones - 1);
    g.ellipse(x, py + (i % 2 ? 3 : -3), 24, 15)
      .fill(STONE)
      .stroke({ width: 3, color: STONE_LINE });
  }
  // The picnic blanket at the far end.
  const bx = x0 + scene.w - 56,
    by = py;
  g.roundRect(bx - 40, by - 20, 80, 40, 8)
    .fill(swatch.red.light)
    .stroke({ width: 3, color: swatch.red.line });
  for (let i = -1; i <= 1; i++)
    g.moveTo(bx + i * 20, by - 20)
      .lineTo(bx + i * 20, by + 20)
      .stroke({ width: 3, color: swatch.red.fill, alpha: 0.7 });
  return g;
}

/** The bridge on a two-path layout: planks across its lanes, with a rail and a post at each end. */
function bridgeArt(g: Graphics, b: { x: number; y: number; w: number; h: number }) {
  const x0 = b.x - b.w / 2,
    y0 = b.y - b.h / 2;
  g.roundRect(x0, y0, b.w, b.h, 10).fill(PLANK).stroke({ width: 3, color: PLANK_LINE });
  const planks = Math.max(3, Math.round(b.w / 28));
  for (let i = 1; i < planks; i++) {
    const x = x0 + (b.w * i) / planks;
    g.moveTo(x, y0 + 4)
      .lineTo(x, y0 + b.h - 4)
      .stroke({ width: 2, color: PLANK_LINE, alpha: 0.6 });
  }
  g.moveTo(x0 + 6, y0 - 12)
    .lineTo(x0 + b.w - 6, y0 - 12)
    .stroke({ width: 4, color: PLANK_LINE, cap: 'round' });
  for (const x of [x0 + 6, x0 + b.w - 6])
    g.moveTo(x, y0 - 18)
      .lineTo(x, y0 + b.h + 6)
      .stroke({ width: 6, color: PLANK_LINE, cap: 'round' });
}

/** A puddle on the path. */
export function puddleArt(r: number) {
  return new Graphics()
    .ellipse(0, 0, r, r * 0.42)
    .fill({ color: WATER.light })
    .stroke({ width: 3, color: WATER.line });
}

/** The island and sticker picture: the rain cloud over a little dam. */
export function iconArt(h: Helper = 'dam') {
  const c = new Container();
  const g = new Graphics();
  g.circle(0, 0, 56).fill(GROUND).stroke({ width: 4, color: GROUND_LINE });
  cutCloud(g, 0, -26, 0.36, RAIN_CLOUD, RAIN_UNDER);
  drop(g, -14, 2, 6);
  drop(g, 12, 8, 6);
  c.addChild(g);
  const pic = helperArt(h, 48);
  pic.position.set(0, 28);
  c.addChild(pic);
  return c;
}
