import type { Rng } from '../../engine/random';
import { spread, type View } from '../../engine/view';
import type { BandLevels } from '../../progress/difficulty';

/**
 * Goodnight Room, after "Goodnight Moon": a cosy bedroom at bedtime. Tap each thing to say
 * goodnight and it falls asleep; when everyone is asleep the lights go down and the stars come
 * out. Later the voice names who to say goodnight to, then two in order; at the top a big arrow tours three rooms.
 */
export type NightMode =
  'all' | 'named' | 'two' | 'animals' | 'lightLast' | 'count' | 'color' | 'except' | 'tour' | 'big';

export interface NightPlan {
  mode: NightMode;
  /** Things in the room. */
  things: number;
  /** Requests ('named' and 'two'). */
  requests: number;
  /** Most friends that may already be asleep when a tap-everyone round opens (at least two stay awake). */
  asleep: number;
  name: string;
}

export const PLANS: NightPlan[] = [
  { mode: 'all', things: 4, requests: 0, asleep: 0, name: 'Tap each friend to say goodnight (4 things)' },
  {
    mode: 'all',
    things: 6,
    requests: 0,
    asleep: 2,
    name: 'Say goodnight to everyone in the room (6 things)',
  },
  { mode: 'named', things: 6, requests: 5, asleep: 0, name: 'Say goodnight to the one named: "the kitten"' },
  { mode: 'two', things: 6, requests: 3, asleep: 0, name: 'Two in order: "the clock, then the lamp"' },
  { mode: 'animals', things: 5, requests: 1, asleep: 0, name: 'Say goodnight to the animals, in any order' },
  {
    mode: 'lightLast',
    things: 6,
    requests: 1,
    asleep: 0,
    name: 'Say goodnight to everyone, keeping the light on until last',
  },
  {
    mode: 'count',
    things: 6,
    requests: 0,
    asleep: 0,
    name: 'Count out goodnights for 2–4 friends, choosing any awake friends',
  },
  {
    mode: 'color',
    things: 4,
    requests: 1,
    asleep: 0,
    name: 'Say goodnight to the orange or brown friends, in any order',
  },
  {
    mode: 'except',
    things: 6,
    requests: 1,
    asleep: 0,
    name: 'Say goodnight to everyone except the lamp or lantern: keep a night-light awake',
  },
  {
    mode: 'tour',
    things: 6,
    requests: 0,
    asleep: 0,
    name: 'Goodnight everywhere: follow the arrow through three rooms and say goodnight to everyone',
  },
  {
    mode: 'big',
    things: 4,
    requests: 0,
    asleep: 0,
    name: 'One big sleepy friend: a touch anywhere tucks it in, and the next friend tiptoes in (4 friends)',
  },
];

/** Level 11, lap's opening before level 1: one big sleepy friend at a time, and a touch anywhere tucks it in. */
export const BIG_LEVEL = 11;

export const LEVELS: BandLevels = {
  // Level 11, One big sleepy friend, opens lap before levels 1 and 2; toddler still starts at 2.
  lap: { min: 1, max: BIG_LEVEL, order: [BIG_LEVEL, 1, 2] },
  toddler: { min: 2, max: 4 },
  preschool: { min: 3, max: 5 },
  prek: { min: 5, max: 10 },
};

export const planFor = (level: number) => PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

/** Everything that can be in the room, in the order they appear. */
export const THINGS = [
  'lamp',
  'teddy',
  'kitten',
  'clock',
  'puppy',
  'fish',
  'lantern',
  'cow',
  'pig',
  'duck',
  'bunny',
  'cat',
  'campfire',
  'pot',
  'anchor',
] as const;
export type Thing = (typeof THINGS)[number];

/** The words spoken for each thing. */
export const NAMES: Record<Thing, string> = {
  lamp: 'lamp',
  teddy: 'teddy bear',
  kitten: 'kitten',
  clock: 'clock',
  puppy: 'puppy',
  fish: 'fish',
  lantern: 'lantern',
  cow: 'cow',
  pig: 'pig',
  duck: 'duck',
  bunny: 'bunny',
  cat: 'cat',
  campfire: 'campfire',
  pot: 'toasting pot',
  anchor: 'anchor',
};

