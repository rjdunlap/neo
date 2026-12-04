import type { Graphics } from 'pixi.js';
import { ink, swatch, type ColorName } from '../../art/palette';
import type { Point } from '../../learning/tracing/strokes';
import type { PieceId, Rect, Strip } from './logic';

// The host's picture and the pieces her strokes become, imported only by `game.ts` so they stay in the lazy chunk.

/** The paper colors the strips cycle through. */
export const PAPERS: ColorName[] = ['yellow', 'blue', 'pink', 'green', 'orange', 'teal', 'purple'];

export const SKY: ReadonlySet<PieceId> = new Set<PieceId>(['clouds', 'tail', 'smoke']);

/** Pieces drawn under the others in the picture: the house under its window, the present under its ribbon, the boat under its mast. */
export const BEHIND: ReadonlySet<PieceId> = new Set<PieceId>(['house', 'present', 'cabin', 'sail']);

/** Level 1's marks: each lifted touch sprouts flowers in the meadow, fish in the pond, or birds in the sky. */
export function sprout(g: Graphics, piece: PieceId, x: number, y: number, color: ColorName, k = 1) {
  const c = swatch[color];
  if (piece === 'pond') {
    g.ellipse(x, y, 13 * k, 8 * k)
      .fill(c.fill)
      .stroke({ width: 2, color: c.line })
      .poly([x + 11 * k, y, x + 21 * k, y - 8 * k, x + 21 * k, y + 8 * k])
      .fill(c.fill)
      .stroke({ width: 2, color: c.line, join: 'round' })
      .circle(x - 6 * k, y - 2 * k, 2 * k)
      .fill(ink);
  } else if (piece === 'sky') {
    g.moveTo(x - 14 * k, y - 4 * k)
      .quadraticCurveTo(x - 7 * k, y - 12 * k, x, y)
      .quadraticCurveTo(x + 7 * k, y - 12 * k, x + 14 * k, y - 4 * k)
      .stroke({ width: 4 * k, color: c.line, cap: 'round', join: 'round' });
  } else {
    for (let i = 0; i < 5; i++)
      g.circle(
        x + Math.cos((i * 2 * Math.PI) / 5) * 11 * k,
        y - 14 * k + Math.sin((i * 2 * Math.PI) / 5) * 11 * k,
        8 * k,
      ).fill(c.fill);
    g.circle(x, y - 14 * k, 6 * k)
      .fill(swatch.yellow.fill)
      .moveTo(x, y - 4 * k)
      .lineTo(x, y + 10 * k)
      .stroke({ width: 4 * k, color: swatch.green.line });
  }
}

/** Map strip points into a slot (the stroke's own bounds stretched to the slot). */
function fitter(all: readonly Point[], r: Rect): (p: Point) => [number, number] {
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity;
  for (const [x, y] of all) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const w = Math.max(1e-6, x1 - x0),
    h = Math.max(1e-6, y1 - y0);
  return ([x, y]) => [r.x + ((x - x0) / w) * r.w, r.y + ((y - y0) / h) * r.h];
}

