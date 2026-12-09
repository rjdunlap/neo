import type { Rng } from '../../engine/random';
import {
  MAX_ART_SCALE,
  MAX_DROP_SPEED,
  MAX_SPEED,
  makeSwimmer,
  STOPS,
  SWIMMER_FIELD,
  type Stop,
  type Swimmer,
} from './basics';

/** Puddle Lens levels 5–8: alive or not, sorting cells, the wall clue and why the water is green. */

// ----- levels 5–6: alive, and cells -----

/**
 * What a candidate shows at a stop that can decide something. Moving and colour are drawn but are never evidence: a drifting bubble
 * and a swimmer both move, and a green ball and a brown speck differ only in colour until the closest stop.
 */
export type Evidence =
  | 'edge'
  | 'inside'
  | 'hairs'
  | 'empty'
  | 'ragged'
  | 'boxes'
  | 'cracks'
  | 'wall'
  | 'soft-edge'
  | 'even'
  /** Level 11: something is there, with no edge detail and no inside to see even at the closest stop. */
  | 'dot';
export type CandidateId = 'swimmer' | 'green-ball' | 'mud-speck' | 'silt' | 'bubble';
export type Motion = 'swims' | 'drifts' | 'still';

export interface Candidate {
  id: CandidateId;
  alive: boolean;
  /** Evidence at stops 1–4 (index 0 is stop 1). */
  evidence: readonly (readonly Evidence[])[];
  motion: Motion;
}

/** The level-5 candidates (the definition's table, row for row). Nothing separate shows at stops 1–2. */
export const CANDIDATES: Record<CandidateId, Candidate> = {
  swimmer: {
    id: 'swimmer',
    alive: true,
    evidence: [[], [], ['edge', 'inside'], ['edge', 'inside', 'hairs']],
    motion: 'swims',
  },
  'green-ball': {
    id: 'green-ball',
    alive: true,
    evidence: [[], [], [], ['edge', 'inside']],
    motion: 'still',
  },
  'mud-speck': {
    id: 'mud-speck',
    alive: false,
    evidence: [[], [], ['ragged'], ['ragged']],
    motion: 'drifts',
  },
  silt: { id: 'silt', alive: false, evidence: [[], [], [], ['ragged']], motion: 'still' },
  bubble: {
    id: 'bubble',
    alive: false,
    evidence: [[], [], ['edge', 'empty'], ['edge', 'empty']],
    motion: 'drifts',
  },
};

export const evidenceAt = (c: CandidateId, stop: Stop): readonly Evidence[] =>
  CANDIDATES[c].evidence[stop - 1];
export const sameSet = (a: readonly Evidence[], b: readonly Evidence[]) =>
  a.length === b.length && a.every((e) => b.includes(e));
/** Alive exactly when an edge all round and parts inside show. */
export const looksAlive = (ev: readonly Evidence[]) => ev.includes('edge') && ev.includes('inside');

export type PairId = 'A' | 'B' | 'C';
/** The reviewed pairs: one alive and one not alive, both moving or both still. */
export const PAIRS: Record<PairId, readonly [CandidateId, CandidateId]> = {
  A: ['swimmer', 'mud-speck'],
  B: ['swimmer', 'bubble'],
  C: ['green-ball', 'silt'],
};
export const PAIR_IDS: readonly PairId[] = ['A', 'B', 'C'];

/** The lowest stop where the pair's evidence differs. */
export function decidingStop(pair: PairId): Stop {
  const [a, b] = PAIRS[pair];
  return STOPS.find((s) => !sameSet(evidenceAt(a, s), evidenceAt(b, s))) ?? 4;
}

export type LifeAnswer = 'alive' | 'not-alive' | 'cant-tell';
export type LifeVerdict =
  | { result: 'free'; line: 'lens.could-be' | 'lens.right-for-now' }
  | { result: 'right'; line: 'lens.alive.yes' | 'lens.alive.no' }
  | { result: 'miss'; line: 'lens.can-tell-now' | LookLine };
export type LookLine = 'lens.look.inside' | 'lens.look.empty' | 'lens.look.ragged';

