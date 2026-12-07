import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Seed Travelers' rules (docs/definitions/seed-travelers.md): a seed's structure fits the way it travels. In this game a fluffy
 * seed (`plume`) rides the breeze and a hooky seed (`burr`) rides in fur; the other two pairings leave the seed where it was.
 * Level 5 (docs/definitions/seed-travelers-5.md) adds a corky seed (`corky`) that a stream (`stream`) floats to an island.
 * A small authored table decides every trip; there is no wind strength, distance or chance, and nothing grows.
 */

/** The two seeds and helpers of levels 1–4, which end at the meadow tray. */
export type MeadowUnit = 'plume' | 'burr';
export type MeadowCarrier = 'breeze' | 'fur';
export type Unit = MeadowUnit | 'corky';
export type Carrier = MeadowCarrier | 'stream';
/** `tray` is the meadow tray; `island` is level 5's island tray. */
export type Place = 'patch' | 'fur' | 'tray' | 'island';
export const UNITS: readonly MeadowUnit[] = ['plume', 'burr'];
export const CARRIERS: readonly MeadowCarrier[] = ['breeze', 'fur'];
/** Level 5's three seeds and three helpers (rows and columns of its trial board). */
export const ALL_UNITS: readonly Unit[] = ['plume', 'burr', 'corky'];
export const ALL_CARRIERS: readonly Carrier[] = ['breeze', 'fur', 'stream'];

const CARRIER_OF: Record<Unit, Carrier> = { plume: 'breeze', burr: 'fur', corky: 'stream' };
const UNIT_OF: Record<Carrier, Unit> = { breeze: 'plume', fur: 'burr', stream: 'corky' };

/** The whole model, in this game: each seed travels with exactly one helper. */
export function travels(unit: Unit, carrier: Carrier): boolean {
  return CARRIER_OF[unit] === carrier;
}

/** The carrier a unit travels with. */
export const carrierFor = (unit: Unit): Carrier => CARRIER_OF[unit];
/** The unit a carrier takes across. */
export const unitFor = (carrier: Carrier): Unit => UNIT_OF[carrier];
/** Where a carrier takes a seed that travels: the stream to the island, the others to the meadow tray. */
export const destination = (carrier: Carrier): 'tray' | 'island' =>
  carrier === 'stream' ? 'island' : 'tray';

export interface Plan {
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  name: string;
  units: readonly Unit[];
  carriers: readonly Carrier[];
  /**
   * `button`: a Finish basket after the first arrival (level 1). `all`: the round ends when every unit is in the tray (at
   * level 5, when the two asked-for seeds are in their places). `claim`: level 4 ends on a looking-glass claim.
   */
  finish: 'button' | 'all' | 'claim';
}

export const PLANS: readonly Plan[] = [
  { level: 1, name: 'A seed rides the breeze', units: ['plume'], carriers: ['breeze'], finish: 'button' },
  { level: 2, name: 'A hitchhiker', units: ['burr'], carriers: ['fur'], finish: 'all' },
  { level: 3, name: 'Try both', units: ['plume', 'burr'], carriers: ['breeze', 'fur'], finish: 'all' },
  {
    level: 4,
    name: 'Change one thing',
    units: ['plume', 'burr'],
    carriers: ['breeze', 'fur'],
    finish: 'claim',
  },
  { level: 5, name: 'A new way to travel', units: ALL_UNITS, carriers: ALL_CARRIERS, finish: 'all' },
  // Level 6 (docs/definitions/seed-travelers-6.md) plans each seed's trip over a small map; its rules are in plan.ts.
  { level: 6, name: 'Two patches, several plans', units: ALL_UNITS, carriers: ALL_CARRIERS, finish: 'all' },
  // Level 7 (docs/definitions/seed-travelers-7.md) picks tests that tell two explanations apart; its rules are in why.ts.
  { level: 7, name: 'What would tell us?', units: ALL_UNITS, carriers: ALL_CARRIERS, finish: 'claim' },
];

export const LEVELS: BandLevels = {
  toddler: { min: 1, max: 2 },
  preschool: { min: 1, max: 3 },
  prek: { min: 2, max: 4 },
  school: { min: 3, max: 7 },
};

