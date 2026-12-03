import { hinted, missEvery, type Tally } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Word Herd: a herd of sheep stands in a pen of grass and rocks, with a bell on each side of the fence and the shelter in
 * one cell. She builds a call from the letter rack: CALL, then a tap on a bell, and the herd walks toward that bell until
 * a rock or the fence stops it (or it walks into the shelter). From level 2 she can also build WAIT and set it on a stump,
 * and the herd stops on that stump the next time it walks over it. The fifth word and arcade playtest prototype
 * (docs/IDEAS.md#word-and-arcade-hybrids): does she use the layout to choose a call?
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 3 }, grownup: { min: 4, max: 4 } };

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
 * A pen as written, top row first: `.` grass, `R` a rock, `H` where the herd starts, `G` where a second herd starts (the
 * grown-up rung), `S` the shelter, `o` a stump that can hold a WAIT. `rack` is the letter tiles, in the order they lie.
 */
interface Authored {
  rows: [string, string, string, string, string];
  rack: string;
}

export interface Board {
  rocks: Set<number>;
  stumps: number[];
  /** Where the herds start: one at school, two on the grown-up rung. */
  herds: number[];
  shelter: number;
  rack: string[];
}

function board({ rows, rack }: Authored): Board {
  const b: Board = { rocks: new Set(), stumps: [], herds: [], shelter: -1, rack: [...rack] };
  let second = -1;
  rows.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      const i = cellIndex({ c, r });
      if (ch === 'R') b.rocks.add(i);
      else if (ch === 'o') b.stumps.push(i);
      else if (ch === 'H') b.herds.unshift(i);
      else if (ch === 'G') second = i;
      else if (ch === 'S') b.shelter = i;
    }),
  );
  if (second >= 0) b.herds.push(second);
  return b;
}

/**
 * Two pens per level, so a replay is a fresh pen. Each is solvable, and the fewest calls (counted in logic.test.ts) shows
 * what the level asks: level 1 needs two CALLs around a rock; levels 2 and 3 cannot be done without a WAIT, and level 3
 * needs a walk before the WAIT is any use. Level 4 needs a WAIT to hold one herd while the other walks on.
 */
export const LEVEL_PENS: Record<
  number,
  { name: string; calls: Call[]; pens: Authored[]; keep?: boolean }
> = {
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
  // The grown-up rung: two herds that stop each other, and a rack of exactly C A L L W A I T, where a standing WAIT keeps
  // its four tiles. With letters coming back after every call each pen would take fewer calls, using two WAITs at once.
  4: {
    name: 'Two herds: one waits while the other crosses',
    calls: ['CALL', 'WAIT'],
    keep: true,
    pens: [
      { rows: ['R..G', '..Ho', 'S.o.', 'R...', '..R.'], rack: 'LACWTALI' },
      { rows: ['R.RG', '...H', 'RSR.', '.o..', '.o..'], rack: 'AWLCITLA' },
    ],
  },
};

export const describeLevel = (level: number) => LEVEL_PENS[level]?.name ?? LEVEL_PENS[1].name;

export interface Plan {
  level: number;
  calls: Call[];
  board: Board;
  /** The grown-up rung: a standing WAIT keeps its letter tiles until a herd stops on it or it is taken back. */
  keep: boolean;
}

/** A seeded round: one of the level's pens. */
export function planRound(level: number, rng: () => number): Plan {
  const lv = LEVEL_PENS[level] ? level : 1;
  const { pens, calls, keep = false } = LEVEL_PENS[lv];
  const pick = pens[Math.min(pens.length - 1, Math.floor(rng() * pens.length))];
  return { level: lv, calls, board: board(pick), keep };
}

const inside = ({ c, r }: Cell) => c >= 0 && c < COLS && r >= 0 && r < ROWS;

/**
 * Where a herd ends up when called toward `side`: the cells it walks through, and whether a WAIT stopped it. `blocked`
 * holds cells the other herd stands on, which stop it like a rock.
 */
