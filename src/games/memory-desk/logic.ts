/**
 * Memory Desk's rules (docs/definitions/memory-desk.md): a toy desk with a tray (what is coming in), a drawer (what is
 * kept) and a window (what comes out). Keep copies the tray into the drawer and Show copies the drawer into the window;
 * a copy never empties its source. Level 1, *Keep one*, is a free round that ends once the window has shown a kept
 * token while the tray holds a different one. Levels 2–3 add a hatch per step: tokens arrive in a fixed queue, an open
 * hatch lets the new one into the drawer and a shut hatch keeps the old one, and the window reads the drawer after each
 * write. Level 2, *Open or shut*, sets two hatches for a sign; level 3, *Fix the desk*, repairs a wrong preset. Level
 * 4, *Picture hatches* (grown-up), has one hatch per kind of picture rather than per step: a six-step queue, and a
 * wanted window row with only some cells shown, which exactly one setting of the four hatches meets. Level 5, *Old
 * pictures* (grown-up, docs/definitions/memory-desk-5.md), is eight steps and a sign row of two or three cells, at least
 * one of them a picture kept from three or more steps back.
 */
import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

export const LEVELS: BandLevels = { school: { min: 1, max: 3 }, grownup: { min: 4, max: 5 } };

const NAMES: Record<number, string> = {
  1: 'Keep one',
  2: 'Open or shut',
  3: 'Fix the desk',
  4: 'Picture hatches',
  5: 'Old pictures',
};
export const describeLevel = (level: number) => NAMES[level] ?? NAMES[1];

/** Six pictured things with distinct outlines, so a token is never told by colour alone. */
export const TOKENS = ['shell', 'leaf', 'star', 'acorn', 'feather', 'pebble'] as const;
export type Token = (typeof TOKENS)[number];
/** What a slot holds: a token, or nothing (drawn as a dotted outline). */
export type Slot = Token | null;

export interface State {
  /** The tray: what is coming in. */
  input: Slot;
  /** The drawer: what is kept. */
  stored: Slot;
  /** The window: what comes out. */
  output: Slot;
}

export const EMPTY: State = { input: null, stored: null, output: null };

export type Action = { kind: 'set'; token: Token } | { kind: 'keep' } | { kind: 'show' };

/** Put a token on the tray. Nothing else changes. */
export const setInput = (s: State, token: Token): State => ({ ...s, input: token });
/** Copy the tray into the drawer; the tray keeps its token. An empty tray leaves the drawer as it was. */
export const keep = (s: State): State => (s.input === null ? s : { ...s, stored: s.input });
/** Copy the drawer into the window; the drawer keeps its token. It never reads the tray. */
export const show = (s: State): State => ({ ...s, output: s.stored });

export function apply(s: State, a: Action): State {
  if (a.kind === 'set') return setInput(s, a.token);
  return a.kind === 'keep' ? keep(s) : show(s);
}

/** One press and the desk on each side of it. */
export interface Event {
  action: Action;
  before: State;
  after: State;
}

/** The desk after `actions`, from empty, with every step kept. */
export function replay(actions: readonly Action[], from: State = EMPTY): Event[] {
  const out: Event[] = [];
  let s = from;
  for (const action of actions) {
    const after = apply(s, action);
    out.push({ action, before: s, after });
    s = after;
  }
  return out;
}

export const stateAfter = (history: readonly Event[], from: State = EMPTY): State =>
  history.at(-1)?.after ?? from;

/**
 * The one contrast the round is for: the history holds, in order, a Keep with the tray on X, a change of the tray to a
 * different Y, and a Show while the drawer still has X and the tray has Y, so the window shows X beside a tray of Y.
 */
export function contrastSeen(history: readonly Event[]): boolean {
  let kept: Token | null = null;
  let changed = false;
  for (const e of history) {
    if (e.action.kind === 'keep') {
      if (e.before.input === null) continue;
      kept = e.before.input;
      changed = false;
    } else if (e.action.kind === 'set') {
      changed = kept !== null && e.action.token !== kept;
    } else if (kept !== null && changed) return true;
  }
  return false;
}

