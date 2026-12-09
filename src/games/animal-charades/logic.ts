import type { Rng } from '../../engine/random';
import { HINT_AFTER } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Animal Charades (docs/definitions/animal-charades.md). Six animals, each with one signature motion that no other animal
 * shares. Level 1 deals three animals and one target; she watches the motion and points. Level 2
 * (docs/definitions/animal-charades-action.md) adds an action after the motion and deals three animal-and-action cards,
 * each wrong one matching exactly one clue. Level 3 (docs/definitions/animal-charades-four.md) deals four such cards: the
 * same animal doing something else and two other animals doing the same thing. Everything here is integers over fixed tables, so a test can walk every round.
 */
export const LEVELS: BandLevels = {
  preschool: { min: 1, max: 2 },
  prek: { min: 1, max: 3 },
  grownup: { min: 4, max: 4 },
};
/** Level 4 (docs/definitions/animal-charades-family.md): a private hand of three and a board of all eighteen cards. */
export const FAMILY_LEVEL = 4;
export const describeLevel = (level: number) =>
  level >= FAMILY_LEVEL
    ? 'Family charades: pick a card from your hand, act it out, and the others find it among all eighteen'
    : level >= 3
      ? 'Four cards: watch how it moves and what it does; three animals do the same thing'
      : level >= 2
        ? 'An animal with an action: watch how it moves and what it does, then find both'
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
  /**
   * The cards' animals, left to right: three distinct at level 1; three at level 2 and four at level 3, where two cards
   * share the target's animal.
   */
  animals: AnimalId[];
  /** Levels 2–3 only: what each card's animal is doing. */
  actions?: ActionId[];
  /** Which card the pet acts. */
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

/**
 * Every level 3 deal: the target (A doing X), the same animal doing another action Y, and two other animals B < C doing X.
 * 6 animals × 3 actions × 2 other actions × C(5, 2) pairs = 360. Cards are listed target first, then (A, Y), (B, X), (C, X).
 */
export function allFourDeals(): { animals: number[]; actions: number[] }[] {
  const out: { animals: number[]; actions: number[] }[] = [];
  for (let a = 0; a < 6; a++)
    for (let x = 0; x < 3; x++)
      for (let y = 0; y < 3; y++)
        for (let b = 0; b < 6; b++)
          for (let c = b + 1; c < 6; c++)
            if (y !== x && b !== a && c !== a) out.push({ animals: [a, a, b, c], actions: [x, y, x, x] });
  return out;
}
const FOUR_DEALS = allFourDeals();

/** One seeded round: a deal for the level, a target and a left-to-right shuffle of the cards (level 4: the fixed board). */
export function dealRound(rng: Rng, level = 1): Deal {
  // Level 4 alone: the pet acts one seeded card of the board's eighteen.
  if (level >= FAMILY_LEVEL) return boardDeal(rng.int(0, BOARD_SIZE - 1));
  if (level >= 2) {
    const base = rng.pick(level >= 3 ? FOUR_DEALS : ACTION_DEALS);
    const order = rng.shuffle(base.animals.map((_, i) => i));
    return {
      animals: order.map((i) => ANIMALS[base.animals[i]]),
      actions: order.map((i) => ACTIONS[base.actions[i]]),
      target: order.indexOf(0),
    };
  }
  const base = rng.pick(DEALS);
  const order = rng.shuffle([0, 1, 2]);
  const animals = order.map((i) => ANIMALS[base.triple[i]]);
  return { animals, target: order.indexOf(base.target) };
}

/**
 * Which clue a wrong card at levels 2–4 got right, so its line says which to watch again: `doing` for the target's animal
 * doing something else ("watch what it does"), `who` for another animal doing the target's action ("watch how it moves"),
 * and at level 4 only `neither` for another animal doing something else ("watch both"); a level 2–3 deal never has one.
 * Null for the target, with no target yet and at level 1.
 */
export function wrongKind(deal: Deal, card: number): 'doing' | 'who' | 'neither' | null {
  if (!deal.actions || card === deal.target || deal.target === NO_TARGET) return null;
  if (deal.animals[card] === deal.animals[deal.target]) return 'doing';
  return deal.actions[card] === deal.actions[deal.target] ? 'who' : 'neither';
}

// ---- level 4, Family charades --------------------------------------------------------------------------------------

/** The family round's target before the actor has chosen a hand card: nothing on the board can show it. */
export const NO_TARGET = -1;
/**
 * The board: all 18 animal-and-action cards in a fixed order, never shuffled, so a guesser can find a column or a row
 * again. Card `i` is animal `i % 6` (one column per animal, in `ANIMALS` order) doing action `floor(i / 6)` (one row per
 * action: eat, sleep, play).
 */
