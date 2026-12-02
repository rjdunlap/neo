import { Container, Graphics } from 'pixi.js';
import type { HubIcon } from '../../games/types';
import { sfx } from '../../audio/sfx';
import { cream, ink, swatch, wood } from '../palette';
import {
  block,
  bloom,
  boat,
  dim,
  drum,
  lantern,
  lit,
  PlaceIcon,
  post,
  text,
  tuft,
} from '../place-objects/kit';
import { band, farHills, piece, Poke, roundTree, sprinkle, stars, type SceneArt } from './kit';

/**
 * Lantern Lake as scenes ("Next door", the scene pass of 2026-12-02): the lake at dusk under the land's lilac sky, the
 * boathouse lawn, the cottage garden, the lookout under the stars and the market. Each draws its ground and set pieces;
 * the games stand in them (`PLACE_SCENES`), some drawn here as part of the scene (`LAKE_THINGS`).
 */

const WATER = 0x86bde8;
const WATER_FAR = 0x74aee0;
const SAND = 0xead39a;
const GRASS = 0xa8dc8f;
const GRASS_NEAR = 0x9bd47e;
const HILLS = [0xb9c8f2, 0x9ec3e6];
const LANTERN_COLORS = [swatch.orange, swatch.yellow, swatch.pink] as const;

/** The lake's water from the far shore at `top` down to the near bank at `bank`, with the sky's light lying on it. */
function lakeWater(
  g: Graphics,
  v: { w: number; h: number },
  top: number,
  bank: number,
  u: number,
  seed: number,
) {
  g.rect(-10, top, v.w + 20, bank - top + 20).fill(WATER);
  g.rect(-10, top, v.w + 20, 16 * u).fill(WATER_FAR);
  sprinkle(g, seed, { x: 0, y: top + 30 * u, w: v.w, h: bank - top - 50 * u }, 14, (g, x, y, rng) => {
    g.roundRect(x, y, rng.range(30, 80) * u, 4 * u, 2 * u).fill({ color: 0xffe9c4, alpha: 0.55 });
  });
}

/** Grass from the bank to the foot of the view, a sandy edge along the water. */
function bankAndGrass(g: Graphics, v: { w: number; h: number }, bank: number, u: number) {
  band(g, v, bank - 8 * u, 6 * u, 3, 0.6, SAND);
  band(g, v, bank + 10 * u, 6 * u, 3, 0.9, GRASS);
  band(g, v, bank + (v.h - bank) * 0.45, 8 * u, 2, 2.2, GRASS_NEAR);
}

/** A lantern on a crooked post, its foot at (x, y). */
function lanternPost(g: Graphics, x: number, y: number, u: number, c: (typeof LANTERN_COLORS)[number]) {
  g.rect(x - 4 * u, y - 96 * u, 8 * u, 96 * u).fill(wood.line);
  g.rect(x - 4 * u, y - 96 * u, 28 * u, 6 * u).fill(wood.line);
  g.circle(x + 20 * u, y - 66 * u, 26 * u).fill({ color: c.light, alpha: 0.45 });
  g.roundRect(x + 9 * u, y - 82 * u, 22 * u, 30 * u, 9 * u).fill(c.fill);
  g.rect(x + 13 * u, y - 86 * u, 14 * u, 5 * u).fill(ink);
}

function reeds(g: Graphics, x: number, y: number, u: number) {
  for (const [dx, h, lean] of [
    [-12, 46, -6],
    [-4, 56, -2],
    [5, 50, 3],
    [13, 40, 8],
  ])
    g.poly([x + (dx - 2) * u, y, x + (dx + lean) * u, y - h * u, x + (dx + 2) * u, y]).fill(
      swatch.green.line,
    );
  g.roundRect(x - 6 * u, y - 54 * u, 6 * u, 16 * u, 3 * u).fill(0x8a5a3a);
  g.roundRect(x + 11 * u, y - 40 * u, 6 * u, 14 * u, 3 * u).fill(0x8a5a3a);
}

function firefly(g: Graphics, x: number, y: number, u: number) {
  g.circle(x, y, 9 * u).fill({ color: 0xfff2a8, alpha: 0.35 });
  g.circle(x, y, 3 * u).fill(0xfff2a8);
}