export function planFor(level: number): Plan {
  return PLANS[Math.max(1, Math.min(PLANS.length, Math.round(level))) - 1];
}

export const FURRY = ['bear', 'dog', 'bunny'] as const;
export type Furry = (typeof FURRY)[number];

export interface Round {
  /** The units on the patch, left to right (the seeded order at level 3). */
  order: Unit[];
  critter: Furry;
  /** Level 4: the question (the known trip's helper) and its three test cards, left to right. */
  question?: MeadowCarrier;
  cards?: Test[];
  /** Level 5: the seed asked for at the meadow tray (the corky seed is always asked for at the island). Level 6: the garden's. */
  meadow?: MeadowUnit;
  /** Level 6: which of the two frozen maps (`MAPS` in plan.ts). */
  board?: 'A' | 'B';
  /** Level 7: the mystery case (`WHY_CASES` in why.ts) and the seeded order of its four test cards. */
  why?: { case: number; tests: ('together' | 'onlyA' | 'onlyB' | 'none')[] };
}

export function roundFor(rng: Rng, level: number): Round {
  const plan = planFor(level);
  if (plan.level === 4) {
    const question = rng.pick(CARRIERS);
    const cards = rng.shuffle(testCards(question));
    return { order: [...plan.units], question, cards, critter: rng.pick(FURRY) };
  }
  if (plan.level === 6) {
    const board = rng.pick(['A', 'B'] as const);
    return { order: rng.shuffle([...plan.units]), board, meadow: rng.pick(UNITS), critter: rng.pick(FURRY) };
  }
  if (plan.level === 7) {
    const tests = rng.shuffle<'together' | 'onlyA' | 'onlyB' | 'none'>([
      'together',
      'onlyA',
      'onlyB',
      'none',
    ]);
    return { order: [...plan.units], why: { case: rng.int(0, 5), tests }, critter: rng.pick(FURRY) };
  }
  const order = rng.shuffle([...plan.units]);
  if (plan.level === 5) return { order, meadow: rng.pick(UNITS), critter: rng.pick(FURRY) };
  return { order, critter: rng.pick(FURRY) };
}

export interface Trial {
  unit: Unit;
  carrier: Carrier;
  arrived: boolean;
}

/** One trip the scene animates: `replay` (level 1) first floats the plume back from the tray. */
export interface Trip extends Trial {
  replay: boolean;
}

/** What a tap did, for the scene to show and say. Nothing here is ever a miss. */
export type Outcome =
  | { kind: 'none' }
  | { kind: 'name'; unit: Unit }
  | { kind: 'chose' }
  | { kind: 'which'; ask: 'seed' | 'helper' }
  | { kind: 'load'; unit: Unit }
  | { kind: 'load-first' }
  | { kind: 'trip'; trip: Trip }
  | { kind: 'finish' };

/** The next useful control: a unit, a carrier or the Finish basket. */
export type Target = { unit: Unit } | { carrier: Carrier } | { finish: true };

export const sameTarget = (a: Target | null, b: Target | null) => JSON.stringify(a) === JSON.stringify(b);

export class SeedState {
  readonly plan: Plan;
  readonly order: Unit[];
  readonly place: Partial<Record<Unit, Place>> = {};
  /** Level 5: the seed asked for at the meadow tray (the corky seed is asked for at the island). */
  readonly meadow: MeadowUnit;
  /** Level 5: the seeds whose close-up has been shown this round (for the first-pick intro and the ghost finger only). */
  readonly inspected = new Set<Unit>();
  /** Levels 3 and 5: the chosen seed and carrier (either may be chosen first). */
  chosen: { unit: Unit | null; carrier: Carrier | null } = { unit: null, carrier: null };
  /** Every pairing tried, at most once each. */
  readonly trials: Trial[] = [];
  /** The trip being animated; every action waits for `land()`. */
  trip: Trip | null = null;
  /** Level 1: a trip has arrived, so the Finish basket is out. */
  arrivedOnce = false;
  finished = false;
  /** Help: hints counted, the support tasks already counted, stays in a row and whether a glow is up. */
  hints = 0;
  readonly hinted = new Set<string>();
  staysInRow = 0;
  glow = false;

