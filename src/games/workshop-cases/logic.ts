/**
 * Workshop Cases rules (docs/definitions/workshop-cases.md): three neighbors' tested prototype carts, a results table
 * derived from them, and a six-part workshop tray. She builds one cart that passes all four conditions. Every case is
 * authored so that copying each condition's winning part fails (two winners want one socket, or a winner is too tall for
 * the low gate), so she must combine features and swap in a part that does two jobs or fits under the gate.
 * The sockets and parts follow Gadget Bench's; nothing here is a real device, and the check is a rule, not a simulation.
 */
import type { CritterName } from '../../art/critter';
import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

export type Socket = 'under' | 'top' | 'front';
export type PartId =
  | 'wheels'
  | 'float'
  | 'rollers'
  | 'paddles'
  | 'skids'
  | 'umbrella'
  | 'lid'
  | 'glowstones'
  | 'stormhood'
  | 'lantern'
  | 'prow'
  | 'flag';
/** `gate` is a height limit: no part fixes it, and any placed tall part fails it, whatever its socket. */
export type Condition = 'bump' | 'puddle' | 'rain' | 'dark' | 'gate';
/** A cart: each socket empty or holding one part. */
export type Gadget = Partial<Record<Socket, PartId>>;

export const SOCKETS: readonly Socket[] = ['under', 'top', 'front'];

export interface PartSpec {
  /** The one socket it works in; the flag is a decoy that works nowhere. */
  socket: Socket | null;
  fixes: readonly Condition[];
  tall: boolean;
}

export const PARTS: Record<PartId, PartSpec> = {
  wheels: { socket: 'under', fixes: ['bump'], tall: true },
  float: { socket: 'under', fixes: ['puddle'], tall: false },
  rollers: { socket: 'under', fixes: ['bump'], tall: false },
  paddles: { socket: 'under', fixes: ['bump', 'puddle'], tall: true },
  skids: { socket: 'under', fixes: ['bump', 'puddle'], tall: false },
  umbrella: { socket: 'top', fixes: ['rain'], tall: true },
  lid: { socket: 'top', fixes: ['rain'], tall: false },
  glowstones: { socket: 'top', fixes: ['dark'], tall: false },
  stormhood: { socket: 'top', fixes: ['rain', 'dark'], tall: false },
  lantern: { socket: 'front', fixes: ['dark'], tall: false },
  prow: { socket: 'front', fixes: ['puddle'], tall: false },
  flag: { socket: null, fixes: [], tall: true },
};

/** Spoken names, with their articles. */
export const PART_NAMES: Record<PartId, string> = {
  wheels: 'the big wheels',
  float: 'the float',
  rollers: 'the roller belt',
  paddles: 'the paddle wheels',
  skids: 'the float skids',
  umbrella: 'the umbrella',
  lid: 'the flat lid',
  glowstones: 'the glow stones',
  stormhood: 'the storm hood',
  lantern: 'the lantern',
  prow: 'the splash prow',
  flag: 'the flag',
};
export const CONDITION_WORDS: Record<Condition, string> = {
  bump: 'bumpy path',
  puddle: 'puddle',
  rain: 'rain',
  dark: 'dark',
  gate: 'low gate',
};
export const SOCKET_WORDS: Record<Socket, string> = { under: 'under', top: 'top', front: 'front' };

/** A list said aloud: "a, b and c". */
export const spokenList = (items: readonly string[]): string =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

/** Does part `id` in socket `s` handle condition `c`? Never for the gate. */
export const handles = (id: PartId | undefined, s: Socket, c: Condition): boolean =>
  !!id && c !== 'gate' && PARTS[id].socket === s && PARTS[id].fixes.includes(c);

export const partsIn = (g: Gadget): PartId[] => SOCKETS.flatMap((s) => (g[s] ? [g[s]!] : []));
export const partCount = (g: Gadget): number => partsIn(g).length;
export const sameGadget = (a: Gadget, b: Gadget): boolean => SOCKETS.every((s) => a[s] === b[s]);
export const gadgetKey = (g: Gadget): string => SOCKETS.map((s) => g[s] ?? '-').join('/');

/** Whether the cart passes one condition. */
export function passes(g: Gadget, c: Condition): boolean {
  if (c === 'gate') return !partsIn(g).some((p) => PARTS[p].tall);
  return SOCKETS.some((s) => handles(g[s], s, c));
}

