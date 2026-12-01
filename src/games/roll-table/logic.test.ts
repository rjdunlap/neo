import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  CUT_SPOTS,
  GRAB_R,
  HINT_BUDGET,
  HINT_SIZE,
  LAUNCH,
  MAX_PULL,
  PIN_DOWN,
  POCKET_R,
  POCKETS,
  RACKS,
  RACK_FRONTS,
  RACK_SHIFTS,
  RADIUS,
  RINGS,
  RING_R,
  SPEED_PER_PULL,
  STEP,
  STRAIGHT_SPOTS,
  TABLE_H,
  TABLE_W,
  cloneTable,
  envelopePoints,
  finished,
  hintShot,
  launchBody,
  makeRound,
  planFor,
  play,
  rackPins,
  shoot,
  standingPins,
  startTable,
  step,
  stillRolling,
  tableLayout,
  toScreen,
  weightFeedback,
  type Round,
} from './logic';
import * as logic from './logic';

const DEG = Math.PI / 180;
const roundOf = (level: number, part: Partial<Round>): Round => ({
  level,
  goal: planFor(level).goal,
  pins: [],
  rings: [],
  targets: [],
  ...part,
});
const allRacks = () =>
  RACKS.flatMap((rack) =>
    RACK_SHIFTS.flatMap((shift) => RACK_FRONTS.map((front) => rackPins(rack, shift, front))),
  );

describe('Roll Table plans and rounds', () => {
  it('has three levels with their frictions and goals', () => {
    expect([1, 2, 3].map((l) => planFor(l).friction)).toEqual([150, 560, 240]);
    expect([1, 2, 3].map((l) => planFor(l).goal)).toEqual([6, 3, 3]);
  });

  it('seeds each level from its authored layouts', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r1 = makeRound(planFor(1), new Rng(seed));
      expect(r1.pins).toHaveLength(6);
      expect(allRacks().some((p) => JSON.stringify(p) === JSON.stringify(r1.pins))).toBe(true);
      const r2 = makeRound(planFor(2), new Rng(seed));
      expect(r2.rings).toHaveLength(3);
      for (let k = 1; k < 3; k++) expect(r2.rings[k]).not.toEqual(r2.rings[k - 1]);
      const r3 = makeRound(planFor(3), new Rng(seed));
      expect(r3.targets).toHaveLength(3);
      expect(STRAIGHT_SPOTS).toContainEqual(r3.targets[0]);
      expect(CUT_SPOTS).toContainEqual(r3.targets[1]);
      expect(CUT_SPOTS).toContainEqual(r3.targets[2]);
      expect(r3.targets[1]).not.toEqual(r3.targets[2]);
    }
  });

  it('keeps every pin on the lane, clear of the others and the pit', () => {
    for (const pins of allRacks()) {
      for (const p of pins) {
        expect(p.x).toBeGreaterThanOrEqual(RADIUS.pin);
        expect(p.x).toBeLessThanOrEqual(TABLE_W - RADIUS.pin);
        expect(p.y).toBeGreaterThan(logic.PIT_Y + RADIUS.pin);
      }
      for (let i = 0; i < pins.length; i++)
        for (let j = i + 1; j < pins.length; j++)
          expect(Math.hypot(pins[i].x - pins[j].x, pins[i].y - pins[j].y)).toBeGreaterThan(2 * RADIUS.pin);
    }
  });
});