  constructor(level: number, order?: Unit[], meadow: MeadowUnit = 'plume') {
    this.plan = planFor(level);
    this.meadow = meadow;
    this.order = order ? [...order] : [...this.plan.units];
    for (const u of this.order) this.place[u] = 'patch';
  }

  get level() {
    return this.plan.level;
  }

  get done() {
    if (this.plan.finish === 'button') return this.finished;
    if (this.level === 5) return this.place.corky === 'island' && this.place[this.meadow] === 'tray';
    return this.order.every((u) => this.place[u] === 'tray');
  }

  /** Level 5: whether a seed is one of the two asked for, and already in its asked-for place. */
  delivered(u: Unit): boolean {
    return (
      (u === 'corky' && this.place.corky === 'island') || (u === this.meadow && this.place[u] === 'tray')
    );
  }

  /** Level 5: the next asked-for seed not yet in its place (the corky seed first), or null when both are. */
  nextRequest(): Unit | null {
    if (this.place.corky !== 'island') return 'corky';
    return this.place[this.meadow] !== 'tray' ? this.meadow : null;
  }

  /** Level 5: true the first time a seed is chosen this round, when its close-up shows. */
  inspect(u: Unit): boolean {
    if (this.level !== 5 || this.inspected.has(u)) return false;
    this.inspected.add(u);
    return true;
  }

  /** The units not yet in the tray, in patch order. */
  get waiting(): Unit[] {
    return this.order.filter((u) => this.place[u] !== 'tray');
  }

  /** The burr on the critter's fur at level 2 (the critter and the burr are then one target). */
  get loaded(): Unit | null {
    return this.order.find((u) => this.place[u] === 'fur') ?? null;
  }

  tried(unit: Unit, carrier: Carrier): Trial | undefined {
    return this.trials.find((t) => t.unit === unit && t.carrier === carrier);
  }

  tapUnit(unit: Unit): Outcome {
    if (this.trip || this.done || !this.place[unit]) return { kind: 'none' };
    if (this.level === 1) return { kind: 'name', unit };
    if (this.level === 2) {
      if (this.place[unit] === 'fur') return this.tapCarrier('fur');
      if (this.place[unit] !== 'patch') return { kind: 'none' };
      this.place[unit] = 'fur';
      return { kind: 'load', unit };
    }
    if (this.level === 5 && this.place[unit] !== 'patch') {
      // An asked-for seed in its place does not lift; the free contrast seed resting in the meadow tray goes back first.
      if (this.delivered(unit)) return { kind: 'none' };
      this.place[unit] = 'patch';
    }
    if (this.place[unit] !== 'patch') return { kind: 'name', unit };
    if (this.chosen.unit === unit) {
      this.chosen.unit = null;
      return { kind: 'chose' };
    }
    this.chosen.unit = unit;
    if (this.chosen.carrier) return this.go(unit, this.chosen.carrier, false);
    return { kind: 'which', ask: 'helper' };
  }

  tapCarrier(carrier: Carrier): Outcome {
    if (this.trip || this.done || !this.plan.carriers.includes(carrier)) return { kind: 'none' };
    if (this.level === 1) {
      const unit = this.order[0];
      return this.go(unit, carrier, this.place[unit] === 'tray');
    }
    if (this.level === 2) {
      const unit = this.loaded;
      return unit
        ? this.go(unit, carrier, false)
        : this.waiting.length
          ? { kind: 'load-first' }
          : { kind: 'none' };
    }
    if (this.chosen.carrier === carrier) {
      this.chosen.carrier = null;
      return { kind: 'chose' };
    }
    this.chosen.carrier = carrier;
    if (this.chosen.unit) return this.go(this.chosen.unit, carrier, false);
    return { kind: 'which', ask: 'seed' };
  }

  /** Level 1's basket, out after the first arrival. */
  tapFinish(): Outcome {
    if (this.plan.finish !== 'button' || !this.arrivedOnce || this.trip || this.finished)
      return { kind: 'none' };
    this.finished = true;
    this.glow = false;
    return { kind: 'finish' };
  }

