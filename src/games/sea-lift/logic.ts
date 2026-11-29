import type { Rng } from '../../engine/random';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Sea Lift: a glass lift runs from a cliff ledge in the sky to the sea floor, and the water line is zero. Stops are the
 * integers −5..5, counted from the water both ways (level 1), rides pass through it (level 2), and lower is less even when
 * the number looks bigger (level 3). Order is drawn as height, to scale, so a wrong stop is visibly wrong. Level 4 asks how many
 * stops apart two friends are (the distance across zero, on number cards) and level 5 asks for a friend's twin, the same
 * distance from the water on the other side (opposites; the dock is its own twin). Level 6 (grown-ups) reads a ride log of
 * three or four legs up and down: where a friend ends, then where a friend got on (signed sums and their reverse).
 */

export const TOP = 5;
export const STOPS = [5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5] as const;

export const LEVELS: BandLevels = { school: { min: 1, max: 5 }, grownup: { min: 6, max: 6 } };

export type LevelId = 1 | 2 | 3 | 4 | 5 | 6;
export interface Plan {
  id: LevelId;
  name: string;
}
export const PLANS: readonly Plan[] = [
  { id: 1, name: 'Up or down? Stops from the water' },
  { id: 2, name: 'Through the water: rides that cross zero' },
  { id: 3, name: 'Deepest first: order heights across the water' },
  { id: 4, name: 'How far? Count the stops between two friends across the water' },
  { id: 5, name: 'Twin stops: the same distance from the water on the other side' },
  {
    id: 6,
    name: 'The ride log: follow legs up and down to where a friend ends, or back to where one got on',
  },
];
export const planFor = (level: number): Plan =>
  PLANS[Math.max(0, Math.min(PLANS.length - 1, Math.round(level) - 1))];

/** Friends who live above the water (critters) and below it (sea friends). */
export type LandFriend = 'duck' | 'cat' | 'bunny' | 'pig';
export type SeaFriend = 'fish' | 'turtle' | 'penguin';
export type Friend = LandFriend | SeaFriend;
export const LAND_FRIENDS: readonly LandFriend[] = ['duck', 'cat', 'bunny', 'pig'];
export const SEA_FRIENDS: readonly SeaFriend[] = ['fish', 'turtle', 'penguin'];

/** A ride: level 1 always starts at the dock (0); level 2 starts on one side of the water and ends on the other. */
export interface Ride {
  friend: Friend;
  from: number;
  to: number;
  /** Level 6: the log's legs, signed (up is +); `to` is `from` plus their sum. */
  legs?: readonly number[];
  /** Level 6: the friend is at `to` and asks where they got on (the answer is `from`). */
  back?: boolean;
}
/** Level 3: three friends at different stops, picked up deepest or highest first. */
export interface PickCase {
  mode: 'deepest' | 'highest';
  friends: { friend: Friend; stop: number }[];
}
/** Level 4: two friends at two stops; the answer is how many stops apart they are, offered on three number cards. */
export interface HowFar {
  from: { friend: Friend; stop: number };
  to: { friend: Friend; stop: number };
  cards: [number, number, number];
}
/** Level 5: a friend rides at a stop; the answer is the twin's stop, the same distance from the water on the other side. */
export interface Twin {
  friend: Friend;
  stop: number;
}
export type Item =
  | { kind: 'ride'; ride: Ride }
  | { kind: 'pick'; pick: PickCase }
  | { kind: 'howfar'; howfar: HowFar }
  | { kind: 'twin'; twin: Twin };

/* Words --------------------------------------------------------------------------------------------- */

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const word = (n: number) => WORDS[Math.abs(n)] ?? String(Math.abs(n));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A stop's spoken name: "the water", "three above the water", "two below the water". Never a bare sign. */
export function stopName(stop: number, capital = false): string {
  const s = stop === 0 ? 'the water' : `${word(stop)} ${stop > 0 ? 'above' : 'below'} the water`;
  return capital ? cap(s) : s;
}
/** The numeral on a landing: 3 above, −3 below (a true minus sign), 0 at the dock. */
export const numeral = (stop: number) => (stop < 0 ? `−${-stop}` : String(stop));

/** Every stop a ride passes, after its start, in order. */
export function path(from: number, to: number): number[] {
  const out: number[] = [],
    dir = Math.sign(to - from);
  for (let s = from + dir; dir !== 0 && s !== to + dir; s += dir) out.push(s);
  return out;
}
export const crossesZero = (r: { from: number; to: number }) => Math.sign(r.from) * Math.sign(r.to) < 0;

