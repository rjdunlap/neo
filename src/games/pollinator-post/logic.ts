import type { Rng } from '../../engine/random';
import { hinted, missEvery, newTally, tally, type Tally } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

export const LEVELS: BandLevels = {
  preschool: { min: 1, max: 1 },
  prek: { min: 1, max: 2 },
  school: { min: 2, max: 6 },
};

const LEVEL_NAMES = [
  'Visit two flowers',
  'Which flower can it help?',
  'Two bees, two plans',
  'None here',
  'Guess first',
  'Three kinds at once',
] as const;
type Level = 1 | 2 | 3 | 4 | 5 | 6;
const levelFor = (level: number): Level =>
  level === 6 ? 6 : level === 5 ? 5 : level === 4 ? 4 : level === 3 ? 3 : level === 2 ? 2 : 1;
export const describeLevel = (level: number) => LEVEL_NAMES[levelFor(level) - 1];

/** The kinds levels 1–3 and 5 deal from (and the sticker picks from). */
export const FLOWER_KINDS = ['star', 'bell', 'cup'] as const;
/** Levels 4 and 6 add `heart`, so every patch can hold three flowers of three different kinds without the bee's. */
export const ALL_KINDS = [...FLOWER_KINDS, 'heart'] as const;
export type FlowerKind = (typeof ALL_KINDS)[number];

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

/**
 * One level 4 patch. `flowers[0]` is the source next door (kind `beeKind`), shown only as the *came from* tag and never
 * tappable; `flowers[1..3]` are the patch, three different kinds. `partner` is the one flower of the bee's kind, if any.
 */
export interface Patch {
  beeKind: FlowerKind;
  flowers: readonly Flower[];
  partner?: number;
}

/** Level 4's three patches: one or two with no partner, and the bee's kind changes between patches. */
export function dealPatches(rng: Rng): Patch[] {
  const none = rng.chance(0.5) ? 1 : 2;
  const types = rng.shuffle([true, true, true].map((_, i) => i < none));
  let previous: FlowerKind | undefined;
  return types.map((noneHere) => {
    const beeKind = rng.pick(ALL_KINDS.filter((kind) => kind !== previous));
    previous = beeKind;
    const others = rng.shuffle(ALL_KINDS.filter((kind) => kind !== beeKind));
    const patch = rng.shuffle(noneHere ? others : [beeKind, ...others.slice(0, 2)]);
    const flowers = [beeKind, ...patch].map((kind, id) => ({ id, kind }));
    const partner = flowers.find(({ id, kind }) => id > 0 && kind === beeKind)?.id;
    return { beeKind, flowers, partner };
  });
}

/**
 * One level 6 patch. `flowers[0..2]` are the three sources next door (the bee's three carried kinds, never drawn or
 * tappable); `flowers[3..5]` are the patch, three different kinds: all three carried kinds, or two of them and `left`.
 */
export interface KindsPatch {
  beeKinds: readonly FlowerKind[];
  /** The one kind the bee does not carry in this patch. */
  left: FlowerKind;
  flowers: readonly Flower[];
  /** The patch flowers the bee can help (every one not of the `left` kind). */
  fitting: readonly number[];
}

/** Level 6's three patches: one or two where every flower fits, and the left-out kind changes between patches. */
export function dealKindsPatches(rng: Rng): KindsPatch[] {
  const allFit = rng.chance(0.5) ? 1 : 2;
  const types = rng.shuffle([true, true, true].map((_, i) => i < allFit));
  let previous: FlowerKind | undefined;
  return types.map((everyFits) => {
    const left = rng.pick(ALL_KINDS.filter((kind) => kind !== previous));
    previous = left;
    const beeKinds = ALL_KINDS.filter((kind) => kind !== left);
    const patch = rng.shuffle(everyFits ? [...beeKinds] : [left, ...rng.shuffle([...beeKinds]).slice(0, 2)]);
    const flowers = [...beeKinds, ...patch].map((kind, id) => ({ id, kind }));
    const fitting = flowers.filter(({ id, kind }) => id >= 3 && kind !== left).map(({ id }) => id);
    return { beeKinds, left, flowers, fitting };
  });
}

