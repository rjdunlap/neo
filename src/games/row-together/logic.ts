import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { HINT_AFTER } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

export const LEVELS: BandLevels = {
  lap: { min: 1, max: 2 },
  toddler: { min: 2, max: 3 },
  preschool: { min: 3, max: 4 },
  prek: { min: 4, max: 5 },
  school: { min: 5, max: 7 },
};
const TITLES = [
  'Row, row',
  'One oar each',
  'Row to the jetty',
  'Lily pads',
  'Follow the picture',
  'Just enough',
  'The loop',
];
export const describeLevel = (level: number) => TITLES[level - 1] ?? TITLES[0];

export const STEP = 1 / 60;
export const RIVER_LENGTH = 500;
export const BERTH_X = 170;
export const PAD_SIZE = 200;
/** Level 4's dock arrow: drawn 124 units across, tappable over 160. */
export const ARROW_HIT = 160;
export const SCENE_W = 600;
export const SCENE_H = 680;
/** Level 4: the ripple boundary around a lily pad's centre that the raft's steering centre must not touch. */
export const LEAF_RADIUS = 91;
/** Level 5: where the island's nose splits the river, where its tip ends, and the middle band the current decides. */
export const NOSE_Y = 300;
export const TIP_Y = 440;
export const FORK_DEAD = 5;
/** Level 5's picture cards in scene units: the board on the island, and each jetty's sign (outward of the berth). */
export const BOARD = { x: SCENE_W / 2, y: 600 - 422, size: 96 };
export const SIGN = { dx: 52, y: 48, size: 104 };
/** Level 6: where each channel's crate floats, in river units (± `x` from the middle, `y` from the start dock). */
export const CRATE = { x: 180, y: 360, size: 110 };
/** A picture card is this tall for its width. */
export const CARD_RATIO = 0.86;
const BANK = 210;
const PAIR_FRAMES = 24;
const PET_IDLE = 180;
const PET_DELAY = 15;
const RELAX = Math.exp(-STEP / 1.2);

export type Side = 'left' | 'right';
export type Stroke = Side | 'both';
export type Plan = ReturnType<typeof planFor>;
export type Point = { x: number; y: number };
export type Friend = 'duck' | 'bunny';
export type Picture = 'star' | 'shell' | 'crab' | 'feather';
export type Sign = { picture: Picture; friend: Friend };
/** Level 6: apples aboard (`have`), the friend's order (`want`) and each channel's crate. */
export type Load = { have: number; want: number; left: number; right: number };
/**
 * `friend` waits at the berth; level 5 adds the board's `picture` and a picture sign with a friend at each jetty;
 * level 6 adds the trip's `load` and the `goal` channel whose crate makes just enough (the jetty is full width).
 */
export type Trip = {
  berth: Side | null;
  friend: Friend;
  pad?: Point;
  picture?: Picture;
  signs?: { left: Sign; right: Sign };
  load?: Load;
  goal?: Side;
  loop?: LoopLoad & { side: Side };
  aboard?: number;
  carried?: boolean;
};
export type StrokeResult = { side: Stroke; source: 'player' | 'pet'; together: boolean };
type Pair = { side: Side; heading: number; frame: number };

export function planFor(level: number) {
  return { level, trips: level >= 3 ? 4 : 2 };
}

export const opposite = (side: Side): Side => (side === 'left' ? 'right' : 'left');
const direction = (side: Side) => (side === 'left' ? -1 : 1);

/** Level 4's four authored trips, in order on every round: the open water alternates sides. */
export const LILY_TRIPS: readonly Trip[] = [
  { berth: null, friend: 'duck', pad: { x: 75, y: 260 } },
  { berth: null, friend: 'bunny', pad: { x: -75, y: 260 } },
  { berth: null, friend: 'duck', pad: { x: 65, y: 310 } },
  { berth: null, friend: 'bunny', pad: { x: -65, y: 310 } },
];

