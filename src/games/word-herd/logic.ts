import { hinted, missEvery, type Tally } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Word Herd: a herd of sheep stands in a pen of grass and rocks, with a bell on each side of the fence and the shelter in
 * one cell. She builds a call from the letter rack: CALL, then a tap on a bell, and the herd walks toward that bell until
 * a rock or the fence stops it (or it walks into the shelter). From level 2 she can also build WAIT and set it on a stump,
 * and the herd stops on that stump the next time it walks over it. The fifth word and arcade playtest prototype
 * (docs/IDEAS.md#word-and-arcade-hybrids): does she use the layout to choose a call?
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 3 } };

export const COLS = 4;
export const ROWS = 5;

/** The calls the herd understands. */
export type Call = 'CALL' | 'WAIT';

/** A bell on the fence: the side of the pen the herd walks toward. */
export type Side = 'up' | 'down' | 'left' | 'right';
export const SIDES: readonly Side[] = ['up', 'right', 'down', 'left'];
const STEP: Record<Side, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** A cell, by column and row. */
export interface Cell {
  c: number;
  r: number;
}
export const cellIndex = ({ c, r }: Cell) => r * COLS + c;
export const cellAt = (i: number): Cell => ({ c: i % COLS, r: Math.floor(i / COLS) });

/**
 * A pen as written, top row first: `.` grass, `R` a rock, `H` where the herd starts, `S` the shelter, `o` a stump that can
 * hold a WAIT. `rack` is the letter tiles, in the order they lie.
 */
interface Authored {
  rows: [string, string, string, string, string];
  rack: string;
}

export interface Board {
  rocks: Set<number>;
  stumps: number[];
  herd: number;
  shelter: number;
  rack: string[];
}

function board({ rows, rack }: Authored): Board {
  const b: Board = { rocks: new Set(), stumps: [], herd: -1, shelter: -1, rack: [...rack] };
  rows.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      const i = cellIndex({ c, r });
      if (ch === 'R') b.rocks.add(i);
      else if (ch === 'o') b.stumps.push(i);
      else if (ch === 'H') b.herd = i;
      else if (ch === 'S') b.shelter = i;
    }),
  );
  return b;
}

/**
 * Two pens per level, so a replay is a fresh pen. Each is solvable, and the fewest calls (counted in logic.test.ts) shows
 * what the level asks: level 1 needs two CALLs around a rock; levels 2 and 3 cannot be done without a WAIT, and level 3
 * needs a walk before the WAIT is any use.
 */
export const LEVEL_PENS: Record<number, { name: string; calls: Call[]; pens: Authored[] }> = {
  1: {
    name: 'Call the herd around a rock',
    calls: ['CALL'],
    pens: [
      { rows: ['..S.', '..R.', '....', '....', 'H...'], rack: 'TCLABL' },
      { rows: ['S...', 'R...', '....', '...R', '..H.'], rack: 'LBCTAL' },
    ],
  },
  2: {
    name: 'WAIT on a stump to stop halfway',
    calls: ['CALL', 'WAIT'],
    pens: [
      { rows: ['....', '.R..', '.So.', '..H.', '....'], rack: 'WLCTAIBL' },
      { rows: ['...H', 'R...', '....', '.S.o', '....'], rack: 'CTWLBAIL' },
    ],
  },
  3: {
    name: 'Two rocks: walk first, then WAIT',
    calls: ['CALL', 'WAIT'],
    pens: [
      { rows: ['....', 'RH..', '.R..', '..S.', '..o.'], rack: 'LWCIATLB' },
      { rows: ['....', '..SR', '....', '.R.o', 'H..o'], rack: 'ALTCWLIB' },
    ],
  },
};

export const describeLevel = (level: number) => LEVEL_PENS[level]?.name ?? LEVEL_PENS[1].name;

export interface Plan {
  level: number;
  calls: Call[];
  board: Board;
}

/** A seeded round: one of the level's pens. */
export function planRound(level: number, rng: () => number): Plan {
  const lv = LEVEL_PENS[level] ? level : 1;
  const { pens, calls } = LEVEL_PENS[lv];
  const pick = pens[Math.min(pens.length - 1, Math.floor(rng() * pens.length))];
  return { level: lv, calls, board: board(pick) };
}

const inside = ({ c, r }: Cell) => c >= 0 && c < COLS && r >= 0 && r < ROWS;

