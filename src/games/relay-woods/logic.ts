import type { ColorName } from '../../art/palette';
import type { PixelPictureCreation } from '../../content/creations';
import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';
export const NAMES = [
  'Pass it along — tap the next connected friend',
  'Two ways — follow either connected route',
  'Fallen log — find a clear path around a log',
  'The short way — deliver with the fewest hops',
  'In pieces — send three numbered pieces and put each in its numbered space',
  'Lost piece — send the missing piece again',
  'Did it get there? — a tick comes back for each piece; send the one without a tick',
];
/** The highest level a plan can be built for (levels 8–10 are defined but not built). */
export const TOP = NAMES.length;
export const PICTURES = ['flower', 'cake', 'kite', 'portrait', 'tune'] as const;
export type PictureId = (typeof PICTURES)[number];
const ROWS: Record<PictureId, string> = {
  flower: '.ppp../.pyp../..g.../.ggg../..g.../..g...',
  cake: '..y.../..o.../.wwww./.pppp./.wwww./.bbbb.',
  kite: '..b.../.bbb../bbybb./.bbb../..b.../...b..',
  portrait: '.cccc./cccccc/cbcbbc/cccccc/.cbbc./..cc..',
  tune: '...bb./...bb./...b../...b../.bbb../.bb...',
};
export function picture(id: PictureId, color: ColorName = 'brown'): PixelPictureCreation {
  const palette: Record<string, ColorName> = {
    p: 'pink',
    y: 'yellow',
    g: 'green',
    o: 'orange',
    w: 'white',
    b: id === 'portrait' ? (color === 'brown' ? 'white' : 'brown') : 'blue',
    c: color,
  };
  return {
    kind: 'picture',
    size: 6,
    pixels: ROWS[id]
      .split('/')
      .flatMap((r, y) => [...r].flatMap((c, x) => (c === '.' ? [] : [{ x, y, color: palette[c] }]))),
  };
}
/** One numbered piece of a mosaic: its cells in its own coordinates, `w` × `h` cells. */
export interface Piece {
  n: number;
  w: number;
  h: number;
  cells: PixelPictureCreation['pixels'];
}
/**
 * Cuts a 6 × 6 mosaic into numbered pieces: three are the row strips 1–2, 3–4 and 5–6, numbered top to bottom; four are
 * the 3 × 3 quarters, numbered in reading order (docs/definitions/relay-woods-5-7.md).
 */
export function pieces(c: PixelPictureCreation, n: 3 | 4): Piece[] {
  return Array.from({ length: n }, (_, i) => {
    const [x0, y0, w, h] = n === 3 ? [0, i * 2, 6, 2] : [(i % 2) * 3, Math.floor(i / 2) * 3, 3, 3];
    return {
      n: i + 1,
      w,
      h,
      cells: c.pixels
        .filter((p) => p.x >= x0 && p.x < x0 + w && p.y >= y0 && p.y < y0 + h)
        .map((p) => ({ x: p.x - x0, y: p.y - y0, color: p.color })),
    };
  });
}
/** A picture may travel in `n` pieces only if every piece has at least two cells and no two pieces are the same. */
export function eligible(c: PixelPictureCreation, n: 3 | 4): boolean {
  const cut = pieces(c, n),
    looks = cut.map((p) =>
      p.cells
        .map((q) => `${q.x},${q.y},${q.color}`)
        .sort()
        .join(' '),
    );
  return cut.every((p) => p.cells.length >= 2) && new Set(looks).size === looks.length;
}
/** Level 5's send orders: every order of three pieces but 1, 2, 3, so the numbers, not the arrival order, decide. */
export const ORDERS = [
  [1, 3, 2],
  [2, 1, 3],
  [2, 3, 1],
  [3, 1, 2],
  [3, 2, 1],
];
/** Level 7's pictures: the ones that cut into four eligible quarters (cake, kite and portrait). */
export const QUARTERED = PICTURES.filter((id) => eligible(picture(id), 4));
/** How many pieces a level's picture travels in: three at 5–6, four at 7, none at 1–4. */
export const pieceCount = (level: number): 0 | 3 | 4 => (level >= 7 ? 4 : level >= 5 ? 3 : 0);
/** The piece fixed at round start to go missing: level 6's bumped one (second sent), level 7's unticked one (third). */
const lostOf = (level: number, order: number[]): number | null =>
  level === 6 ? order[1] : level === 7 ? order[2] : null;
