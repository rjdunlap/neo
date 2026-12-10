import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  BALL_R,
  BOARD_H,
  BOARD_W,
  BUTTON_SIZE,
  LAYOUTS,
  LEVELS,
  MAX_SEGS_PER_STROKE,
  R_KEEP_GOAL,
  R_KEEP_START,
  SAMPLE_STEP,
  SEG_R,
  HANDLE_R,
  GOAL_R,
  TIP_LEVEL,
  TIP_MAX,
  TIP_MIN,
  describeLevel,
  makeRound,
  marblesOf,
  mirrored,
  nextHintStroke,
  planFor,
  rampLayout,
  referenceStrokes,
  sampleStroke,
  simulate,
  simulateAll,
  solves,
  tipAngleAt,
  tipEnd,
  tipRun,
  tipped,
  type Point,
  type Puzzle,
  type Stroke,
} from './logic';

const pt = (x: number, y: number): Point => ({ x, y });
const round = (level: number, seed: number) => makeRound(planFor(level), new Rng(seed));
/** Every authored layout of every level and its mirror. */
const everyBoard = () => [1, 2, 3, 4, 5].flatMap((level) => LAYOUTS[level].flatMap((p) => [p, mirrored(p)]));
const nudge = (strokes: Stroke[], si: number, end: number, dx: number, dy: number) =>
  strokes.map((s, i) =>
    i === si ? s.map((p, j) => (j === (end ? s.length - 1 : 0) ? pt(p.x + dx, p.y + dy) : p)) : s,
  );

