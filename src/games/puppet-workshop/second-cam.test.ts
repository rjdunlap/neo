import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  ALL_BOBS,
  angleOf,
  BOW_AFTER,
  collarsFor,
  describeLevel,
  E,
  FLOOR,
  FOOT_H,
  FOOT_W,
  hasTwoRiders,
  LEVEL_NAMES,
  LEVELS,
  LID_BOTTOM,
  MIN_SCALE,
  R,
  roundFor,
  SHAFT,
  type BobAsk,
  type CamShape,
  type Fit,
  type Fit2,
  type RoundPlan,
} from './logic';
import {
  A2,
  bobsInTurn,
  contactOffset2,
  contour2,
  footBottom2,
  lift2,
  lift2Steps,
  liftAt2,
  metBob,
  missOf,
  R0,
  SecondCam,
  type CamTurn,
} from './second-cam';

const SHAPES: CamShape[] = ['one', 'two'];
const FITS: Fit[] = ['down', 'up'];
const FITS2: Fit2[] = ['across', 'updown'];
const STATES = SHAPES.flatMap((shape) =>
  FITS.flatMap((fit) => FITS2.map((fitTwo) => ({ shape, fit, fitTwo }))),
);

/** Rotate a point of the cam's own outline by α, as Pixi's `rotation` does (clockwise on a y-down screen). */
const rotate = (p: { x: number; y: number }, a: number) => ({
  x: p.x * Math.cos(a) - p.y * Math.sin(a),
  y: p.x * Math.sin(a) + p.y * Math.cos(a),
});

/** Turn a full turn (to k ≡ 0 mod 4); returns the last quarter turn's result. */
function fullTurn(s: SecondCam): CamTurn {
  let r = s.turn();
  while (r.bobs === null) r = s.turn();
  return r;
}

const distance = (s: SecondCam) => {
  const m = s.miss;
  return m === null ? 0 : m === 'both' ? 2 : 1;
};

describe('Puppet Workshop level 5: the two-bump cam', () => {
  it('is convex for a flat foot: r₀ + s + s″ stays at least 34 at every angle', () => {
    let min = Infinity;
    for (let i = 0; i < 3600; i++) {
      const a = (i / 3600) * 2 * Math.PI;
      const s = liftAt2(a);
      const s2 = 4 * A2 * Math.cos(2 * a);
      min = Math.min(min, R0 + s + s2);
    }
    expect(min).toBeCloseTo(34, 6);
    expect(R0 - 2 * A2).toBe(34);
  });

  it('touches a flat foot at exactly −p(α), with the contact at −s′(α), at Pixi’s rotation', () => {
    const outline = Array.from({ length: 7200 }, (_, i) => contour2((i / 7200) * 2 * Math.PI));
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * 2 * Math.PI;
      let best = { x: 0, y: Infinity };
      for (const p of outline) {
        const q = rotate(p, a);
        if (q.y < best.y) best = q;
      }
      expect(-best.y).toBeCloseTo(R0 + liftAt2(a), 2);
      expect(best.x).toBeCloseTo(contactOffset2('across', a), 0);
    }
  });

  it('fits the round cam’s swept circle, keeps the contact on the foot and clears the lid and the floor', () => {
    let maxR = 0;
    let maxY = -Infinity;
    for (let i = 0; i < 3600; i++) {
      const b = (i / 3600) * 2 * Math.PI;
      const p = contour2(b);
      maxR = Math.max(maxR, Math.hypot(p.x, p.y));
      maxY = Math.max(maxY, p.y);
      for (const f of FITS2) {
        expect(Math.abs(contactOffset2(f, b))).toBeLessThanOrEqual(FOOT_W / 2 - 8 + 1e-9);
        expect(footBottom2(f, b) - FOOT_H).toBeGreaterThan(LID_BOTTOM);
      }
    }
    expect(maxR).toBeCloseTo(R + E, 6);
    expect(maxY).toBeLessThan(FLOOR);
    expect(2 * R0 * MIN_SCALE).toBeGreaterThanOrEqual(100);
  });

  it('lifts across 0,2,0,2 and up-and-down 2,0,2,0 in units of A2, periodic in 2', () => {
    for (let k = 0; k < 16; k++) {
      expect(lift2Steps('across', k)).toBe([0, 2][k % 2]);
      expect(lift2Steps('updown', k)).toBe([2, 0][k % 2]);
      for (const f of FITS2) expect(lift2(f, angleOf(k)) / A2).toBeCloseTo(lift2Steps(f, k), 9);
    }
  });

  it('bobs once a turn on the round cam and twice on the two-bump cam, whatever the fit', () => {
    for (const st of STATES) expect(bobsInTurn(st.shape, st.fit, st.fitTwo)).toBe(st.shape === 'one' ? 1 : 2);
  });
});