export type Results = Record<string, boolean>;
/** One results row: each of the case's conditions passed or not, and whether all four are. */
export function evalCase(
  g: Gadget,
  conditions: readonly Condition[],
): { row: boolean[]; passesAll: boolean } {
  const row = conditions.map((c) => passes(g, c));
  return { row, passesAll: row.every(Boolean) };
}

/** Running the cart along the track stops at the first condition it fails: that condition and what to blame. */
export type Run =
  { ok: true } | { ok: false; at: number; condition: Condition; socket: Socket | null; part: PartId | null };
export function runTrack(g: Gadget, conditions: readonly Condition[]): Run {
  for (let i = 0; i < conditions.length; i++) {
    const c = conditions[i];
    if (passes(g, c)) continue;
    if (c === 'gate') {
      const s = SOCKETS.find((k) => g[k] && PARTS[g[k]!].tall)!;
      return { ok: false, at: i, condition: c, socket: s, part: g[s]! };
    }
    // The socket where this condition's fixers belong (the first such socket), and what sits there now.
    const s = SOCKETS.find((k) => (Object.keys(PARTS) as PartId[]).some((p) => handles(p, k, c)))!;
    return { ok: false, at: i, condition: c, socket: s, part: g[s] ?? null };
  }
  return { ok: true };
}

// ——— Cases ———

export interface Prototype {
  gadget: Gadget;
}
export interface Case {
  id: string;
  level: 1 | 2 | 3;
  conditions: readonly [Condition, Condition, Condition, Condition];
  prototypes: readonly [Prototype, Prototype, Prototype];
  tray: readonly PartId[];
}

const P = (under?: PartId, top?: PartId, front?: PartId): Prototype => ({
  gadget: { ...(under ? { under } : {}), ...(top ? { top } : {}), ...(front ? { front } : {}) },
});

/** The six authored cases, two per level (the definition's table). */
export const CASES: readonly Case[] = [
  {
    id: '1a',
    level: 1,
    conditions: ['bump', 'puddle', 'rain', 'dark'],
    prototypes: [P('wheels', 'umbrella'), P('float', undefined, 'lantern'), P(undefined, 'flag', 'lantern')],
    tray: ['wheels', 'float', 'paddles', 'umbrella', 'lantern', 'flag'],
  },
  {
    id: '1b',
    level: 1,
    conditions: ['bump', 'rain', 'dark', 'puddle'],
    prototypes: [P('wheels', 'umbrella'), P('float', 'glowstones'), P('wheels', undefined, 'prow')],
    tray: ['wheels', 'float', 'umbrella', 'glowstones', 'stormhood', 'prow'],
  },
  {
    id: '2a',
    level: 2,
    conditions: ['bump', 'rain', 'dark', 'gate'],
    prototypes: [
      P('wheels', 'umbrella'),
      P('float', 'umbrella', 'lantern'),
      P('rollers', undefined, 'lantern'),
    ],
    tray: ['wheels', 'rollers', 'umbrella', 'lid', 'lantern', 'float'],
  },
  {
    id: '2b',
    level: 2,
    conditions: ['bump', 'puddle', 'rain', 'gate'],
    prototypes: [P('paddles', 'umbrella'), P('wheels', 'lid'), P('float', 'lid')],
    tray: ['paddles', 'skids', 'wheels', 'float', 'umbrella', 'lid'],
  },
  {
    id: '3a',
    level: 3,
    conditions: ['bump', 'puddle', 'rain', 'dark'],
    prototypes: [P('wheels', 'umbrella'), P('float', 'glowstones'), P('wheels', undefined, 'lantern')],
    tray: ['wheels', 'float', 'paddles', 'umbrella', 'stormhood', 'lantern'],
  },
  {
    id: '3b',
    level: 3,
    conditions: ['bump', 'rain', 'dark', 'gate'],
    prototypes: [P('wheels', 'umbrella'), P('rollers', 'glowstones'), P('float', undefined, 'lantern')],
    tray: ['wheels', 'rollers', 'umbrella', 'lid', 'stormhood', 'lantern'],
  },
];

export const casesAt = (level: number): Case[] => CASES.filter((c) => c.level === level);