export interface Edge {
  a: string;
  b: string;
  blocked: boolean;
}
export interface Plan {
  level: number;
  nodes: string[];
  paths: string[][];
  edges: Edge[];
  receiver: string;
  names: Record<string, string>;
  pictureId: PictureId;
  creation: PixelPictureCreation;
  reflect: boolean;
  /** Level 5 on: the picture's numbered pieces (none at 1–4). */
  pieces: Piece[];
  /** Level 5 on: the piece numbers in the order the pet sends them (none at 1–4). */
  order: number[];
  /**
   * The piece that never reaches the receiver, fixed at round start: level 6's, bumped into the pond (the second sent);
   * level 7's, gone behind the hill with no tick back (the third sent). Null at 1–5.
   */
  lost: number | null;
}
const key = (a: string, b: string) => [a, b].sort().join(':');
export function fixture(
  level: number,
  variant = 0,
  color: ColorName = 'brown',
  id: PictureId = PICTURES[Math.max(0, Math.min(3, level - 1))],
): Plan {
  const l = Math.max(1, Math.min(TOP, Math.floor(level))),
    // Level 7 uses the diamond only.
    wide = variant === 1 && l !== 7,
    creation = picture(id, color);
  const paths =
    l === 1
      ? [['S', 'A', 'R']]
      : l === 4
        ? [['S', 'A', 'R'], wide ? ['S', 'B', 'C', 'D', 'R'] : ['S', 'B', 'C', 'R']]
        : wide
          ? [
              ['S', 'A', 'B', 'R'],
              ['S', 'C', 'D', 'R'],
            ]
          : [
              ['S', 'A', 'R'],
              ['S', 'B', 'R'],
            ];
  const edges = paths.flatMap((p, pi) =>
    p.slice(1).map((n, i) => ({ a: p[i], b: n, blocked: l === 3 && pi === 0 && i === p.length - 2 })),
  );
  const nodes = [...new Set(paths.flat())],
    names: Record<string, string> = { S: 'Your pet', R: 'Pip' };
  nodes
    .filter((n) => n !== 'S' && n !== 'R')
    .forEach((n, i) => (names[n] = ['Dot', 'Moss', 'Fern', 'Sunny'][i]));
  return {
    level: l,
    nodes,
    paths,
    edges,
    receiver: 'R',
    names,
    pictureId: id,
    creation,
    reflect: false,
    pieces: l >= 5 ? pieces(creation, pieceCount(l) as 3 | 4) : [],
    order: l >= 7 ? [2, 4, 1, 3] : l >= 5 ? [2, 3, 1] : [],
    lost: l === 6 ? 3 : l === 7 ? 1 : null,
  };
}
export function roundFor(level: number, rng: Rng, color: ColorName): Plan {
  const seven = Math.floor(level) >= 7;
  const p = seven
    ? fixture(level, 0, color, rng.pick(QUARTERED))
    : fixture(level, rng.int(0, 1), color, rng.pick(PICTURES));
  p.reflect = rng.chance(0.5);
  if (seven) p.order = rng.shuffle([1, 2, 3, 4]);
  else if (p.level >= 5) p.order = [...rng.pick(ORDERS)];
  p.lost = lostOf(p.level, p.order);
  const names = rng.shuffle(['Pip', 'Dot', 'Moss', 'Fern', 'Sunny']);
  p.nodes.filter((n) => n !== 'S').forEach((n, i) => (p.names[n] = names[i]));
  return p;
}
export function neighbors(p: Plan, id: string): string[] {
  return p.edges
    .filter((e) => !e.blocked && (e.a === id || e.b === id))
    .map((e) => (e.a === id ? e.b : e.a))
    .sort();
}
export function distances(p: Plan, from = p.receiver): Record<string, number> {
  const out: Record<string, number> = { [from]: 0 },
    q = [from];
  for (let i = 0; i < q.length; i++)
    for (const n of neighbors(p, q[i]))
      if (out[n] === undefined) {
        out[n] = out[q[i]] + 1;
        q.push(n);
      }
  return out;
}
export function valid(p: Plan): boolean {
  if (
    p.level < 1 ||
    p.level > TOP ||
    p.nodes.length < 3 ||
    p.nodes.length > 6 ||
    new Set(p.nodes).size !== p.nodes.length ||
    !p.nodes.includes('S') ||
    p.receiver === 'S' ||
    !p.nodes.includes(p.receiver)
  )
    return false;
  const keys = p.edges.map((e) => key(e.a, e.b));
  if (
    new Set(keys).size !== keys.length ||
    p.edges.some((e) => e.a === e.b || !p.nodes.includes(e.a) || !p.nodes.includes(e.b))
  )
    return false;
  if (p.edges.filter((e) => e.blocked).length !== (p.level === 3 ? 1 : 0)) return false;
  const count = pieceCount(p.level),
    all = Array.from({ length: count }, (_, i) => i + 1).join();
  if (
    count &&
    (p.pieces.length !== count ||
      !eligible(p.creation, count) ||
      p.order.length !== count ||
      [...p.order].sort().join() !== all ||
      (p.level === 5 && p.order.join() === all))
  )
    return false;
  if (!count && (p.pieces.length || p.order.length)) return false;
  if (p.lost !== lostOf(p.level, p.order)) return false;
  // Level 7 is the diamond only: the pet, two carriers and the receiver.
  if (p.level === 7 && p.nodes.length !== 4) return false;
  const d = distances(p);
  if (p.nodes.some((n) => d[n] === undefined)) return false;
  // Independently enumerate simple paths: only this finite pool is admitted.
  const paths: string[][] = [];
  const walk = (r: string[]) => {
    const at = r.at(-1)!;
    if (at === p.receiver) {
      paths.push(r);
      return;
    }
    for (const n of neighbors(p, at)) if (!r.includes(n)) walk([...r, n]);
  };
  walk(['S']);
  const lengths = paths.map((r) => r.length - 1).sort((a, b) => a - b);
  return p.level === 1
    ? lengths.join() === '2' && p.nodes.length === 3
    : p.level === 2 || p.level >= 5
      ? lengths.length === 2 && lengths[0] === lengths[1]
      : p.level === 3
        ? lengths.length === 1
        : lengths.length === 2 && lengths[0] === 2 && [3, 4].includes(lengths[1]);
}
/**
 * `auto` (levels 6–7): the pieces travel by themselves and nothing she does counts; `waiting` (level 7): the quiet pause
 * after the last tick, which also counts nothing; `choosing` (6–7): she taps the pet's copy of the missing piece.
 */