/** The lake itself: far hills, wide still water, and a bank with reeds, a jetty and lanterns on posts. */
const lake: SceneArt = {
  draw(g, v, ground, u, tall) {
    const bank = v.h * (tall ? 0.69 : 0.74);
    farHills(g, v, ground - 50 * u, ground + 10, HILLS, u);
    lakeWater(g, v, ground, bank, u, 41);
    // Lanterns' light lying on the water.
    sprinkle(g, 43, { x: 0, y: ground + 60 * u, w: v.w, h: bank - ground - 100 * u }, 6, (g, x, y) => {
      g.ellipse(x, y, 16 * u, 5 * u).fill({ color: swatch.orange.light, alpha: 0.6 });
    });
    bankAndGrass(g, v, bank, u);
    // The jetty runs from the harbour's crates out on the water back to the near bank, widening as it comes.
    const jx = v.w * (tall ? 0.76 : 0.75);
    const jy = v.h * (tall ? 0.67 : 0.7);
    const reach = bank + 50 * u - jy;
    for (let k = 0; k < 7; k++) {
      const t = k / 6;
      const w = (150 + 50 * t) * u;
      const y = jy + 4 * u + t * reach;
      const x = jx + t * 30 * u;
      g.poly([x - w / 2, y + 14 * u, x + w / 2, y + 14 * u, x + w / 2 - 4 * u, y, x - w / 2 + 4 * u, y]).fill(
        k % 2 ? wood.light : wood.fill,
      );
    }
    sprinkle(g, 47, { x: 20, y: bank + 20 * u, w: v.w - 40, h: v.h - bank - 160 * u }, 10, (g, x, y) =>
      tuft(g, x, y, 1.3 * u, swatch.green.line),
    );
    reeds(g, v.w * 0.08, bank + 10 * u, u);
    reeds(g, v.w * 0.92, bank + 6 * u, 1.1 * u);
    reeds(g, v.w * 0.4, bank + 16 * u, 0.9 * u);
    lanternPost(g, v.w * (tall ? 0.06 : 0.04), bank + (tall ? 120 : 90) * u, u, LANTERN_COLORS[0]);
    lanternPost(g, v.w * (tall ? 0.9 : 0.96), bank + (tall ? 200 : 110) * u, u, LANTERN_COLORS[2]);
    sprinkle(g, 53, { x: 30, y: bank + 40 * u, w: v.w - 60, h: v.h - bank - 120 * u }, 7, (g, x, y) =>
      firefly(g, x, y, u),
    );
  },
  pokes: [
    // A rowboat moored out on the water, bobbing; poked, it splashes.
    () =>
      new Poke(
        piece((g) => {
          g.ellipse(0, 4, 54, 7).fill({ color: WATER_FAR, alpha: 0.9 });
          g.poly([-50, -18, 50, -18, 34, 4, -34, 4]).fill(wood.fill);
          g.rect(-44, -12, 88, 4).fill(wood.light);
          g.poly([-26, -40, 24, -6, 20, -2, -30, -36]).fill(wood.line);
        }),
        () => sfx.splash(),
        'bob',
      ),
    // A frog on a lily pad at the water's edge; poked, it hops and croaks.
    () =>
      new Poke(
        piece((g) => {
          g.ellipse(0, -4, 40, 12).fill(swatch.green.fill);
          g.poly([0, -4, 40, -10, 36, 2]).fill(GRASS);
          g.ellipse(-4, -20, 20, 14).fill(0x5fb84a);
          g.circle(-14, -32, 7).fill(0x5fb84a).circle(4, -32, 7).fill(0x5fb84a);
          g.circle(-14, -33, 3).fill(ink).circle(4, -33, 3).fill(ink);
          g.moveTo(-12, -18).quadraticCurveTo(-4, -12, 4, -18).stroke({ width: 2, color: ink });
        }),
        () => sfx.ribbit(),
        'hop',
      ),
  ],
};