/** Level 5's four authored trips, in order: the board's picture and the two jetties' signs (left, right). */
export const FORK_TRIPS: readonly { picture: Picture; left: Sign; right: Sign }[] = [
  {
    picture: 'shell',
    left: { picture: 'star', friend: 'duck' },
    right: { picture: 'shell', friend: 'bunny' },
  },
  {
    picture: 'crab',
    left: { picture: 'crab', friend: 'bunny' },
    right: { picture: 'feather', friend: 'duck' },
  },
  {
    picture: 'star',
    left: { picture: 'star', friend: 'duck' },
    right: { picture: 'shell', friend: 'bunny' },
  },
  {
    picture: 'feather',
    left: { picture: 'crab', friend: 'bunny' },
    right: { picture: 'feather', friend: 'duck' },
  },
];

/** Level 5: the indexed authored trip, mirrored left to right when the round's flag says so. */
export function forkTrip(index: number, mirror: boolean): Trip {
  const authored = FORK_TRIPS[index % FORK_TRIPS.length];
  const signs = mirror
    ? { left: authored.right, right: authored.left }
    : { left: authored.left, right: authored.right };
  const berth: Side = signs.left.picture === authored.picture ? 'left' : 'right';
  return { berth, friend: signs[berth].friend, picture: authored.picture, signs };
}

/** Level 6, trip 1 (authored): 5 aboard, Duck wants 8; the right channel's crate of 3 makes just enough. */
export const FIRST_LOAD: Load = { have: 5, want: 8, left: 2, right: 3 };

/** The channel whose crate makes the order. */
export const goalOf = (load: Load): Side => (load.have + load.right === load.want ? 'right' : 'left');

/**
 * Level 6: one round of four loads. Trip 1 is authored; trip 2 wants 6–10 and trips 3–4 cross ten (11–18, at most 9
 * aboard). The other crate is one or two off the gap; the right crate is the larger on exactly two trips; the sides
 * run two left and two right, never three in a row; no pair of amounts repeats.
 */
export function loadRound(rng: Rng): Load[] {
  const sides = rng.pick<Side[]>([
    ['right', 'left', 'left'],
    ['left', 'right', 'left'],
    ['left', 'left', 'right'],
  ]);
  const larger = rng.int(0, 2);
  const round: Load[] = [FIRST_LOAD];
  for (let i = 0; i < 3; i++) {
    for (let draw = 0; ; draw++) {
      let have: number;
      let want: number;
      if (i === 0) {
        const gap = rng.int(2, 6);
        want = rng.int(Math.max(6, gap + 2), 10);
        have = want - gap;
      } else {
        have = rng.int(4, 9);
        want = rng.int(11, Math.min(18, have + 9));
      }
      const gap = want - have;
      const other = gap + (i === larger ? -1 : 1) * rng.int(1, 2);
      const repeated = round.some((load) => load.have === have && load.want === want);
      if ((other < 1 || other > 9 || repeated) && draw < 200) continue;
      round.push(
        sides[i] === 'right'
          ? { have, want, left: other, right: gap }
          : { have, want, left: gap, right: other },
      );
      break;
    }
  }
  return round;
}

/** Level 6: the indexed trip of a round; Duck waits on trips 1 and 3, Bunny on 2 and 4, in the jetty's middle. */
export function loadTrip(round: readonly Load[], index: number): Trip {
  const load = round[index % round.length] ?? FIRST_LOAD;
  return { berth: null, friend: index % 2 === 0 ? 'duck' : 'bunny', load, goal: goalOf(load) };
}

export type LoopLoad = { have: number; want: number; tree: number; crate: number; laps: number };
export const FIRST_LOOP: LoopLoad = { have: 5, want: 10, tree: 3, crate: 2, laps: 1 };

/** Each later trip uses a different lap count. Choose the tree and crate before the starting load. */
export function loopRound(rng: Rng): LoopLoad[] {
  return [
    FIRST_LOOP,
    ...rng.shuffle([0, 1, 2]).map((laps, i) => {
      const minWant = i === 0 ? 6 : 11;
      const maxWant = i === 0 ? 10 : 20;
      // Distinct lap counts prevent repeats between the seeded trips. Exclude the authored trip too.
      const pairs = [2, 3, 4, 5].flatMap((tree) =>
        [1, 2, 3, 4].flatMap((crate) => {
          const gain = laps * tree + crate;
          const min = Math.max(2, minWant - gain);
          const max = Math.min(9, maxWant - gain);
          if (tree === crate || min > max) return [];
          const starts = Array.from({ length: max - min + 1 }, (_, j) => min + j).filter(
            (have) =>
              have !== FIRST_LOOP.have ||
              tree !== FIRST_LOOP.tree ||
              crate !== FIRST_LOOP.crate ||
              have + gain !== FIRST_LOOP.want,
          );
          return starts.length ? [{ tree, crate, gain, starts }] : [];
        }),
      );
      const { tree, crate, gain, starts } = rng.pick(pairs);
      const have = rng.pick(starts);
      return { have, want: have + gain, tree, crate, laps };
    }),
  ];
}

