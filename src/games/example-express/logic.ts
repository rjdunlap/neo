import type { BandLevels } from '../../progress/difficulty';
/** Authored binary features, not image recognition. Rule order is part of the model. */
export type Dock = 'tree' | 'house';
export interface Parcel {
  id: number;
  color: 'blue' | 'yellow';
  shape: 'circle' | 'square';
  stamp: 'leaf' | 'star';
}
export const PARCELS: readonly Parcel[] = Array.from({ length: 8 }, (_, id) => ({
  id,
  color: id < 4 ? 'blue' : 'yellow',
  shape: id % 4 < 2 ? 'circle' : 'square',
  stamp: id % 2 === 0 ? 'leaf' : 'star',
}));
export const RULES = [
  ['color', 'blue'],
  ['color', 'yellow'],
  ['shape', 'circle'],
  ['shape', 'square'],
  ['stamp', 'leaf'],
  ['stamp', 'star'],
] as const;
export interface Example {
  id: number;
  dock: Dock | null;
}
export type Board = (Example | null)[];
export interface Action {
  slot: number;
  example: Example | null;
}
export const SHELF = [4, 3, 5, 2] as const;
export const requested = (id: number, level = 1): Dock =>
  level === 4
    ? PARCELS[id].color === 'blue' || PARCELS[id].shape === 'circle'
      ? 'tree'
      : 'house'
    : PARCELS[id].shape === 'circle'
      ? 'tree'
      : 'house';
export function predict(rule: number, id: number): Dock {
  const [feature, value] = RULES[rule];
  return PARCELS[id][feature] === value ? 'tree' : 'house';
}
/** How many labelled examples each of the six rules sends to a different dock. */
export function disagreements(board: readonly (Example | null)[]): number[] {
  const labelled = board.filter((e): e is Example & { dock: Dock } => e !== null && e.dock !== null);
  return RULES.map((_, r) => labelled.filter((e) => predict(r, e.id) !== e.dock).length);
}
/** The fewest-disagreement rule, the first in `RULES` order on a tie; none without a labelled example. */
export function fit(board: readonly (Example | null)[]): number | null {
  if (!board.some((e) => e !== null && e.dock !== null)) return null;
  const counts = disagreements(board);
  return counts.indexOf(Math.min(...counts));
}
export const clone = (b: Board): Board => b.map((e) => (e ? { ...e } : null));
export function seed(level: number): Board {
  return level === 1
    ? [
        { id: 0, dock: 'tree' },
        { id: 2, dock: 'house' },
        { id: 5, dock: null },
        { id: 7, dock: null },
      ]
    : level === 2
      ? [{ id: 0, dock: 'tree' }, { id: 7, dock: 'house' }, null, null]
      : level === 5
        ? [{ ...LOCKED5[0] }, { ...LOCKED5[1] }, null]
        : [null, null, null, null];
}
const ALL8 = [0, 1, 2, 3, 4, 5, 6, 7] as const;
const TRAYS: readonly (readonly number[])[] = [[1, 3], [4, 3, 1, 6], [0, 3, 5, 6], ALL8, ALL8];
/** The parcels a Check sends, and the ones Test offers. Level 3's tray is practice: it may overlap the lesson. */
export const tray = (level: number): readonly number[] => TRAYS[Math.min(5, Math.max(1, level)) - 1];

