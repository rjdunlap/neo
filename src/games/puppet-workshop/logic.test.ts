import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import {
  angleOf,
  BOW_AFTER,
  BOX,
  camCentre,
  chainRuns,
  chainSlot,
  COLLAR_HALF,
  contactOffset,
  CRANK,
  E,
  FLOOR,
  FLOWER,
  flip,
  FOOT_H,
  FOOT_W,
  footBottom,
  HANDWHEEL_R,
  LID_BOTTOM,
  LID_TOP,
  lift,
  liftSteps,
  looks,
  meets,
  R,
  ROD,
  roundFor,
  SHAFT,
  Show,
  sprocketAngles,
  unmetFit,
  workshopLayout,
  boxFor,
  CAM2_GAP,
  collarsFor,
  describeLevel,
  extentFor,
  EXTENT,
  gapBetween,
  isPair,
  LEVELS,
  LEVEL_NAMES,
  metPair,
  pairOf,
  secondChainRuns,
  SHAFT2,
  SPROCKET_R,
  type Ask,
  type Fit,
  ALL_POSES,
  poseAtLook,
  toScreen,
  fitFor,
  isPoses,
  metPoses,
  pictureRiders,
  wrongCams,
  type Pair,
  type Poses,
  type Pt,
  type RoundPlan,
} from './logic';

const FITS: Fit[] = ['down', 'up'];
const plan2 = (asks: Ask[]): RoundPlan => ({
  level: 2,
  mirror: false,
  flower: 'tulip',
  flowerColor: 'pink',
  birdColor: 'blue',
  birdColor2: 'blue',
  friend: 'cow',
  asks,
  starts: [],
});

/** Turn until the flower looks at the bird; returns the last turn's result. */
function turnToLook(s: Show) {
  let r = s.turn();
  while (!r.look) r = s.turn();
  return r;
}

describe('Puppet Workshop: the cam and its follower', () => {
  it('lifts exactly e(1 − cos(θ − φ)), the table in units of e, periodic in 4', () => {
    const table: Record<Fit, number[]> = { down: [0, 1, 2, 1], up: [2, 1, 0, 1] };
    for (const fit of FITS)
      for (let k = 0; k < 16; k++) {
        expect(liftSteps(fit, k)).toBe(table[fit][k % 4]);
        expect(lift(fit, angleOf(k))).toBeCloseTo(table[fit][k % 4] * E, 9);
        // The foot rests on the cam's top: its height is the lift.
        expect(footBottom(fit, angleOf(k)) - footBottom('down', 0)).toBeCloseTo(-lift(fit, angleOf(k)), 9);
      }
  });

  it('keeps the contact point on the foot, the foot below the collar and the cam above the floor', () => {
    expect(FOOT_W).toBeGreaterThanOrEqual(2 * E + 16);
    for (const fit of FITS)
      for (let i = 0; i < 360; i++) {
        const th = (i / 360) * 2 * Math.PI;
        expect(Math.abs(contactOffset(fit, th))).toBeLessThanOrEqual(FOOT_W / 2 - 8);
        // y grows downward: the foot's top stays below the lid's lower edge, the cam's lowest point above the floor.
        expect(footBottom(fit, th) - FOOT_H).toBeGreaterThan(LID_BOTTOM);
        expect(camCentre(fit, th).y + R).toBeLessThan(FLOOR);
      }
  });

  it('refitting turns φ by a half turn; twice restores the fit', () => {
    for (const fit of FITS) {
      expect(lift(flip(fit), 0)).toBeCloseTo(2 * E - lift(fit, 0), 9);
      expect(flip(flip(fit))).toBe(fit);
    }
  });
});