export const BOARD_COLUMNS = ANIMALS.length;
export const BOARD_SIZE = ANIMALS.length * ACTIONS.length;
export function boardDeal(target: number = NO_TARGET): Deal {
  const idx = Array.from({ length: BOARD_SIZE }, (_, i) => i);
  return {
    animals: idx.map((i) => ANIMALS[i % BOARD_COLUMNS]),
    actions: idx.map((i) => ACTIONS[Math.floor(i / BOARD_COLUMNS)]),
    target,
  };
}
/** The actor's private hand: three distinct board cards, left to right, from the 816 there are. */
export function dealHand(rng: Rng): number[] {
  return rng.shuffle(Array.from({ length: BOARD_SIZE }, (_, i) => i)).slice(0, 3);
}
/** Every hand as a sorted triple of board cards: C(18, 3) = 816. */
export function allHands(): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let a = 0; a < BOARD_SIZE; a++)
    for (let b = a + 1; b < BOARD_SIZE; b++) for (let c = b + 1; c < BOARD_SIZE; c++) out.push([a, b, c]);
  return out;
}
/**
 * Level 4's hint: the target's animal column (three cards), so the actor's performance still decides which. Levels 1–3
 * glow the target card itself.
 */
export function hintCards(deal: Deal): number[] {
  if (deal.target === NO_TARGET) return [];
  if (deal.animals.length < BOARD_SIZE) return [deal.target];
  const col = deal.target % BOARD_COLUMNS;
  return ACTIONS.map((_, row) => row * BOARD_COLUMNS + col);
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
  if (s.phase !== 'guess' || s.deal.target === NO_TARGET || card < 0 || card >= s.deal.animals.length)
    return s;
  if (card === s.deal.target) return { ...s, phase: 'reveal', tried: [...s.tried, card] };
  if (s.tried.includes(card)) return s;
  return { ...s, tried: [...s.tried, card], misses: s.misses + 1 };
}
/** Show me: the reveal without a guess (a hint, supported). */
export const showMe = (s: State): State =>
  s.phase === 'guess' && s.deal.target !== NO_TARGET ? { ...s, phase: 'reveal', shown: true } : s;

/** After two misses the target card glows. Before the reveal it never names the animal. */
export function hintAction(s: State): { kind: 'card'; index: number } | { kind: 'look' } | null {
  if (s.phase !== 'guess') return null;
  return s.misses >= HINT_AFTER ? { kind: 'card', index: s.deal.target } : { kind: 'look' };
}

/**
 * The pet's fixed, seeded order of guesses when she acts: the `n` dealt cards, every one once. Three cards keep the six
 * orders levels 1–2 always used, so their seeds give the same guesses; four cards take one of the 24 orders of four.
 */
export function petOrder(seed: number, n = 3): number[] {
  const k = Math.abs(Math.trunc(seed));
  if (n === 3) {
    const orders = [
      [0, 1, 2],
      [1, 2, 0],
      [2, 0, 1],
      [0, 2, 1],
      [1, 0, 2],
      [2, 1, 0],
    ];
    return orders[k % orders.length];
  }
  // The k-th permutation of 0..n-1 (factorial number system), so every order of n can come up.
  const left = Array.from({ length: n }, (_, i) => i);
  const out: number[] = [];
  let r = k;
  for (let m = n; m > 0; m--) {
    out.push(left.splice(r % m, 1)[0]);
    r = Math.floor(r / m);
  }
  return out;
}
/** The animal she acts for the pet (a dealt animal that is not the one the pet acted, so the two turns differ). */
export const actedCard = (deal: Deal): number => (deal.target + 1) % deal.animals.length;

/**
 * The ghost finger's next card in the guessing turn: one wrong card, then the right one. Levels 2 and 4's first wrong tap is the
 * same animal doing something else (the action clue); level 3's is another animal doing the same thing (the motion clue,
 * the one level 3 stretches). Level 1 taps any wrong animal first.
 */
export function botCard(deal: Deal, tried: readonly number[]): number {
  if (tried.length > 0) return deal.target;
  const wrong = deal.animals.map((_, i) => i).filter((i) => i !== deal.target);
  // Level 4's board taps a card in the target's column (the same animal doing something else), as level 2 does.
  const want = deal.animals.length === 4 ? 'who' : 'doing';
  return wrong.find((i) => wrongKind(deal, i) === want) ?? wrong[0];
}
