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
  'Postcard or envelope — friends on the way can read a postcard; send the surprise in an envelope',
  "Whose lock? — lock a surprise with the receiver's open padlock, not your own",
  'Keep everyone joined — add one path so a washed-out path never cuts a friend off',
  'Who saw it? — ask friends one at a time until you know exactly who carried a postcard',
  'Fewest new paths — build on dotted lines until no washed-out path cuts a friend off, with as few as you can',
  'Two locks — get a surprise to a friend in a box, when no open padlock waits at the post',
];
/** The game's top level. */
export const TOP = NAMES.length;
/** The highest level a routing plan (`Relay`) is built for; level 10 has its own board (`Joiner`). */
export const ROUTE_TOP = 9;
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
/** How many pieces a level's picture travels in: three at 5–6, four at 7, none at 1–4 and 8–9. */
export const pieceCount = (level: number): 0 | 3 | 4 => (level === 7 ? 4 : level >= 5 && level <= 6 ? 3 : 0);
/** The piece fixed at round start to go missing: level 6's bumped one (second sent), level 7's unticked one (third). */
const lostOf = (level: number, order: number[]): number | null =>
  level === 6 ? order[1] : level === 7 ? order[2] : null;
/** Levels 8–9: a message the pet sends; the surprise is the round's picture, the hello a different one. */
export interface Message {
  kind: 'hello' | 'surprise';
  pictureId: PictureId;
  creation: PixelPictureCreation;
}
export type Wrap = 'postcard' | 'envelope';
export type Lock = 'pet' | 'receiver';
/** The messages a level sends: 8, a hello and a surprise (`surpriseFirst` sets the order); 9, the surprise; none at 1–7. */
function messagesFor(
  level: number,
  id: PictureId,
  creation: PixelPictureCreation,
  helloId: PictureId,
  color: ColorName,
  surpriseFirst: boolean,
): Message[] {
  const surprise: Message = { kind: 'surprise', pictureId: id, creation };
  if (level === 9) return [surprise];
  if (level !== 8) return [];
  const hello: Message = { kind: 'hello', pictureId: helloId, creation: picture(helloId, color) };
  return surpriseFirst ? [surprise, hello] : [hello, surprise];
}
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
  /** Levels 8–9: the messages in send order (none at 1–7). */
  messages: Message[];
  /** Level 9: the two open padlocks, left to right (none elsewhere). */
  locks: Lock[];
}
const key = (a: string, b: string) => [a, b].sort().join(':');
export function fixture(
  level: number,
  variant = 0,
  color: ColorName = 'brown',
  id: PictureId = PICTURES[Math.max(0, Math.min(3, level - 1))],
): Plan {
  const l = Math.max(1, Math.min(ROUTE_TOP, Math.floor(level))),
    // Levels 7 and 9 use the diamond only.
    wide = variant === 1 && l !== 7 && l !== 9,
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
    order: l === 7 ? [2, 4, 1, 3] : l === 5 || l === 6 ? [2, 3, 1] : [],
    lost: l === 6 ? 3 : l === 7 ? 1 : null,
    messages: messagesFor(l, id, creation, id === 'kite' ? 'flower' : 'kite', color, false),
    locks: l === 9 ? ['pet', 'receiver'] : [],
  };
}
export function roundFor(level: number, rng: Rng, color: ColorName): Plan {
  const seven = Math.floor(level) === 7;
  const p = seven
    ? fixture(level, 0, color, rng.pick(QUARTERED))
    : fixture(level, rng.int(0, 1), color, rng.pick(PICTURES));
  p.reflect = rng.chance(0.5);
  if (seven) p.order = rng.shuffle([1, 2, 3, 4]);
  else if (p.level === 5 || p.level === 6) p.order = [...rng.pick(ORDERS)];
  p.lost = lostOf(p.level, p.order);
  const hello = rng.pick(PICTURES.filter((id) => id !== p.pictureId));
  p.messages = messagesFor(p.level, p.pictureId, p.creation, hello, color, rng.chance(0.5));
  if (p.level === 9) p.locks = rng.shuffle<Lock>(['pet', 'receiver']);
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
    p.level > ROUTE_TOP ||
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
  // Levels 7 and 9 are the diamond only: the pet, two carriers and the receiver.
  if ((p.level === 7 || p.level === 9) && p.nodes.length !== 4) return false;
  // Level 8: a hello and a surprise with different pictures; 9: the surprise alone, with both padlocks; none elsewhere.
  const kinds = p.messages
    .map((m) => m.kind)
    .sort()
    .join();
  if (kinds !== (p.level === 8 ? 'hello,surprise' : p.level === 9 ? 'surprise' : '')) return false;
  if (new Set(p.messages.map((m) => m.pictureId)).size !== p.messages.length) return false;
  if (p.messages.some((m) => m.kind === 'surprise' && m.pictureId !== p.pictureId)) return false;
  if ([...p.locks].sort().join() !== (p.level === 9 ? 'pet,receiver' : '')) return false;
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
 * `wrapping` (8): she chooses postcard or envelope for the waiting message; `locking` (9): she chooses a padlock;
 * `returning` (9): an envelope with the wrong lock flies back by itself, and input counts nothing.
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
  | 'wrapping'
  | 'locking'
  | 'returning'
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
  /** Levels 8–9: which message is waiting or travelling, and how it is wrapped (8) or locked (9). */
  msg = 0;
  wrapped: Wrap | null = null;
  locked: Lock | null = null;
  /** Levels 8–9: the carriers that saw the message that last arrived, kept for the bubbles while it is answered. */
  seenBy: string[] = [];
  readonly distance;
  readonly optimum;
  constructor(readonly plan: Plan) {
    if (!valid(plan)) throw new Error('Invalid relay graph');
    this.distance = distances(plan);
    this.optimum = this.distance.S;
    this.phase =
      plan.lost !== null ? 'auto' : plan.level === 8 ? 'wrapping' : plan.level === 9 ? 'locking' : 'ready';
  }
  /** Levels 8–9: the message waiting or travelling, or null once all have arrived (and at 1–7). */
  get message(): Message | null {
    return this.plan.messages[this.msg] ?? null;
  }
  /** The friends on the route so far but the pet and the receiver, each once, in the order first reached. */
  carried(): string[] {
    return [...new Set(this.route.filter((n) => n !== 'S' && n !== this.plan.receiver))];
  }
  /** Level 8: the wrapper the help glow shows for the waiting message: an envelope for the surprise, else a postcard. */
  get rightWrap(): Wrap {
    return this.message?.kind === 'surprise' ? 'envelope' : 'postcard';
  }
  /** Level 8: wraps the waiting message; then she routes it. No choice counts at the tap. */
  wrap(w: Wrap): 'wrapped' | 'ignored' {
    if (this.dead || this.phase !== 'wrapping') return 'ignored';
    this.wrapped = w;
    this.home();
    return 'wrapped';
  }
  /** Level 9: snaps a padlock shut on the envelope; then she routes it. No choice counts at the tap. */
  lock(l: Lock): 'locked' | 'ignored' {
    if (this.dead || this.phase !== 'locking') return 'ignored';
    this.locked = l;
    this.home();
    return 'locked';
  }
  /** Level 9: the envelope with the pet's lock is back at the pet; the padlock springs open and she chooses again. */
  returned() {
    if (this.dead || this.phase !== 'returning') return;
    this.locked = null;
    this.holder = 'S';
    this.route = ['S'];
    this.phase = 'locking';
  }
  private home() {
    this.holder = 'S';
    this.route = ['S'];
    this.phase = 'ready';
  }
  private miss() {
    this.misses++;
    this.errors++;
    if (this.errors >= 2) this.help();
  }
  /**
   * Levels 8–9 at the receiver: a surprise sent as a postcard was seen on the way (one miss; it waits to be wrapped
   * again); one locked with the pet's padlock will not open (one miss; it flies back); anything else is delivered, and
   * the last delivery finishes the round.
   */
  private deliver(): 'delivered' | 'seen' | 'wrong-lock' {
    const m = this.message!;
    this.seenBy = this.carried();
    if (this.plan.level === 9 && this.locked === 'pet') {
      this.miss();
      this.phase = 'returning';
      return 'wrong-lock';
    }
    if (m.kind === 'surprise' && this.wrapped === 'postcard') {
      this.miss();
      this.wrapped = null;
      this.holder = 'S';
      this.route = ['S'];
      this.phase = 'wrapping';
      return 'seen';
    }
    this.msg++;
    this.wrapped = null;
    this.holder = 'S';
    this.route = ['S'];
    this.phase = this.message ? 'wrapping' : 'done';
    return 'delivered';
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
      this.miss();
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
  settle():
    'hop' | 'arrived' | 'piece' | 'ticked' | 'long' | 'delivered' | 'seen' | 'wrong-lock' | 'ignored' {
    if (this.dead || this.phase !== 'flying' || !this.pending) return 'ignored';
    this.holder = this.pending;
    this.pending = null;
    this.route.push(this.holder);
    if (this.holder !== this.plan.receiver) {
      this.phase = 'ready';
      return 'hop';
    }
    this.lastArrival = this.hops;
    if (this.message) return this.deliver();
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
      this.miss();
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
      this.miss();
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

/** Where levels 8–9 put things: `piecesLayout`'s graph and its first two card places, plus each carrier's bubble. */
export interface MailBoxes extends PiecesBoxes {
  /** Each carrier's thought bubble (90 × 70, no input), on the inside of its arm, toward the empty middle. */
  bubbles: Record<string, Point>;
}
/**
 * Levels 8–9 (docs/definitions/relay-woods-8-10.md, Screen and controls). Sideways it is `piecesLayout` with the two
 * choice cards (or padlocks) at its first two card places. Upright there is no frame, so the two cards share one row
 * above Start over and Help and the graph takes the height the frame left, which gives every carrier's bubble room
 * inside its arm on the 768 × 1024 upright view too.
 */
export function mailLayout(v: View, p: Plan): MailBoxes {
  const b = piecesLayout(v, p);
  let cy = b.pond.y;
  if (v.h > v.w) {
    const cx = b.reset.x + 100,
      row = v.h - 193,
      top = 230,
      bottom = row - 67,
      ry = Math.max(140, Math.min(260, (bottom - top - 120) / 2));
    cy = (top + bottom) / 2;
    b.cards = [
      { x: cx - 70, y: row },
      { x: cx + 70, y: row },
    ];
    b.nodes.S.y = b.nodes.R.y = cy;
    p.paths.forEach((path, side) =>
      path.slice(1, -1).forEach((id) => {
        b.nodes[id].y = cy + (side === 0 ? -1 : 1) * (p.reflect ? -1 : 1) * ry;
      }),
    );
  }
  const bubbles: Record<string, Point> = {};
  for (const id of p.nodes)
    if (id !== 'S' && id !== p.receiver) {
      const n = b.nodes[id];
      bubbles[id] = { x: n.x, y: n.y + (n.y < cy ? 101 : -101) };
    }
  return { ...b, cards: b.cards.slice(0, 2), slots: [], pond: { x: b.pond.x, y: cy }, bubbles };
}

export const LEVELS: BandLevels = {
  toddler: { min: 1, max: 2 },
  preschool: { min: 1, max: 4 },
  prek: { min: 2, max: 6 },
  school: { min: 4, max: 10 },
  grownup: { min: 10, max: 13 },
};

/*
 * Level 10 *Keep everyone joined* (docs/definitions/relay-woods-8-10.md): no message travels. Friends stand on a small
 * board with the pet at stump 0; a rain cloud hangs over a path whose loss would cut friends off (a bridge). She taps
 * two stumps to lay one new path; it is accepted when, afterwards, no single path's loss disconnects anyone.
 */
export type Pair = [number, number];
export type BoardId = 'tail' | 'two-tails' | 'line';
export interface Board {
  id: BoardId;
  /** Stumps 0…n−1 clockwise round an ellipse; the pet is at 0. */
  n: number;
  paths: Pair[];
  /** The path the cloud hangs over when the round opens (a bridge). */
  cloud: Pair;
  /**
   * The help glow's first stump: the endpoint, not the pet, of the smallest end group, so it is an endpoint of
   * every accepted new path (a rule test checks this rather than trusting it).
   */
  end: number;
}
export const BOARDS: Record<BoardId, Board> = {
  tail: {
    id: 'tail',
    n: 6,
    paths: [
      [0, 1],
      [1, 2],
      [2, 0],
      [2, 3],
      [3, 4],
      [4, 5],
    ],
    cloud: [3, 4],
    end: 5,
  },
  'two-tails': {
    id: 'two-tails',
    n: 6,
    paths: [
      [0, 1],
      [0, 5],
      [1, 5],
      [1, 2],
      [2, 3],
      [5, 4],
    ],
    cloud: [1, 2],
    end: 3,
  },
  line: {
    id: 'line',
    n: 5,
    paths: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
    cloud: [2, 3],
    end: 4,
  },
};
export const BOARD_IDS = Object.keys(BOARDS) as BoardId[];
export const samePair = (a: Pair, b: Pair) =>
  (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
const hasPair = (paths: readonly Pair[], q: Pair) => paths.some((e) => samePair(e, q));
/** The stumps reachable from `from` along `paths`. */
export function reach(n: number, paths: readonly Pair[], from = 0): Set<number> {
  const seen = new Set([from]),
    todo = [from];
  while (todo.length) {
    const at = todo.pop()!;
    for (const [a, b] of paths) {
      const o = a === at ? b : b === at ? a : -1;
      if (o >= 0 && o < n && !seen.has(o)) {
        seen.add(o);
        todo.push(o);
      }
    }
  }
  return seen;
}
export const isJoined = (n: number, paths: readonly Pair[]) => reach(n, paths).size === n;
/** The paths whose loss alone disconnects someone, in board order (brute force: remove each in turn). */
export function bridges(n: number, paths: readonly Pair[]): Pair[] {
  return paths.filter(
    (_, i) =>
      !isJoined(
        n,
        paths.filter((__, j) => j !== i),
      ),
  );
}
/** Every new pair (not already joined by a path) after which no bridge is left. */
export function accepted(b: Board): Pair[] {
  const out: Pair[] = [];
  for (let a = 0; a < b.n; a++)
    for (let c = a + 1; c < b.n; c++)
      if (!hasPair(b.paths, [a, c]) && bridges(b.n, [...b.paths, [a, c]]).length === 0) out.push([a, c]);
  return out;
}
export interface JoinRound {
  board: Board;
  /** Reflect left–right. */
  mirror: boolean;
  /** Each stump's name; 0 is the pet. */
  names: string[];
}
export function joinFixture(id: BoardId = 'tail', mirror = false): JoinRound {
  const board = BOARDS[id];
  return { board, mirror, names: ['Your pet', 'Pip', 'Dot', 'Moss', 'Fern', 'Sunny'].slice(0, board.n) };
}
export function joinRoundFor(rng: Rng): JoinRound {
  const board = BOARDS[rng.pick(BOARD_IDS)],
    names = rng.shuffle(['Pip', 'Dot', 'Moss', 'Fern', 'Sunny']);
  return { board, mirror: rng.chance(0.5), names: ['Your pet', ...names.slice(0, board.n - 1)] };
}
export type JoinPhase = 'choosing' | 'raining' | 'cut' | 'done';
export type JoinResult = 'select' | 'unselect' | 'joined' | 'safe' | 'bridge' | 'ignored';
/**
 * Level 10's rules. `choosing`: she taps stumps; `raining` (an accepted path): the cloud rains on each former bridge and
 * input counts nothing; `cut` (any other new path, one miss): the cloud rains on a bridge that is left and the far friends
 * droop, then `rained()` takes both paths back; `done`: the round finishes once through `complete()`.
 */
export class Joiner {
  phase: JoinPhase = 'choosing';
  selected: number | null = null;
  /** The new path while it is tested (raining or cut), else null. */
  added: Pair | null = null;
  misses = 0;
  hints = 0;
  errors = 0;
  claimed = false;
  readonly answers: Pair[];
  /** The bridges the round opens with, in board order (the cloud rains on each once an accepted path is laid). */
  readonly before: Pair[];
  constructor(readonly round: JoinRound) {
    const b = round.board;
    if (!isJoined(b.n, b.paths)) throw new Error('Board not joined');
    this.before = bridges(b.n, b.paths);
    this.answers = accepted(b);
  }
  get board() {
    return this.round.board;
  }
  /** The paths on the board now, the new one included while it is tested. */
  get paths(): Pair[] {
    return this.added ? [...this.board.paths, this.added] : [...this.board.paths];
  }
  tap(i: number): JoinResult {
    if (this.phase !== 'choosing' || !Number.isInteger(i) || i < 0 || i >= this.board.n) return 'ignored';
    if (this.selected === null) {
      this.selected = i;
      return 'select';
    }
    const a = this.selected;
    this.selected = null;
    if (a === i) return 'unselect';
    const pair: Pair = [a, i];
    if (hasPair(this.board.paths, pair)) return 'joined';
    this.added = pair;
    if (hasPair(this.answers, pair)) {
      this.phase = 'raining';
      return 'safe';
    }
    this.misses++;
    this.errors++;
    if (this.errors >= 2) this.help();
    this.phase = 'cut';
    return 'bridge';
  }
  /** While `cut`: the bridge the cloud moves to (the first left, in board order) and the friends cut off from the pet. */
  cutOff(): { bridge: Pair; group: number[] } | null {
    if (this.phase !== 'cut') return null;
    const paths = this.paths,
      left = bridges(this.board.n, paths);
    if (!left.length) return null;
    const bridge = left[0],
      near = reach(
        this.board.n,
        paths.filter((e) => !samePair(e, bridge)),
      );
    return { bridge, group: [...Array(this.board.n).keys()].filter((s) => !near.has(s)) };
  }
  /** The rain is over: an accepted path finishes the round; a wrong one goes back (with the washed path) to try again. */
  rained() {
    if (this.phase === 'raining') this.phase = 'done';
    else if (this.phase === 'cut') {
      this.added = null;
      this.phase = 'choosing';
    }
  }
  /** Start over: drops a selection. Counts nothing. */
  reset(): boolean {
    if (this.phase !== 'choosing') return false;
    this.selected = null;
    return true;
  }
  /** At most one hint a round (the shell's "this round was helped" flag). A selection with no accepted partner is dropped. */
  help() {
    this.hints = 1;
    if (this.selected !== null && this.partner(this.selected) === null) this.selected = null;
  }
  /** An accepted partner of stump `s`, the smallest, or null. */
  partner(s: number): number | null {
    const ps = this.answers.filter((p) => p.includes(s)).map((p) => (p[0] === s ? p[1] : p[0]));
    return ps.length ? Math.min(...ps) : null;
  }
  /** The stump the help glow and the ghost finger point at: the selection's accepted partner, else the board's end stump. */
  get glow(): number {
    if (this.selected !== null) {
      const p = this.partner(this.selected);
      // A selection with no accepted partner: tap it again to drop it (help() drops it too).
      return p ?? this.selected;
    }
    return this.board.end;
  }
  complete(): { misses: number; hints: number } | null {
    if (this.phase !== 'done' || this.claimed) return null;
    this.claimed = true;
    return { misses: this.misses, hints: this.hints };
  }
}
export interface JoinBoxes {
  stumps: Point[];
  reset: Point;
  help: Point;
}
/**
 * Level 10's layout: stumps on an ellipse from the top, clockwise, turned half a step when the count is even so no stump
 * sits bottom-middle above the buttons. Upright the ellipse fills the height between the request and the buttons;
 * sideways it is wide and short. Mirroring reflects x about the centre.
 */
export function joinLayout(v: View, r: { board: { n: number }; mirror: boolean }): JoinBoxes {
  const portrait = v.h > v.w,
    n = r.board.n;
  let cx: number, cy: number, rx: number, ry: number;
  if (portrait) {
    const top = 250,
      bottom = v.h - 140;
    cx = v.w / 2 + 24;
    cy = (top + bottom) / 2;
    rx = 270;
    ry = Math.min(420, (bottom - top - 120) / 2);
  } else {
    cx = (v.w + 96) / 2;
    cy = 430;
    rx = Math.min(440, (v.w - 300) / 2);
    ry = 150;
  }
  const turn = n % 2 === 0 ? 0.5 : 0;
  const stumps = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + ((i + turn) * 2 * Math.PI) / n,
      x = cx + rx * Math.cos(a);
    return { x: r.mirror ? 2 * cx - x : x, y: cy + ry * Math.sin(a) };
  });
  return {
    stumps,
    reset: { x: cx - 100, y: v.h - 68 },
    help: { x: cx + 100, y: v.h - 68 },
  };
}

/*
 * Level 11 *Who saw it?* (docs/definitions/relay-cases.md): the receiver holds a hello postcard that came along some
 * route from the pet that never visited a friend twice. She asks friends, one at a time, whether they carried it, until
 * one group of carriers is left. The route is settled only as answers force it: each answer keeps the larger group of
 * remaining candidates (a tie keeps "not me"), so the fewest asks is a true worst case that luck cannot beat.
 */
export type AskCaseId = '11a' | '11b';
export interface AskCase {
  id: AskCaseId;
  /** Six stumps on level 10's ellipse; the pet at 0. */
  n: number;
  paths: Pair[];
  receiver: number;
}
const POND: Pair[] = [
  [0, 1],
  [0, 4],
  [0, 5],
  [1, 2],
  [1, 4],
  [2, 3],
  [3, 4],
];
export const ASK_CASES: Record<AskCaseId, AskCase> = {
  '11a': { id: '11a', n: 6, paths: POND, receiver: 3 },
  '11b': { id: '11b', n: 6, paths: [...POND, [4, 5]], receiver: 3 },
};
export const ASK_CASE_IDS = Object.keys(ASK_CASES) as AskCaseId[];
/** A group of carriers: the friends on a route but the pet and the receiver, sorted. */
export type Carriers = number[];
const groupKey = (g: Carriers) => g.join(',');
/** Every simple route from the pet to the receiver, in depth-first order (smaller neighbours first). */
export function routes(c: AskCase): number[][] {
  const out: number[][] = [];
  const walk = (path: number[]) => {
    const at = path[path.length - 1];
    if (at === c.receiver) {
      out.push(path);
      return;
    }
    const next = c.paths
      .map(([a, b]) => (a === at ? b : b === at ? a : -1))
      .filter((o) => o >= 0 && !path.includes(o))
      .sort((a, b) => a - b);
    for (const o of next) walk([...path, o]);
  };
  walk([0]);
  return out;
}
/** The different groups of carriers over every simple route (two orders of the same friends are one candidate). */
export function candidates(c: AskCase): Carriers[] {
  const seen = new Map<string, Carriers>();
  for (const r of routes(c)) {
    const g = r.slice(1, -1).sort((a, b) => a - b);
    if (!seen.has(groupKey(g))) seen.set(groupKey(g), g);
  }
  return [...seen.values()];
}
/** The answer the woods give when `friend` is asked: true (carried it) when more candidates say yes; a tie says no. */
export function answer(cands: readonly Carriers[], friend: number): boolean {
  const yes = cands.filter((g) => g.includes(friend)).length;
  return yes > cands.length - yes;
}
/** The candidates left after asking `friend`. */
export function after(cands: readonly Carriers[], friend: number): Carriers[] {
  const yes = answer(cands, friend);
  return cands.filter((g) => g.includes(friend) === yes);
}
/** The friends she may ask: everyone but the pet and the receiver. */
export const askable = (c: AskCase): number[] =>
  [...Array(c.n).keys()].filter((s) => s !== 0 && s !== c.receiver);
/** True when asking `friend` cannot rule anything out: they are in every remaining candidate or in none. */
export const certain = (cands: readonly Carriers[], friend: number): boolean => {
  const yes = cands.filter((g) => g.includes(friend)).length;
  return yes === 0 || yes === cands.length;
};
/** The fewest asks that always leave one candidate, under the woods' answer rule (exhaustive). */
export function askPar(c: AskCase, cands: readonly Carriers[] = candidates(c)): number {
  if (cands.length <= 1) return 0;
  let best = Infinity;
  for (const f of askable(c)) {
    if (certain(cands, f)) continue;
    best = Math.min(best, 1 + askPar(c, after(cands, f)));
  }
  return best;
}
/** The friends whose ask is a best next ask, in clockwise (stump) order. */
export function bestAsks(c: AskCase, cands: readonly Carriers[]): number[] {
  if (cands.length <= 1) return [];
  const par = askPar(c, cands);
  return askable(c).filter((f) => !certain(cands, f) && 1 + askPar(c, after(cands, f)) === par);
}
export interface AskRound {
  case: AskCase;
  /** Reflect left–right. */
  mirror: boolean;
  /** Each stump's name; 0 is the pet. */
  names: string[];
  /** For joinLayout: the board's stump count. */
  board: { n: number };
}
export function askFixture(id: AskCaseId = '11a', mirror = false): AskRound {
  const c = ASK_CASES[id];
  return { case: c, mirror, names: ['Your pet', 'Pip', 'Dot', 'Moss', 'Fern', 'Sunny'], board: { n: c.n } };
}
export function askRoundFor(rng: Rng): AskRound {
  const c = ASK_CASES[rng.pick(ASK_CASE_IDS)],
    names = rng.shuffle(['Pip', 'Dot', 'Moss', 'Fern', 'Sunny']);
  return { case: c, mirror: rng.chance(0.5), names: ['Your pet', ...names], board: { n: c.n } };
}
export type AskResult = 'yes' | 'no' | 'repeat' | 'ignored';
/**
 * Level 11's rules. Each ask of a new friend counts one ask; asking again repeats the answer for free. An ask whose
 * answer was already certain still counts and is `wasted`; two of them set the round's one hint. Nothing is a miss.
 */
export class Asker {
  candidates: Carriers[];
  readonly asked = new Map<number, boolean>();
  asks = 0;
  wasted = 0;
  hints = 0;
  readonly misses = 0;
  claimed = false;
  readonly par: number;
  constructor(readonly round: AskRound) {
    this.candidates = candidates(round.case);
    this.par = askPar(round.case, this.candidates);
  }
  get done() {
    return this.candidates.length === 1;
  }
  /** The carriers once one candidate is left, else null. */
  get carriers(): Carriers | null {
    return this.done ? this.candidates[0] : null;
  }
  ask(friend: number): { result: AskResult; certain: boolean } {
    const c = this.round.case;
    if (this.done || !askable(c).includes(friend)) return { result: 'ignored', certain: false };
    const had = this.asked.get(friend);
    if (had !== undefined) return { result: 'repeat', certain: true };
    const sure = certain(this.candidates, friend),
      yes = answer(this.candidates, friend);
    this.candidates = this.candidates.filter((g) => g.includes(friend) === yes);
    this.asked.set(friend, yes);
    this.asks++;
    if (sure) {
      this.wasted++;
      if (this.wasted >= 2) this.help();
    }
    return { result: yes ? 'yes' : 'no', certain: sure };
  }
  /** At most one hint a round (the shell's "this round was helped" flag). */
  help() {
    this.hints = 1;
  }
  /** The friend the help glow and the ghost finger point at: the first best next ask in clockwise order. */
  get glow(): number | null {
    return bestAsks(this.round.case, this.candidates)[0] ?? null;
  }
  /** Whether the round used the fewest asks possible (the closing line says so once). */
  get fewest() {
    return this.asks === this.par;
  }
  complete(): { misses: number; hints: number } | null {
    if (!this.done || this.claimed) return null;
    this.claimed = true;
    return { misses: 0, hints: this.hints };
  }
}
export interface AskBoxes extends JoinBoxes {
  /** The request sign over the board (400 × 66, no input). */
  request: Point;
  /** Each stump's answer bubble (90 × 70, no input); the pet's and the receiver's are unused. */
  bubbles: Point[];
}
type Box = { x0: number; y0: number; x1: number; y1: number };
const boxOf = (p: Point, w: number, h: number): Box => ({
  x0: p.x - w / 2,
  y0: p.y - h / 2,
  x1: p.x + w / 2,
  y1: p.y + h / 2,
});
const hits = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
/**
 * Level 11's layout: level 10's ellipse, with Help moved to the right-hand slot and Start over gone (an answer cannot be
 * taken back), the request sign above, and one answer bubble per friend. Each bubble takes the first of beside-inward,
 * below/above-inward, outward-vertical and outward-beside that stays clear of every stump, button, sign, earlier bubble,
 * the view's edges and the shell's corners.
 */
export function askLayout(v: View, r: AskRound): AskBoxes {
  return caseLayout(v, r, [0, r.case.receiver], false);
}
/** Levels 11 and 13: the ellipse, the request sign and a bubble beside every stump not in `skip`; `reset` keeps Start over. */
function caseLayout(
  v: View,
  r: { board: { n: number }; mirror: boolean },
  skip: number[],
  reset: boolean,
): AskBoxes {
  const b = joinLayout(v, r),
    cx = (b.reset.x + b.help.x) / 2,
    request = { x: cx, y: 127 },
    cy = b.stumps.reduce((s, p) => s + p.y, 0) / b.stumps.length;
  const taken: Box[] = [
    ...b.stumps.map((p) => boxOf(p, 120, 120)),
    boxOf(b.help, 130, 100),
    ...(reset ? [boxOf(b.reset, 130, 100)] : []),
    boxOf(request, 400, 66),
    { x0: 0, y0: 0, x1: 115, y1: 210 },
    { x0: 0, y0: v.h - 170, x1: 150, y1: v.h },
  ];
  const bubbles = b.stumps.map((p, i) => {
    if (skip.includes(i)) return { ...p };
    const sx = p.x < cx ? 1 : -1,
      sy = p.y < cy ? 1 : -1,
      tries: Point[] = [
        { x: p.x + sx * 108, y: p.y },
        { x: p.x, y: p.y + sy * 98 },
        { x: p.x, y: p.y - sy * 98 },
        { x: p.x - sx * 108, y: p.y },
        { x: p.x + sx * 80, y: p.y + sy * 98 },
        { x: p.x + sx * 80, y: p.y - sy * 98 },
      ];
    const fits = (q: Point) => {
      const bx = boxOf(q, 90, 70);
      return bx.x0 >= 0 && bx.y0 >= 0 && bx.x1 <= v.w && bx.y1 <= v.h && !taken.some((t) => hits(bx, t));
    };
    const pick = tries.find(fits) ?? tries[0];
    taken.push(boxOf(pick, 90, 70));
    return pick;
  });
  return { ...b, help: { ...b.help }, reset: { ...b.reset }, request, bubbles };
}

/*
 * Level 12 *Fewest new paths* (docs/definitions/relay-cases.md): level 10's board, but new paths go only on the case's
 * dotted lines, she may build several (tapping a built path's two ends again takes it away, free), and nothing is tested
 * until she taps Rain. A Rain test that leaves a bridge is one miss and keeps her paths; one that leaves none finishes.
 * The fewest new paths and the accepted sets are found by exhaustive search over the dotted lines, never stored.
 */
export type PathsCaseId = '12a' | '12b';
export interface PathsCase {
  id: PathsCaseId;
  /** Six stumps on level 10's ellipse; the pet at 0. */
  n: number;
  paths: Pair[];
  /** The pairs a new path may join. */
  dotted: Pair[];
}
export const PATHS_CASES: Record<PathsCaseId, PathsCase> = {
  '12a': {
    id: '12a',
    n: 6,
    paths: [
      [0, 1],
      [0, 5],
      [1, 2],
      [1, 3],
      [1, 4],
    ],
    dotted: [
      [2, 3],
      [3, 5],
      [4, 5],
    ],
  },
  '12b': {
    id: '12b',
    n: 6,
    paths: [
      [0, 1],
      [0, 2],
      [2, 3],
      [2, 4],
      [2, 5],
    ],
    dotted: [
      [0, 4],
      [1, 2],
      [3, 4],
      [4, 5],
    ],
  },
};
export const PATHS_CASE_IDS = Object.keys(PATHS_CASES) as PathsCaseId[];
/** Every subset of the dotted lines (in dotted order) after which no bridge is left, smallest first. */
export function acceptedSets(c: PathsCase): Pair[][] {
  const out: Pair[][] = [];
  for (let mask = 1; mask < 1 << c.dotted.length; mask++) {
    const set = c.dotted.filter((_, i) => mask & (1 << i));
    if (bridges(c.n, [...c.paths, ...set]).length === 0) out.push(set);
  }
  return out.sort((a, b) => a.length - b.length);
}
/** The fewest new paths that leave no bridge, and every set of that size. */
export function pathsPar(c: PathsCase): { par: number; sets: Pair[][] } {
  const all = acceptedSets(c);
  if (!all.length) throw new Error(`No dotted set saves ${c.id}`);
  const par = all[0].length;
  return { par, sets: all.filter((s) => s.length === par) };
}
export interface PathsRound {
  case: PathsCase;
  /** Reflect left–right. */
  mirror: boolean;
  /** Each stump's name; 0 is the pet. */
  names: string[];
  /** For joinLayout: the board's stump count. */
  board: { n: number };
}
export function pathsFixture(id: PathsCaseId = '12a', mirror = false): PathsRound {
  const c = PATHS_CASES[id];
  return { case: c, mirror, names: ['Your pet', 'Pip', 'Dot', 'Moss', 'Fern', 'Sunny'], board: { n: c.n } };
}
export function pathsRoundFor(rng: Rng): PathsRound {
  const c = PATHS_CASES[rng.pick(PATHS_CASE_IDS)],
    names = rng.shuffle(['Pip', 'Dot', 'Moss', 'Fern', 'Sunny']);
  return { case: c, mirror: rng.chance(0.5), names: ['Your pet', ...names], board: { n: c.n } };
}
export type BuildResult = 'select' | 'unselect' | 'built' | 'removed' | 'joined' | 'no-path' | 'ignored';
/** What the help glow and the ghost finger point at next: a stump to tap, or the Rain button. */
export type BuildMove = { stump: number } | 'rain';
/**
 * Level 12's rules. `choosing`: she taps stumps to build or take away dotted paths, or taps Rain; `raining` (no bridge
 * left): the cloud rains on each of the board's first bridges in turn, then `rained()` finishes; `cut` (a bridge left,
 * one miss): the cloud rains on the first bridge left in board order (the board's paths, then hers in building order)
 * and `rained()` brings it back with her paths kept; `done`: the round finishes once through `complete()`.
 */
export class Builder {
  phase: JoinPhase = 'choosing';
  selected: number | null = null;
  /** Her new paths, in the order she built them. */
  built: Pair[] = [];
  misses = 0;
  hints = 0;
  errors = 0;
  claimed = false;
  readonly par: number;
  /** The one par set the glow leads to (the first, in dotted order, if a case ever had two). */
  readonly target: Pair[];
  /** The bridges the round opens with, in board order. */
  readonly before: Pair[];
  constructor(readonly round: PathsRound) {
    const c = round.case;
    if (!isJoined(c.n, c.paths)) throw new Error('Board not joined');
    this.before = bridges(c.n, c.paths);
    const { par, sets } = pathsPar(c);
    this.par = par;
    this.target = sets[0];
  }
  get case() {
    return this.round.case;
  }
  /** Every path on the board now: the case's, then hers. */
  get paths(): Pair[] {
    return [...this.case.paths, ...this.built];
  }
  tap(i: number): BuildResult {
    if (this.phase !== 'choosing' || !Number.isInteger(i) || i < 0 || i >= this.case.n) return 'ignored';
    if (this.selected === null) {
      this.selected = i;
      return 'select';
    }
    const a = this.selected;
    this.selected = null;
    if (a === i) return 'unselect';
    const pair: Pair = [a, i];
    if (hasPair(this.case.paths, pair)) return 'joined';
    const k = this.built.findIndex((e) => samePair(e, pair));
    if (k >= 0) {
      this.built.splice(k, 1);
      return 'removed';
    }
    if (!hasPair(this.case.dotted, pair)) return 'no-path';
    this.built.push(this.case.dotted.find((e) => samePair(e, pair))!);
    return 'built';
  }
  /** The Rain test: 'safe' when no bridge is left, else 'cut' and one miss. Drops a selection. */
  rain(): 'safe' | 'cut' | 'ignored' {
    if (this.phase !== 'choosing') return 'ignored';
    this.selected = null;
    if (bridges(this.case.n, this.paths).length === 0) {
      this.phase = 'raining';
      return 'safe';
    }
    this.misses++;
    this.errors++;
    if (this.errors >= 2) this.help();
    this.phase = 'cut';
    return 'cut';
  }
  /** While `cut`: the bridge the cloud moves to (the first left, in board order) and the friends cut off from the pet. */
  cutOff(): { bridge: Pair; group: number[] } | null {
    if (this.phase !== 'cut') return null;
    const paths = this.paths,
      left = bridges(this.case.n, paths);
    if (!left.length) return null;
    const bridge = left[0],
      near = reach(
        this.case.n,
        paths.filter((e) => e !== bridge),
      );
    return { bridge, group: [...Array(this.case.n).keys()].filter((s) => !near.has(s)) };
  }
  /** The rain is over: a safe test finishes the round; a cut one brings the washed path back, her paths kept. */
  rained() {
    if (this.phase === 'raining') this.phase = 'done';
    else if (this.phase === 'cut') this.phase = 'choosing';
  }
  /** At most one hint a round (the shell's "this round was helped" flag). */
  help() {
    this.hints = 1;
  }
  /** The path the glow leads to: a built one not in the par set (to take away), else the first missing par path, else null. */
  get aim(): Pair | null {
    return (
      this.built.find((e) => !hasPair(this.target, e)) ??
      this.target.find((e) => !hasPair(this.built, e)) ??
      null
    );
  }
  /** The help glow's and the ghost finger's next move: an end of the aimed path, its other end, or Rain. */
  get next(): BuildMove {
    const aim = this.aim,
      s = this.selected;
    if (s !== null) {
      // A selection off the aimed path is tapped again to drop it.
      if (!aim || !aim.includes(s)) return { stump: s };
      return { stump: aim[0] === s ? aim[1] : aim[0] };
    }
    return aim ? { stump: aim[0] } : 'rain';
  }
  /** Whether the round used the fewest new paths possible (the closing line says so once). */
  get fewest() {
    return this.built.length === this.par;
  }
  complete(): { misses: number; hints: number } | null {
    if (this.phase !== 'done' || this.claimed) return null;
    this.claimed = true;
    return { misses: this.misses, hints: this.hints };
  }
}

/*
 * Level 13 *Two locks* (docs/definitions/relay-cases.md): the surprise starts at the pet in a box with two hasps. The
 * pet and each receiver own one padlock and its key; no open padlock waits at the post, and padlocks never travel open,
 * so only an owner holding the box can snap their padlock on or open it. A hop hands the box to a neighbour; a box with
 * no padlock handed to a carrier is seen (one miss) and the hop is undone. A receiver holding a box with no padlock opens
 * it. The fewest hops come from a search over (holder, padlocks on, receivers opened), never stored.
 */
export type LockCaseId = '13a' | '13b';
export interface LockCase {
  id: LockCaseId;
  /** Six stumps on level 10's ellipse; the pet at 0. */
  n: number;
  paths: Pair[];
  /** Who owns a padlock and its key: the pet (0) and every receiver. */
  owners: number[];
  /** The friends the surprise is for, in the order the request names them. */
  receivers: number[];
}
export const LOCK_CASES: Record<LockCaseId, LockCase> = {
  '13a': {
    id: '13a',
    n: 6,
    paths: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [0, 5],
      [1, 3],
    ],
    owners: [0, 3],
    receivers: [3],
  },
  '13b': {
    id: '13b',
    n: 6,
    paths: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
      [4, 5],
      [0, 5],
    ],
    owners: [0, 3, 5],
    receivers: [3, 5],
  },
};
export const LOCK_CASE_IDS = Object.keys(LOCK_CASES) as LockCaseId[];
/** Where the box is, whose padlocks are on it (sorted), and which receivers have opened it (sorted). */
export interface LockState {
  at: number;
  locks: number[];
  opened: number[];
}
export const lockStart = (): LockState => ({ at: 0, locks: [], opened: [] });
/** One move: a hop to a neighbour (one hop), or the holder's own padlock snapped on or opened (free). */
export type LockMove = { hop: number } | { own: number };
const stateKey = (s: LockState) => `${s.at}|${s.locks.join(',')}|${s.opened.join(',')}`;
const neighbours = (c: { paths: readonly Pair[] }, at: number) =>
  c.paths
    .map(([a, b]) => (a === at ? b : b === at ? a : -1))
    .filter((o) => o >= 0)
    .sort((a, b) => a - b);
