/**
 * Sorting Machine's rules: a brief (two toy properties, four fixture critters, a sign), the machine as a small
 * acyclic graph of sensors and gates, an exhaustive Check over every fixture, help that runs a telling friend and
 * then installs a right answer, the ghost finger's plan and the layout. Everything here is pure; the scene draws it.
 * Definition: docs/definitions/sorting-machine.md.
 */
import type { CritterName } from '../../art/critter';
import type { ColorName } from '../../art/palette';
import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { hinted, missEvery, type Tally as CoachTally } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

// ——— Properties, fixtures and briefs ———

/** Toy accessories a critter wears or not. Species never changes a value. */
export type Prop = 'hat' | 'whiskers' | 'boots';
export const PROPS: readonly Prop[] = ['hat', 'whiskers', 'boots'];
/** The three pairs a brief can use, as (P, Q). */
export const PAIRS: readonly [Prop, Prop][] = [
  ['hat', 'whiskers'],
  ['hat', 'boots'],
  ['whiskers', 'boots'],
];

export type Bit = 0 | 1;
/** The four tuples (P, Q) in a fixed order: 00, 01, 10, 11. */
export const TUPLES: readonly [Bit, Bit][] = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
];

/** Species without natural whiskers, so a toy whisker set reads as a toy. */
export const SPECIES: readonly CritterName[] = ['pip', 'bear', 'dog', 'pig', 'duck', 'cow'];
export const COLORS: readonly ColorName[] = [
  'teal',
  'brown',
  'orange',
  'pink',
  'yellow',
  'green',
  'blue',
  'purple',
];

export interface Fixture {
  p: Bit;
  q: Bit;
  species: CritterName;
  color: ColorName;
}

export type Op = 'AND' | 'OR';
export const OPS: readonly Op[] = ['AND', 'OR'];
/** One-input parts (level 5): NOT flips its reading, SAME passes it on. In the picker's order. */
export type UnaryOp = 'NOT' | 'SAME';
export const UNARY_OPS: readonly UnaryOp[] = ['SAME', 'NOT'];
/** Anything a slot can hold. */
export type Choice = Prop | Op | UnaryOp;
/**
 * A machine: a sensor reads one property (an empty slot reads nothing yet; a `fixed` sensor is part of the machine,
 * not a slot), a gate combines two readings, a unary part changes one. A slot is a sensor without `fixed`, a gate or
 * a unary part. A unary part has exactly one input: it is never a two-input gate with an ignored arm.
 */
export type Node =
  | { kind: 'sensor'; prop: Prop | null; fixed?: true }
  | { kind: 'gate'; op: Op | null; a: Node; b: Node }
  | { kind: 'unary'; op: UnaryOp | null; a: Node };

export type Value = true | false | 'incomplete';

export interface Brief {
  level: number;
  /** P and Q. */
  props: [Prop, Prop];
  /** In screen order. */
  fixtures: Fixture[];
  /** The sign: the machine the doors should agree with (level 1: the fixed sensor itself, so the door answers it). */
  target: Node;
  /** The machine as the round opens. */
  graph: Node;
  /** What a sensor slot may hold. */
  candidates: Prop[];
}

/** The brief's two properties in `PAIRS` order, whichever sensor is drawn first: "hat-whiskers". */
export function pairKey(brief: Brief): string {
  const pair = PAIRS.find((p) => p.includes(brief.props[0]) && p.includes(brief.props[1]));
  return (pair ?? brief.props).join('-');
}

/** What a slot's picker offers: the brief's sensors, the two gates, or the two one-input parts. */
export function choicesFor(brief: Brief, slot: Slot): Choice[] {
  if (slot.kind === 'sensor') return [...brief.candidates];
  return slot.kind === 'unary' ? [...UNARY_OPS] : [...OPS];
}

/** Whether a fixture has a property. A property outside the brief is never worn. */
export function has(f: Fixture, brief: Brief, prop: Prop): boolean {
  if (prop === brief.props[0]) return f.p === 1;
  if (prop === brief.props[1]) return f.q === 1;
  return false;
}