describe('Draw a Ramp rules', () => {
  it('has a described ladder per band: 6 for toddlers and first at preschool, 1 to 3, and levels 4–5 at school only', () => {
    expect(LEVELS.toddler).toEqual({ min: 6, max: 6 });
    expect(LEVELS.preschool).toEqual({ min: 1, max: 6, order: [6, 1, 2] });
    expect(LEVELS.prek).toEqual({ min: 1, max: 3 });
    expect(LEVELS.school).toEqual({ min: 2, max: 5 });
    const described = [1, 2, 3, 4, 5, 6].map(describeLevel);
    for (const d of described) expect(d.length).toBeGreaterThan(20);
    expect(new Set(described).size).toBe(6);
    expect([1, 2, 3, 4, 5, 6].map((l) => planFor(l).maxStrokes)).toEqual([1, 2, 3, 3, 2, 1]);
    expect(planFor(TIP_LEVEL).mode).toBe('tip');
  });

  it('runs are deterministic and finite', () => {
    for (let seed = 1; seed <= 500; seed++)
      for (const level of [1, 2, 3, 4, 5]) {
        const p = round(level, seed)[0];
        const raw = [pt((seed * 37) % 700, (seed * 53) % 500), pt((seed * 91) % 700, (seed * 17) % 500)];
        const s = sampleStroke(raw, p);
        const strokes = s ? [s] : [];
        const a = simulateAll(p, strokes);
        const b = simulateAll(p, strokes);
        expect(b).toEqual(a);
        for (const q of a.flatMap((r) => r.path))
          expect(Number.isFinite(q.x) && Number.isFinite(q.y)).toBe(true);
      }
  });

  it('rolls gently down a 20 degree ramp without bouncing off or tunnelling', () => {
    const p: Puzzle = {
      level: 1,
      start: { x: 100, y: 100, vx: 0, vy: 0 },
      goal: pt(650, 480),
      fixed: [],
      ref: [],
    };
    const run = simulate(p, [[pt(60, 140), pt(500, 140 + 440 * Math.tan((20 * Math.PI) / 180))]]);
    // The marble stays on the ramp's top surface the whole way along it.
    for (const q of run.path) {
      if (q.x < 120 || q.x > 480) continue;
      const lineY = 140 + (q.x - 60) * Math.tan((20 * Math.PI) / 180);
      const normalGap = (lineY - q.y) * Math.cos((20 * Math.PI) / 180);
      if (q.y > 140) expect(normalGap).toBeGreaterThan(BALL_R + SEG_R - 3);
      if (q.y > 140) expect(normalGap).toBeLessThan(BALL_R + SEG_R + 6);
    }
  });

  it('has three layouts per level (one at level 4), and a round is one of them and its mirror, each reached by some seed', () => {
    for (const level of [1, 2, 3, 4, 5]) {
      expect(LAYOUTS[level]).toHaveLength(level === 4 ? 1 : 3);
      const seen = new Set<number>();
      for (let seed = 1; seed <= 60; seed++) {
        const [a, b] = round(level, seed);
        const i = LAYOUTS[level].findIndex((p) => p === a || p === b);
        expect(i).toBeGreaterThanOrEqual(0);
        const other = a === LAYOUTS[level][i] ? b : a;
        expect(other).toEqual(mirrored(LAYOUTS[level][i]));
        seen.add(i);
      }
      expect(seen.size).toBe(LAYOUTS[level].length);
    }
  });

  it('every layout and its mirror: the reference pops every balloon, nothing at all lands every marble on the grass', () => {
    for (const p of everyBoard()) {
      expect(solves(p, referenceStrokes(p))).toBe(true);
      for (const r of simulateAll(p, [])) expect(r.reason).toBe('floor');
      expect(referenceStrokes(p).length).toBeLessThanOrEqual(planFor(p.level).maxStrokes);
    }
  });

  it('solves every round: the reference pops the balloon, nothing at all does not', () => {
    for (let seed = 1; seed <= 500; seed++)
      for (const level of [1, 2, 3, 4, 5]) {
        const puzzles = round(level, seed);
        expect(puzzles).toHaveLength(2);
        for (const p of puzzles) {
          expect(p.level).toBe(level);
          expect(solves(p, referenceStrokes(p))).toBe(true);
          expect(simulateAll(p, []).some((r) => r.hit)).toBe(false);
          expect(referenceStrokes(p).length).toBeLessThanOrEqual(planFor(level).maxStrokes);
        }
      }
  });

  it('keeps the reference ramps on the board, outside the keep-out circles, and in the sampler as drawn', () => {
    for (const p of everyBoard()) {
      for (const s of referenceStrokes(p)) {
        for (const q of s) {
          expect(q.x).toBeGreaterThan(0);
          expect(q.x).toBeLessThan(BOARD_W);
          expect(q.y).toBeLessThan(BOARD_H);
          for (const m of marblesOf(p)) {
            expect(Math.hypot(q.x - m.start.x, q.y - m.start.y)).toBeGreaterThanOrEqual(R_KEEP_START);
            expect(Math.hypot(q.x - m.goal.x, q.y - m.goal.y)).toBeGreaterThanOrEqual(R_KEEP_GOAL);
          }
        }
        const sampled = sampleStroke(s, p);
        expect(sampled).not.toBeNull();
        expect(
          solves(
            p,
            referenceStrokes(p).map((r) => (r === s ? sampled! : r)),
          ),
        ).toBe(true);
      }
    }
  });

  it('still pops every balloon when a reference ramp end is off by up to 15 units', () => {
    for (const p of everyBoard()) {
      const ref = referenceStrokes(p);
      for (let si = 0; si < ref.length; si++)
        for (const end of [0, 1])
          for (const [dx, dy] of [
            [15, 0],
            [-15, 0],
            [0, 15],
            [0, -15],
          ])
            expect(solves(p, nudge(ref, si, end, dx, dy))).toBe(true);
    }
  });

  it('blocks one straight ramp from the chute to the balloon on levels 2 and 3', () => {
    for (const p of everyBoard().filter((b) => b.level === 2 || b.level === 3)) {
      const exit = pt(p.start.x + (p.start.x < 360 ? 60 : -60), p.start.y + 50);
      const direct = sampleStroke([exit, p.goal], p);
      expect(direct).not.toBeNull();
      expect(simulate(p, [direct!]).hit).toBe(false);
    }
  });

  it('a missed run ends on the grass, in a dip or out of time, never by popping', () => {
    const p = round(1, 4)[0];
    const miss = simulate(p, []);
    expect(['floor', 'stalled', 'timeout']).toContain(miss.reason);
    expect(miss.path.length).toBeGreaterThan(2);
  });

  it('levels 1 to 3 and 5 roll one marble, and simulate rolls the first marble by default', () => {
    for (const p of everyBoard().filter((b) => b.level <= 3 || b.level === 5)) {
      expect(p.second).toBeUndefined();
      expect(marblesOf(p)).toHaveLength(1);
      expect(simulateAll(p, referenceStrokes(p))).toEqual([simulate(p, referenceStrokes(p))]);
    }
  });

  it('records which ramp the marble touched first', () => {
    const p = round(1, 2)[0];
    const s = sampleStroke(referenceStrokes(p)[0], p)!;
    const run = simulate(p, [s]);
    expect(run.firstTouch.slice(p.fixed.length).some((i) => i >= 0)).toBe(true);
  });
});

