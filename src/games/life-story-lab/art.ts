import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch, wood } from '../../art/palette';
import type { Stage } from './logic';

/**
 * Life Story Lab's pictures, drawn as plain shapes that the paper pass turns into cut paper (docs/ART-STYLE.md). The
 * monarch follows the definition's sourced list: no chewing, no gold dots on the chrysalis, nothing about legs.
 */

const SKY = 0xcfeaf7;
const GROUND = 0xa8dc84;
const GROUND_LINE = 0x6fb35a;
const STEM = 0x6aa84f;
const LEAF = 0x7cc26a;
const LEAF_VEIN = 0x4e8f3e;
const BLOOM = 0xf2a7c3;
const BLOOM_DARK = 0xd77ba0;
const EGG = 0xf6eccb;
const EGG_LINE = 0xc9b98a;
const STRIPE_Y = 0xf7d23e;
const BLACK = 0x2b2b3a;
const WHITE = 0xfdfbf4;
const CHRYSALIS = 0x8fd18a;
const CHRYSALIS_LINE = 0x4e9a4a;
export const WING = 0xf39a2b;
const SKIN = 0xe9e2cf;

/** Sky and a meadow strip under the plant. */
export function sceneArt(w: number, h: number, groundY: number): Graphics {
  const g = new Graphics();
  g.rect(0, 0, w, h).fill(SKY);
  // The sun sits low enough to stay clear of level 2's strip; a few clouds fill a tall upright sky.
  g.circle(w - 110, 250, 48).fill({ color: 0xfff1a8, alpha: 0.9 });
  for (const [x, y] of [
    [w * 0.3, 330],
    [w * 0.62, groundY * 0.42],
  ]) {
    g.ellipse(x, y, 74, 26).fill({ color: 0xffffff, alpha: 0.85 });
    g.ellipse(x + 40, y - 14, 46, 24).fill({ color: 0xffffff, alpha: 0.85 });
  }
  g.rect(0, groundY, w, h - groundY).fill(GROUND);
  g.moveTo(0, groundY).lineTo(w, groundY).stroke({ width: 5, color: GROUND_LINE });
  for (let x = 40; x < w; x += 90) {
    g.moveTo(x - 8, groundY + 4)
      .lineTo(x, groundY - 22)
      .lineTo(x + 8, groundY + 4)
      .stroke({ width: 3, color: GROUND_LINE, cap: 'round' });
  }
  return g;
}

/** Where each stage's animal sits on the plant, in the plant's own units (its base at (0, 0), about 460 tall). */
export const PERCH: Record<Stage, { x: number; y: number }> = {
  egg: { x: -150, y: -190 },
  caterpillar: { x: -125, y: -168 },
  chrysalis: { x: 128, y: -296 },
  butterfly: { x: 12, y: -392 },
};

/** The milkweed: one stem, two broad leaves (the caterpillar's on the left, the chrysalis's on the right) and a bloom. */
export function plantArt(): Graphics {
  const g = new Graphics();
  g.moveTo(0, 0).quadraticCurveTo(-10, -200, 6, -380).stroke({ width: 12, color: STEM, cap: 'round' });
  // The left leaf, wide and flat, where the egg is laid and the caterpillar lives.
  leaf(g, -120, -150, 150, 50, -0.12);
  // The right leaf, the chrysalis hangs under its tip.
  leaf(g, 96, -290, 120, 40, 0.18);
  leaf(g, 60, -90, 90, 30, 0.5);
  // The bloom: a round cluster of little pink flowers on top.
  g.circle(6, -392, 44).fill(BLOOM_DARK);
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    g.circle(6 + Math.cos(a) * 30, -392 + Math.sin(a) * 26, 15).fill(BLOOM);
  }
  g.circle(6, -392, 16).fill(BLOOM);
  return g;
}

function leaf(g: Graphics, cx: number, cy: number, rx: number, ry: number, rot: number) {
  const pts: number[] = [];
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    // A pointed oval: narrower toward both tips.
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry * (0.55 + 0.45 * Math.abs(Math.sin(a)));
    pts.push(cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot));
  }
  g.poly(pts).fill(LEAF).stroke({ width: 4, color: LEAF_VEIN });
  const [ex, ey] = [Math.cos(rot) * rx * 0.85, Math.sin(rot) * rx * 0.85];
  g.moveTo(cx - ex, cy - ey)
    .lineTo(cx + ex, cy + ey)
    .stroke({ width: 3, color: LEAF_VEIN, cap: 'round' });
}

