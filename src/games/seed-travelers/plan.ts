import type { View } from '../../engine/view';
import { ALL_UNITS, travels, type Carrier, type MeadowUnit, type Pt, type Unit } from './logic';

/**
 * Seed Travelers level 6, *Two patches, several plans* (docs/definitions/seed-travelers-6.md): two frozen maps of two stops
 * and two patches. She plans each asked-for seed's trail place by place, then Go runs every planned seed leg by leg; a seed
 * crosses a path only when one of its helpers carries it (level 5's table, `travels`). Any plan that works wins.
 */

export type MapStop = 'stump' | 'bank';
export type MapPatch = 'garden' | 'island';
/** A place on the map: the hill the seeds start on, a stop or a patch. */
export type MapNode = 'hill' | MapStop | MapPatch;
export type Board = 'A' | 'B';

export const STOPS: readonly MapStop[] = ['stump', 'bank'];
export const PATCHES: readonly MapPatch[] = ['garden', 'island'];
/** The places she can tap, in reading order. */
export const PLACES: readonly (MapStop | MapPatch)[] = ['stump', 'bank', 'garden', 'island'];
export const isPatch = (n: MapNode): n is MapPatch => n === 'garden' || n === 'island';

/** A one-way path and the helpers that work along it. */
export interface MapPath {
  from: MapNode;
  to: MapStop | MapPatch;
  helpers: readonly Carrier[];
}

const path = (from: MapNode, to: MapStop | MapPatch, ...helpers: Carrier[]): MapPath => ({
  from,
  to,
  helpers,
});

/** The two authored boards: the same six paths, different helpers (the definition's table, in its order). */
export const MAPS: Record<Board, readonly MapPath[]> = {
  A: [
    path('hill', 'stump', 'breeze', 'fur'),
    path('hill', 'bank', 'fur', 'stream'),
    path('stump', 'bank', 'breeze'),
    path('stump', 'garden', 'breeze', 'fur'),
    path('bank', 'garden', 'breeze', 'fur'),
    path('bank', 'island', 'stream'),
  ],
  B: [
    path('hill', 'stump', 'fur'),
    path('hill', 'bank', 'breeze', 'stream'),
    path('stump', 'bank', 'fur'),
    path('stump', 'garden', 'fur'),
    path('bank', 'garden', 'breeze', 'fur'),
    path('bank', 'island', 'stream'),
  ],
};

export function pathBetween(board: Board, from: MapNode, to: MapNode): MapPath | undefined {
  return MAPS[board].find((p) => p.from === from && p.to === to);
}

/** Whether a seed crosses a path: some helper on it carries that seed. */
export const crosses = (p: MapPath, u: Unit): boolean => p.helpers.some((h) => travels(u, h));

/** Every complete route from the hill (the places after it, ending at a patch): shortest first, then in `MAPS` order. */
export function completeRoutes(board: Board): MapNode[][] {
  const out: MapNode[][] = [];
  const walk = (at: MapNode, route: MapNode[]) => {
    for (const p of MAPS[board]) {
      if (p.from !== at) continue;
      const next = [...route, p.to];
      if (isPatch(p.to)) out.push(next);
      else walk(p.to, next);
    }
  };
  walk('hill', []);
  return out.sort((a, b) => a.length - b.length);
}

/** The legs of a route, from the hill. */
export function legs(board: Board, route: readonly MapNode[]): MapPath[] {
  const out: MapPath[] = [];
  let at: MapNode = 'hill';
  for (const n of route) {
    const p = pathBetween(board, at, n);
    if (!p) break;
    out.push(p);
    at = n;
  }
  return out;
}

/** Whether a complete route takes the seed all the way to its end. */
export const works = (board: Board, u: Unit, route: readonly MapNode[]): boolean =>
  route.length > 0 && isPatch(route[route.length - 1]) && legs(board, route).every((p) => crosses(p, u));

/** The routes that take a seed to a patch, in enumeration order. */
export function workingRoutes(board: Board, u: Unit, patch: MapPatch): MapNode[][] {
  return completeRoutes(board).filter((r) => r[r.length - 1] === patch && works(board, u, r));
}

/** One seed's run: each leg tried, and where it ended. */
export interface SeedRun {
  unit: Unit;
  legs: { from: MapNode; to: MapNode; helpers: readonly Carrier[]; crossed: boolean }[];
  end: MapNode;
  /** `delivered`: an asked-for seed in its patch. `other`: in a patch that did not ask for it. `stayed`: a path had no helper for it. `short`: the trail ended at a stop. */
  result: 'delivered' | 'other' | 'stayed' | 'short';
}

export type PlanTarget = { unit: Unit } | { place: MapStop | MapPatch; undo: boolean } | { go: true };

