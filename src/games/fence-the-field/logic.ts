import type { BandLevels } from '../../progress/difficulty';

/**
 * Fence the Field (docs/definitions/fence-the-field.md, the little field in fence-the-field-school.md): dots and boxes
 * against the pet, from a part-fenced start. Grown-ups play a field of nine plots, three by three (levels 1–4); school
 * plays a little field of six, three across and two down (levels 5–6). Level 7 (fence-the-field-count-the-runs.md) is the
 * grown-ups' middle game on the big field, after level 4 in their order. A position is a bit set of laid rails; who owns a
 * claimed plot is the scene's business, because what is still to win depends only on the rails.
 *
 * Rails are numbered in reading order, across rails first: across rail `r * cols + c` runs along the top of row `r`
 * (`r` 0–rows, `c` 0–cols−1), down rail `across + r * (cols + 1) + c` along the left of column `c`. On the big field
 * that is 0–11 across and 12–23 down; on the little field 0–8 across and 9–16 down.
 */

export const LEVELS: BandLevels = {
  school: { min: 5, max: 6 },
  grownup: { min: 1, max: 8, order: [1, 2, 3, 4, 7, 8] },
};

/**
 * Level 8 (fence-the-field-play-it-out.md) plays a whole game from an empty field. Above this many open rails nothing is
 * judged: the solver is too slow there for a phone. At or below it, every rail is judged as at levels 1–7.
 */
export const HORIZON = 15;

/** The random numbers the pet's whole-game rules draw (`ctx.rng` in play, a seeded `Rng` in tests). */
export interface Draw {
  next(): number;
  pick<T>(items: readonly T[]): T;
}

/** The pet's turn in a whole game: the rails it lays in order, and whether it slipped (took every plot of a leave-two). */
export interface PetTurn {
  rails: number[];
  slipped: boolean;
  /** The index in `rails` of the give a slip opens for her, said before it is laid; null when there is none. */
  slipGive: number | null;
}

export type FieldName = 'big' | 'little';

export interface Plan {
  level: number;
  name: string;
  /** Open rails at the start, inclusive. */
  open: [number, number];
  /** Which of the five level tests (and hint preferences) the level uses: 5 uses level 1's, 6 level 2's, 7 its own. */
  test: 1 | 2 | 3 | 4 | 5;
  field: FieldName;
  /** Level 8: a whole game from an empty field, with no pool, no target until the horizon and no step back. */
  whole?: true;
}

export const PLANS: readonly Plan[] = [
  { level: 1, name: 'Close it', open: [6, 9], test: 1, field: 'big' },
  { level: 2, name: "Don't hand it over", open: [8, 12], test: 2, field: 'big' },
  { level: 3, name: 'Smallest first', open: [8, 12], test: 3, field: 'big' },
  { level: 4, name: 'Leave two', open: [9, 12], test: 4, field: 'big' },
  { level: 5, name: 'Little field: close it', open: [5, 7], test: 1, field: 'little' },
  { level: 6, name: "Little field: don't hand it over", open: [8, 10], test: 2, field: 'little' },
  { level: 7, name: 'Count the runs', open: [12, 15], test: 5, field: 'big' },
  { level: 8, name: 'Play it out', open: [24, 24], test: 5, field: 'big', whole: true },
];
export const planFor = (level: number): Plan => PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

const DESCRIBE = [
  'Close it: claim the plots that are ready, then play out the field',
  "Don't hand it over: find the rail that makes no plot ready",
  'Smallest first: every rail gives something, so give the short run',
  'Leave two: take all but the last two plots of a run',
  'Little field: claim the plots that are ready, then play out six plots',
  'Little field: find the rail that makes no plot ready',
  'Count the runs: pick the safe rail that leaves the pet to open the long run',
  'Play it out: a whole game from an empty field; the pet sometimes forgets to leave two',
];
export const describeLevel = (level: number) => DESCRIBE[planFor(level).level - 1];

export type Kind = 'claim' | 'safe' | 'give' | 'leave-two';

/** A maximal set of plots with exactly two rails open, joined through open rails: a chain, or a ring with no end. */
export interface Run {
  plots: number[];
  loop: boolean;
}

export type HintKind = 'claim' | 'safe' | 'count' | 'run1' | 'run2' | 'run3' | 'loop' | 'give' | 'leave-two';
export interface Hint {
  rail: number;
  kind: HintKind;
}