describe('Draw a Ramp two marbles (level 4)', () => {
  const boards = () => everyBoard().filter((b) => b.level === 4);
  it('has two marbles from shelves on opposite sides, their balloons crossed, and a low post between them', () => {
    for (const p of boards()) {
      const [a, b] = marblesOf(p);
      expect(Math.sign(a.start.x - BOARD_W / 2)).toBe(-Math.sign(b.start.x - BOARD_W / 2));
      // Crossed: each balloon is on the far side of the middle from its own marble.
      expect(Math.sign(a.goal.x - BOARD_W / 2)).toBe(-Math.sign(a.start.x - BOARD_W / 2));
      expect(Math.sign(b.goal.x - BOARD_W / 2)).toBe(-Math.sign(b.start.x - BOARD_W / 2));
      const post = p.fixed[2];
      expect(Math.min(post.ax, post.bx)).toBeGreaterThan(Math.min(a.goal.x, b.goal.x));
      expect(Math.max(post.ax, post.bx)).toBeLessThan(Math.max(a.goal.x, b.goal.x));
    }
  });
  it("each marble's own reference ramp alone fails the other marble", () => {
    for (const p of boards()) {
      const ref = referenceStrokes(p);
      expect(ref).toHaveLength(2);
      expect(simulate(p, [ref[0]], 0).hit).toBe(true);
      expect(simulate(p, [ref[0]], 1).hit).toBe(false);
      expect(simulate(p, [ref[1]], 1).hit).toBe(true);
      expect(simulate(p, [ref[1]], 0).hit).toBe(false);
      expect(solves(p, [ref[0]])).toBe(false);
      expect(nextHintStroke(p, [ref[0]])).toEqual(ref[1]);
    }
  });
  it('hints the ramp of a marble that still misses, even when her ramp for the other marble differs from the reference', () => {
    for (const p of boards()) {
      const ref = referenceStrokes(p);
      // Her own working ramp for the first marble: the reference with its top end moved well past the hint match.
      const own = nudge([ref[0]], 0, 0, Math.sign(ref[0][1].x - ref[0][0].x) * -60, 0)[0];
      expect(simulate(p, [own], 0).hit).toBe(true);
      expect(nextHintStroke(p, [own])).toEqual(ref[1]);
    }
  });
  it("with the reference, neither marble passes through the other marble's balloon", () => {
    for (const p of boards()) {
      const [a, b] = simulateAll(p, referenceStrokes(p));
      const [ma, mb] = marblesOf(p);
      const clear = (path: Point[], g: Point) => path.every((q) => Math.hypot(q.x - g.x, q.y - g.y) > 64);
      expect(clear(a.path, mb.goal)).toBe(true);
      expect(clear(b.path, ma.goal)).toBe(true);
    }
  });
  it('keeps a stroke out of both shelves and both balloons', () => {
    for (const p of boards())
      for (const m of marblesOf(p)) {
        expect(sampleStroke([m.start, pt(m.start.x + 10, m.start.y + 10)], p)).toBeNull();
        expect(sampleStroke([m.goal, pt(m.goal.x + 12, m.goal.y + 12)], p)).toBeNull();
      }
  });
});