  private go(unit: Unit, carrier: Carrier, replay: boolean): Outcome {
    this.chosen = { unit: null, carrier: null };
    if (replay) this.place[unit] = 'patch';
    this.trip = { unit, carrier, arrived: travels(unit, carrier), replay };
    return { kind: 'trip', trip: this.trip };
  }

  /** The trip's animation has ended: the unit is in the tray or back on the patch, and the pairing is on the record. */
  land(): Trial | null {
    const t = this.trip;
    if (!t) return null;
    this.trip = null;
    this.place[t.unit] = t.arrived ? destination(t.carrier) : 'patch';
    if (!this.tried(t.unit, t.carrier))
      this.trials.push({ unit: t.unit, carrier: t.carrier, arrived: t.arrived });
    if (t.arrived) {
      this.arrivedOnce = true;
      this.staysInRow = 0;
      this.glow = false;
    } else if (++this.staysInRow >= 2 && (this.level === 3 || this.level === 5)) this.glow = true;
    return { unit: t.unit, carrier: t.carrier, arrived: t.arrived };
  }

  /** The next useful control, or null once the round is done or a trip runs. */
  hintAction(): Target | null {
    if (this.done || this.trip) return null;
    if (this.level === 1) return this.arrivedOnce ? { finish: true } : { carrier: 'breeze' };
    if (this.level === 2) {
      const unit = this.loaded;
      if (unit) return { carrier: carrierFor(unit) };
      return this.waiting[0] ? { unit: this.waiting[0] } : null;
    }
    const { unit, carrier } = this.chosen;
    if (this.level === 5) {
      // The corky seed, then the stream; then the meadow seed, then its helper. A wrong helper already chosen is
      // replaced first, so following the hint never runs a pairing that stays.
      const next = this.nextRequest();
      if (!next) return null;
      const want = carrierFor(next);
      if (unit === next) return { carrier: want };
      if (carrier && carrier !== want) return { carrier: want };
      return { unit: next };
    }
    if (unit) return { carrier: carrierFor(unit) };
    if (carrier && this.place[unitFor(carrier)] === 'patch') return { unit: unitFor(carrier) };
    const next = this.waiting[0];
    if (!next) return null;
    return carrier ? { carrier: carrierFor(next) } : { unit: next };
  }

  /** The support task a requested hint belongs to: the trip at levels 1–2, each seed's delivery at levels 3 and 5. */
  private task(): string | null {
    if (this.level < 3) return 'trip';
    if (this.level === 5) return this.nextRequest();
    const t = this.hintAction();
    if (!t) return null;
    if ('unit' in t) return t.unit;
    if ('carrier' in t) return this.chosen.unit ?? unitFor(t.carrier);
    return null;
  }

  /**
   * Show a hint: glow `hintAction`'s target. Counts one hint the first time per support task; a request while a glow is up,
   * or for a task already counted, counts nothing. Returns the target, or null when there is nothing to show.
   */
  askHint(): Target | null {
    const target = this.hintAction();
    if (!target) return null;
    const task = this.task();
    if (!this.glow && task && !this.hinted.has(task)) {
      this.hinted.add(task);
      this.hints++;
    }
    this.glow = true;
    return target;
  }

  /** Start again: every unit back on the patch, the board cleared; hints already counted stay. */
  restart() {
    for (const u of this.order) this.place[u] = 'patch';
    this.chosen = { unit: null, carrier: null };
    this.trials.length = 0;
    this.trip = null;
    this.arrivedOnce = false;
    this.staysInRow = 0;
    this.glow = false;
  }
}

// ----- level 4: Change one thing (docs/definitions/seed-travelers-change-one-thing.md) -----

/** A helper, or none at all (drawn as the helper's dashed empty outline). */
export type Helper = MeadowCarrier | 'none';
export interface Test {
  unit: MeadowUnit;
  helper: Helper;
}
export type Thing = 'seed' | 'helper';

export const otherUnit = (u: MeadowUnit): MeadowUnit => (u === 'plume' ? 'burr' : 'plume');
/** The known trip a question asks about: the seed with the helper that carries it. It always arrives. */
export const knownTrip = (q: MeadowCarrier): Test => ({ unit: q === 'breeze' ? 'plume' : 'burr', helper: q });
export const arrives = (t: Test): boolean => t.helper !== 'none' && travels(t.unit, t.helper);
export const sameTest = (a: Test, b: Test) => a.unit === b.unit && a.helper === b.helper;