/** A receiver holding a box with no padlock opens it (once). */
function settle(c: LockCase, s: LockState): LockState {
  if (!s.locks.length && c.receivers.includes(s.at) && !s.opened.includes(s.at))
    return { ...s, opened: [...s.opened, s.at].sort((a, b) => a - b) };
  return s;
}
/**
 * The legal moves from `s`, in the order the glow prefers them: the holder's own padlock first, then hops in stump
 * order. A hop of an open box to a carrier is not legal (it is seen and undone). `hasps` is the box's room for padlocks.
 */
export function lockMoves(c: LockCase, s: LockState, hasps = 2): { move: LockMove; to: LockState }[] {
  const out: { move: LockMove; to: LockState }[] = [];
  if (c.owners.includes(s.at)) {
    if (s.locks.includes(s.at))
      out.push({ move: { own: s.at }, to: settle(c, { ...s, locks: s.locks.filter((o) => o !== s.at) }) });
    else if (s.locks.length < hasps)
      out.push({
        move: { own: s.at },
        to: { ...s, locks: [...s.locks, s.at].sort((a, b) => a - b) },
      });
  }
  for (const o of neighbours(c, s.at)) {
    if (!s.locks.length && o !== 0 && !c.receivers.includes(o)) continue;
    out.push({ move: { hop: o }, to: settle(c, { ...s, at: o }) });
  }
  return out;
}
const isGoal = (c: LockCase, s: LockState) => s.opened.length === c.receivers.length;
/** A hop costs this much; a free padlock tap costs 1, so best plans also use the fewest taps and never loop. */
const HOP = 1000;
/** The cheapest cost from every reachable state to a finish (Dijkstra backwards over the forward graph), by state key. */
function costsToGoal(c: LockCase, hasps: number): Map<string, number> {
  const states = new Map<string, LockState>(),
    edges: [string, string, number][] = [],
    todo = [lockStart()];
  states.set(stateKey(todo[0]), todo[0]);
  while (todo.length) {
    const s = todo.pop()!;
    for (const { move, to } of lockMoves(c, s, hasps)) {
      const k = stateKey(to);
      edges.push([stateKey(s), k, 'hop' in move ? HOP : 1]);
      if (!states.has(k)) {
        states.set(k, to);
        todo.push(to);
      }
    }
  }
  const cost = new Map<string, number>();
  for (const [k, s] of states) if (isGoal(c, s)) cost.set(k, 0);
  const done = new Set<string>();
  for (;;) {
    let best: string | null = null;
    for (const [k, v] of cost) if (!done.has(k) && (best === null || v < cost.get(best)!)) best = k;
    if (best === null) break;
    done.add(best);
    const v = cost.get(best)!;
    for (const [from, to, w] of edges)
      if (to === best && (!cost.has(from) || cost.get(from)! > v + w)) cost.set(from, v + w);
  }
  return cost;
}
const COSTS = new Map<string, Map<string, number>>();
function costs(c: LockCase, hasps = 2) {
  const k = `${c.id}:${hasps}`;
  if (!COSTS.has(k)) COSTS.set(k, costsToGoal(c, hasps));
  return COSTS.get(k)!;
}
/** The fewest hops that get the surprise opened by every receiver, or null when no plan exists (as with one hasp). */
export function hopsPar(c: LockCase, hasps = 2): number | null {
  const v = costs(c, hasps).get(stateKey(lockStart()));
  return v === undefined ? null : Math.floor(v / HOP);
}
/** The fewest hops still needed from `s`, or null when no plan finishes from it. */
export function hopsLeft(c: LockCase, s: LockState): number | null {
  const v = costs(c).get(stateKey(s));
  return v === undefined ? null : Math.floor(v / HOP);
}
/** The next move of a best plan from `s` (fewest hops, then fewest taps), or null once finished. */
export function nextMove(c: LockCase, s: LockState): LockMove | null {
  const table = costs(c),
    here = table.get(stateKey(s));
  if (here === undefined || here === 0) return null;
  for (const { move, to } of lockMoves(c, s)) {
    const v = table.get(stateKey(to));
    if (v !== undefined && v + ('hop' in move ? HOP : 1) === here) return move;
  }
  return null;
}
export interface LockRound {
  case: LockCase;
  /** Reflect left–right. */
  mirror: boolean;
  /** Each stump's name; 0 is the pet. */
  names: string[];
  /** For joinLayout: the board's stump count. */
  board: { n: number };
}
export function lockFixture(id: LockCaseId = '13a', mirror = false): LockRound {
  const c = LOCK_CASES[id];
  return { case: c, mirror, names: ['Your pet', 'Pip', 'Dot', 'Moss', 'Fern', 'Sunny'], board: { n: c.n } };
}
export function lockRoundFor(rng: Rng): LockRound {
  const c = LOCK_CASES[rng.pick(LOCK_CASE_IDS)],
    names = rng.shuffle(['Pip', 'Dot', 'Moss', 'Fern', 'Sunny']);
  return { case: c, mirror: rng.chance(0.5), names: ['Your pet', ...names], board: { n: c.n } };
}
export type LockResult = 'hop' | 'locked' | 'opened-own' | 'opened' | 'seen' | 'full' | 'far' | 'ignored';
/**
 * Level 13's rules. A tap on the holder snaps their own padlock on or opens it (free); a tap on a neighbour hops the
 * box (one hop). A box with no padlock handed to a carrier is `seen`: one miss, and the hop is undone. A third padlock is
 * refused (`full`), a tap on a friend with no path from the holder is `far`, and both count nothing. Two misses set the
 * round's one hint. Start over puts the box back at the pet, open, and resets the hop count.
 */