/**
 * The carts a naive copier would build: for each socket, every part that sat there on a prototype that passed a
 * condition that part handles there; one winner per socket, every choice tried when two collide.
 */
export function naiveAssemblies(
  prototypes: readonly Prototype[],
  conditions: readonly Condition[],
): Gadget[] {
  const winners: Record<Socket, PartId[]> = { under: [], top: [], front: [] };
  for (const p of prototypes) {
    const { row } = evalCase(p.gadget, conditions);
    for (const s of SOCKETS) {
      const part = p.gadget[s];
      if (!part) continue;
      const won = conditions.some((c, i) => c !== 'gate' && row[i] && handles(part, s, c));
      if (won && !winners[s].includes(part)) winners[s].push(part);
    }
  }
  const choices = SOCKETS.map((s) => (winners[s].length ? winners[s] : [undefined]));
  const out: Gadget[] = [];
  for (const u of choices[0])
    for (const t of choices[1])
      for (const f of choices[2]) {
        const g: Gadget = {};
        if (u) g.under = u;
        if (t) g.top = t;
        if (f) g.front = f;
        out.push(g);
      }
  return out;
}

/** Every cart made of distinct tray parts (sockets may stay empty) that passes all four conditions. */
export function passingDesigns(tray: readonly PartId[], conditions: readonly Condition[]): Gadget[] {
  const opts: (PartId | undefined)[] = [undefined, ...tray];
  const out: Gadget[] = [];
  for (const u of opts)
    for (const t of opts)
      for (const f of opts) {
        const used = [u, t, f].filter(Boolean);
        if (new Set(used).size !== used.length) continue;
        const g: Gadget = {};
        if (u) g.under = u;
        if (t) g.top = t;
        if (f) g.front = f;
        if (evalCase(g, conditions).passesAll) out.push(g);
      }
  return out;
}

export const minParts = (c: Case): number => Math.min(...passingDesigns(c.tray, c.conditions).map(partCount));

// ——— Hints ———

/** Sockets that differ between two carts. */
const distance = (a: Gadget, b: Gadget) => SOCKETS.filter((s) => a[s] !== b[s]).length;

/**
 * The passing design nearest the bench: fewest sockets to change, then (level 3) fewest parts, then the definition's order.
 * Parts unused at the target come off; that counts as a change, so every step shortens the way.
 */
export function targetDesign(g: Gadget, c: Case): Gadget {
  const all = passingDesigns(c.tray, c.conditions);
  let best = all[0];
  for (const d of all) {
    const dd = distance(g, d) - distance(g, best);
    if (dd < 0 || (dd === 0 && partCount(d) < partCount(best))) best = d;
  }
  return best;
}

/** The next helpful change: put `part` in `socket`, or empty it when `part` is null. Null once the cart passes. */
export type Step = { socket: Socket; part: PartId | null };
export function nextHintStep(g: Gadget, c: Case): Step | null {
  if (evalCase(g, c.conditions).passesAll) return null;
  const t = targetDesign(g, c);
  // A socket the target fills first (a missing job), then one it empties.
  const fill = SOCKETS.find((s) => t[s] && g[s] !== t[s]);
  if (fill) return { socket: fill, part: t[fill]! };
  const empty = SOCKETS.find((s) => g[s] && !t[s]);
  return empty ? { socket: empty, part: null } : null;
}

/**
 * The socket to point at when the cart fails `condition`: for the gate, the tall part's; otherwise the socket where the
 * nearest passing design does that job, so a pulse never lands on a part that is already right.
 */
export function blame(g: Gadget, c: Case, condition: Condition): Socket {
  if (condition === 'gate') return SOCKETS.find((s) => g[s] && PARTS[g[s]!].tall) ?? 'under';
  const t = targetDesign(g, c);
  return SOCKETS.find((s) => handles(t[s], s, condition))!;
}

/** Apply a step to a cart: a part moved into a socket leaves any other socket it sat in. */
export function applyStep(g: Gadget, step: Step): Gadget {
  const out: Gadget = {};
  for (const s of SOCKETS) if (g[s] && g[s] !== step.part) out[s] = g[s];
  if (step.part) out[step.socket] = step.part;
  else delete out[step.socket];
  return out;
}

// ——— A round ———