// ——— Evaluation ———

/** The machine's answer for one fixture. An empty slot anywhere on the way is `incomplete`, never false. */
export function evaluate(node: Node, f: Fixture, brief: Brief): Value {
  if (node.kind === 'sensor') return node.prop === null ? 'incomplete' : has(f, brief, node.prop);
  if (node.op === null) return 'incomplete';
  if (node.kind === 'unary') {
    // NOT over an empty socket stays incomplete: a part never turns "nothing read yet" into a yes.
    const a = evaluate(node.a, f, brief);
    if (a === 'incomplete') return 'incomplete';
    return node.op === 'NOT' ? !a : a;
  }
  const a = evaluate(node.a, f, brief);
  const b = evaluate(node.b, f, brief);
  if (a === 'incomplete' || b === 'incomplete') return 'incomplete';
  return node.op === 'AND' ? a && b : a || b;
}

/** What the sign wants for a fixture. */
export function wanted(f: Fixture, brief: Brief): boolean {
  return evaluate(brief.target, f, brief) === true;
}

export interface Slot {
  index: number;
  kind: 'sensor' | 'gate' | 'unary';
  value: Choice | null;
}

/** The editable slots, in reading order. */
export function slots(node: Node): Slot[] {
  const out: Slot[] = [];
  const walk = (n: Node) => {
    if (n.kind === 'sensor') {
      if (!n.fixed) out.push({ index: out.length, kind: 'sensor', value: n.prop });
      return;
    }
    out.push({ index: out.length, kind: n.kind, value: n.op });
    walk(n.a);
    if (n.kind === 'gate') walk(n.b);
  };
  walk(node);
  return out;
}

/** A copy of the machine with slot `index` holding `value` (null empties it). */
export function setSlot(node: Node, index: number, value: Choice | null): Node {
  let at = 0;
  const walk = (n: Node): Node => {
    if (n.kind === 'sensor') {
      if (n.fixed) return n;
      const mine = at++ === index;
      return mine ? { kind: 'sensor', prop: value as Prop | null } : n;
    }
    const mine = at++ === index;
    const a = walk(n.a);
    if (n.kind === 'unary') return { kind: 'unary', op: mine ? (value as UnaryOp | null) : n.op, a };
    const b = walk(n.b);
    return { kind: 'gate', op: mine ? (value as Op | null) : n.op, a, b };
  };
  return walk(node);
}

export function complete(node: Node): boolean {
  return slots(node).every((s) => s.value !== null);
}

export type Verdict =
  { status: 'incomplete'; slot: number } | { status: 'pass' } | { status: 'fail'; rows: number[] };

/** Check the whole domain: every fixture, whether or not it was sent. Incomplete comes before fail. */
export function check(graph: Node, brief: Brief): Verdict {
  const empty = slots(graph).find((s) => s.value === null);
  if (empty) return { status: 'incomplete', slot: empty.index };
  const rows: number[] = [];
  brief.fixtures.forEach((f, i) => {
    if (evaluate(graph, f, brief) !== wanted(f, brief)) rows.push(i);
  });
  return rows.length ? { status: 'fail', rows } : { status: 'pass' };
}

/** Every filling of the machine's slots from its candidates. */
export function candidateGraphs(brief: Brief): Node[] {
  const list = slots(brief.graph);
  let graphs: Node[] = [brief.graph];
  for (const s of list) {
    const choices = choicesFor(brief, s);
    graphs = graphs.flatMap((g) => choices.map((c) => setSlot(g, s.index, c)));
  }
  return graphs;
}

/** The accepted machines: every candidate filling whose doors all agree with the sign. */
export function solutions(brief: Brief): Node[] {
  return candidateGraphs(brief).filter((g) => check(g, brief).status === 'pass');
}