/** Level 6's first patch flower id (ids 0–2 are the sources next door). */
export const KINDS_PATCH_START = 3;

export interface VisitResult {
  flower: Flower;
  newlyHelped: boolean;
  newPollen: boolean;
  missed: boolean;
  showHint: boolean;
  /** Level 4: this visit helped the partner, which answers the patch. */
  endsPatch: boolean;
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
  | { type: 'compare'; index: PlanIndex }
  /** Level 5's guess step: both bees glow; free, never counted. */
  | { type: 'guess' }
  | { type: 'flyon'; kind: FlowerKind }
  /** Level 6: the bee's three key rows, then the next unhelped fitting flower (or the leaf arrow when `id` is absent). */
  | { type: 'kinds'; kinds: readonly FlowerKind[]; id?: number };

export class PollinatorRound {
  readonly level: Level;
  /** Level 4's three patches, in order; empty at levels 1–3. */
  readonly patches: readonly Patch[] = [];
  /** Level 6's three patches, in order; empty at other levels. */
  readonly kindsPatches: readonly KindsPatch[] = [];
  readonly plans: readonly (readonly number[])[];
  readonly winningPlan?: PlanIndex;
  readonly counts = newTally();

  private currentTrip = EMPTY_TRIP;
  private currentPlan?: PlanIndex;
  private readonly recordedTrips: [Trip | undefined, Trip | undefined] = [undefined, undefined];
  private readonly wrongFlowers = new Set<number>();
  private accepted = false;
  private complete = false;
  private dealt: readonly Flower[];
  private dealtSource?: number;
  private dealtPartner?: number;
  private patchIndex = 0;
  private ended = false;
  /** Level 4: the patches where fly on has already counted its miss (kept across Start again). */
  private readonly flyOnMissed = new Set<number>();
  /** Level 4: the kinds helped this round, one per partner patch, for the later picture. */
  private readonly helpedKinds: FlowerKind[] = [];
  /** Level 5: the card she guessed would help more, before either run. */
  private guessedPlan?: PlanIndex;

  constructor(level: number, rng: Rng) {
    this.level = levelFor(level);
    if (this.level === 4) {
      this.patches = dealPatches(rng);
      this.dealt = [];
      this.plans = [];
      this.enterPatch(0);
      return;
    }
    if (this.level === 6) {
      this.kindsPatches = dealKindsPatches(rng);
      this.dealt = [];
      this.plans = [];
      this.enterPatch(0);
      return;
    }
    const [a, b, c] = rng.shuffle([...FLOWER_KINDS]);
    const kinds = this.level === 1 ? [a, a] : this.level === 2 ? [a, a, b, c] : [a, a, a, b, b, c];
    this.dealt = rng.shuffle(kinds).map((kind, id) => ({ id, kind }));
    if (this.level === 2) {
      const matches = rng.shuffle(this.dealt.filter(({ kind }) => kind === a));
      [this.dealtSource, this.dealtPartner] = matches.map(({ id }) => id);
      this.currentTrip = visit(EMPTY_TRIP, this.dealt, this.dealt[this.dealtSource]);
    }
    const deal = this.comparing ? dealPlans(this.flowers, [a, b, c], rng) : undefined;
    this.plans = deal?.plans ?? [];
    this.winningPlan = deal?.winningPlan;
  }

  /** Levels 3 and 5: two bees fly two plan cards and she compares their pollen marks (level 5 guesses first). */
  get comparing(): boolean {
    return this.level === 3 || this.level === 5;
  }

  /** Level 5: the card she guessed, if any. */
  get guessed(): PlanIndex | undefined {
    return this.guessedPlan;
  }

  /** Level 5: a guess is still open (made or not) until the first plan starts. */
  get canGuess(): boolean {
    return (
      this.level === 5 &&
      !this.complete &&
      !this.accepted &&
      this.currentPlan === undefined &&
      !this.recordedTrips[0] &&
      !this.recordedTrips[1]
    );
  }

