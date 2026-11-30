import type { Rng } from '../../engine/random';
import { hinted, missEvery, newTally, tally, type Tally } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

export const LEVELS: BandLevels = {
  preschool: { min: 1, max: 1 },
  prek: { min: 1, max: 2 },
  school: { min: 2, max: 3 },
};

const LEVEL_NAMES = ['Visit two flowers', 'Which flower can it help?', 'Two bees, two plans'] as const;
type Level = 1 | 2 | 3;
const levelFor = (level: number): Level => (level === 3 ? 3 : level === 2 ? 2 : 1);
export const describeLevel = (level: number) => LEVEL_NAMES[levelFor(level) - 1];

export const FLOWER_KINDS = ['star', 'bell', 'cup'] as const;
export type FlowerKind = (typeof FLOWER_KINDS)[number];

export interface Flower {
  /** The flower's seeded slot on the patch. */
  id: number;
  kind: FlowerKind;
}

export interface Trip {
  /** Every distinct flower the bee has visited, in the order it first visited. */
  load: readonly number[];
  helped: readonly number[];
}

const EMPTY_TRIP: Trip = { load: [], helped: [] };

export interface VisitResult {
  flower: Flower;
  newlyHelped: boolean;
  newPollen: boolean;
  missed: boolean;
  showHint: boolean;
}

/** Every visit gives a sip. A flower gains a pollen mark when the bee carries pollen from another flower of its kind. */
export function visit(trip: Trip, flowers: readonly Flower[], flower: Flower): Trip {
  const carryingMatch = trip.load.some((id) => id !== flower.id && flowers[id].kind === flower.kind);
  return {
    load: trip.load.includes(flower.id) ? trip.load : [...trip.load, flower.id],
    helped: carryingMatch && !trip.helped.includes(flower.id) ? [...trip.helped, flower.id] : trip.helped,
  };
}

type PlanIndex = 0 | 1;
type Plans = readonly [readonly number[], readonly number[]];

interface PlanDeal {
  plans: Plans;
  winningPlan: PlanIndex;
}

function dealPlans(flowers: readonly Flower[], kinds: readonly FlowerKind[], rng: Rng): PlanDeal {
  const [a, b, c] = kinds.map((kind) =>
    rng.shuffle(flowers.filter((flower) => flower.kind === kind).map(({ id }) => id)),
  );
  const steady = rng.shuffle(rng.chance(0.5) ? [...a, b[0]] : [a[0], a[1], ...b]);
  const hopping = rng.shuffle([a[0], b[0], c[0], rng.pick([a[1], b[1]])]);
  const winningPlan = rng.chance(0.5) ? 0 : 1;
  const plans: Plans = winningPlan === 0 ? [steady, hopping] : [hopping, steady];
  return { plans, winningPlan };
}

export type PollinatorHint =
  | { type: 'flower'; id: number }
  | { type: 'hive' }
  | { type: 'key'; kind: FlowerKind; id: number }
  | { type: 'plan'; index: PlanIndex }
  | { type: 'compare'; index: PlanIndex };

export class PollinatorRound {
  readonly level: Level;
  readonly flowers: readonly Flower[];
  readonly source?: number;
  readonly partner?: number;
  readonly plans: readonly (readonly number[])[];
  readonly winningPlan?: PlanIndex;
  readonly counts = newTally();

  private currentTrip = EMPTY_TRIP;
  private currentPlan?: PlanIndex;
  private readonly recordedTrips: [Trip | undefined, Trip | undefined] = [undefined, undefined];
  private readonly wrongFlowers = new Set<number>();
  private accepted = false;
  private complete = false;

  constructor(level: number, rng: Rng) {
    this.level = levelFor(level);
    const [a, b, c] = rng.shuffle([...FLOWER_KINDS]);
    const kinds = this.level === 1 ? [a, a] : this.level === 2 ? [a, a, b, c] : [a, a, a, b, b, c];
    this.flowers = rng.shuffle(kinds).map((kind, id) => ({ id, kind }));
    if (this.level === 2) {
      const matches = rng.shuffle(this.flowers.filter(({ kind }) => kind === a));
      [this.source, this.partner] = matches.map(({ id }) => id);
      this.currentTrip = visit(EMPTY_TRIP, this.flowers, this.flowers[this.source]);
    }
    const deal = this.level === 3 ? dealPlans(this.flowers, [a, b, c], rng) : undefined;
    this.plans = deal?.plans ?? [];
    this.winningPlan = deal?.winningPlan;
  }