/** What the companion says to point at the ringed thing's evidence, never the verdict. */
export function lookLine(c: CandidateId, stop: Stop): LookLine {
  const ev = evidenceAt(c, stop);
  return ev.includes('inside')
    ? 'lens.look.inside'
    : ev.includes('empty')
      ? 'lens.look.empty'
      : 'lens.look.ragged';
}

/** Judge an answer about the ringed candidate (0 or 1 of the pair) at a stop. Below the deciding stop nothing counts, either way. */
export function judgeLife(pair: PairId, ringed: 0 | 1, stop: Stop, answer: LifeAnswer): LifeVerdict {
  const c = PAIRS[pair][ringed];
  if (stop < decidingStop(pair))
    return answer === 'cant-tell'
      ? { result: 'free', line: 'lens.right-for-now' }
      : { result: 'free', line: 'lens.could-be' };
  if (answer === 'cant-tell') return { result: 'miss', line: 'lens.can-tell-now' };
  const alive = looksAlive(evidenceAt(c, stop));
  if ((answer === 'alive') === alive)
    return { result: 'right', line: alive ? 'lens.alive.yes' : 'lens.alive.no' };
  return { result: 'miss', line: lookLine(c, stop) };
}

/** The answer that is right at a stop, for the glow and the ghost finger. */
export const rightLife = (pair: PairId, ringed: 0 | 1, stop: Stop): LifeAnswer =>
  stop < decidingStop(pair)
    ? 'cant-tell'
    : looksAlive(evidenceAt(PAIRS[pair][ringed], stop))
      ? 'alive'
      : 'not-alive';

/** How far each level-5 speck's spot is from the middle of the drop. */
export const LIFE_SPOT = 0.4;

/** A level-5 drop: a pair, which one the companion rings, and each one's path (a still one's amplitudes are zero). */
export interface LifeDrop {
  pair: PairId;
  ringed: 0 | 1;
  paths: [Swimmer, Swimmer];
}

export function pathFor(rng: Rng, motion: Motion, i: number, r: number): Swimmer {
  // At level 5 the two sit well apart, on opposite sides of the drop, so the ring round one never takes in the other.
  if (motion === 'swims') return makeSwimmer(rng, rng.pick(['round', 'long', 'bean'] as const), i, 2, r);
  const a = Math.PI * i + rng.range(-0.4, 0.4);
  const base: Swimmer = {
    shape: 'round',
    cx: Math.cos(a) * r,
    cy: Math.sin(a) * r,
    ax: 0,
    ay: 0,
    wx: 0,
    wy: 0,
    px: 0,
    py: 0,
  };
  if (motion === 'still') return base;
  // A slow straight drift with the water, back and forth along one line.
  const d = rng.range(0, Math.PI * 2);
  const amp = rng.range(0.06, SWIMMER_FIELD - r);
  const w = (MAX_DROP_SPEED * 0.8) / amp;
  const p = rng.range(0, Math.PI * 2);
  return { ...base, ax: Math.cos(d) * amp, ay: Math.sin(d) * amp, wx: w, wy: w, px: p, py: p };
}

/**
 * Three drops, one of each pair in a shuffled order (no pair twice), with at least one ringed alive and one ringed not alive. The
 * authored round is A with the swimmer ringed, C with the silt ringed, then B.
 */
export function lifeDropsFor(rng: Rng, authored: boolean): LifeDrop[] {
  let order: PairId[];
  let rings: (0 | 1)[];
  if (authored) {
    order = ['A', 'C', 'B'];
    rings = [0, 1, rng.next() < 0.5 ? 0 : 1];
  } else {
    order = rng.shuffle([...PAIR_IDS]);
    for (;;) {
      rings = order.map(() => (rng.next() < 0.5 ? 0 : 1));
      const alive = rings.map((k, i) => CANDIDATES[PAIRS[order[i]][k]].alive);
      if (alive.includes(true) && alive.includes(false)) break;
    }
  }
  return order.map((pair, i) => {
    const [a, b] = PAIRS[pair];
    const paths: [Swimmer, Swimmer] = [
      pathFor(rng, CANDIDATES[a].motion, 0, LIFE_SPOT),
      pathFor(rng, CANDIDATES[b].motion, 1, LIFE_SPOT),
    ];
    return { pair, ringed: rings[i], paths };
  });
}