  /** Level 5: nothing runs until she has guessed. */
  get awaitingGuess(): boolean {
    return this.canGuess && this.guessedPlan === undefined;
  }

  /** Level 5: whether her guess matched the bee that really helped more. Read only by the finish line; never counted. */
  get guessAgreed(): boolean {
    return this.guessedPlan !== undefined && this.guessedPlan === this.winningPlan;
  }

  /** Level 5: guess (or move the guess) before any plan runs. Free whatever she picks. */
  guess(index: number): boolean {
    if (!this.canGuess || (index !== 0 && index !== 1)) return false;
    this.guessedPlan = index;
    return true;
  }

  /** The flowers on screen now. At level 4 that is the current patch (with its source at 0), and after the third patch the round's helped flowers. */
  get flowers(): readonly Flower[] {
    return this.dealt;
  }

  /** The flower the bee's starting pollen came from (levels 2 and 4). */
  get source(): number | undefined {
    return this.dealtSource;
  }

  /** The one flower the bee can help (level 2, or a level 4 partner patch). */
  get partner(): number | undefined {
    return this.dealtPartner;
  }

  /** Levels 4 and 6 play three patches with a leaf arrow to fly on. */
  get patchLevel(): boolean {
    return this.level === 4 || this.level === 6;
  }

  /** Level 6: the bee's three pollen kinds in this patch. */
  get beeKinds(): readonly FlowerKind[] {
    return this.level === 6 ? (this.kindsPatches[this.patchIndex]?.beeKinds ?? []) : [];
  }

  /** Level 6: the patch flowers the bee can help. */
  get fitting(): readonly number[] {
    return this.level === 6 ? (this.kindsPatches[this.patchIndex]?.fitting ?? []) : [];
  }

  /** Level 6: the first fitting flower not yet helped, in patch order; undefined once every one is helped. */
  get nextFitting(): number | undefined {
    return this.fitting.find((id) => !this.trip.helped.includes(id));
  }

  /** Levels 4 and 6: the patch on screen, 0–2 (3 once all three are done). */
  get patch(): number {
    return this.patchIndex;
  }

  /** Level 4: the bee's pollen kind in this patch. */
  get beeKind(): FlowerKind | undefined {
    return this.level === 4 ? this.patches[this.patchIndex]?.beeKind : undefined;
  }

  private enterPatch(index: number) {
    this.patchIndex = index;
    if (this.level === 6) {
      const patch = this.kindsPatches[index];
      if (!patch) {
        // Every patch is done: the later picture is the third patch as it stands.
        this.accepted = true;
        return;
      }
      this.dealt = patch.flowers;
      this.dealtSource = this.dealtPartner = undefined;
      this.currentTrip = patch.beeKinds.reduce(
        (trip, _, id) => visit(trip, this.dealt, this.dealt[id]),
        EMPTY_TRIP,
      );
      return;
    }
    const patch = this.patches[index];
    if (patch) {
      this.dealt = patch.flowers;
      this.dealtSource = 0;
      this.dealtPartner = patch.partner;
      this.currentTrip = visit(EMPTY_TRIP, this.dealt, this.dealt[0]);
      return;
    }
    // Every patch is done: the later picture shows the round's helped flowers, after a hidden source slot at 0.
    this.dealt = [
      { id: 0, kind: this.patches[0].beeKind },
      ...this.helpedKinds.map((kind, i) => ({ id: i + 1, kind })),
    ];
    this.dealtSource = this.dealtPartner = undefined;
    this.currentTrip = { load: [], helped: this.dealt.slice(1).map(({ id }) => id) };
    this.accepted = true;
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
    if (this.level === 4 && (id === 0 || this.patchEnded)) return;
    if (this.level === 6 && (id < KINDS_PATCH_START || this.patchEnded)) return;
    if (this.comparing) {
      const plan = this.currentPlan;
      if (plan === undefined || this.plans[plan][this.trip.load.length] !== id) return;
    }
    const previous = this.trip;
    this.currentTrip = visit(previous, this.flowers, flower);
    const newlyHelped = this.trip.helped !== previous.helped;
    const newPollen = this.trip.load !== previous.load;
    if (this.level === 2 && id === this.partner) this.accepted = newlyHelped;
    if (this.level === 4 && id === this.partner && newlyHelped) {
      this.ended = true;
      this.helpedKinds.push(flower.kind);
    }
    const wrong =
      this.level === 6
        ? flower.kind === this.kindsPatches[this.patchIndex].left
        : (this.level === 2 || this.level === 4) && id !== this.source && id !== this.partner;
    const missed = wrong && !this.wrongFlowers.has(this.wrongKey(id));
    let showHint = false;
    if (missed) {
      this.wrongFlowers.add(this.wrongKey(id));
      showHint = missEvery(this.counts);
      if (showHint) hinted(this.counts);
    }
    return { flower, newlyHelped, newPollen, missed, showHint, endsPatch: this.patchEnded };
  }