export function walk(
  b: Board,
  from: number,
  side: Side,
  waits: ReadonlySet<number>,
  blocked: ReadonlySet<number> = new Set(),
) {
  const [dc, dr] = STEP[side];
  const path: number[] = [];
  let at = cellAt(from);
  let held = -1;
  for (;;) {
    const next = { c: at.c + dc, r: at.r + dr };
    if (!inside(next) || b.rocks.has(cellIndex(next)) || blocked.has(cellIndex(next))) break;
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

export interface HerdStep {
  path: number[];
  to: number;
  held: number;
}

/**
 * Every herd called toward `side` at once. The herd nearest that side walks first, and a herd still in the pen stops the
 * other like a rock; a herd in the shelter is inside and stops nothing. A WAIT holds the first herd to reach it.
 */
export function walkAll(b: Board, herds: readonly number[], side: Side, waits: ReadonlySet<number>) {
  const [dc, dr] = STEP[side];
  const ahead = (h: number) => {
    const { c, r } = cellAt(h);
    return dc * c + dr * r;
  };
  const at = [...herds];
  const left = new Set(waits);
  const steps: HerdStep[] = herds.map((h) => ({ path: [], to: h, held: -1 }));
  const order = herds.map((_, i) => i).sort((x, y) => ahead(herds[y]) - ahead(herds[x]));
  for (const i of order) {
    if (at[i] === b.shelter) continue;
    const others = new Set(at.filter((h, j) => j !== i && h !== b.shelter));
    const m = walk(b, at[i], side, left, others);
    if (m.held >= 0) left.delete(m.held);
    at[i] = m.to;
    steps[i] = m;
  }
  return { steps, to: at, waits: left, moved: steps.some((s) => s.path.length > 0) };
}

/** The letters a word takes from a rack, or null when the rack (less what standing WAITs keep) cannot spell it. */
export function canSpell(rack: readonly string[], word: string, standing: number) {
  const left = [...rack];
  const take = (w: string) => {
    for (const ch of w) {
      const i = left.indexOf(ch);
      if (i < 0) return false;
      left.splice(i, 1);
    }
    return true;
  };
  for (let k = 0; k < standing; k++) if (!take('WAIT')) return false;
  return take(word);
}

/** A whole move, for the solver, hints and the ghost finger. */
export type Action = { call: 'CALL'; side: Side } | { call: 'WAIT'; stump: number };

/** The fewest moves from a herd cell and the WAITs standing to the shelter (BFS), or null when it cannot get there. */
export function solve(
  b: Board,
  calls: readonly Call[],
  herds: readonly number[],
  waits: ReadonlySet<number>,
  keep = false,
): Action[] | null {
  const key = (h: readonly number[], w: ReadonlySet<number>) =>
    `${h.join(',')}|${[...w].sort((x, y) => x - y).join(',')}`;
  const seen = new Map<string, { prev: string | null; act: Action | null }>();
  const start = key(herds, waits);
  seen.set(start, { prev: null, act: null });
  const queue: [number[], Set<number>, string][] = [[[...herds], new Set(waits), start]];
  const spell = (word: Call, w: ReadonlySet<number>) => !keep || canSpell(b.rack, word, w.size);
  while (queue.length) {
    const [h, w, k] = queue.shift()!;
    if (h.every((x) => x === b.shelter)) {
      const out: Action[] = [];
      for (let at: string | null = k; at; at = seen.get(at)!.prev) {
        const { act } = seen.get(at)!;
        if (act) out.unshift(act);
      }
      return out;
    }
    const nexts: [number[], Set<number>, Action][] = [];
    if (spell('CALL', w))
      for (const side of SIDES) {
        const m = walkAll(b, h, side, w);
        if (m.moved) nexts.push([m.to, m.waits, { call: 'CALL', side }]);
      }
    if (calls.includes('WAIT') && spell('WAIT', w))
      for (const s of b.stumps)
        if (!h.includes(s) && !w.has(s)) nexts.push([h, new Set([...w, s]), { call: 'WAIT', stump: s }]);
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
  /** A rock, the fence or the other herd is right there: nothing moves, and the call stays in the tray. */
  | { kind: 'blocked'; side: Side; by: 'rock' | 'fence' | 'herd' }
  /** Every herd that could walk did: `steps` by herd, `held` the stumps whose WAIT stopped one, `home` all in the barn. */
  | { kind: 'walk'; side: Side; from: number[]; steps: HerdStep[]; held: number[]; home: boolean };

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
  | { kind: 'unwalk'; from: number[]; to: number[]; restored: number[] }
  | { kind: 'unwait'; stump: number };

type Done =
  | { kind: 'walk'; from: number[]; to: number[]; used: [stump: number, tiles: number[]][] }
  | { kind: 'wait'; stump: number };

/** The round's state, free of Pixi. */
export class HerdRound implements Tally {
  /** Where each herd stands; a herd in the shelter is home. */
  herds: number[];
  /** Stumps holding a WAIT. */
  waits = new Set<number>();
  /** On the grown-up rung, the rack tiles each standing WAIT keeps, by stump. */
  keeps = new Map<number, number[]>();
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
    this.herds = [...plan.board.herds];
  }

  get board() {
    return this.plan.board;
  }

  /** The first herd (the only one at school). */
  get herd() {
    return this.herds[0];
  }

  /** Rack tiles a standing WAIT keeps: they cannot be spelled with until it is used or taken back. */
  get kept() {
    return new Set([...this.keeps.values()].flat());
  }

  private free(i: number) {
    return !this.tray.includes(i) && !this.kept.has(i);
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
    if (this.done || i < 0 || i >= this.board.rack.length || !this.free(i) || this.ready)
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
    const b = this.board;
    const m = walkAll(b, this.herds, side, this.waits);
    if (!m.moved) {
      const [dc, dr] = STEP[side];
      const at = cellAt(this.herds.find((h) => h !== b.shelter)!);
      const next = { c: at.c + dc, r: at.r + dr };
      const by = !inside(next) ? 'fence' : b.rocks.has(cellIndex(next)) ? 'rock' : 'herd';
      return { kind: 'blocked', side, by };
    }
    const from = this.herds;
    const held = m.steps.map((s) => s.held).filter((h) => h >= 0);
    const used: [number, number[]][] = held.map((h) => [h, this.keeps.get(h) ?? []]);
    for (const h of held) this.keeps.delete(h);
    this.herds = m.to;
    this.waits = m.waits;
    this.tray = [];
    this.glowing = false;
    this.history.push({ kind: 'walk', from, to: m.to, used });
    const home = m.to.every((h) => h === b.shelter);
    if (home) this.done = true;
    return { kind: 'walk', side, from, steps: m.steps, held, home };
  }

  /** Tap a stump: with WAIT in the tray, the stump holds it. */
  tapStump(stump: number): StumpOutcome {
    if (this.done || !this.board.stumps.includes(stump)) return { kind: 'none' };
    if (this.waits.has(stump) || this.herds.includes(stump)) return { kind: 'taken' };
    if (this.ready !== 'WAIT') return { kind: 'spellwait' };
    this.waits.add(stump);
    if (this.plan.keep) this.keeps.set(stump, [...this.tray]);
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
      this.keeps.delete(last.stump);
      return { kind: 'unwait', stump: last.stump };
    }
    this.herds = last.from;
    for (const [stump, tiles] of last.used) {
      this.waits.add(stump);
      if (this.plan.keep) this.keeps.set(stump, tiles);
    }
    return { kind: 'unwalk', from: last.to, to: last.from, restored: last.used.map(([s]) => s) };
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
    return solve(this.board, this.plan.calls, this.herds, this.waits, this.plan.keep)?.[0] ?? null;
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
    const tile = this.board.rack.findIndex((l, i) => l === letter && this.free(i));
    return tile < 0 ? { back: true } : { tile };
  }

  /** A tile a tap would count as a miss (a scripted play's wrong tap). */
  wrongTile(): number | null {
    if (this.done || this.ready) return null;
    const s = this.spelled;
    const i = this.board.rack.findIndex(
      (l, j) => this.free(j) && !this.plan.calls.some((c) => c.startsWith(s + l)),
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
