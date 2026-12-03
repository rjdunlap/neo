// Egg Catch's drawing: the hens' shelf, hay, chutes, gates, sorting disc, hints and hatching finale. Imported only by
// `game.ts`, so it stays in the game's lazy chunk; what the listing (`index.ts`) also draws lives in `common.ts`.

import { Graphics } from 'pixi.js';
import { swatch, wood } from '../../art/palette';
import { GO_RADIUS, HORIZON, SHELL, type RouteGeo, type Shell } from './logic';

const HAY = { fill: 0xf3dc8a, line: 0xd9b95a };

export const EGG_BACKDROP = {
  sky: [0xf6d1b8, 0xfff1e3] as [number, number],
  hills: [0xc8ecb0, 0x9edb86] as [number, number],
  horizon: HORIZON,
  clouds: 2,
  seed: 9,
};

export function chickArt() {
  return new Graphics()
    .circle(0, 0, 22)
    .fill(swatch.yellow.fill)
    .stroke({ width: 3, color: swatch.yellow.line })
    .circle(8, -4, 4)
    .fill(0x2b2b3a)
    .poly([18, 0, 30, 4, 18, 8])
    .fill(swatch.orange.fill);
}

export function hayArt(w = 150): Graphics {
  const g = new Graphics();
  g.ellipse(0, 0, w / 2, 26)
    .fill(HAY.fill)
    .stroke({ width: 4, color: HAY.line });
  for (let i = 0; i < 9; i++)
    g.moveTo(-w / 2 + 12 + (i * (w - 24)) / 8, -6)
      .lineTo(-w / 2 + 20 + (i * (w - 24)) / 8, -24)
      .stroke({ width: 3, color: HAY.line });
  return g;
}

export function nestArt(): Graphics {
  const g = hayArt(170);
  g.ellipse(0, -6, 52, 14).fill(0xc9a46a);
  return g;
}

export function drawGoButton(g: Graphics): Graphics {
  return g
    .circle(0, 0, GO_RADIUS)
    .fill(swatch.green.fill)
    .stroke({ width: 5, color: swatch.green.line })
    .poly([-14, -25, 25, 0, -14, 25])
    .fill(0xffffff);
}

export function drawShelfBar(s: Graphics, x: number, y: number, w: number): Graphics {
  return s.roundRect(x, y, w, 24, 10).fill(wood.fill).stroke({ width: 5, color: wood.line });
}

export function drawBigNest(s: Graphics, x: number, y: number): Graphics {
  return s.ellipse(x, y, 130, 30).fill(HAY.fill).stroke({ width: 5, color: HAY.line });
}

export function glowBrownEgg(node: Graphics): Graphics {
  return node.circle(0, 0, 40).stroke({ width: 6, color: 0xfff3a0 });
}

export function drawLaneGlowArt(g: Graphics, x: number, floor: number, clock: number): Graphics {
  return g
    .ellipse(x, floor + 18, 96 + 8 * Math.sin(clock * 6), 40)
    .fill({ color: 0xfff3a0, alpha: 0.6 })
    .stroke({ width: 6, color: 0xffc83a, alpha: 0.9 });
}

export function drawChutesArt(
  g: Graphics,
  o: RouteGeo,
  singleGate: boolean,
  peg: { x: number; y: number } | null,
  whiteBranch: number | null,
) {
  const seg = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 34, color: wood.line, cap: 'round' });
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 24, color: wood.light, cap: 'round' });
  };
  seg(o.entry, o.gate[0]);
  if (!singleGate) {
    seg(o.gate[0], o.gate[1]);
    seg(o.gate[0], o.gate[2]);
  }
  for (let i = 0; i < o.exit.length; i++) {
    seg(o.gate[singleGate ? 0 : i < 2 ? 1 : 2], o.exit[i]);
    seg(o.exit[i], o.bin[i]);
  }
  if (peg) {
    // The sorting gate's peg, its home beside the entry.
    g.circle(peg.x, peg.y, 58).fill({ color: wood.light, alpha: 0.7 }).stroke({ width: 5, color: wood.line });
  }
  if (whiteBranch !== null) {
    seg(
      { x: o.gate[whiteBranch].x + (whiteBranch === 1 ? -100 : 100), y: o.gate[whiteBranch].y - 110 },
      o.gate[whiteBranch],
    );
  }
}

