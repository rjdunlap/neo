import type { Rng } from '../../engine/random';
import { HINT_AFTER } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Animal Charades (docs/definitions/animal-charades.md). Six animals, each with one signature motion that no other animal
 * shares. Level 1 deals three animals and one target; she watches the motion and points. Level 2
 * (docs/definitions/animal-charades-action.md) adds an action after the motion and deals three animal-and-action cards,
 * each wrong one matching exactly one clue. Everything here is integers over fixed tables, so a test can walk every round.
 */
export const LEVELS: BandLevels = { preschool: { min: 1, max: 2 }, prek: { min: 1, max: 2 } };
export const describeLevel = (level: number) =>
  level >= 2
    ? 'An animal with an action: watch how it moves and what it does, then find both. Each wrong card matches one clue'
    : 'Who is moving?: watch how it moves and name the animal. The pet or a friend acts; then, once, she acts for the pet';

export const ANIMALS = ['frog', 'duck', 'fish', 'bird', 'snail', 'bear'] as const;
export type AnimalId = (typeof ANIMALS)[number];
export const MOTIONS = ['hop', 'waddle', 'swish', 'flap', 'slide', 'stomp'] as const;
export type MotionId = (typeof MOTIONS)[number];

/** Each animal's one motion, by index: animal `i` moves with motion `i`. */
export const MOTION_OF: Record<AnimalId, MotionId> = {
  frog: 'hop',
  duck: 'waddle',
  fish: 'swish',
  bird: 'flap',
  snail: 'slide',
  bear: 'stomp',
};
/** The motion word the voice says: "A frog hops!" */
export const DOES: Record<AnimalId, string> = {
  frog: 'hops',
  duck: 'waddles',
  fish: 'swishes',
  bird: 'flaps',
  snail: 'slides',
  bear: 'stomps',
};

/** The pentatonic phrase played with each motion: [seconds into the motion, step from `notes.ts`]. Never says a name. */
export const PHRASE: Record<MotionId, [number, number][]> = {
  hop: [
    [0.4, 5],
    [1.6, 7],
  ],
  waddle: [
    [0.5, 1],
    [1.3, 2],
    [2.1, 1],
  ],
  swish: [
    [0.3, 4],
    [1.1, 6],
    [1.9, 4],
  ],
  flap: [
    [0.6, 8],
    [1.0, 9],
  ],
  slide: [[0.4, 1]],
  stomp: [
    [0.5, 0],
    [1.5, 0],
  ],
};

/** Level 2's three actions, open to every animal and naming none of them. */
export const ACTIONS = ['eat', 'sleep', 'play'] as const;
export type ActionId = (typeof ACTIONS)[number];
/** The action word the voice says: "This frog is eating." */
export const DOING: Record<ActionId, string> = { eat: 'eating', sleep: 'sleeping', play: 'playing' };
/** The phrase played with each action, seconds into the action (which starts when the motion ends). */
export const ACTION_PHRASE: Record<ActionId, [number, number][]> = {
  // Two quick equal notes, one per munch.
  eat: [
    [0.55, 3],
    [0.85, 3],
  ],
  // Two slow falling notes.
  sleep: [
    [0.3, 7],
    [1.2, 4],
  ],
  // Three bouncing notes, one per bounce of the ball.
  play: [
    [0.4, 6],
    [1.2, 8],
    [1.9, 6],
  ],
};

export interface Deal {
  /** Three animals, left to right: distinct at level 1; at level 2 two cards share the target's animal. */
  animals: [AnimalId, AnimalId, AnimalId];
  /** Level 2 only: what each card's animal is doing. */
  actions?: [ActionId, ActionId, ActionId];
  /** Which of the three (0–2) the pet acts. */
  target: number;
}

/** Every deal there is: 20 triples of animals, each with any of its 3 members as the target = 60 rounds. */
export function allDeals(): { triple: [number, number, number]; target: number }[] {
  const out: { triple: [number, number, number]; target: number }[] = [];
  for (let a = 0; a < 6; a++)
    for (let b = a + 1; b < 6; b++)
      for (let c = b + 1; c < 6; c++) for (let t = 0; t < 3; t++) out.push({ triple: [a, b, c], target: t });
  return out;
}
const DEALS = allDeals();

