import type { Rng } from '../../engine/random';
import type { View } from '../../engine/view';
import { HINT_AFTER } from '../../progress/coach';
import type { BandLevels } from '../../progress/difficulty';

export const LEVELS: BandLevels = {
  lap: { min: 1, max: 2 },
  toddler: { min: 2, max: 3 },
  preschool: { min: 3, max: 4 },
};
const TITLES = ['Row, row', 'One oar each', 'Row to the jetty', 'Lily pads'];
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
const BANK = 210;
const PAIR_FRAMES = 24;
const PET_IDLE = 180;
const PET_DELAY = 15;
const RELAX = Math.exp(-STEP / 1.2);

export type Side = 'left' | 'right';
export type Stroke = Side | 'both';
export type Plan = ReturnType<typeof planFor>;
export type Point = { x: number; y: number };
export type Trip = { berth: Side | null; friend: 'duck' | 'bunny'; pad?: Point };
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

export function newTrip(plan: Plan, rng: Rng, index = 0, previous: readonly Side[] = []): Trip {
  if (plan.level === 4) return LILY_TRIPS[index % LILY_TRIPS.length];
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

/** The oar that turns the raft where it should go: toward the berth (level 3) or around the lily pad (level 4). */
export function farSide(trip: Trip): Side | null {
  if (trip.pad) return trip.pad.x > 0 ? 'right' : 'left';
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
    phase: 'rowing' as 'rowing' | 'drifting' | 'docked',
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
  if (state.phase === 'docked') return state;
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
  for (const side of playerStrokes) {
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
  if (trip.pad && state.leaf === null && sweepTouches(from, state, trip.pad, LEAF_RADIUS)) {
    state.leaf = state.rowed ? 'miss' : 'watched';
    state.leafTouched = true;
  }
  state.heading *= RELAX;
  state.boost *= Math.exp(-STEP / 0.6);
  state.frame++;

  if (state.y >= RIVER_LENGTH) {
    state.direct = trip.berth === null || Math.abs(state.x - berthCenter(trip)) <= 110;
    state.phase = state.direct ? 'docked' : 'drifting';
  }
  return state;
}

export function outcome(state: State, plan: Plan) {
  if (state.phase === 'rowing') return null;
  if (plan.level === 4) return state.leaf === 'miss' ? 'miss' : 'direct';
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