/** The egg, drawn big inside a looking glass so it reads (the real egg is tiny). */
export function eggArt(): Container {
  const c = new Container();
  const g = new Graphics();
  g.moveTo(52, 52).lineTo(104, 104).stroke({ width: 16, color: wood.line, cap: 'round' });
  g.circle(0, 0, 78).fill({ color: 0xffffff, alpha: 0.35 }).stroke({ width: 10, color: wood.fill });
  g.ellipse(0, 8, 26, 34).fill(EGG).stroke({ width: 4, color: EGG_LINE });
  for (const dx of [-12, 0, 12]) g.moveTo(dx, -20).lineTo(dx * 0.8, 36);
  g.stroke({ width: 2, color: EGG_LINE });
  c.addChild(g);
  return c;
}

/** The caterpillar at full size, about 340 long, head to the right; the game scales it as it grows. */
export function caterpillarArt(): Container {
  const c = new Container();
  const g = new Graphics();
  const n = 9;
  const seg = 34;
  const x0 = -((n - 1) * seg) / 2 - 10;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * seg;
    const y = -24 + Math.sin(i * 0.9) * 4;
    g.circle(x, y, 26).fill(WHITE).stroke({ width: 3, color: 0xb9b3a4 });
  }
  // The monarch's bands: black and yellow stripes across each segment (thin, so they stay flat ink).
  for (let i = 0; i < n; i++) {
    const x = x0 + i * seg;
    const y = -24 + Math.sin(i * 0.9) * 4;
    g.roundRect(x - 12, y - 24, 8, 48, 4).fill(BLACK);
    g.roundRect(x - 2, y - 22, 7, 44, 3).fill(STRIPE_Y);
    g.roundRect(x + 7, y - 23, 6, 46, 3).fill(BLACK);
  }
  const hx = x0 + n * seg - 6;
  g.circle(hx, -30, 30).fill(BLACK);
  g.circle(hx + 10, -36, 6).fill(0xffffff);
  // The front filaments.
  g.moveTo(hx - 6, -56).quadraticCurveTo(hx + 10, -96, hx + 34, -92);
  g.moveTo(hx - 18, -54).quadraticCurveTo(hx - 12, -94, hx + 8, -102);
  g.stroke({ width: 5, color: BLACK, cap: 'round' });
  c.addChild(g);
  return c;
}

/** A shed skin: a pale crumple left on the leaf. */
export function skinArt(): Graphics {
  const g = new Graphics();
  g.ellipse(0, 0, 34, 14).fill(SKIN).stroke({ width: 3, color: 0xc8bfa8 });
  for (const dx of [-16, -4, 8, 20]) g.moveTo(dx, -10).lineTo(dx - 3, 10);
  g.stroke({ width: 2, color: 0xc8bfa8 });
  return g;
}

/** The chrysalis hanging still from a short stalk at (0, 0), about 180 tall: plain green, no gold dots. */
export function chrysalisArt(): Container {
  const c = new Container();
  const g = new Graphics();
  g.moveTo(0, 0).lineTo(0, 22).stroke({ width: 7, color: BLACK, cap: 'round' });
  const pts: number[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const y = 100 - Math.cos(a) * 78;
    const bulge = Math.sin(a) * (44 + 12 * Math.sin(((y - 22) / 156) * Math.PI));
    pts.push(bulge, y);
  }
  g.poly(pts).fill(CHRYSALIS).stroke({ width: 5, color: CHRYSALIS_LINE });
  g.moveTo(-36, 58).quadraticCurveTo(0, 70, 36, 58).stroke({ width: 4, color: CHRYSALIS_LINE, cap: 'round' });
  c.addChild(g);
  return c;
}

export interface ButterflyArt extends Container {
  wings: Container;
}

/** The monarch: orange wings with dark veins and a black edge with white spots, about 300 across open. */
export function butterflyArt(wing = WING): ButterflyArt {
  const c = new Container() as ButterflyArt;
  const wings = new Container();
  for (const side of [-1, 1]) {
    const g = new Graphics();
    const fore = [0, -10, 70, -110, 150, -96, 140, -20, 20, 8].map((v, i) => (i % 2 ? v : v * side));
    const hind = [0, 6, 120, 0, 116, 70, 40, 92, 4, 30].map((v, i) => (i % 2 ? v : v * side));
    for (const p of [fore, hind]) g.poly(p).fill(wing).stroke({ width: 10, color: BLACK, join: 'round' });
    // Veins.
    for (const [x, y] of [
      [120, -80],
      [128, -30],
      [90, 70],
      [40, 80],
    ])
      g.moveTo(side * 8, 0).lineTo(side * x, y);
    g.stroke({ width: 3, color: BLACK, cap: 'round' });
    for (const [x, y] of [
      [138, -92],
      [150, -60],
      [116, 64],
      [70, 86],
    ])
      g.circle(side * x, y, 4).fill(0xffffff);
    wings.addChild(g);
  }
  const body = new Graphics();
  body.ellipse(0, 10, 12, 56).fill(BLACK);
  body.circle(0, -52, 14).fill(BLACK);
  body.moveTo(-4, -62).quadraticCurveTo(-14, -96, -30, -104);
  body.moveTo(4, -62).quadraticCurveTo(14, -96, 30, -104);
  body.stroke({ width: 4, color: BLACK, cap: 'round' });
  c.addChild(wings, body);
  c.wings = wings;
  return c;
}