/** The boathouse lawn: a strip of lake, the boathouse standing on its bank, lights strung over the lawn. */
const boathouse: SceneArt = {
  draw(g, v, ground, u, tall) {
    const bank = ground + v.h * (tall ? 0.07 : 0.1);
    farHills(g, v, ground - 50 * u, ground + 10, HILLS, u);
    lakeWater(g, v, ground, bank, u, 61);
    bankAndGrass(g, v, bank, u);
    // The boathouse at the back on the left, its blue roof, its doors to the water and a window.
    const bx = v.w * (tall ? 0.08 : 0.06);
    const bw = (tall ? 340 : 300) * u;
    const by = bank + 50 * u;
    const bh = 170 * u;
    g.rect(bx + 20 * u, by - 10 * u, bw - 40 * u, 24 * u).fill(wood.line);
    g.rect(bx, by - bh, bw, bh).fill(0xe8c48c);
    for (let k = 1; k < 7; k++) g.rect(bx, by - bh + k * 24 * u, bw, 3 * u).fill(dim(0xe8c48c, 0.08));
    g.poly([bx - 24 * u, by - bh, bx + bw / 2, by - bh - 110 * u, bx + bw + 24 * u, by - bh]).fill(
      swatch.blue.fill,
    );
    g.poly([
      bx - 24 * u,
      by - bh,
      bx + bw / 2,
      by - bh - 110 * u,
      bx + bw / 2,
      by - bh - 96 * u,
      bx,
      by - bh + 4 * u,
    ]).fill(lit(swatch.blue.fill, 0.12));
    g.roundRect(bx + bw * 0.12, by - bh * 0.78, bw * 0.34, bh * 0.78, 40 * u).fill(0x7a5236);
    g.roundRect(bx + bw * 0.6, by - bh * 0.78, bw * 0.24, bh * 0.36, 6 * u).fill(swatch.yellow.light);
    g.rect(bx + bw * 0.72 - 2 * u, by - bh * 0.78, 4 * u, bh * 0.36).fill(wood.line);
    // Lights strung across the lawn between two poles.
    const sy = bank + (tall ? 70 : 40) * u;
    const left = v.w * 0.56;
    const right = v.w * 0.97;
    post(g, left, sy + 120 * u, 140 * u, 10 * u);
    post(g, right, sy + 110 * u, 130 * u, 10 * u);
    g.moveTo(left, sy - 20 * u)
      .quadraticCurveTo((left + right) / 2, sy + 30 * u, right, sy - 20 * u)
      .stroke({ width: 3 * u, color: wood.line });
    for (let k = 1; k < 8; k++) {
      const t = k / 8;
      const x = left + (right - left) * t;
      const y = sy - 20 * u + 50 * u * t * (1 - t) * 2;
      const c = LANTERN_COLORS[k % 3];
      g.circle(x, y + 10 * u, 12 * u).fill({ color: c.light, alpha: 0.5 });
      g.circle(x, y + 10 * u, 6 * u).fill(c.fill);
    }
    sprinkle(g, 67, { x: 20, y: bank + 80 * u, w: v.w - 40, h: v.h - bank - 200 * u }, 12, (g, x, y, rng) =>
      rng.range(0, 1) < 0.5
        ? tuft(g, x, y, 1.2 * u, swatch.green.line)
        : bloom(g, x, y, [swatch.pink.fill, swatch.yellow.fill, 0xffffff][Math.floor(rng.range(0, 3))], u),
    );
    lanternPost(g, v.w * 0.94, v.h * (tall ? 0.6 : 0.62), u, LANTERN_COLORS[1]);
  },
  pokes: [
    // A gull on the boathouse roof; poked, it flaps and calls.
    () =>
      new Poke(
        piece((g) => {
          g.ellipse(0, -16, 20, 13).fill(0xffffff);
          g.circle(14, -30, 9).fill(0xffffff);
          g.poly([22, -31, 34, -28, 22, -25]).fill(swatch.orange.fill);
          g.circle(16, -32, 2).fill(ink);
          g.poly([-6, -20, -30, -34, -16, -12]).fill(0xd9dde6);
          g.rect(-4, -4, 3, 6).fill(swatch.orange.fill).rect(4, -4, 3, 6).fill(swatch.orange.fill);
        }),
        () => sfx.gull(),
        'hop',
      ),
  ],
};