export interface Brief {
  level: number;
  /** The two token cards beside the tray. */
  tokens: [Token, Token];
}

export function briefFor(level: number, rng: Rng): Brief {
  const [a, b] = rng.shuffle([...TOKENS]);
  return { level, tokens: [a, b] };
}

/** The next control toward the contrast, for Help, a dim Done's nudge and the ghost finger. */
export type Move = { card: 0 | 1 } | 'keep' | 'show' | 'done';

export function nextMove(brief: Brief, history: readonly Event[]): Move {
  if (contrastSeen(history)) return 'done';
  const s = stateAfter(history);
  if (s.stored === null) return s.input === null ? { card: 0 } : 'keep';
  if (s.input === s.stored || s.input === null) return { card: brief.tokens[0] === s.stored ? 1 : 0 };
  return 'show';
}

export const actionFor = (brief: Brief, m: Exclude<Move, 'done'>): Action =>
  m === 'keep' || m === 'show' ? { kind: m } : { kind: 'set', token: brief.tokens[m.card] };

// ——— Levels 2–3: the hatch ———

/** One hatch per step: true is open (the arriving token is written), false is shut (the drawer holds). */
export type Hatches = readonly boolean[];

export interface HatchBrief {
  level: number;
  /** What the drawer holds before the first step: nothing at level 2, a stated token at level 3. */
  initialStored: Slot;
  /** The tokens that arrive on the tray, one per step, in this order. */
  queue: readonly Token[];
  /** What the sign asks the window to end on. */
  target: Token;
  /** How the hatches start: all shut at level 2, set and wrong at level 3, all shut at levels 4–5. */
  preset: Hatches;
  /**
   * Levels 4–5: one hatch per kind of picture, in this order, instead of one per step. A step goes through the hatch of
   * the kind that arrives.
   */
  kinds?: readonly Token[];
  /** Levels 4–5: the wanted window after each step, or null where the row does not say. `target` is its last cell. */
  wanted?: readonly Slot[];
}

/** How many hatches she sets: one per step, or one per kind at levels 4–5. */
export const controlCount = (brief: HatchBrief): number => brief.kinds?.length ?? brief.queue.length;

/** Whether each step's hatch is open: her own per-step hatches, or at levels 4–5 the hatch of the arriving kind. */
export function stepHatches(brief: HatchBrief, hatches: Hatches): boolean[] {
  const kinds = brief.kinds;
  if (!kinds) return brief.queue.map((_, i) => hatches[i] === true);
  return brief.queue.map((t) => hatches[kinds.indexOf(t)] === true);
}

/** One step: the token arrives, then the write (only through an open hatch), then the read. Write before read, always. */
export function step(stored: Slot, input: Token, open: boolean): { stored: Slot; output: Slot } {
  const after = open ? input : stored;
  return { stored: after, output: after };
}

export interface StepTrace {
  input: Token;
  open: boolean;
  /** The drawer after this step's write. */
  stored: Slot;
  /** The window after this step's read. */
  output: Slot;
}

/** Every step of the queue under these hatches, and what the window ends on. */
export function run(brief: HatchBrief, hatches: Hatches): { trace: StepTrace[]; output: Slot } {
  const trace: StepTrace[] = [];
  let stored = brief.initialStored;
  let output: Slot = null;
  const opens = stepHatches(brief, hatches);
  brief.queue.forEach((input, i) => {
    const open = opens[i];
    ({ stored, output } = step(stored, input, open));
    trace.push({ input, open, stored, output });
  });
  return { trace, output };
}

/** Whether a window row meets the wanted row wherever it says something. */
export const meetsRow = (outputs: readonly Slot[], wanted: readonly Slot[]): boolean =>
  wanted.every((w, i) => w === null || outputs[i] === w);

export function passes(brief: HatchBrief, hatches: Hatches): boolean {
  const r = run(brief, hatches);
  if (brief.wanted)
    return meetsRow(
      r.trace.map((t) => t.output),
      brief.wanted,
    );
  return r.output === brief.target;
}

/** Every setting of `n` hatches, all shut first, counting up with the first hatch as the lowest bit. */
export function allSettings(n: number): boolean[][] {
  return Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, i) => (m >> i) % 2 === 1));
}