export function drawTraceArt(g: Graphics, o: RouteGeo, exit: number | null) {
  if (exit === null) return;
  const path = [o.entry, o.gate[0], o.gate[exit < 2 ? 1 : 2], o.exit[exit], o.bin[exit]];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 19);
    for (let j = 0; j < n; j++)
      g.circle(a.x + ((b.x - a.x) * j) / n, a.y + ((b.y - a.y) * j) / n, 5).fill(swatch.purple.line);
  }
}

export function drawPredictGates(
  g: Graphics,
  o: RouteGeo,
  gates: [boolean, boolean, boolean],
  hintExit: number | null,
  clock: number,
) {
  // Gates are locked; after two misses the egg's whole path glows.
  for (let i = 0; i < 3; i++) {
    const p = o.gate[i];
    const right = gates[i];
    const to = {
      x: p.x + (right ? (i === 0 ? 190 : 95) : -(i === 0 ? 190 : 95)) * 0.42,
      y: p.y + 130 * 0.42,
    };
    g.circle(p.x, p.y, 40)
      .fill({ color: 0xffffff, alpha: 0.8 })
      .stroke({ width: 5, color: swatch.purple.line });
    g.moveTo(p.x, p.y).lineTo(to.x, to.y).stroke({ width: 18, color: swatch.purple.fill, cap: 'round' });
  }
  if (hintExit !== null) {
    const path = [o.entry, o.gate[0], o.gate[hintExit >= 2 ? 2 : 1], o.exit[hintExit], o.bin[hintExit]];
    g.moveTo(path[0].x, path[0].y);
    for (const q of path.slice(1)) g.lineTo(q.x, q.y);
    g.stroke({
      width: 14,
      color: swatch.yellow.fill,
      alpha: 0.6 + 0.3 * Math.sin(clock * 6),
      cap: 'round',
      join: 'round',
    });
  }
}

export function drawRouteGates(
  g: Graphics,
  o: RouteGeo,
  gates: [boolean, boolean, boolean],
  opts: {
    sorterAt: number | null;
    singleGate: boolean;
    flipflop: boolean;
    springUntil: number;
    clock: number;
    hinting: boolean;
    want: { gate: number; right: boolean }[];
  },
) {
  const { sorterAt, singleGate, flipflop, springUntil, clock, hinting, want } = opts;
  for (let i = 0; i < o.gate.length; i++) {
    const p = o.gate[i];
    // Level 13: the sorting gate covers the plain gate at its junction (whose setting waits under it).
    if (i === sorterAt) continue;
    const right = gates[i];
    const dx = i === 0 ? 190 : 95;
    const to = { x: p.x + (right ? dx : -dx) * 0.42, y: p.y + (i === 0 ? 130 : 130) * 0.42 };
    const glow = want.find((w) => w.gate === i);
    if (glow && singleGate) {
      const end = o.exit[glow.right ? 1 : 0];
      g.moveTo(p.x, p.y)
        .lineTo(end.x, end.y)
        .stroke({
          width: 18,
          color: swatch.yellow.fill,
          alpha: 0.65 + 0.2 * Math.sin(clock * 7),
          cap: 'round',
        });
    }
    if (glow)
      g.circle(p.x, p.y, 62 + 5 * Math.sin(clock * 7)).fill({
        color: 0xfff3a0,
        alpha: glow.right === right ? 0.35 : 0.85,
      });
    g.circle(p.x, p.y, 40)
      .fill({ color: 0xffffff, alpha: 0.8 })
      .stroke({ width: 5, color: swatch.purple.line });
    g.moveTo(p.x, p.y).lineTo(to.x, to.y).stroke({ width: 18, color: swatch.purple.fill, cap: 'round' });
    g.circle(p.x, p.y, 10).fill(swatch.purple.line);
    if (i === 0 && flipflop) {
      const bounce = clock < springUntil ? 6 * Math.sin((springUntil - clock) * 22) : 0;
      for (let j = 0; j < 3; j++) {
        const y = p.y - 54 - j * 8 + bounce;
        g.moveTo(p.x - 18, y)
          .quadraticCurveTo(p.x, y - 14, p.x + 18, y)
          .stroke({ width: 5, color: swatch.purple.line });
      }
      if (hinting) {
        // A curved arrow shows the automatic change after the first egg.
        g.moveTo(p.x + 62, p.y - 35)
          .quadraticCurveTo(p.x + 105, p.y, p.x + 62, p.y + 35)
          .stroke({ width: 6, color: swatch.purple.line });
        g.poly([p.x + 62, p.y + 35, p.x + 80, p.y + 31, p.x + 68, p.y + 17]).fill(swatch.purple.line);
      }
    }
  }
}