export type CellClass = 'one' | 'many' | 'not';
export type SortSampleId =
  'leaf' | 'onion-skin' | 'green-thread' | 'swimmer' | 'green-ball' | 'sand' | 'bubble' | 'mud-speck';

export interface SortSample {
  id: SortSampleId;
  cls: CellClass;
  /** The evidence that shows its class, drawn whole from the deciding stop on. */
  evidence: readonly Evidence[];
  deciding: Stop;
}

/** The level-6 samples (the definition's table, row for row). */
export const SORT_SAMPLES: Record<SortSampleId, SortSample> = {
  leaf: { id: 'leaf', cls: 'many', evidence: ['boxes'], deciding: 3 },
  'onion-skin': { id: 'onion-skin', cls: 'many', evidence: ['boxes'], deciding: 3 },
  'green-thread': { id: 'green-thread', cls: 'many', evidence: ['boxes'], deciding: 3 },
  swimmer: { id: 'swimmer', cls: 'one', evidence: ['edge', 'inside'], deciding: 3 },
  'green-ball': { id: 'green-ball', cls: 'one', evidence: ['edge', 'inside'], deciding: 4 },
  sand: { id: 'sand', cls: 'not', evidence: ['cracks'], deciding: 3 },
  bubble: { id: 'bubble', cls: 'not', evidence: ['edge', 'empty'], deciding: 3 },
  'mud-speck': { id: 'mud-speck', cls: 'not', evidence: ['ragged'], deciding: 3 },
};
export const SORT_IDS = Object.keys(SORT_SAMPLES) as SortSampleId[];
export const CLASSES: readonly CellClass[] = ['one', 'many', 'not'];

/** The evidence a sample shows at a stop: its class evidence from the deciding stop on, nothing that decides below it. */
export const sortEvidenceAt = (s: SortSampleId, stop: Stop): readonly Evidence[] =>
  stop >= SORT_SAMPLES[s].deciding ? SORT_SAMPLES[s].evidence : [];

export type SeeLine =
  'lens.see.boxes' | 'lens.see.one' | 'lens.see.empty' | 'lens.see.ragged' | 'lens.see.cracks';
/** What the view shows, said on a wrong tray and by Show a hint. */
export function seeLine(s: SortSampleId): SeeLine {
  const ev = SORT_SAMPLES[s].evidence;
  return ev.includes('boxes')
    ? 'lens.see.boxes'
    : ev.includes('inside')
      ? 'lens.see.one'
      : ev.includes('empty')
        ? 'lens.see.empty'
        : ev.includes('ragged')
          ? 'lens.see.ragged'
          : 'lens.see.cracks';
}

export type SortVerdict =
  | { result: 'free'; line: 'lens.look-closer-edges' }
  | { result: 'right'; line: 'lens.sorted.one' | 'lens.sorted.many' | 'lens.sorted.not' }
  | { result: 'miss'; line: SeeLine };

export function judgeSort(s: SortSampleId, stop: Stop, tray: CellClass): SortVerdict {
  const sample = SORT_SAMPLES[s];
  if (stop < sample.deciding) return { result: 'free', line: 'lens.look-closer-edges' };
  if (tray === sample.cls) return { result: 'right', line: `lens.sorted.${tray}` };
  return { result: 'miss', line: seeLine(s) };
}

/** Four slides, no sample twice, every class at least once, and the green ball (decided only at the closest stop). Authored: thread, swimmer, sand, green ball. */
export function sortRoundFor(rng: Rng, authored: boolean): SortSampleId[] {
  if (authored) return ['green-thread', 'swimmer', 'sand', 'green-ball'];
  const pick = (cls: CellClass, not: SortSampleId[] = []) =>
    rng.pick(SORT_IDS.filter((id) => SORT_SAMPLES[id].cls === cls && !not.includes(id)));
  const chosen: SortSampleId[] = ['green-ball', pick('many'), pick('not')];
  chosen.push(rng.pick(SORT_IDS.filter((id) => !chosen.includes(id))));
  return rng.shuffle(chosen);
}

// ----- levels 7–8: the wall clue, and why the water is green -----