export type PlaceOutcome =
  | { kind: 'none' }
  | { kind: 'add'; place: MapNode }
  | { kind: 'undo'; place: MapNode }
  | { kind: 'not-joined'; joined: MapNode[] };

const same = (a: readonly MapNode[], b: readonly MapNode[]) =>
  a.length === b.length && a.every((n, i) => n === b[i]);
const startsWith = (r: readonly MapNode[], prefix: readonly MapNode[]) =>
  prefix.length <= r.length && prefix.every((n, i) => r[i] === n);

export class PlanState {
  readonly place = {} as Record<Unit, MapNode>;
  readonly route = {} as Record<Unit, MapNode[]>;
  readonly delivered = new Set<Unit>();
  selected: Unit | null = null;
  /** The run being shown; every action but Restart and help waits for `land()`. */
  run: SeedRun[] | null = null;
  /** Runs in a row that delivered no new asked-for seed (two start the free glow). */
  dryRuns = 0;
  runs = 0;
  hints = 0;
  /** The asked-for seeds a requested hint has been counted for. */
  readonly hinted = new Set<Unit>();
  glow = false;

  constructor(
    readonly board: Board,
    readonly garden: MeadowUnit,
    readonly order: readonly Unit[] = ALL_UNITS,
  ) {
    for (const u of order) {
      this.place[u] = 'hill';
      this.route[u] = [];
    }
  }

  /** The asked-for seed for each patch: the garden's, then the corky seed for the island. */
  get asked(): { unit: Unit; patch: MapPatch }[] {
    return [
      { unit: this.garden, patch: 'garden' },
      { unit: 'corky', patch: 'island' },
    ];
  }

  patchFor(u: Unit): MapPatch | null {
    return this.asked.find((a) => a.unit === u)?.patch ?? null;
  }

  get done() {
    return this.asked.every((a) => this.delivered.has(a.unit));
  }

  get running() {
    return this.run !== null;
  }

  /** The places a seed's trail can go next (none once it ends at a patch). */
  joined(u: Unit): MapNode[] {
    const r = this.route[u];
    const last: MapNode = r.length ? r[r.length - 1] : 'hill';
    if (isPatch(last)) return [];
    return MAPS[this.board].filter((p) => p.from === last).map((p) => p.to);
  }

  /** Select a seed for planning (the selected one again deselects it); a delivered seed does not lift. */
  tapSeed(u: Unit): boolean {
    if (this.running || this.done || this.delivered.has(u) || !(u in this.place)) return false;
    this.selected = this.selected === u ? null : u;
    return true;
  }

  /** Add a joined place to the selected seed's trail, or take its last place off; anything else changes nothing. */
  tapPlace(n: MapStop | MapPatch): PlaceOutcome {
    const u = this.selected;
    if (this.running || this.done || !u) return { kind: 'none' };
    const r = this.route[u];
    if (r.length && r[r.length - 1] === n) {
      r.pop();
      return { kind: 'undo', place: n };
    }
    const joined = this.joined(u);
    if (!joined.includes(n)) return { kind: 'not-joined', joined };
    r.push(n);
    return { kind: 'add', place: n };
  }

  /** Whether Go does anything: a seed on the hill has a trail. */
  get canGo() {
    return (
      !this.running && !this.done && this.order.some((u) => this.place[u] === 'hill' && this.route[u].length)
    );
  }

  /** Run every planned seed on the hill, in hill order, leg by leg. The scene shows it, then calls `land()`. */
  go(): SeedRun[] | null {
    if (!this.canGo) return null;
    const runs: SeedRun[] = [];
    for (const u of this.order) {
      if (this.place[u] !== 'hill' || !this.route[u].length) continue;
      const out: SeedRun['legs'] = [];
      let at: MapNode = 'hill';
      let stopped = false;
      for (const p of legs(this.board, this.route[u])) {
        const crossed = crosses(p, u);
        out.push({ from: p.from, to: p.to, helpers: p.helpers, crossed });
        if (!crossed) {
          stopped = true;
          break;
        }
        at = p.to;
      }
      const result: SeedRun['result'] = stopped
        ? 'stayed'
        : isPatch(at)
          ? this.patchFor(u) === at
            ? 'delivered'
            : 'other'
          : 'short';
      runs.push({ unit: u, legs: out, end: at, result });
    }
    this.selected = null;
    this.run = runs;
    this.runs++;
    return runs;
  }