/** A picture of one stage for a ribbon marker or a strip slot, about `size` across. */
export function stageIcon(s: Stage, size: number, t?: { growth?: number; open?: number }): Container {
  const c = new Container();
  let art: Container;
  let base: number;
  switch (s) {
    case 'egg': {
      const g = new Graphics();
      g.ellipse(0, 0, 26, 34).fill(EGG).stroke({ width: 4, color: EGG_LINE });
      art = g;
      base = 80;
      break;
    }
    case 'caterpillar':
      art = caterpillarArt();
      art.y = 30;
      art.scale.set(0.7 + 0.3 * (t?.growth ?? 1));
      base = 360;
      break;
    case 'chrysalis':
      art = chrysalisArt();
      art.y = -100;
      base = 200;
      break;
    default: {
      const b = butterflyArt();
      b.wings.scale.x = 0.25 + 0.75 * (t?.open ?? 1);
      art = b;
      base = 320;
    }
  }
  const k = size / base;
  art.y *= k;
  art.scale.set(art.scale.x * k);
  c.addChild(art);
  return c;
}

/** The ribbon's band: a long paper strip with soft day marks. */
export function ribbonArt(x0: number, x1: number, y: number, h: number): Graphics {
  const g = new Graphics();
  g.roundRect(x0 - 70, y - h / 2, x1 - x0 + 140, h, h / 2)
    .fill(cream)
    .stroke({ width: 6, color: wood.line });
  for (let k = 0; k <= 20; k++) {
    const x = x0 + ((x1 - x0) * k) / 20;
    g.moveTo(x, y + h / 2 - 22).lineTo(x, y + h / 2 - 12);
  }
  g.stroke({ width: 3, color: wood.fill, cap: 'round' });
  return g;
}

export interface HandleArt extends Container {
  back: Graphics;
}

/** The handle: a big round knob with a grip, and a rewind mark shown while it moves back. */
export function handleArt(size: number): HandleArt {
  const c = new Container() as HandleArt;
  const g = new Graphics();
  g.circle(0, 0, size / 2 - 6)
    .fill(swatch.orange.fill)
    .stroke({ width: 7, color: swatch.orange.line });
  for (const dx of [-16, 0, 16]) g.moveTo(dx, -22).lineTo(dx, 22);
  g.stroke({ width: 6, color: swatch.orange.line, cap: 'round' });
  const back = new Graphics();
  for (const dx of [-22, 4])
    back.poly([dx + 18, -16, dx - 2, 0, dx + 18, 16]).fill({ color: 0xffffff, alpha: 0.95 });
  back.y = -size / 2 - 26;
  back.visible = false;
  c.addChild(g, back);
  c.back = back;
  return c;
}

/** Level 2's camera: a big friendly box camera. */
export function cameraArt(size: number): Container {
  const c = new Container();
  const g = new Graphics();
  const s = size / 140;
  g.roundRect(-60 * s, -38 * s, 120 * s, 84 * s, 16 * s)
    .fill(swatch.blue.fill)
    .stroke({ width: 6, color: swatch.blue.line });
  g.roundRect(-30 * s, -54 * s, 44 * s, 20 * s, 6 * s)
    .fill(swatch.blue.fill)
    .stroke({ width: 5, color: swatch.blue.line });
  g.circle(0, 6 * s, 30 * s)
    .fill(0xffffff)
    .stroke({ width: 6, color: ink });
  g.circle(0, 6 * s, 16 * s).fill(ink);
  g.circle(-6 * s, 0, 5 * s).fill(0xffffff);
  g.circle(40 * s, -24 * s, 7 * s).fill(swatch.yellow.fill);
  c.addChild(g);
  return c;
}