export interface Neighbor {
  critter: CritterName;
  name: string;
}
export const NEIGHBORS: readonly Neighbor[] = [
  { critter: 'bunny', name: 'Bunny' },
  { critter: 'duck', name: 'Duck' },
  { critter: 'cat', name: 'Cat' },
  { critter: 'bear', name: 'Bear' },
];

export type GiveResult =
  | { kind: 'pass'; parts: number; fewest: boolean }
  | { kind: 'fail'; run: Run & { ok: false }; counted: boolean; glowNow: boolean; supported: Step | null };

/**
 * One case: the shuffled table and tray, the bench, and the accounting. Only a failing Give counts a miss, once per
 * distinct failing cart; after two counted misses the next helpful socket and part glow (one hint); after that, a failing
 * Give installs the next helpful part (supported finish, one hint each time it changes the bench).
 */
export class CaseRound {
  readonly c: Case;
  readonly rows: readonly { proto: Prototype; neighbor: Neighbor }[];
  readonly tray: readonly PartId[];
  bench: Gadget = {};
  misses = 0;
  hints = 0;
  glowing = false;
  finished = false;
  private readonly gave = new Set<string>();

  constructor(level: number, rng: Rng, authored = false) {
    const options = casesAt(Math.max(1, Math.min(3, level)));
    this.c = authored ? options[0] : rng.pick(options);
    const who = rng.shuffle([...NEIGHBORS]).slice(0, 3);
    const rows = this.c.prototypes.map((proto, i) => ({ proto, neighbor: who[i] }));
    this.rows = authored ? rows : rng.shuffle(rows);
    this.tray = authored ? [...this.c.tray] : rng.shuffle([...this.c.tray]);
  }

  get conditions() {
    return this.c.conditions;
  }

  /** Place a tray part in a socket (moving it if it sat elsewhere), or empty a socket with null. Free. */
  set(socket: Socket, part: PartId | null) {
    if (this.finished) return;
    this.bench = applyStep(this.bench, { socket, part });
  }

  /** Whatever socket holds `part`, or null. */
  socketOf(part: PartId): Socket | null {
    return SOCKETS.find((s) => this.bench[s] === part) ?? null;
  }

  /** The track's run, its failure pinned on the socket where the fix belongs (`blame`). */
  private run(): Run {
    const run = runTrack(this.bench, this.c.conditions);
    if (run.ok) return run;
    const socket = blame(this.bench, this.c, run.condition);
    return { ...run, socket, part: this.bench[socket] ?? null };
  }

  /** Try: a free run along the track. */
  tryRun(): Run {
    return this.run();
  }

  give(): GiveResult {
    const run = this.run();
    if (run.ok) {
      this.finished = true;
      this.glowing = false;
      const parts = partCount(this.bench);
      return { kind: 'pass', parts, fewest: parts <= minParts(this.c) };
    }
    const key = gadgetKey(this.bench);
    const counted = !this.gave.has(key);
    this.gave.add(key);
    let glowNow = false;
    let supported: Step | null = null;
    if (counted) {
      const wasGlowing = this.glowing;
      this.misses++;
      if (!wasGlowing && this.misses >= 2) {
        this.glowing = true;
        this.hints++;
        glowNow = true;
      } else if (wasGlowing) {
        supported = this.install();
      }
    }
    return { kind: 'fail', run, counted, glowNow, supported };
  }

  /** The Hint button: install the next helpful part (one hint when it changes the bench). */
  install(): Step | null {
    if (this.finished) return null;
    const step = nextHintStep(this.bench, this.c);
    if (!step) return null;
    this.bench = applyStep(this.bench, step);
    this.hints++;
    return step;
  }

  /** Start again: an empty bench; misses and hints stay. */
  restart() {
    if (this.finished) return;
    this.bench = {};
  }

  hint(): Step | null {
    return nextHintStep(this.bench, this.c);
  }
}

// ——— Levels ———

export const LEVELS: BandLevels = {
  school: { min: 1, max: 2 },
  grownup: { min: 1, max: 3 },
};

const NAMES: Record<number, string> = {
  1: 'Socket clash: two winners need one socket; swap in a part that does both jobs',
  2: 'Low gate: combine the prototypes and swap out any part too tall for the gate',
  3: 'Fewest parts: combine features; a two-part cart exists on the bench',
};
export const describeLevel = (level: number): string => NAMES[Math.max(1, Math.min(3, level))];
