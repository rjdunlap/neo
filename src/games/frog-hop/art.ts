import type { Graphics } from 'pixi.js';
import { grass, ink, swatch, wood } from '../../art/palette';
import type { Backdrop } from '../../art/scenery';
import type { HopScene } from './logic';

// Frog Hop's scenery and props, shared by the main line (`game.ts`) and the levels with their own scene (`*-scene.ts`).
// The lily pad and its dots are in `pad-art.ts`.

type Sky = ConstructorParameters<typeof Backdrop>[0];

/** The blue pond sky every daytime pond shares; only the seed (its clouds and hills) differs between scenes. */
export function pondSky(seed: number): Sky {
  return {
    sky: [0x8fd3f7, 0xe9f7ff],
    hills: [0x7fd0e8, 0x5bb8d8, 0x4aa8c9],
    horizon: 0.42,
    clouds: 2,
    sun: true,
    seed,
  };
}

/** The entry ponds' sky (levels 16, 17 and 21). */
export const POND_SKY = pondSky(68);

/** Each main-line scene's sky and ground. The ground stays light in every scene, so the ink numerals and dots read on it. */
export const SKIES: Record<HopScene, Sky> = {
  pond: pondSky(61),
  brook: {
    sky: [0x8fd3f7, 0xe9f7ff],
    hills: [swatch.green.light, swatch.green.fill, swatch.teal.light],
    horizon: 0.42,
    clouds: 2,
    sun: true,
    seed: 62,
  },
  flowers: {
    sky: [0x8fd3f7, 0xe9f7ff],
    hills: [swatch.teal.light, swatch.green.fill, grass],
    horizon: 0.42,
    clouds: 3,
    sun: true,
    seed: 63,
  },
  evening: {
    sky: [swatch.purple.line, swatch.orange.light],
    hills: [swatch.purple.fill, swatch.blue.line, swatch.purple.light],
    horizon: 0.42,
    seed: 64,
  },
};

/** The scene's still touches round the line's first row at `y`: ripples in the brook, tufts on the flower path, the evening moon. */
export function drawSceneArt(g: Graphics, scene: HopScene, w: number, y: number) {
  if (scene === 'brook')
    for (let i = 0; i < 6; i++) {
      const x = ((i + 0.5) / 6) * w;
      const yy = y + (i % 2 ? 140 : -96);
      g.moveTo(x - 36, yy)
        .quadraticCurveTo(x - 18, yy - 8, x, yy)
        .quadraticCurveTo(x + 18, yy + 8, x + 36, yy)
        .stroke({ width: 4, color: swatch.teal.fill });
    }
  else if (scene === 'flowers')
    for (let i = 0; i < 10; i++) {
      const x = ((i + 0.5) / 10) * w;
      const yy = y + (i % 2 ? 150 : -100);
      g.moveTo(x - 10, yy)
        .lineTo(x - 14, yy - 16)
        .moveTo(x, yy)
        .lineTo(x, yy - 20)
        .moveTo(x + 10, yy)
        .lineTo(x + 14, yy - 16)
        .stroke({ width: 4, color: swatch.green.line });
    }
  else if (scene === 'evening') {
    // Out of the sign's band, above the line.
    const mx = w - 90;
    // Above the line in a short view as well.
    const my = Math.min(262, y - 130);
    g.circle(mx, my, 36).fill(swatch.yellow.light).stroke({ width: 4, color: swatch.yellow.line });
    g.circle(mx - 10, my - 8, 6)
      .fill(swatch.yellow.fill)
      .circle(mx + 12, my + 10, 4)
      .fill(swatch.yellow.fill);
  }
}

/** The evening's fireflies: a place in the sky as a fraction of the view, and a phase for their slow drift and glow. */
const FIREFLIES = Array.from({ length: 8 }, (_, i) => ({
  fx: 0.06 + i * 0.125,
  fy: (i * 37) % 10,
  phase: i * 1.7,
}));

/** The evening's fireflies at time `clock`, drifting between `top` and `bottom`; a band too short for them shows none. */
export function drawFireflies(g: Graphics, clock: number, w: number, top: number, bottom: number) {
  if (bottom - top < 40) return;
  for (const fly of FIREFLIES) {
    const t = clock * 0.6 + fly.phase;
    const x = fly.fx * w + 24 * Math.sin(t);
    const y = top + ((bottom - top) * fly.fy) / 10 + 12 * Math.sin(t * 1.3);
    const glow = 0.5 + 0.5 * Math.sin(t * 2);
    g.circle(x, y, 12).fill({ color: swatch.yellow.light, alpha: 0.35 * glow });
    g.circle(x, y, 5).fill({ color: swatch.yellow.fill, alpha: 0.6 + 0.4 * glow });
  }
}

/** A small code-drawn bloom at the front edge of a landmark pad: five petals round a yellow middle. */
export function drawFlower(g: Graphics, x: number, y: number) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    g.circle(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 8)
      .fill(swatch.pink.fill)
      .stroke({ width: 2, color: swatch.pink.line });
  }
  g.circle(x, y, 6).fill(swatch.yellow.fill);
}

/** A little flag on a pole at `x`, its foot at the origin, so a frog can land beside it. */
export function drawFlag(g: Graphics, x = 0) {
  g.moveTo(x, 6)
    .lineTo(x, -96)
    .stroke({ width: 6, color: wood.line })
    .poly([x + 3, -96, x + 46, -82, x + 3, -66])
    .fill(swatch.red.fill)
    .stroke({ width: 4, color: swatch.red.line });
}

/** A wooden sign board (the ask at the top of every scene), redrawn into `g` at the given box. */
export function drawSignBoard(g: Graphics, x: number, y: number, w: number, h: number, radius = 24) {
  return g.clear().roundRect(x, y, w, h, radius).fill(wood.light).stroke({ width: 6, color: wood.line });
}

/** `count` tally dots in a centred row, one for each hop the frog has said. */
export function drawTally(g: Graphics, count: number) {
  g.clear();
  for (let i = 0; i < count; i++)
    g.circle((i - (count - 1) / 2) * 22, 0, 8)
      .fill(swatch.yellow.fill)
      .stroke({ width: 3, color: swatch.yellow.line });
}

/** The fraction line's "one whole" bracket, `half` each side of its centre, its ends turned up. */
export function drawBracket(g: Graphics, half: number) {
  g.clear()
    .moveTo(-half, -14)
    .lineTo(-half, 0)
    .lineTo(half, 0)
    .lineTo(half, -14)
    .stroke({ width: 5, color: ink });
}

/** A lily leaf with a notch and veins, drawn round its centre, wide enough to cover a pad's numeral. */
export function drawLeaf(g: Graphics) {
  g.ellipse(0, 0, 40, 30)
    .fill(swatch.green.fill)
    .stroke({ width: 4, color: swatch.green.line })
    .moveTo(-34, 0)
    .lineTo(30, 0)
    .moveTo(-6, 0)
    .lineTo(10, -18)
    .moveTo(-6, 0)
    .lineTo(10, 18)
    .stroke({ width: 3, color: swatch.green.line })
    .moveTo(30, 0)
    .lineTo(44, -6)
    .stroke({ width: 5, color: wood.line });
}