/** Level 5, Sorter Inspector: two locked examples that the blue rule and the circle rule fit equally. */
export const LOCKED5: readonly (Example & { dock: Dock })[] = [
  { id: 0, dock: 'tree' },
  { id: 6, dock: 'house' },
];
/** The parcels she may test or add at level 5, in shelf order. */
export const SHELF5 = [1, 2, 3, 4, 5, 7] as const;
/** Every rule tied at the fewest disagreements, in `RULES` order. */
export function tiedRules(board: readonly (Example | null)[]): number[] {
  if (!board.some((e) => e !== null && e.dock !== null)) return [];
  const counts = disagreements(board),
    least = Math.min(...counts);
  return counts.flatMap((n, r) => (n === least ? [r] : []));
}
/** The two sorter cards: exactly the rules tied on the locked examples (blue, then circle), for the whole round. */
export const CARDS5: readonly number[] = tiedRules(LOCKED5);
/** Where each sorter card sends a parcel, in card order. */
export const routes5 = (id: number): Dock[] => CARDS5.map((r) => predict(r, id));
/** A parcel the two cards send to different docks. */
export const telling5 = (id: number): boolean => new Set(routes5(id)).size > 1;
/** The rule the request needs at level 5 (circles to the tree), which is the second card. */
export const TARGET5 = 2;

export interface LessonChoice {
  readonly examples: readonly (Example & { dock: Dock })[];
  readonly missedKind: string;
}
export const LESSONS4: readonly LessonChoice[] = [
  {
    examples: [
      { id: 2, dock: 'tree' },
      { id: 4, dock: 'tree' },
      { id: 7, dock: 'house' },
    ],
    missedKind: 'half the tray',
  },
  {
    examples: [
      { id: 0, dock: 'tree' },
      { id: 2, dock: 'tree' },
      { id: 6, dock: 'house' },
    ],
    missedKind: 'yellow circles',
  },
  {
    examples: [
      { id: 0, dock: 'tree' },
      { id: 4, dock: 'tree' },
      { id: 6, dock: 'house' },
    ],
    missedKind: 'blue squares',
  },
];
export function scoreTray(rule: number, level = 4): number {
  return tray(level).filter((id) => predict(rule, id) === requested(id, level)).length;
}
export function maxTrayScore(level = 4): number {
  return Math.max(...RULES.map((_, r) => scoreTray(r, level)));
}
export function bestLesson4(): number {
  const best = maxTrayScore(4);
  return LESSONS4.findIndex((l) => {
    const r = fit(l.examples);
    return r !== null && scoreTray(r, 4) === best;
  });
}
export function acceptedLesson4(lesson: number | null): boolean {
  if (lesson === null || !LESSONS4[lesson]) return false;
  const r = fit(LESSONS4[lesson].examples);
  return r !== null && scoreTray(r, 4) === maxTrayScore(4);
}
/** The cards the Examples panel offers: level 2's four prelabelled repairs, level 3's whole parcel set. */
export const shelfIds = (level: number): readonly number[] =>
  level === 5 ? SHELF5 : level >= 3 ? PARCELS.map((p) => p.id) : SHELF;