/** Where the herd ends up when called toward `side`: the cells it walks through, and whether a WAIT stopped it. */
export function walk(b: Board, from: number, side: Side, waits: ReadonlySet<number>) {
  const [dc, dr] = STEP[side];
  const path: number[] = [];
  let at = cellAt(from);
  let held = -1;
  for (;;) {
    const next = { c: at.c + dc, r: at.r + dr };
    if (!inside(next) || b.rocks.has(cellIndex(next))) break;
    at = next;
    const i = cellIndex(at);
    path.push(i);
    if (i === b.shelter) break;
    if (waits.has(i)) {
      held = i;
      break;
    }
  }
  return { path, to: path.length ? path[path.length - 1] : from, held };
}

/** A whole move, for the solver, hints and the ghost finger. */
export type Action = { call: 'CALL'; side: Side } | { call: 'WAIT'; stump: number };

/** The fewest moves from a herd cell and the WAITs standing to the shelter (BFS), or null when it cannot get there. */
export function solve(
  b: Board,
  calls: readonly Call[],
  herd: number,
  waits: ReadonlySet<number>,
): Action[] | null {
  const key = (h: number, w: ReadonlySet<number>) => `${h}|${[...w].sort((x, y) => x - y).join(',')}`;
  const seen = new Map<string, { prev: string | null; act: Action | null }>();
  const start = key(herd, waits);
  seen.set(start, { prev: null, act: null });
  const queue: [number, Set<number>, string][] = [[herd, new Set(waits), start]];
  while (queue.length) {
    const [h, w, k] = queue.shift()!;
    if (h === b.shelter) {
      const out: Action[] = [];
      for (let at: string | null = k; at; at = seen.get(at)!.prev) {
        const { act } = seen.get(at)!;
        if (act) out.unshift(act);
      }
      return out;
    }
    const nexts: [number, Set<number>, Action][] = [];
    for (const side of SIDES) {
      const m = walk(b, h, side, w);
      if (m.to === h) continue;
      const nw = new Set(w);
      if (m.held >= 0) nw.delete(m.held);
      nexts.push([m.to, nw, { call: 'CALL', side }]);
    }
    if (calls.includes('WAIT'))
      for (const s of b.stumps)
        if (s !== h && !w.has(s)) nexts.push([h, new Set([...w, s]), { call: 'WAIT', stump: s }]);
    for (const [nh, nw, act] of nexts) {
      const nk = key(nh, nw);
      if (seen.has(nk)) continue;
      seen.set(nk, { prev: k, act });
      queue.push([nh, nw, nk]);
    }
  }
  return null;
}

/** What a tap does next, for Help and the ghost finger. */
export type Move = { tile: number } | { side: Side } | { stump: number } | { back: true };

export type TileOutcome =
  | { kind: 'none' }
  | { kind: 'letter'; letter: string; spelled: string }
  /** The tray now spells a call: the bells (CALL) or the stumps (WAIT) are ready. */
  | { kind: 'call'; call: Call }
  /** No call goes on with this letter: a miss, and a glow when a hint is due. */
  | { kind: 'wrong'; letter: string; spelled: string; glow: boolean };

export type BellOutcome =
  | { kind: 'none' }
  /** The tray does not spell CALL yet. */
  | { kind: 'spellcall' }
  /** A rock or the fence is right there: nothing moves, and the call stays in the tray. */
  | { kind: 'blocked'; side: Side; by: 'rock' | 'fence' }
  | { kind: 'walk'; side: Side; from: number; path: number[]; held: number; home: boolean };

export type StumpOutcome =
  | { kind: 'none' }
  | { kind: 'spellwait' }
  /** The stump already holds a WAIT, or the herd is standing on it. */
  | { kind: 'taken' }
  | { kind: 'wait'; stump: number };

export type BackOutcome =
  | { kind: 'none' }
  | { kind: 'nothing' }
  | { kind: 'letter'; letter: string }
  | { kind: 'unwalk'; from: number; to: number; restored: number }
  | { kind: 'unwait'; stump: number };

type Done = { kind: 'walk'; from: number; to: number; held: number } | { kind: 'wait'; stump: number };

/** The round's state, free of Pixi. */
export class HerdRound implements Tally {
  herd: number;
  /** Stumps holding a WAIT. */
  waits = new Set<number>();
  /** Rack tiles in the tray, in order. */
  tray: number[] = [];
  /** Moves made, for the back arrow. */
  history: Done[] = [];
  misses = 0;
  hints = 0;
  done = false;
  /** A hint is showing (after a due miss or Show a hint) until the next good tap or a step back. */
  glowing = false;

  constructor(readonly plan: Plan) {
    this.herd = plan.board.herd;
  }

  get board() {
    return this.plan.board;
  }

  get spelled() {
    return this.tray.map((i) => this.board.rack[i]).join('');
  }

