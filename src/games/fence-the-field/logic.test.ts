import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { landing, nextLevel } from '../../progress/difficulty';
import {
  FULL,
  HORIZON,
  LEVELS,
  LITTLE,
  fieldFor,
  Misses,
  PLANS,
  PLOTS,
  RAILS,
  SYMMETRIES,
  best,
  canonical,
  clearSolver,
  completes,
  countOpen,
  describeLevel,
  drop,
  firstGive,
  fits,
  gain,
  hint,
  kindOf,
  openPlots,
  openRails,
  openingHint,
  petChoices,
  petOpening,
  petTurn,
  petReply,
  pickStart,
  ranOut,
  readyPlots,
  takeAll,
  runOf,
  runs,
  shortGive,
  sound,
  soundRails,
  transform,
  turnEndsOnLeaveTwo,
  value,
  winsControl,
  type Pools,
} from './logic';
import pools from './pools.json';

const POOLS = pools as Pools;
const BIG_PLANS = PLANS.filter((p) => p.field === 'big' && !p.whole);
const every = BIG_PLANS.flatMap((plan) => POOLS[plan.level].map((mask) => [plan.level, mask] as const));

/** The solver's answer the slow way: plain minimax with no memory, counting plots for the mover. */
function brute(mask: number): number {
  if (mask === FULL) return 0;
  let top = -Infinity;
  for (let e = 0; e < RAILS; e++) {
    if (mask & (1 << e)) continue;
    const k = completes(mask, e).length;
    const after = brute(mask | (1 << e));
    top = Math.max(top, k ? k + after : -after);
  }
  return top;
}

/** Play a round out: `hers` picks her rail, `pets` the pet's. Returns the plots she ends with. */
function playOut(start: number, hers: (m: number) => number, pets: (m: number) => number): number {
  let mask = start,
    her = 0,
    turn = true;
  while (mask !== FULL) {
    const e = turn ? hers(mask) : pets(mask);
    const k = completes(mask, e).length;
    mask |= 1 << e;
    if (turn) her += k;
    if (!k) turn = !turn;
  }
  return her;
}

describe('Fence the Field: the field and the solver', () => {
  it('has 24 rails, each beside one or two plots, and each plot four rails', () => {
    expect(openRails(0)).toHaveLength(24);
    expect(openPlots(0)).toBe(PLOTS);
    expect(readyPlots(0)).toEqual([]);
    // The top-left plot: its top, bottom, left and right rails close it, and only the fourth claims.
    const three = (1 << 0) | (1 << 3) | (1 << 12);
    expect(readyPlots(three)).toEqual([0]);
    expect(completes(three, 13)).toEqual([0]);
    expect(kindOf(three, 13)).toBe('claim');
  });

  it('agrees with a brute-force count on small positions', () => {
    const rng = new Rng(11);
    let checked = 0;
    for (const [, start] of every) {
      // Lay rails until seven are open, then compare.
      let mask = start;
      while (countOpen(mask) > 7) mask |= 1 << rng.pick(openRails(mask));
      expect(value(mask)).toBe(brute(mask));
      if (++checked >= 40) break;
    }
  });

  it('counts a target between none and all of the open plots, and a sound rail always exists', () => {
    for (const [, mask] of every) {
      expect(Number.isInteger(best(mask))).toBe(true);
      expect(best(mask)).toBeGreaterThanOrEqual(0);
      expect(best(mask)).toBeLessThanOrEqual(PLOTS);
      expect(soundRails(mask).length).toBeGreaterThan(0);
      for (const e of openRails(mask)) {
        expect(drop(mask, e)).toBeGreaterThanOrEqual(0);
        expect(gain(mask, e) === best(mask)).toBe(sound(mask, e));
      }
    }
  });

  it('keeps the value under each of the eight symmetries', () => {
    expect(new Set(SYMMETRIES.map((s) => s.join())).size).toBe(8);
    for (const s of SYMMETRIES) expect([...s].sort((a, b) => a - b)).toEqual([...Array(RAILS).keys()]);
    for (const [, mask] of every.slice(0, 30))
      for (let s = 0; s < 8; s++) {
        expect(value(transform(mask, s))).toBe(value(mask));
        expect(canonical(transform(mask, s))).toBe(canonical(mask));
      }
  });
});