describe('Puppet Workshop: the chain', () => {
  it('turns all three equal sprockets by the same angle the same way', () => {
    for (let i = 1; i < 40; i++) {
      const th = i * 0.37;
      const a = sprocketAngles(th);
      expect(a.crank).toBeCloseTo(th, 9);
      expect(a.shaft).toBeCloseTo(th, 9);
      expect(a.flower).toBeCloseTo(th, 9);
    }
  });

  it.each([false, true])(
    'mirrored %s: the runs clear the cam, the rod above the lid, and the slot clears the collar',
    (mirror) => {
      const runs = chainRuns(mirror);
      const sx = mirror ? -1 : 1;
      const distToSegment = (p: Pt, [a, b]: [Pt, Pt]) => {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
        return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y);
      };
      // The run between the crank and the flower stays outside the cam's swept circle (the other two end at its sprocket,
      // behind the cam).
      expect(distToSegment(SHAFT, runs[0])).toBeGreaterThan(R + E);
      // Above the lid no run comes within the foot's half-width of the rod's line, up to the rod's top.
      const rodTop = -(R + E) - FOOT_H - ROD;
      for (const [a, b] of runs)
        for (let i = 0; i <= 200; i++) {
          const x = a.x + ((b.x - a.x) * i) / 200;
          const y = a.y + ((b.y - a.y) * i) / 200;
          if (y < LID_TOP && y > rodTop) expect(Math.abs(x)).toBeGreaterThan(FOOT_W / 2);
        }
      // Exactly one run crosses the lid inside the box: through the slot, at least 60 from the collar.
      const crossing = runs.filter(([a, b]) => {
        if ((a.y - LID_TOP) * (b.y - LID_TOP) > 0) return false;
        const x = a.x + ((LID_TOP - a.y) / (b.y - a.y)) * (b.x - a.x);
        return sx * x > BOX.x0 && sx * x < BOX.x1;
      });
      expect(crossing).toHaveLength(1);
      expect(Math.abs(chainSlot(mirror).x) - COLLAR_HALF).toBeGreaterThanOrEqual(60);
    },
  );

  it('keeps the handwheel at least 40 from the cam’s swept circle', () => {
    expect(Math.hypot(CRANK.x - SHAFT.x, CRANK.y - SHAFT.y) - HANDWHEEL_R - (R + E)).toBeGreaterThanOrEqual(
      40,
    );
  });
});

describe('Puppet Workshop: the flower, the asks and the fit', () => {
  it('looks at the bird every second half turn; bump down stretches, bump up bows', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(looks)).toEqual([false, false, true, false, false, false, true]);
    expect(liftSteps('down', 2)).toBe(2);
    expect(liftSteps('up', 2)).toBe(0);
    expect(meets('up', 'bow')).toBe(true);
    expect(meets('down', 'stretch')).toBe(true);
    for (const ask of ['bow', 'stretch'] as Ask[]) {
      expect(FITS.filter((f) => meets(f, ask))).toHaveLength(1);
      expect(meets(unmetFit(ask), ask)).toBe(false);
    }
    // The flower sits on the flower's side, above the lid.
    expect(FLOWER.x).toBeGreaterThan(0);
    expect(FLOWER.y).toBeLessThan(LID_TOP);
  });

  it('seeds every level-2 round with three asks, both kinds, each starting unmet', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const p = roundFor(2, new Rng(seed));
      expect(p.asks).toHaveLength(3);
      expect(p.asks[0]).toBe('bow');
      expect(new Set(p.asks)).toEqual(new Set(['bow', 'stretch']));
      const s = new Show(p);
      for (let i = 0; i < 3; i++) {
        expect(meets(s.fit, s.ask as Ask)).toBe(false);
        expect(s.k).toBe(0);
        if (s.help() === 'refit') s.refit();
        expect(turnToLook(s).met).toBe(true);
        s.nextCase();
      }
      expect(s.inShow).toBe(true);
      expect(s.hints).toBe(0);
    }
  });

  it('lets the ask change only before the first turn, re-setting the fit so the case is still unmet', () => {
    const s = new Show(plan2(['bow', 'stretch', 'bow']));
    expect(s.pickAsk('stretch')).toBe(true);
    expect(s.ask).toBe('stretch');
    expect(meets(s.fit, 'stretch')).toBe(false);
    s.turn();
    expect(s.pickAsk('bow')).toBe(false);
    expect(s.ask).toBe('stretch');
  });

  it('level 1 is the authored tulip on the right with the bump down', () => {
    const p = roundFor(1, new Rng(9));
    expect(p).toMatchObject({ level: 1, mirror: false, flower: 'tulip', flowerColor: 'pink', asks: [] });
    const s = new Show(p);
    expect(s.fit).toBe('down');
    expect(s.inShow).toBe(true);
    expect(s.turn().look).toBe(null);
    expect(s.turn().look).toBe('stretch');
    s.turn();
    s.turn();
    s.refit();
    s.turn();
    expect(s.turn().look).toBe('bow');
  });
});