/** Every hatch setting whose window ends on the sign's token. Check accepts all of them. */
export const solutions = (brief: HatchBrief): boolean[][] =>
  allSettings(controlCount(brief)).filter((h) => passes(brief, h));

/** How many hatches differ. */
export const distance = (a: Hatches, b: Hatches): number => a.filter((v, i) => v !== b[i]).length;

/** The solution fewest changes away (the first such, in `allSettings` order). */
export function nearestSolution(hatches: Hatches, brief: HatchBrief): boolean[] {
  return solutions(brief).reduce((best, s) => (distance(hatches, s) < distance(hatches, best) ? s : best));
}

/** The lowest-numbered hatch that differs from the nearest solution, or null when the setting already passes. */
export function helpFor(hatches: Hatches, brief: HatchBrief): number | null {
  const near = nearestSolution(hatches, brief);
  const i = near.findIndex((v, j) => v !== hatches[j]);
  return i < 0 ? null : i;
}

/**
 * A step runs in three parts (arrive, write, read), so a run of n steps has 3n positions. The desk at `pos`: the tray
 * holds the latest token to arrive, the drawer has every write so far, and the window has the latest read.
 */
export function deskAt(brief: HatchBrief, hatches: Hatches, pos: number): State {
  let input: Slot = null;
  let stored = brief.initialStored;
  let output: Slot = null;
  const opens = stepHatches(brief, hatches);
  brief.queue.forEach((token, i) => {
    if (pos >= 3 * i + 1) input = token;
    if (pos >= 3 * i + 2 && opens[i]) stored = token;
    if (pos >= 3 * i + 3) output = stored;
  });
  return { input, stored, output };
}

/** How level 3's wrong desk is wrong: the sign wants the token that was there at the start, or the first or second to arrive. */
export const REPAIRS = ['held', 'first', 'second'] as const;
export type Repair = (typeof REPAIRS)[number];

function repairBrief(kind: Repair, kinds: readonly Token[], rng: Rng): HatchBrief {
  const [a, b, c] = kinds;
  // Held: the kept token never arrives again, so only an all-shut desk passes. Otherwise three different arrivals.
  const base =
    kind === 'held'
      ? { initialStored: c, queue: [a, b, a], target: c }
      : { initialStored: c, queue: [a, b, c], target: kind === 'first' ? a : b };
  const open: HatchBrief = { level: 3, ...base, preset: [] };
  const sols = solutions(open);
  const wrong = allSettings(3).filter((h) => !passes(open, h) && sols.some((s) => distance(s, h) === 1));
  return { ...open, preset: rng.pick(wrong) };
}

/** Level 4's queue length, kinds and how many window cells the wanted row may show at most. */
export const PICTURE = { steps: 6, kinds: 4, maxShown: 4 };
/** Level 5's: eight steps, at most three shown cells, one or two kinds open, and an old picture is three steps back. */
export const OLD = { steps: 8, kinds: 4, maxShown: 3, maxOpen: 2, age: 3 };

/** Every way of choosing `k` of `n` positions, in increasing order. */
function choose(n: number, k: number): number[][] {
  if (k === 0) return [[]];
  if (n < k) return [];
  return [...choose(n - 1, k - 1).map((c) => [...c, n - 1]), ...choose(n - 1, k)];
}

/**
 * How many steps back each step's window picture went into the drawer: 0 when it arrived on that step, and for the
 * starting picture the step's own number (as if it went in at a step 0).
 */
export function pictureAges(brief: HatchBrief, hatches: Hatches): number[] {
  let wrote = -1;
  return run(brief, hatches).trace.map((t, i) => {
    if (t.open) wrote = i;
    return i - wrote;
  });
}

/** Whether each step's window, under these hatches, shows an old picture (one kept three or more steps). */
export const oldCells = (brief: HatchBrief, hatches: Hatches): boolean[] =>
  pictureAges(brief, hatches).map((a) => a >= OLD.age);

/**
 * Level 5: which shown cells of the sign row hold an old picture, under the row's one answer. All false at level 4 and
 * on cells the row does not show.
 */