/** A strip's piece in the picture: her strokes turned into the thing they become (or a soft outline where it will go). */
export function drawPiece(g: Graphics, strip: Strip, paths: readonly Point[][], r: Rect, ghost: boolean) {
  const all = paths.flat();
  if (!all.length) return;
  const f = fitter(all, r);
  const poly = (pts: readonly Point[]) => pts.flatMap((p) => f(p));
  const line = (pts: readonly Point[], width: number, color: number, alpha = 1) => {
    const [x, y] = f(pts[0]);
    g.moveTo(x, y);
    for (const p of pts.slice(1)) g.lineTo(...f(p));
    g.stroke({ width, color, alpha, cap: 'round', join: 'round' });
  };
  if (ghost) {
    for (const p of paths) line(p, 4, 0xffffff, 0.7);
    return;
  }
  const below = (pts: readonly Point[], color: ColorName) => {
    g.poly([...poly(pts), r.x + r.w, r.y + r.h + 4, r.x, r.y + r.h + 4]).fill(swatch[color].fill);
    line(pts, 4, swatch[color].line);
  };
  const above = (pts: readonly Point[], color: ColorName) => {
    g.poly([...poly(pts), r.x + r.w, r.y - 4, r.x, r.y - 4]).fill(swatch[color].fill);
    line(pts, 4, swatch[color].line);
  };
  const at = (pts: readonly Point[], u: number) => f(pts[Math.floor((pts.length - 1) * u)]);
  const ends = (pts: readonly Point[]) => {
    let lo = pts[0],
      hi = pts[0];
    for (const p of pts) {
      if (p[0] < lo[0]) lo = p;
      if (p[0] > hi[0]) hi = p;
    }
    return [f(lo), f(hi)];
  };
  const MARKS = ['pink', 'yellow', 'red', 'purple'] as const;
  switch (strip.piece) {
    case 'meadow':
    case 'pond':
    case 'sky': {
      const band =
        strip.piece === 'meadow'
          ? swatch.green.fill
          : strip.piece === 'pond'
            ? swatch.blue.fill
            : swatch.blue.light;
      g.rect(r.x, r.y + r.h * 0.5, r.w, r.h * 0.5).fill(band);
      for (let i = 0; i < 6; i++) {
        const x = r.x + ((i + 0.5) / 6) * r.w,
          y = r.y + r.h * (strip.piece === 'meadow' ? 0.45 : 0.75);
        if (strip.piece === 'meadow')
          g.circle(x, y, 6)
            .fill(swatch[MARKS[i % 4]].fill)
            .circle(x, y, 2.5)
            .fill(swatch.yellow.line);
        else
          sprout(
            g,
            strip.piece,
            x,
            y,
            strip.piece === 'pond' ? (['orange', 'yellow', 'red'] as const)[i % 3] : 'purple',
            0.45,
          );
      }
      break;
    }
    case 'ground':
      below(paths[0], 'green');
      break;
    case 'road': {
      // A grey road under her line, with white dashes and a car on it.
      g.poly([...poly(paths[0]), r.x + r.w, r.y + r.h + 4, r.x, r.y + r.h + 4]).fill(swatch.white.line);
      line(paths[0], 4, ink);
      const [[x0, y], [x1]] = ends(paths[0]);
      for (let x = x0 + 8; x < x1 - 14; x += 26)
        g.moveTo(x, y + r.h * 0.7 + 4).lineTo(x + 12, y + r.h * 0.7 + 4);
      g.stroke({ width: 3, color: 0xffffff, cap: 'round' });
      const cx = x0 + (x1 - x0) * 0.12;
      g.roundRect(cx - 22, y - 22, 44, 16, 6)
        .fill(swatch.red.fill)
        .stroke({ width: 2, color: swatch.red.line })
        .roundRect(cx - 12, y - 32, 22, 12, 4)
        .fill(swatch.blue.light)
        .stroke({ width: 2, color: swatch.red.line })
        .circle(cx - 12, y - 5, 6)
        .circle(cx + 12, y - 5, 6)
        .fill(ink);
      break;
    }
    case 'washing': {
      const [[x0, y0], [x1, y1]] = ends(paths[0]);
      g.moveTo(x0, y0)
        .lineTo(x0, y0 + 30)
        .moveTo(x1, y1)
        .lineTo(x1, y1 + 30)
        .stroke({ width: 5, color: swatch.brown.line, cap: 'round' });
      line(paths[0], 3, swatch.brown.line);
      const socks = ['red', 'blue', 'yellow', 'pink', 'green'] as const;
      socks.forEach((c, i) => {
        const [x, y] = at(paths[0], (i + 0.6) / (socks.length + 0.2));
        g.poly([x - 5, y, x + 5, y, x + 5, y + 16, x + 12, y + 20, x + 12, y + 26, x - 5, y + 26])
          .fill(swatch[c].fill)
          .stroke({ width: 2, color: swatch[c].line, join: 'round' });
      });
      break;
    }
    case 'mountains':
      below(paths[0], 'purple');
      break;
    case 'teeth': {
      above(paths[0], 'green');
      g.poly([...poly(paths[0]), r.x + r.w, r.y + r.h, r.x, r.y + r.h]).fill(0xffffff);
      line(paths[0], 3, swatch.white.line);
      g.rect(r.x, r.y + r.h * 0.88, r.w, r.h * 0.12).fill(swatch.green.fill);
      const [ex, ey] = [r.x + r.w * 0.12, r.y - 4];
      g.circle(ex, ey, 9)
        .fill(0xffffff)
        .stroke({ width: 2, color: swatch.green.line })
        .circle(ex + 2, ey, 4)
        .fill(ink);
      break;
    }
    case 'crown': {
      below(paths[0], 'yellow');
      (['red', 'blue', 'green'] as const).forEach((c, i) =>
        g.circle(r.x + r.w * (0.25 + i * 0.25), r.y + r.h * 0.84, 5).fill(swatch[c].fill),
      );
      break;
    }
    case 'sea': {
      below(paths[0], 'blue');
      const [bx, by] = f(paths[0][Math.floor(paths[0].length * 0.6)]);
      g.poly([bx - 16, by - 8, bx + 16, by - 8, bx + 10, by + 2, bx - 10, by + 2])
        .fill(swatch.red.fill)
        .stroke({ width: 2, color: swatch.red.line });
      g.poly([bx, by - 9, bx, by - 30, bx + 13, by - 12])
        .fill(0xffffff)
        .stroke({ width: 2, color: swatch.white.line });
      break;
    }
    case 'snake': {
      line(paths[0], 16, swatch.green.line);
      line(paths[0], 10, swatch.green.fill);
      const [hx, hy] = f(paths[0].at(-1)!);
      g.ellipse(hx + 4, hy, 13, 10)
        .fill(swatch.green.fill)
        .stroke({ width: 3, color: swatch.green.line })
        .circle(hx + 7, hy - 3, 2.5)
        .fill(ink)
        .moveTo(hx + 16, hy + 2)
        .lineTo(hx + 24, hy + 2)
        .lineTo(hx + 28, hy - 1)
        .moveTo(hx + 24, hy + 2)
        .lineTo(hx + 28, hy + 5)
        .stroke({ width: 2, color: swatch.red.line });
      break;
    }
    case 'tail': {
      line(paths[0], 3, swatch.white.line);
      for (let i = 1; i <= 4; i++) {
        const [x, y] = at(paths[0], i / 5),
          c = swatch[MARKS[i % 4]];
        g.poly([x - 7, y - 5, x, y, x - 7, y + 5])
          .poly([x + 7, y - 5, x, y, x + 7, y + 5])
          .fill(c.fill);
      }
      const [kx, ky] = f(paths[0][0]);
      g.poly([kx - 6, ky - 26, kx + 10, ky - 6, kx - 2, ky + 2, kx - 18, ky - 16])
        .fill(swatch.orange.fill)
        .stroke({ width: 3, color: swatch.orange.line, join: 'round' });
      break;
    }
    case 'fence':
      for (const p of paths) line(p, 9, swatch.brown.line);
      line(
        [
          paths[0][Math.floor(paths[0].length * 0.35)],
          [paths.at(-1)!.at(-1)![0], paths[0][Math.floor(paths[0].length * 0.35)][1]],
        ],
        6,
        swatch.brown.fill,
      );
      break;
    case 'rain': {
      for (const p of paths) line(p, 5, swatch.blue.line);
      for (let i = 0; i < 4; i++)
        g.circle(r.x + r.w * (0.2 + i * 0.2), r.y - 8 - (i % 2) * 6, 22).fill(0xffffff);
      g.roundRect(r.x + r.w * 0.06, r.y - 14, r.w * 0.88, 20, 10).fill(0xffffff);
      break;
    }
    case 'candles': {
      g.roundRect(r.x - r.w * 0.05, r.y + r.h, r.w * 1.1, r.h, 8)
        .fill(swatch.pink.fill)
        .stroke({ width: 3, color: swatch.pink.line })
        .rect(r.x - r.w * 0.05, r.y + r.h * 1.45, r.w * 1.1, 5)
        .fill(0xffffff);
      paths.forEach((p, i) => {
        line(p, 8, swatch[(['blue', 'yellow', 'green'] as const)[i % 3]].line);
        const [x, y] = f(p[0]);
        g.ellipse(x, y - 9, 5, 8)
          .fill(swatch.orange.fill)
          .ellipse(x, y - 7, 2.5, 4)
          .fill(swatch.yellow.fill);
      });
      break;
    }
    case 'sun':
      g.poly(poly(paths[0])).fill(swatch.yellow.fill).stroke({ width: 4, color: swatch.yellow.line });
      break;
    case 'balloon': {
      const [bx, by] = [r.x + r.w / 2, r.y + r.h];
      g.moveTo(bx, by)
        .quadraticCurveTo(bx - 10, by + r.h * 0.3, bx + 4, by + r.h * 0.6)
        .stroke({ width: 2, color: swatch.white.line });
      g.poly(poly(paths[0])).fill(swatch.red.fill).stroke({ width: 4, color: swatch.red.line });
      g.poly([bx - 6, by + 6, bx + 6, by + 6, bx, by - 2]).fill(swatch.red.line);
      break;
    }
    case 'wheel': {
      const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2];
      g.roundRect(r.x - r.w * 0.5, r.y - r.h * 0.2, r.w * 1.6, r.h * 0.5, 6)
        .fill(swatch.orange.fill)
        .stroke({ width: 3, color: swatch.orange.line });
      g.poly(poly(paths[0]))
        .fill({ color: 0xffffff, alpha: 0.6 })
        .stroke({ width: 7, color: swatch.brown.line });
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4;
        g.moveTo(cx - Math.cos(a) * r.w * 0.45, cy - Math.sin(a) * r.h * 0.45).lineTo(
          cx + Math.cos(a) * r.w * 0.45,
          cy + Math.sin(a) * r.h * 0.45,
        );
      }
      g.stroke({ width: 3, color: swatch.brown.line }).circle(cx, cy, 5).fill(swatch.brown.line);
      break;
    }
    case 'sheep':
      line(paths[0], 14, swatch.white.line);
      line(paths[0], 9, 0xffffff);
      break;
    case 'clouds':
      line(paths[0], 20, swatch.white.line);
      line(paths[0], 15, 0xffffff);
      break;
    case 'smoke': {
      const [sx, sy] = f(paths[0][0]);
      g.rect(sx - 10, sy + 2, 20, 30)
        .fill(swatch.red.fill)
        .stroke({ width: 3, color: swatch.red.line });
      line(paths[0], 12, swatch.white.line, 0.8);
      line(paths[0], 7, 0xffffff, 0.9);
      break;
    }
    case 'window':
      g.rect(r.x, r.y, r.w, r.h).fill(swatch.blue.light).stroke({ width: 4, color: swatch.brown.line });
      for (const p of paths) line(p, 4, swatch.brown.line);
      break;
    case 'house':
      g.poly(poly(paths[0])).fill(swatch.yellow.fill).stroke({ width: 4, color: swatch.yellow.line });
      break;
    case 'roof':
      g.poly(poly(paths[0])).fill(swatch.red.fill).stroke({ width: 4, color: swatch.red.line });
      break;
    case 'present':
      g.poly(poly(paths[0])).fill(swatch.purple.fill).stroke({ width: 4, color: swatch.purple.line });
      break;
    case 'ribbon':
      for (const p of paths) {
        line(p, 12, swatch.yellow.line);
        line(p, 7, swatch.yellow.fill);
      }
      break;
    case 'bow': {
      g.poly(poly(paths[0]))
        .fill(swatch.yellow.fill)
        .stroke({ width: 4, color: swatch.yellow.line, join: 'round' });
      const [tx, ty] = f(paths[0][0]);
      g.circle(tx, ty, 7).fill(swatch.yellow.line);
      break;
    }
    case 'cabin': {
      g.rect(0, r.y + r.h * 0.7, r.x + r.w * 1.45, r.h * 0.9).fill(swatch.blue.fill);
      g.poly(poly(paths[0])).fill(swatch.red.fill).stroke({ width: 4, color: swatch.red.line });
      break;
    }
    case 'mast':
      for (const p of paths) line(p, 7, swatch.brown.line);
      break;
    case 'sail':
      g.poly(poly(paths[0])).fill(0xffffff).stroke({ width: 4, color: swatch.white.line });
      break;
    case 'bridge':
      line(paths.flat(), 10, swatch.brown.line);
      line(paths.flat(), 5, swatch.brown.fill);
      break;
    case 'bunting':
      line(paths.flat(), 6, swatch.pink.line);
      break;
    case 'kite': {
      // Paper stretched over her crossed sticks, corner to corner, and a tail of bows blowing sideways, clear of the rain cloud.
      const [a, b] = paths,
        corners = [a[0], b[0], a.at(-1)!, b.at(-1)!];
      g.poly(poly(corners))
        .fill(swatch.orange.fill)
        .stroke({ width: 3, color: swatch.orange.line, join: 'round' });
      for (const p of paths) line(p, 5, swatch.brown.line);
      const [tx, ty] = f(b.at(-1)!);
      g.moveTo(tx, ty)
        .quadraticCurveTo(tx - 16, ty + 8, tx - 34, ty + 4)
        .stroke({ width: 2, color: swatch.white.line });
      for (const [i, k] of [0.45, 0.85].entries()) {
        const [x, y] = [tx - 34 * k, ty + 6 * k],
          c = swatch[MARKS[i]];
        g.poly([x - 7, y - 5, x, y, x - 7, y + 5])
          .poly([x + 7, y - 5, x, y, x + 7, y + 5])
          .fill(c.fill);
      }
      break;
    }
    case 'treasure': {
      // A sandy patch on the grass, her X on it in red: the treasure is here.
      g.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w * 0.7, r.h * 0.9)
        .fill(swatch.yellow.light)
        .stroke({ width: 2, color: swatch.yellow.line });
      for (const p of paths) line(p, 7, swatch.red.line);
      break;
    }
    case 'snail': {
      // A soft body along the grass, its head and eye stalks out to the right, and her spiral as the shell on its back.
      const by = r.y + r.h * 0.92;
      g.roundRect(r.x - r.w * 0.06, by - r.h * 0.12, r.w * 1.24, r.h * 0.24, r.h * 0.12).fill(
        swatch.yellow.fill,
      );
      const [hx, hy] = [r.x + r.w * 1.1, by - r.h * 0.04];
      for (const dx of [-6, 6])
        g.moveTo(hx + dx * 0.4, hy)
          .lineTo(hx + dx, hy - r.h * 0.42)
          .stroke({ width: 3, color: swatch.yellow.line, cap: 'round' })
          .circle(hx + dx, hy - r.h * 0.42, 4)
          .fill(ink);
      g.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w * 0.56, r.h * 0.56).fill(swatch.orange.light);
      line(paths[0], 6, swatch.brown.line);
      break;
    }
    case 'glasses': {
      // Two lenses in her eight's loops, and the arms reaching back from its ends.
      for (const x of [1.1, 2.3]) {
        const [lx, ly] = f([x, 0.5]);
        g.ellipse(lx, ly, r.w * 0.2, r.h * 0.38).fill({ color: swatch.blue.light, alpha: 0.8 });
      }
      line(paths[0], 6, ink);
      const [[lx, ly], [rx, ry]] = ends(paths[0]);
      g.moveTo(lx, ly)
        .lineTo(lx - r.w * 0.1, ly - r.h * 0.4)
        .moveTo(rx, ry)
        .lineTo(rx + r.w * 0.1, ry - r.h * 0.4)
        .stroke({ width: 5, color: ink, cap: 'round' });
      break;
    }
    case 'racetrack': {
      // A grey track along her eight with a white line down the middle, and a little red car at the start.
      line(paths[0], 14, swatch.white.line);
      line(paths[0], 2, 0xffffff);
      const [cx, cy] = f(paths[0][0]);
      g.roundRect(cx - 9, cy - 6, 18, 12, 4)
        .fill(swatch.red.fill)
        .stroke({ width: 2, color: swatch.red.line });
      break;
    }
  }
}

/** The host's crayon drawing behind the pieces: sky and grass, and a house wall when the window comes first. */
export function drawScene(g: Graphics, w: number, h: number) {
  g.roundRect(0, 0, w, h, 18).fill(0xffffff).stroke({ width: 5, color: swatch.white.line });
  g.roundRect(4, 4, w - 8, h * 0.7, 14).fill(swatch.blue.light);
  g.rect(4, h * 0.7, w - 8, h * 0.3 - 4).fill(swatch.green.light);
}
