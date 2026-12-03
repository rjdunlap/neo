import type { Graphics } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import type { Point } from '../../learning/tracing/strokes';
import { OUTLINES, pieceColor, type PieceId, type Rect, type Slot, type Theme } from './logic';

// Cut Along's drawing: the host's picture and its pieces, the dashed cutting lines and the hint bee. Imported only by
// `game.ts`, so it stays in the game's lazy chunk; what the listing also draws lives in `common.ts`.

/** A piece drawn in the picture (or a soft outline where it will go). */
export function drawPiece(g: Graphics, piece: PieceId, r: Rect, ghost: boolean, theme: Theme) {
  const c = swatch[pieceColor(theme, piece)];
  const fill = ghost ? { color: 0xffffff, alpha: 0.35 } : { color: c.fill };
  const stroke = ghost
    ? { width: 3, color: swatch.white.line, alpha: 0.6 }
    : { width: 3, color: c.line, join: 'round' as const };
  const shape = (kind: keyof typeof OUTLINES) => {
    const pts = OUTLINES[kind].loop.flatMap(([x, y]) => [
      r.x + ((x + 1) / 2) * r.w,
      r.y + ((y + 1) / 2) * r.h,
    ]);
    g.poly(pts).fill(fill).stroke(stroke);
  };
  switch (piece) {
    case 'grass': {
      const pts: number[] = [r.x, r.y + r.h];
      for (let i = 0; i <= 5; i++)
        pts.push(
          r.x + (i / 5) * r.w,
          r.y + (i % 2 ? r.h * 0.45 : 0),
          r.x + ((i + 0.5) / 5) * r.w,
          r.y + r.h * 0.6,
        );
      pts.push(r.x + r.w, r.y + r.h);
      g.poly(pts).fill(fill).stroke(stroke);
      break;
    }
    case 'tail':
      g.roundRect(r.x, r.y + r.h * 0.3, r.w, r.h * 0.4, r.h * 0.2)
        .fill(fill)
        .stroke(stroke);
      break;
    case 'plank':
      // A raft's log is rounded; a fence's plank is pointed.
      if (theme === 'raft')
        g.roundRect(r.x, r.y, r.w, r.h, r.w / 2)
          .fill(fill)
          .stroke(stroke);
      else
        g.poly([
          r.x,
          r.y + r.h * 0.15,
          r.x + r.w / 2,
          r.y,
          r.x + r.w,
          r.y + r.h * 0.15,
          r.x + r.w,
          r.y + r.h,
          r.x,
          r.y + r.h,
        ])
          .fill(fill)
          .stroke(stroke);
      break;
    case 'mountain':
      g.poly([
        r.x,
        r.y + r.h,
        r.x + r.w * 0.3,
        r.y + r.h * 0.2,
        r.x + r.w * 0.5,
        r.y + r.h * 0.55,
        r.x + r.w * 0.72,
        r.y,
        r.x + r.w,
        r.y + r.h,
      ])
        .fill(fill)
        .stroke(stroke);
      break;
    case 'sea': {
      g.moveTo(r.x, r.y + r.h);
      for (let i = 0; i <= 24; i++)
        g.lineTo(r.x + (i / 24) * r.w, r.y + r.h * 0.35 + Math.sin(i * 0.8) * r.h * 0.3);
      g.lineTo(r.x + r.w, r.y + r.h)
        .closePath()
        .fill(fill)
        .stroke(stroke);
      break;
    }
    case 'hill':
      g.moveTo(r.x, r.y + r.h)
        .quadraticCurveTo(r.x + r.w / 2, r.y - r.h * 0.9, r.x + r.w, r.y + r.h)
        .closePath()
        .fill(fill)
        .stroke(stroke);
      break;
    case 'path':
      g.moveTo(r.x + r.w * 0.5, r.y)
        .bezierCurveTo(
          r.x + r.w * 1.1,
          r.y + r.h * 0.4,
          r.x - r.w * 0.1,
          r.y + r.h * 0.6,
          r.x + r.w * 0.5,
          r.y + r.h,
        )
        .stroke({ ...stroke, width: ghost ? 10 : 16, color: ghost ? 0xffffff : c.fill });
      break;
    case 'sun':
      if (theme === 'night' && !ghost) {
        // At night the circle is the moon: pale, with two craters.
        g.circle(r.x + r.w / 2, r.y + r.h / 2, r.w / 2)
          .fill(swatch.yellow.light)
          .stroke({ width: 3, color: swatch.yellow.line });
        g.circle(r.x + r.w * 0.38, r.y + r.h * 0.4, r.w * 0.1)
          .circle(r.x + r.w * 0.62, r.y + r.h * 0.64, r.w * 0.07)
          .fill({ color: swatch.yellow.line, alpha: 0.5 });
      } else shape('circle');
      break;
    case 'kite':
      shape('kite');
      if (!ghost)
        g.moveTo(r.x + r.w / 2, r.y)
          .lineTo(r.x + r.w / 2, r.y + r.h)
          .moveTo(r.x + r.w * 0.125, r.y + r.h * 0.375)
          .lineTo(r.x + r.w * 0.875, r.y + r.h * 0.375)
          .stroke({ width: 2, color: c.line });
      break;
    case 'window':
      shape('square');
      if (!ghost)
        g.moveTo(r.x + r.w / 2, r.y)
          .lineTo(r.x + r.w / 2, r.y + r.h)
          .moveTo(r.x, r.y + r.h / 2)
          .lineTo(r.x + r.w, r.y + r.h / 2)
          .stroke({ width: 3, color: c.line });
      break;
    case 'sail':
    case 'roof':
      shape('triangle');
      break;
    case 'shell': {
      // A round shell with its spiral drawn in.
      const cx = r.x + r.w / 2,
        cy = r.y + r.h / 2,
        R = Math.min(r.w, r.h) / 2;
      g.circle(cx, cy, R).fill(fill).stroke(stroke);
      if (!ghost)
        coil(g, cx, cy, R * 0.85, R * 0.12, 1.75, 1).stroke({ width: 3, color: c.line, cap: 'round' });
      break;
    }
    case 'snake':
    case 'coil': {
      // A snake lying in a coil, its head at the outside end; the second snake coils the other way.
      const flip = piece === 'coil' ? -1 : 1,
        cx = r.x + r.w / 2,
        cy = r.y + r.h / 2,
        R = Math.min(r.w, r.h) / 2;
      const body = Math.max(4, R * 0.28);
      coil(g, cx, cy, R * 0.8, R * 0.15, 1.5, flip).stroke({
        width: ghost ? body * 0.7 : body,
        color: ghost ? 0xffffff : c.fill,
        alpha: ghost ? 0.5 : 1,
        cap: 'round',
        join: 'round',
      });
      const hx = cx - flip * R * 0.8;
      g.ellipse(hx, cy + R * 0.12, body * 0.8, body * 0.65)
        .fill(fill)
        .stroke(stroke);
      if (!ghost) g.circle(hx - flip * body * 0.3, cy + R * 0.02, Math.max(1.5, body * 0.16)).fill(ink);
      break;
    }
    case 'cat-tail': {
      // A tail rising from the cat and curling at the tip.
      const w = Math.max(4, r.w * 0.22),
        x0 = r.x + r.w * 0.3,
        top = r.y + r.h * 0.38,
        R = r.w * 0.34;
      g.moveTo(x0, r.y + r.h).lineTo(x0, top);
      coil(g, x0 + R, top, R, R * 0.35, 0.8, 1, true);
      g.stroke({
        width: ghost ? w * 0.7 : w,
        color: ghost ? 0xffffff : c.fill,
        alpha: ghost ? 0.5 : 1,
        cap: 'round',
        join: 'round',
      });
      break;
    }
    default:
      shape(piece);
  }
}

