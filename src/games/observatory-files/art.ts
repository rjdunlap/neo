// Observatory Files' drawings, all Graphics from the shared palette: the invented sky chart and its three patterns, the
// land that hides part of it from each viewpoint, the record cards' marks, (level 4) the invented cluster window,
// its mass legend and its snapshot cards, and (level 5) the dust cloud window, eye/infrared views and photo cards.
import { Container, Graphics } from 'pixi.js';
import { cream, ink, swatch } from '../../art/palette';
import { label } from '../../ui/text';
import {
  MASKS,
  MASSES,
  PATTERNS,
  START,
  cloudShows,
  lookOf,
  type CloudFact,
  type CloudStar,
  type Fact,
  type Light,
  type Look,
  type Mass,
  type Pattern,
  type StarFact,
  type Viewpoint,
} from './logic';

const NIGHT = 0x26305a;
const NIGHT_EDGE = 0x161c3a;
const STAR = swatch.yellow.fill;
const STAR_LINE = swatch.yellow.light;
const HILL = swatch.green.line;
const HILL_EDGE = 0x2f6a22;
const TREE = 0x3d7d2c;

/** A point at `deg` counterclockwise from straight up, `d` from the middle. */
export const polar = (deg: number, d: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: -d * Math.sin(a), y: -d * Math.cos(a) };
};

const POINTS: Record<Pattern, readonly [number, number][]> = {
  zigzag: [
    [-27, 9],
    [-9, -9],
    [9, 9],
    [27, -9],
  ],
  ring: Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3;
    return [Math.round(18 * Math.cos(a)), Math.round(18 * Math.sin(a))] as [number, number];
  }),
  ladder: [
    [-10, -20],
    [-10, 0],
    [-10, 20],
    [10, -20],
    [10, 0],
    [10, 20],
  ],
};
const LINES: Record<Pattern, readonly [number, number][]> = {
  zigzag: [
    [0, 1],
    [1, 2],
    [2, 3],
  ],
  ring: [0, 1, 2, 3, 4, 5].map((i) => [i, (i + 1) % 6] as [number, number]),
  ladder: [
    [0, 1],
    [1, 2],
    [3, 4],
    [4, 5],
    [0, 3],
    [1, 4],
    [2, 5],
  ],
};

/** One pattern at (x, y), `s` times its chart size, turned `rot` radians. */
export function drawPattern(g: Graphics, p: Pattern, x: number, y: number, s = 1, rot = 0) {
  const pts = POINTS[p].map(([px, py]) => {
    const c = Math.cos(rot);
    const n = Math.sin(rot);
    return { x: x + s * (px * c - py * n), y: y + s * (px * n + py * c) };
  });
  for (const [a, b] of LINES[p])
    g.moveTo(pts[a].x, pts[a].y)
      .lineTo(pts[b].x, pts[b].y)
      .stroke({ width: Math.max(2, 3 * s), color: STAR_LINE, alpha: 0.8 });
  for (const q of pts) star(g, q.x, q.y, 6 * s);
}

function star(g: Graphics, x: number, y: number, r: number, color: number = STAR) {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const d = i % 2 ? r * 0.45 : r;
    pts.push(x + d * Math.cos(a), y + d * Math.sin(a));
  }
  g.poly(pts).fill(color);
}

/** The chart disk that turns: night sky, the three patterns at their starting places, the still star at its middle. */
export function chartArt(r: number): Container {
  const c = new Container();
  const g = new Graphics();
  g.circle(0, 0, r).fill(NIGHT).stroke({ width: 6, color: NIGHT_EDGE });
  // A few faint background stars, fixed to the chart so its turning shows.
  for (let i = 0; i < 18; i++) {
    const p = polar((i * 137) % 360, r * (0.25 + ((i * 53) % 70) / 100));
    g.circle(p.x, p.y, 2).fill({ color: cream, alpha: 0.5 });
  }
  for (const p of PATTERNS) {
    const at = polar(START[p], r * 0.64);
    // Patterns sit upright at setting 0 and turn with the chart.
    drawPattern(g, p, at.x, at.y, r / 200, (-START[p] * Math.PI) / 180);
  }
  star(g, 0, 0, 14, cream);
  c.addChild(g);
  return c;
}

