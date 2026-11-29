import type { Rng } from '../../engine/random';
import type { Placement } from './workshop';

export type Topology = 'series' | 'parallel';

export const CONTRAST_BOARDS = {
  series: { topLeft: 'A', topRight: 'B', botLeft: null, botRight: null },
  parallel: { topLeft: 'A', topRight: 'W1', botLeft: 'B', botRight: 'W2' },
} as const satisfies Record<Topology, Placement>;

interface ContrastRound {
  boards: readonly [Topology, Topology];
  brief: 'either' | 'both';
}

export function makeContrast(rng: Rng): ContrastRound {
  return {
    boards: rng.chance(0.5) ? ['series', 'parallel'] : ['parallel', 'series'],
    brief: rng.chance(0.5) ? 'either' : 'both',
  };
}

export const contrastAnswer = ({ boards, brief }: ContrastRound) =>
  boards.indexOf(brief === 'either' ? 'parallel' : 'series');

export const hasContrast = (seen: readonly boolean[]) => Boolean(seen[1] || seen[2]);

/** Only a board choice checked after seeing a difference can be a miss. */
export function contrastCheck(round: ContrastRound, seen: readonly boolean[], selected: number | null) {
  if (!hasContrast(seen)) return 'observe';
  if (selected === null) return 'choose';
  return selected === contrastAnswer(round) ? 'right' : 'wrong';
}