/** A spiral path from the outer radius at the far left (far right when mirrored) inward, clockwise (or not). */
function coil(
  g: Graphics,
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  turns: number,
  sign: number,
  joined = false,
): Graphics {
  const n = Math.ceil(turns * 40);
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      t = u * turns * 2 * Math.PI,
      rr = outer - (outer - inner) * u;
    const x = cx - sign * rr * Math.cos(t),
      y = cy - rr * Math.sin(t);
    if (i === 0 && !joined) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  return g;
}

/** The host's picture behind the pieces: sky, ground and whatever the pieces belong to. */
export function drawScene(g: Graphics, theme: Theme, w: number, h: number, slots: readonly Slot[]) {
  g.roundRect(0, 0, w, h, 18)
    .fill(theme === 'night' ? swatch.blue.line : swatch.blue.light)
    .stroke({ width: 5, color: swatch.white.line });
  g.rect(4, h * 0.7, w - 8, h * 0.3 - 4).fill(theme === 'night' ? swatch.green.line : swatch.green.light);
  const boat = (y: number) => {
    g.poly([w * 0.56, h * y, w * 0.94, h * y, w * 0.86, h * (y + 0.1), w * 0.62, h * (y + 0.1)])
      .fill(swatch.brown.fill)
      .stroke({ width: 3, color: swatch.brown.line });
    g.rect(w * 0.745, h * (y - 0.36), w * 0.015, h * 0.36).fill(swatch.brown.line);
  };
  switch (theme) {
    case 'hedgehog':
      g.ellipse(w * 0.5, h * 0.6, w * 0.4, h * 0.18)
        .fill(swatch.brown.light)
        .stroke({ width: 3, color: swatch.brown.line });
      g.circle(w * 0.86, h * 0.64, w * 0.09)
        .fill(swatch.brown.light)
        .stroke({ width: 3, color: swatch.brown.line });
      g.circle(w * 0.88, h * 0.61, w * 0.015)
        .circle(w * 0.95, h * 0.66, w * 0.02)
        .fill(ink);
      break;
    case 'kite':
      g.poly([w * 0.3, h * 0.12, w * 0.42, h * 0.26, w * 0.3, h * 0.42, w * 0.18, h * 0.26])
        .fill(swatch.red.fill)
        .stroke({ width: 3, color: swatch.red.line });
      g.moveTo(w * 0.3, h * 0.42)
        .lineTo(w * 0.55, h * 0.95)
        .stroke({ width: 2, color: ink, alpha: 0.4 });
      break;
    case 'gift':
      g.rect(w * 0.2, h * 0.38, w * 0.6, h * 0.46)
        .fill(swatch.red.fill)
        .stroke({ width: 3, color: swatch.red.line });
      g.ellipse(w * 0.43, h * 0.33, w * 0.07, h * 0.05)
        .ellipse(w * 0.57, h * 0.33, w * 0.07, h * 0.05)
        .fill(swatch.yellow.fill)
        .stroke({ width: 3, color: swatch.yellow.line });
      break;
    case 'fence':
      g.rect(w * 0.08, h * 0.62, w * 0.86, h * 0.05).fill(swatch.brown.light);
      break;
    case 'raft':
      g.rect(4, h * 0.56, w - 8, h * 0.44 - 4).fill(swatch.blue.fill);
      g.circle(w * 0.84, h * 0.16, w * 0.08).fill(swatch.yellow.fill);
      break;
    case 'river':
      g.rect(4, h * 0.64, w - 8, h * 0.36 - 4).fill(swatch.blue.light);
      g.roundRect(w * 0.04, h * 0.14, w * 0.92, h * 0.16, h * 0.06)
        .roundRect(w * 0.04, h * 0.52, w * 0.92, h * 0.1, h * 0.04)
        .fill(swatch.green.fill)
        .stroke({ width: 3, color: swatch.green.line });
      g.circle(w * 0.8, h * 0.14, w * 0.05)
        .fill(cream)
        .circle(w * 0.81, h * 0.14, w * 0.025)
        .fill(ink);
      break;
    case 'night':
      for (const [x, y] of [
        [0.1, 0.1],
        [0.3, 0.2],
        [0.5, 0.08],
        [0.2, 0.36],
        [0.58, 0.3],
        [0.42, 0.42],
      ])
        g.circle(w * x, h * y, w * 0.012);
      g.fill({ color: swatch.white.fill, alpha: 0.7 });
      break;
    case 'harbour':
      g.rect(w * 0.08, h * 0.4, w * 0.48, h * 0.38)
        .fill(swatch.yellow.light)
        .stroke({ width: 3, color: swatch.yellow.line });
      g.moveTo(w * 0.32, h * 0.26)
        .quadraticCurveTo(w * 0.24, h * 0.32, w * 0.3, h * 0.38)
        .stroke({ width: 2, color: ink, alpha: 0.4 });
      boat(0.7);
      break;
    case 'pond':
      g.ellipse(w * 0.5, h * 0.86, w * 0.3, h * 0.06).fill(swatch.blue.fill);
      break;
    case 'garland':
      g.moveTo(w * 0.04, h * 0.18)
        .quadraticCurveTo(w * 0.5, h * 0.36, w * 0.96, h * 0.18)
        .stroke({ width: 3, color: ink, alpha: 0.45 });
      break;
    case 'boats':
      g.rect(w * 0.1, h * 0.52, w * 0.32, h * 0.3)
        .fill(swatch.yellow.light)
        .stroke({ width: 3, color: swatch.yellow.line });
      boat(0.72);
      break;
    case 'twos':
      // A house waiting for two windows, two boats for two sails, and a fence with two boards missing.
      g.poly([w * 0.03, h * 0.36, w * 0.26, h * 0.16, w * 0.49, h * 0.36])
        .fill(swatch.red.fill)
        .stroke({ width: 3, color: swatch.red.line });
      g.rect(w * 0.06, h * 0.36, w * 0.4, h * 0.32)
        .fill(swatch.yellow.light)
        .stroke({ width: 3, color: swatch.yellow.line });
      g.rect(w * 0.5, h * 0.62, w * 0.46, h * 0.1).fill(swatch.blue.fill);
      for (const x of [0.52, 0.76]) {
        g.poly([w * x, h * 0.57, w * (x + 0.2), h * 0.57, w * (x + 0.17), h * 0.64, w * (x + 0.03), h * 0.64])
          .fill(swatch.brown.fill)
          .stroke({ width: 3, color: swatch.brown.line });
        g.rect(w * (x + 0.09), h * 0.28, w * 0.012, h * 0.29).fill(swatch.brown.line);
      }
      g.rect(w * 0.04, h * 0.8, w * 0.44, h * 0.03)
        .rect(w * 0.04, h * 0.89, w * 0.44, h * 0.03)
        .fill(swatch.brown.light);
      for (const x of [0.03, 0.22, 0.41])
        g.rect(w * x, h * 0.76, w * 0.06, h * 0.2)
          .fill(swatch.brown.fill)
          .stroke({ width: 2, color: swatch.brown.line });
      break;
    case 'garden': {
      // A garden path: a snail waiting for its shell, flowers, and a sitting cat when a tail is wanted.
      g.moveTo(w * 0.3, h * 0.94)
        .quadraticCurveTo(w * 0.5, h * 0.8, w * 0.7, h * 0.72)
        .stroke({ width: h * 0.06, color: swatch.brown.light, cap: 'round' });
      g.ellipse(w * 0.22, h * 0.72, w * 0.16, h * 0.04)
        .fill(swatch.green.fill)
        .stroke({ width: 3, color: swatch.green.line });
      g.moveTo(w * 0.07, h * 0.71)
        .lineTo(w * 0.04, h * 0.6)
        .moveTo(w * 0.1, h * 0.71)
        .lineTo(w * 0.1, h * 0.6)
        .stroke({ width: 2, color: swatch.green.line });
      g.circle(w * 0.04, h * 0.6, w * 0.012)
        .circle(w * 0.1, h * 0.6, w * 0.012)
        .fill(ink);
      for (const [x, y, col] of [
        [0.48, 0.2, 'pink'],
        [0.6, 0.12, 'yellow'],
        [0.12, 0.2, 'purple'],
      ] as const) {
        g.circle(w * x, h * y, w * 0.035)
          .fill(swatch[col].fill)
          .circle(w * x, h * y, w * 0.012)
          .fill(swatch.yellow.light);
      }
      if (slots.some((s) => s.piece === 'cat-tail')) {
        g.ellipse(w * 0.76, h * 0.56, w * 0.09, h * 0.12)
          .fill(swatch.orange.light)
          .stroke({ width: 3, color: swatch.orange.line });
        g.circle(w * 0.72, h * 0.38, w * 0.07)
          .fill(swatch.orange.light)
          .stroke({ width: 3, color: swatch.orange.line });
        g.poly([w * 0.66, h * 0.35, w * 0.67, h * 0.27, w * 0.7, h * 0.32])
          .poly([w * 0.74, h * 0.32, w * 0.77, h * 0.27, w * 0.78, h * 0.35])
          .fill(swatch.orange.line);
        g.circle(w * 0.7, h * 0.38, w * 0.01)
          .circle(w * 0.745, h * 0.38, w * 0.01)
          .fill(ink);
      }
      break;
    }
    default: // meadow, mountains and day: sky and ground only
  }
}

