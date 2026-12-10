import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { hinted, missEvery, newTally } from '../../progress/coach';
import { isSmooth, isStruggle, levelsInOrder } from '../../progress/difficulty';
import {
  delivered,
  describeLevel,
  farSide,
  FIRST_LOAD,
  goalOf,
  loadRound,
  loadTrip,
  loopPass,
  loopRound,
  loopTrip,
  FORK_TRIPS,
  forkMiss,
  forkTrip,
  FORK_DEAD,
  NOSE_Y,
  TIP_Y,
  initialState,
  LEAF_RADIUS,
  LEVELS,
  LILY_TRIPS,
  needsGlow,
  newTrip,
  openSide,
  outcome,
  passGoal,
  planFor,
  step,
  sweepTouches,
} from './logic';

type Trip = ReturnType<typeof newTrip>;
type Input = Parameters<typeof step>[1][number];
type Side = NonNullable<Trip['berth']>;
type StrokeList = (frame: number) => readonly Input[];

const SIDES = ['left', 'right'] as const;
const INPUTS = [...SIDES, 'both'] as const;
const MAX_TRIP_FRAMES = Math.ceil((11.6 + 3.2) * 60);
const opposite = (side: Side): Side => (side === 'left' ? 'right' : 'left');
const mirror = (input: Input): Input => (input === 'both' ? input : opposite(input));
const periodic =
  (input: Input, frames: number, limit = Infinity): StrokeList =>
  (frame) =>
    frame % frames === 0 && frame / frames < limit ? [input] : [];

function play(level: number, trip: Trip, inputs: StrokeList) {
  const plan = planFor(level);
  const state = initialState();
  let inBounds = true;
  let movingForward = true;
  let elapsed = 0;
  let rowingFrames = 0;
  let driftFrames = 0;
  for (; elapsed < MAX_TRIP_FRAMES && state.phase !== 'docked'; elapsed++) {
    const previousY = state.y;
    if (state.phase === 'rowing') rowingFrames++;
    else driftFrames++;
    step(state, inputs(elapsed), plan, trip);
    inBounds &&=
      Math.abs(state.x) <= 210 &&
      Math.abs(state.heading) <= 30 &&
      state.boost >= 0 &&
      state.boost <= 150 &&
      state.y >= 0 &&
      state.y <= 500;
    movingForward &&= state.y > previousY || state.phase !== 'rowing';
  }
  return { state, rowingFrames, driftFrames, inBounds, movingForward };
}

function seededInputs(seed: number) {
  const rng = new Rng(seed);
  const strokes = new Map<number, readonly Input[]>();
  for (let frame = 0; frame <= MAX_TRIP_FRAMES; frame += rng.int(12, 102)) {
    strokes.set(frame, [rng.pick(INPUTS)]);
  }
  return (frame: number) => strokes.get(frame) ?? [];
}

function roundTrips(level: number, seed: number) {
  const plan = planFor(level);
  const rng = new Rng(seed);
  const sides: Side[] = [];
  return Array.from({ length: plan.trips }, (_, index) => {
    const trip = newTrip(plan, rng, index, sides);
    if (trip.berth) sides.push(trip.berth);
    return trip;
  });
}

describe('Row Together trip plans', () => {
  it('keeps the lap and toddler ladders with two trips before the four-berth round', () => {
    expect(levelsInOrder(LEVELS.lap!)).toEqual([1, 2]);
    expect(levelsInOrder(LEVELS.toddler!)).toEqual([2, 3]);
    expect([1, 2, 3].map((level) => planFor(level).trips)).toEqual([2, 2, 4]);
  });

  it('starts the hard round with Bunny on the right and seeds both berths without runs of three', () => {
    const laterSides = new Set<Side>();
    for (let seed = 1; seed <= 200; seed++) {
      const trips = roundTrips(3, seed);
      expect(trips).toEqual(roundTrips(3, seed));
      expect(trips[0]).toMatchObject({ berth: 'right', friend: 'bunny' });
      for (const [index, trip] of trips.entries()) {
        expect(SIDES).toContain(trip.berth);
        expect(farSide(trip)).toBe(opposite(trip.berth!));
        if (index > 0) laterSides.add(trip.berth!);
        if (index >= 2) {
          expect(trip.berth === trips[index - 1].berth && trip.berth === trips[index - 2].berth).toBe(false);
        }
      }
    }
    expect(laterSides).toEqual(new Set(SIDES));
  });
});

describe.each([1, 2, 3])('Row Together level %i', (level) => {
  const plan = planFor(level);

  it('carries an untouched raft to its friend without a miss', () => {
    for (const trip of roundTrips(level, 12)) {
      const { state, rowingFrames, driftFrames } = play(level, trip, () => []);
      expect(state.phase).toBe('docked');
      expect(rowingFrames).toBeLessThanOrEqual(696);
      expect(driftFrames).toBeLessThanOrEqual(192);
      expect(outcome(state, plan)).toBe(level === 3 ? 'drift' : 'direct');
      expect(state.rowed).toBe(false);
    }
  });

  it('arrives within the travel and drift bound over 500 seeded patterns', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const trips = roundTrips(level, seed);
      const trip = trips[seed % trips.length];
      const { state, rowingFrames, driftFrames, inBounds, movingForward } = play(
        level,
        trip,
        seededInputs(seed),
      );
      expect(state.phase, String(seed)).toBe('docked');
      expect(rowingFrames, String(seed)).toBeLessThanOrEqual(696);
      expect(driftFrames, String(seed)).toBeLessThanOrEqual(192);
      expect(inBounds && movingForward, String(seed)).toBe(true);
      if (trip.berth) {
        const berthX = trip.berth === 'left' ? -170 : 170;
        expect(Math.abs(state.x - berthX)).toBeLessThanOrEqual(110);
      }
    }
  });

  it('replays the same stroke sequence deterministically at each frame', () => {
    const strokes = seededInputs(1703);
    const state = initialState();
    const replay = initialState();
    const trip = roundTrips(level, 1703)[0];
    for (let frame = 0; frame < MAX_TRIP_FRAMES; frame++) {
      step(state, strokes(frame), plan, trip);
      step(replay, strokes(frame), plan, trip);
      expect(replay).toEqual(state);
      if (state.phase === 'docked') break;
    }
  });

  it('mirrors position and heading frame for frame with both oars attended', () => {
    const state = initialState();
    const reflected = initialState();
    const trip = roundTrips(level, 1703)[0];
    const mirroredTrip = { ...trip, berth: trip.berth ? opposite(trip.berth) : null };
    const strokes = seededInputs(920);
    for (let frame = 0; frame < MAX_TRIP_FRAMES; frame++) {
      // Keep both real seats active so the single-player fallback does not take the left oar.
      const input = level === 2 && frame % 120 === 0 ? SIDES : strokes(frame);
      step(state, input, plan, trip);
      step(reflected, input.map(mirror), plan, mirroredTrip);
      expect(reflected.x + state.x).toBeCloseTo(0, 10);
      expect(reflected.heading + state.heading).toBeCloseTo(0, 10);
      expect(reflected.y).toBeCloseTo(state.y, 10);
      expect(reflected.phase).toBe(state.phase);
      if (state.phase === 'docked') break;
    }
  });
});