/** The cottage garden: a hedge on the skyline, a cottage with a red roof, a tree with a bird in it. */
const garden: SceneArt = {
  draw(g, v, ground, u, tall) {
    farHills(g, v, ground - 50 * u, ground + 10, HILLS, u);
    band(g, v, ground, 8 * u, 4, 0.3, 0x86c46a);
    band(g, v, ground + 36 * u, 6 * u, 3, 1.1, GRASS);
    band(g, v, ground + (v.h - ground) * 0.5, 8 * u, 2, 2.4, GRASS_NEAR);
    // The cottage, back in the middle.
    const cx = v.w * (tall ? 0.48 : 0.5);
    const cy = ground + (tall ? 90 : 70) * u;
    const cw = 240 * u;
    const ch = 130 * u;
    g.rect(cx - cw / 2, cy - ch, cw, ch).fill(cream);
    g.poly([cx - cw / 2 - 20 * u, cy - ch, cx, cy - ch - 100 * u, cx + cw / 2 + 20 * u, cy - ch]).fill(
      swatch.red.fill,
    );
    g.rect(cx + cw * 0.22, cy - ch - 90 * u, 26 * u, 50 * u).fill(0xb9a08a);
    g.roundRect(cx - 24 * u, cy - 84 * u, 48 * u, 84 * u, 22 * u).fill(0x7a5236);
    g.roundRect(cx - cw * 0.4, cy - 96 * u, 56 * u, 46 * u, 6 * u).fill(swatch.yellow.light);
    g.roundRect(cx + cw * 0.17, cy - 96 * u, 56 * u, 46 * u, 6 * u).fill(swatch.yellow.light);
    // Its little garden path of stepping stones toward the near grass.
    for (let k = 0; k < 4; k++)
      g.ellipse(cx + k * 6 * u, cy + (18 + k * 34) * u, (22 + k * 5) * u, (8 + k * 2) * u).fill(0xd9d2c3);
    roundTree(g, v.w * (tall ? 0.86 : 0.62), ground + (tall ? 130 : 60) * u, 1.6 * u);
    roundTree(g, v.w * (tall ? 0.1 : 0.04), ground + 70 * u, 1.3 * u, 0x5fae4a);
    sprinkle(
      g,
      71,
      { x: 20, y: ground + 150 * u, w: v.w - 40, h: v.h - ground - 280 * u },
      16,
      (g, x, y, rng) =>
        rng.range(0, 1) < 0.4
          ? tuft(g, x, y, 1.2 * u, swatch.green.line)
          : bloom(g, x, y, [swatch.pink.fill, swatch.purple.fill, 0xffffff][Math.floor(rng.range(0, 3))], u),
    );
  },
  pokes: [
    // A bluebird in the tree; poked, it hops and chirps.
    () =>
      new Poke(
        piece((g) => {
          g.ellipse(0, -14, 16, 12).fill(swatch.blue.fill);
          g.circle(10, -24, 8).fill(swatch.blue.fill);
          g.poly([17, -25, 26, -23, 17, -20]).fill(swatch.yellow.fill);
          g.circle(12, -26, 2).fill(ink);
          g.ellipse(2, -10, 9, 6).fill(swatch.orange.light);
        }),
        () => sfx.chirp(),
        'hop',
      ),
  ],
};