export function oldSign(brief: HatchBrief): boolean[] {
  const wanted = brief.wanted;
  if (!wanted || brief.level < 5) return brief.queue.map(() => false);
  const old = oldCells(brief, solutions(brief)[0]);
  return wanted.map((w, i) => w !== null && old[i]);
}

/**
 * The row search levels 4 and 5 share: the fewest shown cells (two up to `maxShown`, always including the last) that
 * leave exactly the hidden setting, skipping a row that a single cell already settles or that `keep` turns down. Null
 * when no row qualifies, or when the all-shut start or the all-open desk would meet it.
 */
function fairRow(
  base: HatchBrief,
  secret: Hatches,
  maxShown: number,
  rng: Rng,
  keep: (shown: readonly number[]) => boolean = () => true,
): HatchBrief | null {
  const kinds = controlCount(base);
  const outputs = run(base, secret).trace.map((t) => t.output);
  const rows = allSettings(kinds).map((h) => run(base, h).trace.map((t) => t.output));
  const last = base.queue.length - 1;
  for (let k = 2; k <= maxShown; k++) {
    const picks = rng.shuffle(choose(last, k - 1).map((c) => [...c, last]));
    for (const shown of picks) {
      const wanted = outputs.map((o, i) => (shown.includes(i) ? o : null));
      const meeting = rows.filter((r) => meetsRow(r, wanted)).length;
      if (meeting !== 1) continue;
      if (shown.some((i) => rows.filter((r) => r[i] === outputs[i]).length === 1)) continue;
      if (!keep(shown)) continue;
      const brief: HatchBrief = { ...base, target: outputs[last] as Token, wanted };
      if (
        passes(brief, base.preset) ||
        passes(
          brief,
          base.preset.map(() => true),
        )
      )
        return null;
      return brief;
    }
  }
  return null;
}

/** A picture brief's fixed parts: the hatches read in the order their pictures first arrive, all shut. */
function pictureBase(level: number, initialStored: Token, queue: readonly Token[]): HatchBrief {
  const kinds = queue.filter((t, i) => queue.indexOf(t) === i);
  return { level, initialStored, queue, target: initialStored, preset: kinds.map(() => false), kinds };
}

/** A hidden setting of `kinds` hatches with between one and `maxOpen` of them open. */
const secretFor = (kinds: number, maxOpen: number, rng: Rng): boolean[] =>
  rng.pick(
    allSettings(kinds).filter((h) => {
      const n = h.filter(Boolean).length;
      return n >= 1 && n <= maxOpen;
    }),
  );

/**
 * One level 4 brief, or null when this draw has no fair row. The drawer starts with a fifth picture; six arrivals use
 * all four kinds; the hidden setting opens one to three kinds; and the wanted row shows the fewest cells (two to four,
 * always including the last) that leave exactly that setting. A row that a single cell already settles, or that the
 * all-shut start or the all-open desk meets, is drawn again.
 */
export function pictureBrief(rng: Rng): HatchBrief | null {
  const pool = rng.shuffle([...TOKENS]);
  const drawn = pool.slice(0, PICTURE.kinds);
  const initialStored = pool[PICTURE.kinds];
  const queue = [...drawn, ...Array.from({ length: PICTURE.steps - PICTURE.kinds }, () => rng.pick(drawn))];
  const order = rng.shuffle(queue);
  // No picture arrives twice in a row: the second could never change the window, so that step says nothing.
  if (order.some((t, i) => i > 0 && order[i - 1] === t)) return null;
  const base = pictureBase(4, initialStored, order);
  return fairRow(base, secretFor(PICTURE.kinds, 3, rng), PICTURE.maxShown, rng);
}

/**
 * One level 5 brief, or null when this draw has no fair row: eight arrivals built one at a time, each a kind other
 * than the one before, using all four kinds; a hidden setting that opens one or two kinds; and the fewest shown cells
 * (two or three, always the last) with level 4's filters and at least one old picture among them.
 */