/** The three tests that differ from the known trip: same seed with no helper, other seed with the helper, other seed with none. */
export function testCards(q: MeadowCarrier): Test[] {
  const k = knownTrip(q);
  const o = otherUnit(k.unit);
  return [
    { unit: k.unit, helper: 'none' },
    { unit: o, helper: q },
    { unit: o, helper: 'none' },
  ];
}

/** What differs between two tests (metadata, never read from the animation). */
export function changed(a: Test, b: Test): Thing[] {
  const out: Thing[] = [];
  if (a.unit !== b.unit) out.push('seed');
  if (a.helper !== b.helper) out.push('helper');
  return out;
}

/** A fair test of the question changes only the helper. */
export function isFair(q: MeadowCarrier, t: Test): boolean {
  const c = changed(knownTrip(q), t);
  return c.length === 1 && c[0] === 'helper';
}

export type TestTarget = { card: number } | { glass: true };
export type Claim = { kind: 'none' } | { kind: 'yes' } | { kind: 'not'; changed: Thing[] };

export class TestState {
  readonly known: Test;
  readonly cards: Test[];
  /** The test in the bottom table, or none. */
  bottom: Test | null = null;
  /** A comparison is running; every action but Restart waits for `land()`. */
  running = false;
  /** The comparison in the bottom table has landed, so the looking glass is out. */
  landed = false;
  /** Every card run, at most once each. */
  readonly ran: Test[] = [];
  misses = 0;
  hints = 0;
  /** A hint was counted this round (the two-miss glow or a requested one): at most one per round. */
  hintCounted = false;
  glow = false;
  finished = false;

  constructor(
    readonly question: MeadowCarrier,
    cards?: Test[],
  ) {
    this.known = knownTrip(question);
    this.cards = cards ? cards.map((c) => ({ ...c })) : testCards(question);
  }

  get fairCard(): number {
    return this.cards.findIndex((c) => isFair(this.question, c));
  }

  /** Put a card in the bottom table and start both trips. Ignored while one runs or once finished. */
  pick(i: number): Test | null {
    const t = this.cards[i];
    if (this.running || this.finished || !t) return null;
    this.bottom = t;
    this.running = true;
    this.landed = false;
    return t;
  }

  /** Both trips have ended: the known seed in the top tray, the test seed back on its hill. */
  land(): { test: Test; changed: Thing[]; arrived: boolean } | null {
    const t = this.bottom;
    if (!this.running || !t) return null;
    this.running = false;
    this.landed = true;
    if (!this.ran.some((r) => sameTest(r, t))) this.ran.push(t);
    return { test: t, changed: changed(this.known, t), arrived: arrives(t) };
  }

  get canClaim() {
    return this.landed && !this.running && !this.finished && !!this.bottom;
  }

  /** The looking glass: the round ends on the fair test; any other test is one miss, and the second starts the glow. */
  claim(): Claim {
    const t = this.bottom;
    if (!this.canClaim || !t) return { kind: 'none' };
    if (isFair(this.question, t)) {
      this.finished = true;
      this.glow = false;
      return { kind: 'yes' };
    }
    if (++this.misses >= 2 && !this.glow) {
      if (!this.hintCounted) this.hints++;
      this.hintCounted = true;
      this.glow = true;
    }
    return { kind: 'not', changed: changed(this.known, t) };
  }

  /** The fair card, or the looking glass once the fair test has landed. */
  hintAction(): TestTarget | null {
    if (this.finished || this.running) return null;
    if (this.landed && this.bottom && isFair(this.question, this.bottom)) return { glass: true };
    return { card: this.fairCard };
  }

  /** Show a hint: glow `hintAction`'s target; counts one hint at most once a round and nothing while a glow is up. */
  askHint(): TestTarget | null {
    const target = this.hintAction();
    if (!target) return null;
    if (!this.glow && !this.hintCounted) {
      this.hints++;
      this.hintCounted = true;
    }
    this.glow = true;
    return target;
  }