/** A friend to run (`glow`: level 6's slot to light while it runs) or a machine to install. */
export type Help = { kind: 'run'; fixture: number; glow?: number | null } | { kind: 'install'; graph: Node };

/**
 * Requested help. The first press picks a friend worth sending: one the machine (or, while a slot is empty, a wrong
 * candidate) gets wrong, so the run shows something. The second installs an accepted machine; a Check still ends the round.
 */
export function helpFor(graph: Node, brief: Brief, presses: number): Help {
  if (brief.level === 6) return withoutHelp(graph, brief, presses);
  if (presses >= 2) return { kind: 'install', graph: solutions(brief)[0] ?? graph };
  // Level 5: a friend whose sensor reads no, so the run shows the no that has to become a yes.
  if (brief.level === 5) return { kind: 'run', fixture: Math.max(0, firstNoP(brief, brief.fixtures.keys())) };
  const failing = (g: Node) => check(g, brief).status !== 'pass';
  // A complete machine that is already right has no wrong friend of its own: show one a wrong part would get wrong.
  const wrongs = complete(graph) && failing(graph) ? [graph] : candidateGraphs(brief).filter(failing);
  const i = brief.fixtures.findIndex((f) => wrongs.some((g) => evaluate(g, f, brief) !== wanted(f, brief)));
  return { kind: 'run', fixture: Math.max(0, i) };
}

/**
 * Level 6's help works on her machine, one slot at a time. Press 1 runs a friend (the first failing one for a complete
 * wrong machine, otherwise the one welcome friend) and lights the repair slot; press 2 puts the right value in that slot
 * alone, so the other keeps what she chose; press 3 and after install the whole machine. A right machine is never changed.
 */
function withoutHelp(graph: Node, brief: Brief, presses: number): Help {
  const v = check(graph, brief);
  const repair = repairSlot(graph, brief);
  const welcome = Math.max(
    0,
    brief.fixtures.findIndex((f) => wanted(f, brief)),
  );
  if (v.status === 'pass') return { kind: 'run', fixture: welcome, glow: null };
  const right = solutions(brief)[0];
  if (presses === 1 || !right || repair === null)
    return { kind: 'run', fixture: v.status === 'fail' ? traceRow(brief, v) : welcome, glow: repair };
  if (presses === 2) return { kind: 'install', graph: setSlot(graph, repair, slots(right)[repair].value) };
  return { kind: 'install', graph: right };
}

/**
 * The slot to light when a machine with one accepted filling is wrong: null when it passes, else the first empty slot in
 * reading order, else the first slot that differs from the accepted machine. At level 6 a single change of this slot
 * passes whenever only one slot is wrong, and never fails more friends when both are.
 */
export function repairSlot(graph: Node, brief: Brief): number | null {
  const v = check(graph, brief);
  if (v.status === 'pass') return null;
  if (v.status === 'incomplete') return v.slot;
  const right = solutions(brief)[0];
  if (!right) return null;
  const want = slots(right);
  const at = slots(graph).find((s) => s.value !== want[s.index].value);
  return at ? at.index : null;
}

/** The first fixture in `order` whose sensor P reads no, or -1. */
function firstNoP(brief: Brief, order: Iterable<number>): number {
  for (const i of order) if (brief.fixtures[i].p === 0) return i;
  return -1;
}

/**
 * The friend a failed Check runs. At level 5, the first failing friend in screen order whose sensor reads no, so the
 * trace shows a ring under the sensor and a shut door where the sign wants it open; otherwise the first failing one.
 */
export function traceRow(brief: Brief, verdict: { rows: number[] }): number {
  if (brief.level === 5) {
    const i = firstNoP(brief, verdict.rows);
    if (i >= 0) return i;
  }
  return verdict.rows[0];
}

// ——— Plans and seeded briefs ———

export interface Plan {
  level: number;
  name: string;
}