describe('Puppet Workshop: help and accounting', () => {
  it('help leads to a met case within one refit and at most two quarter turns from every reachable state', () => {
    for (const ask of ['bow', 'stretch'] as Ask[])
      for (const fit of FITS)
        for (let k = 0; k < 4; k++) {
          // A fit that meets the ask is only ever reached by a refit, at the start pose, and it is met at the first look,
          // so the crank never stands past a look with it.
          if (meets(fit, ask) && k >= 2) continue;
          const s = new Show(plan2([ask, ask, ask]));
          s.fit = fit;
          for (let i = 0; i < k; i++) s.turn();
          if (s.help() === 'refit') {
            s.refit();
            expect(s.help()).toBe('turn');
          }
          let turns = 0;
          let met = false;
          while (!met && turns < 3) {
            met = s.turn().met;
            turns++;
          }
          expect(met).toBe(true);
          expect(turns).toBeLessThanOrEqual(2);
        }
  });

  it('counts one hint per case: the glow, the cam refitting itself and Show a hint share it', () => {
    const s = new Show(plan2(['bow', 'stretch', 'bow']));
    expect(turnToLook(s).unmet).toBe(true);
    expect(s.hints).toBe(0);
    const second = turnToLook(s);
    expect(second.glow).toBe(true);
    expect(s.hints).toBe(1);
    expect(turnToLook(s).autoRefit).toBe(false);
    const fourth = turnToLook(s);
    expect(fourth.autoRefit).toBe(true);
    expect(s.hints).toBe(1);
    expect(s.askHint()).toBe('refit');
    expect(s.askHint()).toBe('refit');
    expect(s.hints).toBe(1);
    s.refit();
    expect(turnToLook(s).met).toBe(true);
    s.nextCase();
    // The next case: Show a hint twice is still one hint.
    expect(s.askHint()).toBe('refit');
    s.refit();
    expect(s.askHint()).toBe('turn');
    expect(s.hints).toBe(2);
    expect(s.misses).toBe(0);
  });

  it('keeps Take a bow until eight quarter turns of a free show, whatever the refits, and counts nothing there', () => {
    for (const level of [1, 2]) {
      const s = new Show(level === 1 ? roundFor(1, new Rng(3)) : plan2(['bow', 'stretch', 'stretch']));
      while (!s.inShow) {
        if (s.help() === 'refit') s.refit();
        turnToLook(s);
        s.nextCase();
      }
      for (let i = 0; i < BOW_AFTER; i++) {
        expect(s.canBow).toBe(false);
        expect(s.bow()).toBe(false);
        if (i === 3) s.refit();
        s.askHint();
        s.turn();
      }
      expect(s.canBow).toBe(true);
      expect(s.bow()).toBe(true);
      expect(s.done).toBe(true);
      expect(s.misses).toBe(0);
      expect(s.hints).toBe(0);
    }
  });

  it('Start again goes back to the first case keeping the hints', () => {
    const s = new Show(plan2(['bow', 'stretch', 'bow']));
    s.askHint();
    s.refit();
    turnToLook(s);
    s.nextCase();
    s.restart();
    expect(s.index).toBe(0);
    expect(s.ask).toBe('bow');
    expect(meets(s.fit, 'bow')).toBe(false);
    expect(s.hints).toBe(1);
    // The first case's hint was already counted: asking again does not count twice.
    s.askHint();
    expect(s.hints).toBe(1);
  });
});

describe('Puppet Workshop: layout', () => {
  const views = {
    landscape: computeView(1024, 768),
    portrait: computeView(768, 1024),
    phone: computeView(844, 390),
    notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  };
  it.each(Object.entries(views))(
    '%s: the handwheel, cam, pictures and Take a bow fit at both levels',
    (_, v) => {
      for (const level of [1, 2])
        for (const mirror of [false, true]) {
          const l = workshopLayout(v, level, mirror);
          expect(l).not.toBeNull();
          if (!l) continue;
          expect(l.handwheel.w).toBeGreaterThanOrEqual(150);
          expect(l.cam.w).toBeGreaterThanOrEqual(130);
          expect(2 * R * l.s).toBeGreaterThanOrEqual(100);
          expect(l.bow.w).toBeGreaterThanOrEqual(110);
          if (level === 2)
            for (const p of l.pictures!) expect(Math.min(p.w, p.h)).toBeGreaterThanOrEqual(120);
          else expect(l.pictures).toBeNull();
        }
    },
  );

  it('returns null rather than shrink the handwheel or cam', () => {
    expect(workshopLayout({ w: 500, h: 400 }, 2)).toBeNull();
  });
});