  /** Start again: the bottom table empty; misses and hints already counted stay. */
  restart() {
    this.bottom = null;
    this.running = false;
    this.landed = false;
    this.ran.length = 0;
    this.glow = false;
  }
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TestLayout {
  top: Box;
  bottom: Box;
  /** The three cards' centres, left to right. */
  cards: Pt[];
  glass: Pt;
}

export const CARD = 170;
export const CARD_GAP = 30;
export const GLASS = 150;
export const TABLE_H = 200;

/**
 * Level 4's two tables, three cards and the looking glass (the definition's numbers). Upright, the whole stack moves down
 * to the middle of a tall phone instead of hugging the top.
 */
export function testLayout(v: View): TestLayout {
  const row = (cx: number, y: number): Pt[] => [-1, 0, 1].map((k) => ({ x: cx + k * (CARD + CARD_GAP), y }));
  if (v.h > v.w) {
    const oy = Math.max(0, Math.round((v.h - 1024) / 2));
    return {
      top: { x: 40, y: 130 + oy, w: v.w - 80, h: TABLE_H },
      bottom: { x: 40, y: 350 + oy, w: v.w - 240, h: TABLE_H },
      cards: row(v.w / 2, 690 + oy),
      glass: { x: v.w - 100, y: 450 + oy },
    };
  }
  return {
    top: { x: 200, y: 120, w: v.w - 390, h: TABLE_H },
    bottom: { x: 200, y: 340, w: v.w - 390, h: TABLE_H },
    cards: row(v.w / 2 + 60, 650),
    glass: { x: v.w - 95, y: 440 },
  };
}

// ----- layout -----

export interface Pt {
  x: number;
  y: number;
}

export interface SeedLayout {
  ground: number;
  /** Each unit's resting spot on the patch (the hillock's top). */
  patch: Record<string, Pt>;
  hill: Pt;
  bellows: Pt;
  /** Where the critter waits (feet), and where it drops a seed at the tray. */
  critter: Pt;
  dropX: number;
  tray: Pt;
  /** Where a delivered unit rests in the tray. */
  inTray: Record<string, Pt>;
  basket: Pt;
  /** The trial board (level 3's 2×2, level 5's 3×3): its top-left corner and cell size. */
  board: Pt;
  cell: number;
  /** Level 5 (a corky seed on the hill): the stream, its island and the water wheel; null otherwise. */
  water: WaterLayout | null;
}

export interface WaterLayout {
  /** The stream's band: from `x0` to the island, `top` to `bottom`. */
  x0: number;
  top: number;
  bottom: number;
  /** The island hump's centre, and where the corky seed rests in its tray. */
  island: Pt;
  inIsland: Pt;
  /** The water wheel control's centre. */
  wheel: Pt;
}

/** Hit squares and circles, in screen units (the definition's sizes). */
export const SEED_HIT = 140;
export const BELLOWS = 150;
export const CRITTER_R = 110;
export const BASKET = 140;
export const CRITTER_SCALE = 0.62;
export const WHEEL = 150;
/** Half the island hump's width. */
export const ISLAND_HALF = 110;
/** The trial board's header band as a share of its cell (the seed and helper pictures). */
export const BOARD_HEAD = 0.8;

export function seedLayout(v: View, order: readonly Unit[]): SeedLayout {
  const portrait = v.h > v.w;
  const ground = Math.round(v.h * (portrait ? 0.62 : 0.68));
  // On a phone held upright (768 wide) the hill moves left and the tray right, so the waiting critter fits between them
  // without covering a seed or the tray; wider views keep their spacing.
  const narrow = v.w < 900;
  // Level 5's three seeds sit closer upright (docs/definitions/seed-travelers-5.md); one or two keep levels 1–4's spots.
  const three = order.length > 2;
  // (The definition's 130 gap would overlap the 140 squares, so upright they sit 140 apart, the hill at 215.)
  const hillX = narrow ? (three ? 215 : 185) : 260;
  const hill = { x: hillX, y: ground };
  const patch: Record<string, Pt> = {};
  const gap = three && narrow ? 140 : 150;
  order.forEach((u, i) => (patch[u] = { x: hillX + (i - (order.length - 1) / 2) * gap, y: ground - 70 }));
  const tray = { x: v.w - (narrow ? 128 : 220), y: ground };
  const inTray: Record<string, Pt> = {};
  order.forEach((u, i) => (inTray[u] = { x: tray.x + (i - (order.length - 1) / 2) * 80, y: ground - 30 }));
  const cell = three ? 76 : 96;
  const head = cell * BOARD_HEAD;
  const side = head + cell * (three ? 3 : 2);
  const critterX = three
    ? narrow
      ? Math.round((hillX + gap + SEED_HIT / 2 + v.w - 120) / 2)
      : 600
    : narrow
      ? Math.round((hillX + gap / 2 + SEED_HIT / 2 + tray.x - 120) / 2 + 20)
      : 600;
  // Sideways, level 5's board sits right of the waiting critter (its tap circle reaches above the board's bottom).
  const board = three
    ? {
        x: narrow ? Math.round((v.w - side) / 2) : Math.max(v.w / 2 - 20, critterX + CRITTER_R + 10),
        y: Math.max(100, ground - 500),
      }
    : { x: v.w / 2 - cell - 30, y: Math.max(110, ground - 500) };
  let water: WaterLayout | null = null;
  if (order.includes('corky')) {
    const island = narrow ? { x: v.w - 120, y: ground + 190 } : { x: v.w - 170, y: ground + 150 };
    water = {
      x0: 320,
      top: ground + 50,
      bottom: ground + 160,
      island,
      inIsland: { x: island.x, y: island.y - 52 },
      wheel: narrow ? { x: 380, y: ground + 190 } : { x: 420, y: ground + 150 },
    };
  }
  return {
    ground,
    patch,
    hill,
    bellows: { x: 120, y: ground - 230 },
    critter: { x: critterX, y: ground + 20 },
    dropX: tray.x - 40,
    tray,
    inTray,
    basket: { x: tray.x, y: ground - 190 },
    board,
    cell,
    water,
  };
}

/**
 * Where a trip has carried its unit at `t` (0 to 1), on the current layout so a resize mid-trip keeps the path. A breeze trip
 * arcs high to the tray (or, for the burr, rocks in place); a fur trip rides on the critter's back, sliding off at the start
 * for a plume.
 */
export function tripPoint(l: SeedLayout, trip: Trip, t: number): Pt {
  const from = l.patch[trip.unit];
  const to = l.inTray[trip.unit];
  if (trip.carrier === 'stream') return streamPoint(l, trip, t);
  if (trip.carrier === 'breeze') {
    if (!trip.arrived)
      return { x: from.x + Math.sin(t * Math.PI * 4) * 14 * (1 - t), y: from.y - Math.sin(t * Math.PI) * 18 };
    const lift = Math.min(260, from.y - 120);
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * lift,
    };
  }
  return { x: from.x, y: from.y };
}