/** Plans by level ID. ID 7 is reserved for the study's next rung, so 8 and 9 never read as 7. */
const PLANS: readonly Plan[] = [
  { level: 1, name: 'See the signal' },
  { level: 2, name: 'Choose the sensor' },
  { level: 3, name: 'Both badges' },
  { level: 4, name: 'Either badge' },
  { level: 5, name: 'No hat needed' },
  { level: 6, name: 'Hat, without whiskers' },
  { level: 8, name: 'Festival Signals' },
  { level: 9, name: 'Fix the lantern' },
];

export const LEVELS: BandLevels = {
  school: { min: 1, max: 6 },
  // Either badge (4) is the short contrast before the festival's exactly-one lantern, No hat needed (5) meets NOT alone
  // and Hat, without whiskers (6) fills a gate and a part together before the festival's four slots; Fix the lantern
  // (9) starts from a machine that is three-quarters right, so it comes before the empty one (8).
  grownup: { min: 3, max: 9, order: [3, 4, 5, 6, 9, 8] },
};

export const MAX_LEVEL = Math.max(...PLANS.map((p) => p.level));

/** A level's plan by its ID; an ID with no plan (the reserved 7) reads as the nearest built level below it. */
export function planFor(level: number): Plan {
  const id = Math.floor(level);
  return [...PLANS].reverse().find((p) => p.level <= id) ?? PLANS[0];
}

/** Levels 8–9 are the flat four-slot machine (./flat.ts); 1–6 are the tree above. */
export const isFlat = (level: number) => planFor(level).level >= 8;

/** A cast of distinct species and colors. */
function cast(rng: Rng, n: number): { species: CritterName; color: ColorName }[] {
  const species = rng.shuffle([...SPECIES]).slice(0, n);
  const colors = rng.shuffle([...COLORS]).slice(0, n);
  return species.map((s, i) => ({ species: s, color: colors[i] }));
}

/** The round's brief from the level and the seeded RNG: the same seed gives the same brief, order and cast. */
export function briefFor(level: number, rng: Rng): Brief {
  const plan = planFor(level);
  if (plan.level === 1) {
    const p = rng.pick(PROPS);
    const q = rng.pick(PROPS.filter((x) => x !== p));
    const tuples = rng.shuffle<[Bit, Bit]>([
      [1, 0],
      [0, 0],
    ]);
    const who = cast(rng, 2);
    const sensor: Node = { kind: 'sensor', prop: p, fixed: true };
    return {
      level: 1,
      props: [p, q],
      fixtures: tuples.map(([a, b], i) => ({ p: a, q: b, ...who[i] })),
      target: sensor,
      graph: sensor,
      candidates: [],
    };
  }
  if (plan.level === 3 || plan.level === 4) {
    // Both sensors are part of the machine; the one slot is the gate that joins them. The sign always asks for both
    // at level 3 (AND) and always for either badge, or both, at level 4 (OR).
    const [p, q] = rng.shuffle([...rng.pick(PAIRS)]);
    const tuples = rng.shuffle([...TUPLES]);
    const who = cast(rng, 4);
    const gate = (op: Op | null): Node => ({
      kind: 'gate',
      op,
      a: { kind: 'sensor', prop: p, fixed: true },
      b: { kind: 'sensor', prop: q, fixed: true },
    });
    return {
      level: plan.level,
      props: [p, q],
      fixtures: tuples.map(([a, b], i) => ({ p: a, q: b, ...who[i] })),
      target: gate(plan.level === 4 ? 'OR' : 'AND'),
      graph: gate(null),
      candidates: [],
    };
  }
  if (plan.level === 5) {
    // One fixed sensor reading P and one one-input slot after it. The sign wants friends without P; Q is worn by two
    // friends but nothing reads it, so it never changes the door.
    const [p, q] = rng.shuffle([...rng.pick(PAIRS)]);
    const tuples = rng.shuffle([...TUPLES]);
    const who = cast(rng, 4);
    const part = (op: UnaryOp | null): Node => ({
      kind: 'unary',
      op,
      a: { kind: 'sensor', prop: p, fixed: true },
    });
    return {
      level: 5,
      props: [p, q],
      fixtures: tuples.map(([a, b], i) => ({ p: a, q: b, ...who[i] })),
      target: part('NOT'),
      graph: part(null),
      candidates: [],
    };
  }
  if (plan.level === 6) {
    // A gate under P and a one-input part under Q, side by side: P's reading goes straight into the gate, Q's through
    // the part. The sign admits friends with P and no Q, so only AND with NOT is right.
    const [p, q] = rng.shuffle([...rng.pick(PAIRS)]);
    const tuples = rng.shuffle([...TUPLES]);
    const who = cast(rng, 4);
    const machine = (op: Op | null, part: UnaryOp | null): Node => ({
      kind: 'gate',
      op,
      a: { kind: 'sensor', prop: p, fixed: true },
      b: { kind: 'unary', op: part, a: { kind: 'sensor', prop: q, fixed: true } },
    });
    return {
      level: 6,
      props: [p, q],
      fixtures: tuples.map(([a, b], i) => ({ p: a, q: b, ...who[i] })),
      target: machine('AND', 'NOT'),
      graph: machine(null, null),
      candidates: [],
    };
  }
  const pair = rng.pick(PAIRS);
  const target = rng.pick(pair);
  const tuples = rng.shuffle([...TUPLES]);
  const who = cast(rng, 4);
  return {
    level: 2,
    props: [pair[0], pair[1]],
    fixtures: tuples.map(([a, b], i) => ({ p: a, q: b, ...who[i] })),
    target: { kind: 'sensor', prop: target, fixed: true },
    graph: { kind: 'sensor', prop: null },
    candidates: [pair[0], pair[1]],
  };
}