/** A dashed line along the points (in paper units, scaled by `s`), about 18 units on and 12 off. */
export function dashes(g: Graphics, pts: readonly Point[], width: number, s: number) {
  let run = 0,
    on = true;
  g.moveTo(pts[0][0] * s, pts[0][1] * s);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i];
    run += Math.hypot(b[0] - a[0], b[1] - a[1]) * s;
    if (on) g.lineTo(b[0] * s, b[1] * s);
    else g.moveTo(b[0] * s, b[1] * s);
    if (run >= (on ? 18 : 12)) {
      run = 0;
      on = !on;
    }
  }
  g.stroke({ width, color: ink, alpha: 0.7, cap: 'round' });
}

/** The small paper bee that flies the lit stretch after a hint, centred on (0, 0). */
export function drawBee(g: Graphics): Graphics {
  return g
    .ellipse(-8, -10, 9, 6)
    .ellipse(8, -10, 9, 6)
    .fill({ color: 0xffffff, alpha: 0.9 })
    .ellipse(0, 0, 14, 10)
    .fill(swatch.yellow.fill)
    .stroke({ width: 3, color: ink })
    .moveTo(-3, -9)
    .lineTo(-3, 9)
    .moveTo(4, -9)
    .lineTo(4, 9)
    .stroke({ width: 3, color: ink });
}