/** The land over the chart from a viewpoint: hill wedges, and the dock's tree. Drawn into `g` (cleared first). */
export function drawLand(g: Graphics, view: Viewpoint, r: number) {
  g.clear();
  const inner = r * 0.33;
  const outer = r + 4;
  for (const [key, cover] of Object.entries(MASKS[view])) {
    const deg = Number(key);
    const pts: number[] = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const p = polar(deg - 22.5 + (45 * i) / steps, outer);
      pts.push(p.x, p.y);
    }
    for (let i = steps; i >= 0; i--) {
      const p = polar(deg - 22.5 + (45 * i) / steps, inner);
      pts.push(p.x, p.y);
    }
    if (cover === 'hill') g.poly(pts).fill(HILL).stroke({ width: 3, color: HILL_EDGE });
    else {
      g.poly(pts).fill({ color: NIGHT_EDGE, alpha: 0.85 });
      const mid = polar(deg, r * 0.68);
      const s = r / 200;
      g.rect(mid.x - 8 * s, mid.y + 10 * s, 16 * s, 64 * s).fill(swatch.brown.line);
      for (const [dx, dy, rr] of [
        [0, -18, 40],
        [-26, 8, 30],
        [26, 8, 30],
        [0, 22, 32],
      ])
        g.circle(mid.x + dx * s, mid.y + dy * s, rr * s)
          .fill(TREE)
          .stroke({ width: 3, color: HILL_EDGE });
    }
  }
}

/** A small picture of a viewpoint: the dock's planks by water, or a figure on top of a hill. */
export function viewArt(view: Viewpoint, s = 1): Graphics {
  const g = new Graphics();
  if (view === 'dock') {
    g.roundRect(-40 * s, 10 * s, 80 * s, 16 * s, 4 * s).fill(swatch.blue.light);
    g.rect(-30 * s, -2 * s, 52 * s, 10 * s)
      .fill(swatch.brown.fill)
      .stroke({ width: 2, color: swatch.brown.line });
    for (const x of [-26, -4, 18]) g.rect(x * s, 8 * s, 5 * s, 16 * s).fill(swatch.brown.line);
    g.circle(28 * s, -18 * s, 14 * s).fill(TREE);
    g.rect(26 * s, -6 * s, 5 * s, 16 * s).fill(swatch.brown.line);
  } else {
    g.moveTo(-42 * s, 26 * s)
      .quadraticCurveTo(0, -30 * s, 42 * s, 26 * s)
      .closePath()
      .fill(swatch.green.fill)
      .stroke({ width: 3, color: swatch.green.line });
  }
  // The watcher.
  const y = view === 'dock' ? -10 : -12;
  g.circle(-6 * s, (y - 12) * s, 6 * s).fill(ink);
  g.moveTo(-6 * s, (y - 6) * s)
    .lineTo(-6 * s, (y + 8) * s)
    .stroke({ width: 4 * s, color: ink, cap: 'round' });
  return g;
}

export function tickArt(g: Graphics, x: number, y: number, s = 1) {
  g.moveTo(x - 14 * s, y)
    .lineTo(x - 4 * s, y + 11 * s)
    .lineTo(x + 15 * s, y - 12 * s)
    .stroke({ width: 7 * s, color: swatch.green.line, cap: 'round', join: 'round' });
}
export function crossArt(g: Graphics, x: number, y: number, s = 1) {
  for (const d of [-1, 1])
    g.moveTo(x - 12 * s, y - 12 * d * s)
      .lineTo(x + 12 * s, y + 12 * d * s)
      .stroke({ width: 7 * s, color: swatch.red.fill, cap: 'round' });
}
export function arrowArt(dir: -1 | 1, s = 1): Graphics {
  const g = new Graphics();
  // A curved arrow: the chart turning back (-1) or on (1).
  g.arc(0, 6 * s, 24 * s, Math.PI * 1.1, Math.PI * 1.9).stroke({ width: 7 * s, color: ink, cap: 'round' });
  const end = dir === 1 ? -1 : 1;
  const tip = { x: -end * 24 * s * Math.cos(Math.PI * 0.1), y: 6 * s - 24 * s * Math.sin(Math.PI * 0.1) };
  g.poly([tip.x - 10 * s, tip.y - 2 * s, tip.x + 10 * s, tip.y - 2 * s, tip.x, tip.y + 14 * s]).fill(ink);
  return g;
}
export function questionMark(g: Graphics, x: number, y: number, s = 1) {
  g.moveTo(x - 10 * s, y - 8 * s)
    .arc(x, y - 8 * s, 10 * s, Math.PI, Math.PI * 2.4)
    .stroke({
      width: 6 * s,
      color: swatch.purple.line,
      cap: 'round',
    });
  g.moveTo(x + 3 * s, y + 2 * s)
    .lineTo(x, y + 7 * s)
    .stroke({ width: 6 * s, color: swatch.purple.line, cap: 'round' });
  g.circle(x, y + 16 * s, 4 * s).fill(swatch.purple.line);
}