export function passGoal(load: LoopLoad, aboard: number): 'loop' | 'jetty' | null {
  const sum = aboard + load.crate;
  if (sum > load.want) return null;
  return sum === load.want ? 'jetty' : 'loop';
}

export function loopTrip(round: readonly LoopLoad[], index: number, loopSide: Side): Trip {
  const load = round[index] ?? FIRST_LOOP;
  return loopPass(
    {
      berth: opposite(loopSide),
      friend: index % 2 === 0 ? 'duck' : 'bunny',
      loop: { ...load, side: loopSide },
    },
    load.have,
  );
}

export function loopPass(trip: Trip, aboard: number): Trip {
  const loop = trip.loop!;
  const goal = passGoal(loop, aboard);
  return { ...trip, aboard, goal: goal === 'loop' ? loop.side : opposite(loop.side), carried: goal === null };
}

/** The apples that reach the jetty after taking `channel`. */
export function delivered(trip: Trip, channel: Side) {
  if (trip.loop) return trip.aboard! + (channel === trip.berth ? trip.loop.crate : 0);
  return trip.load ? trip.load.have + trip.load[channel] : 0;
}

export function newTrip(
  plan: Plan,
  rng: Rng,
  index = 0,
  previous: readonly Side[] = [],
  mirror = false,
  round: readonly Load[] = [FIRST_LOAD],
  loopLoads: readonly LoopLoad[] = [FIRST_LOOP],
): Trip {
  if (plan.level === 4) return LILY_TRIPS[index % LILY_TRIPS.length];
  if (plan.level === 5) return forkTrip(index, mirror);
  if (plan.level === 6) return loadTrip(round, index);
  if (plan.level === 7) return loopTrip(loopLoads, index, mirror ? 'left' : 'right');
  if (plan.level !== 3) return { berth: null, friend: index % 2 === 0 ? 'duck' : 'bunny' };
  const last = previous.at(-1);
  const berth =
    index === 0
      ? 'right'
      : last && previous.at(-2) === last
        ? opposite(last)
        : rng.pick<Side>(['left', 'right']);
  return { berth, friend: berth === 'right' ? 'bunny' : 'duck' };
}

/**
 * The oar that turns the raft where it should go: toward the berth (levels 3 and 5), around the lily pad (level 4) or
 * into the goal channel (levels 6–7).
 */
export function farSide(trip: Trip): Side | null {
  if (trip.pad) return trip.pad.x > 0 ? 'right' : 'left';
  if (trip.goal) return opposite(trip.goal);
  return trip.berth && opposite(trip.berth);
}

/** Level 4: the side of the river with open water beside the lily pad. */
export function openSide(trip: Trip): Side | null {
  return trip.pad ? (trip.pad.x > 0 ? 'left' : 'right') : null;
}

export function needsGlow(plan: Plan, tally: { misses: number }) {
  return plan.level >= 3 && tally.misses >= HINT_AFTER;
}

/** Whether the segment from a to b passes within `radius` of `c`, tangency included. */
export function sweepTouches(a: Point, b: Point, c: Point, radius: number) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy) / length));
  return Math.hypot(a.x + t * dx - c.x, a.y + t * dy - c.y) <= radius + 1e-9;
}