/** The ride counted aloud: "One, two, the water, four" — the water is named where the lift passes it. */
export function countAloud(from: number, to: number): string {
  return cap(
    path(from, to)
      .map((s, i) => (s === 0 ? 'the water' : word(i + 1)))
      .join(', '),
  );
}

/** What a friend asks: level 1 names the stop ("three above the water"), level 2 only the count and direction ("five down"). */
export function request(
  level: LevelId,
  ride: Ride,
): {
  line: 'sealift.ask.up' | 'sealift.ask.down' | 'sealift.ride.up' | 'sealift.ride.down';
  n: string;
  up: boolean;
  count: number;
} {
  const d = ride.to - ride.from,
    up = d > 0,
    count = Math.abs(d);
  const line =
    level === 1 ? (up ? 'sealift.ask.up' : 'sealift.ask.down') : up ? 'sealift.ride.up' : 'sealift.ride.down';
  return { line, n: word(count), up, count };
}

/* Rounds -------------------------------------------------------------------------------------------- */

const friendFor = (rng: Rng, stop: number): Friend =>
  stop > 0 ? rng.pick(LAND_FRIENDS) : rng.pick(SEA_FRIENDS);

export function level1(rng: Rng): Ride[] {
  for (;;) {
    const stops: number[] = [];
    while (stops.length < 5) {
      const s = rng.int(1, 5) * (rng.chance(0.5) ? 1 : -1);
      if (s !== stops[stops.length - 1]) stops.push(s);
    }
    if (stops.filter((s) => s > 0).length >= 2 && stops.filter((s) => s < 0).length >= 2) {
      return stops.map((to) => ({ friend: friendFor(rng, to), from: 0, to }));
    }
  }
}

export function level2(rng: Rng): Ride[] {
  for (;;) {
    const rides: Ride[] = [];
    while (rides.length < 5) {
      const s = rng.int(1, 4) * (rng.chance(0.5) ? 1 : -1);
      const options: number[] = [];
      for (let to = -TOP; to <= TOP; to++) if (to !== 0 && Math.sign(to) !== Math.sign(s)) options.push(to);
      const to = rng.pick(options);
      const last = rides[rides.length - 1];
      if (last && last.from === s && last.to === to) continue;
      rides.push({ friend: friendFor(rng, s), from: s, to });
    }
    if (rides.filter((r) => r.from > 0).length >= 2 && rides.filter((r) => r.from < 0).length >= 2)
      return rides;
  }
}

function pickCase(rng: Rng, mode: PickCase['mode'], above: boolean): PickCase {
  for (;;) {
    const below = rng.shuffle([-1, -2, -3, -4, -5]).slice(0, above ? 2 : 3);
    const stops = above ? [...below, rng.int(1, 5)] : below;
    const friends = rng.shuffle(stops.map((stop) => ({ friend: friendFor(rng, stop), stop })));
    if (new Set(friends.map((f) => f.friend)).size === 3) return { mode, friends };
  }
}

export function level3(rng: Rng): PickCase[] {
  const modes = rng.shuffle<PickCase['mode']>([
    'deepest',
    'highest',
    rng.pick(['deepest', 'highest'] as const),
  ]);
  const withAbove = rng.int(0, 2);
  return modes.map((m, i) => pickCase(rng, m, i === withAbove || rng.chance(0.4)));
}

/* Level 6: the ride log ----------------------------------------------------------------------------- */

/** Every stop the log visits after its start, leg by leg. */
export const legStops = (from: number, legs: readonly number[]) =>
  legs.reduce<number[]>((out, d) => [...out, (out.at(-1) ?? from) + d], []);
/** How many times a log crosses the water (passing through zero to the other side). */
export function crossings(from: number, legs: readonly number[]): number {
  let n = 0,
    side = Math.sign(from);
  for (const stop of legStops(from, legs)) {
    const sign = Math.sign(stop);
    if (sign !== 0 && side !== 0 && sign !== side) n++;
    if (sign !== 0) side = sign;
  }
  return n;
}
/** The log in words: "up three, down seven, up two". */
export const legWords = (legs: readonly number[]) =>
  legs.map((d) => `${d > 0 ? 'up' : 'down'} ${word(d)}`).join(', ');