describe('Fence the Field: the pools', () => {
  it('registers and describes every level', () => {
    expect(LEVELS).toEqual({
      school: { min: 5, max: 6 },
      grownup: { min: 1, max: 8, order: [1, 2, 3, 4, 7, 8] },
    });
    expect(new Set(PLANS.map((p) => describeLevel(p.level))).size).toBe(8);
  });

  it('holds 60 distinct classes a level, each its own representative, and none for the whole game', () => {
    expect(POOLS['8']).toBeUndefined();
    expect(Object.keys(POOLS).sort()).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    for (const plan of PLANS.filter((p) => !p.whole)) {
      const pool = POOLS[plan.level];
      expect(pool).toHaveLength(60);
      expect(new Set(pool).size).toBe(60);
      for (const mask of pool) expect(fieldFor(plan.level).canonical(mask)).toBe(mask);
    }
  });

  it.each(every)("level %i's position %i passes its level's test", (level, mask) => {
    expect(fits(level, mask)).toBe(true);
  });

  it('shows what each level teaches on the first rail', () => {
    for (const mask of POOLS[1]) {
      expect(readyPlots(mask).length).toBeGreaterThan(0);
      expect(soundRails(mask).every((e) => kindOf(mask, e) === 'claim')).toBe(true);
      expect(soundRails(mask).length).toBeLessThan(countOpen(mask));
      expect(hint(mask, 1).kind).toBe('claim');
    }
    for (const mask of POOLS[2]) {
      expect(readyPlots(mask)).toEqual([]);
      expect(soundRails(mask).every((e) => kindOf(mask, e) === 'safe')).toBe(true);
      expect(openRails(mask).some((e) => kindOf(mask, e) === 'give' && !sound(mask, e))).toBe(true);
      expect(hint(mask, 2).kind).toBe('safe');
    }
    for (const mask of POOLS[3]) {
      // Every rail gives; the hint gives the shortest run, a run of two by its middle rail.
      expect(openRails(mask).every((e) => kindOf(mask, e) === 'give')).toBe(true);
      const h = hint(mask, 3);
      expect(['run1', 'run2', 'run3', 'loop']).toContain(h.kind);
      expect(shortGive(mask, h.rail, true)).toBe(true);
      // And some give into a longer run costs a plot.
      const shortest = Math.min(...runs(mask).map((r) => r.plots.length));
      expect(openRails(mask).some((e) => !sound(mask, e) && runOf(mask, e)!.plots.length > shortest)).toBe(
        true,
      );
    }
  });

  it('level 4: only a leave-two finishes the turn well, and taking the whole run is played on until the pet takes plots', () => {
    for (const start of POOLS[4]) {
      expect(turnEndsOnLeaveTwo(start)).toBe(true);
      // The glow is a claim or the leave-two itself, and the line is the plan.
      expect(hint(start, 4).kind).toBe('leave-two');
      // Follow the hinted claims until the hint is the leave-two itself: then claiming the last two costs a plot.
      let mask = start;
      while (kindOf(mask, hint(mask, 4).rail) !== 'leave-two') {
        expect(kindOf(mask, hint(mask, 4).rail)).toBe('claim');
        mask |= 1 << hint(mask, 4).rail;
      }
      const greedy = openRails(mask).filter((e) => completes(mask, e).length && !sound(mask, e));
      expect(greedy.length).toBeGreaterThan(0);
      // Show me why plays her own claims and the rail she must give, then the pet's answer, which hands plots over.
      for (const e of greedy) {
        const reply = petReply(mask, e);
        expect(reply.steps[0].who).toBe('her');
        expect(reply.steps.at(-1)!.who).toBe('pet');
        expect(reply.handed).toBeGreaterThan(0);
      }
    }
  });

  it('deals a pool position under a symmetry, never the last class again', () => {
    const rng = new Rng(5);
    let last: number | undefined;
    for (let i = 0; i < 200; i++) {
      const start = pickStart(POOLS[2], rng, last);
      expect(start.klass).not.toBe(last);
      expect(canonical(start.mask)).toBe(start.klass);
      expect(start.target).toBe(best(start.klass));
      expect(fits(2, start.mask)).toBe(true);
      last = start.klass;
    }
  });
});