/**
 * Every level 2 deal: a target (animal A doing X), the same animal doing another action Y, and another animal B doing X.
 * 6 animals × 3 actions × 5 other animals × 2 other actions = 180. Cards are listed target first, then (A, Y), then (B, X).
 */
export function allActionDeals(): { animals: [number, number, number]; actions: [number, number, number] }[] {
  const out: { animals: [number, number, number]; actions: [number, number, number] }[] = [];
  for (let a = 0; a < 6; a++)
    for (let x = 0; x < 3; x++)
      for (let b = 0; b < 6; b++)
        for (let y = 0; y < 3; y++)
          if (b !== a && y !== x) out.push({ animals: [a, a, b], actions: [x, y, x] });
  return out;
}
const ACTION_DEALS = allActionDeals();

/** One seeded round: a deal for the level, a target and a left-to-right shuffle of the three cards. */
export function dealRound(rng: Rng, level = 1): Deal {
  if (level >= 2) {
    const base = rng.pick(ACTION_DEALS);
    const order = rng.shuffle([0, 1, 2]);
    return {
      animals: order.map((i) => ANIMALS[base.animals[i]]) as Deal['animals'],
      actions: order.map((i) => ACTIONS[base.actions[i]]) as NonNullable<Deal['actions']>,
      target: order.indexOf(0),
    };
  }
  const base = rng.pick(DEALS);
  const order = rng.shuffle([0, 1, 2]);
  const animals = order.map((i) => ANIMALS[base.triple[i]]) as Deal['animals'];
  return { animals, target: order.indexOf(base.target) };
}

/**
 * Which clue a wrong card at level 2 got right, so its line says which to watch again: `doing` for the target's animal
 * doing something else ("watch what it does"), `who` for another animal doing the target's action ("watch how it moves").
 * Null for the target and at level 1.
 */
export function wrongKind(deal: Deal, card: number): 'doing' | 'who' | null {
  if (!deal.actions || card === deal.target) return null;
  return deal.animals[card] === deal.animals[deal.target] ? 'doing' : 'who';
}

export type Phase = 'guess' | 'reveal';
export interface State {
  phase: Phase;
  deal: Deal;
  /** Cards already tried, in order. */
  tried: number[];
  misses: number;
  /** Whether the reveal came from Show me, not from her own guess. */
  shown: boolean;
}
export const startState = (deal: Deal): State => ({
  phase: 'guess',
  deal,
  tried: [],
  misses: 0,
  shown: false,
});

/** She taps a card: the right one reaches the reveal; a wrong one is a miss and she tries another. Total over every card. */
export function guess(s: State, card: number): State {
  if (s.phase !== 'guess' || card < 0 || card > 2) return s;
  if (card === s.deal.target) return { ...s, phase: 'reveal', tried: [...s.tried, card] };
  if (s.tried.includes(card)) return s;
  return { ...s, tried: [...s.tried, card], misses: s.misses + 1 };
}
/** Show me: the reveal without a guess (a hint, supported). */
export const showMe = (s: State): State => (s.phase === 'guess' ? { ...s, phase: 'reveal', shown: true } : s);

/** After two misses the target card glows. Before the reveal it never names the animal. */
export function hintAction(s: State): { kind: 'card'; index: number } | { kind: 'look' } | null {
  if (s.phase !== 'guess') return null;
  return s.misses >= HINT_AFTER ? { kind: 'card', index: s.deal.target } : { kind: 'look' };
}

/** The pet's fixed, seeded order of guesses when she acts: the three dealt animals, every one once. */
export function petOrder(seed: number): [number, number, number] {
  const orders: [number, number, number][] = [
    [0, 1, 2],
    [1, 2, 0],
    [2, 0, 1],
    [0, 2, 1],
    [1, 0, 2],
    [2, 1, 0],
  ];
  return orders[Math.abs(Math.trunc(seed)) % orders.length];
}
/** The animal she acts for the pet (a dealt animal that is not the one the pet acted, so the two turns differ). */
export const actedCard = (deal: Deal): number => (deal.target + 1) % 3;