/**
 * A fair log: legs that alternate up and down, every stop on the shaft (−5..5) and never the water mid-ride, at least two
 * crossings of the water, and an end that is neither the start nor what adding the legs without their directions would give.
 */
export function fairLog(from: number, legs: readonly number[]): boolean {
  const stops = legStops(from, legs);
  const end = stops.at(-1)!;
  if (stops.some((s) => Math.abs(s) > TOP)) return false;
  if (stops.slice(0, -1).includes(0)) return false;
  if (legs.some((d, i) => d === 0 || (i > 0 && Math.sign(d) === Math.sign(legs[i - 1])))) return false;
  if (crossings(from, legs) < 2) return false;
  const unsigned = from + legs.reduce((a, d) => a + Math.abs(d), 0);
  return end !== from && end !== unsigned && end !== -unsigned;
}

/** Five logs: three "where do I end?" (three, three and four legs of 1 to 8), then two "where did I get on?" (four legs). */
export function level6(rng: Rng): Ride[] {
  const out: Ride[] = [];
  const sizes = [3, 3, 4, 4, 4];
  while (out.length < 5) {
    const n = sizes[out.length];
    const from = rng.int(1, 5) * (rng.chance(0.5) ? 1 : -1);
    const first = rng.chance(0.5) ? 1 : -1;
    const legs = Array.from({ length: n }, (_, i) => (i % 2 === 0 ? first : -first) * rng.int(1, 8));
    if (!fairLog(from, legs)) continue;
    const to = legStops(from, legs).at(-1)!;
    const back = out.length >= 3;
    const last = out.at(-1);
    if (last && answerOf(last) === (back ? from : to)) continue;
    out.push({ friend: friendFor(rng, back ? to : from), from, to, legs, back });
  }
  return out;
}
/** A ride's answer: where it ends, or for a ride asked backwards, where it began. */
export const answerOf = (r: Ride) => (r.back ? r.from : r.to);

/* Level 4: how far ---------------------------------------------------------------------------------- */

export const howFarAnswer = (c: { from: { stop: number }; to: { stop: number } }) =>
  Math.abs(c.from.stop - c.to.stop);
export const sameSide = (c: { from: { stop: number }; to: { stop: number } }) =>
  Math.sign(c.from.stop) === Math.sign(c.to.stop);

/**
 * The three cards: the answer; the magnitude mistake (across the water, the difference of the numerals as if the water were
 * not there, "4 − 3 = 1"; on one side, their sum); and the both-ends mistake (one more than the answer, counting both friends'
 * landings rather than the rides between them). Distinct by construction: see the definition's card table.
 */
export function howFarCards(
  from: number,
  to: number,
): { right: number; magnitude: number; bothEnds: number } {
  const right = Math.abs(from - to),
    a = Math.abs(from),
    b = Math.abs(to);
  const magnitude = Math.sign(from) === Math.sign(to) ? a + b : Math.abs(a - b);
  return { right, magnitude, bothEnds: right + 1 };
}

function howFarCase(rng: Rng, from: number, to: number): HowFar {
  const k = howFarCards(from, to);
  const cards = rng.shuffle([k.right, k.magnitude, k.bothEnds]) as [number, number, number];
  const fromFriend = friendFor(rng, from);
  let toFriend = friendFor(rng, to);
  while (toFriend === fromFriend) toFriend = friendFor(rng, to);
  return { from: { friend: fromFriend, stop: from }, to: { friend: toFriend, stop: to }, cards };
}

/** Five cases: at least four across the water (opposite sides, different distances), at most one with both friends below it, never first. */
export function level4(rng: Rng): HowFar[] {
  for (;;) {
    const cases: HowFar[] = [];
    const sideCase = rng.chance(0.7) ? rng.int(1, 4) : -1;
    while (cases.length < 5) {
      let from: number, to: number;
      if (cases.length === sideCase) {
        from = -rng.int(1, 5);
        to = -rng.int(1, 5);
        if (from === to) continue;
      } else {
        from = rng.int(1, 5) * (rng.chance(0.5) ? 1 : -1);
        to = -Math.sign(from) * rng.int(1, 5);
        if (Math.abs(from) === Math.abs(to)) continue;
      }
      const last = cases[cases.length - 1];
      if (last && howFarAnswer(last) === Math.abs(from - to)) continue;
      cases.push(howFarCase(rng, from, to));
    }
    if (cases.some((c) => c.from.stop > 0) && cases.some((c) => c.from.stop < 0)) return cases;
  }
}