describe('Fence the Field: turns, misses and hints', () => {
  it('counts one miss for each distinct unsound rail at a position', () => {
    const m = new Misses();
    expect(m.count(5, 3)).toBe(true);
    expect(m.count(5, 3)).toBe(false);
    expect(m.count(5, 4)).toBe(true);
    expect(m.count(6, 3)).toBe(true);
  });

  it('hints only sound rails, and following them against a sound pet ends on her target', () => {
    const rng = new Rng(23);
    for (const [level, mask] of every) {
      const hinted = (m: number) => {
        const h = hint(m, level);
        expect(sound(m, h.rail)).toBe(true);
        return h.rail;
      };
      expect(playOut(mask, hinted, (m) => petChoices(m)[0])).toBe(best(mask));
      expect(playOut(mask, hinted, (m) => rng.pick(petChoices(m)))).toBe(best(mask));
    }
  });

  it('has the pet claim when a claim is sound, and play an unsound rail on until the pet has taken plots', () => {
    for (const [, mask] of every) {
      const choices = petChoices(mask);
      expect(choices.every((e) => sound(mask, e))).toBe(true);
      if (choices.some((e) => completes(mask, e).length))
        expect(choices.every((e) => completes(mask, e).length > 0)).toBe(true);
      for (const e of openRails(mask).filter((x) => !sound(mask, x))) {
        const reply = petReply(mask, e);
        let m = mask | (1 << e),
          handed = 0,
          who = completes(mask, e).length ? 'her' : 'pet';
        for (const step of reply.steps) {
          // Best play on both sides, turns passing on a rail that claims nothing.
          const k = completes(m, step.rail).length;
          expect(sound(m, step.rail)).toBe(true);
          expect(step.who).toBe(who);
          if (step.who === 'pet') handed += k;
          if (!k) who = who === 'her' ? 'pet' : 'her';
          m |= 1 << step.rail;
        }
        expect(reply.handed).toBe(handed);
        // It stops on her turn once the pet has taken a plot, or on the last rail; a costly rail always hands some.
        expect(handed).toBeGreaterThan(0);
        expect(m === FULL || who === 'her').toBe(true);
      }
    }
  });
});

describe('Fence the Field: the little field (school, levels 5–6)', () => {
  const F = LITTLE;
  const little = [5, 6].flatMap((level) => POOLS[level].map((mask) => [level, mask] as const));

  /** Plain minimax on the little field, no memory. */
  function bruteLittle(mask: number): number {
    if (mask === F.FULL) return 0;
    let top = -Infinity;
    for (let e = 0; e < F.RAILS; e++) {
      if (mask & (1 << e)) continue;
      const k = F.completes(mask, e).length;
      const after = bruteLittle(mask | (1 << e));
      top = Math.max(top, k ? k + after : -after);
    }
    return top;
  }

  it('has six plots, 17 rails (9 across, 8 down) and four symmetries', () => {
    expect([F.cols, F.rows, F.PLOTS, F.RAILS]).toEqual([3, 2, 6, 17]);
    expect(F.PLOT_RAILS[0]).toEqual([0, 3, 9, 10]);
    expect(F.PLOT_RAILS[5]).toEqual([5, 8, 15, 16]);
    expect(F.RAIL_PLOTS.map((p) => p.length).filter((n) => n === 2)).toHaveLength(7);
    expect(new Set(F.SYMMETRIES.map((s) => s.join())).size).toBe(4);
    for (const s of F.SYMMETRIES) expect([...s].sort((a, b) => a - b)).toEqual([...Array(17).keys()]);
    expect(fieldFor(5)).toBe(F);
    expect(fieldFor(6)).toBe(F);
    expect(fieldFor(4)).not.toBe(F);
  });

  it('agrees with a brute-force count, and keeps the value under its symmetries', () => {
    const rng = new Rng(17);
    for (const [, start] of little.filter((_, i) => i % 4 === 0)) {
      let mask = start;
      while (F.countOpen(mask) > 7) mask |= 1 << rng.pick(F.openRails(mask));
      expect(F.value(mask)).toBe(bruteLittle(mask));
      for (let s = 0; s < 4; s++) expect(F.value(F.transform(start, s))).toBe(F.value(start));
    }
  });

  it.each(little)("level %i's position %i passes its level's test", (level, mask) => {
    expect(F.fits(level, mask)).toBe(true);
    expect(F.openPlots(mask)).toBe(6);
  });

  it("shows level 1's and level 2's lesson on the first rail", () => {
    for (const mask of POOLS[5]) {
      expect(F.readyPlots(mask).length).toBeGreaterThan(0);
      expect(F.soundRails(mask).every((e) => F.kindOf(mask, e) === 'claim')).toBe(true);
      expect(F.hint(mask, 5).kind).toBe('claim');
    }
    for (const mask of POOLS[6]) {
      expect(F.readyPlots(mask)).toEqual([]);
      expect(F.soundRails(mask).every((e) => F.kindOf(mask, e) === 'safe')).toBe(true);
      expect(F.openRails(mask).some((e) => F.kindOf(mask, e) === 'give' && !F.sound(mask, e))).toBe(true);
      expect(F.hint(mask, 6).kind).toBe('safe');
    }
  });

  it('hints only sound rails to her target, and never names a run, a loop, the middle rail or a leave-two', () => {
    const rng = new Rng(29);
    const kinds = new Set<string>();
    for (const [level, start] of little) {
      for (const pet of [(m: number) => F.petChoices(m)[0], (m: number) => rng.pick(F.petChoices(m))]) {
        let mask = start,
          her = 0,
          turn = true;
        while (mask !== F.FULL) {
          let e: number;
          if (turn) {
            const h = F.hint(mask, level);
            expect(F.sound(mask, h.rail)).toBe(true);
            kinds.add(h.kind);
            e = h.rail;
          } else e = pet(mask);
          const k = F.completes(mask, e).length;
          mask |= 1 << e;
          if (turn) her += k;
          if (!k) turn = !turn;
        }
        expect(her).toBe(F.best(start));
      }
    }
    expect([...kinds].sort()).toEqual(['claim', 'give', 'safe']);
  });

  it('deals a little-field position under one of its four symmetries', () => {
    const rng = new Rng(3);
    let last: number | undefined;
    for (let i = 0; i < 100; i++) {
      const start = F.pickStart(POOLS[6], rng, last);
      expect(start.klass).not.toBe(last);
      expect(F.canonical(start.mask)).toBe(start.klass);
      expect(F.fits(6, start.mask)).toBe(true);
      last = start.klass;
    }
  });
});