export function initialState() {
  return {
    x: 0,
    y: 0,
    heading: 0,
    boost: 0,
    frame: 0,
    phase: 'rowing' as 'rowing' | 'drifting' | 'docked' | 'looped',
    direct: false,
    rowed: false,
    bump: false,
    strokes: [] as StrokeResult[],
    pair: null as Pair | null,
    lastBump: -Infinity,
    lastLeft: 0,
    pendingPet: [] as number[],
    petActive: false,
    petJoined: false,
    /** Level 4: how the lily pad was first touched this trip (after a stroke is a miss), or null. */
    leaf: null as 'miss' | 'watched' | null,
    /** Level 4: true on the one frame the lily pad folds aside. */
    leafTouched: false,
    /** Level 5: the channel the raft took at the island's nose, or null before it. */
    channel: null as Side | null,
    /** Level 5: true on the one frame the raft reaches the nose. */
    forked: false,
    /** Level 5: whether she had rowed by the time the raft reached the nose. */
    rowedAtFork: false,
  };
}
export type State = ReturnType<typeof initialState>;

export function isTogether(pair: Pair | null, side: Side, frame: number): pair is Pair {
  return !!pair && pair.side !== side && frame - pair.frame <= PAIR_FRAMES;
}

function stroke(state: State, side: Stroke, source: StrokeResult['source']) {
  const pair = state.pair;
  const together = side === 'both' || isTogether(pair, side, state.frame);
  let boost = 60;
  if (side === 'both') {
    boost = 90;
    state.pair = null;
  } else if (isTogether(pair, side, state.frame)) {
    state.heading = pair.heading * Math.pow(RELAX, state.frame - pair.frame);
    boost = 30;
    state.pair = null;
  } else {
    state.pair = { side, heading: state.heading, frame: state.frame };
    state.heading = Math.max(-30, Math.min(30, state.heading - 12 * direction(side)));
  }
  state.boost = Math.min(150, state.boost + boost);
  state.strokes.push({ side, source, together });
}

function partner(state: State, strokes: readonly Stroke[]) {
  if (strokes.includes('left') || strokes.includes('both')) {
    state.lastLeft = state.frame;
    state.petActive = false;
    state.pendingPet.length = 0;
  } else if (!state.petActive && state.frame - state.lastLeft >= PET_IDLE) {
    state.petActive = true;
    state.petJoined = true;
  }
  if (!state.petActive) return;
  for (const side of strokes) if (side === 'right') state.pendingPet.push(state.frame + PET_DELAY);
}

function berthCenter(trip: Trip) {
  return trip.berth ? direction(trip.berth) * BERTH_X : 0;
}

/** Advance one fixed frame. The caller batches strokes in the order in which the two pads were pressed. */
export function step(state: State, playerStrokes: readonly Stroke[], plan: Plan, trip: Trip) {
  state.strokes.length = 0;
  state.bump = false;
  state.petJoined = false;
  state.leafTouched = false;
  state.forked = false;
  if (state.phase === 'docked' || state.phase === 'looped') return state;
  if (state.phase === 'drifting') {
    const gap = berthCenter(trip) - state.x;
    if (Math.abs(gap) <= 120 * STEP) {
      state.x = berthCenter(trip);
      state.phase = 'docked';
    } else {
      state.x += Math.sign(gap) * 120 * STEP;
    }
    state.heading *= RELAX;
    return state;
  }

  if (plan.level === 2) partner(state, playerStrokes);
  for (const side of trip.carried ? [] : playerStrokes) {
    stroke(state, plan.level === 1 ? 'both' : side, 'player');
    state.rowed = true;
  }
  while (state.pendingPet[0] !== undefined && state.pendingPet[0] <= state.frame) {
    state.pendingPet.shift();
    stroke(state, 'left', 'pet');
  }

  const radians = (state.heading * Math.PI) / 180;
  const speed = 50 + state.boost;
  const pull = plan.level >= 3 ? 0 : 0.8 * state.x;
  const from = { x: state.x, y: state.y };
  state.x += (speed * Math.sin(radians) - pull) * STEP;
  state.y = Math.min(RIVER_LENGTH, state.y + speed * Math.cos(radians) * STEP);
  if (Math.abs(state.x) > BANK) {
    const side = Math.sign(state.x);
    state.x = side * BANK;
    if (state.heading * side > 0) state.heading -= 6 * side;
    if (state.frame - state.lastBump >= 60) {
      state.bump = true;
      state.lastBump = state.frame;
    }
  }
  const fork = plan.level === 5 ? trip.berth : plan.level >= 6 ? (trip.goal ?? null) : null;
  if (fork) island(state, fork);
  if (trip.pad && state.leaf === null && sweepTouches(from, state, trip.pad, LEAF_RADIUS)) {
    state.leaf = state.rowed ? 'miss' : 'watched';
    state.leafTouched = true;
  }
  state.heading *= RELAX;
  state.boost *= Math.exp(-STEP / 0.6);
  state.frame++;

  if (trip.loop && state.channel === trip.loop.side && state.y >= TIP_Y) {
    state.phase = 'looped';
  } else if (state.y >= RIVER_LENGTH) {
    state.direct = trip.berth === null || Math.abs(state.x - berthCenter(trip)) <= 110;
    state.phase = state.direct ? 'docked' : 'drifting';
  }
  return state;
}