  /** A wrong flower counts once: per round at level 2, per patch at levels 4 and 6 (kept across Start again). */
  private wrongKey(id: number) {
    return this.patchIndex * 10 + id;
  }

  /**
   * The patch has been answered (level 4: the partner helped, or fly on with none here; level 6: fly on once every
   * fitting flower is helped); `nextPatch` moves on.
   */
  get patchEnded(): boolean {
    return this.ended;
  }

  /**
   * The fly on button (levels 4 and 6). It ends a patch with nothing left to help (level 4: no flower of the bee's
   * kind; level 6: every fitting flower helped); otherwise the bee stays, every ring stays, and the first such tap in
   * that patch counts a miss.
   */
  flyOn(): { ended: boolean; missed: boolean; showHint: boolean } | undefined {
    if (!this.patchLevel || this.complete || this.accepted || this.patchEnded) return;
    if (this.level === 6 ? this.nextFitting === undefined : this.partner === undefined) {
      this.ended = true;
      return { ended: true, missed: false, showHint: false };
    }
    const missed = !this.flyOnMissed.has(this.patchIndex);
    this.flyOnMissed.add(this.patchIndex);
    let showHint = false;
    if (missed) {
      showHint = missEvery(this.counts);
      if (showHint) hinted(this.counts);
    }
    return { ended: false, missed, showHint };
  }

  /** Levels 4 and 6: after an answered patch, deal in the next one (or, after the third, make the round ready to finish). */
  nextPatch(): boolean {
    if (!this.patchLevel || !this.patchEnded || this.complete) return false;
    this.ended = false;
    this.enterPatch(this.patchIndex + 1);
    return true;
  }

  startPlan(index: number): boolean {
    if (
      !this.comparing ||
      this.awaitingGuess ||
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
    if (this.complete || this.accepted || this.ended) return;
    // Level 5's guess step: any guess is fine, so this help is free.
    if (this.awaitingGuess) return { type: 'guess' };
    hinted(this.counts);
    if (this.level === 1) {
      const unvisited = this.flowers.find(({ id }) => !this.trip.load.includes(id));
      return unvisited ? { type: 'flower', id: unvisited.id } : { type: 'hive' };
    }
    if (this.level === 4) {
      const kind = this.beeKind!;
      return this.partner === undefined ? { type: 'flyon', kind } : { type: 'key', kind, id: this.partner };
    }
    if (this.level === 6) return { type: 'kinds', kinds: this.beeKinds, id: this.nextFitting };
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
    if (this.patchLevel) {
      // The same three patches from the first; counts and the wrong taps already counted are kept.
      this.helpedKinds.length = 0;
      this.ended = false;
      this.accepted = false;
      this.enterPatch(0);
      return;
    }
    const source = this.source;
    this.currentTrip =
      source === undefined ? EMPTY_TRIP : visit(EMPTY_TRIP, this.flowers, this.flowers[source]);
    this.currentPlan = undefined;
    this.recordedTrips[0] = this.recordedTrips[1] = undefined;
    this.guessedPlan = undefined;
    this.accepted = false;
  }

  finish(): Tally | undefined {
    if (!this.readyToFinish || this.complete) return;
    this.complete = true;
    return tally(this.counts);
  }
}