export function oldBrief(rng: Rng): HatchBrief | null {
  const pool = rng.shuffle([...TOKENS]);
  const drawn = pool.slice(0, OLD.kinds);
  const initialStored = pool[OLD.kinds];
  const queue: Token[] = [];
  for (let i = 0; i < OLD.steps; i++) queue.push(rng.pick(drawn.filter((t) => t !== queue[i - 1])));
  if (drawn.some((t) => !queue.includes(t))) return null;
  const base = pictureBase(5, initialStored, queue);
  const secret = secretFor(OLD.kinds, OLD.maxOpen, rng);
  const old = oldCells(base, secret);
  return fairRow(base, secret, OLD.maxShown, rng, (shown) => shown.some((i) => old[i]));
}

/** A round's briefs: at level 2 the same queue [X, Y] asked to end on Y and then on X; at level 3 two different repairs. */
export function hatchBriefs(level: number, rng: Rng): HatchBrief[] {
  if (level >= 4) {
    const draw = level >= 5 ? oldBrief : pictureBrief;
    const out: HatchBrief[] = [];
    while (out.length < 2) {
      const b = draw(rng);
      if (b && !out.some((o) => o.initialStored === b.initialStored)) out.push(b);
    }
    return out;
  }
  const kinds = rng.shuffle([...TOKENS]);
  if (level <= 2) {
    const [x, y] = kinds;
    const brief = { level: 2, initialStored: null, queue: [x, y], preset: [false, false] };
    return [
      { ...brief, target: y },
      { ...brief, target: x },
    ];
  }
  const [first, second] = rng.shuffle([...REPAIRS]);
  return [repairBrief(first, kinds, rng), repairBrief(second, rng.shuffle(kinds.slice(0, 3)), rng)];
}

/** Which repair a level 3 brief is. */
export const repairOf = (brief: HatchBrief): Repair =>
  brief.target === brief.initialStored ? 'held' : brief.target === brief.queue[0] ? 'first' : 'second';

// ——— Layout ———

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const centre = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

export const PANEL = 176;
export const CARD = 120;
export const ACTION = { w: 150, h: 108 };
export const BUTTON_R = 56;

export interface DeskLayout {
  /** Top to bottom in an upright view, left to right otherwise. */
  stacked: boolean;
  /** How much bigger than their drawn size the parts are (1 in landscape; up to 1.6 on a tall phone). */
  scale: number;
  cards: [Rect, Rect];
  tray: Rect;
  drawer: Rect;
  window: Rect;
  keep: Rect;
  show: Rect;
  done: Rect;
  undo: Rect;
}

const box = (cx: number, cy: number, w: number, h = w): Rect => ({ x: cx - w / 2, y: cy - h / 2, w, h });

/** Where everything sits. A tall view stacks the three panels rather than shrinking them. */
export function deskLayout(_level: number, v: Pick<View, 'w' | 'h'>): DeskLayout {
  const cx = v.w / 2;
  if (v.h > v.w) {
    // A tall phone has room to spare: the whole stack grows to fill it, up to 1.6 times.
    const k = Math.max(1, Math.min(1.6, (v.h - 48) / 930));
    const top = (v.h - 930 * k) / 2;
    const r = BUTTON_R * k;
    const side = Math.min(cx + 250 * k, v.w - r - 24);
    const y = (dy: number) => top + dy * k;
    return {
      stacked: true,
      scale: k,
      cards: [box(cx - 70 * k, y(60), CARD * k), box(cx + 70 * k, y(60), CARD * k)],
      tray: box(cx, y(228), PANEL * k),
      keep: box(cx, y(380), ACTION.w * k, ACTION.h * k),
      drawer: box(cx, y(532), PANEL * k),
      show: box(cx, y(684), ACTION.w * k, ACTION.h * k),
      window: box(cx, y(836), PANEL * k),
      undo: box(side, y(684), r * 2),
      done: box(side, y(836), r * 2),
    };
  }
  const cy = v.h / 2;
  return {
    stacked: false,
    scale: 1,
    cards: [box(cx - 437, cy - 94, CARD), box(cx - 437, cy + 36, CARD)],
    tray: box(cx - 232, cy - 94, PANEL),
    drawer: box(cx + 38, cy - 94, PANEL),
    window: box(cx + 308, cy - 94, PANEL),
    keep: box(cx - 97, cy + 96, ACTION.w, ACTION.h),
    show: box(cx + 173, cy + 96, ACTION.w, ACTION.h),
    undo: box(cx + 268, cy + 280, BUTTON_R * 2),
    done: box(cx + 408, cy + 280, BUTTON_R * 2),
  };
}