/* Level 5: twins ------------------------------------------------------------------------------------ */

/** Five friends: exactly one at the dock (never first), at least two above and two below, the four others at four different distances. */
export function level5(rng: Rng): Twin[] {
  for (;;) {
    const distances = rng.shuffle([1, 2, 3, 4, 5]).slice(0, 4);
    const stops = distances.map((d) => d * (rng.chance(0.5) ? 1 : -1));
    if (stops.filter((s) => s > 0).length < 2 || stops.filter((s) => s < 0).length < 2) continue;
    stops.splice(rng.int(1, 4), 0, 0);
    return stops.map((stop) => ({
      friend: stop === 0 ? rng.pick([...LAND_FRIENDS, ...SEA_FRIENDS]) : friendFor(rng, stop),
      stop,
    }));
  }
}

/** The first round of each level, authored so the how-to card and its demonstration open on the same story. */
export const AUTHORED: Record<LevelId, Item[]> = {
  1: [
    { friend: 'duck', from: 0, to: 3 },
    { friend: 'fish', from: 0, to: -2 },
    { friend: 'cat', from: 0, to: 4 },
    { friend: 'turtle', from: 0, to: -5 },
    { friend: 'penguin', from: 0, to: -1 },
  ].map((ride) => ({ kind: 'ride' as const, ride: ride as Ride })),
  2: [
    { friend: 'bunny', from: 2, to: -3 },
    { friend: 'turtle', from: -1, to: 3 },
    { friend: 'penguin', from: -2, to: 2 },
    { friend: 'cat', from: 1, to: -4 },
    { friend: 'fish', from: -3, to: 1 },
  ].map((ride) => ({ kind: 'ride' as const, ride: ride as Ride })),
  3: [
    {
      mode: 'deepest',
      friends: [
        { friend: 'fish', stop: -5 },
        { friend: 'penguin', stop: -2 },
        { friend: 'cat', stop: 3 },
      ],
    },
    {
      mode: 'highest',
      friends: [
        { friend: 'turtle', stop: -1 },
        { friend: 'duck', stop: 4 },
        { friend: 'fish', stop: -4 },
      ],
    },
    {
      mode: 'deepest',
      friends: [
        { friend: 'bunny', stop: 2 },
        { friend: 'penguin', stop: -3 },
        { friend: 'fish', stop: -1 },
      ],
    },
  ].map((pick) => ({ kind: 'pick' as const, pick: pick as PickCase })),
  // The definition's card table, rows 1–5: answers 7, 6, 7, 3, 5, the right card in every position, one same-side case fourth.
  4: [
    { from: { friend: 'fish', stop: -3 }, to: { friend: 'duck', stop: 4 }, cards: [1, 7, 8] },
    { from: { friend: 'penguin', stop: -1 }, to: { friend: 'bunny', stop: 5 }, cards: [6, 4, 7] },
    { from: { friend: 'cat', stop: 2 }, to: { friend: 'turtle', stop: -5 }, cards: [3, 8, 7] },
    { from: { friend: 'fish', stop: -5 }, to: { friend: 'penguin', stop: -2 }, cards: [4, 3, 7] },
    { from: { friend: 'pig', stop: 3 }, to: { friend: 'fish', stop: -2 }, cards: [5, 1, 6] },
  ].map((howfar) => ({ kind: 'howfar' as const, howfar: howfar as HowFar })),
  6: [
    { friend: 'duck', from: 2, to: -1, legs: [-5, 6, -4] },
    { friend: 'bunny', from: 1, to: -4, legs: [-3, 6, -8] },
    { friend: 'cat', from: 4, to: -2, legs: [-7, 5, -7, 3] },
    { friend: 'penguin', from: -1, to: -2, legs: [5, -8, 6, -4], back: true },
    { friend: 'duck', from: -2, to: 3, legs: [6, -7, 8, -2], back: true },
  ].map((ride) => ({ kind: 'ride' as const, ride: ride as Ride })),
  5: [
    { friend: 'duck', stop: 4 },
    { friend: 'fish', stop: -2 },
    { friend: 'cat', stop: 5 },
    { friend: 'turtle', stop: 0 },
    { friend: 'penguin', stop: -3 },
  ].map((twin) => ({ kind: 'twin' as const, twin: twin as Twin })),
};