export interface Step {
  rail: number;
  who: 'her' | 'pet';
}

export type Pools = Record<string, number[]>;

export interface Start {
  /** The pool class the position came from, so the next round takes another. */
  klass: number;
  mask: number;
  target: number;
}

const RUN_LINES: readonly HintKind[] = ['run1', 'run2', 'run3', 'loop'];

const PREFER: readonly (readonly Kind[])[] = [
  ['claim', 'safe', 'give', 'leave-two'],
  ['safe', 'claim', 'give', 'leave-two'],
  ['give', 'claim', 'safe', 'leave-two'],
  ['leave-two', 'claim', 'safe', 'give'],
  ['safe', 'claim', 'give', 'leave-two'],
];

/**
 * The rules on a field of `cols × rows` plots: geometry, solver (its memo is this field's own), kinds, runs, hints, the
 * pet, symmetries and the level tests. The rules are the same on every field; only the counts change.
 */
function makeField(cols: number, rows: number) {
  // ---- the field ----

  const ACROSS = (rows + 1) * cols;
  const RAILS = ACROSS + rows * (cols + 1);
  const PLOTS = cols * rows;
  const FULL = (1 << RAILS) - 1;

  /** A plot's four rails: top, bottom, left, right. */
  const PLOT_RAILS: readonly (readonly number[])[] = Array.from({ length: PLOTS }, (_, p) => {
    const r = Math.floor(p / cols),
      c = p % cols;
    return [r * cols + c, (r + 1) * cols + c, ACROSS + r * (cols + 1) + c, ACROSS + r * (cols + 1) + c + 1];
  });

  /** The one or two plots a rail borders. */
  const RAIL_PLOTS: readonly (readonly number[])[] = Array.from({ length: RAILS }, (_, e) =>
    PLOT_RAILS.flatMap((rails, p) => (rails.includes(e) ? [p] : [])),
  );

  /** A rail's two posts on the (cols + 1) × (rows + 1) post grid, as [x, y] pairs. */
  function railPosts(e: number): [[number, number], [number, number]] {
    if (e < ACROSS) {
      const r = Math.floor(e / cols),
        c = e % cols;
      return [
        [c, r],
        [c + 1, r],
      ];
    }
    const r = Math.floor((e - ACROSS) / (cols + 1)),
      c = (e - ACROSS) % (cols + 1);
    return [
      [c, r],
      [c, r + 1],
    ];
  }

  const laid = (mask: number, e: number) => (mask & (1 << e)) !== 0;

  function openRails(mask: number): number[] {
    const out: number[] = [];
    for (let e = 0; e < RAILS; e++) if (!laid(mask, e)) out.push(e);
    return out;
  }

  function countOpen(mask: number): number {
    let n = 0;
    for (let e = 0; e < RAILS; e++) if (!laid(mask, e)) n++;
    return n;
  }

  /** How many of a plot's rails are still open. */
  function plotOpen(mask: number, p: number): number {
    let n = 0;
    for (const e of PLOT_RAILS[p]) if (!laid(mask, e)) n++;
    return n;
  }

  /** Plots not yet fenced all round. */
  function openPlots(mask: number): number {
    let n = 0;
    for (let p = 0; p < PLOTS; p++) if (plotOpen(mask, p) > 0) n++;
    return n;
  }

  /** A plot with three rails laid. */
  const ready = (mask: number, p: number) => plotOpen(mask, p) === 1;
  const readyPlots = (mask: number): number[] => [...Array(PLOTS).keys()].filter((p) => ready(mask, p));

  /** The plots laying open rail `e` fences all round. */
  const completes = (mask: number, e: number): number[] => RAIL_PLOTS[e].filter((p) => ready(mask, p));

  // ---- the solver ----

  const memo = new Map<number, number>();

  /** Forget solved positions (the pool script solves many unrelated ones). */
  const clearSolver = () => memo.clear();

  /**
   * The net number of the still-open plots the player to move gains with best play on both sides. A start position has at
   * most 15 open rails (level 7), so the search below it visits at most 2¹⁵ positions.
   */
  function value(mask: number): number {
    if (mask === FULL) return 0;
    const known = memo.get(mask);
    if (known !== undefined) return known;
    let best = -Infinity;
    for (let e = 0; e < RAILS; e++) {
      if (laid(mask, e)) continue;
      const k = completes(mask, e).length;
      const after = value(mask | (1 << e));
      const v = k > 0 ? k + after : -after;
      if (v > best) best = v;
    }
    memo.set(mask, best);
    return best;
  }

  /** How many of the still-open plots the player to move gets with best play: her target, from a start. */
  const best = (mask: number): number => (openPlots(mask) + value(mask)) / 2;

  /** How many of the still-open plots the mover ends with after laying `e` and best play from there. */
  function gain(mask: number, e: number): number {
    const k = completes(mask, e).length;
    const after = mask | (1 << e);
    return k > 0 ? k + best(after) : openPlots(after) - best(after);
  }

  /** Plots of target that laying `e` costs the mover; 0 for a sound rail. */
  const drop = (mask: number, e: number): number => best(mask) - gain(mask, e);
  const sound = (mask: number, e: number): boolean => drop(mask, e) === 0;
  const soundRails = (mask: number): number[] => openRails(mask).filter((e) => sound(mask, e));

  // ---- kinds of rail and runs ----

  /** Two neighbouring ready plots whose one open rail is the rail between them. */
  function pairLeft(mask: number): boolean {
    for (let e = 0; e < RAILS; e++)
      if (!laid(mask, e) && RAIL_PLOTS[e].length === 2 && RAIL_PLOTS[e].every((p) => ready(mask, p)))
        return true;
    return false;
  }

  function kindOf(mask: number, e: number): Kind {
    if (completes(mask, e).length) return 'claim';
    const after = mask | (1 << e);
    const made = RAIL_PLOTS[e].filter((p) => ready(after, p));
    if (!made.length) return 'safe';
    // A give laid while a claim was there to take, leaving two ready plots that share their last rail.
    if (readyPlots(mask).length && pairLeft(after) && !pairLeft(mask)) return 'leave-two';
    return 'give';
  }

  function runs(mask: number): Run[] {
    const two = (p: number) => plotOpen(mask, p) === 2;
    const seen = new Set<number>();
    const out: Run[] = [];
    const next = (p: number) =>
      PLOT_RAILS[p]
        .filter((e) => !laid(mask, e))
        .flatMap((e) => RAIL_PLOTS[e].filter((q) => q !== p && two(q)));
    for (let p = 0; p < PLOTS; p++) {
      if (!two(p) || seen.has(p)) continue;
      const plots: number[] = [];
      const todo = [p];
      seen.add(p);
      while (todo.length) {
        const q = todo.pop()!;
        plots.push(q);
        for (const n of next(q))
          if (!seen.has(n)) {
            seen.add(n);
            todo.push(n);
          }
      }
      plots.sort((a, b) => a - b);
      out.push({ plots, loop: plots.length >= 4 && plots.every((q) => next(q).length === 2) });
    }
    return out;
  }

  /** The run a give opens: the one holding a plot that `e` makes ready. */
  function runOf(mask: number, e: number): Run | null {
    const hit = RAIL_PLOTS[e].filter((p) => plotOpen(mask, p) === 2);
    if (!hit.length) return null;
    return runs(mask).find((r) => r.plots.includes(hit[0])) ?? null;
  }

  const shortest = (mask: number): number => Math.min(...runs(mask).map((r) => r.plots.length));

  /** A run of three or more plots, or any loop, is open: giving it away decides who keeps control. */
  const longRunOpen = (mask: number): boolean => runs(mask).some((r) => r.loop || r.plots.length >= 3);

  /**
   * Whether every sequence of sound rails from `mask` (`hers` to move) reaches a first give laid by `by` while a long run
   * is open (level 7's points 4 and 5). Before the first give every sound rail is safe, since no plot is ready.
   */
  function firstGive(mask: number, hers: boolean, by: Step['who']): boolean {
    const seen = new Map<number, boolean>();
    const walk = (m: number, h: boolean): boolean => {
      const key = m * 2 + (h ? 1 : 0);
      const known = seen.get(key);
      if (known !== undefined) return known;
      const rails = m === FULL ? [] : soundRails(m);
      const ok =
        rails.length > 0 &&
        rails.every((e) => {
          const kind = kindOf(m, e);
          if (kind === 'safe') return walk(m | (1 << e), !h);
          return kind === 'give' && (h ? 'her' : 'pet') === by && longRunOpen(m);
        });
      seen.set(key, ok);
      return ok;
    };
    return walk(mask, hers);
  }

  /** Her safe rail `e` leaves the pet to open the first long run, whatever sound play follows (level 7's point 4). */
  const winsControl = (mask: number, e: number): boolean =>
    kindOf(mask, e) === 'safe' && firstGive(mask | (1 << e), false, 'pet');

  /** A give into a shortest run; a run of two only by its middle rail when `middle` is asked. */
  function shortGive(mask: number, e: number, middle = false): boolean {
    if (kindOf(mask, e) !== 'give') return false;
    const run = runOf(mask, e);
    if (!run || run.plots.length !== shortest(mask)) return false;
    if (middle && run.plots.length === 2 && !run.loop)
      return RAIL_PLOTS[e].every((p) => run.plots.includes(p)) && RAIL_PLOTS[e].length === 2;
    return true;
  }

  // ---- hints ----

  /** What a hinted rail is called, so its line is true of the position. */
  function hintKind(mask: number, e: number): HintKind {
    const kind = kindOf(mask, e);
    // A claim on a turn that only a leave-two finishes well says the plan, not just "close this plot".
    if (kind === 'claim' && turnEndsOnLeaveTwo(mask)) return 'leave-two';
    if (kind !== 'give') return kind;
    // "Every rail gives something" is only said when it is so.
    const allGive = openRails(mask).every((x) => kindOf(mask, x) === 'give');
    const run = runOf(mask, e);
    if (!run || !shortGive(mask, e, true)) return 'give';
    if (run.plots.length === 2 && !run.loop) return 'run2';
    if (!allGive) return 'give';
    if (run.loop) return 'loop';
    if (run.plots.length === 1) return 'run1';
    if (run.plots.length === 3) return 'run3';
    return 'give';
  }

  /** One sound rail to glow, preferring the level's kind; among gives, the shortest run by its middle. Always sound. */
  function hint(mask: number, level: number): Hint {
    const rails = soundRails(mask);
    const order = PREFER[planFor(level).test - 1];
    const rank = (e: number) => {
      const kind = kindOf(mask, e);
      let r = order.indexOf(kind) * 100;
      if (kind === 'give') r += (shortGive(mask, e, true) ? 0 : 50) + (runOf(mask, e)?.plots.length ?? 9);
      if (counting && kind === 'safe' && !winsControl(mask, e)) r += 50;
      return r;
    };
    const counting = planFor(level).test === 5;
    const rail = rails.reduce((a, b) => (rank(b) < rank(a) ? b : a));
    // Level 7 only: when some safe rail here loses control, the glowing one that wins it says why.
    if (
      counting &&
      winsControl(mask, rail) &&
      openRails(mask).some((e) => kindOf(mask, e) === 'safe' && !sound(mask, e))
    )
      return { rail, kind: 'count' };
    const kind = hintKind(mask, rail);
    // The little field teaches only claims and safe rails (fence-the-field-school.md): a give its play-outs reach is one
    // every rail equals, so it is said plainly, never as a run, a loop or the middle rail of two.
    if (planFor(level).field === 'little' && RUN_LINES.includes(kind)) return { rail, kind: 'give' };
    return { rail, kind };
  }

  // ---- the pet ----

  /** The mover's choices: its sound rails, only the claims when a claim is sound. The pet plays from these. */
  function petChoices(mask: number): number[] {
    const rails = soundRails(mask);
    const claims = rails.filter((e) => completes(mask, e).length);
    return claims.length ? claims : rails;
  }

  /**
   * What *show me why* plays after her rail `e`: best play on both sides, rail by rail, until the pet has taken a plot and
   * it is her turn again (or the last rail). When `e` claimed a plot the turn is still hers, so her own play comes first:
   * taking a whole run shows the run she must open next and what the pet does with it. When the pet's first answer takes
   * nothing (it leaves two, or lays a quiet rail), play goes on to where the cost shows. `handed` counts the pet's plots.
   */
  function petReply(mask: number, e: number): { steps: Step[]; handed: number } {
    const steps: Step[] = [];
    let handed = 0;
    let m = mask | (1 << e);
    let who: Step['who'] = completes(mask, e).length ? 'her' : 'pet';
    while (m !== FULL && !(who === 'her' && handed > 0)) {
      const rail = petChoices(m)[0];
      const k = completes(m, rail).length;
      steps.push({ rail, who });
      if (who === 'pet') handed += k;
      m |= 1 << rail;
      if (!k) who = who === 'her' ? 'pet' : 'her';
    }
    return { steps, handed };
  }

  /**
   * Level 7's replay of an unsound safe rail: whether the first give in it (her rail, then `petReply`'s steps) is hers,
   * laid with a long run open, so the pet can say the safe rails ran out on her turn.
   */
  function ranOut(mask: number, e: number): boolean {
    if (kindOf(mask, e) !== 'safe') return false;
    let m = mask | (1 << e);
    for (const step of petReply(mask, e).steps) {
      const kind = kindOf(m, step.rail);
      if (kind !== 'safe') return kind === 'give' && step.who === 'her' && longRunOpen(m);
      m |= 1 << step.rail;
    }
    return false;
  }

  // ---- a whole game (level 8) ----

  /** The open rail of a ready plot: the rail that claims it. */
  const claimRails = (mask: number): number[] => openRails(mask).filter((e) => completes(mask, e).length > 0);

  /**
   * The pet's rail above the horizon, without the solver: a claim when a plot is ready, else a random safe rail, else (the
   * probe never saw it) a give into the shortest run.
   */
  function petOpening(mask: number, rng: Draw): number {
    const claims = claimRails(mask);
    if (claims.length) return rng.pick(claims);
    const rails = openRails(mask);
    const safe = rails.filter((e) => kindOf(mask, e) === 'safe');
    if (safe.length) return rng.pick(safe);
    const short = rails.filter((e) => shortGive(mask, e));
    return rng.pick(short.length ? short : rails);
  }

  /** Help above the horizon: a claim, else a random safe rail, each line literally true of its rail. */
  function openingHint(mask: number, rng: Draw): Hint {
    const claims = claimRails(mask);
    if (claims.length) return { rail: rng.pick(claims), kind: 'claim' };
    const rails = openRails(mask);
    const safe = rails.filter((e) => kindOf(mask, e) === 'safe');
    if (safe.length) return { rail: rng.pick(safe), kind: 'safe' };
    const short = rails.filter((e) => shortGive(mask, e));
    return { rail: rng.pick(short.length ? short : rails), kind: 'give' };
  }

  /** Lay every claim there is, again and again, until no plot is ready: a slip's first part. */
  function takeAll(mask: number): number[] {
    const out: number[] = [];
    let m = mask;
    for (let claims = claimRails(m); claims.length; claims = claimRails(m)) {
      out.push(claims[0]);
      m |= 1 << claims[0];
    }
    return out;
  }

  /**
   * The pet's whole turn in a level-8 game, from `mask` with the pet to move: above the horizon `petOpening`, at or below
   * it `petChoices`, except the slip. Once a turn, where a plot is ready and every sound way to play the turn ends on a
   * leave-two, the pet slips with chance ½: it takes every ready plot, then lays its best rail from what is left.
   */
  function petTurn(mask: number, rng: Draw): PetTurn {
    const rails: number[] = [];
    let m = mask;
    let rolled = false;
    for (;;) {
      if (countOpen(m) <= HORIZON && !rolled && readyPlots(m).length && turnEndsOnLeaveTwo(m)) {
        rolled = true;
        if (rng.next() < 0.5) {
          for (const e of takeAll(m)) {
            rails.push(e);
            m |= 1 << e;
          }
          if (m === FULL) return { rails, slipped: true, slipGive: null };
          const e = rng.pick(petChoices(m));
          rails.push(e);
          return { rails, slipped: true, slipGive: kindOf(m, e) === 'give' ? rails.length - 1 : null };
        }
      }
      const e = countOpen(m) > HORIZON ? petOpening(m, rng) : rng.pick(petChoices(m));
      rails.push(e);
      const k = completes(m, e).length;
      m |= 1 << e;
      if (m === FULL || !k) return { rails, slipped: false, slipGive: null };
    }
  }

  // ---- symmetry ----

  function railBetween(a: [number, number], b: [number, number]): number {
    const [x, y] = [Math.min(a[0], b[0]), Math.min(a[1], b[1])];
    return a[1] === b[1] ? y * cols + x : ACROSS + y * (cols + 1) + x;
  }

  /**
   * The field's symmetries, each as where every rail goes: the square's eight on a square field, the rectangle's four
   * (identity, the two flips, the half turn) otherwise.
   */
  const SYMMETRIES: readonly (readonly number[])[] = (() => {
    const maps: ((p: [number, number]) => [number, number])[] = [];
    if (cols === rows)
      for (let turn = 0; turn < 4; turn++)
        for (const flip of [false, true])
          maps.push(([x, y]) => {
            let p: [number, number] = flip ? [cols - x, y] : [x, y];
            for (let i = 0; i < turn; i++) p = [cols - p[1], p[0]];
            return p;
          });
    else
      for (const [fx, fy] of [
        [false, false],
        [true, false],
        [false, true],
        [true, true],
      ])
        maps.push(([x, y]) => [fx ? cols - x : x, fy ? rows - y : y]);
    return maps.map((f) =>
      Array.from({ length: RAILS }, (_, e) => {
        const [a, b] = railPosts(e);
        return railBetween(f(a), f(b));
      }),
    );
  })();

  function transform(mask: number, s: number): number {
    const map = SYMMETRIES[s];
    let out = 0;
    for (let e = 0; e < RAILS; e++) if (laid(mask, e)) out |= 1 << map[e];
    return out;
  }

  /** The smallest of a position's images: its symmetry class. */
  const canonical = (mask: number): number => Math.min(...SYMMETRIES.map((_, s) => transform(mask, s)));

  // ---- each level's test of a start position ----

  /**
   * Whether sound play from `start` (her to move, any sound rail for either side) reaches a turn of hers that `needs` a
   * skill: some rail is unsound, and every sound rail is of the kind `only` names.
   */
  function reaches(start: number, only: (mask: number, e: number) => boolean): boolean {
    const seen = new Set<number>();
    const walk = (mask: number, hers: boolean): boolean => {
      if (mask === FULL) return false;
      const key = mask * 2 + (hers ? 1 : 0);
      if (seen.has(key)) return false;
      seen.add(key);
      const rails = soundRails(mask);
      if (hers && rails.length < countOpen(mask) && rails.every((e) => only(mask, e))) return true;
      return rails.some((e) => walk(mask | (1 << e), completes(mask, e).length ? hers : !hers));
    };
    return walk(start, true);
  }

  const needsLeaveTwo = (start: number) => reaches(start, (m, e) => kindOf(m, e) === 'leave-two');
  const needsShortest = (start: number) => reaches(start, (m, e) => shortGive(m, e));

  /** Every way to play this turn with sound rails ends on a leave-two (level 4's test, and the plan its hint says). */
  function turnEndsOnLeaveTwo(mask: number): boolean {
    if (mask === FULL) return false;
    return soundRails(mask).every((e) =>
      completes(mask, e).length ? turnEndsOnLeaveTwo(mask | (1 << e)) : kindOf(mask, e) === 'leave-two',
    );
  }

  /** Whether `mask` is a start position of `level`, by the definition's table and its two play-out filters. */
  function fits(level: number, mask: number): boolean {
    const plan = planFor(level);
    const open = countOpen(mask);
    if (open < plan.open[0] || open > plan.open[1]) return false;
    if (openPlots(mask) !== PLOTS) return false;
    const rails = openRails(mask);
    const kinds = rails.map((e) => kindOf(mask, e));
    const good = rails.map((e) => sound(mask, e));
    const anyReady = readyPlots(mask).length > 0;
    switch (plan.test) {
      case 1:
        return (
          anyReady &&
          good.includes(false) &&
          rails.every((_, i) => !good[i] || kinds[i] === 'claim') &&
          !needsLeaveTwo(mask) &&
          !needsShortest(mask)
        );
      case 2:
        return (
          !anyReady &&
          kinds.includes('safe') &&
          rails.every((_, i) => !good[i] || kinds[i] === 'safe') &&
          rails.some((_, i) => !good[i] && kinds[i] === 'give') &&
          !needsLeaveTwo(mask) &&
          !needsShortest(mask)
        );
      case 3: {
        if (anyReady || kinds.includes('safe')) return false;
        if ([...Array(PLOTS).keys()].some((p) => plotOpen(mask, p) !== 2)) return false;
        const all = runs(mask);
        const min = shortest(mask);
        if (all.length < 2 || all.every((r) => r.plots.length === min)) return false;
        return (
          rails.some((e, i) => good[i] && shortGive(mask, e, true)) &&
          rails.some((e, i) => !good[i] && (runOf(mask, e)?.plots.length ?? 0) > min) &&
          !needsLeaveTwo(mask)
        );
      }
      case 4: {
        // The pet has just given a chain of three or more: the ready plots and the two-rail plots joined to them.
        const given = readyPlots(mask);
        if (!given.length) return false;
        const chain = new Set<number>(given);
        for (const p of given)
          for (const e of PLOT_RAILS[p])
            if (!laid(mask, e))
              for (const q of RAIL_PLOTS[e]) {
                const run = plotOpen(mask, q) === 2 ? runs(mask).find((r) => r.plots.includes(q)) : null;
                if (run?.loop) return false;
                run?.plots.forEach((x) => chain.add(x));
              }
        if (chain.size < 3) return false;
        // One chain only: every ready plot reaches every other through it.
        if (given.length > 2) return false;
        return turnEndsOnLeaveTwo(mask);
      }
      case 5: {
        // Count the runs: a quiet middle game where some safe rails win control and some lose it.
        if (anyReady) return false;
        const safe = rails.filter((_, i) => kinds[i] === 'safe');
        const won = safe.filter((e) => sound(mask, e));
        const lost = safe.filter((e) => !sound(mask, e));
        return (
          safe.length >= 2 &&
          won.length > 0 &&
          lost.length > 0 &&
          rails.every((_, i) => !good[i] || kinds[i] === 'safe') &&
          rails.some((_, i) => !good[i] && kinds[i] === 'give') &&
          won.every((e) => firstGive(mask | (1 << e), false, 'pet')) &&
          lost.every((e) => firstGive(mask | (1 << e), false, 'her'))
        );
      }
    }
  }

  // ---- a round's start ----

  /** One pool position under a random symmetry, never the previous round's class when the pool has another. */
  function pickStart(
    pool: readonly number[],
    rng: { int(min: number, max: number): number },
    last?: number,
  ): Start {
    const choices = pool.length > 1 ? pool.filter((m) => m !== last) : pool;
    const klass = choices[rng.int(0, choices.length - 1)];
    const mask = transform(klass, rng.int(0, SYMMETRIES.length - 1));
    return { klass, mask, target: best(mask) };
  }

  return {
    cols,
    rows,
    RAILS,
    PLOTS,
    FULL,
    PLOT_RAILS,
    RAIL_PLOTS,
    railPosts,
    openRails,
    countOpen,
    plotOpen,
    openPlots,
    ready,
    readyPlots,
    completes,
    clearSolver,
    value,
    best,
    gain,
    drop,
    sound,
    soundRails,
    kindOf,
    runs,
    runOf,
    shortGive,
    hintKind,
    hint,
    petChoices,
    petReply,
    longRunOpen,
    firstGive,
    winsControl,
    ranOut,
    SYMMETRIES,
    transform,
    canonical,
    turnEndsOnLeaveTwo,
    fits,
    pickStart,
    claimRails,
    petOpening,
    openingHint,
    takeAll,
    petTurn,
  };
}