// ---- Level 3, two riders (docs/definitions/puppet-workshop.md#level-3-two-riders) ----

const PAIRS: [Fit, Fit][] = [
  ['down', 'down'],
  ['down', 'up'],
  ['up', 'down'],
  ['up', 'up'],
];
const plan3 = (asks: Pair[], starts: [Fit, Fit][]): RoundPlan => ({
  level: 3,
  mirror: false,
  flower: 'tulip',
  flowerColor: 'pink',
  birdColor: 'blue',
  birdColor2: 'teal',
  friend: 'cow',
  asks,
  starts,
});

describe('Puppet Workshop level 3: two riders', () => {
  it('is in school with a name and description; pre-K stays at 1', () => {
    expect(LEVELS.school!.max).toBeGreaterThanOrEqual(3);
    expect(LEVELS.prek).toEqual({ min: 1, max: 1 });
    expect(LEVEL_NAMES[3]).toBe('Two riders');
    expect(describeLevel(3)).toMatch(/^Two riders: /);
  });

  it('lifts each rider by its own fit; together pairs match, turns pairs add to 2E, and odd turns cannot tell them apart', () => {
    for (const [f1, f2] of PAIRS) {
      for (let k = 0; k < 16; k++) {
        const a = liftSteps(f1, k);
        const b = liftSteps(f2, k);
        expect(lift(f1, angleOf(k))).toBeCloseTo(a * E, 9);
        expect(lift(f2, angleOf(k))).toBeCloseTo(b * E, 9);
        if (k % 2 === 1) expect([a, b]).toEqual([1, 1]);
      }
      for (let i = 0; i < 360; i++) {
        const th = (i * Math.PI) / 180;
        if (pairOf(f1, f2) === 'together') expect(lift(f1, th)).toBeCloseTo(lift(f2, th), 9);
        else expect(lift(f1, th) + lift(f2, th)).toBeCloseTo(2 * E, 9);
      }
    }
  });

  it('meets each ask with exactly two fit pairs, and flipping either cam toggles it', () => {
    for (const ask of ['together', 'turns'] as Pair[]) {
      expect(PAIRS.filter(([a, b]) => metPair(a, b, ask))).toHaveLength(2);
      for (const [a, b] of PAIRS) {
        expect(metPair(flip(a), b, ask)).toBe(!metPair(a, b, ask));
        expect(metPair(a, flip(b), ask)).toBe(!metPair(a, b, ask));
      }
    }
  });

  it.each([false, true])(
    'mirrored %s: the second chain turns equal sprockets alike, runs below both feet inside the box, and the slot clears both collars',
    (mirror) => {
      const sx = mirror ? -1 : 1;
      const box = boxFor(3);
      const runs = secondChainRuns(mirror);
      expect(runs).toHaveLength(2);
      for (const [a, b] of runs) {
        // Horizontal, from the second shaft to the cam shaft, at the sprockets' pitch radius.
        expect(a.y).toBe(b.y);
        expect(Math.abs(a.y)).toBe(SPROCKET_R);
        expect([a.x, b.x]).toEqual([sx * SHAFT2.x, sx * SHAFT.x]);
        // Below the feet's lowest point (E − R), so the rods' travel never meets the chain, and inside the box.
        expect(a.y).toBeGreaterThan(E - R);
        for (const p of [a, b]) {
          expect(sx * p.x).toBeGreaterThanOrEqual(box.x0);
          expect(p.y).toBeLessThan(FLOOR);
        }
      }
      // An ideal chain over equal teeth: the second shaft turns exactly as the cam shaft.
      const th = 2.3;
      expect(sprocketAngles(th).shaft).toBeCloseTo(th, 9);
      // The second cam's swept circle stays inside the widened box, clear of its wall.
      expect(SHAFT2.x - (R + E)).toBeGreaterThan(box.x0);
      // The chain slot is at least 60 from both collars.
      for (const c of collarsFor(3))
        expect(Math.abs(chainSlot(mirror).x - sx * c) - COLLAR_HALF).toBeGreaterThanOrEqual(60);
    },
  );

  it('widens the box and extent at level 3 only', () => {
    expect(boxFor(1)).toEqual(BOX);
    expect(boxFor(2)).toEqual(BOX);
    expect(extentFor(2)).toEqual(EXTENT);
    expect(boxFor(3).x0).toBe(-370);
    expect(extentFor(3).x0).toBe(-390);
    expect(collarsFor(2)).toEqual([0]);
  });

  it('seeds 500 rounds: three asks, the first turns from both bumps down, at least one together, each starting unmet', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const p = roundFor(3, new Rng(seed));
      expect(p.level).toBe(3);
      expect(p.birdColor2).not.toBe(p.birdColor);
      expect(p.asks).toHaveLength(3);
      expect(p.asks[0]).toBe('turns');
      expect(p.starts[0]).toEqual(['down', 'down']);
      expect(p.asks).toContain('together');
      const s = new Show(p);
      for (let i = 0; i < 3; i++) {
        expect(isPair(s.ask!)).toBe(true);
        expect(metPair(s.fit, s.fit2, s.ask as Pair)).toBe(false);
        expect(s.help()).toBe('refit2');
        // Flipping cam 1 is equally right.
        s.refit(seed % 2 ? 1 : 2);
        const r = turnToLook(s);
        expect(r.met).toBe(true);
        expect(r.pair).toBe(s.ask);
        s.nextCase();
      }
      expect(s.inShow).toBe(true);
    }
  });

  it('the authored first case: both birds stretch at the look, then one flip makes them take turns', () => {
    const s = new Show(roundFor(3, new Rng(11)));
    const first = turnToLook(s);
    expect([first.look, first.look2, first.pair]).toEqual(['stretch', 'stretch', 'together']);
    expect(first.unmet).toBe(true);
    s.refit(2);
    const r = turnToLook(s);
    expect([r.look, r.look2, r.pair, r.met]).toEqual(['stretch', 'bow', 'turns', true]);
  });

  it('lets the ask change only before the first turn, flipping cam 2 so the case still starts unmet', () => {
    const s = new Show(
      plan3(
        ['turns', 'together', 'together'],
        [
          ['down', 'down'],
          ['down', 'up'],
          ['up', 'down'],
        ],
      ),
    );
    expect(s.pickAsk('bow')).toBe(false);
    expect(s.pickAsk('turns')).toBe(false);
    expect(s.pickAsk('together')).toBe(true);
    expect([s.fit, s.fit2]).toEqual(['down', 'up']);
    expect(metPair(s.fit, s.fit2, 'together')).toBe(false);
    s.turn();
    expect(s.pickAsk('turns')).toBe(false);
    s.restart();
    expect(s.ask).toBe('turns');
    expect([s.fit, s.fit2]).toEqual(['down', 'down']);
  });

  it('help reaches a met case within one flip and two quarter turns from every reachable state', () => {
    for (const ask of ['together', 'turns'] as Pair[])
      for (const [f1, f2] of PAIRS)
        for (let k = 0; k < 4; k++) {
          if (metPair(f1, f2, ask) && k >= 2) continue;
          const s = new Show(plan3([ask, ask, ask], [PAIRS[0], PAIRS[0], PAIRS[0]]));
          [s.fit, s.fit2] = [f1, f2];
          for (let i = 0; i < k; i++) s.turn();
          if (s.help() === 'refit2') {
            s.refit(2);
            expect(s.help()).toBe('turn');
          }
          let turns = 0;
          let met = false;
          while (!met && turns < 3) {
            met = s.turn().met;
            turns++;
          }
          expect(met).toBe(true);
          expect(turns).toBeLessThanOrEqual(2);
        }
  });

  it('counts one hint per case: the glow, cam 2 refitting itself and Show a hint share it', () => {
    const s = new Show(
      plan3(
        ['turns', 'together', 'turns'],
        [
          ['down', 'down'],
          ['up', 'down'],
          ['up', 'up'],
        ],
      ),
    );
    expect(turnToLook(s).unmet).toBe(true);
    expect(turnToLook(s).glow).toBe(true);
    expect(s.hints).toBe(1);
    expect(turnToLook(s).autoRefit).toBe(false);
    expect(turnToLook(s).autoRefit).toBe(true);
    expect(s.askHint()).toBe('refit2');
    expect(s.hints).toBe(1);
    s.refit(2);
    expect(turnToLook(s).met).toBe(true);
    s.nextCase();
    // A flip of either cam resets the unmet looks and the glow.
    turnToLook(s);
    turnToLook(s);
    expect(s.glowing).toBe(true);
    s.refit(1);
    expect(s.glowing).toBe(false);
    expect(s.unmetLooks).toBe(0);
    expect(turnToLook(s).met).toBe(true);
    expect(s.hints).toBe(2);
    expect(s.misses).toBe(0);
  });

  it('keeps Take a bow until eight quarter turns of the free show, whatever the flips, and counts nothing there', () => {
    const s = new Show(roundFor(3, new Rng(5)));
    while (!s.inShow) {
      if (s.help() === 'refit2') s.refit(2);
      turnToLook(s);
      s.nextCase();
    }
    const hints = s.hints;
    for (let i = 0; i < BOW_AFTER; i++) {
      expect(s.canBow).toBe(false);
      if (i === 2) s.refit(1);
      if (i === 5) s.refit(2);
      s.askHint();
      s.turn();
    }
    expect(s.showRefits).toBe(2);
    expect(s.bow()).toBe(true);
    expect(s.hints).toBe(hints);
    expect(s.misses).toBe(0);
  });
});