export const HATCH = 116;
export const STEP_CARD = 84;
export const TRACE = { w: 124, h: 48 };
export const HATCH_PANEL = 144;
export const HATCH_BUTTON_R = 54;
export const SIGN = 130;

export interface HatchLayout {
  /** Panels top to bottom beside the buttons in an upright view; left to right under the steps otherwise. */
  stacked: boolean;
  scale: number;
  /** The picture of the window with the wanted token in it. */
  sign: Rect;
  /** One per step, left to right: the arriving token, its hatch under it, and its two trace cells under that. */
  cards: Rect[];
  hatches: Rect[];
  /** The preset's trace (drawn at level 3 only), above hers. */
  presetTrace: Rect[];
  trace: Rect[];
  tray: Rect;
  drawer: Rect;
  window: Rect;
  step: Rect;
  slow: Rect;
  undo: Rect;
  check: Rect;
  /** How big the step rows (cards and trace cells) are drawn; `scale` when absent. Levels 4–5's six or eight steps stay narrower. */
  rowScale?: number;
  /** Levels 4–5: the picture over each kind's hatch. */
  kindCards?: Rect[];
}

export const KIND_CARD = 76;
const ROW = { gap: 118, cell: 104 };

/**
 * Where levels 4–5 sit: six or eight step columns (each arrival, the sign's cell for it and her trace cell under it), then the four
 * picture hatches, then the desk. An upright view stacks the panels beside the buttons and grows, keeping the top
 * left (the pause button and the pet) clear; nothing shrinks.
 */
export function pictureLayout(steps: number, kinds: number, v: Pick<View, 'w' | 'h'>): HatchLayout {
  const cx = v.w / 2;
  const col = (i: number, n: number, gap: number) => (i - (n - 1) / 2) * gap;
  const cell = { w: ROW.cell, h: 56 };
  if (v.h > v.w) {
    const k = Math.max(1, Math.min(1.27, (v.h - 240) / 936));
    const rk = Math.min(k, (v.w - 48) / ((steps - 1) * ROW.gap + ROW.cell));
    const top = Math.max(200, (v.h - 936 * k) / 2);
    const y = (dy: number) => top + dy * k;
    const row = (dy: number, w: number, h = w) =>
      Array.from({ length: steps }, (_, i) => box(cx + col(i, steps, ROW.gap) * rk, y(dy), w * rk, h * rk));
    const kindRow = (dy: number, w: number) =>
      Array.from({ length: kinds }, (_, i) => box(cx + col(i, kinds, 140) * k, y(dy), w * k));
    const r = HATCH_BUTTON_R * 2 * k;
    const px = cx - 80 * k;
    const bx = cx + 140 * k;
    const presetTrace = row(156, cell.w, cell.h);
    return {
      stacked: true,
      scale: k,
      rowScale: rk,
      sign: presetTrace[steps - 1],
      cards: row(60, STEP_CARD),
      presetTrace,
      trace: row(216, cell.w, cell.h),
      kindCards: kindRow(312, KIND_CARD),
      hatches: kindRow(416, HATCH),
      tray: box(px, y(560), HATCH_PANEL * k),
      drawer: box(px, y(712), HATCH_PANEL * k),
      window: box(px, y(864), HATCH_PANEL * k),
      step: box(bx, y(544), r),
      slow: box(bx, y(656), r),
      undo: box(bx, y(768), r),
      check: box(bx, y(880), r),
    };
  }
  const cy = v.h / 2;
  const x0 = cx - 40;
  // Level 5's eight columns: a slightly closer row, moved right only as far as keeping the home corner clear needs,
  // with the buttons lowered under it. Six columns sit exactly as before.
  const long = steps > PICTURE.steps;
  const gap = long ? 108 : 112;
  const rx = Math.max(x0, 140 + ((steps - 1) * gap + cell.w) / 2);
  const by = long ? 80 : 0;
  const row = (dy: number, w: number, h = w) =>
    Array.from({ length: steps }, (_, i) => box(rx + col(i, steps, gap), cy + dy, w, h));
  const kindRow = (dy: number, w: number) =>
    Array.from({ length: kinds }, (_, i) => box(x0 + col(i, kinds, 140), cy + dy, w));
  const r = HATCH_BUTTON_R * 2;
  const presetTrace = row(-226, cell.w, cell.h);
  return {
    stacked: false,
    scale: 1,
    rowScale: 1,
    sign: presetTrace[steps - 1],
    cards: row(-306, STEP_CARD),
    presetTrace,
    trace: row(-166, cell.w, cell.h),
    kindCards: kindRow(-92, KIND_CARD),
    hatches: kindRow(12, HATCH),
    tray: box(x0 - 160, cy + 200, HATCH_PANEL),
    drawer: box(x0, cy + 200, HATCH_PANEL),
    window: box(x0 + 160, cy + 200, HATCH_PANEL),
    step: box(cx + 380, cy - 150 + by, r),
    slow: box(cx + 380, cy - 34 + by, r),
    undo: box(cx + 380, cy + 82 + by, r),
    check: box(cx + 380, cy + 198 + by, r),
  };
}

