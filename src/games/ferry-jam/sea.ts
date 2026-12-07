import type { Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { cutCloud } from '../../art/scenery';
import type { View } from '../../engine/view';

// Ferry Jam's surroundings, cut from paper: the harbor sits out in the sea rather than on a bare sheet. Scenery only:
// nothing here takes taps, and it is drawn behind the board on each resize (the paper pass bakes it once it holds still).

const SKY = 0xe4f1f7;
const SEA = 0xa6d6e8;
const WAVE = 0x6fb1cf;
const SAND = 0xf0dbae;
const FOAM = 0xf7fbfc;
const ROCK = 0xa9a39a;

const stroke = (color: number, width: number, alpha = 1) => ({
  width,
  color,
  alpha,
  cap: 'round' as const,
  join: 'round' as const,
});

/**
 * The sea round the harbor (top-left `x`, `y`, `span` wide with its dock): pale sky down to a horizon above the harbor
 * when there is room (a far island with a striped lighthouse, a cloud and two gulls), rows of crayon ripples on the
 * water, and a strip of sand with foam, pebbles and a shell along the bottom edge.
 */
export function drawSea(g: Graphics, v: Pick<View, 'w' | 'h'>, x: number, y: number, span: number) {
  g.clear().rect(0, 0, v.w, v.h).fill(SKY);
  // A horizon only where the harbor leaves a real band of sky above it (a tall phone); otherwise it is all sea.
  const room = Math.min(y - 90, v.h * 0.45);
  const horizon = room >= 150 ? room : 0;
  g.rect(-8, horizon, v.w + 16, v.h - horizon + 8).fill(SEA);
  if (horizon) drawSky(g, v.w, horizon);

  // Ripples: little double scallops in staggered rows, kept off the harbor itself (it covers them anyway).
  const top = horizon + 40;
  for (let row = 0, ry = top; ry < v.h - 60; row++, ry += 74)
    for (let rx = (row % 2) * 70 + 30; rx < v.w; rx += 140) {
      const k = 0.8 + ((row * 7 + rx) % 5) * 0.08;
      g.moveTo(rx - 22 * k, ry)
        .quadraticCurveTo(rx - 11 * k, ry - 9 * k, rx, ry)
        .quadraticCurveTo(rx + 11 * k, ry - 9 * k, rx + 22 * k, ry);
    }
  g.stroke(stroke(WAVE, 3, 0.55));

  drawShore(g, v, x, span);
}

function drawSky(g: Graphics, w: number, horizon: number) {
  // A cloud high up, clear of Home and help in the top-left corner.
  if (horizon > 330) cutCloud(g, w * 0.48, Math.max(150, horizon * 0.3), 0.42, 0xffffff, 0xcfe0ea);
  // Two gulls.
  const gy = horizon * 0.55;
  for (const [gx, k] of [
    [w * 0.3, 1],
    [w * 0.38, 0.75],
  ] as const)
    g.moveTo(gx - 16 * k, gy - 4 * k)
      .quadraticCurveTo(gx - 8 * k, gy - 12 * k, gx, gy)
      .quadraticCurveTo(gx + 8 * k, gy - 12 * k, gx + 16 * k, gy - 4 * k);
  g.stroke(stroke(0x6f7a86, 3.5));
  // A thin band of foam along the horizon, then the far island standing on it: a sandy foot, a green hump with a bush,
  // and its lighthouse.
  g.rect(-8, horizon, w + 16, 6).fill({ color: FOAM, alpha: 0.5 });
  const ix = w * 0.76;
  hump(g, ix, horizon + 4, 170, 30, SAND);
  hump(g, ix + 14, horizon - 2, 140, 52, swatch.green.fill);
  hump(g, ix + 76, horizon - 40, 34, 24, swatch.green.line);
  if (horizon > 230) drawLighthouse(g, ix - 6, horizon - 40);
}

/** A hill cut flat along its foot at y: half an ellipse `rx` wide and `ry` tall. */
function hump(g: Graphics, x: number, y: number, rx: number, ry: number, color: number) {
  g.moveTo(x - rx, y);
  g.bezierCurveTo(x - rx, y - ry * 1.3, x + rx, y - ry * 1.3, x + rx, y);
  g.closePath().fill(color);
}

/** A red-and-white lighthouse about 190 tall standing on (x, y): a tapered tower in three bands, a lamp room and cap. */
function drawLighthouse(g: Graphics, x: number, y: number) {
  const H = 140;
  const at = (t: number) => [30 - t * 10, y - t * H] as const; // half width and height at a fraction up the tower
  const band = (t0: number, t1: number) => {
    const [a, y0] = at(t0);
    const [b, y1] = at(t1);
    return [x - a, y0, x + a, y0, x + b, y1, x - b, y1];
  };
  // Its light, a faint glow behind the lamp (under the pass's alpha floor, so it stays flat).
  g.circle(x, y - H - 24, 40).fill({ color: swatch.yellow.light, alpha: 0.5 });
  // One red tower with two white stripes painted round it (open strokes, so the pass leaves them flat and square).
  g.poly(band(0, 1)).fill(swatch.red.fill);
  for (const t of [0.42, 0.74]) {
    const [a, ty] = at(t);
    g.moveTo(x - a + 4, ty).lineTo(x + a - 4, ty);
  }
  g.stroke({ width: 18, color: 0xffffff, cap: 'butt' });
  // A little door at the foot.
  g.roundRect(x - 8, y - 30, 16, 28, 8).fill(wood.light);
  // Gallery, lamp room and cap.
  g.roundRect(x - 30, y - H - 8, 60, 14, 5).fill(swatch.red.line);
  g.rect(x - 16, y - H - 38, 32, 30).fill(swatch.yellow.fill);
  g.poly([x - 26, y - H - 36, x + 26, y - H - 36, x, y - H - 64]).fill(swatch.red.fill);
}

/** A wavy strip of sand along the bottom with foam on its edge, pebbles and a scallop shell, kept left of the dock. */
function drawShore(g: Graphics, v: Pick<View, 'w' | 'h'>, x: number, span: number) {
  const base = v.h - 46;
  const edge = (dy: number) => {
    g.moveTo(-8, v.h + 8).lineTo(-8, base + dy);
    for (let sx = 0; sx <= v.w + 120; sx += 120)
      g.quadraticCurveTo(sx + 60, base + dy - 18 + ((sx / 120) % 2) * 10, sx + 120, base + dy);
    return g.lineTo(v.w + 8, v.h + 8).closePath();
  };
  edge(-8).fill(FOAM);
  edge(0).fill(SAND);
  // Pebbles and a shell where the harbor does not sit over them, mostly towards the right edge.
  const right = Math.min(v.w - 40, Math.max(x + span + 40, v.w * 0.55));
  g.ellipse(right - 160, v.h - 18, 16, 11).fill(ROCK);
  g.ellipse(right - 134, v.h - 14, 10, 7).fill(0xc3bdb2);
  shell(g, right - 250, v.h - 22);
}

function shell(g: Graphics, x: number, y: number) {
  g.moveTo(x - 18, y + 6)
    .quadraticCurveTo(x - 20, y - 16, x, y - 18)
    .quadraticCurveTo(x + 20, y - 16, x + 18, y + 6)
    .closePath()
    .fill(swatch.pink.light);
  for (const dx of [-9, 0, 9]) g.moveTo(x, y + 6).lineTo(x + dx, y - 13);
  g.stroke(stroke(swatch.pink.line, 2, 0.7));
}