  /** The call the tray spells, if it is a whole one. */
  get ready(): Call | null {
    const s = this.spelled;
    return this.plan.calls.find((c) => c === s) ?? null;
  }

  /** Tap a rack tile: it goes in the tray when some call goes on with it. */
  tapTile(i: number): TileOutcome {
    if (this.done || i < 0 || i >= this.board.rack.length || this.tray.includes(i) || this.ready)
      return { kind: 'none' };
    const letter = this.board.rack[i];
    const next = this.spelled + letter;
    if (!this.plan.calls.some((c) => c.startsWith(next))) {
      const glow = missEvery(this);
      if (glow) {
        hinted(this);
        this.glowing = true;
      }
      return { kind: 'wrong', letter, spelled: this.spelled, glow };
    }
    this.tray.push(i);
    this.glowing = false;
    const call = this.ready;
    return call ? { kind: 'call', call } : { kind: 'letter', letter, spelled: next };
  }

  /** Tap a bell: with CALL in the tray, the herd walks toward it. */
  tapBell(side: Side): BellOutcome {
    if (this.done) return { kind: 'none' };
    if (this.ready !== 'CALL') return { kind: 'spellcall' };
    const m = walk(this.board, this.herd, side, this.waits);
    if (m.to === this.herd) {
      const [dc, dr] = STEP[side];
      const at = cellAt(this.herd);
      const next = { c: at.c + dc, r: at.r + dr };
      return { kind: 'blocked', side, by: inside(next) ? 'rock' : 'fence' };
    }
    const from = this.herd;
    this.herd = m.to;
    if (m.held >= 0) this.waits.delete(m.held);
    this.tray = [];
    this.glowing = false;
    this.history.push({ kind: 'walk', from, to: m.to, held: m.held });
    const home = m.to === this.board.shelter;
    if (home) this.done = true;
    return { kind: 'walk', side, from, path: m.path, held: m.held, home };
  }

  /** Tap a stump: with WAIT in the tray, the stump holds it. */
  tapStump(stump: number): StumpOutcome {
    if (this.done || !this.board.stumps.includes(stump)) return { kind: 'none' };
    if (this.waits.has(stump) || stump === this.herd) return { kind: 'taken' };
    if (this.ready !== 'WAIT') return { kind: 'spellwait' };
    this.waits.add(stump);
    this.tray = [];
    this.glowing = false;
    this.history.push({ kind: 'wait', stump });
    return { kind: 'wait', stump };
  }

  /** The back arrow: the last letter leaves the tray; with the tray empty, the last move is undone. */
  back(): BackOutcome {
    if (this.done) return { kind: 'none' };
    this.glowing = false;
    if (this.tray.length) return { kind: 'letter', letter: this.board.rack[this.tray.pop()!] };
    const last = this.history.pop();
    if (!last) return { kind: 'nothing' };
    if (last.kind === 'wait') {
      this.waits.delete(last.stump);
      return { kind: 'unwait', stump: last.stump };
    }
    this.herd = last.from;
    if (last.held >= 0) this.waits.add(last.held);
    return { kind: 'unwalk', from: last.to, to: last.from, restored: last.held };
  }

  /** Show a hint: counts one and lights the next helpful touch. */
  takeHint(): Move | null {
    const m = this.nextMove();
    if (m) {
      hinted(this);
      this.glowing = true;
    }
    return m;
  }

  /** The next helpful move along a fewest-calls way to the shelter, from here. */
  nextAction(): Action | null {
    if (this.done) return null;
    return solve(this.board, this.plan.calls, this.herd, this.waits)?.[0] ?? null;
  }

  /** The next helpful touch: the next letter of the call wanted, its bell or stump, or back when the tray or pen is off. */
  nextMove(): Move | null {
    if (this.done) return null;
    const act = this.nextAction();
    // No way from here: undo (the tray's letters first).
    if (!act) return this.tray.length || this.history.length ? { back: true } : null;
    const want = act.call;
    const s = this.spelled;
    if (!want.startsWith(s)) return { back: true };
    if (s === want) return act.call === 'CALL' ? { side: act.side } : { stump: act.stump };
    const letter = want[s.length];
    const tile = this.board.rack.findIndex((l, i) => l === letter && !this.tray.includes(i));
    return tile < 0 ? { back: true } : { tile };
  }

  /** A tile a tap would count as a miss (a scripted play's wrong tap). */
  wrongTile(): number | null {
    if (this.done || this.ready) return null;
    const s = this.spelled;
    const i = this.board.rack.findIndex(
      (l, j) => !this.tray.includes(j) && !this.plan.calls.some((c) => c.startsWith(s + l)),
    );
    return i < 0 ? null : i;
  }
}