/** Each friend's own pentatonic step (`bell` takes one), so a round plays a small tune in the order she chose.
 * Every room's six friends use six different steps. */
export const NOTE_STEP: Record<Thing, number> = {
  lamp: 2,
  teddy: 3,
  kitten: 4,
  clock: 5,
  puppy: 6,
  fish: 7,
  lantern: 2,
  cow: 3,
  pig: 4,
  duck: 5,
  bunny: 6,
  cat: 7,
  campfire: 4,
  pot: 5,
  anchor: 4,
};

/** Main colors and conspicuous trim, excluding tiny facial details and outlines.
 * In color rounds the fish's shelf is blue, so it cannot be mistaken for brown. */
export const COLORS: Record<Thing, { main: string; visible: readonly string[] }> = {
  lamp: { main: 'yellow', visible: ['yellow', 'brown'] },
  teddy: { main: 'brown', visible: ['brown'] },
  kitten: { main: 'orange', visible: ['orange'] },
  clock: { main: 'white', visible: ['white', 'brown'] },
  puppy: { main: 'brown', visible: ['brown', 'orange'] },
  fish: { main: 'orange', visible: ['orange', 'blue'] },
  lantern: { main: 'yellow', visible: ['yellow', 'brown'] },
  cow: { main: 'white', visible: ['white', 'pink', 'brown', 'yellow'] },
  pig: { main: 'pink', visible: ['pink'] },
  duck: { main: 'yellow', visible: ['yellow', 'orange'] },
  bunny: { main: 'white', visible: ['white', 'pink'] },
  cat: { main: 'orange', visible: ['orange'] },
  campfire: { main: 'orange', visible: ['orange', 'yellow', 'brown'] },
  pot: { main: 'blue', visible: ['blue'] },
  anchor: { main: 'blue', visible: ['blue'] },
};
/** The orange round excludes the puppy's orange ears; the brown round excludes wooden props. */
export const COLOR_ROUNDS = [
  { color: 'brown', friends: ['teddy', 'kitten', 'puppy', 'fish'] },
  { color: 'orange', friends: ['lamp', 'teddy', 'kitten', 'fish'] },
] as const;

/** Rooms have six spacious slots: four on the floor, one on the wall and one on a shelf. */
export const ROOMS = [
  { id: 'bedroom', friends: ['lamp', 'teddy', 'kitten', 'clock', 'puppy', 'fish'] },
  { id: 'barn', friends: ['cow', 'pig', 'duck', 'lantern', 'bunny', 'cat'] },
  { id: 'tent', friends: ['teddy', 'bunny', 'puppy', 'lantern', 'campfire', 'pot'] },
  { id: 'boat', friends: ['duck', 'cat', 'anchor', 'clock', 'lamp', 'fish'] },
] as const;
export type NightRoom = (typeof ROOMS)[number];
/** The words spoken for each room on a tour. */
export const ROOM_NAMES: Record<NightRoom['id'], string> = {
  bedroom: 'bedroom',
  barn: 'barn',
  tent: 'tent',
  boat: 'boat cabin',
};
/** Rooms on a level-10 tour: always the bedroom first, then two other rooms, so all three are distinct. */
export const TOUR_ROOMS = 3;

export function makeTour(rng: Rng): NightRoom[] {
  return [ROOMS[0], ...rng.shuffle(ROOMS.slice(1)).slice(0, TOUR_ROOMS - 1)];
}
/** Keep the established rooms' notes; new casts separate friends that shared a note in different rooms. */
const ROOM_NOTES: Partial<Record<NightRoom['id'], Partial<Record<Thing, number>>>> = {
  tent: { puppy: 8 },
  boat: { duck: 3, cat: 8 },
};
export const noteFor = (thing: Thing, room: NightRoom) => ROOM_NOTES[room.id]?.[thing] ?? NOTE_STEP[thing];
export const SLOTS: readonly [number, number][] = [
  [0.22, 0.86],
  [0.4, 0.86],
  [0.58, 0.88],
  [0.42, 0.26],
  [0.78, 0.88],
  [0.66, 0.46],
];
export const isLight = (thing: Thing) => thing === 'lamp' || thing === 'lantern';
export const isAnimal = (thing: Thing) =>
  !['lamp', 'lantern', 'clock', 'teddy', 'campfire', 'pot', 'anchor'].includes(thing);