export function valid(level: number, b: Board): boolean {
  if (level === 5)
    return (
      b.length === 3 &&
      b.slice(0, 2).every((e, i) => e?.id === LOCKED5[i].id && e?.dock === LOCKED5[i].dock) &&
      (b[2] === null ||
        (SHELF5.includes(b[2].id as (typeof SHELF5)[number]) &&
          (b[2].dock === null || b[2].dock === 'tree' || b[2].dock === 'house')))
    );
  if (
    b.length !== 4 ||
    b.some(
      (e) =>
        e &&
        (!Number.isInteger(e.id) ||
          !PARCELS[e.id] ||
          (e.dock !== null && e.dock !== 'tree' && e.dock !== 'house')),
    )
  )
    return false;
  if (new Set(b.filter((e) => e).map((e) => e!.id)).size !== b.filter((e) => e).length) return false;
  // Level 3 has no locked cards: any four slots of distinct parcels, labelled or still waiting for a dock.
  if (level >= 3) return true;
  const initial = seed(level);
  if (!b.slice(0, 2).every((e, i) => e?.id === initial[i]?.id && e?.dock === initial[i]?.dock)) return false;
  return level === 1
    ? b.slice(2).every((e, i) => e?.id === initial[i + 2]?.id)
    : b
        .slice(2)
        .every(
          (e) => e === null || (SHELF.includes(e.id as (typeof SHELF)[number]) && e.dock === requested(e.id)),
        );
}
export function accepted(level: number, b: Board): boolean {
  const r = fit(b);
  return (
    valid(level, b) &&
    !b.some((e) => e?.dock === null) &&
    r !== null &&
    (level !== 5 || r === TARGET5) &&
    tray(level).every((id) => predict(r, id) === requested(id, level))
  );
}
export function actions(level: number, b: Board): Action[] {
  const result: Action[] = [];
  if (level === 5) {
    // Only the third slot changes: remove, relabel, then a shelf parcel for the tree before the house.
    const e = b[2];
    if (e) {
      result.push({ slot: 2, example: null });
      for (const dock of ['tree', 'house'] as const)
        if (e.dock !== dock) result.push({ slot: 2, example: { id: e.id, dock } });
    }
    for (const id of SHELF5)
      if (e?.id !== id)
        for (const dock of ['tree', 'house'] as const) result.push({ slot: 2, example: { id, dock } });
    return result;
  }
  if (level >= 3) {
    // Slot, then remove, relabel tree, relabel house, then inserts by parcel with the tree before the house.
    for (let slot = 0; slot < 4; slot++) {
      const e = b[slot];
      if (e) {
        result.push({ slot, example: null });
        for (const dock of ['tree', 'house'] as const)
          if (e.dock !== dock) result.push({ slot, example: { id: e.id, dock } });
      } else
        for (const p of PARCELS)
          if (!b.some((o) => o?.id === p.id))
            for (const dock of ['tree', 'house'] as const) result.push({ slot, example: { id: p.id, dock } });
    }
    return result;
  }
  for (let slot = 2; slot < 4; slot++) {
    if (level === 1) {
      for (const dock of ['tree', 'house'] as const)
        if (b[slot]?.dock !== dock) result.push({ slot, example: { id: b[slot]!.id, dock } });
    } else {
      if (b[slot]) result.push({ slot, example: null });
      for (const id of [...SHELF].sort((a, b) => a - b))
        if (!b.some((e) => e?.id === id)) result.push({ slot, example: { id, dock: requested(id) } });
    }
  }
  return result;
}
export function apply(b: Board, a: Action): Board {
  const next = clone(b);
  next[a.slot] = a.example ? { ...a.example } : null;
  return next;
}
/** Every label in the lesson is the one the request would give. */
export const consistent = (b: Board): boolean => b.every((e) => !e || e.dock === requested(e.id));
// One number per board: a slot is empty or one of eight parcels with one of three label states.
const key = (b: Board): number =>
  b.reduce((k, e) => k * 25 + (e ? 1 + e.id * 3 + (e.dock === null ? 2 : e.dock === 'tree' ? 0 : 1) : 0), 0);
const solved = new Map<number, Action[]>();
/** BFS keeps physical slots, with deterministic slot/operation/parcel/dock tie order. Among the
 * shortest paths it prefers one ending in a request-consistent lesson; it never installs a rule.
 * Level 3's deepest searches visit thousands of boards, so the last answers are remembered. */
