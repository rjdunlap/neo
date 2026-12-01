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
  type Ask,
  type Fit,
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
  friend: 'cow',
  asks,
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
        expect(meets(s.fit, s.ask!)).toBe(false);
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
