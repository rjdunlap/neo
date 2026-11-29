import type { Rng } from '../../engine/random';
import { CONTRAST_BOARDS, type Topology } from './contrast';
import { STATES, wsLit } from './workshop';

/**
 * Level 6, *Find a useful test* (docs/definitions/circuit-garden-lantern-workshop.md#level-6-find-a-useful-test): a covered
 * box holds the series or the parallel board, and tests of `(A, B)` decide which.
 */
export const TOPOLOGIES = ['series', 'parallel'] as const satisfies readonly Topology[];

export interface MysteryRound {
  /** The two disclosed diagrams, left to right. */
  candidates: readonly [Topology, Topology];
  /** What is really in the box: drawn apart from the order, so the screen position says nothing. */
  secret: Topology;
}

export function makeMystery(rng: Rng): MysteryRound {
  const candidates: [Topology, Topology] = rng.chance(0.5) ? ['series', 'parallel'] : ['parallel', 'series'];
  return { candidates, secret: rng.chance(0.5) ? 'series' : 'parallel' };
}

/** The box's lamp for the switch state at `row` of `STATES`. */
export const boxLit = (secret: Topology, row: number) => wsLit(CONTRAST_BOARDS[secret], STATES[row]);

/** Test results by `STATES` row: `null` until that state is tested. */
export type Evidence = readonly (boolean | null)[];

export const noEvidence = (): (boolean | null)[] => [null, null, null, null];

/** Whether a candidate agrees with every recorded test. */
const agrees = (topology: Topology, evidence: Evidence) =>
  evidence.every((lit, row) => lit === null || boxLit(topology, row) === lit);

export const consistentCandidates = (evidence: Evidence) => TOPOLOGIES.filter((t) => agrees(t, evidence));

export const isDistinguished = (evidence: Evidence) => consistentCandidates(evidence).length === 1;

/** A test both candidates answer alike: both switches open, or both closed. It narrows nothing. */
export const uninformative = (row: number) => boxLit('series', row) === boxLit('parallel', row);

/** The first recorded test a candidate disagrees with, or null. */
export const contradiction = (topology: Topology, evidence: Evidence) => {
  const row = evidence.findIndex((lit, i) => lit !== null && boxLit(topology, i) !== lit);
  return row < 0 ? null : row;
};

/**
 * Only a choice that contradicts the evidence is a miss; while both circuits still fit, Check only nudges. The secret
 * always fits what the box did, so `'wrong'` needs a test that told them apart.
 */
export function mysteryCheck(evidence: Evidence, selected: Topology | null) {
  if (!isDistinguished(evidence)) return 'observe';
  if (selected === null) return 'choose';
  return contradiction(selected, evidence) === null ? 'right' : 'wrong';
}