describe('Row Together strokes', () => {
  const plan = planFor(3);
  const trip = roundTrips(3, 1)[0];

  it('turns away from a single oar and keeps a lap touch straight', () => {
    const left = step(initialState(), ['left'], plan, trip);
    const right = step(initialState(), ['right'], plan, trip);
    expect(left.heading).toBeGreaterThan(11.5);
    expect(left.heading).toBeLessThanOrEqual(12);
    expect(right.heading).toBe(-left.heading);
    expect(left.x).toBeGreaterThan(0);
    expect(right.x).toBe(-left.x);
    const lap = planFor(1);
    const lapTrip = roundTrips(1, 1)[0];
    for (const input of INPUTS) {
      const state = step(initialState(), [input], lap, lapTrip);
      expect(state.heading).toBe(0);
      expect(state.x).toBe(0);
      expect(state.boost).toBeGreaterThan(85);
    }
  });

  it.each([23, 24])('cancels the turn for an opposite stroke after %i frames', (gap) => {
    const state = initialState();
    const relaxed = initialState();
    state.heading = 8;
    relaxed.heading = 8;
    for (let frame = 0; frame <= gap; frame++) {
      step(state, frame === 0 ? ['left'] : frame === gap ? ['right'] : [], plan, trip);
      step(relaxed, [], plan, trip);
    }
    expect(state.heading).toBeCloseTo(relaxed.heading, 8);
    expect(state.strokes).toContainEqual(expect.objectContaining({ side: 'right', together: true }));
  });

  it('lets the late opposite stroke turn the raft the other way', () => {
    const state = initialState();
    for (let frame = 0; frame <= 25; frame++) {
      step(state, frame === 0 ? ['left'] : frame === 25 ? ['right'] : [], plan, trip);
    }
    expect(state.heading).toBeLessThan(0);
    expect(state.strokes).toContainEqual(expect.objectContaining({ side: 'right', together: false }));
  });

  it('keeps the raft within the banks and turns it back toward the centre on a bump', () => {
    const state = initialState();
    state.x = 209;
    step(state, ['left'], plan, trip);
    step(state, ['left'], plan, trip);
    expect(state.x).toBeLessThanOrEqual(210);
    expect(state.bump).toBe(true);
    expect(state.heading).toBeLessThan(20);
  });
});

describe('Row Together pet oar', () => {
  const plan = planFor(2);
  const trip = roundTrips(2, 1)[0];

  it('waits three seconds for the left seat and pairs her next stroke a quarter second later', () => {
    const state = initialState();
    const joins: number[] = [];
    const pairs: number[] = [];
    for (let frame = 0; frame < 265; frame++) {
      step(state, frame === 65 || frame === 220 ? ['right'] : [], plan, trip);
      if (state.petJoined) joins.push(frame);
      for (const s of state.strokes) {
        if (s.source !== 'pet') continue;
        expect(s).toMatchObject({ side: 'left', together: true });
        pairs.push(frame);
      }
    }
    expect(joins).toHaveLength(1);
    expect(joins[0]).toBeGreaterThanOrEqual(179);
    expect(joins[0]).toBeLessThanOrEqual(180);
    expect(pairs).toEqual([235]);
  });

  it('cedes the oar to a grown-up at once and cancels the pending pet stroke', () => {
    const state = initialState();
    const joins: number[] = [];
    const petStrokes: number[] = [];
    for (let frame = 0; frame < 430; frame++) {
      const input: Input[] = frame === 215 ? ['left'] : [205, 240, 400].includes(frame) ? ['right'] : [];
      step(state, input, plan, trip);
      if (state.petJoined) joins.push(frame);
      if (state.strokes.some((s) => s.source === 'pet')) petStrokes.push(frame);
      if (frame === 215) {
        expect(state.strokes).toContainEqual(
          expect.objectContaining({ side: 'left', source: 'player', together: true }),
        );
      }
    }
    expect(joins).toHaveLength(2);
    expect(joins[1] - joins[0]).toBe(215);
    expect(petStrokes).toEqual([415]);
  });

  it.each([1, 3])('never takes the second seat at level %i', (level) => {
    const state = initialState();
    const otherPlan = planFor(level);
    const otherTrip = roundTrips(level, 1)[0];
    for (let frame = 0; frame < 320; frame++) {
      step(state, frame % 60 === 0 ? ['right'] : [], otherPlan, otherTrip);
      expect(state.petJoined).toBe(false);
      expect(state.strokes.some((s) => s.source === 'pet')).toBe(false);
    }
  });
});

describe.each(SIDES)('Row Together with the berth on the %s', (berth) => {
  const plan = planFor(3);
  const trip: Trip = { ...roundTrips(3, 1)[0], berth };
  const far = opposite(berth);

  it('docks directly when the far oar rows every 24 to 120 frames', () => {
    for (let every = 24; every <= 120; every++) {
      const { state } = play(3, trip, periodic(far, every));
      expect(outcome(state, plan), String(every)).toBe('direct');
    }
  });

  it('needs three far-oar strokes at 0.8-second spacing and has room for more', () => {
    const playWith = (limit: number) => outcome(play(3, trip, periodic(far, 48, limit)).state, plan);
    expect(playWith(2)).toBe('miss');
    for (let count = 3; count <= 10; count++) expect(playWith(count)).toBe('direct');
  });

  it('records one miss from the other oar and drifts to the berth anyway', () => {
    for (const every of [24, 48, 120]) {
      const { state } = play(3, trip, periodic(berth, every));
      expect(state.phase).toBe('docked');
      expect(outcome(state, plan)).toBe('miss');
      expect(state.direct).toBe(false);
    }
  });
});

it('counts two missed berths then two displayed glows as a struggling round', () => {
  const plan = planFor(3);
  const tally = newTally();
  const round = roundTrips(3, 123);
  const glowing: boolean[] = [];
  for (const [index, trip] of round.entries()) {
    const glow = needsGlow(plan, tally);
    glowing.push(glow);
    if (glow) hinted(tally);
    const side = index < 2 ? trip.berth! : farSide(trip)!;
    const { state } = play(3, trip, periodic(side, 48));
    if (outcome(state, plan) === 'miss') missEvery(tally);
  }
  expect(glowing).toEqual([false, false, true, true]);
  expect(tally).toEqual({ misses: 2, hints: 2 });
  const record = { level: 3, seconds: 30, at: 0, ...tally };
  expect(isStruggle(record)).toBe(true);
  expect(isSmooth(record)).toBe(false);
  for (const level of [1, 2]) expect(needsGlow(planFor(level), tally)).toBe(false);
});