/**
 * Level 5's stream trip at `t` (0 to 1). The corky seed rolls into the water by the wheel, bobs along on the ripple and is
 * lifted onto the island's tray; any other seed rolls to the water's edge, is nudged, and rolls back up onto the hill.
 */
function streamPoint(l: SeedLayout, trip: Trip, t: number): Pt {
  const from = l.patch[trip.unit];
  const w = l.water;
  if (!w) return from;
  const mid = (w.top + w.bottom) / 2;
  const entry = { x: w.wheel.x + 110, y: mid };
  const roll = (a: Pt, b: Pt, k: number): Pt => ({
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 40,
  });
  if (!trip.arrived) {
    const edge = { x: entry.x, y: w.top - 10 };
    if (t < 0.4) return roll(from, edge, t / 0.4);
    if (t < 0.6) return { x: edge.x + Math.sin(((t - 0.4) / 0.2) * Math.PI * 2) * 12, y: edge.y };
    return roll(edge, from, (t - 0.6) / 0.4);
  }
  const shore = { x: w.island.x - 120, y: mid };
  if (t < 0.25) return roll(from, entry, t / 0.25);
  if (t < 0.8) {
    const k = (t - 0.25) / 0.55;
    return { x: entry.x + (shore.x - entry.x) * k, y: mid + Math.sin(k * Math.PI * 6) * 8 };
  }
  return roll(shore, w.inIsland, (t - 0.8) / 0.2);
}