// ——— Accounting ———

/**
 * Misses and hints for one round. A complete machine whose Check fails is one miss; the second miss (and every
 * second after) lights the glow and counts one hint, once. Requested help counts one hint per press.
 */
export class Tally implements CoachTally {
  misses = 0;
  hints = 0;
  glowing = false;
  presses = 0;
  private lit = false;

  /** A failed Check of a complete machine. Returns whether the glow comes on now. */
  miss(): boolean {
    if (!missEvery(this)) return false;
    this.glowing = true;
    if (!this.lit) {
      this.lit = true;
      hinted(this);
    }
    return true;
  }

  /** A press of the pet's Help: one hint each. */
  help(): number {
    this.presses++;
    hinted(this);
    return this.presses;
  }
}

// ——— The ghost finger ———

/** A pick names its slot (always 0 below level 6): the ghost opens that slot's picker first. */
export type Move = { send: number } | { pick: Choice; slot: number } | { check: true } | { done: true };

/**
 * What a capable child does next: send a telling friend (the one help would pick), fill the slots in reading order,
 * Check; at level 1 send both friends then tap Done.
 */
export function nextMove(brief: Brief, graph: Node, sent: readonly boolean[]): Move {
  if (brief.level === 1) {
    const i = sent.findIndex((s) => !s);
    return i < 0 ? { done: true } : { send: i };
  }
  if (!sent.some((s) => s)) {
    const h = helpFor(graph, brief, 1);
    if (h.kind === 'run') return { send: h.fixture };
  }
  const empty = slots(graph).find((s) => s.value === null);
  if (empty) {
    const right = solutions(brief)[0];
    const v = right ? slots(right)[empty.index].value : null;
    return { pick: v ?? choicesFor(brief, empty)[0], slot: empty.index };
  }
  return { check: true };
}

// ——— Layout ———

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Pt {
  x: number;
  y: number;
}
export const centre = (r: Rect): Pt => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Rect, v: View) => a.x >= 0 && a.y >= 0 && a.x + a.w <= v.w && a.y + a.h <= v.h;

/** The home and ? buttons (top left) and the guide (bottom left). */
export const HOME_CORNER = { w: 130, h: 215 };
export const PET_CORNER = { w: 160, h: 170 };
export function corners(v: View): Rect[] {
  return [
    { x: 0, y: 0, ...HOME_CORNER },
    { x: 0, y: v.h - PET_CORNER.h, ...PET_CORNER },
  ];
}