describe('Row Together level 4, Lily pads', () => {
  const plan = planFor(4);
  const rng = new Rng(1);
  const segmentDistance = (
    a: { x: number; y: number },
    b: { x: number; y: number },
    c: { x: number; y: number },
  ) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = dx * dx + dy * dy;
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy) / len));
    return Math.hypot(a.x + t * dx - c.x, a.y + t * dy - c.y);
  };
  function trace(trip: Trip, inputs: StrokeList) {
    const state = initialState();
    let previous = { x: 0, y: 0 };
    let minDistance = Infinity;
    let contacts = 0;
    const xs: number[] = [];
    for (let frame = 0; frame < MAX_TRIP_FRAMES && state.phase !== 'docked'; frame++) {
      step(state, inputs(frame), plan, trip);
      minDistance = Math.min(minDistance, segmentDistance(previous, state, trip.pad!));
      previous = { x: state.x, y: state.y };
      if (state.leafTouched) contacts++;
      xs.push(state.x);
    }
    return { state, minDistance, contacts, xs };
  }
  const at =
    (frames: readonly number[], side: Side): StrokeList =>
    (frame) =>
      frames.includes(frame) ? [side] : [];
  const pads = [0, 1, 2, 3].map((i) => LILY_TRIPS[i]);

  it('has four authored pads with the open side opposite the steering oar', () => {
    expect(levelsInOrder(LEVELS.preschool!)).toEqual([3, 4]);
    expect(plan.trips).toBe(4);
    expect(pads.map((t) => t.pad)).toEqual([
      { x: 75, y: 260 },
      { x: -75, y: 260 },
      { x: 65, y: 310 },
      { x: -65, y: 310 },
    ]);
    for (const trip of pads) {
      expect(trip.berth).toBeNull();
      expect(farSide(trip)).toBe(trip.pad!.x > 0 ? 'right' : 'left');
      expect(openSide(trip)).toBe(opposite(farSide(trip)!));
    }
    expect(LEAF_RADIUS).toBe(91);
  });

  it('docks every trip with no strokes, and watching only touches the leaf as watched', () => {
    for (const trip of pads) {
      const { state, contacts } = trace(trip, () => []);
      expect(state.phase).toBe('docked');
      expect(state.leaf).toBe('watched');
      expect(contacts).toBe(1);
      expect(outcome(state, plan)).toBe('direct');
    }
  });

  it('docks every trip for 500 seeded stroke patterns with at most one contact', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const trip = pads[seed % 4];
      const { state, contacts } = trace(trip, seededInputs(seed));
      expect(state.phase, String(seed)).toBe('docked');
      expect(contacts, String(seed)).toBeLessThanOrEqual(1);
      expect(contacts === 1, String(seed)).toBe(state.leaf !== null);
    }
  });

  it('clears every pad by 20 units when the steering oar taps at 0.4, 1.2 and 2.0 seconds', () => {
    for (const trip of pads) {
      const { state, minDistance, contacts } = trace(trip, at([24, 72, 120], farSide(trip)!));
      expect(state.phase).toBe('docked');
      expect(state.leaf).toBeNull();
      expect(contacts).toBe(0);
      expect(minDistance - LEAF_RADIUS).toBeGreaterThanOrEqual(20);
      expect(outcome(state, plan)).toBe('direct');
    }
  });

  it('counts the wrong oar rowed three times as a miss that still docks', () => {
    for (const trip of pads) {
      const { state } = trace(trip, at([24, 72, 120], openSide(trip)!));
      expect(state.phase).toBe('docked');
      expect(state.leaf).toBe('miss');
      expect(outcome(state, plan)).toBe('miss');
    }
  });

  it.each([
    [0, 1],
    [2, 3],
  ])('mirrors trips %i and %i: mirrored x and the same leaf result', (a, b) => {
    expect(pads[b].pad).toEqual({ x: -pads[a].pad!.x, y: pads[a].pad!.y });
    for (let seed = 1; seed <= 100; seed++) {
      const list = seededInputs(seed);
      const first = trace(pads[a], list);
      const second = trace(pads[b], (f) => list(f).map(mirror));
      expect(second.xs.length).toBe(first.xs.length);
      first.xs.forEach((x, i) => expect(second.xs[i] + x).toBeCloseTo(0, 9));
      expect(second.state.leaf, String(seed)).toBe(first.state.leaf);
    }
  });

  it('counts tangency and a segment that passes through between frames', () => {
    const c = { x: 0, y: 100 };
    expect(sweepTouches({ x: 91, y: 0 }, { x: 91, y: 200 }, c, 91)).toBe(true);
    expect(sweepTouches({ x: 91.01, y: 0 }, { x: 91.01, y: 200 }, c, 91)).toBe(false);
    expect(sweepTouches({ x: 0, y: 0 }, { x: 0, y: 300 }, c, 10)).toBe(true);
    expect(sweepTouches({ x: 0, y: 0 }, { x: 0, y: 50 }, c, 10)).toBe(false);
    expect(sweepTouches({ x: 5, y: 5 }, { x: 5, y: 5 }, c, 91)).toBe(false);
    expect(sweepTouches({ x: 0, y: 100 }, { x: 0, y: 100 }, c, 0)).toBe(true);
  });

  const nearPad = (trip: Trip) => {
    const state = initialState();
    state.x = trip.pad!.x;
    state.y = trip.pad!.y - 50;
    return state;
  };

  it('scores a stroke on the contact frame as a miss, and a watched touch as watched', () => {
    const trip = pads[0];
    const hit = nearPad(trip);
    step(hit, ['left'], plan, trip);
    expect(hit.leafTouched).toBe(true);
    expect(hit.leaf).toBe('miss');
    const quiet = nearPad(trip);
    step(quiet, [], plan, trip);
    expect(quiet.leafTouched).toBe(true);
    expect(quiet.leaf).toBe('watched');
  });

  it('keeps a watched touch watched after a later stroke and never touches twice', () => {
    const trip = pads[0];
    const state = nearPad(trip);
    step(state, [], plan, trip);
    expect(state.leaf).toBe('watched');
    let touches = 0;
    for (let frame = 0; frame < MAX_TRIP_FRAMES && state.phase !== 'docked'; frame++) {
      step(state, frame % 10 === 0 ? [INPUTS[frame % 3]] : [], plan, trip);
      if (state.leafTouched) touches++;
      expect(state.leaf).toBe('watched');
    }
    expect(touches).toBe(0);
    expect(outcome(state, plan)).toBe('direct');
  });

  it('never sets the leaf from a bank bump', () => {
    for (const trip of pads) {
      for (const side of [-1, 1]) {
        const state = initialState();
        state.x = 209 * side;
        let bumped = false;
        for (let frame = 0; frame < 20; frame++) {
          step(state, [side > 0 ? 'left' : 'right'], plan, trip);
          bumped ||= state.bump;
          expect(state.leafTouched).toBe(false);
        }
        expect(bumped).toBe(true);
        expect(state.leaf).toBeNull();
      }
    }
  });

  it('counts two misses then two glowing trips as a struggling round', () => {
    const tally = newTally();
    const glowing: boolean[] = [];
    for (const [index, trip] of pads.entries()) {
      const glow = needsGlow(plan, tally);
      glowing.push(glow);
      if (glow) hinted(tally);
      const side = index < 2 ? openSide(trip)! : farSide(trip)!;
      const { state } = trace(trip, at([24, 72, 120], side));
      expect(state.phase).toBe('docked');
      if (outcome(state, plan) === 'miss') missEvery(tally);
    }
    expect(glowing).toEqual([false, false, true, true]);
    expect(tally).toEqual({ misses: 2, hints: 2 });
    expect(isStruggle({ level: 4, seconds: 30, at: 0, ...tally })).toBe(true);
  });

  it('replays the same four trips in order whatever the rng', () => {
    const first = [0, 1, 2, 3].map((i) => newTrip(plan, new Rng(i + 5), i));
    const again = [0, 1, 2, 3].map((i) => newTrip(plan, new Rng(i + 900), i));
    expect(first).toEqual(again);
    expect(first).toEqual(pads);
    expect(newTrip(plan, rng, 0)).toEqual(newTrip(plan, rng, 0));
  });

  it.each([1, 2, 3])('never sets the leaf at level %i', (level) => {
    for (let seed = 1; seed <= 50; seed++) {
      const trip = roundTrips(level, seed)[0];
      const { state } = play(level, trip, seededInputs(seed));
      expect(state.leaf).toBeNull();
      expect(state.leafTouched).toBe(false);
    }
    expect(needsGlow(planFor(level), { misses: 0 })).toBe(false);
  });
});