describe('Roll Table solver', () => {
  const replay = (level: number, seed: number, shots: { angle: number; pull: number }[]) => {
    const t = startTable(makeRound(planFor(level), new Rng(seed)));
    const events: unknown[] = [];
    for (const s of shots) {
      shoot(t, s.angle, s.pull);
      events.push(play(t));
    }
    return { t, events };
  };

  it('is deterministic, also after the shots go through JSON', () => {
    const shots = [
      { angle: 0.1, pull: 180 },
      { angle: -0.3, pull: 120 },
      { angle: 0.05, pull: 220 },
    ];
    for (const level of [1, 2, 3]) {
      const a = replay(level, 7, shots);
      const b = replay(level, 7, JSON.parse(JSON.stringify(shots)) as typeof shots);
      expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    }
  });

  it('never steps a body past a contact', () => {
    const smallest = Math.min(...Object.values(RADIUS));
    expect(SPEED_PER_PULL * MAX_PULL * STEP).toBeLessThan(smallest);
    const t = startTable(roundOf(1, { pins: [{ x: 200, y: 300 }] }));
    shoot(t, 0, MAX_PULL);
    expect(play(t).events.some((e) => e.kind === 'hit')).toBe(true);
  });

  it('brings everything to rest inside the table, with no NaN and no deep overlap', () => {
    const rng = new Rng(99);
    for (const level of [1, 2, 3])
      for (let seed = 1; seed <= 500; seed++) {
        const t = startTable(makeRound(planFor(level), new Rng(seed)));
        shoot(t, rng.range(-1.2, 1.2), rng.range(24, 220));
        while (stillRolling(t) && t.t < logic.ROLL_CAP) step(t);
        expect(stillRolling(t)).toBe(false);
        const live = t.bodies.filter((b) => !b.gone);
        for (const b of live) {
          expect(Number.isFinite(b.x) && Number.isFinite(b.y)).toBe(true);
          expect(b.x).toBeGreaterThanOrEqual(b.r - 0.01);
          expect(b.x).toBeLessThanOrEqual(TABLE_W - b.r + 0.01);
          expect(b.y).toBeLessThanOrEqual(TABLE_H - b.r + 0.01);
          expect(b.y).toBeGreaterThanOrEqual(level === 1 ? logic.PIT_Y : b.r - 0.01);
        }
        for (let i = 0; i < live.length; i++)
          for (let j = i + 1; j < live.length; j++) {
            const [a, b] = [live[i], live[j]];
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r - 2);
          }
      }
  });

  it('stops a straight roll at v² / (2 · friction)', () => {
    for (const level of [1, 2, 3]) {
      const { friction } = planFor(level);
      // Five pulls whose stops stay on the table (a long level 1 roll drops into the pit).
      for (const pull of [30, 45, 60, 75, 90]) {
        const t = startTable(roundOf(level, level === 2 ? { rings: [{ x: 200, y: 100 }] } : {}));
        // An empty table: no target on level 3.
        t.bodies = t.bodies.filter((b) => b.id === t.launch);
        shoot(t, 0, pull);
        while (stillRolling(t)) step(t);
        const v = SPEED_PER_PULL * pull;
        expect(Math.abs(LAUNCH.y - launchBody(t).y - (v * v) / (2 * friction))).toBeLessThan(2);
      }
    }
  });

  it('counts a pin moved more than PIN_DOWN as down and puts one that moved less back on its spot', () => {
    const t = startTable(
      roundOf(1, {
        pins: [
          { x: 120, y: 200 },
          { x: 300, y: 200 },
        ],
      }),
    );
    const [a, b] = standingPins(t);
    t.rolling = true;
    a.x += PIN_DOWN + 1;
    b.x += PIN_DOWN - 1;
    const r = logic.endRoll(t);
    expect(r.gained).toBe(1);
    expect(standingPins(t).map((p) => p.id)).toEqual([b.id]);
    expect(standingPins(t)[0].x).toBe(300);
    expect(t.done).toBe(1);
  });
});