/** Levels 5–7: take a channel at the nose (the dead zone takes `berth`, the right one), then keep the raft on its side of the island's widening wall. */
function island(state: State, berth: Side) {
  if (state.channel === null && state.y >= NOSE_Y) {
    state.channel = Math.abs(state.x) <= FORK_DEAD ? berth : state.x < 0 ? 'left' : 'right';
    state.forked = true;
    state.rowedAtFork = state.rowed;
  }
  if (state.channel === null || state.y > TIP_Y) return;
  const side = direction(state.channel);
  const wall = Math.min(150, 2 * (state.y - NOSE_Y));
  if (state.x * side >= wall) return;
  state.x = side * wall;
  if (state.heading * side < 0) state.heading += 6 * side;
  if (state.frame - state.lastBump >= 60) {
    state.bump = true;
    state.lastBump = state.frame;
  }
}

/** Levels 5–7: whether this trip took the other channel after she had rowed (scored once, at the nose). */
export function forkMiss(state: State, trip: Trip) {
  return state.channel !== null && state.rowedAtFork && state.channel !== (trip.goal ?? trip.berth);
}

export function outcome(state: State, plan: Plan, trip?: Trip) {
  if (state.phase === 'rowing') return null;
  if (plan.level === 4) return state.leaf === 'miss' ? 'miss' : 'direct';
  if (plan.level === 5) return trip && forkMiss(state, trip) ? 'miss' : state.direct ? 'direct' : 'drift';
  if (plan.level === 6) return trip && forkMiss(state, trip) ? 'miss' : 'direct';
  if (plan.level === 7) {
    const missed = trip && forkMiss(state, trip);
    if (state.phase === 'looped') return missed ? 'extra' : 'loop';
    return missed ? 'early' : 'direct';
  }
  if (state.direct) return 'direct';
  return plan.level === 3 && state.rowed ? 'miss' : 'drift';
}

export function riverLayout(view: View) {
  const scale = view.upright
    ? Math.min(0.86, (view.h - 335) / SCENE_H)
    : Math.min(1, (view.w - 440) / SCENE_W, (view.h - 70) / SCENE_H);
  const h = SCENE_H * scale;
  const x = (view.w - SCENE_W * scale) / 2;
  const y = (view.h - h - (view.upright ? 230 : 0)) / 2;
  const padY = view.upright ? y + h + 121 : view.h - 280;
  const padX = view.upright ? 252 : 115;
  // Level 4's dock arrow sits in the river, 150 units above the start dock (scene y 600).
  const arrow = { x: x + (SCENE_W / 2) * scale, y: y + 450 * scale };
  return { x, y, scale, arrow, pads: { left: { x: padX, y: padY }, right: { x: view.w - padX, y: padY } } };
}

/** Scene coordinates for the mirrored loop board. Slot coordinates are the first slot's centre. */
export function loopLayout(loopSide: Side) {
  const side = direction(loopSide);
  const x = (offset: number) => SCENE_W / 2 + side * offset;
  return {
    upper: { x: x(175), y: 178 },
    lower: { x: x(185), y: 562 },
    tree: { x: x(181), y: 65 },
    order: { x: SCENE_W / 2, y: 68 },
    slots: { x: x(-135) - 42, y: 35 },
    friend: { x: x(-235), y: 153 },
    bankX: x(251),
  };
}