/** Level 1's finish basket. */
export function basketArt(): Container {
  const c = new Container();
  const g = new Graphics();
  g.arc(0, -10, 46, Math.PI, 0).stroke({ width: 9, color: wood.line, cap: 'round' });
  g.roundRect(-60, -14, 120, 70, 18).fill(wood.light).stroke({ width: 5, color: wood.line });
  for (let i = 0; i < 3; i++)
    g.moveTo(-50, 4 + i * 18)
      .lineTo(50, 4 + i * 18)
      .stroke({ width: 3, color: wood.fill });
  g.circle(0, 22, 16).fill(swatch.green.fill).stroke({ width: 4, color: swatch.green.line });
  g.moveTo(-7, 22)
    .lineTo(-2, 28)
    .lineTo(8, 15)
    .stroke({ width: 4, color: 0xffffff, cap: 'round', join: 'round' });
  c.addChild(g);
  return c;
}

/** A strip slot's frame, its stage's picture faint inside until a snapshot fills it. */
export function slotFrame(w: number, h: number): Graphics {
  return new Graphics()
    .roundRect(-w / 2, -h / 2, w, h, 14)
    .fill(0xffffff)
    .stroke({ width: 5, color: wood.line });
}

/** A soft glow behind a hinted control. */
export function glowArt(r: number): Graphics {
  return new Graphics().circle(0, 0, r).fill({ color: 0xffe066, alpha: 0.45 });
}

/** The sticker: the butterfly on a milkweed leaf. */
export function stickerArt(wing: number): Container {
  const c = new Container();
  const g = new Graphics();
  leaf(g, 0, 40, 70, 26, -0.15);
  c.addChild(g);
  const b = butterflyArt(wing);
  b.scale.set(0.36);
  b.position.set(4, -4);
  c.addChild(b);
  return c;
}

/**
 * Level 3's snapshot of one stage, in a 360 × 300 frame centred on (0, 0). Each picture sits inside the change boxes of
 * `CASES` in logic.ts: the caterpillar lies across the middle with its head on the right, the egg sits small in the
 * middle, the chrysalis hangs from the top centre and the butterfly opens across the frame.
 */
export function snapshotArt(s: Stage): Container {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-180, -150, 360, 300, 22).fill(SKY);
  const leafStrip = (y: number) => {
    g.ellipse(-10, y, 170, 22).fill(LEAF).stroke({ width: 4, color: LEAF_VEIN });
    g.moveTo(-170, y).lineTo(150, y).stroke({ width: 3, color: LEAF_VEIN, cap: 'round' });
  };
  c.addChild(g);
  switch (s) {
    case 'egg': {
      leafStrip(60);
      const e = new Graphics().ellipse(0, 0, 26, 34).fill(EGG).stroke({ width: 4, color: EGG_LINE });
      e.position.set(0, 14);
      e.scale.set(1.2);
      c.addChild(e);
      break;
    }
    case 'caterpillar': {
      leafStrip(64);
      const a = caterpillarArt();
      a.scale.set(0.85);
      a.position.set(-20, 40);
      c.addChild(a);
      break;
    }
    case 'chrysalis': {
      g.ellipse(0, -150, 150, 18).fill(LEAF).stroke({ width: 4, color: LEAF_VEIN });
      const a = chrysalisArt();
      a.scale.set(1.4);
      a.position.set(0, -142);
      c.addChild(a);
      break;
    }
    default: {
      const a = butterflyArt();
      a.position.set(0, 15);
      c.addChild(a);
    }
  }
  const edge = new Graphics().roundRect(-180, -150, 360, 300, 22).stroke({ width: 8, color: wood.line });
  c.addChild(edge);
  return c;
}

/** A lit change box on a snapshot: a soft yellow wash with a bright edge. */
export function changeLight(x0: number, y0: number, x1: number, y1: number): Graphics {
  return new Graphics()
    .roundRect(x0 + 4, y0 + 4, x1 - x0 - 8, y1 - y0 - 8, 18)
    .fill({ color: 0xffe066, alpha: 0.32 })
    .stroke({ width: 6, color: 0xf5b700, alpha: 0.9 });
}

/** Level 3's Show me button: a pointing eye on a card, 140 × 100. */
export function showMeArt(w: number, h: number): Container {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-w / 2, -h / 2, w, h, 20)
    .fill(cream)
    .stroke({ width: 6, color: wood.line });
  g.ellipse(0, 0, 40, 24).fill(0xffffff).stroke({ width: 5, color: ink });
  g.circle(0, 0, 13).fill(ink);
  g.circle(-4, -4, 4).fill(0xffffff);
  c.addChild(g);
  return c;
}