describe('Draw a Ramp up and over (level 5)', () => {
  const boards = () => everyBoard().filter((b) => b.level === 5);

  it('places every balloon at least 60 units below the start and above the bottom of the pit', () => {
    for (const p of boards()) {
      expect(p.goal.y - p.start.y).toBeGreaterThanOrEqual(60);
      const pitBottom = Math.max(...p.fixed.map((s) => Math.max(s.ay, s.by)));
      expect(p.goal.y).toBeLessThan(pitBottom);
    }
  });

  it('never lets the marble rise above its start across 500 seeded random strokes', () => {
    const rng = new Rng(505);
    const level5 = boards();
    for (let i = 0; i < 500; i++) {
      const p = level5[i % level5.length];
      const raw = Array.from({ length: 4 }, () =>
        pt(rng.range(30, BOARD_W - 30), rng.range(30, BOARD_H - 30)),
      );
      const s = sampleStroke(raw, p);
      const run = simulate(p, s ? [s] : []);
      for (const q of run.path) expect(q.y).toBeGreaterThanOrEqual(p.start.y);
    }
  });

  it('reference ramp dives below the balloon and climbs back up to pop it', () => {
    for (const p of boards()) {
      const run = simulate(p, referenceStrokes(p));
      expect(run.hit).toBe(true);
      expect(Math.max(...run.path.map((q) => q.y))).toBeGreaterThan(p.goal.y + 100);
    }
  });

  it('a ramp starting too low falls short on the way up and settles in the dip', () => {
    for (const p of boards()) {
      const midX = (p.start.x + p.goal.x) / 2;
      const lowA = sampleStroke(
        [pt(p.start.x + Math.sign(p.goal.x - p.start.x) * 65, p.start.y + 180), pt(midX, 440)],
        p,
      )!;
      const lowB = sampleStroke(
        [pt(midX, 440), pt(p.goal.x - Math.sign(p.goal.x - p.start.x) * 75, p.goal.y + 30)],
        p,
      )!;
      const run = simulate(p, [lowA, lowB]);
      expect(run.hit).toBe(false);
      expect(run.reason).toBe('stalled');
    }
  });
});