export type Phase =
  | 'ready'
  | 'flying'
  | 'feedback'
  | 'retry'
  | 'placing'
  | 'auto'
  | 'waiting'
  | 'choosing'
  | 'done';
export class Relay {
  holder = 'S';
  route = ['S'];
  misses = 0;
  hints = 0;
  errors = 0;
  phase: Phase;
  pending: string | null = null;
  claimed = false;
  dead = false;
  lastArrival = 0;
  /** Level 5 on: how many pieces have been sent and put in their spaces. */
  sent = 0;
  /** The pieces the receiver has: in their spaces (5–6), or ticked back from behind the hill (7). */
  readonly placed = new Set<number>();
  /** Levels 6–7: the copy she chose to send again, from choosing it until it is in its space (6) or ticked (7). */
  loaded: number | null = null;
  /** Level 6: set once the bumped piece has fallen into the pond. */
  splashed = false;
  readonly distance;
  readonly optimum;
  constructor(readonly plan: Plan) {
    if (!valid(plan)) throw new Error('Invalid relay graph');
    this.distance = distances(plan);
    this.optimum = this.distance.S;
    this.phase = plan.lost === null ? 'ready' : 'auto';
  }
  /** The piece being sent or waiting at the receiver; null once every piece is in its space, and at levels 1–4. */
  get piece(): number | null {
    if (this.plan.lost !== null) return this.loaded;
    return this.plan.order[this.sent] ?? null;
  }
  /** Levels 6–7: the route the `k`th piece takes by itself, alternating the two arms. */
  autoRoute(k: number): string[] {
    return this.plan.paths[k % this.plan.paths.length];
  }
  /** Levels 6–7: the piece travelling by itself now, or null once all have gone. */
  get autoPiece(): number | null {
    return this.phase === 'auto' ? (this.plan.order[this.sent] ?? null) : null;
  }
  /**
   * Levels 6–7: the piece travelling by itself reaches the receiver, who puts it in its space (6) or sends a tick back
   * (7); the fixed missing one falls in the pond (6) or goes behind the hill with no tick (7). After the last, level 6
   * opens choosing; level 7 waits quietly until the scene calls `open()`.
   */
  autoArrive(): 'placed' | 'lost' | 'ignored' {
    const n = this.autoPiece;
    if (this.dead || n === null) return 'ignored';
    this.sent++;
    const lost = n === this.plan.lost;
    if (lost) this.splashed = this.plan.level === 6;
    else this.placed.add(n);
    if (this.sent >= this.plan.order.length) this.phase = this.plan.level === 7 ? 'waiting' : 'choosing';
    return lost ? 'lost' : 'placed';
  }
  /** Level 7: the quiet wait after the last tick ends and she may choose (the wait is a pause, not a timer). */
  open() {
    if (!this.dead && this.phase === 'waiting') this.phase = 'choosing';
  }
  /**
   * Levels 6–7: taps the pet's copy of piece `n`. The missing (6) or unticked (7) one is loaded to send by hand; one the
   * receiver already has is one miss and stays put.
   */
  choose(n: number): 'load' | 'have' | 'ignored' {
    if (this.dead || this.phase !== 'choosing' || !this.plan.order.includes(n)) return 'ignored';
    if (n !== this.plan.lost) {
      this.misses++;
      this.errors++;
      if (this.errors >= 2) this.help();
      return 'have';
    }
    this.loaded = n;
    this.holder = 'S';
    this.route = ['S'];
    this.phase = 'ready';
    return 'load';
  }
  get hops() {
    return this.route.length - 1;
  }
  help() {
    if (this.dead || this.phase === 'done') return;
    this.hints = 1;
  }
  get next(): string {
    if (this.plan.level === 4 && this.hops + this.distance[this.holder] > this.optimum) return 'reset';
    return (
      neighbors(this.plan, this.holder).find((n) => this.distance[n] < this.distance[this.holder]) ?? 'reset'
    );
  }
  tap(id: string): 'ignored' | 'hop' | 'unjoined' | 'blocked' | 'not-next' {
    if (this.dead || this.phase !== 'ready' || id === this.holder || !this.plan.nodes.includes(id))
      return 'ignored';
    const edge = this.plan.edges.find((e) => key(e.a, e.b) === key(this.holder, id));
    if (edge && !edge.blocked) {
      this.pending = id;
      this.phase = 'flying';
      return 'hop';
    }
    const result = edge ? 'blocked' : this.plan.level === 1 ? 'not-next' : 'unjoined';
    if (result !== 'not-next') this.misses++;
    this.errors++;
    if (this.errors >= 2) this.help();
    this.phase = 'feedback';
    return result;
  }
  settle(): 'hop' | 'arrived' | 'piece' | 'ticked' | 'long' | 'ignored' {
    if (this.dead || this.phase !== 'flying' || !this.pending) return 'ignored';
    this.holder = this.pending;
    this.pending = null;
    this.route.push(this.holder);
    if (this.holder !== this.plan.receiver) {
      this.phase = 'ready';
      return 'hop';
    }
    this.lastArrival = this.hops;
    if (this.piece !== null && this.plan.level === 7) {
      // No drag at 7: the receiver assembles behind the hill and its tick finishes the picture.
      this.placed.add(this.piece);
      this.loaded = null;
      this.phase = 'done';
      return 'ticked';
    }
    if (this.piece !== null) {
      this.phase = 'placing';
      return 'piece';
    }
    if (this.plan.level === 4 && this.hops !== this.optimum) {
      this.misses++;
      this.errors++;
      if (this.errors >= 2) this.help();
      this.phase = 'retry';
      return 'long';
    }
    this.phase = 'done';
    return 'arrived';
  }
  /**
   * Puts the piece waiting at the receiver in a space. Only its own number's space takes it; any other space, empty or
   * filled, is one miss and the piece goes back to the receiver's stump. The last piece finishes the picture.
   */
  place(piece: number, slot: number): 'placed' | 'whole' | 'wrong' | 'ignored' {
    if (this.dead || this.phase !== 'placing' || piece !== this.piece || !this.plan.order.includes(slot))
      return 'ignored';
    if (slot !== piece) {
      this.misses++;
      this.errors++;
      if (this.errors >= 2) this.help();
      return 'wrong';
    }
    this.placed.add(piece);
    if (this.plan.lost === null) this.sent++;
    else this.loaded = null;
    this.holder = 'S';
    this.route = ['S'];
    if (this.piece === null) {
      this.phase = 'done';
      return 'whole';
    }
    this.phase = 'ready';
    return 'placed';
  }
  feedbackDone() {
    if (this.dead) return;
    if (this.phase === 'retry') {
      this.holder = 'S';
      this.route = ['S'];
      this.phase = 'ready';
    } else if (this.phase === 'feedback') this.phase = 'ready';
  }
  reset() {
    if (this.dead || this.phase !== 'ready') return false;
    this.holder = 'S';
    this.route = ['S'];
    return true;
  }
  complete() {
    if (this.dead || this.phase !== 'done' || this.claimed) return null;
    this.claimed = true;
    return { misses: this.misses, hints: this.hints, creation: structuredClone(this.plan.creation) };
  }
  destroy() {
    this.dead = true;
    this.pending = null;
  }
}
export interface Point {
  x: number;
  y: number;
}
/** Perimeter order follows paths, so reflected templates never cross or pass through a carrier. */
// On a view under 1100 tall (the 768 × 1024 upright area) the two sides squeeze to fit between the request and ribbon above and the buttons below.
// Held upright (view under 900 wide) the board's center is 24 right of the middle, not 48, so the receiver's stump ends inside the right edge.
export function layout(
  v: View,
  p: Plan,
): { nodes: Record<string, Point>; reset: Point; help: Point; request: Point; ribbon: Point } {
  const portrait = v.h > v.w,
    cx = v.w < 900 ? v.w / 2 + 24 : (v.w + 96) / 2,
    squeeze = portrait && v.h < 1100,
    cy = squeeze ? (v.h + 130) / 2 : portrait ? Math.max(620, Math.min(v.h * 0.55, 800)) : 440,
    rx = 280,
    ry = squeeze ? (v.h - 510) / 2 : portrait ? 300 : 140;
  const nodes: Record<string, Point> = { S: { x: cx - rx, y: cy }, R: { x: cx + rx, y: cy } };
  if (p.level === 1) nodes.A = { x: cx, y: cy };
  else
    p.paths.forEach((path, side) =>
      path.slice(1, -1).forEach((id, i, all) => {
        nodes[id] = {
          x: cx - rx + (2 * rx * (i + 1)) / (all.length + 1),
          y: cy + (side === 0 ? -1 : 1) * ry,
        };
      }),
    );
  if (p.reflect) for (const pt of Object.values(nodes)) pt.y = 2 * cy - pt.y;
  return {
    nodes,
    reset: { x: cx - 100, y: v.h - 68 },
    help: { x: cx + 100, y: v.h - 68 },
    request: { x: cx, y: 127 },
    ribbon: { x: cx, y: 183 },
  };
}