export function makeRound(level: LevelId, rng: Rng, authored: boolean): Item[] {
  if (authored) return AUTHORED[level];
  if (level === 1) return level1(rng).map((ride) => ({ kind: 'ride', ride }));
  if (level === 2) return level2(rng).map((ride) => ({ kind: 'ride', ride }));
  if (level === 4) return level4(rng).map((howfar) => ({ kind: 'howfar', howfar }));
  if (level === 5) return level5(rng).map((twin) => ({ kind: 'twin', twin }));
  if (level === 6) return level6(rng).map((ride) => ({ kind: 'ride', ride }));
  return level3(rng).map((pick) => ({ kind: 'pick', pick }));
}

/** A case's friends in the order asked: lowest first for deepest, highest first for highest. */
export const pickOrder = (c: PickCase) =>
  [...c.friends].sort((a, b) => (c.mode === 'deepest' ? a.stop - b.stop : b.stop - a.stop));

/* Play ---------------------------------------------------------------------------------------------- */

export interface RoundState {
  level: LevelId;
  items: Item[];
  /** The request or case in play. */
  index: number;
  /** Level 3: stops already picked up in this case. */
  picked: number[];
  /** Where the lift is. */
  car: number;
  /** Distinct wrong stops tapped for the request in play (a request at level 3 is one pick-up); at level 4, the dimmed cards' values. */
  wrong: number[];
  /** The right stop glows for the request in play (after two misses or Show a hint); counted once per request. */
  hinted: boolean;
  misses: number;
  hints: number;
  done: boolean;
}

export function roundState(level: LevelId, items: Item[]): RoundState {
  const s: RoundState = {
    level,
    items,
    index: 0,
    picked: [],
    car: 0,
    wrong: [],
    hinted: false,
    misses: 0,
    hints: 0,
    done: false,
  };
  s.car = startStop(s);
  return s;
}

/** Where the lift waits at the start of the item in play: the dock at levels 1 and 3, the friend's stop at levels 2, 4 and 5. */
export function startStop(s: RoundState): number {
  const it = s.items[s.index];
  if (!it) return 0;
  return it.kind === 'ride'
    ? it.ride.back
      ? it.ride.to
      : it.ride.from
    : it.kind === 'howfar'
      ? it.howfar.from.stop
      : it.kind === 'twin'
        ? it.twin.stop
        : 0;
}

/** The answer now: the right stop, or at level 4 the right card's value (a count of stops, never a stop). */
export function hintFor(s: RoundState): number {
  const it = s.items[s.index];
  if (!it) return s.car;
  if (it.kind === 'ride') return answerOf(it.ride);
  if (it.kind === 'howfar') return howFarAnswer(it.howfar);
  if (it.kind === 'twin') return it.twin.stop === 0 ? 0 : -it.twin.stop;
  return pickOrder(it.pick)[s.picked.length].stop;
}

/** Where the lift ends when the item in play is answered: the other friend's stop at level 4, otherwise the answer. */
export function arrivalStop(s: RoundState): number {
  const it = s.items[s.index];
  return it?.kind === 'howfar' ? it.howfar.to.stop : hintFor(s);
}

export type Check =
  | { kind: 'right'; stop: number }
  | { kind: 'wrong'; stop: number; right: number; counted: boolean; support: boolean }
  | { kind: 'ignore' };

/**
 * What a tap means: a landing's stop, or at level 4 a card's value. Never a miss: the stop the lift is at (at level 5 the
 * friend's own stop, unless the friend is at the dock, which is its own twin), an empty landing or a friend already aboard at
 * level 3, a card not offered or already dimmed. Level 4 never needs the supported finish: two dimmed cards leave only the right one.
 */
export function check(s: RoundState, stop: number): Check {
  if (s.done || !Number.isInteger(stop)) return { kind: 'ignore' };
  const it = s.items[s.index];
  const right = hintFor(s);
  if (it.kind === 'howfar') {
    if (!it.howfar.cards.includes(stop) || s.wrong.includes(stop)) return { kind: 'ignore' };
    if (stop === right) return { kind: 'right', stop };
    return { kind: 'wrong', stop, right, counted: true, support: false };
  }
  if (Math.abs(stop) > TOP) return { kind: 'ignore' };
  if (it.kind === 'pick') {
    if (!it.pick.friends.some((f) => f.stop === stop) || s.picked.includes(stop)) return { kind: 'ignore' };
  } else if (stop === s.car && stop !== right) return { kind: 'ignore' };
  if (stop === right) return { kind: 'right', stop };
  const counted = !s.wrong.includes(stop);
  return { kind: 'wrong', stop, right, counted, support: counted && s.wrong.length + 1 >= 3 };
}