/** The layout for a brief: levels 4–5's picture hatches, or one hatch per step. */
export const layoutFor = (brief: HatchBrief, v: Pick<View, 'w' | 'h'>): HatchLayout =>
  brief.kinds ? pictureLayout(brief.queue.length, brief.kinds.length, v) : hatchLayout(brief.queue.length, v);

/** Where levels 2–3 sit: `steps` columns over the desk. A tall view stacks the panels and grows; nothing shrinks. */
export function hatchLayout(steps: number, v: Pick<View, 'w' | 'h'>): HatchLayout {
  const cx = v.w / 2;
  const col = (i: number, gap: number) => (i - (steps - 1) / 2) * gap;
  if (v.h > v.w) {
    const k = Math.max(1, Math.min(1.44, (v.h - 48) / 936));
    const top = Math.max(24, (v.h - 936 * k) / 2 - 40);
    const y = (dy: number) => top + dy * k;
    const row = (dy: number, w: number, h = w) =>
      Array.from({ length: steps }, (_, i) => box(cx + col(i, 140) * k, y(dy), w * k, h * k));
    const r = HATCH_BUTTON_R * 2 * k;
    const px = cx - 80 * k;
    const bx = cx + 140 * k;
    return {
      stacked: true,
      scale: k,
      sign: box(cx + 60 * k, y(75), SIGN * k),
      cards: row(190, STEP_CARD),
      hatches: row(302, HATCH),
      presetTrace: row(388, TRACE.w, TRACE.h),
      trace: row(440, TRACE.w, TRACE.h),
      tray: box(px, y(560), HATCH_PANEL * k),
      drawer: box(px, y(712), HATCH_PANEL * k),
      window: box(px, y(864), HATCH_PANEL * k),
      step: box(bx, y(544), r),
      slow: box(bx, y(656), r),
      undo: box(bx, y(768), r),
      check: box(bx, y(880), r),
    };
  }
  const cy = v.h / 2;
  const row = (dy: number, w: number, h = w) =>
    Array.from({ length: steps }, (_, i) => box(cx - 60 + col(i, 150), cy + dy, w, h));
  const r = HATCH_BUTTON_R * 2;
  return {
    stacked: false,
    scale: 1,
    sign: box(cx + 380, cy - 290, SIGN),
    cards: row(-300, STEP_CARD),
    hatches: row(-188, HATCH),
    presetTrace: row(-96, TRACE.w, TRACE.h),
    trace: row(-44, TRACE.w, TRACE.h),
    tray: box(cx - 220, cy + 120, HATCH_PANEL),
    drawer: box(cx - 60, cy + 120, HATCH_PANEL),
    window: box(cx + 100, cy + 120, HATCH_PANEL),
    step: box(cx + 380, cy - 150, r),
    slow: box(cx + 380, cy - 34, r),
    undo: box(cx + 380, cy + 82, r),
    check: box(cx + 380, cy + 198, r),
  };
}