/**
 * Where levels 5–7 put things: the graph, the pet's cards or copies (in send order), the frame's spaces (1–3, top down;
 * none at 7), level 6's pond between the two arms, and level 7's hill over the frame (330 × 320, centred on the frame).
 */
export interface PiecesBoxes {
  nodes: Record<string, Point>;
  cards: Point[];
  slots: Point[];
  pond: Point;
  hill: Point;
  reset: Point;
  help: Point;
  request: Point;
}
/**
 * Levels 5–7's own layout (docs/definitions/relay-woods-5-7.md, Screen and controls). Upright: the graph under the request
 * sign, the waiting cards in a column left of the frame, the frame above Start over and Help. Sideways: the cards in a
 * column at the left edge, the graph in the middle and the frame at the right. Cards 110, spaces 300 × 100. Level 7's
 * four copies sit in a 2 × 2 grid instead (sideways, with the pet moved right to make room), and a hill hides the frame.
 */
export function piecesLayout(v: View, p: Plan): PiecesBoxes {
  const portrait = v.h > v.w,
    cx = portrait ? v.w / 2 + 24 : (v.w + 96) / 2,
    four = p.pieces.length === 4;
  let cy: number, ry: number, sx: number, rxPos: number, cards: Point[], slots: Point[];
  if (portrait) {
    const s0 = v.h - 398,
      top = 230,
      bottom = s0 - 110;
    cy = (top + bottom) / 2;
    ry = Math.max(70, Math.min(260, (bottom - top - 120) / 2));
    sx = cx - 280;
    rxPos = cx + 280;
    cards = four
      ? [0, 1, 2, 3].map((i) => ({ x: cx - 245 + (i % 2) * 124, y: s0 + 20 + Math.floor(i / 2) * 124 }))
      : [-40, 80, 200].map((d) => ({ x: cx - 183, y: s0 + d }));
    slots = [0, 100, 200].map((d) => ({ x: cx + 160, y: s0 + d }));
  } else {
    cy = Math.max(420, v.h / 2 + 36);
    ry = 140;
    sx = four ? 340 : 200;
    rxPos = Math.min(v.w - 420, 840);
    cards = four
      ? [0, 1, 2, 3].map((i) => ({ x: 95 + (i % 2) * 120, y: cy - 120 + Math.floor(i / 2) * 120 }))
      : [-140, -20, 100].map((d) => ({ x: 75, y: cy + d }));
    slots = [-100, 0, 100].map((d) => ({ x: v.w - 190, y: cy + d }));
  }
  const nodes: Record<string, Point> = { S: { x: sx, y: cy }, R: { x: rxPos, y: cy } };
  p.paths.forEach((path, side) =>
    path.slice(1, -1).forEach((id, i, all) => {
      nodes[id] = { x: sx + ((rxPos - sx) * (i + 1)) / (all.length + 1), y: cy + (side === 0 ? -1 : 1) * ry };
    }),
  );
  if (p.reflect) for (const pt of Object.values(nodes)) pt.y = 2 * cy - pt.y;
  const hill = { x: slots[1].x, y: slots[1].y };
  return {
    nodes,
    cards,
    slots: four ? [] : slots,
    pond: { x: (sx + rxPos) / 2, y: cy },
    hill,
    reset: { x: cx - 100, y: v.h - 68 },
    help: { x: cx + 100, y: v.h - 68 },
    request: { x: cx, y: 127 },
  };
}

export const LEVELS: BandLevels = {
  toddler: { min: 1, max: 2 },
  preschool: { min: 1, max: 4 },
  prek: { min: 2, max: 6 },
  school: { min: 4, max: 7 },
};