export function drawSorterDisc(g: Graphics) {
  const half = (side: 1 | -1, shell: 'brown' | 'white') => {
    const c = SHELL[shell];
    g.moveTo(0, -52)
      .arc(0, 0, 52, -Math.PI / 2, Math.PI / 2, side === -1)
      .closePath()
      .fill(c.fill)
      .stroke({ width: 5, color: shell === 'brown' ? c.line : swatch.purple.line });
    g.ellipse(side * 24, -16, 10, 13)
      .fill(c.fill)
      .stroke({ width: 3, color: c.line });
    // Its arrow, down and out the way that shell rolls.
    g.moveTo(side * 10, 10)
      .lineTo(side * 34, 34)
      .stroke({ width: 7, color: swatch.purple.line, cap: 'round' });
    g.poly([side * 40, 40, side * 22, 38, side * 38, 22]).fill(swatch.purple.line);
  };
  half(1, 'brown');
  half(-1, 'white');
  g.circle(0, 0, 9).fill(swatch.purple.line);
}

export function drawSorterHintArt(
  glow: Graphics,
  gateArt: Graphics,
  clock: number,
  lit: { brown: boolean } | null,
  hint: { place: number } | { turn: true } | { gate: number } | null,
  gates: { x: number; y: number }[],
) {
  const face = (brown: boolean, alpha: number) =>
    glow
      .moveTo(0, -52)
      .arc(0, 0, 52, -Math.PI / 2, Math.PI / 2, !brown)
      .closePath()
      .fill({ color: 0xfff3a0, alpha });
  if (lit) face(lit.brown, 0.7);
  else if (hint && 'turn' in hint) face(true, 0.35 + 0.3 * Math.sin(clock * 7));
  if (hint && 'place' in hint && hint.place !== undefined) {
    const p = gates[hint.place];
    gateArt.circle(p.x, p.y, 70 + 6 * Math.sin(clock * 7)).fill({ color: 0xfff3a0, alpha: 0.85 });
  }
}

export function endingPanelArt(width: number, extra: number): Graphics {
  return new Graphics()
    .roundRect(-width / 2, -150 - extra, width, 290 + 2 * extra, 40)
    .fill({ color: 0xfff1e3, alpha: 0.97 })
    .stroke({ color: wood.line, width: 5 });
}

export function crackShellArt(node: Graphics, shell: Shell): Graphics {
  return node
    .clear()
    .poly([-24, -5, -12, 3, 0, -5, 12, 3, 24, -5])
    .lineTo(19, 22)
    .quadraticCurveTo(0, 40, -19, 22)
    .closePath()
    .fill(SHELL[shell].fill)
    .stroke({ width: 3, color: SHELL[shell].line });
}