/** One fact of a drawing in a row: the pattern on a scrap of night, then its mark (tick, cross, up arrow or tree). */
export function drawFact(g: Graphics, f: Fact, x: number, y: number, s: number, asking = false) {
  g.roundRect(x - 34 * s, y - 24 * s, 64 * s, 48 * s, 8 * s).fill(NIGHT);
  drawPattern(g, f.p, x - 2 * s, y, 0.75 * s);
  const mx = x + 52 * s;
  if (asking) questionMark(g, mx + 24 * s, y - 4 * s, s);
  if (f.cover === 'tree') {
    g.circle(mx, y - 6 * s, 14 * s).fill(TREE);
    g.rect(mx - 3 * s, y + 4 * s, 6 * s, 14 * s).fill(swatch.brown.line);
  } else if (f.at === 0) {
    g.moveTo(mx, y + 18 * s)
      .lineTo(mx, y - 14 * s)
      .stroke({ width: 6 * s, color: ink, cap: 'round' });
    g.poly([mx - 10 * s, y - 8 * s, mx + 10 * s, y - 8 * s, mx, y - 22 * s]).fill(ink);
    star(g, mx + 18 * s, y + 14 * s, 8 * s, swatch.yellow.line);
  } else if (!asking) (f.show ? tickArt : crossArt)(g, mx, y, s);
}

/** The hub icon and the sticker: the chart with a crescent of hill. */
export function iconArt(size = 200): Container {
  const c = new Container();
  const r = size / 2;
  c.addChild(chartArt(r));
  const land = new Graphics();
  drawLand(land, 'hilltop', r);
  c.addChild(land);
  return c;
}

// The cluster file (level 4) ---------------------------------------------------------------------------------------

/** Each mass's ring radius (its size gives the mass) and its steady colour: big blue-white, middle yellow, small orange. */
const RING: Record<Mass, number> = { big: 34, middle: 25, small: 17 };
const STEADY: Record<Mass, number> = {
  big: swatch.blue.light,
  middle: swatch.yellow.fill,
  small: swatch.orange.fill,
};
/** The cluster's invented star spots, in a 200-radius window: two big, three middle, four small. */
const SPOTS: Record<Mass, readonly [number, number][]> = {
  big: [
    [-90, -60],
    [62, -100],
  ],
  middle: [
    [-20, -132],
    [104, -18],
    [-112, 40],
  ],
  small: [
    [8, -40],
    [-46, 12],
    [52, 42],
    [-8, 84],
  ],
};

/** One star of a mass with a look at (x, y): its mass ring, then a steady dot, a swollen disk or a finished dot. */
export function drawStar(g: Graphics, mass: Mass, look: Look, x: number, y: number, s = 1) {
  const r = RING[mass] * s;
  g.circle(x, y, r).stroke({ width: Math.max(1.5, 2.5 * s), color: cream, alpha: 0.55 });
  if (look === 'steady') g.circle(x, y, r * 0.55).fill(STEADY[mass]);
  else if (look === 'swollen') {
    g.circle(x, y, r * 1.35).fill({ color: swatch.red.fill, alpha: 0.55 });
    g.circle(x, y, r * 1.05).fill({ color: swatch.orange.fill, alpha: 0.75 });
  } else {
    g.circle(x, y, 9 * s).stroke({ width: Math.max(1, 1.5 * s), color: swatch.white.line });
    g.circle(x, y, 5 * s).fill({ color: swatch.white.light, alpha: 0.85 });
  }
}

/**
 * The cluster window at age `h`: the same circle as the chart, not turning, every star in its mass ring with the look
 * the model gives it, and the age label along its foot, always on screen.
 */