export function solution(level: number, b: Board): Action[] {
  if (!valid(level, b) || accepted(level, b)) return [];
  const memo = level * 400000 + key(b),
    known = solved.get(memo);
  if (known) return known;
  const queue: { b: Board; path: Action[] }[] = [{ b: clone(b), path: [] }],
    seen = new Set([key(b)]);
  let found: Action[] | null = null;
  search: for (let i = 0; i < queue.length; i++) {
    // The first accepted board fixes the shortest length; finish that depth looking for a consistent one.
    if (found && queue[i].path.length >= found.length) break;
    for (const a of actions(level, queue[i].b)) {
      const next = apply(queue[i].b, a),
        k = key(next);
      if (seen.has(k)) continue;
      seen.add(k);
      const path = [...queue[i].path, a];
      if (accepted(level, next)) {
        if (consistent(next)) {
          found = path;
          break search;
        }
        found ??= path;
      } else if (!found) queue.push({ b: next, path });
    }
  }
  const result = found ?? [];
  if (solved.size > 200) solved.clear();
  solved.set(memo, result);
  return result;
}
export interface Trace {
  id: number;
  actual: Dock | null;
  required: Dock;
  /** Level 5 Test: where each sorter card sends the parcel, in card order. */
  routes?: Dock[];
  /** Level 5 Check: not used this round before this Check began. */
  fresh?: boolean;
}
/** What the level 5 glow and Show me point at: a parcel to test, the third slot, a parcel card, a dock, or Check. */
export type Glow5 =
  | { kind: 'test'; id: number }
  | { kind: 'slot' }
  | { kind: 'card'; id: number }
  | { kind: 'dock'; dock: Dock }
  | { kind: 'check' };