describe('Fence the Field: level 7, Count the runs (grown-up)', () => {
  const POOL = POOLS[7];
  const smooth = { misses: 0, hints: 0 };
  const struggle = { misses: 4, hints: 0 };
  const round = (level: number, r: { misses: number; hints: number }) => ({
    level,
    ...r,
    at: 0,
    seconds: 60,
  });

  it('climbs 1, 2, 3, 4, 7 for grown-ups (then 8); school never reaches 7; 5 and 6 carried up land on 1', () => {
    const grown = LEVELS.grownup!;
    expect(nextLevel(4, [round(4, smooth), round(4, smooth)], grown)).toBe(7);
    expect(nextLevel(7, [round(7, struggle), round(7, struggle)], grown)).toBe(4);
    expect(nextLevel(6, [round(6, smooth), round(6, smooth)], LEVELS.school!)).toBe(6);
    for (const carried of [5, 6]) expect(landing(carried, grown, [5, 6])).toBe(1);
  });

  it('starts every position in the quiet middle game: no plot ready, 12–15 open rails, a winning and a losing safe rail', () => {
    for (const mask of POOL) {
      expect(readyPlots(mask)).toEqual([]);
      expect(countOpen(mask)).toBeGreaterThanOrEqual(12);
      expect(countOpen(mask)).toBeLessThanOrEqual(15);
      const safe = openRails(mask).filter((e) => kindOf(mask, e) === 'safe');
      expect(safe.some((e) => sound(mask, e))).toBe(true);
      expect(safe.some((e) => !sound(mask, e))).toBe(true);
      expect(soundRails(mask).every((e) => kindOf(mask, e) === 'safe')).toBe(true);
      expect(openRails(mask).some((e) => kindOf(mask, e) === 'give' && !sound(mask, e))).toBe(true);
      // The solver's answers: the sound safe rails leave the pet to open the first long run, the others leave it to her.
      for (const e of safe) {
        expect(winsControl(mask, e)).toBe(sound(mask, e));
        if (!sound(mask, e)) expect(firstGive(mask | (1 << e), false, 'her')).toBe(true);
      }
    }
  });

  it('glows the safe rail that wins control and says so, first rail and on', () => {
    for (const start of POOL) {
      expect(hint(start, 7).kind).toBe('count');
      let mask = start,
        turn = true;
      while (mask !== FULL) {
        let e: number;
        if (turn) {
          const h = hint(mask, 7);
          if (h.kind === 'count') {
            expect(kindOf(mask, h.rail)).toBe('safe');
            expect(winsControl(mask, h.rail)).toBe(true);
            expect(openRails(mask).some((x) => kindOf(mask, x) === 'safe' && !sound(mask, x))).toBe(true);
          }
          e = h.rail;
        } else e = petChoices(mask)[0];
        const k = completes(mask, e).length;
        mask |= 1 << e;
        if (!k) turn = !turn;
      }
    }
  });

  it('hinted play against a sound pet ends on her target from every position', () => {
    const rng = new Rng(7);
    for (const start of POOL)
      expect(
        playOut(
          start,
          (m) => hint(m, 7).rail,
          (m) => rng.pick(petChoices(m)),
        ),
      ).toBe(best(start));
  });

  it('never says the count line on levels 1–6', () => {
    for (const plan of PLANS.filter((p) => p.level < 7)) {
      const F = fieldFor(plan.level);
      for (const start of POOLS[plan.level]) {
        let mask = start,
          turn = true;
        while (mask !== F.FULL) {
          const e = turn ? F.hint(mask, plan.level).rail : F.petChoices(mask)[0];
          if (turn) expect(F.hint(mask, plan.level).kind).not.toBe('count');
          const k = F.completes(mask, e).length;
          mask |= 1 << e;
          if (!k) turn = !turn;
        }
      }
    }
  });

  it('replays a losing safe rail to her forced long give in under seven seconds at half-pace quiet rails', () => {
    for (const mask of POOL)
      for (const e of openRails(mask).filter((x) => kindOf(mask, x) === 'safe' && !sound(mask, x))) {
        expect(ranOut(mask, e)).toBe(true);
        const { steps, handed } = petReply(mask, e);
        expect(handed).toBeGreaterThan(0);
        let m = mask | (1 << e),
          seconds = 0;
        for (const step of steps) {
          seconds += kindOf(m, step.rail) === 'safe' ? 0.3 : 0.6;
          m |= 1 << step.rail;
        }
        // Measured on pool 7: 152 losing safe rails, 4–13 replayed rails, the longest 6.9 seconds.
        expect(seconds).toBeLessThan(7);
      }
    // A plain unsound give is not a safe rail running out.
    for (const mask of POOL)
      for (const e of openRails(mask).filter((x) => kindOf(mask, x) === 'give'))
        expect(ranOut(mask, e)).toBe(false);
  });
});