export function clusterArt(r: number, h: number): Container {
  const c = new Container();
  const g = new Graphics();
  g.circle(0, 0, r).fill(NIGHT).stroke({ width: 6, color: NIGHT_EDGE });
  const s = r / 200;
  for (let i = 0; i < 14; i++) {
    const p = polar((i * 137) % 360, r * (0.3 + ((i * 53) % 60) / 100));
    g.circle(p.x, p.y, 1.6).fill({ color: cream, alpha: 0.35 });
  }
  for (const m of MASSES) for (const [x, y] of SPOTS[m]) drawStar(g, m, lookOf(m, h), x * s, y * s, s);
  c.addChild(g);
  const t = label('A model: millions of years\nsqueezed into a slide.', Math.round(r / 11), cream, '500');
  t.position.set(0, r * 0.7);
  c.addChild(t);
  return c;
}

/** The mass legend in the viewpoint slots: three rings, big to small, each with its steady dot, on a cream panel. */
export function legendArt(w: number, h: number): Container {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 18)
    .fill(NIGHT)
    .stroke({ width: 4, color: NIGHT_EDGE });
  const s = Math.min(1, (h - 16) / 72, w / 260);
  const pitch = Math.min(84 * s, (w - 20) / 3);
  MASSES.forEach((m, i) => drawStar(g, m, 'steady', (i - 1) * pitch, 0, s));
  c.addChild(g);
  return c;
}