// ---- layout ----

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

const HOME_W = 115,
  HOME_H = 210,
  GUIDE_W = 150,
  GUIDE_H = 170;
export const TILE = 104;
export const BELL = 104;
export const BACK = 110;

export interface HerdLayout {
  upright: boolean;
  cell: number;
  /** Each cell's box, by cell index. */
  cells: Box[];
  bells: Record<Side, Box>;
  tiles: Box[];
  /** Where the tray's letters sit (not a target). */
  tray: Box;
  back: Box;
}

/**
 * Lays the pen out from the view: the pen with a bell on each side; upright, the tray beside the bottom bell with the back
 * arrow, and the rack below; sideways, the back arrow, the tray and the rack in a column on the right. Null when a target
 * would not fit.
 */
export function herdLayout(view: { w: number; h: number }, rackSize: number): HerdLayout | null {
  const { w, h } = view;
  const upright = h > w;
  const perRow = upright ? 4 : 3;
  const rackRows = Math.ceil(rackSize / perRow);
  const gap = 14;
  // A bell's centre sits this far outside the pen; the pen and its bells take 2 * BELLS more than the cells.
  const bd = BELL / 2 + 10;
  const BELLS = BELL + 10;
  const rackH = rackRows * (TILE + gap);
  let penX: number, penY: number, cell: number, rackX: number, rackY0: number, back: Box, tray: Box;
  if (upright) {
    const avail = h - 12 - gap - rackH - 8;
    // Cell 0 stays right of Home and help.
    cell = Math.min(134, (w - 2 * BELLS - 16) / COLS, (avail - 2 * BELLS) / ROWS, (w / 2 - HOME_W) / 2);
    penX = w / 2;
    penY = 12 + avail / 2;
    const bellY = penY + (cell * ROWS) / 2 + bd;
    const trayW = Math.min(4 * TILE * 0.8, w / 2 - BELL / 2 - 40);
    tray = box(w / 2 - BELL / 2 - 20 - trayW / 2, bellY, trayW, TILE);
    back = box(w - 24 - BACK / 2, bellY, BACK, BACK);
    rackX = w / 2 + 30;
    rackY0 = bellY + BELL / 2 + gap + TILE / 2;
  } else {
    const right = perRow * (TILE + gap) + 16;
    cell = Math.min(150, (h - 24 - 2 * BELLS) / ROWS, (w - right - 8 - 2 * BELLS) / COLS);
    penX = (w - right) / 2;
    penY = h / 2;
    rackX = w - right / 2;
    const block = BACK + gap + TILE + gap + rackH;
    const top = Math.max(16, h / 2 - block / 2);
    back = box(rackX, top + BACK / 2, BACK, BACK);
    tray = box(rackX, top + BACK + gap + TILE / 2, perRow * (TILE + gap) - gap, TILE);
    rackY0 = tray.y + TILE / 2 + gap + TILE / 2;
  }
  if (cell < 102) return null;
  const pw = cell * COLS,
    ph = cell * ROWS;
  const x0 = penX - pw / 2,
    y0 = penY - ph / 2;
  const cells: Box[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      cells.push(box(x0 + cell * (c + 0.5), y0 + cell * (r + 0.5), cell - 2, cell - 2));
  const bells: Record<Side, Box> = {
    up: box(penX, y0 - bd, BELL, BELL),
    down: box(penX, y0 + ph + bd, BELL, BELL),
    left: box(x0 - bd, penY, BELL, BELL),
    right: box(x0 + pw + bd, penY, BELL, BELL),
  };
  const tiles: Box[] = [];
  for (let i = 0; i < rackSize; i++) {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, rackSize - row * perRow);
    const col = i - row * perRow;
    tiles.push(box(rackX + (col - (inRow - 1) / 2) * (TILE + gap), rackY0 + row * (TILE + gap), TILE, TILE));
  }
  const targets = [...Object.values(bells), ...tiles, back];
  for (const t of targets) {
    const [l, r, top, bottom] = [t.x - t.w / 2, t.x + t.w / 2, t.y - t.h / 2, t.y + t.h / 2];
    if (l < 0 || r > w || top < 0 || bottom > h) return null;
    if (l < HOME_W && top < HOME_H) return null;
    if (l < GUIDE_W && bottom > h - GUIDE_H) return null;
  }
  return { upright, cell, cells, bells, tiles, tray, back };
}

/** A sticker's look from its seed: how many sheep stand by the shelter. */
export const stickerFlock = (seed: number) => 2 + (Math.abs(Math.floor(seed)) % 3);