/** The lookout under the stars: a dark sky, a rocky ridge, and a stream cut through it that the bridge crosses. */
const lookout: SceneArt = {
  night: true,
  draw(g, v, ground, u, tall) {
    stars(g, v, ground - 40 * u, 83);
    farHills(g, v, ground - 50 * u, ground + 10, [0x7d86b8, 0x6c79a8], u);
    band(g, v, ground, 10 * u, 3, 0.8, 0x8fae7a);
    band(g, v, ground + 50 * u, 8 * u, 2, 1.6, 0x86b874);
    // The stream runs across, under the bridge.
    const sy = v.h * (tall ? 0.53 : 0.62);
    const pts: number[] = [];
    for (let x = -10; x <= v.w + 10; x += 12) pts.push(x, sy - 22 * u + Math.sin(x / 90) * 8 * u);
    for (let x = v.w + 10; x >= -10; x -= 12) pts.push(x, sy + 26 * u + Math.sin(x / 70) * 8 * u);
    g.poly(pts).fill(0x6f9fd4);
    sprinkle(g, 89, { x: 0, y: sy - 8 * u, w: v.w, h: 20 * u }, 6, (g, x, y) =>
      g.roundRect(x, y, 30 * u, 3 * u, 1.5 * u).fill({ color: 0xfff2c8, alpha: 0.6 }),
    );
    band(g, v, sy + 40 * u, 6 * u, 3, 2.1, 0x7fae6c);
    // Grey rocks along the ridge.
    sprinkle(g, 97, { x: 20, y: ground + 30 * u, w: v.w - 40, h: 60 * u }, 5, (g, x, y, rng) => {
      const r = rng.range(18, 34) * u;
      g.ellipse(x, y, r, r * 0.6).fill(0xa9aebc);
      g.ellipse(x - r * 0.2, y - r * 0.15, r * 0.5, r * 0.25).fill(0xc4c9d4);
    });
    sprinkle(g, 101, { x: 20, y: sy + 70 * u, w: v.w - 40, h: v.h - sy - 200 * u }, 10, (g, x, y) =>
      tuft(g, x, y, 1.2 * u, 0x4f8a45),
    );
    sprinkle(g, 103, { x: 30, y: sy + 60 * u, w: v.w - 60, h: v.h - sy - 160 * u }, 8, (g, x, y) =>
      firefly(g, x, y, u),
    );
  },
  pokes: [
    // The moon; poked, it twinkles.
    () =>
      new Poke(
        piece((g) => {
          g.circle(0, -40, 60).fill({ color: 0xfff6c8, alpha: 0.18 });
          g.circle(0, -40, 36).fill(0xfff2b8);
          g.circle(14, -50, 30).fill(0x4b4f86);
        }),
        () => sfx.sparkle(),
        'rock',
      ),
  ],
};

/** The market: roofs on the skyline, a cobbled square, bunting across it. */
const market: SceneArt = {
  draw(g, v, ground, u, tall) {
    farHills(g, v, ground - 50 * u, ground + 10, HILLS, u);
    // Roofs of the village behind the square.
    for (let k = 0; k < 6; k++) {
      const x = v.w * (k / 5) - 40 * u;
      const w = 120 * u;
      const h = (60 + (k % 3) * 20) * u;
      const c = [swatch.red.fill, swatch.orange.fill, swatch.teal.fill][k % 3];
      g.rect(x, ground - h + 20 * u, w, h).fill(k % 2 ? cream : 0xf3e0c2);
      g.poly([
        x - 10 * u,
        ground - h + 20 * u,
        x + w / 2,
        ground - h - 40 * u,
        x + w + 10 * u,
        ground - h + 20 * u,
      ]).fill(c);
      g.roundRect(x + w * 0.38, ground - h + 46 * u, w * 0.24, 26 * u, 4 * u).fill(swatch.yellow.light);
    }
    band(g, v, ground + 20 * u, 4 * u, 2, 0.4, 0xe6d8bf);
    // Cobbles.
    sprinkle(g, 107, { x: 0, y: ground + 60 * u, w: v.w, h: v.h - ground - 80 * u }, 30, (g, x, y) =>
      g.ellipse(x, y, 24 * u, 9 * u).fill({ color: 0xd6c6a8, alpha: 0.6 }),
    );
    // Bunting across the top of the square.
    const by = ground + (tall ? 40 : 30) * u;
    g.moveTo(0, by)
      .quadraticCurveTo(v.w / 2, by + 70 * u, v.w, by)
      .stroke({ width: 3 * u, color: wood.line });
    for (let k = 1; k < 14; k++) {
      const t = k / 14;
      const x = v.w * t;
      const y = by + 70 * u * 2 * t * (1 - t);
      const c = [swatch.red.fill, swatch.yellow.fill, swatch.blue.fill, swatch.green.fill][k % 4];
      g.poly([x - 12 * u, y, x + 12 * u, y, x, y + 26 * u]).fill(c);
    }
  },
  pokes: [
    // The square's bell on its post; poked, it rings.
    () =>
      new Poke(
        piece((g) => {
          g.rect(-4, -120, 8, 120).fill(wood.line);
          g.rect(-30, -124, 60, 8).fill(wood.line);
          g.poly([-18, -70, -12, -108, 12, -108, 18, -70]).fill(swatch.yellow.fill);
          g.ellipse(0, -70, 20, 6).fill(swatch.yellow.line);
          g.circle(0, -64, 5).fill(ink);
        }),
        () => sfx.bell(4),
        'rock',
      ),
  ],
};