export type Field = ReturnType<typeof makeField>;

/** The grown-ups' field of nine plots, three by three, and school's little field of six, three across and two down. */
export const BIG = makeField(3, 3);
export const LITTLE = makeField(3, 2);
export const FIELDS: Record<FieldName, Field> = { big: BIG, little: LITTLE };
export const fieldFor = (level: number): Field => FIELDS[planFor(level).field];

// The big field's rules by name, as levels 1–4 and their tests and pool script have always used them.
export const {
  RAILS,
  PLOTS,
  FULL,
  PLOT_RAILS,
  RAIL_PLOTS,
  railPosts,
  openRails,
  countOpen,
  plotOpen,
  openPlots,
  ready,
  readyPlots,
  completes,
  clearSolver,
  value,
  best,
  gain,
  drop,
  sound,
  soundRails,
  kindOf,
  runs,
  runOf,
  shortGive,
  hintKind,
  hint,
  petChoices,
  petReply,
  longRunOpen,
  firstGive,
  winsControl,
  ranOut,
  SYMMETRIES,
  transform,
  canonical,
  turnEndsOnLeaveTwo,
  fits,
  pickStart,
  petOpening,
  openingHint,
  takeAll,
  petTurn,
} = BIG;

// ---- misses ----

/** One miss per distinct unsound rail at a given position; laying it again is free. */
export class Misses {
  private readonly seen = new Set<string>();
  /** True when this rail at this position has not been counted before. */
  count(mask: number, e: number): boolean {
    const key = `${mask}:${e}`;
    if (this.seen.has(key)) return false;
    this.seen.add(key);
    return true;
  }
}