/** Show the glow: once per request, and it counts as a hint. */
export function giveHint(s: RoundState): boolean {
  if (s.done || s.hinted) return false;
  s.hinted = true;
  s.hints++;
  return true;
}

/** Apply a checked tap. A wrong stop counts once per request; two make the glow (a hint); a third gets the supported finish. */
export function apply(s: RoundState, c: Check) {
  if (c.kind === 'ignore') return;
  if (c.kind === 'wrong') {
    if (!c.counted) return;
    s.wrong.push(c.stop);
    s.misses++;
    if (s.wrong.length >= 2) giveHint(s);
    if (!c.support) {
      if (s.items[s.index].kind === 'pick') s.car = c.stop;
      return;
    }
  }
  advance(s);
}

/** The right stop is reached (by her tap or the supported finish). */
function advance(s: RoundState) {
  const it = s.items[s.index],
    right = hintFor(s);
  s.wrong = [];
  s.hinted = false;
  s.car = arrivalStop(s);
  if (it.kind === 'pick') {
    s.picked.push(right);
    if (s.picked.length < it.pick.friends.length) return;
    s.picked = [];
  }
  s.index++;
  if (s.index >= s.items.length) s.done = true;
  else if (s.items[s.index].kind !== 'pick') s.car = startStop(s);
}

/* Layout -------------------------------------------------------------------------------------------- */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface ShaftLayout {
  /** Even pitch between neighbouring stops: the scale is the point. */
  pitch: number;
  shaftX: number;
  /** Height of each stop on the shaft. */
  stopY: (stop: number) => number;
  /** Each landing's box, keyed by stop: even stops left of the shaft, odd stops right. */
  landings: Map<number, Box>;
  car: { w: number; h: number };
  /** The friend's request card, left of the shaft and clear of the home and help buttons and the guide. */
  card: Box;
}

export const LANDING = { w: 130, h: 110 };
export const MIN_PITCH = 56;
const MAX_PITCH = 90;
const MARGIN = 20;
/** The home and help buttons (top-left) and the guide pet (bottom-left), kept clear. */
export const HOME_BOX: Box = { x: 0, y: 0, w: 130, h: 210 };
export const PET_CORNER = 240;

/** Upright, the request card (and level 4's number cards below it) stand on the sand under the shaft: this tall a strip. */
export const UPRIGHT_CARD_ZONE = 170 + 16 + 110;
const UPRIGHT_PITCH = 110;

/**
 * Upright (taller than wide), the shaft runs down the middle of the tall screen and the request card stands on the sand below
 * it, centred, instead of squeezing into the narrow strip left of the shaft. Null when the shaft would need a pitch under
 * `MIN_PITCH`, so the sideways plan is used instead.
 */
function uprightShaft(v: { w: number; h: number }): ShaftLayout | null {
  const top = 200;
  const zoneTop = v.h - MARGIN - UPRIGHT_CARD_ZONE;
  const pitch = Math.min(UPRIGHT_PITCH, (zoneTop - 70 - top) / (2 * TOP));
  if (pitch < MIN_PITCH) return null;
  const shaftX = Math.round(v.w / 2 + 20);
  const stopY = (stop: number) => top + (TOP - stop) * pitch;
  const landings = new Map<number, Box>();
  for (const stop of STOPS) {
    const left = stop % 2 === 0;
    const cx = shaftX + (left ? -1 : 1) * (60 + LANDING.w / 2);
    landings.set(stop, { x: cx - LANDING.w / 2, y: stopY(stop) - LANDING.h / 2, w: LANDING.w, h: LANDING.h });
  }
  const card: Box = { x: shaftX - 150, y: zoneTop, w: 300, h: 220 };
  return { pitch, shaftX, stopY, landings, car: { w: 92, h: Math.min(96, pitch * 1.45) }, card };
}