export const LAKE_SCENE_ART: Record<string, SceneArt> = { lake, boathouse, garden, lookout, market };

// ---------------------------------------------------------------------------------------------------------------------
// The games drawn as part of a scene, each its foot at (0, 0), at the size it stands in its scene.

/** Lantern Lights: paper lanterns floating up into the evening sky. */
function skyLanterns(): HubIcon {
  const c = new Container();
  const at: [number, number, number][] = [
    [-110, -30, 20],
    [-40, -120, 26],
    [30, -50, 22],
    [100, -130, 18],
    [140, -20, 16],
  ];
  const parts = at.map(([x, y, r], i) => {
    const l = lantern(r);
    l.removeChildAt(0).destroy();
    const g = new Graphics();
    const col = LANTERN_COLORS[i % 3];
    g.circle(0, 0, r * 2.2).fill({ color: col.light, alpha: 0.35 });
    g.ellipse(0, 0, r, r * 1.25).fill(col.fill);
    g.ellipse(0, 0, r * 0.45, r).fill(lit(col.fill, 0.35));
    g.rect(-r * 0.5, -r * 1.3, r, 5).fill(ink);
    g.rect(-r * 0.5, r * 1.15, r, 5).fill(ink);
    l.addChild(g);
    l.position.set(x, y - r * 1.3);
    c.addChild(l);
    return l;
  });
  return new PlaceIcon(c, parts, 0.1);
}

/** Island Bridges: two little islands out on the water with numbered flags, a plank bridge between them. */
function waterIslands(): HubIcon {
  const g = new Graphics();
  g.ellipse(0, -10, 150, 26).fill({ color: lit(WATER, 0.18), alpha: 0.9 });
  drum(g, -66, -4, 52, 22, SAND, swatch.green.fill);
  drum(g, 70, -20, 46, 22, SAND, swatch.green.fill);
  roundTree(g, -82, -34, 0.55);
  for (let k = 0; k < 8; k++) {
    const t = k / 7;
    g.rect(-24 + 54 * t - 4, -44 - 12 * t + Math.sin(t * Math.PI) * 5 - 7, 9, 15).fill(
      k % 2 ? wood.fill : wood.light,
    );
  }
  const c = new Container();
  const flag = (x: number, y: number, n: string) => {
    post(g, x, y, 76, 7);
    g.poly([x + 3, y - 76, x + 48, y - 63, x + 3, y - 50]).fill(cream);
    c.addChild(text(n, 22, x + 19, y - 63));
  };
  c.addChildAt(g, 0);
  flag(-40, -36, '3');
  flag(82, -52, '2');
  return new PlaceIcon(c);
}

function duckling(s: number): Container {
  return piece((g) => {
    g.ellipse(0, 2, 22 * s, 4 * s).fill({ color: lit(WATER, 0.25), alpha: 0.9 });
    g.ellipse(0, -9 * s, 16 * s, 10 * s).fill(swatch.yellow.fill);
    g.circle(10 * s, -21 * s, 9 * s).fill(swatch.yellow.fill);
    g.poly([18 * s, -22 * s, 27 * s, -19 * s, 18 * s, -16 * s]).fill(swatch.orange.fill);
    g.circle(12 * s, -23 * s, 2 * s).fill(ink);
    g.poly([-16 * s, -12 * s, -24 * s, -17 * s, -13 * s, -5 * s]).fill(swatch.yellow.line);
  });
}