describe('Row Together level 5, Follow the picture', () => {
  const plan = planFor(5);
  const FPS = 60;
  const at = (frames: readonly number[], input: Input): StrokeList => {
    const set = new Set(frames);
    return (frame) => (set.has(frame) ? [input] : []);
  };
  const mirrored =
    (inputs: StrokeList): StrokeList =>
    (frame) =>
      inputs(frame).map(mirror);
  const sign = (side: Side) => (side === 'left' ? -1 : 1);

  /** Run a trip frame by frame, recording the invariants the wall and the nose promise. */
  function trace(trip: Trip, inputs: StrokeList) {
    const state = initialState();
    let forks = 0;
    let forkX = NaN;
    let wallOk = true;
    let crossed = false;
    let channelChanged = false;
    let taken: Side | null = null;
    let rowing = 0;
    let drift = 0;
    let frame = 0;
    for (; frame < MAX_TRIP_FRAMES && state.phase !== 'docked'; frame++) {
      if (state.phase === 'rowing') rowing++;
      else drift++;
      step(state, inputs(frame), plan, trip);
      if (state.forked) {
        forks++;
        forkX = state.x;
      }
      if (state.channel) {
        if (taken && taken !== state.channel) channelChanged = true;
        taken = state.channel;
        if (state.phase === 'rowing' && state.y > NOSE_Y && state.y <= TIP_Y) {
          const wall = Math.min(150, 2 * (state.y - NOSE_Y));
          wallOk &&= state.x * sign(state.channel) >= wall - 1e-6;
        }
        if (state.y >= NOSE_Y && state.y <= TIP_Y && state.x * sign(state.channel) < -1e-9) crossed = true;
      }
    }
    return { state, forks, forkX, wallOk, crossed, channelChanged, rowing, drift, trip };
  }

  const trips = (m: boolean) => [0, 1, 2, 3].map((i) => newTrip(plan, new Rng(i + 1), i, [], m));
  const allTrips = [...trips(false), ...trips(true)];
  const farStrokes = (trip: Trip, frames: readonly number[]) => at(frames, farSide(trip)!);
  const nearStrokes = (trip: Trip, frames: readonly number[]) => at(frames, trip.berth!);

  it('has four trips, the pre-K window and its title', () => {
    expect(plan).toEqual({ level: 5, trips: 4 });
    expect(LEVELS.prek).toEqual({ min: 4, max: 5 });
    expect(describeLevel(5)).toBe('Follow the picture');
    expect(LEVELS.preschool).toEqual({ min: 3, max: 4 });
    expect(LEVELS.toddler).toEqual({ min: 2, max: 3 });
    expect(LEVELS.lap).toEqual({ min: 1, max: 2 });
  });

  it('is deterministic whatever the rng, and replays the same trips', () => {
    for (const m of [false, true]) {
      expect(trips(m)).toEqual([0, 1, 2, 3].map((i) => newTrip(plan, new Rng(i * 77 + 9), i, ['left'], m)));
    }
    for (let seed = 1; seed <= 20; seed++) {
      for (const trip of allTrips) {
        const a = play(5, trip, seededInputs(seed));
        const b = play(5, trip, seededInputs(seed));
        expect(b.state).toEqual(a.state);
      }
    }
  });

  it('mirrors every side, friend and trajectory', () => {
    for (let i = 0; i < 4; i++) {
      const a = forkTrip(i, false);
      const b = forkTrip(i, true);
      expect(b.berth).toBe(opposite(a.berth!));
      expect(b.signs!.left).toEqual(a.signs!.right);
      expect(b.signs!.right).toEqual(a.signs!.left);
      expect(b.picture).toBe(a.picture);
      expect(b.friend).toBe(a.friend);
      for (let seed = 1; seed <= 30; seed++) {
        const inputs = seededInputs(seed);
        const x = play(5, a, inputs).state;
        const y = play(5, b, mirrored(inputs)).state;
        expect(y.x).toBeCloseTo(-x.x, 9);
        expect(y.y).toBeCloseTo(x.y, 9);
        expect(y.channel).toBe(x.channel && opposite(x.channel));
        expect(y.rowedAtFork).toBe(x.rowedAtFork);
        expect(outcome(y, plan, b)).toBe(outcome(x, plan, a));
      }
    }
  });

  it('takes the picture channel for any single far-side stroke by 3 s', () => {
    for (const trip of allTrips) {
      for (let f = 0; f <= 3 * FPS; f += 6) {
        const r = trace(trip, farStrokes(trip, [f]));
        expect(r.state.channel).toBe(trip.berth);
        expect(r.state.phase).toBe('docked');
        expect(r.state.direct).toBe(true);
        expect(outcome(r.state, plan, trip)).toBe('direct');
      }
    }
  });

  it('takes the other channel for any single near-side stroke by 3 s, scored once', () => {
    for (const trip of allTrips) {
      for (let f = 0; f <= 3 * FPS; f += 6) {
        const r = trace(trip, nearStrokes(trip, [f]));
        expect(r.state.channel).toBe(opposite(trip.berth!));
        expect(r.forks).toBe(1);
        expect(forkMiss(r.state, trip)).toBe(true);
        expect(outcome(r.state, plan, trip)).toBe('miss');
        expect(r.state.phase).toBe('docked');
        expect(r.state.x).toBe(sign(trip.berth!) * 170);
      }
    }
  });

  it('docks directly for 2-3 far-side strokes, first at 0-5 s, 0.6-1.0 s apart', () => {
    for (const trip of allTrips) {
      for (let first = 0; first <= 5 * FPS; first += 15) {
        for (const gap of [36, 42, 48, 54, 60]) {
          for (const count of [2, 3]) {
            const frames = Array.from({ length: count }, (_, k) => first + k * gap);
            const r = trace(trip, farStrokes(trip, frames));
            expect(r.state.channel).toBe(trip.berth);
            expect(r.state.direct).toBe(true);
            expect(outcome(r.state, plan, trip)).toBe('direct');
            expect(r.drift).toBe(0);
          }
        }
      }
    }
  });

  it('sends a watched trip and same-frame both oars down the picture channel with no miss', () => {
    for (const trip of allTrips) {
      const watched = trace(trip, () => []);
      expect(watched.state.channel).toBe(trip.berth);
      expect(Math.abs(watched.forkX)).toBeLessThanOrEqual(FORK_DEAD + 2);
      expect(watched.state.rowedAtFork).toBe(false);
      expect(outcome(watched.state, plan, trip)).toBe('direct');
      for (let f = 0; f <= 5 * FPS; f += 10) {
        for (const frames of [[f], [f, f + 40], [f, f + 40, f + 80, f + 120]]) {
          const r = trace(trip, at(frames, 'both'));
          expect(r.state.channel).toBe(trip.berth);
          // The wall's first push (2 per unit below the nose) may carry the centre a little past the dead zone.
          expect(Math.abs(r.forkX)).toBeLessThanOrEqual(FORK_DEAD + 2 * 3.5);
          expect(forkMiss(r.state, trip)).toBe(false);
          expect(outcome(r.state, plan, trip)).not.toBe('miss');
        }
      }
    }
  });

  it('never crosses the middle on the island and never changes channel', () => {
    for (let seed = 1; seed <= 150; seed++) {
      for (const trip of [allTrips[seed % 4], allTrips[4 + (seed % 4)]]) {
        const r = trace(trip, seededInputs(seed));
        expect(r.crossed).toBe(false);
        expect(r.wallOk).toBe(true);
        expect(r.channelChanged).toBe(false);
        expect(r.state.channel).not.toBeNull();
      }
    }
  });

  it('arrives within 11.6 s of river travel plus 3.2 s of drift, at a jetty or the picture berth', () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const trip of [allTrips[seed % 4], allTrips[4 + (seed % 4)]]) {
        const r = trace(trip, seededInputs(seed));
        expect(r.state.phase).toBe('docked');
        expect(r.rowing).toBeLessThanOrEqual(Math.ceil(11.6 * FPS));
        expect(r.drift).toBeLessThanOrEqual(Math.ceil(3.2 * FPS));
        expect(r.state.y).toBe(500);
        if (r.state.direct) expect(r.state.channel).toBe(trip.berth);
        else expect(r.state.x).toBe(sign(trip.berth!) * 170);
        expect(r.state.channel === trip.berth || r.state.direct === false).toBe(true);
      }
    }
  });

  it('counts at most one miss, and strokes after the nose never add one', () => {
    for (const trip of allTrips) {
      // Rowing only after the nose is never a miss, whichever oar.
      for (const side of SIDES) {
        for (const start of [420, 480, 540]) {
          const r = trace(trip, at([start, start + 40, start + 80], side));
          expect(r.forks).toBe(1);
          expect(r.state.channel).toBe(trip.berth);
          expect(forkMiss(r.state, trip)).toBe(false);
          expect(outcome(r.state, plan, trip)).not.toBe('miss');
        }
      }
      // A wrong turn stays one miss, and fixing it later does not undo or repeat it.
      const wrong = trace(trip, (f) =>
        f === 20 ? [trip.berth!] : f >= 420 && f % 40 === 0 ? [farSide(trip)!] : [],
      );
      expect(wrong.forks).toBe(1);
      expect(wrong.state.channel).toBe(opposite(trip.berth!));
      expect(outcome(wrong.state, plan, trip)).toBe('miss');
    }
    for (let seed = 1; seed <= 100; seed++) {
      const trip = allTrips[seed % 8];
      const r = trace(trip, seededInputs(seed));
      expect(r.forks).toBe(1);
    }
  });

  it('records two misses then two helped trips as a struggling round', () => {
    for (const m of [false, true]) {
      const round = trips(m);
      const tally = newTally();
      const glowing: boolean[] = [];
      for (const [index, trip] of round.entries()) {
        const glow = needsGlow(plan, tally);
        glowing.push(glow);
        if (glow) hinted(tally);
        const frames = [30, 90, 150];
        const r = trace(trip, index < 2 ? nearStrokes(trip, frames) : farStrokes(trip, frames));
        expect(r.state.phase).toBe('docked');
        if (outcome(r.state, plan, trip) === 'miss') missEvery(tally);
      }
      expect(glowing).toEqual([false, false, true, true]);
      expect(tally).toEqual({ misses: 2, hints: 2 });
      expect(isStruggle({ level: 5, seconds: 30, at: 0, ...tally })).toBe(true);
    }
  });

  it('authors the table: no crab with shell, no side three times, friends not tied to a side', () => {
    expect(FORK_TRIPS).toHaveLength(4);
    for (const m of [false, true]) {
      const round = [0, 1, 2, 3].map((i) => forkTrip(i, m));
      for (const trip of round) {
        const pics = [trip.signs!.left.picture, trip.signs!.right.picture];
        expect(pics).not.toContain(undefined);
        expect(pics.includes('crab') && pics.includes('shell')).toBe(false);
        expect(trip.picture === 'crab' && pics.includes('shell')).toBe(false);
        expect(trip.picture === 'shell' && pics.includes('crab')).toBe(false);
        expect(trip.signs![trip.berth!].picture).toBe(trip.picture);
        expect(trip.signs![opposite(trip.berth!)].picture).not.toBe(trip.picture);
        expect(trip.signs!.left.friend).not.toBe(trip.signs!.right.friend);
        expect(trip.friend).toBe(trip.signs![trip.berth!].friend);
      }
      const sides = round.map((t) => t.berth);
      for (let i = 2; i < sides.length; i++)
        expect(sides[i] === sides[i - 1] && sides[i] === sides[i - 2]).toBe(false);
      expect(new Set(sides).size).toBe(2);
      const friendsBySide = { left: new Set<string>(), right: new Set<string>() };
      for (const t of round) friendsBySide[t.berth!].add(t.friend);
      expect(friendsBySide.left.size).toBe(2);
      expect(friendsBySide.right.size).toBe(2);
    }
    expect([0, 1, 2, 3].map((i) => forkTrip(i, false).berth)).toEqual(['right', 'left', 'left', 'right']);
    expect(forkTrip(0, false).picture).toBe(forkTrip(2, false).signs!.right.picture);
    expect(forkTrip(4, false)).toEqual(forkTrip(0, false));
  });

  it('keeps the tip below the nose and the walls to level 5 only', () => {
    expect(TIP_Y).toBeGreaterThan(NOSE_Y);
    for (const level of [1, 2, 3, 4]) {
      const trip = roundTrips(level, 3)[0];
      const { state } = play(level, trip, seededInputs(3));
      expect(state.channel).toBeNull();
      expect(state.forked).toBe(false);
    }
  });
});