describe('Fence the Field: level 8, Play it out (grown-up)', () => {
  const smooth = { misses: 0, hints: 0 };
  const struggle = { misses: 4, hints: 0 };
  const round = (level: number, r: { misses: number; hints: number }) => ({
    level,
    ...r,
    at: 0,
    seconds: 60,
  });

  it('climbs 7 to 8 for grown-ups and steps back to 7; school never reaches 8; 5 and 6 carried up land on 1', () => {
    const grown = LEVELS.grownup!;
    expect(nextLevel(7, [round(7, smooth), round(7, smooth)], grown)).toBe(8);
    expect(nextLevel(8, [round(8, struggle), round(8, struggle)], grown)).toBe(7);
    expect(nextLevel(8, [round(8, smooth), round(8, smooth)], grown)).toBe(8);
    expect(nextLevel(6, [round(6, smooth), round(6, smooth)], LEVELS.school!)).toBe(6);
    for (const carried of [5, 6]) expect(landing(carried, grown, [5, 6])).toBe(1);
  });

  it('above the horizon the pet claims, else lays a safe rail, and Help glows a claim or a safe rail', () => {
    const rng = new Rng(81);
    for (let game = 0; game < 200; game++) {
      let mask = 0;
      while (countOpen(mask) > HORIZON) {
        const claims = openRails(mask).filter((e) => completes(mask, e).length);
        const safe = openRails(mask).filter((e) => kindOf(mask, e) === 'safe');
        const e = petOpening(mask, rng);
        if (claims.length) expect(claims).toContain(e);
        else if (safe.length) expect(kindOf(mask, e)).toBe('safe');
        const h = openingHint(mask, rng);
        expect(h.kind).toBe(claims.length ? 'claim' : safe.length ? 'safe' : 'give');
        expect(kindOf(mask, h.rail)).toBe(h.kind);
        // Her loose play: any rail at all.
        mask |= 1 << (game % 3 ? e : rng.pick(openRails(mask)));
      }
    }
  });

  /**
   * The least she ends with from `mask` (`hers` to move) when she lays the hinted rail and the pet lays any rail its rules
   * allow: any of `petChoices`, or a slip (every ready plot taken, then any of `petChoices` of what is left).
   */
  function hintedFloor(start: number, hers: boolean): number {
    const seen = new Map<number, number>();
    const walk = (m: number, h: boolean): number => {
      if (m === FULL) return 0;
      const key = m * 2 + (h ? 1 : 0);
      const known = seen.get(key);
      if (known !== undefined) return known;
      let out: number;
      if (h) {
        const e = hint(m, 8).rail;
        const k = completes(m, e).length;
        out = k + walk(m | (1 << e), k > 0);
      } else {
        out = Infinity;
        for (const e of petChoices(m))
          out = Math.min(out, walk(m | (1 << e), completes(m, e).length > 0 ? false : true));
        if (readyPlots(m).length && turnEndsOnLeaveTwo(m)) {
          const after = takeAll(m).reduce((x, e) => x | (1 << e), m);
          if (after === FULL) out = Math.min(out, 0);
          else for (const e of petChoices(after)) out = Math.min(out, walk(after | (1 << e), true));
        }
      }
      seen.set(key, out);
      return out;
    };
    return walk(start, hers);
  }

  it('plays 60 seeded whole games: sound pet below the horizon, true slip lines, hinted play keeps the count', () => {
    let slips = 0,
      slipLines = 0,
      herFive = 0;
    for (let game = 0; game < 60; game++) {
      clearSolver();
      const rng = new Rng(8000 + game);
      // Even games: she plays the hinted rail from the horizon on. Odd games: claims, then random safe rails.
      const careful = game % 2 === 0;
      let mask = 0,
        her = 0,
        pet = 0,
        hers = false,
        crossed = false;
      const crossing = () => {
        if (crossed || countOpen(mask) > HORIZON) return;
        crossed = true;
        // The strip's n at the crossing, from whoever moves next; hinted play from here keeps at least that.
        const n = her + (hers ? best(mask) : openPlots(mask) - best(mask));
        expect(her + hintedFloor(mask, hers)).toBeGreaterThanOrEqual(n);
      };
      while (mask !== FULL) {
        if (hers) {
          let e: number;
          if (careful && countOpen(mask) <= HORIZON) e = hint(mask, 8).rail;
          else {
            const claims = openRails(mask).filter((x) => completes(mask, x).length);
            const safe = openRails(mask).filter((x) => kindOf(mask, x) === 'safe');
            e = rng.pick(claims.length ? claims : safe.length ? safe : openRails(mask));
          }
          const k = completes(mask, e).length;
          mask |= 1 << e;
          her += k;
          if (!k) hers = false;
          crossing();
          continue;
        }
        const turn = petTurn(mask, rng);
        if (turn.slipped) slips++;
        let m = mask;
        turn.rails.forEach((e, i) => {
          if (countOpen(m) > HORIZON) {
            // Above the horizon: never a give while a safe rail or a claim exists.
            const safe = openRails(m).some((x) => kindOf(m, x) === 'safe');
            if (safe || readyPlots(m).length) expect(['safe', 'claim']).toContain(kindOf(m, e));
          } else if (!turn.slipped) expect(sound(m, e)).toBe(true);
          if (turn.slipped && i === turn.rails.length - 1 && !completes(m, e).length) {
            // After a slip, every rail the pet could lay next is a give, so its line is true whichever it picks.
            expect(petChoices(m).every((x) => kindOf(m, x) === 'give')).toBe(true);
            if (turn.slipGive !== null) slipLines++;
          }
          const k = completes(m, e).length;
          m |= 1 << e;
          pet += k;
          mask = m;
          crossing();
        });
        hers = true;
      }
      expect(her + pet).toBe(PLOTS);
      expect(crossed).toBe(true);
      if (her >= 5) herFive++;
    }
    // Recorded for the verification entry: slips, slip lines said, and games she ended with five or more.
    console.log(`level 8: ${slips} slips, ${slipLines} slip lines, ${herFive}/60 games with five or more`);
    expect(slips).toBeGreaterThan(0);
  }, 120_000);
});