/** Pond Conga: a mother duck leading her ducklings in a line across the lake, past a lily pad. */
function duckLine(): HubIcon {
  const c = new Container();
  const pad = new Graphics();
  pad.ellipse(120, -6, 30, 10).fill(swatch.green.fill);
  pad.poly([120, -6, 150, -12, 148, -2]).fill(WATER);
  bloom(pad, 116, -2, swatch.pink.fill, 1);
  c.addChild(pad);
  const ducks = [
    [70, -8, 1.4],
    [20, -4, 1],
    [-24, 0, 0.95],
    [-66, 4, 0.9],
    [-106, 8, 0.85],
  ].map(([x, y, s]) => {
    const d = duckling(s);
    d.position.set(x, y);
    c.addChild(d);
    return d;
  });
  return new PlaceIcon(c, ducks, 0.08);
}

/** Tide Tables: a tall tide post standing in the water, marked in steps, a little boat tied to it. */
function tideMark(): HubIcon {
  const g = new Graphics();
  g.ellipse(0, -4, 70, 12).fill({ color: lit(WATER, 0.2), alpha: 0.9 });
  g.rect(-14, -210, 28, 206).fill(cream);
  g.rect(8, -210, 6, 206).fill(dim(cream, 0.15));
  for (let k = 0; k < 9; k++) g.rect(-14, -196 + k * 22, k % 2 ? 12 : 20, 5).fill(swatch.blue.line);
  g.ellipse(0, -212, 14, 5).fill(lit(cream, 0.4));
  const c = new Container();
  c.addChild(g);
  const b = boat();
  b.scale.set(1.3);
  b.position.set(50, -2);
  c.addChild(b);
  return new PlaceIcon(c, [b], 0.07);
}

/** Species Comeback: turtles sunning on a log in the shallows, reeds behind. */
function turtleLog(): HubIcon {
  const g = new Graphics();
  g.ellipse(0, -2, 120, 14).fill({ color: lit(WATER, 0.2), alpha: 0.9 });
  reeds(g, -96, -4, 1);
  g.roundRect(-90, -34, 180, 30, 15).fill(wood.fill);
  g.ellipse(88, -19, 10, 15).fill(wood.light);
  g.ellipse(88, -19, 5, 8).fill(wood.line);
  const turtle = (x: number, y: number, s: number, shell: number) => {
    g.ellipse(x + 26 * s, y - 10 * s, 11 * s, 8 * s).fill(0x8fcf74);
    g.circle(x + 29 * s, y - 12 * s, 2 * s).fill(ink);
    g.ellipse(x, y - 12 * s, 28 * s, 18 * s).fill(shell);
    g.ellipse(x, y - 15 * s, 16 * s, 10 * s).fill(lit(shell, 0.2));
    g.ellipse(x - 18 * s, y - 2 * s, 7 * s, 5 * s)
      .fill(0x8fcf74)
      .ellipse(x + 16 * s, y - 2 * s, 7 * s, 5 * s)
      .fill(0x8fcf74);
  };
  turtle(-36, -30, 1.15, 0x6aa06a);
  turtle(36, -30, 0.9, 0xb08a5a);
  return new PlaceIcon(g);
}

/** Harbor Orders: the end of the jetty, crates and a barrel waiting to go out, the order pinned on a post. */
function harbourEnd(): HubIcon {
  const g = new Graphics();
  g.poly([-120, 0, 110, 0, 130, -40, -100, -40]).fill(wood.fill);
  for (let k = 0; k < 6; k++) g.rect(-110 + k * 40, -40, 3, 40).fill(dim(wood.fill, 0.12));
  g.rect(-120, 0, 230, 14).fill(wood.line);
  drum(g, 76, -14, 26, 58, swatch.blue.fill);
  g.rect(50, -58, 52, 5).fill(swatch.blue.line).rect(50, -36, 52, 5).fill(swatch.blue.line);
  block(g, -80, -12, 76, 56, 24, wood.fill);
  block(g, -64, -68, 54, 44, 18, lit(wood.fill, 0.1));
  block(g, 0, -16, 52, 40, 18, swatch.orange.light);
  post(g, -112, -6, 110, 12);
  g.rect(-130, -112, 40, 46).fill(cream);
  for (let k = 0; k < 4; k++) g.rect(-124, -102 + k * 9, k % 2 ? 18 : 26, 3).fill(swatch.blue.line);
  g.circle(-110, -110, 4).fill(swatch.red.fill);
  return new PlaceIcon(g);
}