describe('Draw a Ramp tip the slide (level 6)', () => {
  const boards = () => LAYOUTS[TIP_LEVEL].flatMap((p) => [p, mirrored(p)]);
  const angles = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

  it('has three planks, and a round is one of them and its mirror', () => {
    expect(LAYOUTS[TIP_LEVEL]).toHaveLength(3);
    for (let seed = 1; seed <= 40; seed++) {
      const [a, b] = round(TIP_LEVEL, seed);
      expect(a.tip && b.tip).toBeTruthy();
      expect(a.tip!.dir).toBe(-b.tip!.dir);
    }
  });

  it('pops the balloon at every down angle the plank reaches, and within 22 degrees either side of the reference', () => {
    for (const p of boards()) {
      for (const a of angles(1, TIP_MAX)) expect(tipRun(p, a).hit, `${p.tip!.pivot.x} at ${a}`).toBe(true);
      const ref = p.tip!.ref;
      expect(ref - 22).toBeGreaterThanOrEqual(1);
      expect(ref + 22).toBeLessThanOrEqual(TIP_MAX);
    }
  });

  it('a flat or tipped-up plank never pops: the marble sits or rolls back to the peg', () => {
    for (const p of boards())
      for (const a of angles(TIP_MIN, 0)) {
        const run = tipRun(p, a);
        expect(run.hit).toBe(false);
        expect(run.reason).toBe('stalled');
      }
  });

  it('keeps the marble on the plank at every angle, and the reference stroke is the plank at the reference angle', () => {
    for (const p of boards()) {
      const tip = p.tip!;
      for (const a of angles(TIP_MIN, TIP_MAX)) {
        const s = tipped(p, a).start;
        // The marble rests on top of the plank, next to the pin.
        expect(Math.hypot(s.x - tip.pivot.x, s.y - tip.pivot.y)).toBeLessThan(BALL_R + SEG_R + 50);
        // Above the plank's line, one marble-and-plank radius off it.
        const e = tipEnd(tip, a);
        const cross = (e.x - tip.pivot.x) * (s.y - tip.pivot.y) - (e.y - tip.pivot.y) * (s.x - tip.pivot.x);
        expect(Math.abs(cross) / tip.length).toBeCloseTo(BALL_R + SEG_R + 1, 5);
        expect(s.y).toBeLessThan(
          tip.pivot.y + (e.y - tip.pivot.y) * ((s.x - tip.pivot.x) / (e.x - tip.pivot.x)),
        );
      }
      expect(referenceStrokes(p)[0][1]).toEqual(tipEnd(tip, tip.ref));
    }
  });

  it('keeps the 120-unit handle on the board and clear of the balloon at every angle', () => {
    expect(HANDLE_R * 2).toBeGreaterThanOrEqual(120);
    for (const p of boards())
      for (const a of angles(TIP_MIN, TIP_MAX)) {
        const e = tipEnd(p.tip!, a);
        expect(e.x - HANDLE_R).toBeGreaterThanOrEqual(0);
        expect(e.x + HANDLE_R).toBeLessThanOrEqual(BOARD_W);
        expect(e.y - HANDLE_R).toBeGreaterThanOrEqual(0);
        expect(Math.hypot(e.x - p.goal.x, e.y - p.goal.y)).toBeGreaterThanOrEqual(HANDLE_R + GOAL_R);
      }
  });

  it('reads a finger as an angle on the plank side, held inside the range', () => {
    for (const p of boards()) {
      const tip = p.tip!;
      for (const a of [TIP_MIN, -10, 0, 12, tip.ref, TIP_MAX])
        expect(tipAngleAt(tip, tipEnd(tip, a))).toBe(a);
      expect(tipAngleAt(tip, pt(tip.pivot.x, tip.pivot.y + 300))).toBe(TIP_MAX);
      expect(tipAngleAt(tip, pt(tip.pivot.x, tip.pivot.y - 300))).toBe(TIP_MIN);
      expect(tipAngleAt(tip, pt(tip.pivot.x - tip.dir * 200, tip.pivot.y + 5))).toBe(TIP_MAX);
    }
  });

  it('the handle and Go are at least 100 units and apart', () => {
    expect(BUTTON_SIZE.go.w).toBeGreaterThanOrEqual(100);
    expect(BUTTON_SIZE.go.h).toBeGreaterThanOrEqual(100);
    for (const view of [
      { w: 768, h: 1024, upright: true as const },
      { w: 1024, h: 768 },
    ]) {
      const l = rampLayout(view);
      for (const p of boards())
        for (const a of angles(TIP_MIN, TIP_MAX)) {
          const e = tipEnd(p.tip!, a);
          // The handle's lowest point stays above the top of Go.
          expect(l.board.y + e.y + HANDLE_R).toBeLessThan(l.go.y - BUTTON_SIZE.go.h / 2);
        }
    }
  });
});