/** Four camera-frame corners round a box centred on (x, y). */
function frameCorners(g: Graphics, x: number, y: number, w: number, h: number, s: number) {
  const k = 12 * s;
  for (const [dx, dy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const cx = x + (dx * w) / 2;
    const cy = y + (dy * h) / 2;
    g.moveTo(cx - dx * k, cy)
      .lineTo(cx, cy)
      .lineTo(cx, cy - dy * k)
      .stroke({ width: Math.max(2, 4 * s), color: cream, cap: 'round', join: 'round' });
  }
}

/**
 * One snapshot fact on a card: one star of its mass with its look, inside camera-frame corners. Asking (a Look-closer
 * card), the star's mass ring stands empty under a magnifier.
 */
export function drawStarFact(g: Graphics, f: StarFact, x: number, y: number, s: number, asking = false) {
  g.roundRect(x - 54 * s, y - 44 * s, 108 * s, 88 * s, 10 * s).fill(NIGHT);
  if (!asking) {
    drawStar(g, f.mass, f.look, x, y, s);
    frameCorners(g, x, y, 92 * s, 72 * s, s);
    return;
  }
  const r = RING[f.mass] * s;
  g.circle(x - 6 * s, y - 4 * s, r).stroke({ width: Math.max(1.5, 2.5 * s), color: cream, alpha: 0.8 });
  // The magnifier, over the ring's lower right.
  const mx = x + 14 * s;
  const my = y + 10 * s;
  g.circle(mx, my, 20 * s).stroke({ width: 5 * s, color: swatch.brown.light });
  g.moveTo(mx + 14 * s, my + 14 * s)
    .lineTo(mx + 30 * s, my + 30 * s)
    .stroke({ width: 8 * s, color: swatch.brown.fill, cap: 'round' });
}

// The two-view file (level 5) --------------------------------------------------------------------------------------

/** Assigned infrared palette in wavelength order: shorter blue-white to longer dim red. */
const IR_STRIPE = [
  swatch.blue.light,
  swatch.blue.fill,
  swatch.teal.fill,
  swatch.yellow.fill,
  swatch.orange.fill,
  swatch.red.fill,
  swatch.red.line,
] as const;

function drawStripe(g: Graphics, x: number, y: number, w: number, h: number) {
  const seg = w / IR_STRIPE.length;
  const left = x - w / 2;
  IR_STRIPE.forEach((c, i) => g.rect(left + i * seg, y - h / 2, seg + 0.5, h).fill(c));
  g.rect(left, y - h / 2, w, h).stroke({ width: 1.5, color: cream, alpha: 0.65 });
}

/** A closed cloud contour centred on (cx, cy), scaled by `s`. */
function cloudPath(g: Graphics, cx: number, cy: number, s: number) {
  g.moveTo(cx - 68 * s, cy + 34 * s)
    .quadraticCurveTo(cx, cy + 48 * s, cx + 68 * s, cy + 34 * s)
    .quadraticCurveTo(cx + 96 * s, cy + 16 * s, cx + 72 * s, cy - 4 * s)
    .quadraticCurveTo(cx + 66 * s, cy - 36 * s, cx + 32 * s, cy - 30 * s)
    .quadraticCurveTo(cx + 4 * s, cy - 56 * s, cx - 26 * s, cy - 32 * s)
    .quadraticCurveTo(cx - 66 * s, cy - 38 * s, cx - 72 * s, cy - 4 * s)
    .quadraticCurveTo(cx - 96 * s, cy + 16 * s, cx - 68 * s, cy + 34 * s)
    .closePath();
}

const CLOUD_BG: Record<'bright' | 'middle' | 'faint', [number, number, number]> = {
  bright: [-74, -18, 13],
  middle: [74, -14, 9.5],
  faint: [62, 34, 6.5],
};
const CLOUD_HEART: readonly [number, number][] = [
  [-17, 6],
  [17, 12],
];

/**
 * The dust-cloud window at setting (h, inside) in `light`: the same circle as the chart, not turning, with the
 * always-on wavelength legend along its top edge and the dust-model label along its foot.
 */
export function cloudArt(r: number, h: number, inside: boolean, light: Light): Container {
  const c = new Container();
  const g = new Graphics();
  g.circle(0, 0, r).fill(NIGHT).stroke({ width: 6, color: NIGHT_EDGE });
  const s = r / 200;
  const ir = light === 'infrared';
  const starColor = ir ? swatch.blue.light : STAR;
  const setting = { h, view: 'dock' as const, inside };
  const cy = 14 * s;
  // In infrared, draw the faint red cloud outline behind the stars; in visible light, draw the dark cloud over them.
  if (ir) {
    cloudPath(g, 0, cy, s);
    g.stroke({ width: 3 * s, color: swatch.red.line, alpha: 0.75 });
  }
  for (const name of ['bright', 'middle', 'faint'] as const) {
    if (!cloudShows(light, name, setting)) continue;
    const [bx, by, br] = CLOUD_BG[name];
    star(g, bx * s, cy + by * s, br * s, starColor);
  }
  if (!ir) {
    cloudPath(g, 0, cy, s);
    g.fill({ color: NIGHT_EDGE, alpha: 0.88 }).stroke({
      width: 2 * s,
      color: swatch.white.line,
      alpha: 0.45,
    });
  }
  // Young stars inside the cloud's heart.
  if (cloudShows(light, 'inside', setting)) {
    for (const [hx, hy] of CLOUD_HEART) star(g, hx * s, cy + hy * s, 7.5 * s, starColor);
  }
  // Always-on colour legend along the top edge (present in both views).
  drawStripe(g, 0, -148 * s, 120 * s, 11 * s);
  c.addChild(g);
  const endSize = Math.max(10, Math.round(r / 17));
  const shorter = label('shorter', endSize, swatch.blue.light, '500');
  shorter.position.set(-56 * s, -132 * s);
  const longer = label('longer', endSize, swatch.red.light, '500');
  longer.position.set(56 * s, -132 * s);
  const legendText = label(
    'Infrared: colours we chose,\nin wavelength order.',
    Math.max(11, Math.round(r / 15)),
    cream,
    '500',
  );
  legendText.position.set(0, -104 * s);
  const foot = label(
    'A model: how much dust\nthe light must cross.',
    Math.max(13, Math.round(r / 12)),
    cream,
    '500',
  );
  foot.position.set(0, r * 0.7);
  c.addChild(shorter, longer, legendText, foot);
  return c;
}

function drawEye(g: Graphics, x: number, y: number, s: number, stroke = ink) {
  g.moveTo(x - 24 * s, y)
    .quadraticCurveTo(x, y - 19 * s, x + 24 * s, y)
    .quadraticCurveTo(x, y + 19 * s, x - 24 * s, y)
    .closePath()
    .fill(cream)
    .stroke({ width: Math.max(1.5, 3 * s), color: stroke });
  g.circle(x, y, 9 * s).fill(swatch.blue.fill);
  g.circle(x, y, 4.5 * s).fill(ink);
  g.circle(x - 3 * s, y - 3 * s, 2 * s).fill(cream);
}

function drawCamera(g: Graphics, x: number, y: number, s: number) {
  g.roundRect(x - 22 * s, y - 14 * s, 44 * s, 28 * s, 5 * s)
    .fill(NIGHT)
    .stroke({ width: Math.max(1.5, 2.5 * s), color: ink });
  g.roundRect(x - 8 * s, y - 20 * s, 16 * s, 7 * s, 2 * s).fill(NIGHT);
  g.circle(x, y, 8.5 * s)
    .fill(NIGHT_EDGE)
    .stroke({ width: Math.max(1.5, 2 * s), color: cream });
  drawStripe(g, x, y + 21 * s, 42 * s, 7 * s);
}

/** The view buttons at level 5: an eye (visible light) or an infrared camera with its wavelength stripe. */
export function lightArt(light: Light, s = 1): Container {
  const c = new Container();
  const g = new Graphics();
  if (light === 'visible') drawEye(g, 0, 0, s);
  else drawCamera(g, 0, -4 * s, s);
  c.addChild(g);
  return c;
}

/** A mini cloud icon for a lettered notch button: two small stars inside, or empty. */
export function cloudInsideArt(inside: boolean, s = 1): Container {
  const c = new Container();
  const g = new Graphics();
  cloudPath(g, 0, -2 * s, 0.42 * s);
  g.fill({ color: NIGHT, alpha: 0.9 }).stroke({ width: 2 * s, color: cream });
  if (inside) {
    star(g, -9 * s, -2 * s, 6 * s, STAR);
    star(g, 9 * s, 2 * s, 6 * s, STAR);
  }
  c.addChild(g);
  return c;
}

/**
 * One photo fact at level 5: a view mark (eye or infrared) plus one star (or the cloud's heart) and a tick or cross;
 * on a Look-again card (`asking`), a pointer shows where it looks.
 */
export function drawCloudFact(g: Graphics, f: CloudFact, x: number, y: number, s: number, asking = false) {
  g.roundRect(x - 54 * s, y - 44 * s, 108 * s, 88 * s, 10 * s).fill(NIGHT);
  frameCorners(g, x, y, 92 * s, 72 * s, s);
  // View mark top-left.
  if (f.light === 'visible') drawEye(g, x - 26 * s, y - 22 * s, 0.55 * s, cream);
  else drawCamera(g, x - 26 * s, y - 22 * s, 0.52 * s);
  // Mini cloud centred lower-left.
  const cx = x - 8 * s;
  const cy = y + 14 * s;
  const cs = 0.28 * s;
  cloudPath(g, cx, cy, cs);
  if (f.light === 'infrared') g.stroke({ width: Math.max(1.5, 2 * s), color: swatch.red.line });
  else
    g.fill({ color: NIGHT_EDGE, alpha: 0.9 }).stroke({
      width: Math.max(1.2, 1.5 * s),
      color: swatch.white.line,
    });
  // Target star or cloud's heart.
  const spot: Record<CloudStar, [number, number, number]> = {
    bright: [cx - 22 * s, cy - 8 * s, 7.5 * s],
    middle: [cx + 22 * s, cy - 6 * s, 6 * s],
    faint: [cx + 18 * s, cy + 12 * s, 4.8 * s],
    inside: [cx, cy + 2 * s, 4.8 * s],
  };
  const [tx, ty, tr] = spot[f.star];
  const ir = f.light === 'infrared';
  const col = ir ? swatch.blue.light : STAR;
  if (asking) {
    if (f.star === 'inside') {
      star(g, cx - 7 * s, cy + 1 * s, 4.5 * s, col);
      star(g, cx + 7 * s, cy + 3 * s, 4.5 * s, col);
    } else star(g, tx, ty, tr, col);
    // Ring and pointer arrow to where this Look-again checks.
    const ringR = f.star === 'inside' ? 14 * s : tr + 4 * s;
    g.circle(tx, ty, ringR).stroke({ width: 2 * s, color: cream });
    g.moveTo(x + 24 * s, y + 26 * s)
      .lineTo(tx + ringR * 0.7, ty + ringR * 0.7)
      .stroke({ width: 2.5 * s, color: swatch.yellow.light, cap: 'round' });
    questionMark(g, x + 28 * s, y - 20 * s, 0.72 * s);
    return;
  }
  if (f.show) {
    if (f.star === 'inside') {
      star(g, cx - 7 * s, cy + 1 * s, 4.5 * s, col);
      star(g, cx + 7 * s, cy + 3 * s, 4.5 * s, col);
    } else star(g, tx, ty, tr, col);
    tickArt(g, x + 27 * s, y - 17 * s, 0.72 * s);
  } else {
    g.circle(tx, ty, tr).stroke({ width: Math.max(1.5, 2 * s), color: swatch.white.line, alpha: 0.75 });
    crossArt(g, x + 27 * s, y - 17 * s, 0.68 * s);
  }
}