describe('Row Together level 6, Just enough', () => {
  const plan = planFor(6);
  const FPS = 60;
  const SEEDS = 2000;
  const at = (frames: readonly number[], input: Input): StrokeList => {
    const set = new Set(frames);
    return (frame) => (set.has(frame) ? [input] : []);
  };
  const mirrored =
    (inputs: StrokeList): StrokeList =>
    (frame) =>
      inputs(frame).map(mirror);
  const rounds = Array.from({ length: SEEDS }, (_, seed) => loadRound(new Rng(seed + 1)));

  function trace(trip: Trip, inputs: StrokeList) {
    const state = initialState();
    let forks = 0;
    let rowing = 0;
    let drift = 0;
    for (let frame = 0; frame < MAX_TRIP_FRAMES && state.phase !== 'docked'; frame++) {
      if (state.phase === 'rowing') rowing++;
      else drift++;
      step(state, inputs(frame), plan, trip);
      if (state.forked) forks++;
    }
    return { state, forks, rowing, drift };
  }

  // Two trips of each side, so every level 6 physics check covers a goal on the left and on the right.
  const trips = [0, 1, 2, 3].map((i) => loadTrip(loadRound(new Rng(i + 1)), i));
  const sample = (goal: Side): Trip => {
    const load =
      goal === 'right' ? { have: 5, want: 8, left: 2, right: 3 } : { have: 5, want: 8, left: 3, right: 2 };
    return loadTrip([load], 0);
  };
  const allTrips = [...trips, sample('left'), sample('right')];
  const farStrokes = (trip: Trip, frames: readonly number[]) => at(frames, farSide(trip)!);
  const nearStrokes = (trip: Trip, frames: readonly number[]) => at(frames, trip.goal!);

  it('has four trips and its own title', () => {
    expect(plan).toEqual({ level: 6, trips: 4 });
    expect(describeLevel(6)).toBe('Just enough');
    expect(describeLevel(5)).toBe('Follow the picture');
  });

  it('has the right crate fill the gap exactly and the other never', () => {
    for (const round of rounds) {
      expect(round).toHaveLength(4);
      for (const load of round) {
        const goal = goalOf(load);
        const other = opposite(goal);
        expect(load.have + load[goal]).toBe(load.want);
        expect(load.have + load[other]).not.toBe(load.want);
      }
    }
  });

  it('keeps crates in 1-9 differing by 1 or 2, with the order bands per trip', () => {
    for (const round of rounds) {
      for (const [i, load] of round.entries()) {
        for (const n of [load.left, load.right]) {
          expect(Number.isInteger(n)).toBe(true);
          expect(n).toBeGreaterThanOrEqual(1);
          expect(n).toBeLessThanOrEqual(9);
        }
        expect([1, 2]).toContain(Math.abs(load.left - load.right));
        expect(load.have).toBeGreaterThanOrEqual(2);
        if (i <= 1) expect(load.want).toBeLessThanOrEqual(10);
        if (i >= 2) {
          expect(load.want).toBeGreaterThanOrEqual(11);
          expect(load.want).toBeLessThanOrEqual(18);
          expect(load.have).toBeLessThanOrEqual(9);
        }
      }
    }
  });

  it('makes the right crate the larger on exactly two trips, trip 1 and one other', () => {
    for (const round of rounds) {
      const larger = round.map((load) => load[goalOf(load)] > load[opposite(goalOf(load))]);
      expect(larger.filter(Boolean)).toHaveLength(2);
      expect(larger[0]).toBe(true);
    }
  });

  it('runs two lefts and two rights, never three in a row, trip 1 right', () => {
    const orders = new Set<string>();
    for (const round of rounds) {
      const sides = round.map(goalOf);
      orders.add(sides.join(' '));
      expect(sides[0]).toBe('right');
      expect(sides.filter((s) => s === 'left')).toHaveLength(2);
      expect(sides.filter((s) => s === 'right')).toHaveLength(2);
      for (let i = 2; i < 4; i++) expect(sides[i] === sides[i - 1] && sides[i] === sides[i - 2]).toBe(false);
    }
    expect(orders.size).toBe(3);
  });

  it('never repeats a pair of amounts in a round', () => {
    for (const round of rounds) {
      expect(new Set(round.map((load) => `${load.have}/${load.want}`)).size).toBe(4);
    }
  });

  it('gives the same round for the same seed, starting with the authored trip', () => {
    for (let seed = 1; seed <= 200; seed++) {
      expect(loadRound(new Rng(seed))).toEqual(loadRound(new Rng(seed)));
    }
    for (const round of rounds) expect(round[0]).toEqual(FIRST_LOAD);
    expect(FIRST_LOAD).toEqual({ have: 5, want: 8, left: 2, right: 3 });
    expect(new Set(rounds.map((r) => JSON.stringify(r))).size).toBeGreaterThan(100);
  });

  it('builds trips from the round with the goal, the friend and no berth', () => {
    for (const round of rounds.slice(0, 200)) {
      for (let i = 0; i < 4; i++) {
        const trip = newTrip(plan, new Rng(1), i, [], false, round);
        expect(trip).toEqual(loadTrip(round, i));
        expect(trip.berth).toBeNull();
        expect(trip.load).toEqual(round[i]);
        expect(trip.goal).toBe(goalOf(round[i]));
        expect(trip.friend).toBe(i % 2 === 0 ? 'duck' : 'bunny');
        expect(farSide(trip)).toBe(opposite(trip.goal!));
      }
    }
    expect(newTrip(plan, new Rng(1)).load).toEqual(FIRST_LOAD);
  });

  it('delivers want for the goal channel and have plus the other crate otherwise', () => {
    for (const round of rounds) {
      for (let i = 0; i < 4; i++) {
        const trip = loadTrip(round, i);
        const { have, want, left, right } = round[i];
        expect(delivered(trip, trip.goal!)).toBe(want);
        expect(delivered(trip, opposite(trip.goal!))).toBe(have + (trip.goal === 'right' ? left : right));
        expect(delivered(trip, opposite(trip.goal!))).not.toBe(want);
      }
    }
    expect(delivered({ berth: null, friend: 'duck' }, 'left')).toBe(0);
  });

  it('is deterministic and mirrors every trajectory', () => {
    for (const trip of allTrips) {
      const flipped = { ...trip, goal: opposite(trip.goal!) };
      for (let seed = 1; seed <= 30; seed++) {
        const inputs = seededInputs(seed);
        const x = play(6, trip, inputs).state;
        expect(play(6, trip, inputs).state).toEqual(x);
        const y = play(6, flipped, mirrored(inputs)).state;
        expect(y.x).toBeCloseTo(-x.x, 9);
        expect(y.y).toBeCloseTo(x.y, 9);
        expect(y.channel).toBe(x.channel && opposite(x.channel));
        expect(y.rowedAtFork).toBe(x.rowedAtFork);
        expect(outcome(y, plan, flipped)).toBe(outcome(x, plan, trip));
      }
    }
  });

  it('takes the goal channel for a far-side stroke schedule at 0.5, 1.3 and 2.1 s', () => {
    for (const trip of allTrips) {
      const r = trace(trip, farStrokes(trip, [0.5 * FPS, 1.3 * FPS, 2.1 * FPS]));
      expect(r.state.channel).toBe(trip.goal);
      expect(r.state.phase).toBe('docked');
      expect(forkMiss(r.state, trip)).toBe(false);
      expect(outcome(r.state, plan, trip)).toBe('direct');
      for (let f = 0; f <= 3 * FPS; f += 6) {
        const single = trace(trip, farStrokes(trip, [f]));
        expect(single.state.channel).toBe(trip.goal);
        expect(outcome(single.state, plan, trip)).toBe('direct');
      }
    }
  });

  it('takes the other channel for a near-side schedule, scored as one miss', () => {
    for (const trip of allTrips) {
      const r = trace(trip, nearStrokes(trip, [0.5 * FPS, 1.3 * FPS, 2.1 * FPS]));
      expect(r.state.channel).toBe(opposite(trip.goal!));
      expect(r.forks).toBe(1);
      expect(forkMiss(r.state, trip)).toBe(true);
      expect(outcome(r.state, plan, trip)).toBe('miss');
      expect(r.state.phase).toBe('docked');
      for (let f = 0; f <= 3 * FPS; f += 6) {
        const single = trace(trip, nearStrokes(trip, [f]));
        expect(single.state.channel).toBe(opposite(trip.goal!));
        expect(single.forks).toBe(1);
        expect(outcome(single.state, plan, trip)).toBe('miss');
      }
    }
  });

  it('sends a watched trip and same-frame both oars to the goal channel with no miss', () => {
    for (const trip of allTrips) {
      const watched = trace(trip, () => []);
      expect(watched.state.channel).toBe(trip.goal);
      expect(watched.state.rowedAtFork).toBe(false);
      expect(outcome(watched.state, plan, trip)).toBe('direct');
      for (let f = 0; f <= 5 * FPS; f += 10) {
        for (const frames of [[f], [f, f + 40], [f, f + 40, f + 80, f + 120]]) {
          const r = trace(trip, at(frames, 'both'));
          expect(r.state.channel).toBe(trip.goal);
          expect(forkMiss(r.state, trip)).toBe(false);
          expect(outcome(r.state, plan, trip)).toBe('direct');
        }
      }
    }
  });

  it('never adds a miss for strokes after the nose, and scores at most one per trip', () => {
    for (const trip of allTrips) {
      for (const side of SIDES) {
        for (const start of [420, 480, 540]) {
          const r = trace(trip, at([start, start + 40, start + 80], side));
          expect(r.forks).toBe(1);
          expect(r.state.channel).toBe(trip.goal);
          expect(forkMiss(r.state, trip)).toBe(false);
          expect(outcome(r.state, plan, trip)).toBe('direct');
        }
      }
      const wrong = trace(trip, (f) =>
        f === 20 ? [trip.goal!] : f >= 420 && f % 40 === 0 ? [farSide(trip)!] : [],
      );
      expect(wrong.forks).toBe(1);
      expect(outcome(wrong.state, plan, trip)).toBe('miss');
    }
  });

  it('only ever ends direct or miss, and always docks in time', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const trip = allTrips[seed % allTrips.length];
      const r = trace(trip, seededInputs(seed));
      expect(r.state.phase).toBe('docked');
      expect(r.state.channel).not.toBeNull();
      expect(r.forks).toBe(1);
      expect(r.rowing).toBeLessThanOrEqual(Math.ceil(11.6 * FPS));
      expect(['direct', 'miss']).toContain(outcome(r.state, plan, trip));
      expect(outcome(r.state, plan, trip) === 'miss').toBe(forkMiss(r.state, trip));
    }
    expect(outcome(initialState(), plan, trips[0])).toBeNull();
  });

  it('records two misses then two helped trips as a struggling round', () => {
    const round = loadRound(new Rng(7));
    const tally = newTally();
    const glowing: boolean[] = [];
    for (let index = 0; index < 4; index++) {
      const trip = loadTrip(round, index);
      const glow = needsGlow(plan, tally);
      glowing.push(glow);
      if (glow) hinted(tally);
      const frames = [30, 90, 150];
      const r = trace(trip, index < 2 ? nearStrokes(trip, frames) : farStrokes(trip, frames));
      expect(r.state.phase).toBe('docked');
      if (outcome(r.state, plan, trip) === 'miss') missEvery(tally);
    }
    expect(glowing).toEqual([false, false, true, true]);
    expect(tally).toEqual({ misses: 2, hints: 2 });
    expect(isStruggle({ level: 6, seconds: 30, at: 0, ...tally })).toBe(true);
  });

  it('leaves levels 1 to 5 without a goal or load', () => {
    for (const level of [1, 2, 3, 4, 5]) {
      const trip = roundTrips(level, 3)[0];
      expect(trip.goal).toBeUndefined();
      expect(trip.load).toBeUndefined();
    }
  });
});