describe('Puppet Workshop level 5: asks, help and rounds', () => {
  it('is school level 5 with a name and description, one collar and the wide box', () => {
    expect(LEVELS.school).toEqual({ min: 1, max: 5 });
    expect(LEVELS.prek).toEqual({ min: 1, max: 1 });
    expect(LEVEL_NAMES[5]).toBe('A second cam shape');
    expect(describeLevel(5)).toMatch(/^A second cam shape: /);
    expect(collarsFor(5)).toEqual([SHAFT.x]);
    expect(hasTwoRiders(5)).toBe(false);
    expect(hasTwoRiders(4)).toBe(true);
  });

  it('meets an ask only with the asked cam on the shaft fitted to the asked pose; help reaches it in one swap, one turn and four quarter turns', () => {
    for (const ask of ALL_BOBS)
      for (const st of STATES) {
        expect(metBob(st.shape, st.fit, st.fitTwo, ask)).toBe(
          missOf(st.shape, st.fit, st.fitTwo, ask) === null,
        );
        const plan: RoundPlan = { ...roundFor(5, new Rng(1)), asks: [ask], cams: [st] };
        const s = new SecondCam(plan);
        const d = distance(s);
        expect(s.help()).toBe(d === 0 ? 'turn' : s.miss === 'fit' ? 'refit' : 'swap');
        let steps = 0;
        for (let i = 0; i < 2 && s.help() !== 'turn'; i++) {
          s.refit(s.help() === 'swap' ? 2 : 1);
          steps++;
        }
        expect(steps).toBe(d);
        const r = fullTurn(s);
        expect(s.k).toBe(4);
        expect(r.met).toBe(true);
      }
  });

  it('glows only the cam that helps next', () => {
    for (const ask of ALL_BOBS)
      for (const st of STATES) {
        const s = new SecondCam({ ...roundFor(5, new Rng(1)), asks: [ask], cams: [st] });
        if (s.miss === null) continue;
        fullTurn(s);
        fullTurn(s);
        expect(s.glowing).toBe(true);
        expect(s.glowCams).toEqual(s.help() === 'swap' ? [2] : [1]);
      }
  });

  it('seeds 500 rounds: the authored first case, different later asks, a single bob, one start two steps away and one a step away', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const plan = roundFor(5, new Rng(seed));
      expect(plan.level).toBe(5);
      expect(plan.asks).toHaveLength(3);
      expect(plan.cams).toHaveLength(3);
      const [a1, a2, a3] = plan.asks as BobAsk[];
      expect(a1).toEqual({ bobs: 2, pose: 'bow' });
      expect(plan.cams![0]).toEqual({ shape: 'one', fit: 'down', fitTwo: 'across' });
      expect(a2).not.toEqual(a1);
      expect(a3).not.toEqual(a2);
      expect(a2.bobs === 1 || a3.bobs === 1).toBe(true);
      const s = new SecondCam(plan);
      const ds: number[] = [];
      for (let i = 0; i < 3; i++) {
        expect(s.miss).not.toBeNull();
        ds.push(distance(s));
        while (s.help() !== 'turn') s.refit(s.help() === 'swap' ? 2 : 1);
        expect(fullTurn(s).met).toBe(true);
        s.nextCase();
      }
      expect(ds[0]).toBe(1);
      expect([...ds.slice(1)].sort()).toEqual([1, 2]);
      expect(s.inShow).toBe(true);
    }
  });

  it('the authored first case: the round cam bobs once and stretches, then one swap bobs twice and bows', () => {
    const s = new SecondCam(roundFor(5, new Rng(7)));
    const peaks: number[] = [];
    let look = null;
    for (let i = 0; i < 4; i++) {
      const r = s.turn();
      if (r.peak) peaks.push(s.k);
      if (r.look) look = r.look;
      if (i === 3) {
        expect(r.unmet).toBe(true);
        expect(r.bobs).toBe(1);
      }
    }
    expect(peaks).toEqual([2]);
    expect(look).toBe('stretch');
    expect(s.help()).toBe('swap');
    s.refit(2);
    expect(s.k).toBe(0);
    const twoPeaks: number[] = [];
    for (let i = 0; i < 4; i++) {
      const r = s.turn();
      if (r.peak) twoPeaks.push(s.k);
      if (r.look) expect(r.look).toBe('bow');
      if (i === 3) expect(r.met).toBe(true);
    }
    expect(twoPeaks).toEqual([1, 3]);
  });

  it('lets either picture change the ask only before the first turn, keeping the distance and the case unmet', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const plan = roundFor(5, new Rng(seed));
      for (let c = 0; c < 3; c++) {
        const s = new SecondCam(plan);
        for (let i = 0; i < c; i++) {
          while (s.help() !== 'turn') s.refit(s.help() === 'swap' ? 2 : 1);
          fullTurn(s);
          s.nextCase();
        }
        const d = distance(s);
        const before = s.bobAsk!;
        expect(s.pickBobs()).toBe(true);
        expect(s.bobAsk!.bobs).not.toBe(before.bobs);
        expect(s.bobAsk!.pose).toBe(before.pose);
        expect(distance(s)).toBe(d);
        expect(s.pickBobPose()).toBe(true);
        expect(s.bobAsk!.pose).not.toBe(before.pose);
        expect(distance(s)).toBe(d);
        s.turn();
        expect(s.pickBobs()).toBe(false);
        expect(s.pickBobPose()).toBe(false);
      }
    }
  });

  it('counts at most one hint per case, even from two steps away: glow, swap by itself, glow again, turn by itself', () => {
    const plan: RoundPlan = {
      ...roundFor(5, new Rng(3)),
      asks: [{ bobs: 1, pose: 'bow' }],
      cams: [{ shape: 'two', fit: 'down', fitTwo: 'across' }],
    };
    const s = new SecondCam(plan);
    expect(s.miss).toBe('both');
    const auto: string[] = [];
    for (let turns = 0; turns < 12 && !s.inShow; turns++) {
      const r = fullTurn(s);
      if (r.met) {
        s.nextCase();
        break;
      }
      if (r.autoRefit) {
        const h = s.help();
        auto.push(h);
        s.refit(h === 'swap' ? 2 : 1);
      }
    }
    expect(auto).toEqual(['swap', 'refit']);
    expect(s.inShow).toBe(true);
    expect(s.hints).toBe(1);
    expect(s.askHint()).toBe('turn');
    expect(s.hints).toBe(1);
    expect(s.misses).toBe(0);
  });

  it('keeps Take a bow until eight quarter turns of the free show, whatever the swaps, and counts nothing there', () => {
    const s = new SecondCam({ ...roundFor(5, new Rng(4)), asks: [] });
    expect(s.inShow).toBe(true);
    for (let i = 0; i < BOW_AFTER; i++) {
      expect(s.canBow).toBe(false);
      s.turn();
      if (i === 2) s.refit(2);
      if (i === 4) s.refit(1);
    }
    expect(s.canBow).toBe(true);
    expect(s.hints).toBe(0);
    expect(s.bow()).toBe(true);
  });

  it('Start again restores the plan’s first case and cams', () => {
    const plan = roundFor(5, new Rng(9));
    const s = new SecondCam(plan);
    s.pickBobPose();
    s.refit(2);
    s.restart();
    expect(s.bobAsk).toEqual(plan.asks[0]);
    expect({ shape: s.shape, fit: s.fit, fitTwo: s.fitTwo }).toEqual(plan.cams![0]);
  });

  it('leaves levels 1–4 unchanged for the same seeds', () => {
    for (let seed = 1; seed <= 50; seed++)
      for (const level of [1, 2, 3, 4]) {
        const plan = roundFor(level, new Rng(seed));
        expect(plan.level).toBe(level);
        expect(plan.cams).toBeUndefined();
      }
  });
});