/** Level 7's slides: true plant and animal cells only (no swimmer, thread or green ball, which are neither). */
export type WallSlideId = 'onion-skin' | 'leaf' | 'cheek-cells';
export type WallKind = 'plant' | 'animal';
export type WallAnswer = WallKind | 'cant-tell';

export interface WallSlide {
  id: WallSlideId;
  kind: WallKind;
  /** Evidence at stops 1–4 (index 0 is stop 1). Colour is drawn but is never evidence. */
  evidence: readonly (readonly Evidence[])[];
  colour: 'none' | 'green' | 'pale';
}

/** The level-7 slides (the definition's table, row for row). `wall` and `soft-edge` decide; `inside` shows on both and decides nothing. */
export const WALL_SLIDES: Record<WallSlideId, WallSlide> = {
  'onion-skin': {
    id: 'onion-skin',
    kind: 'plant',
    evidence: [[], [], ['wall'], ['wall', 'inside']],
    colour: 'none',
  },
  leaf: { id: 'leaf', kind: 'plant', evidence: [[], [], ['wall'], ['wall']], colour: 'green' },
  'cheek-cells': {
    id: 'cheek-cells',
    kind: 'animal',
    evidence: [[], [], ['soft-edge', 'inside'], ['soft-edge', 'inside']],
    colour: 'pale',
  },
};
export const WALL_IDS = Object.keys(WALL_SLIDES) as WallSlideId[];

/** Plant exactly when a wall shows, animal exactly when soft edges show, otherwise not yet. */
export const wallKindOf = (ev: readonly Evidence[]): WallKind | null =>
  ev.includes('wall') ? 'plant' : ev.includes('soft-edge') ? 'animal' : null;
export const wallEvidenceAt = (s: WallSlideId, stop: Stop): readonly Evidence[] =>
  WALL_SLIDES[s].evidence[stop - 1];
/** The lowest stop where the truth rule can tell. */
export const wallDeciding = (s: WallSlideId): Stop =>
  STOPS.find((stop) => wallKindOf(wallEvidenceAt(s, stop)) !== null) ?? 4;

export type WallSeeLine = 'lens.wall.see.wall' | 'lens.wall.see.no-green' | 'lens.wall.see.soft';
/** What the view shows (a wrong kind, and Show a hint), never the verdict. */
export const wallSeeLine = (s: WallSlideId): WallSeeLine =>
  WALL_SLIDES[s].kind === 'animal'
    ? 'lens.wall.see.soft'
    : WALL_SLIDES[s].colour === 'none'
      ? 'lens.wall.see.no-green'
      : 'lens.wall.see.wall';

export type WallVerdict =
  | { result: 'free'; line: 'lens.could-be' | 'lens.right-for-now' }
  | { result: 'right'; line: 'lens.wall.yes.plant' | 'lens.wall.yes.animal' }
  | { result: 'miss'; line: 'lens.wall.can-tell-now' | WallSeeLine };

/** Below the deciding stop both kinds get the same free line (never an answer key); at or above it the true kind finishes the slide. */
export function judgeWall(s: WallSlideId, stop: Stop, answer: WallAnswer): WallVerdict {
  if (stop < wallDeciding(s))
    return answer === 'cant-tell'
      ? { result: 'free', line: 'lens.right-for-now' }
      : { result: 'free', line: 'lens.could-be' };
  if (answer === 'cant-tell') return { result: 'miss', line: 'lens.wall.can-tell-now' };
  const kind = wallKindOf(wallEvidenceAt(s, stop))!;
  if (answer === kind) return { result: 'right', line: `lens.wall.yes.${kind}` };
  return { result: 'miss', line: wallSeeLine(s) };
}

/** Level 8's drops: all the same even green at stops 1–2. */
export type GreenDropId = 'green-threads' | 'green-balls' | 'green-water';
export type GreenKind = 'living' | 'all-through';
export type GreenAnswer = GreenKind | 'cant-tell';

export interface GreenDrop {
  id: GreenDropId;
  answer: GreenKind;
  evidence: readonly (readonly Evidence[])[];
}