describe('Roll Table hint', () => {
  /** The hint player: always takes the hint. */
  const greedy = (round: Round, max: number) => {
    const t = startTable(round);
    let rolls = 0;
    while (!finished(t) && rolls < max) {
      const s = hintShot(t)!;
      expect(logic.lastHintRolls).toBeLessThanOrEqual(HINT_BUDGET);
      shoot(t, s.angle, s.pull);
      play(t);
      rolls++;
    }
    return { t, rolls };
  };

  it('finishes every level 1 rack within a few rolls', () => {
    for (const pins of allRacks()) expect(greedy(roundOf(1, { pins }), 6).t.done).toBe(6);
  });

  it('brings every level 2 stone home in one roll each, with a wide window of weights', () => {
    for (const c of RINGS) {
      const t = startTable(roundOf(2, { rings: [c, c, c] }));
      const s = hintShot(t)!;
      let lo = Infinity;
      let hi = -Infinity;
      for (let pull = 24; pull <= MAX_PULL; pull++) {
        const c2 = cloneTable(t);
        shoot(c2, s.angle, pull);
        if (play(c2).gained) {
          lo = Math.min(lo, pull);
          hi = Math.max(hi, pull);
        }
      }
      expect(s.pull).toBeGreaterThanOrEqual(lo);
      expect(s.pull).toBeLessThanOrEqual(hi);
      expect(hi - lo).toBeGreaterThanOrEqual(30);
      expect(greedy(roundOf(2, { rings: [c, c, c] }), 3).t.done).toBe(3);
    }
  });

  it('pots every level 3 target with a forgiving hint: a degree or four pull units off still pots', () => {
    for (const spot of [...STRAIGHT_SPOTS, ...CUT_SPOTS]) {
      const t = startTable(roundOf(3, { targets: [spot, spot, spot] }));
      const s = hintShot(t)!;
      for (const [da, dp] of [
        [0, 0],
        [1, 0],
        [-1, 0],
        [0, 4],
        [0, -4],
      ]) {
        const c = cloneTable(t);
        shoot(c, s.angle + da * DEG, s.pull + dp);
        expect(play(c).gained, `${JSON.stringify(spot)} ${da}° ${dp}`).toBe(1);
      }
      expect(greedy(roundOf(3, { targets: [spot, spot, spot] }), 3).t.done).toBe(3);
    }
  });

  it('finishes seeded rounds at every level by hints alone', () => {
    for (const level of [1, 2, 3])
      for (let seed = 1; seed <= 30; seed++) {
        const round = makeRound(planFor(level), new Rng(seed));
        expect(greedy(round, level === 1 ? 6 : 3).t.done).toBe(planFor(level).goal);
      }
  });

  it('is never worse than a straight roll at pull 160', () => {
    for (const level of [1, 3])
      for (let seed = 1; seed <= 20; seed++) {
        const t = startTable(makeRound(planFor(level), new Rng(seed)));
        const s = hintShot(t)!;
        const a = cloneTable(t);
        shoot(a, s.angle, s.pull);
        const b = cloneTable(t);
        shoot(b, 0, 160);
        expect(play(a).gained).toBeGreaterThanOrEqual(play(b).gained);
      }
  });

  it('gives nothing on a finished table or mid-roll, and never rolls zero times to a finish', () => {
    const t = startTable(makeRound(planFor(2), new Rng(3)));
    expect(finished(t)).toBe(false);
    const s = hintShot(t)!;
    shoot(t, s.angle, s.pull);
    expect(hintShot(t)).toBeNull();
    play(t);
    t.done = t.goal;
    expect(hintShot(t)).toBeNull();
  });
});

describe('Roll Table feedback', () => {
  it('says harder only when the stone never reached the ring centre, softer only when it went past', () => {
    for (const c of RINGS)
      for (let pull = 40; pull <= MAX_PULL; pull += 6)
        for (const da of [-4, 0, 4]) {
          const t = startTable(roundOf(2, { rings: [c, c, c] }));
          const angle = Math.atan2(c.x - LAUNCH.x, LAUNCH.y - c.y) + da * DEG;
          shoot(t, angle, pull);
          while (stillRolling(t) && t.t < logic.ROLL_CAP) step(t);
          const minY = t.roll.minY;
          const stone = { ...launchBody(t) };
          const r = logic.endRoll(t);
          if (r.gained) continue;
          if (r.feedback === 'harder') expect(minY).toBeGreaterThanOrEqual(c.y);
          if (r.feedback === 'softer') expect(minY).toBeLessThan(c.y);
          expect(weightFeedback(minY, stone, c)).toBe(r.feedback);
        }
  });

  it('says left or right from where the ball crossed the front pins', () => {
    const pins = [{ x: 200, y: 200 }];
    for (const [angle, want] of [
      [-0.3, 'right'],
      [0.3, 'left'],
    ] as const) {
      const t = startTable(roundOf(1, { pins }));
      shoot(t, angle, 120);
      const r = play(t);
      expect(r.gained).toBe(0);
      expect(r.feedback).toBe(want);
    }
  });

  it('tells a level 3 player who potted the white to push softer', () => {
    const t = startTable(
      roundOf(3, {
        targets: [
          { x: 200, y: 100 },
          { x: 200, y: 100 },
          { x: 200, y: 100 },
        ],
      }),
    );
    // Search for a roll that pots the white and not the target.
    let found = false;
    for (let a = -70; a <= 70 && !found; a += 1)
      for (const pull of [200, 220]) {
        const c = cloneTable(t);
        shoot(c, a * DEG, pull);
        while (stillRolling(c) && c.t < logic.ROLL_CAP) step(c);
        const whitePotted = c.roll.whitePotted;
        const r = logic.endRoll(c);
        if (whitePotted && !r.gained) {
          expect(r.feedback).toBe('softer');
          found = true;
          break;
        }
      }
    expect(found).toBe(true);
  });
});