export class Lockbox {
  state: LockState = lockStart();
  hops = 0;
  misses = 0;
  hints = 0;
  claimed = false;
  readonly par: number;
  constructor(readonly round: LockRound) {
    const par = hopsPar(round.case);
    if (par === null) throw new Error(`No plan for ${round.case.id}`);
    this.par = par;
  }
  get case() {
    return this.round.case;
  }
  get done() {
    return isGoal(this.case, this.state);
  }
  tap(i: number): LockResult {
    const c = this.case,
      s = this.state;
    if (this.done || !Number.isInteger(i) || i < 0 || i >= c.n) return 'ignored';
    if (i === s.at) {
      if (!c.owners.includes(i)) return 'ignored';
      if (!s.locks.includes(i) && s.locks.length >= 2) return 'full';
      const was = s.opened.length,
        move = lockMoves(c, s).find((m) => 'own' in m.move)!;
      this.state = move.to;
      if (this.state.locks.includes(i)) return 'locked';
      return this.state.opened.length > was ? 'opened' : 'opened-own';
    }
    if (!neighbours(c, s.at).includes(i)) return 'far';
    if (!s.locks.length && i !== 0 && !c.receivers.includes(i)) {
      this.misses++;
      if (this.misses >= 2) this.help();
      return 'seen';
    }
    const was = s.opened.length;
    this.state = settle(c, { ...s, at: i });
    this.hops++;
    return this.state.opened.length > was ? 'opened' : 'hop';
  }
  /** Start over: the box back at the pet, open, nobody's padlock on it, and the hop count reset. Misses and help stay. */
  reset(): boolean {
    if (this.done) return false;
    this.state = lockStart();
    this.hops = 0;
    return true;
  }
  /** At most one hint a round (the shell's "this round was helped" flag). */
  help() {
    this.hints = 1;
  }
  /** The help glow's and the ghost finger's next move: a stump to hop to, or the holder to tap. */
  get next(): LockMove | null {
    return nextMove(this.case, this.state);
  }
  /** Whether the round used the fewest hops possible (the closing line says so once). */
  get fewest() {
    return this.hops === this.par;
  }
  complete(): { misses: number; hints: number } | null {
    if (!this.done || this.claimed) return null;
    this.claimed = true;
    return { misses: this.misses, hints: this.hints };
  }
}
/** Level 13's layout: level 11's, with Start over kept and a bubble beside every carrier (not the pet or a receiver). */
export function lockLayout(v: View, r: LockRound): AskBoxes {
  return caseLayout(v, r, [0, ...r.case.receivers], true);
}
