import type { Rng } from '../../engine/random';
import { hinted, HINT_AFTER, missEvery } from '../../progress/coach';
import type { Place } from './logic';
import { VOICE } from './voice';

export type Shelf = 'moves' | 'stays';

interface SunsetCard {
  shelf: Shelf;
  place: Place;
  label: string;
  clue: string;
  outcome: string;
}

export const SUNSET_CARDS = {
  'rain-cloud': {
    shelf: 'moves',
    place: 'cloud',
    label: 'Rain cloud',
    clue: VOICE['drop.sunset.clue.rain-cloud'][0],
    outcome: VOICE['drop.sunset.outcome.rain-cloud'][0],
  },
  'river-mouth': {
    shelf: 'moves',
    place: 'river',
    label: 'River mouth',
    clue: VOICE['drop.sunset.clue.river-mouth'][0],
    outcome: VOICE['drop.sunset.outcome.river-mouth'][0],
  },
  'cold-snow': {
    shelf: 'stays',
    place: 'snow',
    label: 'Frozen peak',
    clue: VOICE['drop.sunset.clue.cold-snow'][0],
    outcome: VOICE['drop.sunset.outcome.cold-snow'][0],
  },
  'thawing-snow': {
    shelf: 'moves',
    place: 'snow',
    label: 'Melting peak',
    clue: VOICE['drop.sunset.clue.thawing-snow'][0],
    outcome: VOICE['drop.sunset.outcome.thawing-snow'][0],
  },
  'deep-ground': {
    shelf: 'stays',
    place: 'ground',
    label: 'Deep underground',
    clue: VOICE['drop.sunset.clue.deep-ground'][0],
    outcome: VOICE['drop.sunset.outcome.deep-ground'][0],
  },
  'deep-sea': {
    shelf: 'stays',
    place: 'sea',
    label: 'Deep sea',
    clue: VOICE['drop.sunset.clue.deep-sea'][0],
    outcome: VOICE['drop.sunset.outcome.deep-sea'][0],
  },
} as const satisfies Record<string, SunsetCard>;

export type CardId = keyof typeof SUNSET_CARDS;

export const SUNSET_BOARDS = {
  mountain: ['rain-cloud', 'cold-snow', 'river-mouth', 'deep-ground'],
  thaw: ['thawing-snow', 'deep-ground', 'river-mouth', 'deep-sea'],
  'two-peaks': ['cold-snow', 'thawing-snow', 'rain-cloud', 'deep-sea'],
} as const satisfies Record<string, readonly CardId[]>;

type BoardId = keyof typeof SUNSET_BOARDS;

export interface SunsetDealState {
  last?: BoardId;
  remaining?: BoardId[];
}

function repeatDeck(rng: Rng, last: BoardId): BoardId[] {
  const deck = rng.shuffle(Object.keys(SUNSET_BOARDS) as BoardId[]);
  if (deck[0] === last) [deck[0], deck[1]] = [deck[1], deck[0]];
  return deck;
}

/** The demo's authored preview leaves the live deck untouched. */
export function dealSunset(
  rng: Rng,
  previous: SunsetDealState,
  demo = false,
): { board: BoardId; cards: readonly CardId[]; next: SunsetDealState } {
  if (demo || !previous.last) {
    const board = 'mountain';
    return { board, cards: SUNSET_BOARDS[board], next: demo ? previous : { last: board } };
  }
  const [board, ...remaining] = previous.remaining?.length
    ? previous.remaining
    : repeatDeck(rng, previous.last);
  return { board, cards: rng.shuffle([...SUNSET_BOARDS[board]]), next: { last: board, remaining } };
}

interface SunsetRound {
  cards: readonly CardId[];
  assignments: readonly (Shelf | null)[];
  misses: number;
  hints: number;
  phase: 'sort' | 'reveal' | 'done' | 'replay' | 'finished';
  glow: number | null;
}

export function newSunsetRound(cards: readonly CardId[]): SunsetRound {
  return { cards, assignments: cards.map(() => null), phase: 'sort', misses: 0, hints: 0, glow: null };
}

export function assignSunset(round: SunsetRound, index: number, shelf: Shelf): SunsetRound {
  if (round.phase !== 'sort' || !round.cards[index] || round.assignments[index] === shelf) return round;
  const assignments = round.assignments.map((old, i) => (i === index ? shelf : old));
  return { ...round, assignments, glow: null };
}

/** The first card the player can still fix, in its displayed order. */
export function sunsetMismatch(round: SunsetRound): number {
  return round.cards.findIndex((card, i) => SUNSET_CARDS[card].shelf !== round.assignments[i]);
}

export function canCheckSunset(round: SunsetRound): boolean {
  return round.phase === 'sort' && !round.assignments.includes(null);
}

export function checkSunset(round: SunsetRound): SunsetRound {
  if (!canCheckSunset(round)) return round;
  const checked: SunsetRound = { ...round, phase: 'reveal', glow: null };
  if (sunsetMismatch(round) !== -1) missEvery(checked);
  return checked;
}

export function finishSunsetReveal(round: SunsetRound): SunsetRound {
  if (round.phase === 'replay') return { ...round, phase: 'done' };
  if (round.phase !== 'reveal') return round;
  const mismatch = sunsetMismatch(round);
  if (mismatch === -1) return { ...round, phase: 'done' };
  const revised: SunsetRound = {
    ...round,
    phase: 'sort',
    assignments: round.assignments.map((shelf, i) =>
      shelf === SUNSET_CARDS[round.cards[i]].shelf ? shelf : null,
    ),
  };
  if (revised.misses === HINT_AFTER) {
    revised.glow = mismatch;
    hinted(revised);
  }
  return revised;
}

export function hintSunset(round: SunsetRound): SunsetRound {
  if (round.phase !== 'sort') return round;
  const glow = sunsetMismatch(round);
  if (glow === -1) return round;
  const helped = { ...round, glow };
  hinted(helped);
  return helped;
}

export function replaySunset(round: SunsetRound): SunsetRound {
  return round.phase === 'done' ? { ...round, phase: 'replay' } : round;
}

export function finishSunset(round: SunsetRound): SunsetRound {
  return round.phase === 'done' ? { ...round, phase: 'finished' } : round;
}

export function restartSunset(round: SunsetRound): SunsetRound {
  if (round.phase !== 'sort' && round.phase !== 'done') return round;
  return { ...newSunsetRound(round.cards), misses: round.misses, hints: round.hints };
}