  /** The run's animation has ended: asked-for seeds in their patch stay; every other seed hops back to the hill. */
  land(): SeedRun[] | null {
    const runs = this.run;
    if (!runs) return null;
    this.run = null;
    let fresh = false;
    for (const r of runs) {
      if (r.result === 'delivered') {
        this.place[r.unit] = r.end;
        if (!this.delivered.has(r.unit)) fresh = true;
        this.delivered.add(r.unit);
      } else this.place[r.unit] = 'hill';
    }
    if (fresh) {
      this.dryRuns = 0;
      this.glow = false;
    } else if (++this.dryRuns >= 2) this.glow = true;
    return runs;
  }

  /** The first asked-for seed not yet delivered (the garden's first), or null when both are. */
  nextAsked(): { unit: Unit; patch: MapPatch } | null {
    return this.asked.find((a) => !this.delivered.has(a.unit)) ?? null;
  }

  /** The tap that moves seed `u`'s trail toward `goal`: the seed, the next place, or the last place to take off. */
  steer(u: Unit, goal: readonly MapNode[]): PlanTarget {
    if (this.selected !== u) return { unit: u };
    const r = this.route[u];
    if (startsWith(goal, r) && r.length < goal.length)
      return { place: goal[r.length] as MapStop, undo: false };
    return { place: r[r.length - 1] as MapStop, undo: true };
  }

  /** The working route a seed's trail is heading for: the first that starts with its trail, else the first. */
  goalFor(u: Unit, patch: MapPatch): MapNode[] {
    const ok = workingRoutes(this.board, u, patch);
    return ok.find((w) => startsWith(w, this.route[u])) ?? ok[0];
  }

  /** The next useful tap: fix the first asked-for seed without a working trail, else Go; null once done or running. */
  hintAction(): PlanTarget | null {
    if (this.done || this.running) return null;
    for (const a of this.asked) {
      if (this.delivered.has(a.unit)) continue;
      const goal = this.goalFor(a.unit, a.patch);
      if (!same(this.route[a.unit], goal)) return this.steer(a.unit, goal);
    }
    return { go: true };
  }

  /**
   * Show a hint: glow `hintAction`'s target. Counts one hint the first time per asked-for seed (the first not yet delivered),
   * nothing while a glow is up. Returns the target, or null when there is nothing to show.
   */
  askHint(): PlanTarget | null {
    const target = this.hintAction();
    if (!target) return null;
    const task = this.nextAsked()?.unit;
    if (!this.glow && task && !this.hinted.has(task)) {
      this.hinted.add(task);
      this.hints++;
    }
    this.glow = true;
    return target;
  }

  /** Start again: every seed on the hill, every trail and delivery cleared; hints already counted stay. */
  restart() {
    for (const u of this.order) {
      this.place[u] = 'hill';
      this.route[u] = [];
    }
    this.delivered.clear();
    this.selected = null;
    this.run = null;
    this.dryRuns = 0;
    this.glow = false;
  }
}

// ----- layout -----

export const PLAN_SEED = 140;
export const STOP_HIT = 150;
export const PATCH_HIT = 160;
export const GO_W = 150;
export const GO_H = 120;

export interface PlanLayout {
  /** Each seed's spot on the hill, in hill order. */
  seeds: Pt[];
  /** Where paths leave the hill (its bottom centre). */
  hillFoot: Pt;
  hill: Pt;
  at: Record<MapStop | MapPatch, Pt>;
  go: Pt;
}

/**
 * Level 6's map, as fractions of the view (the definition's numbers at 768 × 1024 upright and 1024 × 768 sideways): the
 * seeds on the hill on top, the two stops in the middle row, the garden under the stump and the island under the bank.
 */
export function planLayout(v: Pick<View, 'w' | 'h'>, order: readonly Unit[] = ALL_UNITS): PlanLayout {
  const upright = v.h > v.w;
  const cx = v.w / 2;
  const [left, right] = upright ? [v.w * 0.3, v.w * 0.7] : [v.w / 3, (v.w * 2) / 3];
  const [top, mid, low] = upright
    ? [v.h * 0.176, v.h * 0.44, v.h * 0.68]
    : [v.h * 0.22, v.h * 0.5, v.h * 0.79];
  const seeds = order.map((_, i) => ({ x: cx + (i - (order.length - 1) / 2) * 150, y: top }));
  return {
    seeds,
    hill: { x: cx, y: top + 40 },
    hillFoot: { x: cx, y: top + 80 },
    at: {
      stump: { x: left, y: mid },
      bank: { x: right, y: mid },
      garden: { x: left, y: low },
      island: { x: right, y: low },
    },
    go: upright ? { x: cx, y: v.h * 0.86 } : { x: v.w - 124, y: low },
  };
}

/** Where a path starts on screen: the hill's foot, or a place's centre. */
export const nodePoint = (l: PlanLayout, n: MapNode): Pt => (n === 'hill' ? l.hillFoot : l.at[n]);