describe('Puppet Workshop level 3: layout', () => {
  const views = {
    landscape: computeView(1024, 768),
    portrait: computeView(768, 1024),
    phone: computeView(844, 390),
    notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
  };
  it.each(Object.entries(views))(
    '%s: cam 2 fits, is big enough and stays 40 clear of every other target',
    (_, v) => {
      for (const mirror of [false, true]) {
        const l = workshopLayout(v, 3, mirror);
        expect(l).not.toBeNull();
        if (!l?.cam2) throw new Error('no cam 2');
        expect(l.handwheel.w).toBeGreaterThanOrEqual(150);
        expect(l.cam.w).toBeGreaterThanOrEqual(130);
        expect(l.cam2.w).toBeGreaterThanOrEqual(130);
        expect(2 * R * l.s).toBeGreaterThanOrEqual(100);
        expect(l.bow.w).toBeGreaterThanOrEqual(110);
        for (const p of l.pictures!) expect(Math.min(p.w, p.h)).toBeGreaterThanOrEqual(120);
        for (const t of [l.cam, l.handwheel, l.bow, ...l.pictures!])
          expect(gapBetween(l.cam2, t)).toBeGreaterThanOrEqual(CAM2_GAP);
      }
    },
  );

  it('has no cam 2 below level 3, and returns null rather than shrink', () => {
    expect(workshopLayout(views.landscape, 2)!.cam2).toBeNull();
    expect(workshopLayout({ w: 600, h: 420 }, 3)).toBeNull();
  });
});