/** The level-8 drops (the definition's table). Tiny dots, or nothing, at stop 3 decide nothing: smaller things would show nothing there too. */
export const GREEN_DROPS: Record<GreenDropId, GreenDrop> = {
  'green-threads': { id: 'green-threads', answer: 'living', evidence: [[], [], ['boxes'], ['boxes']] },
  'green-balls': { id: 'green-balls', answer: 'living', evidence: [[], [], [], ['edge', 'inside']] },
  'green-water': { id: 'green-water', answer: 'all-through', evidence: [[], [], [], ['even']] },
};
export const GREEN_IDS = Object.keys(GREEN_DROPS) as GreenDropId[];

/** Living exactly when cells show (boxes, or an edge with parts inside); all through exactly when the colour is even with no edges. */
export const greenKindOf = (ev: readonly Evidence[]): GreenKind | null =>
  ev.includes('boxes') || looksAlive(ev) ? 'living' : ev.includes('even') ? 'all-through' : null;
export const greenEvidenceAt = (d: GreenDropId, stop: Stop): readonly Evidence[] =>
  GREEN_DROPS[d].evidence[stop - 1];
export const greenDeciding = (d: GreenDropId): Stop =>
  STOPS.find((stop) => greenKindOf(greenEvidenceAt(d, stop)) !== null) ?? 4;

export type GreenSeeLine = 'lens.green.see.threads' | 'lens.green.see.balls' | 'lens.green.see.even';
export const greenSeeLine = (d: GreenDropId): GreenSeeLine =>
  d === 'green-threads'
    ? 'lens.green.see.threads'
    : d === 'green-balls'
      ? 'lens.green.see.balls'
      : 'lens.green.see.even';

export type GreenVerdict =
  | { result: 'free'; line: 'lens.could-be' | 'lens.right-for-now' }
  | { result: 'right'; line: 'lens.green.yes.living' | 'lens.green.yes.through' }
  | { result: 'miss'; line: 'lens.green.can-tell-now' | GreenSeeLine };

export function judgeGreen(d: GreenDropId, stop: Stop, answer: GreenAnswer): GreenVerdict {
  if (stop < greenDeciding(d))
    return answer === 'cant-tell'
      ? { result: 'free', line: 'lens.right-for-now' }
      : { result: 'free', line: 'lens.could-be' };
  if (answer === 'cant-tell') return { result: 'miss', line: 'lens.green.can-tell-now' };
  const kind = greenKindOf(greenEvidenceAt(d, stop))!;
  if (answer === kind)
    return { result: 'right', line: kind === 'living' ? 'lens.green.yes.living' : 'lens.green.yes.through' };
  return { result: 'miss', line: greenSeeLine(d) };
}

/** Three slides (level 7) or drops (level 8), one of each in a seeded order. Authored: onion skin, cheek cells, leaf; green balls, green water, threads. */
export function wallRoundFor(rng: Rng, authored: boolean): WallSlideId[] {
  return authored ? ['onion-skin', 'cheek-cells', 'leaf'] : rng.shuffle([...WALL_IDS]);
}
export function greenRoundFor(rng: Rng, authored: boolean): GreenDropId[] {
  return authored ? ['green-balls', 'green-water', 'green-threads'] : rng.shuffle([...GREEN_IDS]);
}

/** Level 8: the threads and balls drift with the water as one, in art units, at most this far from the middle. */
export const GREEN_DRIFT = 18;
/** The drift's angular speed: at the largest lens its fastest is under `MAX_SPEED` screen units a second. */
export const GREEN_DRIFT_W = (MAX_SPEED * 0.8) / (GREEN_DRIFT * Math.SQRT2 * MAX_ART_SCALE);

/** Seeded looks for levels 7–8: an angle for the walls, a seed for cheek outlines, threads and balls, and the drift's phase. */
export interface Looks78 {
  wallAngle: number;
  seed: number;
  phase: number;
}
export const looks78For = (rng: Rng): Looks78 => ({
  wallAngle: rng.range(-0.5, 0.5),
  seed: rng.int(1, 9999),
  phase: rng.range(0, Math.PI * 2),
});

/** Where the drifting level-8 contents sit at time `t`, in art units. */
export const greenDriftAt = (phase: number, t: number) => ({
  x: GREEN_DRIFT * Math.sin(GREEN_DRIFT_W * t + phase),
  y: GREEN_DRIFT * Math.sin(GREEN_DRIFT_W * 0.8 * t + phase * 1.7),
});