/** A category round has two objects and three unmistakable living animals; no teddy. */
export interface Night {
  setting: NightRoom;
  room: Thing[];
  asleep: Thing[];
  /** Number of free-choice goodnights; counting rounds leave some friends awake. */
  targetCount: number;
  color: string | null;
  /** The rooms of this round in the order she visits them; one room except on a tour. */
  tour: NightRoom[];
}

export function makeNight(plan: NightPlan, rng: Rng): Night {
  if (plan.mode === 'color') {
    const choice = rng.pick([...COLOR_ROUNDS]);
    return {
      setting: ROOMS[0],
      room: [...choice.friends],
      asleep: [],
      targetCount: 4,
      color: choice.color,
      tour: [ROOMS[0]],
    };
  }
  if (plan.mode === 'tour') {
    const tour = makeTour(rng);
    return {
      setting: tour[0],
      room: [...tour[0].friends],
      asleep: [],
      targetCount: tour[0].friends.length,
      color: null,
      tour,
    };
  }
  // Only these rooms have three unambiguous animals plus the clock and light.
  const setting = rng.pick(plan.mode === 'animals' ? [ROOMS[0], ROOMS[3]] : [...ROOMS]);
  const order: readonly Thing[] = setting.friends;
  const pool: Thing[] = order.filter(
    (t) => plan.mode !== 'animals' || isAnimal(t) || isLight(t) || t === 'clock',
  );
  const room = rng
    .shuffle(pool)
    .slice(0, plan.things)
    .sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const most = Math.min(plan.asleep, room.length - 2);
  const asleep = most > 0 ? rng.shuffle([...room]).slice(0, rng.int(0, most)) : [];
  return {
    setting,
    room,
    asleep,
    targetCount: plan.mode === 'count' ? rng.int(2, 4) : room.length,
    color: null,
    tour: [setting],
  };
}

/** Who to say goodnight to, as one or two things per request; every thing asked at most once per step. */
export function makeRequests(
  plan: NightPlan,
  rng: Rng,
  room: readonly Thing[],
  color: string | null = null,
): Thing[][] {
  if (plan.mode === 'all' || plan.mode === 'count' || plan.mode === 'tour' || plan.mode === 'big') return [];
  if (plan.mode === 'color') return [room.filter((t) => COLORS[t].main === color)];
  if (plan.mode === 'except') return [room.filter((t) => !isLight(t))];
  if (plan.mode === 'animals') return [room.filter(isAnimal)];
  if (plan.mode === 'lightLast') return [[...room.filter((t) => !isLight(t)), ...room.filter(isLight)]];
  const order = rng.shuffle([...room]);
  if (plan.mode === 'named') return order.slice(0, plan.requests).map((t) => [t]);
  return Array.from({ length: plan.requests }, (_, i) => [order[i * 2], order[i * 2 + 1]]);
}

/**
 * Who a capable child says goodnight to next, or null when she is waiting: the first friend in the room still awake (everyone,
 * in any order), or the one the voice named, one at a time and in the order asked. `asleep` holds the things already
 * asleep, `step` how far through this request she is. Always a right one.
 */
export function thingToTap(
  plan: NightPlan,
  request: readonly Thing[] | undefined,
  step: number,
  asleep: ReadonlySet<Thing>,
  room: readonly Thing[],
  targetCount = room.length,
): Thing | null {
  if (plan.mode === 'count')
    return asleep.size < targetCount ? (room.find((t) => !asleep.has(t)) ?? null) : null;
  // A big round tucks in the friends in the order they tiptoe in, so the next is always the first still awake.
  if (plan.mode === 'all' || plan.mode === 'tour' || plan.mode === 'big')
    return room.find((t) => !asleep.has(t)) ?? null;
  if (plan.mode === 'lightLast')
    return (
      request?.find(
        (t) =>
          !asleep.has(t) && (!isLight(t) || request.every((other) => isLight(other) || asleep.has(other))),
      ) ?? null
    );
  if (plan.mode === 'animals' || plan.mode === 'color' || plan.mode === 'except')
    return request?.find((t) => !asleep.has(t)) ?? null;
  return request?.[step] ?? null;
}