export const CARD = { w: 130, h: 150 };
export const SLOT = 116;
/** A fixed sensor's picture at levels 3–5. */
export const SENSOR = 84;
export const PICK = 116;
export const SEND = { w: 160, h: 104 };
export const BUTTON_R = 56;
export const SLOW = 104;
const M = 20;

export interface MachineLayout {
  fixtures: Rect[];
  /** The machine's box; the slot (levels 2–3) sits above the door. */
  machine: Rect;
  /** Levels 3–4's two fixed sensors (level 5's one), above the slot; they are pictures, not targets. */
  sensors: Rect[];
  slot: Rect | null;
  door: Rect;
  sign: Rect | null;
  send: Rect;
  check: Rect | null;
  done: Rect | null;
  slow: Rect;
  undo: Rect | null;
  /** Where the picker's candidates go when the slot is open, under the slot and inside the machine box. */
  picks: Rect[];
  /** Level 6: the one-input part slot beside the gate slot (`slot`), under the second sensor; null elsewhere. */
  part: Rect | null;
  /** Level 6: the part slot's picker, like `picks`; empty elsewhere. */
  partPicks: Rect[];
}

const button = (cx: number, cy: number, r = BUTTON_R): Rect => ({ x: cx - r, y: cy - r, w: 2 * r, h: 2 * r });

/**
 * The stage, machine and sign left to right in landscape, stacked in portrait; controls along the bottom, clear of the
 * guide and the corner buttons. Null when the view cannot hold full-size targets (nothing shrinks).
 */