/** Observatory Files: a little white observatory, its dome open on the stars and its telescope looking out. */
function observatory(): HubIcon {
  const g = new Graphics();
  // The dome, its slit open, the telescope leaning out of it.
  g.circle(0, -100, 80).fill(0xd4d8e8);
  g.poly([-14, -178, 14, -178, 10, -104, -10, -104]).fill(0x4b4f86);
  g.roundRect(-6, -206, 96, 26, 12).fill(swatch.purple.fill);
  g.roundRect(78, -210, 16, 34, 6).fill(dim(swatch.purple.fill, 0.2));
  g.rect(-90, -100, 180, 100).fill(0xe9e4f2);
  g.rect(60, -100, 30, 100).fill(dim(0xe9e4f2, 0.1));
  g.rect(-90, -104, 180, 10).fill(0xb7bccf);
  g.roundRect(-20, -66, 40, 66, 18).fill(0x6b5a8a);
  g.roundRect(30, -80, 34, 30, 6).fill(swatch.yellow.light);
  g.circle(-50, -130, 5).fill(0xfff2b8);
  return new PlaceIcon(g);
}

/** Market Days: a market stall with a striped awning and boxes of fruit and vegetables on its counter. */
function stall(): HubIcon {
  const g = new Graphics();
  post(g, -96, 0, 170, 10);
  post(g, 96, 0, 170, 10);
  block(g, -100, 0, 200, 70, 30, wood.fill);
  for (let k = 0; k < 6; k++) {
    const x = -112 + k * 40;
    g.poly([x, -170, x + 40, -170, x + 40, -140, x + 20, -128, x, -140]).fill(
      k % 2 ? cream : swatch.red.fill,
    );
  }
  g.rect(-112, -186, 240, 18).fill(swatch.red.line);
  const fruit = (x: number, c: number) => {
    for (let k = 0; k < 5; k++) g.circle(x - 16 + (k % 3) * 16, -76 - Math.floor(k / 3) * 12, 9).fill(c);
  };
  fruit(-60, swatch.orange.fill);
  fruit(0, swatch.red.fill);
  fruit(60, swatch.green.fill);
  g.rect(-26, -126, 52, 24).fill(cream);
  const c = new Container();
  c.addChild(g, text('3¢', 16, 0, -114));
  return new PlaceIcon(c);
}

/** Water Commissioner: the town's water tower on its legs, a pipe running down to a trough. */
function waterTower(): HubIcon {
  const g = new Graphics();
  for (const x of [-50, 50])
    g.poly([x - 5, 0, x + 5, 0, x * 0.6 + 5, -140, x * 0.6 - 5, -140]).fill(wood.line);
  g.moveTo(-46, -40).lineTo(46, -100).stroke({ width: 5, color: wood.line });
  g.moveTo(46, -40).lineTo(-46, -100).stroke({ width: 5, color: wood.line });
  drum(g, 0, -134, 62, 80, 0x8fb8d8, 0xa8cbe4);
  g.poly([-70, -236, 0, -270, 70, -236]).fill(swatch.red.fill);
  g.rect(-62, -190, 124, 6).fill(dim(0x8fb8d8, 0.2));
  g.rect(52, -150, 10, 120).fill(0x8a99a8);
  block(g, 40, 0, 80, 24, 22, wood.fill);
  g.rect(44, -22, 72, 6).fill(WATER);
  return new PlaceIcon(g);
}

/** Lantern Lake's games drawn as part of their scenes, where a game's own picture would not sit right in it. */
export const LAKE_THINGS: Record<string, () => HubIcon> = {
  'lantern-lights': skyLanterns,
  'island-bridges': waterIslands,
  'pond-conga': duckLine,
  'tide-tables': tideMark,
  'species-comeback': turtleLog,
  'harbor-orders': harbourEnd,
  'observatory-files': observatory,
  'market-days': stall,
  'water-commissioner': waterTower,
};