  get trip(): Trip {
    return this.currentTrip;
  }

  get activePlan(): PlanIndex | undefined {
    return this.currentPlan;
  }

  get planHelped(): readonly [readonly number[] | undefined, readonly number[] | undefined] {
    return [this.recordedTrips[0]?.helped, this.recordedTrips[1]?.helped];
  }

  get readyToCompare(): boolean {
    return Boolean(this.recordedTrips[0] && this.recordedTrips[1]);
  }

  get readyToFinish(): boolean {
    return this.level === 1 ? this.trip.helped.length > 0 : this.accepted;
  }

  get finished(): boolean {
    return this.complete;
  }

  visit(id: number): VisitResult | undefined {
    const flower = this.flowers[id];
    if (!flower || this.complete || this.accepted) return;
    if (this.level === 3) {
      const plan = this.currentPlan;
      if (plan === undefined || this.plans[plan][this.trip.load.length] !== id) return;
    }
    const previous = this.trip;
    this.currentTrip = visit(previous, this.flowers, flower);
    const newlyHelped = this.trip.helped !== previous.helped;
    const newPollen = this.trip.load !== previous.load;
    if (this.level === 2 && id === this.partner) this.accepted = newlyHelped;
    const missed =
      this.level === 2 && id !== this.source && id !== this.partner && !this.wrongFlowers.has(id);
    let showHint = false;
    if (missed) {
      this.wrongFlowers.add(id);
      showHint = missEvery(this.counts);
      if (showHint) hinted(this.counts);
    }
    return { flower, newlyHelped, newPollen, missed, showHint };
  }

  startPlan(index: number): boolean {
    if (
      this.level !== 3 ||
      this.complete ||
      this.accepted ||
      this.currentPlan !== undefined ||
      (index !== 0 && index !== 1)
    ) {
      return false;
    }
    this.currentPlan = index;
    this.currentTrip = EMPTY_TRIP;
    return true;
  }

  finishPlan(): boolean {
    const plan = this.currentPlan;
    if (plan === undefined || this.trip.load.length !== this.plans[plan].length) return false;
    this.recordedTrips[plan] = this.trip;
    this.currentPlan = undefined;
    return true;
  }

  choose(index: number): { correct: boolean; showHint: boolean } | undefined {
    if (this.complete || this.accepted || this.currentPlan !== undefined || (index !== 0 && index !== 1))
      return;
    const result = this.recordedTrips[index];
    if (!result || !this.readyToCompare) return;
    if (index === this.winningPlan) {
      this.accepted = true;
      this.currentTrip = result;
      return { correct: true, showHint: false };
    }
    const showHint = missEvery(this.counts);
    if (showHint) hinted(this.counts);
    return { correct: false, showHint };
  }

  hint(): PollinatorHint | undefined {
    if (this.complete || this.accepted) return;
    hinted(this.counts);
    if (this.level === 1) {
      const unvisited = this.flowers.find(({ id }) => !this.trip.load.includes(id));
      return unvisited ? { type: 'flower', id: unvisited.id } : { type: 'hive' };
    }
    if (this.partner !== undefined) {
      return { type: 'key', kind: this.flowers[this.partner].kind, id: this.partner };
    }
    const unplayed = this.recordedTrips[0] ? 1 : 0;
    return this.readyToCompare && this.winningPlan !== undefined
      ? { type: 'compare', index: this.winningPlan }
      : { type: 'plan', index: unplayed };
  }

  /** Restart today's same deal before completion. The difficulty record still describes the whole attempt. */
  reset(): void {
    if (this.complete) return;
    const source = this.source;
    this.currentTrip =
      source === undefined ? EMPTY_TRIP : visit(EMPTY_TRIP, this.flowers, this.flowers[source]);
    this.currentPlan = undefined;
    this.recordedTrips[0] = this.recordedTrips[1] = undefined;
    this.accepted = false;
  }

  finish(): Tally | undefined {
    if (!this.readyToFinish || this.complete) return;
    this.complete = true;
    return tally(this.counts);
  }
}