export function machineLayout(level: number, v: View): MachineLayout | null {
  const n = level === 1 ? 2 : 4;
  const withSign = level >= 2;
  const gate = level >= 3;
  /** Level 5: one fixed sensor, centred over the slot. */
  const single = level === 5;
  /** Level 6: two slots on one row, a gate under P and a part under Q, each under its sensor. */
  const two = level === 6;
  const spread = two ? 72 : 60;
  const boxH = gate ? 480 : 380;
  const wide = v.w >= v.h;
  const fixtures: Rect[] = [];
  let machine: Rect;
  let sign: Rect | null = null;
  let send: Rect;
  let check: Rect | null = null;
  let done: Rect | null = null;
  let slow: Rect;
  let undo: Rect | null = null;
  const gap = 16;
  if (wide) {
    const top = M + 60;
    const left = PET_CORNER.w + M;
    const cols = 2;
    for (let i = 0; i < n; i++) {
      fixtures.push({
        x: left + (i % cols) * (CARD.w + gap),
        y: top + Math.floor(i / cols) * (CARD.h + gap),
        w: CARD.w,
        h: CARD.h,
      });
    }
    const stageRight = left + cols * CARD.w + (cols - 1) * gap;
    const signW = withSign ? 220 : 0;
    const mx = stageRight + M + 10;
    const mw = v.w - M - signW - (withSign ? M : 0) - mx;
    machine = { x: mx, y: top, w: Math.max(240, mw), h: boxH };
    if (withSign) sign = { x: v.w - M - signW, y: top, w: signW, h: 240 };
    const by = v.h - M - SEND.h / 2;
    send = { x: machine.x + machine.w / 2 - SEND.w / 2, y: by - SEND.h / 2, w: SEND.w, h: SEND.h };
    const rightX = v.w - M - BUTTON_R;
    if (withSign) {
      undo = button(rightX, by);
      check = button(rightX - 2 * BUTTON_R - 24, by);
      slow = { x: check.x - 24 - SLOW, y: by - SLOW / 2, w: SLOW, h: SLOW };
    } else {
      done = button(rightX, by);
      slow = { x: done.x - 24 - SLOW, y: by - SLOW / 2, w: SLOW, h: SLOW };
    }
    if (send.x + send.w + 16 > slow.x) send.x = slow.x - 16 - SEND.w;
  } else {
    const top = M;
    if (withSign) sign = { x: HOME_CORNER.w + M, y: top, w: v.w - HOME_CORNER.w - 2 * M, h: 180 };
    const rowY = withSign ? sign!.y + sign!.h + M : Math.max(top, HOME_CORNER.h + M);
    const rowW = n * CARD.w + (n - 1) * gap;
    const rowX = Math.max(withSign ? M : HOME_CORNER.w + M, (v.w - rowW) / 2);
    for (let i = 0; i < n; i++)
      fixtures.push({ x: rowX + i * (CARD.w + gap), y: rowY, w: CARD.w, h: CARD.h });
    const by = v.h - PET_CORNER.h - M - SEND.h / 2;
    const mTop = rowY + CARD.h + M;
    const mBottom = by - SEND.h / 2 - M;
    machine = { x: v.w / 2 - 150, y: mTop, w: 300, h: mBottom - mTop };
    const rightX = v.w - M - BUTTON_R;
    if (withSign) {
      undo = button(rightX, by);
      check = button(rightX - 2 * BUTTON_R - 24, by);
      slow = { x: check.x - 24 - SLOW, y: by - SLOW / 2, w: SLOW, h: SLOW };
    } else {
      done = button(rightX, by);
      slow = { x: done.x - 24 - SLOW, y: by - SLOW / 2, w: SLOW, h: SLOW };
    }
    send = { x: slow.x - 24 - SEND.w, y: by - SEND.h / 2, w: SEND.w, h: SEND.h };
  }
  const mid = machine.x + machine.w / 2;
  const sensors: Rect[] = gate
    ? (single ? [0] : [-1, 1]).map((side) => ({
        x: mid + side * spread - SENSOR / 2,
        y: machine.y + 20,
        w: SENSOR,
        h: SENSOR,
      }))
    : [];
  const slot: Rect | null = withSign
    ? { x: mid - (two ? spread : 0) - SLOT / 2, y: machine.y + (gate ? 164 : 24), w: SLOT, h: SLOT }
    : null;
  const part: Rect | null = two && slot ? { ...slot, x: mid + spread - SLOT / 2 } : null;
  const doorTop = slot ? slot.y + slot.h + (gate ? 20 : 36) : machine.y + 70;
  const doorH = Math.max(150, machine.y + machine.h - 16 - doorTop);
  const door: Rect = { x: mid - 80, y: doorTop, w: 160, h: gate ? Math.min(220, doorH) : doorH };
  // A picker row under its slot, shifted sideways to stay inside the machine box (no shift for a centred slot).
  const pickRow = (s: Rect): Rect[] => {
    const pw = 2 * PICK + 20;
    const free = centre(s).x - pw / 2;
    const x0 = pw > machine.w ? free : Math.min(Math.max(free, machine.x), machine.x + machine.w - pw);
    const py = s.y + s.h + 12;
    return [0, 1].map((i) => ({ x: x0 + i * (PICK + 20), y: py, w: PICK, h: PICK }));
  };
  const picks: Rect[] = slot ? pickRow(slot) : [];
  const partPicks: Rect[] = part ? pickRow(part) : [];
  const parts = [
    ...fixtures,
    machine,
    send,
    slow,
    ...(sign ? [sign] : []),
    ...(check ? [check] : []),
    ...(done ? [done] : []),
    ...(undo ? [undo] : []),
  ];
  if (machine.h < (gate ? boxH : 300)) return null;
  if (!parts.every((p) => inside(p, v))) return null;
  if (parts.some((p) => corners(v).some((q) => overlaps(p, q)))) return null;
  if (parts.some((p, i) => parts.some((q, j) => i < j && overlaps(p, q)))) return null;
  return {
    fixtures,
    machine,
    sensors,
    slot,
    door,
    sign,
    send,
    check,
    done,
    slow,
    undo,
    picks,
    part,
    partPicks,
  };
}