describe('Draw a Ramp strokes', () => {
  const p = LAYOUTS[1][0];
  it('drops points inside the chute and balloon circles and thins the rest', () => {
    const s = sampleStroke([p.start, pt(p.start.x + 200, p.start.y + 80), p.goal], p)!;
    expect(s).not.toBeNull();
    for (const q of s) {
      expect(Math.hypot(q.x - p.start.x, q.y - p.start.y)).toBeGreaterThanOrEqual(R_KEEP_START - 0.001);
      expect(Math.hypot(q.x - p.goal.x, q.y - p.goal.y)).toBeGreaterThanOrEqual(R_KEEP_GOAL - 0.001);
    }
    for (let i = 2; i < s.length - 1; i++) {
      expect(Math.hypot(s[i].x - s[i - 1].x, s[i].y - s[i - 1].y)).toBeCloseTo(SAMPLE_STEP, 1);
    }
  });
  it('returns null for a tap, a stroke made only in a keep-out, and caps long scribbles', () => {
    expect(sampleStroke([pt(300, 300), pt(310, 305)], p)).toBeNull();
    expect(sampleStroke([p.start, pt(p.start.x + 10, p.start.y + 10)], p)).toBeNull();
    const long = Array.from({ length: 400 }, (_, i) =>
      pt(40 + (i % 2 ? 300 : 0) + (i % 7), 300 + (i % 5) * 20),
    );
    const s = sampleStroke(long, p)!;
    expect(s.length).toBeLessThanOrEqual(MAX_SEGS_PER_STROKE + 1);
  });
});

describe('Draw a Ramp hints', () => {
  it('lead somewhere: adding each hint ramp in turn pops the balloon, and a solved board needs none', () => {
    for (const p of everyBoard()) {
      const drawn: Stroke[] = [];
      for (let guard = 0; guard < 4; guard++) {
        const h = nextHintStroke(p, drawn);
        if (!h) break;
        drawn.push(h);
      }
      expect(solves(p, drawn)).toBe(true);
      expect(nextHintStroke(p, drawn)).toBeNull();
    }
  });
  it('skips a ramp she already drew near the reference', () => {
    const p = round(3, 2)[0];
    const ref = referenceStrokes(p);
    expect(nextHintStroke(p, [ref[0]])).toEqual(ref[1]);
  });
});

describe('Draw a Ramp layout', () => {
  const views = [
    { w: 1024, h: 768 },
    { w: 768, h: 1024, upright: true as const },
    { w: 768, h: 1662, upright: true as const },
    { w: 768, h: 1231, upright: true as const },
  ];
  it('fits the board and four 100-unit buttons, apart, clear of the top buttons and the pet corner', () => {
    for (const v of views) {
      const l = rampLayout(v);
      expect(l.board.x).toBeGreaterThanOrEqual(0);
      expect(l.board.x + BOARD_W).toBeLessThanOrEqual(v.w);
      expect(l.board.y).toBeGreaterThanOrEqual(v.upright ? 150 : 96);
      const boxes = (['go', 'undo', 'clear', 'hint'] as const).map((k) => {
        const s = BUTTON_SIZE[k];
        expect(s.h).toBeGreaterThanOrEqual(100);
        expect(s.w).toBeGreaterThanOrEqual(100);
        const c = l[k];
        return { k, x0: c.x - s.w / 2, x1: c.x + s.w / 2, y0: c.y - s.h / 2, y1: c.y + s.h / 2 };
      });
      for (const b of boxes) {
        expect(b.x0).toBeGreaterThanOrEqual(0);
        expect(b.x1).toBeLessThanOrEqual(v.w);
        expect(b.y1).toBeLessThanOrEqual(v.h);
        expect(b.y0).toBeGreaterThanOrEqual(l.board.y + BOARD_H);
        // The pet sits bottom-left, 150 units square.
        expect(b.x0 >= 150 || b.y1 <= v.h - 150).toBe(true);
      }
      for (let i = 1; i < boxes.length; i++) expect(boxes[i].x0).toBeGreaterThanOrEqual(boxes[i - 1].x1);
    }
  });
});