export function shaftLayout(v: { w: number; h: number }): ShaftLayout | null {
  if (v.h > v.w) {
    const up = uprightShaft(v);
    if (up) return up;
  }
  const pitch = Math.min(MAX_PITCH, (v.h - 2 * MARGIN - LANDING.h) / (2 * TOP));
  if (pitch < MIN_PITCH) return null;
  const shaftX = Math.round(Math.max(v.w * 0.62, 470));
  const mid = v.h / 2;
  const stopY = (stop: number) => mid - stop * pitch;
  const landings = new Map<number, Box>();
  for (const stop of STOPS) {
    const left = stop % 2 === 0;
    const cx = shaftX + (left ? -1 : 1) * (60 + LANDING.w / 2);
    landings.set(stop, { x: cx - LANDING.w / 2, y: stopY(stop) - LANDING.h / 2, w: LANDING.w, h: LANDING.h });
  }
  const cardW = Math.min(300, shaftX - 60 - LANDING.w - 30 - 160);
  const card: Box = { x: 160, y: Math.max(HOME_BOX.h - 60, mid - 260), w: cardW, h: 220 };
  return { pitch, shaftX, stopY, landings, car: { w: 92, h: Math.min(96, pitch * 1.45) }, card };
}

/** The level-4 request card is shorter, so the three number cards fit in a column below it. */
export const HOWFAR_CARD_H = 170;
export const NUMBER_CARD = { w: 140, h: 110, gap: 16 };

/**
 * Level 4's three number cards: a column below the shortened request card, in the free space left of the even landings, clear
 * of the home box, the guide's corner and every landing. Like `shaftLayout`, null rather than shrink.
 */
export function cardLayout(v: { w: number; h: number }): { card: Box; cards: [Box, Box, Box] } | null {
  const L = shaftLayout(v);
  if (!L) return null;
  const card: Box = { ...L.card, h: HOWFAR_CARD_H };
  if (v.h > v.w && L.card.y > L.stopY(-TOP)) {
    // Upright: the three cards in a row under the request card, centred on the shaft.
    const row = 3 * NUMBER_CARD.w + 2 * NUMBER_CARD.gap;
    const x0 = Math.max(PET_CORNER + 10, Math.round(L.shaftX - row / 2));
    const y = card.y + card.h + NUMBER_CARD.gap;
    const cards = [0, 1, 2].map((i) => ({
      x: x0 + i * (NUMBER_CARD.w + NUMBER_CARD.gap),
      y,
      w: NUMBER_CARD.w,
      h: NUMBER_CARD.h,
    })) as [Box, Box, Box];
    return { card, cards };
  }
  const x = Math.max(PET_CORNER + 10, card.x + Math.round((card.w - NUMBER_CARD.w) / 2));
  const leftmost = Math.min(...[...L.landings.values()].map((b) => b.x));
  if (x + NUMBER_CARD.w > leftmost - 10) return null;
  const top = card.y + card.h + NUMBER_CARD.gap;
  const cards = [0, 1, 2].map((i) => ({
    x,
    y: top + i * (NUMBER_CARD.h + NUMBER_CARD.gap),
    w: NUMBER_CARD.w,
    h: NUMBER_CARD.h,
  })) as [Box, Box, Box];
  if (cards[2].y + cards[2].h > v.h - MARGIN) return null;
  return { card, cards };
}

/** The card (by index) under a touch, with a 10-unit margin, or null. */
export function cardAt(cards: readonly Box[], x: number, y: number): number | null {
  const i = cards.findIndex(
    (b) => x >= b.x - 10 && x <= b.x + b.w + 10 && y >= b.y - 10 && y <= b.y + b.h + 10,
  );
  return i < 0 ? null : i;
}

/** The landing nearest a touch (AGENTS: close targets resolve to the nearest, not the one drawn on top), or null when no landing is near. */
export function nearestLanding(L: ShaftLayout, x: number, y: number): number | null {
  let best: number | null = null,
    bestD = Infinity;
  for (const [stop, b] of L.landings) {
    const dx = Math.max(b.x - x, 0, x - (b.x + b.w)),
      dy = Math.max(b.y - y, 0, y - (b.y + b.h));
    const d = Math.hypot(dx, dy) * 1000 + Math.hypot(x - (b.x + b.w / 2), y - (b.y + b.h / 2));
    if (d < bestD) {
      bestD = d;
      best = stop;
    }
  }
  if (best === null) return null;
  const b = L.landings.get(best)!;
  return x >= b.x - 20 && x <= b.x + b.w + 20 && y >= b.y - 20 && y <= b.y + b.h + 20 ? best : null;
}