describe('Row Together level 7, The loop', () => {
  const plan = planFor(7);
  const firstLoad = { have: 5, want: 10, tree: 3, crate: 2, laps: 1 };
  const firstTrip = (side: Side) => loopTrip([firstLoad], 0, side);
  const schedule =
    (...oars: Input[]): StrokeList =>
    (frame) =>
      [30, 78, 126].includes(frame) ? oars : [];
  const watched: StrokeList = () => [];

  function trace(trip: Trip, inputs: StrokeList) {
    const state = initialState();
    let forks = 0;
    let frames = 0;
    for (; frames < MAX_TRIP_FRAMES && state.phase === 'rowing'; frames++) {
      step(state, inputs(frames), plan, trip);
      if (state.forked) forks++;
    }
    return { state, frames, forks, result: outcome(state, plan, trip) };
  }

  function playDelivery(trip: Trip, inputs: (pass: number, trip: Trip) => StrokeList) {
    const load = trip.loop!;
    const results: ReturnType<typeof trace>['result'][] = [];
    let aboard = load.have;
    for (let i = 0; i < load.laps + 2; i++) {
      const pass = loopPass(trip, aboard);
      const { state, result } = trace(pass, inputs(i, pass));
      results.push(result);
      if (state.phase === 'docked') return { results, got: delivered(pass, state.channel!) };
      expect(state.phase).toBe('looped');
      aboard += load.tree;
    }
    throw new Error('The delivery exceeded its loop cap');
  }

  it('adds only level 7 to the school window and gives it four deliveries', () => {
    expect(LEVELS).toEqual({
      lap: { min: 1, max: 2 },
      toddler: { min: 2, max: 3 },
      preschool: { min: 3, max: 4 },
      prek: { min: 4, max: 5 },
      school: { min: 5, max: 7 },
    });
    expect(levelsInOrder(LEVELS.school!)).toEqual([5, 6, 7]);
    expect(describeLevel(7)).toBe('The loop');
    expect(plan.trips).toBe(4);
  });

  it('seeds fair, distinct amounts and reaches the order on exactly the required pass over 2,000 rounds', () => {
    const lapOrders = new Set<string>();
    for (let seed = 1; seed <= 2_000; seed++) {
      const round = loopRound(new Rng(seed));
      expect(round, `seed ${seed}`).toEqual(loopRound(new Rng(seed)));
      expect(round).toHaveLength(4);
      expect(round[0]).toMatchObject(firstLoad);
      const lapOrder = round.slice(1).map((load) => load.laps);
      lapOrders.add(lapOrder.join());
      expect([...lapOrder].sort()).toEqual([0, 1, 2]);
      expect(
        new Set(round.map(({ have, want, tree, crate }) => `${have}/${want}/${tree}/${crate}`)).size,
        `duplicate amounts for seed ${seed}`,
      ).toBe(4);

      for (const [index, load] of round.entries()) {
        const { have, want, tree, crate, laps } = load;
        expect(Number.isInteger(have) && have >= 2 && have <= 9).toBe(true);
        expect(Number.isInteger(tree) && tree >= 2 && tree <= 5).toBe(true);
        expect(Number.isInteger(crate) && crate >= 1 && crate <= 4).toBe(true);
        expect(tree).not.toBe(crate);
        expect(want).toBe(have + laps * tree + crate);
        expect(want >= (index < 2 ? 6 : 11) && want <= (index < 2 ? 10 : 20)).toBe(true);

        const side = SIDES[seed % 2];
        const trip = loopTrip(round, index, side);
        for (let lap = 0; lap <= laps; lap++) {
          const aboard = have + lap * tree;
          const pass = loopPass(trip, aboard);
          const final = lap === laps;
          expect(passGoal(load, aboard)).toBe(final ? 'jetty' : 'loop');
          expect(pass.loop?.have).toBe(have);
          expect(pass.aboard).toBe(aboard);
          expect(pass.goal).toBe(final ? opposite(side) : side);
          expect(pass.berth).toBe(opposite(side));
          expect(pass.carried).toBeFalsy();
          expect(delivered(pass, pass.goal!)).toBe(final ? want : aboard);
        }
        expect(passGoal(load, have + (laps + 1) * tree)).toBeNull();
      }
    }
    expect(lapOrders).toHaveLength(6);
  });

  it('builds each indexed trip from the round on the same side as the first', () => {
    const round = loopRound(new Rng(280));
    const opening = newTrip(plan, new Rng(1));
    expect(opening.loop).toMatchObject(firstLoad);
    for (const mirror of [false, true]) {
      const side = newTrip(plan, new Rng(1), 0, [], mirror, undefined, round).loop!.side;
      for (const [index, load] of round.entries()) {
        const trip = newTrip(plan, new Rng(10), index, [], mirror, undefined, round);
        expect(trip).toEqual(loopTrip(round, index, side));
        expect(trip.loop).toMatchObject({ ...load, side });
        expect(trip.berth).toBe(opposite(side));
      }
    }
    const mirrored = newTrip(plan, new Rng(1), 0, [], true);
    expect(mirrored.loop?.side).toBe(opposite(opening.loop!.side));
  });

  it('takes the goal on both loop sides for a timely single stroke or the ghost finger schedule', () => {
    for (const side of SIDES) {
      const trip = firstTrip(side);
      for (const aboard of [5, 8]) {
        const pass = loopPass(trip, aboard);
        const oar = farSide(pass)!;
        const strategies = [schedule(oar)];
        for (let tap = 0; tap <= 180; tap += 6) {
          strategies.push((frame) => (frame === tap ? [oar] : []));
        }
        for (const inputs of strategies) {
          const { state, forks, result } = trace(pass, inputs);
          expect(state.channel).toBe(pass.goal);
          expect(forks).toBe(1);
          expect(forkMiss(state, pass)).toBe(false);
          expect(state.phase).toBe(aboard === 5 ? 'looped' : 'docked');
          expect(result).toBe(aboard === 5 ? 'loop' : 'direct');
          if (aboard === 5) {
            expect(state.y).toBeGreaterThanOrEqual(TIP_Y);
            expect(state.y).toBeLessThan(TIP_Y + 4);
            const before = { x: state.x, y: state.y, frame: state.frame };
            step(state, [oar], plan, pass);
            expect(state).toMatchObject({ ...before, phase: 'looped', strokes: [] });
          } else {
            expect(state.direct).toBe(true);
          }
        }
      }
    }
  });

  it('mirrors deterministic physics through both terminal phases', () => {
    for (const aboard of [5, 8, 11]) {
      const left = loopPass(firstTrip('left'), aboard);
      const right = loopPass(firstTrip('right'), aboard);
      for (let seed = 1; seed <= 35; seed++) {
        const inputs = seededInputs(seed);
        const a = trace(left, inputs);
        const b = trace(right, (frame) => inputs(frame).map(mirror));
        expect(trace(left, inputs)).toEqual(a);
        expect(b.frames).toBe(a.frames);
        expect(b.state.x).toBeCloseTo(-a.state.x, 10);
        expect(b.state.y).toBeCloseTo(a.state.y, 10);
        expect(b.state.channel).toBe(opposite(a.state.channel!));
        expect(b.state.phase).toBe(a.state.phase);
        expect(b.result).toBe(a.result);
        expect(b.forks).toBe(1);
      }
    }
  });

  it('carries watched, balanced and only-late strokes along the goal without a miss', () => {
    for (const side of SIDES) {
      const round = loopRound(new Rng(834));
      for (const [index, load] of round.entries()) {
        const trip = loopTrip(round, index, side);
        const late: StrokeList = (frame) => (frame >= 420 && frame % 40 === 0 ? ['right'] : []);
        for (const inputs of [
          watched,
          schedule('both'),
          schedule(...SIDES),
          schedule('right', 'left'),
          late,
        ]) {
          const { results, got } = playDelivery(trip, () => inputs);
          expect(results).toEqual([...Array.from({ length: load.laps }, () => 'loop'), 'direct']);
          expect(got).toBe(load.want);
        }
      }
    }
  });

  it('docks a too-soon pass short and carries an extra lap to the jetty without taking strokes', () => {
    for (const side of SIDES) {
      const trip = firstTrip(side);
      const early = playDelivery(trip, () => schedule(side));
      expect(early).toEqual({ results: ['early'], got: 7 });

      const extra = playDelivery(trip, () => schedule(opposite(side)));
      expect(extra).toEqual({ results: ['loop', 'extra', 'direct'], got: 13 });

      const carried = loopPass(trip, 11);
      expect(carried).toMatchObject({
        aboard: 11,
        goal: opposite(side),
        berth: opposite(side),
        carried: true,
      });
      const idle = trace(carried, watched);
      expect(trace(carried, (frame) => (frame % 30 === 0 ? [opposite(side)] : []))).toEqual(idle);
      expect(idle.state.rowed).toBe(false);
      expect(idle.state.direct).toBe(true);
      expect(idle.state.channel).toBe(opposite(side));
      expect(idle.state.phase).toBe('docked');
      expect(delivered(carried, idle.state.channel!)).toBe(13);
    }
  });

  it('limits forced wrong choices to one miss per delivery and at most twelve passes in a round', () => {
    const round = loopRound(new Rng(217));
    const allExtra = round.map((load, index) => {
      const trip = loopTrip(round, index, 'left');
      const delivery = playDelivery(trip, () => schedule('right'));
      expect(delivery.results.filter((pass) => pass === 'extra' || pass === 'early')).toEqual(['extra']);
      expect(delivery.results).toHaveLength(load.laps + 2);
      expect(delivery.got).toBe(load.want + load.tree);
      return delivery.results.length;
    });
    expect(allExtra.reduce((total, passes) => total + passes, 0)).toBe(12);
  });

  it('opens the trip-level hint after two misses, and every helped pass points to progress', () => {
    const round = loopRound(new Rng(71));
    const tally = newTally();
    const helped: boolean[] = [];
    for (const [index, load] of round.entries()) {
      const trip = loopTrip(round, index, 'left');
      const glow = needsGlow(plan, tally);
      helped.push(glow);
      if (glow) hinted(tally);
      const delivery = playDelivery(trip, (_pass, current) =>
        schedule(glow ? farSide(current)! : current.goal!),
      );
      for (const result of delivery.results) {
        if (result === 'early' || result === 'extra') missEvery(tally);
      }
      if (glow) {
        expect(delivery.results).toHaveLength(load.laps + 1);
        expect(delivery.got).toBe(load.want);
      }
    }
    expect(helped).toEqual([false, false, true, true]);
    expect(tally).toEqual({ misses: 2, hints: 2 });
    expect(isStruggle({ level: 7, seconds: 85, at: 0, ...tally })).toBe(true);
  });
});