export class Round {
  readonly level: 1 | 2 | 3 | 4 | 5;
  board: Board;
  history: Board[] = [];
  misses = 0;
  hints = 0;
  failures = 0;
  qualified = false;
  finished = false;
  destroyed = false;
  surpriseSeen = false;
  tests = 0;
  selectedLesson: number | null = null;
  testedCounts: (number | null)[] = [null, null, null];
  /** Level 5: each tested parcel with its two card routes, in test order; step 2 opens on a telling one. */
  tested: { id: number; routes: Dock[] }[] = [];
  stepTwo = false;
  /** Level 5: parcels used this round to choose or check the lesson. */
  practice = new Set<number>(LOCKED5.map((e) => e.id));
  private run: {
    kind: 'test' | 'check' | 'intro';
    board: Board;
    ids: readonly number[];
    lesson?: number | null;
    /** Level 5 Check: how many parcels were fresh when it began. */
    fresh?: number;
  } | null = null;
  constructor(level: number) {
    this.level = level <= 1 ? 1 : level === 2 ? 2 : level === 3 ? 3 : level === 4 ? 4 : 5;
    this.board = this.level === 4 ? [null, null, null, null] : seed(this.level);
    this.surpriseSeen = this.level !== 2;
  }
  get rule() {
    return fit(this.board);
  }
  get busy() {
    return this.run !== null;
  }
  get glow() {
    return this.level < 4 && this.failures >= 2 ? solution(this.level, this.board)[0] : undefined;
  }
  /** Level 5: the solver's next step, whether or not it glows yet. */
  get next5(): Glow5 | null {
    if (this.level !== 5 || this.finished) return null;
    if (accepted(5, this.board)) return { kind: 'check' };
    if (!this.stepTwo) return { kind: 'test', id: SHELF5.find(telling5)! };
    const e = this.board[2];
    // A telling parcel that waits for its dock, or carries the other one, needs only the requested dock.
    if (e && telling5(e.id)) return { kind: 'dock', dock: requested(e.id, 5) };
    return e ? { kind: 'slot' } : { kind: 'card', id: SHELF5.find(telling5)! };
  }
  /** Level 5 glow after two failed Checks; it carries no hint. */
  get glow5(): Glow5 | null {
    return this.failures >= 2 && !this.qualified ? this.next5 : null;
  }
  /** Level 5 Show me: place the first accepted addition (the blue square with a leaf to the house). */
  static readonly HELP5: Action = { slot: 2, example: { id: SHELF5.find(telling5)!, dock: 'house' } };
  get glow4(): { lesson: number | null; check: boolean } | null {
    if (this.level !== 4 || this.failures < 2 || this.qualified) return null;
    return acceptedLesson4(this.selectedLesson)
      ? { lesson: null, check: true }
      : { lesson: bestLesson4(), check: false };
  }
  selectLesson(index: number) {
    if (this.level !== 4 || this.busy || this.finished || this.destroyed || !LESSONS4[index]) return false;
    if (this.selectedLesson === index) return false;
    this.selectedLesson = index;
    this.board = LESSONS4[index].examples.map((e) => ({ ...e }));
    this.qualified = false;
    return true;
  }
  edit(a: Action) {
    if (this.level === 4 || this.busy || this.finished || this.destroyed || !this.surpriseSeen) return false;
    if (this.level === 5 && !this.stepTwo) return false;
    const next = apply(this.board, a);
    if (!valid(this.level, next) || JSON.stringify(next) === JSON.stringify(this.board)) return false;
    this.history.push(clone(this.board));
    this.board = next;
    this.qualified = false;
    return true;
  }
  undo() {
    if (this.level === 4 || this.busy || this.finished || this.destroyed || !this.history.length)
      return false;
    this.board = this.history.pop()!;
    this.qualified = false;
    return true;
  }
  reset() {
    if (this.level === 4 || this.busy || this.finished || this.destroyed) return false;
    this.history.push(clone(this.board));
    this.board = seed(this.level);
    this.qualified = false;
    return true;
  }
  help() {
    if (this.busy || this.finished || this.destroyed || !this.surpriseSeen) return null;
    if (this.level === 5) {
      const next = this.next5;
      if (!next || next.kind === 'check') return null;
      if (!this.stepTwo) return null; // Step 1's help is a Test, which the screen runs and then calls `helped`.
      // One help transaction: any third example is replaced by the accepted addition.
      if (!this.edit(Round.HELP5)) return null;
      this.hints++;
      return Round.HELP5;
    }
    if (this.level === 4) {
      if (acceptedLesson4(this.selectedLesson)) return null;
      const target = bestLesson4();
      this.selectLesson(target);
      this.hints++;
      return { slot: target, example: { ...LESSONS4[target].examples[0] } };
    }
    const a = solution(this.level, this.board)[0];
    if (a && this.edit(a)) {
      this.hints++;
      return a;
    }
    return null;
  }
  /** Level 5: a Test that Show me ran counts one hint. */
  helped() {
    if (this.level === 5) this.hints++;
  }
  /** Level 5: a parcel reached its dock on screen, so it is now practice. */
  shown(id: number) {
    if (this.level === 5 && this.run) this.practice.add(id);
  }
  begin(kind: 'test' | 'check' | 'intro', id = 4): Trace[] | null {
    if (this.busy || this.finished || this.destroyed || (kind !== 'intro' && !this.surpriseSeen)) return null;
    if (this.level === 5) {
      if (kind === 'intro') return null;
      const board = clone(this.board);
      if (kind === 'test') {
        if (!SHELF5.includes(id as (typeof SHELF5)[number])) return null;
        this.run = { kind, board, ids: [id] };
        return [{ id, actual: null, required: requested(id, 5), routes: routes5(id) }];
      }
      const r = fit(board),
        used = new Set([...this.practice, ...board.filter((e) => e).map((e) => e!.id)]);
      this.run = { kind, board, ids: tray(5), fresh: tray(5).filter((pid) => !used.has(pid)).length };
      // An example still waiting for its dock has no fabricated routes, as at level 3.
      const incomplete = board[2]?.dock === null;
      return tray(5).map((pid) => ({
        id: pid,
        actual: incomplete || r === null ? null : predict(r, pid),
        required: requested(pid, 5),
        fresh: !used.has(pid),
      }));
    }
    if (this.level === 4) {
      if (kind === 'intro') return null;
      const ids = tray(4),
        board = clone(this.board),
        r = fit(board);
      this.run = { kind, board, ids, lesson: this.selectedLesson };
      return ids.map((pid) => ({
        id: pid,
        actual: r === null ? null : predict(r, pid),
        required: requested(pid, 4),
      }));
    }
    const ids = kind === 'check' ? tray(this.level) : [id];
    if (ids.some((i) => !PARCELS[i])) return null;
    const board = clone(this.board),
      r = fit(board);
    this.run = { kind, board, ids };
    // An incomplete Check has no fabricated route, even though its labelled subset can fit.
    const incomplete = board.some((e) => e?.dock === null);
    return ids.map((id) => ({
      id,
      actual: kind === 'check' && incomplete ? null : r === null ? null : predict(r, id),
      required: requested(id),
    }));
  }
  complete() {
    const run = this.run;
    if (!run || this.destroyed) return null;
    this.run = null;
    if (this.level === 5) {
      if (run.kind === 'test') {
        const id = run.ids[0];
        this.tests++;
        this.practice.add(id);
        if (!this.tested.some((t) => t.id === id)) this.tested.push({ id, routes: routes5(id) });
        const opened = !this.stepTwo && telling5(id);
        if (telling5(id)) this.stepTwo = true;
        return { kind: run.kind, ok: false, first: null, opened, telling: telling5(id) };
      }
      const fresh = run.fresh ?? 0;
      // Parcels became practice as the screen showed them (`shown`); a Check stopped by a waiting dock shows none.
      for (const e of run.board) if (e) this.practice.add(e.id);
      const ok = accepted(5, run.board),
        r = fit(run.board),
        incomplete = run.board[2]?.dock === null || r === null,
        id = incomplete ? undefined : run.ids.find((id) => predict(r!, id) !== requested(id, 5));
      this.qualified = ok;
      if (!ok) {
        this.misses++;
        this.failures++;
      }
      return {
        kind: run.kind,
        ok,
        fresh,
        rule: r,
        first: id === undefined ? null : { id, actual: predict(r!, id), required: requested(id, 5) },
      };
    }
    if (this.level === 4) {
      const r = fit(run.board),
        score = r === null ? 0 : scoreTray(r, 4),
        firstId = r === null ? undefined : run.ids.find((id) => predict(r, id) !== requested(id, 4)),
        first =
          firstId === undefined || r === null
            ? null
            : { id: firstId, actual: predict(r, firstId), required: requested(firstId, 4) };
      if (run.kind === 'test') {
        this.tests++;
        if (r !== null && run.lesson !== null && run.lesson !== undefined) {
          this.testedCounts[run.lesson] = score;
        }
        return { kind: run.kind, ok: r !== null && score === maxTrayScore(4), score, rule: r, first };
      }
      const ok = r !== null && score === maxTrayScore(4);
      this.qualified = ok;
      if (!ok) {
        this.misses++;
        this.failures++;
      }
      return { kind: run.kind, ok, score, rule: r, first };
    }
    if (run.kind === 'intro') {
      this.surpriseSeen = true;
      return { kind: run.kind, ok: false, first: null };
    }
    if (run.kind === 'test') {
      this.tests++;
      return { kind: run.kind, ok: false, first: null };
    }
    const ok = accepted(this.level, run.board),
      r = fit(run.board);
    this.qualified = ok;
    const incomplete = run.board.some((e) => e?.dock === null) || r === null;
    const id = run.ids.find((id) => r !== null && predict(r, id) !== requested(id));
    if (!ok) {
      this.misses++;
      this.failures++;
    }
    return {
      kind: run.kind,
      ok,
      first: incomplete
        ? null
        : id === undefined
          ? null
          : { id, actual: predict(r!, id), required: requested(id) },
    };
  }
  stop() {
    this.run = null;
  }
  finish() {
    if (this.busy || !this.qualified || this.finished || this.destroyed) return null;
    this.finished = true;
    return { misses: this.misses, hints: this.hints };
  }
  destroy() {
    this.destroyed = true;
    this.stop();
  }
}

/** School never steps onto grown-up level 4: a saved 4 lands on 3. */
export const LEVELS: BandLevels = {
  school: { min: 1, max: 5, order: [1, 2, 3, 5] },
  grownup: { min: 4, max: 5 },
};