describe('Roll Table layout', () => {
  const views = [
    { w: 1024, h: 768 },
    { w: 1366, h: 768 },
    { w: 768, h: 1024, upright: true as const },
    { w: 768, h: 1231, upright: true as const },
    { w: 768, h: 1662, upright: true as const },
  ];
  const inside = (p: { x: number; y: number }, v: { w: number; h: number }) =>
    p.x >= 0 && p.x <= v.w && p.y >= 0 && p.y <= v.h;
  const outOfPet = (x0: number, y1: number, v: { h: number }) => x0 >= 150 || y1 <= v.h - 150;

  it('keeps the table, the grab circle, the whole pull and the Hint button in view, apart and clear of the pet', () => {
    expect(HINT_SIZE).toBeGreaterThanOrEqual(100);
    expect(2 * GRAB_R).toBeGreaterThanOrEqual(100);
    for (const v of views) {
      const l = tableLayout(v);
      const corners = [
        [0, 0],
        [TABLE_W, 0],
        [0, TABLE_H],
        [TABLE_W, TABLE_H],
      ].map(([x, y]) => toScreen(l, x, y));
      for (const c of corners) expect(inside(c, v)).toBe(true);
      const xs = corners.map((c) => c.x);
      const ys = corners.map((c) => c.y);
      const table = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
      // Clear of the shell's top buttons.
      expect(table.y0).toBeGreaterThanOrEqual(v.upright ? 150 : 100);
      expect(outOfPet(table.x0, table.y1, v)).toBe(true);
      for (const p of [
        ...envelopePoints(l),
        { x: l.launch.x - GRAB_R, y: l.launch.y },
        { x: l.launch.x + GRAB_R, y: l.launch.y },
      ]) {
        expect(inside(p, v)).toBe(true);
        expect(p.x >= 150 || p.y <= v.h - 150).toBe(true);
      }
      const h = HINT_SIZE / 2;
      const hint = { x0: l.hint.x - h, x1: l.hint.x + h, y0: l.hint.y - h, y1: l.hint.y + h };
      expect(inside({ x: hint.x0, y: hint.y0 }, v) && inside({ x: hint.x1, y: hint.y1 }, v)).toBe(true);
      expect(outOfPet(hint.x0, hint.y1, v)).toBe(true);
      expect(hint.y0).toBeGreaterThanOrEqual(100);
      // Not over the table, and not inside the pull envelope.
      expect(hint.x1 <= table.x0 || hint.x0 >= table.x1 || hint.y1 <= table.y0 || hint.y0 >= table.y1).toBe(
        true,
      );
      for (const p of envelopePoints(l))
        expect(p.x < hint.x0 || p.x > hint.x1 || p.y < hint.y0 || p.y > hint.y1).toBe(true);
    }
  });

  it('puts the strip pictures in view and off the table', () => {
    for (const v of views) {
      const l = tableLayout(v);
      for (let k = 0; k < 6; k++) {
        const p = { x: l.strip.x + l.strip.dx * k, y: l.strip.y + l.strip.dy * k };
        expect(p.x).toBeGreaterThanOrEqual(30);
        expect(p.x).toBeLessThanOrEqual(v.w - 30);
        expect(p.y).toBeGreaterThanOrEqual(80);
      }
    }
  });

  it('puts the pockets at the corners, inside the table', () => {
    for (const p of POCKETS) expect([0, TABLE_W]).toContain(p.x);
    expect(POCKET_R).toBeLessThan(TABLE_W / 4);
    expect(RING_R).toBeLessThan(TABLE_W / 4);
  });
});
