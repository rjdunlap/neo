import { EVERYDAY_THREE } from '../../content/everyday-words';
import { hinted, missEvery, type Tally } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Letter Bumpers: a marble sits on one of three wide launch pads at the foot of a little pinball table. Round letter
 * bumpers stand on the table. She picks a pad, tilts the aim left or right, then taps Shoot: the marble rolls in straight
 * lines, banks off bumpers and walls, and every letter it bumps drops into the catch tray when the word needs it. A full
 * tray lights the sign. Shots are free to try again; only a shot that brings nothing new counts as a miss.
 * The fourth word and arcade playtest prototype (docs/IDEAS.md#word-and-arcade-hybrids, READY "Word and arcade playtest
 * builds"): does she plan a bank shot for a letter she needs?
 */

export const LEVELS: BandLevels = { school: { min: 1, max: 3 }, grownup: { min: 4, max: 5 } };

/** Only reviewed everyday words are asked for or accepted (checked in logic.test.ts). */
export const WORDS = EVERYDAY_THREE;

// ---- the table, in its own units ----

/** The table: the catch tray along the top, the field, and the launch rail with its pads along the bottom. */
export const TABLE = { w: 600, h: 860, tray: 130, field: 730 } as const;
export const MARBLE = 16;
export const BUMPER = 44;
/** The three launch pads' centres along the rail, and where the marble sets off from. */
export const PADS = [110, 300, 490] as const;
export const PAD = { w: 180, h: 100 } as const;
export const LAUNCH_Y = TABLE.field - 6;
/** The aim's tilt from straight up, in steps of TILT_STEP radians either way. */
export const TILTS = [-2, -1, 0, 1, 2] as const;
export const TILT_STEP = (16 * Math.PI) / 180;
/** How many straight runs a shot may make before the marble rolls home anyway. */
export const MAX_RUNS = 5;
/** The marble slows: after this many bumps it rolls straight home. */
export const MAX_BUMPS = 2;

export interface Bumper {
  letter: string;
  x: number;
  y: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Shot {
  pad: number;
  tilt: number;
}

export interface Trace {
  /** The marble's path: the start, every bounce, and where it rolls back onto the rail. */
  points: Point[];
  /** Bumpers bumped, in order (a bumper bumped twice is listed twice). */
  hits: number[];
  /** Which point each hit happened at (the bounce), for the animation. */
  hitAt: number[];
}

const reflect = (dx: number, dy: number, nx: number, ny: number) => {
  const d = dx * nx + dy * ny;
  return { dx: dx - 2 * d * nx, dy: dy - 2 * d * ny };
};

/** The direction of a tilt: straight up is tilt 0; positive tilts lean right. */
export function aimDir(tilt: number) {
  const a = tilt * TILT_STEP;
  return { dx: Math.sin(a), dy: -Math.cos(a) };
}

/**
 * Traces a shot: straight runs, bouncing off bumpers (circles), the side walls and the top of the field, until the
 * marble rolls back down past the launch line. Pure and exact, so the aim guide shows what the shot does.
 */
export function traceShot(bumpers: readonly Bumper[], shot: Shot, angle = shot.tilt * TILT_STEP): Trace {
  let x: number = PADS[shot.pad],
    y = LAUNCH_Y;
  let dx = Math.sin(angle),
    dy = -Math.cos(angle);
  const points: Point[] = [{ x, y }];
  const hits: number[] = [];
  const hitAt: number[] = [];
  const reach = BUMPER + MARBLE;
  const left = MARBLE,
    right = TABLE.w - MARBLE,
    top = TABLE.tray + MARBLE;
  let last = -1;
  for (let run = 0; run < MAX_RUNS; run++) {
    let t = Infinity;
    let what: { kind: 'bumper'; i: number } | { kind: 'wall'; nx: number; ny: number } | { kind: 'out' } = {
      kind: 'out',
    };
    bumpers.forEach((b, i) => {
      if (i === last) return;
      // Solve |p + t d - b| = reach for the nearer root ahead.
      const fx = x - b.x,
        fy = y - b.y;
      const bq = fx * dx + fy * dy;
      const c = fx * fx + fy * fy - reach * reach;
      const disc = bq * bq - c;
      if (disc <= 0) return;
      const r = -bq - Math.sqrt(disc);
      if (r > 1e-6 && r < t) {
        t = r;
        what = { kind: 'bumper', i };
      }
    });
    const wall = (r: number, nx: number, ny: number) => {
      if (r > 1e-6 && r < t) {
        t = r;
        what = { kind: 'wall', nx, ny };
      }
    };
    if (dx < 0) wall((left - x) / dx, 1, 0);
    if (dx > 0) wall((right - x) / dx, -1, 0);
    if (dy < 0) wall((top - y) / dy, 0, 1);
    if (dy > 0) {
      const r = (LAUNCH_Y - y) / dy;
      if (r > 1e-6 && r < t) {
        t = r;
        what = { kind: 'out' };
      }
    }
    if (t === Infinity) break;
    x += dx * t;
    y += dy * t;
    points.push({ x, y });
    const w = what as
      { kind: 'bumper'; i: number } | { kind: 'wall'; nx: number; ny: number } | { kind: 'out' };
    if (w.kind === 'out') return { points, hits, hitAt };
    if (w.kind === 'bumper') {
      const b = bumpers[w.i];
      const nx = (x - b.x) / reach,
        ny = (y - b.y) / reach;
      ({ dx, dy } = reflect(dx, dy, nx, ny));
      hits.push(w.i);
      hitAt.push(points.length - 1);
      last = w.i;
      if (hits.length >= MAX_BUMPS) break;
    } else {
      ({ dx, dy } = reflect(dx, dy, w.nx, w.ny));
      last = -1;
    }
  }
  // Out of runs: the marble rolls straight down onto the rail.
  points.push({ x, y: LAUNCH_Y });
  return { points, hits, hitAt };
}

/** Every shot there is: each pad at each tilt. */
export const ALL_SHOTS: Shot[] = PADS.flatMap((_, pad) => TILTS.map((tilt) => ({ pad, tilt })));

// ---- the levels ----

/**
 * What a table asks for: one word to spell, a few words that share an ending (a word family), or two signs where
 * finishing either one ends the round (the grown-up rung).
 */
export type Goal =
  | { kind: 'word'; word: string }
  | { kind: 'family'; ending: string; count: number }
  | { kind: 'pair'; words: readonly [string, string] };

export interface Table {
  goal: Goal;
  bumpers: Bumper[];
}

export interface LevelPlan {
  name: string;
  /** How much of a shot the aim guide shows: the whole path, or up to the first bumper. */
  guide: 'full' | 'first';
  tables: Table[];
}

const B = (letter: string, x: number, y: number): Bumper => ({ letter, x, y });

/**
 * Two tables per level, so a replay is a fresh one. Each word's letters can all be caught, some only by a bank shot, and
 * a pad's straight-up shot never catches everything (checked in logic.test.ts).
 */
export const PLANS: Record<number, LevelPlan> = {
  1: {
    name: 'Catch the letters of a word, with the whole path shown',
    guide: 'full',
    tables: [
      {
        goal: { kind: 'word', word: 'SUN' },
        bumpers: [B('S', 110, 520), B('U', 300, 330), B('N', 490, 470), B('A', 180, 240), B('T', 420, 240)],
      },
      {
        goal: { kind: 'word', word: 'CAT' },
        bumpers: [B('C', 110, 470), B('A', 300, 300), B('T', 490, 520), B('O', 410, 230), B('P', 190, 230)],
      },
    ],
  },
  2: {
    name: 'Bank shots: the guide shows only the first bump',
    guide: 'first',
    tables: [
      {
        goal: { kind: 'word', word: 'BUG' },
        bumpers: [
          B('A', 120, 560),
          B('B', 80, 260),
          B('O', 300, 470),
          B('U', 500, 250),
          B('G', 320, 220),
          B('E', 480, 560),
        ],
      },
      {
        goal: { kind: 'word', word: 'HEN' },
        bumpers: [
          B('I', 120, 560),
          B('H', 520, 230),
          B('O', 300, 470),
          B('E', 90, 260),
          B('N', 280, 220),
          B('A', 480, 560),
        ],
      },
    ],
  },
  3: {
    name: 'A word family: catch first letters that make two words',
    guide: 'first',
    tables: [
      {
        goal: { kind: 'family', ending: 'UG', count: 2 },
        bumpers: [B('H', 110, 520), B('S', 300, 330), B('M', 500, 250), B('B', 90, 250), B('Z', 480, 540)],
      },
      {
        goal: { kind: 'family', ending: 'AT', count: 2 },
        bumpers: [B('C', 490, 520), B('L', 300, 330), B('H', 100, 250), B('R', 510, 250), B('Q', 120, 540)],
      },
    ],
  },
  // The grown-up rung: two signs on one table, and the letters one sign needs on different shots from the other's.
  4: {
    name: 'Two signs: finish either one',
    guide: 'first',
    tables: [
      {
        goal: { kind: 'pair', words: ['FOX', 'DOG'] },
        bumpers: [
          B('F', 65, 195),
          B('O', 485, 190),
          B('X', 265, 320),
          B('D', 120, 600),
          B('G', 340, 460),
          B('E', 260, 595),
        ],
      },
      {
        goal: { kind: 'pair', words: ['CUP', 'PEN'] },
        bumpers: [
          B('C', 265, 325),
          B('U', 55, 465),
          B('P', 480, 455),
          B('E', 335, 460),
          B('N', 265, 595),
          B('A', 115, 590),
        ],
      },
    ],
  },
  5: {
    name: 'Two signs, each needing a bank off a bumper',
    guide: 'first',
    tables: [
      {
        goal: { kind: 'pair', words: ['WEB', 'TUB'] },
        bumpers: [
          B('W', 125, 600),
          B('E', 345, 460),
          B('B', 395, 600),
          B('T', 540, 330),
          B('U', 65, 460),
          B('A', 265, 595),
          B('I', 540, 595),
        ],
      },
      {
        goal: { kind: 'pair', words: ['MAP', 'JAM'] },
        bumpers: [
          B('M', 255, 595),
          B('A', 255, 325),
          B('P', 115, 320),
          B('J', 55, 195),
          B('O', 405, 590),
          B('E', 55, 465),
        ],
      },
    ],
  },
};

export const describeLevel = (level: number) => PLANS[level]?.name ?? PLANS[1].name;

export interface Plan {
  level: number;
  guide: LevelPlan['guide'];
  table: Table;
}

/** A seeded round: one of the level's tables. */
export function planRound(level: number, rng: () => number): Plan {
  const lv = PLANS[level] ? level : 1;
  const { tables, guide } = PLANS[lv];
  const table = tables[Math.min(tables.length - 1, Math.floor(rng() * tables.length))];
  return { level: lv, guide, table };
}

/** The words a family's ending makes with one first letter, from the reviewed list. */
export const familyWords = (ending: string) =>
  [...WORDS].filter((w) => w.length === ending.length + 1 && w.endsWith(ending));

// ---- the round ----

/** What a tap does next, for Show a hint and the ghost finger. */
export type Move = { pad: number } | { tilt: -1 | 1 } | { shoot: true };

export type ShotOutcome =
  | { kind: 'none' }
  | {
      kind: 'shot';
      trace: Trace;
      /** Letters the shot bumped, in order, each once. */
      bumped: string[];
      /** Letters it dropped into the tray. */
      caught: string[];
      /** A family word it made, if any (family goals). */
      made: string | null;
      /** Nothing new: a miss, and a glow when a hint is due. */
      miss: boolean;
      glow: boolean;
      done: boolean;
    };

/** The round's state, free of Pixi. */
export class BumperRound implements Tally {
  pad = 1;
  tilt = 0;
  misses = 0;
  hints = 0;
  shots = 0;
  done = false;
  /** A hint is showing (after a due miss or Show a hint) until the next shot that catches something. */
  glowing = false;
  /** The catch tray, one slot per letter of the word in hand ('' while empty); a pair's first sign. */
  tray: string[];
  /** A pair's second sign ([] for the other goals). */
  second: string[] = [];
  /** Which of a pair's signs lit first and ended the round. */
  winner: 0 | 1 | null = null;
  /** Family words made so far. */
  made: string[] = [];

  constructor(readonly plan: Plan) {
    this.tray = this.freshTray();
    const g = this.goal;
    if (g.kind === 'pair') this.second = [...g.words[1]].map(() => '');
  }

  get goal() {
    return this.plan.table.goal;
  }

  get bumpers() {
    return this.plan.table.bumpers;
  }

  /** The word the tray is spelling, with '_' for a letter still to catch (a family's first letter). */
  get target() {
    const g = this.goal;
    return g.kind === 'word' ? g.word : g.kind === 'pair' ? g.words[0] : `_${g.ending}`;
  }

  /** Every sign on the table: its slots and the word it spells (one, or a pair's two). */
  get signs(): { tray: string[]; target: string }[] {
    const g = this.goal;
    const first = { tray: this.tray, target: this.target };
    return g.kind === 'pair' ? [first, { tray: this.second, target: g.words[1] }] : [first];
  }

  private freshTray() {
    const g = this.goal;
    return g.kind === 'word'
      ? [...g.word].map(() => '')
      : g.kind === 'pair'
        ? [...g.words[0]].map(() => '')
        : ['', ...g.ending];
  }

  /** Letters the tray still wants (a family: any first letter that makes a new word; a pair: either sign). */
  wants(letter: string) {
    const g = this.goal;
    if (g.kind === 'family') {
      const w = letter + g.ending;
      return WORDS.has(w) && !this.made.includes(w);
    }
    return this.signs.some((s) => slotFor(s.tray, s.target, letter) >= 0);
  }

  /** The letters of each sign still to catch. */
  needs(): string[][] {
    return this.signs.map((s) => [...s.target].filter((_, i) => !s.tray[i]));
  }

  /** What a shot would do, without taking it: the letters it drops in, and the signs' trays after it. */
  private preview(shot: Shot) {
    const trace = traceShot(this.bumpers, shot);
    const got: string[] = [];
    const trays = this.signs.map((s) => [...s.tray]);
    const g = this.goal;
    for (const i of trace.hits) {
      const ch = this.bumpers[i].letter;
      if (g.kind === 'family') {
        if (!got.length && this.wants(ch)) got.push(ch);
        continue;
      }
      // A letter drops into every sign that still wants it (a letter both signs share fills both).
      let fit = false;
      this.signs.forEach((s, k) => {
        const at = slotFor(trays[k], s.target, ch);
        if (at >= 0) {
          trays[k][at] = ch;
          fit = true;
        }
      });
      if (fit) got.push(ch);
    }
    return { trace, got, trays };
  }

  /** What a shot from here would bring, without taking it: the letters it would drop into the tray. */
  wouldCatch(shot: Shot): string[] {
    return this.preview(shot).got;
  }

  choosePad(i: number) {
    if (this.done || i < 0 || i >= PADS.length) return false;
    const changed = this.pad !== i;
    this.pad = i;
    return changed;
  }

  /** Tilts the aim one step; false at the end of the range. */
  turn(by: -1 | 1) {
    if (this.done) return false;
    const t = this.tilt + by;
    if (t < TILTS[0] || t > TILTS[TILTS.length - 1]) return false;
    this.tilt = t;
    return true;
  }

  get shot(): Shot {
    return { pad: this.pad, tilt: this.tilt };
  }

  /** The aim guide: the path the next shot takes (its first leg only when the level shows the first bump). */
  guide(): Point[] {
    const tr = traceShot(this.bumpers, this.shot);
    if (this.plan.guide === 'full') return tr.points;
    return tr.points.slice(0, (tr.hitAt[0] ?? Math.min(2, tr.points.length - 1)) + 1);
  }

  /** Shoot: the marble runs its path and the letters the tray wants drop in. */
  shoot(): ShotOutcome {
    if (this.done) return { kind: 'none' };
    this.shots++;
    const trace = traceShot(this.bumpers, this.shot);
    const bumped: string[] = [];
    for (const i of trace.hits) {
      const ch = this.bumpers[i].letter;
      if (!bumped.includes(ch)) bumped.push(ch);
    }
    const { got: caught, trays } = this.preview(this.shot);
    let made: string | null = null;
    const g = this.goal;
    if (g.kind === 'word') {
      this.tray = trays[0];
      if (this.tray.every(Boolean)) this.done = true;
    } else if (g.kind === 'pair') {
      [this.tray, this.second] = trays;
      const full = trays.findIndex((t) => t.every(Boolean));
      if (full >= 0) {
        this.winner = full as 0 | 1;
        this.done = true;
      }
    } else if (caught.length) {
      made = caught[0] + g.ending;
      this.made.push(made);
      this.tray = [caught[0], ...g.ending];
      if (this.made.length >= g.count) this.done = true;
    }
    const miss = caught.length === 0;
    let glow = false;
    if (miss) {
      glow = missEvery(this);
      if (glow) {
        hinted(this);
        this.glowing = true;
      }
    } else this.glowing = false;
    return { kind: 'shot', trace, bumped, caught, made, miss, glow, done: this.done };
  }

  /** After a family word lights up, the tray empties its first slot for the next word. */
  nextFamilyWord() {
    if (this.goal.kind === 'family' && !this.done) this.tray = this.freshTray();
  }

  /**
   * The nearest shot (fewest taps from the current aim) that catches something new. With two signs it keeps to the sign
   * nearer done (the first on a tie), so following the hints finishes one sign rather than wandering between them.
   */
  bestShot(): Shot | null {
    let best: Shot | null = null,
      cost = Infinity;
    const needs = this.needs();
    const focus = needs.length > 1 && needs[1].length < needs[0].length ? 1 : 0;
    for (const s of ALL_SHOTS) {
      const p = this.preview(s);
      if (!p.got.length) continue;
      const helpsFocus =
        p.trays[focus].filter(Boolean).length > this.signs[focus].tray.filter(Boolean).length;
      const c = (s.pad === this.pad ? 0 : 1) + Math.abs(s.tilt - this.tilt) + (helpsFocus ? 0 : 10);
      if (c < cost) {
        cost = c;
        best = s;
      }
    }
    return best;
  }

  /** The next helpful touch: the pad, then the tilt, then Shoot. */
  nextMove(): Move | null {
    if (this.done) return null;
    const s = this.bestShot();
    if (!s) return null;
    if (s.pad !== this.pad) return { pad: s.pad };
    if (s.tilt !== this.tilt) return { tilt: s.tilt > this.tilt ? 1 : -1 };
    return { shoot: true };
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

  /** A shot that catches nothing new (a scripted play's wrong shot). */
  wrongShot(): Shot | null {
    if (this.done) return null;
    return ALL_SHOTS.find((s) => !this.wouldCatch(s).length) ?? null;
  }
}

/** The first empty slot of a sign that takes this letter, or -1. */
function slotFor(tray: readonly string[], word: string, letter: string) {
  return [...word].findIndex((c, k) => c === letter && !tray[k]);
}

// ---- layout ----

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

export const BUTTON = 120;
export const SHOOT = 140;
const HOME_W = 115,
  HOME_H = 210,
  GUIDE_W = 150,
  GUIDE_H = 170;

export interface BumperLayout {
  upright: boolean;
  /** The table's top-left corner on screen and its scale. */
  x: number;
  y: number;
  scale: number;
  /** The launch pads' touch areas. */
  pads: Box[];
  left: Box;
  right: Box;
  shoot: Box;
}

/**
 * Lays the table out from the view: tilt arrows and Shoot below it when upright, in a column beside it when sideways.
 * Null when a target would not fit.
 */
export function bumperLayout(view: { w: number; h: number }): BumperLayout | null {
  const { w, h } = view;
  const upright = h > w;
  let areaL: number, areaR: number, areaT: number, areaB: number, left: Box, right: Box, shoot: Box;
  if (upright) {
    const by = h - 28 - SHOOT / 2;
    shoot = box(w - 30 - SHOOT / 2, by, SHOOT, SHOOT);
    right = box(shoot.x - SHOOT / 2 - 30 - BUTTON / 2, by, BUTTON, BUTTON);
    left = box(right.x - BUTTON - 26, by, BUTTON, BUTTON);
    areaB = h - 28 - SHOOT - 24;
    // Below Home and help at full width, or beside them from the top on a shorter screen: whichever is bigger.
    const below = Math.min((w - 28) / TABLE.w, (areaB - HOME_H - 6) / TABLE.h);
    const beside = Math.min((w - HOME_W - 30) / TABLE.w, (areaB - 14) / TABLE.h);
    areaL = below >= beside ? 14 : HOME_W + 16;
    areaR = w - 14;
    areaT = below >= beside ? HOME_H + 6 : 14;
  } else {
    const bx = w - 30 - SHOOT / 2;
    shoot = box(bx, h - 30 - SHOOT / 2, SHOOT, SHOOT);
    right = box(bx, shoot.y - SHOOT / 2 - 30 - BUTTON / 2, BUTTON, BUTTON);
    left = box(bx, right.y - BUTTON - 26, BUTTON, BUTTON);
    areaL = GUIDE_W + 12;
    areaR = w - 30 - SHOOT - 30;
    areaT = 14;
    areaB = h - 14;
  }
  const scale = Math.min((areaR - areaL) / TABLE.w, (areaB - areaT) / TABLE.h, 1.5);
  const tw = TABLE.w * scale,
    th = TABLE.h * scale;
  const x = (areaL + areaR) / 2 - tw / 2;
  const y = upright ? areaB - th : (areaT + areaB) / 2 - th / 2;
  const pads = PADS.map((px) =>
    box(
      x + px * scale,
      y + (TABLE.field + (TABLE.h - TABLE.field) / 2) * scale,
      (PAD.w - 6) * scale,
      (TABLE.h - TABLE.field) * scale,
    ),
  );
  if (pads.some((b) => Math.min(b.w, b.h) < 100)) return null;
  if (pads.some((b) => b.x - b.w / 2 < GUIDE_W && b.y + b.h / 2 > h - GUIDE_H)) return null;
  if (pads.some((b) => b.x - b.w / 2 < HOME_W && b.y - b.h / 2 < HOME_H)) return null;
  return { upright, x, y, scale, pads, left, right, shoot };
}

/** A table point on screen. */
export const onScreen = (l: BumperLayout, p: Point): Point => ({
  x: l.x + p.x * l.scale,
  y: l.y + p.y * l.scale,
});

/** A sticker's look from its seed: the word its sign shows. */
export const STICKER_WORDS = ['SUN', 'CAT', 'BUG', 'HEN'] as const;
export const stickerWord = (seed: number) => STICKER_WORDS[Math.abs(Math.floor(seed)) % STICKER_WORDS.length];