// ---- Level 4, this bird, that bird (docs/definitions/puppet-workshop.md#level-4-this-bird-that-bird) ----

const plan4 = (asks: Poses[], starts: [Fit, Fit][]): RoundPlan => ({ ...plan3([], starts), level: 4, asks });
const distance = (s: Show) => s.wrong.length;

describe('Puppet Workshop level 4: this bird, that bird', () => {
  it('is in school with a name and description; pre-K stays at 1', () => {
    expect(LEVELS.school!.max).toBeGreaterThanOrEqual(4);
    expect(LEVELS.prek).toEqual({ min: 1, max: 1 });
    expect(LEVEL_NAMES[4]).toBe('This bird, that bird');
    expect(describeLevel(4)).toMatch(/^This bird, that bird: /);
  });

  it('meets each of the four asks with exactly one fit pair; wrongCams lists the birds doing the other thing', () => {
    for (const ask of ALL_POSES) {
      expect(isPoses(ask)).toBe(true);
      expect(PAIRS.filter(([f1, f2]) => metPoses(f1, f2, ask))).toEqual([[fitFor(ask[0]), fitFor(ask[1])]]);
      for (const [f1, f2] of PAIRS) {
        const want: number[] = [];
        if (poseAtLook(f1) !== ask[0]) want.push(1);
        if (poseAtLook(f2) !== ask[1]) want.push(2);
        expect(wrongCams(f1, f2, ask)).toEqual(want);
        expect(metPoses(f1, f2, ask)).toBe(want.length === 0);
      }
    }
    for (const a of ['bow', 'stretch', 'together', 'turns'] as const) expect(isPoses(a)).toBe(false);
  });

  it('seeds 500 rounds: the authored first case, two different later asks, one at distance 2, all starting unmet', () => {
    const wrongFirst = new Set<number>();
    for (let seed = 1; seed <= 500; seed++) {
      const p = roundFor(4, new Rng(seed));
      expect(p.level).toBe(4);
      expect(p.birdColor2).not.toBe(p.birdColor);
      expect(p.asks).toHaveLength(3);
      expect(p.asks[0]).toEqual(['stretch', 'bow']);
      expect(p.starts[0]).toEqual(['down', 'down']);
      expect(p.asks[1]).not.toEqual(p.asks[2]);
      expect(p.asks[1]).not.toEqual(['stretch', 'bow']);
      const s = new Show(p);
      const dists: number[] = [];
      for (let i = 0; i < 3; i++) {
        expect(isPoses(s.ask!)).toBe(true);
        const d = distance(s);
        expect(d).toBeGreaterThanOrEqual(1);
        dists.push(d);
        if (i > 0 && d === 1) wrongFirst.add(s.wrong[0]);
        // Help fixes the wrong cams near bird first, then the look meets the ask.
        while (s.help() !== 'turn') s.refit(s.help() === 'refit' ? 1 : 2);
        const r = turnToLook(s);
        expect(r.met).toBe(true);
        s.nextCase();
      }
      expect(dists[0]).toBe(1);
      expect(dists.slice(1)).toContain(2);
      expect(s.inShow).toBe(true);
    }
    expect([...wrongFirst].sort()).toEqual([1, 2]);
  });

  it('the authored first case: both stretch; flipping the near cam makes both wrong; flipping the far cam meets it', () => {
    const s = new Show(roundFor(4, new Rng(11)));
    const first = turnToLook(s);
    expect([first.look, first.look2, first.unmet]).toEqual(['stretch', 'stretch', true]);
    expect(s.wrong).toEqual([2]);
    expect(s.help()).toBe('refit2');
    s.refit(1);
    expect(s.wrong).toEqual([1, 2]);
    expect(turnToLook(s).unmet).toBe(true);
    s.refit(1);
    s.refit(2);
    const r = turnToLook(s);
    expect([r.look, r.look2, r.met]).toEqual(['stretch', 'bow', true]);
  });

  it('pickPose toggles one bird’s pose and flips its cam before the first turn only, keeping the distance', () => {
    const s = new Show(
      plan4(
        [
          ['stretch', 'bow'],
          ['bow', 'bow'],
          ['stretch', 'stretch'],
        ],
        [
          ['down', 'down'],
          ['down', 'down'],
          ['up', 'up'],
        ],
      ),
    );
    expect(s.pickAsk('turns')).toBe(false);
    expect(s.pickPose(1)).toBe(true);
    expect(s.ask).toEqual(['bow', 'bow']);
    expect([s.fit, s.fit2]).toEqual(['up', 'down']);
    expect(s.wrong).toEqual([2]);
    expect(s.pickPose(2)).toBe(true);
    expect(s.ask).toEqual(['bow', 'stretch']);
    expect(s.wrong).toEqual([2]);
    s.turn();
    expect(s.pickPose(1)).toBe(false);
    s.restart();
    expect(s.ask).toEqual(['stretch', 'bow']);
    expect([s.fit, s.fit2]).toEqual(['down', 'down']);
    // A distance-2 case stays at distance 2.
    s.refit(2);
    turnToLook(s);
    s.nextCase();
    expect(distance(s)).toBe(2);
    expect(s.pickPose(2)).toBe(true);
    expect(distance(s)).toBe(2);
    // Nothing in the free show or once done.
    const t = new Show(roundFor(4, new Rng(3)));
    while (!t.inShow) {
      while (t.help() !== 'turn') t.refit(t.help() === 'refit' ? 1 : 2);
      turnToLook(t);
      t.nextCase();
    }
    expect(t.pickPose(1)).toBe(false);
  });

  it('help reaches a met case within two refits and two quarter turns from every reachable state, never refitting a right cam', () => {
    for (const ask of ALL_POSES)
      for (const [f1, f2] of PAIRS)
        for (let k = 0; k < 4; k++) {
          if (metPoses(f1, f2, ask) && k >= 2) continue;
          const s = new Show(plan4([ask, ask, ask], [PAIRS[0], PAIRS[0], PAIRS[0]]));
          [s.fit, s.fit2] = [f1, f2];
          for (let i = 0; i < k; i++) s.turn();
          let refits = 0;
          while (s.help() !== 'turn') {
            const cam = s.help() === 'refit' ? 1 : 2;
            expect(s.wrong).toContain(cam);
            expect(s.wrong[0]).toBe(cam);
            s.refit(cam);
            refits++;
          }
          expect(refits).toBeLessThanOrEqual(2);
          let turns = 0;
          let met = false;
          while (!met && turns < 3) {
            met = s.turn().met;
            turns++;
          }
          expect(met).toBe(true);
          expect(turns).toBeLessThanOrEqual(2);
        }
  });

  it('counts one hint per case: two Show a hints at distance 2, and the glow then supported finish, each count one', () => {
    const asks: Poses[] = [
      ['stretch', 'stretch'],
      ['bow', 'bow'],
      ['stretch', 'bow'],
    ];
    const s = new Show(
      plan4(asks, [
        ['up', 'up'],
        ['down', 'down'],
        ['down', 'down'],
      ]),
    );
    // Look, look, Show a hint, Show a hint at distance 2.
    expect(turnToLook(s).unmet).toBe(true);
    expect(s.askHint()).toBe('refit');
    s.refit(1);
    expect(s.askHint()).toBe('refit2');
    s.refit(2);
    expect(s.hints).toBe(1);
    expect(turnToLook(s).met).toBe(true);
    s.nextCase();
    // Glow (only the wrong cams), then the supported finish refits cam 1, then the same cycle fixes cam 2.
    expect(turnToLook(s).glow).toBe(false);
    const g = turnToLook(s);
    expect(g.glow).toBe(true);
    expect(s.glowCams).toEqual([1, 2]);
    expect(turnToLook(s).autoRefit).toBe(false);
    expect(turnToLook(s).autoRefit).toBe(true);
    expect(s.help()).toBe('refit');
    s.refit(1);
    expect(s.glowing).toBe(false);
    turnToLook(s);
    expect(turnToLook(s).glow).toBe(true);
    expect(s.glowCams).toEqual([2]);
    turnToLook(s);
    expect(turnToLook(s).autoRefit).toBe(true);
    expect(s.help()).toBe('refit2');
    s.refit(2);
    expect(turnToLook(s).met).toBe(true);
    expect(s.hints).toBe(2);
    expect(s.misses).toBe(0);
  });

  it('flipping a right cam makes it wrong, and help then fixes it in the same order', () => {
    const s = new Show(plan4([['stretch', 'bow']], [['down', 'down']]));
    s.refit(1);
    expect(s.wrong).toEqual([1, 2]);
    expect(s.help()).toBe('refit');
  });

  it('keeps Take a bow until eight quarter turns of the free show and counts nothing there', () => {
    const s = new Show(roundFor(4, new Rng(5)));
    while (!s.inShow) {
      while (s.help() !== 'turn') s.refit(s.help() === 'refit' ? 1 : 2);
      turnToLook(s);
      s.nextCase();
    }
    expect(s.hints).toBe(0);
    for (let i = 0; i < BOW_AFTER; i++) {
      expect(s.canBow).toBe(false);
      if (i === 2) s.refit(2);
      s.askHint();
      s.turn();
    }
    expect(s.bow()).toBe(true);
    expect(s.hints).toBe(0);
    expect(s.misses).toBe(0);
  });
});

describe('Puppet Workshop level 4: layout', () => {
  const views = {
    landscape: computeView(1024, 768),
    portrait: computeView(768, 1024),
    phone: computeView(844, 390),
    notch: computeView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }),
    upright: computeView(390, 844),
  };
  it.each(Object.entries(views))(
    '%s: level 3’s geometry, and the pictures in bird order side by side',
    (_, v) => {
      for (const mirror of [false, true]) {
        const l = workshopLayout(v, 4, mirror);
        const l3 = workshopLayout(v, 3, mirror);
        expect(l).toEqual(l3);
        if (!l?.cam2 || !l.pictures) throw new Error('no layout');
        for (const t of [l.cam, l.handwheel, l.bow, ...l.pictures])
          expect(gapBetween(l.cam2, t)).toBeGreaterThanOrEqual(CAM2_GAP);
        const riders = pictureRiders(l);
        expect([...riders].sort()).toEqual([1, 2]);
        if (l.pictures[0].y === l.pictures[1].y) {
          const x = (r: 1 | 2) => toScreen(l, r === 1 ? SHAFT : SHAFT2).x;
          expect(x(riders[0])).toBeLessThan(x(riders[1]));
        } else expect(riders).toEqual([1, 2]);
      }
    },
  );
});
