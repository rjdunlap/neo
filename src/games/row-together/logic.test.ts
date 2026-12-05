import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { hinted, missEvery, newTally } from '../../progress/coach';
import { isSmooth, isStruggle, levelsInOrder } from '../../progress/difficulty';
import {
  farSide,
  initialState,
  LEAF_RADIUS,
  LEVELS,
  LILY_TRIPS,
  needsGlow,
  newTrip,
  openSide,
  outcome,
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