/** A named request keeps its order; a category accepts any remaining member. */
export function acceptsTap(
  plan: NightPlan,
  request: readonly Thing[],
  step: number,
  asleep: ReadonlySet<Thing>,
  thing: Thing,
  targetCount = Infinity,
): boolean {
  if (asleep.has(thing)) return false;
  if (plan.mode === 'count') return asleep.size < targetCount;
  if (plan.mode === 'lightLast')
    return request.includes(thing) && (!isLight(thing) || request.every((t) => isLight(t) || asleep.has(t)));
  return (
    plan.mode === 'all' ||
    plan.mode === 'tour' ||
    plan.mode === 'big' ||
    (plan.mode === 'animals' || plan.mode === 'color' || plan.mode === 'except'
      ? request.includes(thing)
      : request[step] === thing)
  );
}

/**
 * The yawn nudge (dive slice 10): when she has not touched anything for a while in a level where any friend still awake is
 * the right one, one of them yawns. An invitation, never a timer or a hint: nothing ends, nothing is counted, and after
 * `most` yawns the room waits quietly until her next touch. Seconds, read by `IdleCue`.
 */
export const YAWN = { first: 10, every: 15, length: 1.4, most: 2 } as const;

/**
 * Who yawns: a friend still awake, chosen with the seeded RNG and not the one who yawned last when another is awake, or
 * null in a level that asks for someone in particular (a yawn there would point at an answer) or once everyone sleeps.
 */
export function yawner(
  plan: NightPlan,
  room: readonly Thing[],
  asleep: ReadonlySet<Thing>,
  rng: Rng,
  last: Thing | null = null,
): Thing | null {
  if (plan.mode !== 'all' && plan.mode !== 'tour') return null;
  const awake = room.filter((t) => !asleep.has(t));
  if (!awake.length) return null;
  const fresh = awake.filter((t) => t !== last);
  return rng.pick(fresh.length ? fresh : awake);
}

// Layout -------------------------------------------------------------------------------------------------------------

/** A friend's tap circle at scale 1 (the lamp's is a 150 by 270 box, the clock's a circle of 80 above its middle). */
export const SLEEPER_R = 75;
/** On an upright phone the friends stand larger (each unit is small on screen there), as far as a row of four allows. */
export const TALL_SLEEPER = 1.1;

/** An upright phone: the view is much taller than wide. */
export const isTall = (v: Pick<View, 'w' | 'h'>) => v.h > v.w * 1.3;

/** The four slots on the floor, left to right (the others are the wall's and the shelf's). */
export const FLOOR_SLOTS = [0, 1, 2, 4] as const;

/**
 * Where each slot is on view `v`, the friends' scale and the floor line. Sideways, the room's fractions (`SLOTS`). Upright
 * the room is narrow, so the four floor slots spread over the whole width with their tap areas apart, just above the
 * corner guide, and the shelf moves left, clear of a tall lamp at the right. The wall's slot keeps its place.
 */
export function nightLayout(v: Pick<View, 'w' | 'h'>) {
  if (!isTall(v))
    return { k: 1, floor: v.h * 0.7, spots: SLOTS.map(([x, y]) => ({ x: v.w * x, y: v.h * y })) };
  const k = TALL_SLEEPER;
  const xs = spread(4, 20, v.w - 20, 200);
  const y = Math.min(v.h * 0.85, v.h - 170 - SLEEPER_R * k - 10);
  const spots = SLOTS.map(([x, fy]) => ({ x: v.w * x, y: v.h * fy }));
  FLOOR_SLOTS.forEach((slot, i) => (spots[slot] = { x: xs[i], y }));
  spots[5] = { x: v.w * 0.45, y: v.h * 0.46 };
  return { k, floor: Math.min(v.h * 0.7, y - 120), spots };
}

/** The tour's arrow to the next room: in the middle sideways; upright, at the right of the wall, clear of the shelf. */
export const arrowSpot = (v: Pick<View, 'w' | 'h'>) =>
  isTall(v) ? { x: v.w * 0.75, y: v.h * 0.42 } : { x: v.w * 0.5, y: v.h * 0.56 };
