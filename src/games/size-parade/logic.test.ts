import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView } from '../../engine/view';
import { lessonStyle } from '../../app/lesson';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import {
  DINOS,
  DINOS_2,
  DINOS_3,
  DINO_PACKS,
  DINO_PACK_ENDS,
  SWAN_PARADE,
  ALL_IN_ONE_YARD,
  MIX_DEALS,
  MIX_DINOS,
  MIX_SPAN_M,
  dinoPairFits,
  dinoSpanM,
  dinoEndLine,
  LITTLE_TO_LONG,
  dinoPackOf,
  DINO_MARGIN,
  LEVELS,
  NOSE_TO_TAIL,
  dinoHit,
  dinoLayout,
  DINO_PET_CORNER,
  dinoLen,
  dinoLines,
  dinoOrder,
  dinoWrongWord,
  laneDrop,
  nosesApart,
  tailsMisleading,
  waitingNoses,
  lessonTurns,
  askRank,
  BIG_LITTLE,
  DARKEST_FIRST,
  fromHsl,
  gapMids,
  insertAsks,
  insertGap,
  insertGapFor,
  insertLayout,
  insertLine,
  insertWhy,
  luminance,
  SHADE_COLORS,
  SHADE_LIGHTNESS,
  SHADE_STEP,
  shades,
  WHERE_DOES_IT_GO,
  BIG_LITTLE_ASKS,
  CRITTER_H,
  CYCLE,
  CYCLE_SCALE,
  CYCLE_TAPS,
  cycleAt,
  dealSteps,
  dropSpot,
  FIT_PROPS,
  fitAsks,
  fitTry,
  FLAG_COLORS,
  FRIEND_SCALE,
  FRIENDS,
  middleAsks,
  MIDDLE_ONE,
  MIN_RATIO,
  paradeLayout,
  BOOT_COLORS,
  HIDDEN_HEIGHTS,
  HIDDEN_LINES,
  hiddenStart,
  inversions,
  isSorted,
  mixedPair,
  pairTest,
  SWEEP_START,
  sweepAfter,
  sweepNext,
  type Sweep,
  FOOT_BASE,
  headTop,
  MEASURING_RIBBON,
  RIBBON_FRIENDS,
  RIBBON_MAX,
  RIBBON_MIN,
  RIBBON_PAIRS,
  RIBBON_SNAP,
  ribbonLaneAt,
  ribbonLayout,
  ribbonPairs,
  ribbonPull,
  ribbonTaller,
  pickRounds,
  propSize,
  SIZE_CYCLE,
  SIZE_PLANS,
  sizeBell,
  sizeOrder,
  sizePlan,
  sizeScale,
  sizeTouch,
  sizeWord,
  stepBell,
  STEPS,
  stepScale,
  TARGET,
  TWO_IN_A_LINE,
  WHO_FITS,
} from './logic';
import { fitPose } from './props';
import { sizeParade } from './index';

/** An iPad sideways and upright, and a phone sideways: the logical width is never below the 1024 design width. */
const VIEWS = [computeView(1024, 768), computeView(768, 1024), computeView(844, 390)];

/** Smallest acceptable WCAG contrast ratio between neighbouring shades. */
const CONTRAST_FLOOR = 1.35; // measured minimum neighbour ratio is 1.381 (purple's darkest step)

describe('Size Parade', () => {
  it("opens the first line of each band with the pet's lesson, scripted for every style that reaches it", () => {
    expect(sizeParade.lessons).toEqual([17, 5, 7]);
    for (const level of sizeParade.lessons!) {
      const plan = sizePlan(level);
      expect(plan.mode).toBe('line');
      // Every lesson line is littlest first, so the pet's words fit.
      expect(plan.order).toBe('small');
      expect(plan.shade).toBeFalsy();
      for (const band of sizeParade.bands) {
        if (!levelsInOrder(sizeParade.levels(band)).includes(level)) continue;
        const style = lessonStyle(band);
        const t = lessonTurns(plan.count, style);
        if (style === 'show') expect(t).toEqual({ before: plan.count, hers: false });
        // Her step always has at least two friends to choose from.
        else expect(plan.count - t.before).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('orders ranks from smallest or biggest, and bigger ranks are bigger', () => {
    expect(sizeOrder(3, 'small')).toEqual([0, 1, 2]);
    expect(sizeOrder(3, 'big')).toEqual([2, 1, 0]);
    for (let n = 2; n <= 5; n++)
      for (let r = 1; r < n; r++) expect(sizeScale(r, n)).toBeGreaterThan(sizeScale(r - 1, n));
  });

  it('the ghost finger finds the biggest or smallest friend, and lines every level up in order, touching no wrong friend', () => {
    for (const plan of SIZE_PLANS) {
      for (let seed = 1; seed <= 40; seed++) {
        const rng = new Rng(seed);
        const order = sizeOrder(plan.count, plan.order);
        // The friends in the row are shuffled; the pick levels deal four of them, the line levels one row.
        const rows = plan.mode === 'pick' ? 4 : 1;
        for (let row = 0; row < rows; row++) {
          const friends = rng.shuffle([...order]).map((rank) => ({ rank, placed: false }));
          let step = 0;
          while (step < (plan.mode === 'pick' ? 1 : order.length)) {
            const i = sizeTouch(order, step, friends);
            expect(i, `${plan.name}: a friend to touch`).not.toBeNull();
            expect(friends[i!].rank, 'the right size').toBe(order[step]);
            expect(friends[i!].placed).toBe(false);
            if (plan.mode === 'line') friends[i!].placed = true;
            step++;
          }
        }
      }
    }
  });

  it('asks for bigger or smaller between two friends, biggest or smallest among more', () => {
    for (const plan of SIZE_PLANS) {
      const word = sizeWord(plan);
      if (plan.count === 2) expect(word).toBe(plan.order === 'big' ? 'bigger' : 'smaller');
      else expect(word).toBe(plan.order === 'big' ? 'biggest' : 'smallest');
    }
  });

  it('chimes the biggest friend lowest, on steps that fall as size rises', () => {
    for (let n = 2; n <= 5; n++) {
      for (let r = 1; r < n; r++) expect(sizeBell(r, n)).toBeLessThan(sizeBell(r - 1, n));
      expect(sizeBell(0, n)).toBe(9);
      expect(sizeBell(n - 1, n)).toBe(5);
    }
  });

  it('pins the size steps: neighbours differ by at least 18 units, and the smallest friend keeps a full target', () => {
    for (const plan of SIZE_PLANS) {
      const h = (r: number) => sizeScale(r, plan.count) * FRIEND_SCALE * CRITTER_H;
      for (let r = 1; r < plan.count; r++) expect(h(r) - h(r - 1), plan.name).toBeGreaterThanOrEqual(18);
      expect(h(0)).toBeGreaterThan(55);
    }
    expect(TARGET.w).toBeGreaterThanOrEqual(100);
    expect(TARGET.h).toBeGreaterThanOrEqual(100);
  });

  it('lays every row out without overlapping targets, each at least 100 wide, and keeps the line spots apart', () => {
    for (const v of VIEWS) {
      expect(v.w).toBeGreaterThanOrEqual(1024);
      for (const plan of SIZE_PLANS) {
        const slots = plan.mode === 'line' ? plan.count : 0;
        const { friends, targetW, spots } = paradeLayout(plan.count, slots, v.w);
        expect(targetW, plan.name).toBeGreaterThanOrEqual(100);
        for (let i = 1; i < friends.length; i++)
          expect(friends[i] - friends[i - 1], plan.name).toBeGreaterThanOrEqual(targetW);
        expect(friends[0] - targetW / 2).toBeGreaterThanOrEqual(80);
        expect(friends[friends.length - 1] + targetW / 2).toBeLessThanOrEqual(v.w);
        for (let i = 1; i < spots.length; i++) expect(spots[i] - spots[i - 1]).toBeGreaterThanOrEqual(132);
      }
    }
  });

  it('takes a drop near the glowing spot as generously as before, and names another spot rather than counting it', () => {
    const { spots } = paradeLayout(5, 5, 1024),
      y = 300;
    for (let glowing = 0; glowing < 5; glowing++) {
      expect(dropSpot(spots[glowing], y, spots, y, glowing)).toBe(glowing);
      expect(dropSpot(spots[glowing] + 80, y + 90, spots, y, glowing)).toBe(glowing);
      for (let other = 0; other < 5; other++)
        if (Math.abs(other - glowing) > 1) expect(dropSpot(spots[other], y, spots, y, glowing)).toBe(other);
    }
    expect(dropSpot(spots[2], y + 200, spots, y, 2)).toBeNull();
    expect(dropSpot(spots[4] + 200, y, spots, y, 0)).toBeNull();
  });

  it('level 17 lines two friends up, smaller first, and the bot can do it; level 10 asks for the middle at least twice in four rows', () => {
    expect(sizePlan(17)).toBe(TWO_IN_A_LINE);
    expect(sizePlan(10)).toBe(MIDDLE_ONE);
    expect(sizePlan(4).count).toBe(4);
    const order = sizeOrder(2, 'small'),
      friends = [
        { rank: 1, placed: false },
        { rank: 0, placed: false },
      ];
    expect(friends[sizeTouch(order, 0, friends)!].rank).toBe(0);
    friends[1].placed = true;
    expect(friends[sizeTouch(order, 1, friends)!].rank).toBe(1);
    for (let seed = 1; seed <= 200; seed++) {
      const asks = middleAsks(new Rng(seed));
      expect(asks).toHaveLength(4);
      expect(asks.filter((a) => a === 'middle').length).toBeGreaterThanOrEqual(2);
      expect(asks.some((a) => a !== 'middle')).toBe(true);
      for (const a of asks) expect([0, 1, 2]).toContain(askRank(a));
    }
    expect(askRank('middle')).toBe(1);
    expect(sizeWord(MIDDLE_ONE, 'middle')).toBe('middle-sized');
  });

  it('deals the even spread to every line level and a pick level’s first row, then varied steps that keep a fair ratio', () => {
    const gameH = (step: number) => stepScale(step) * FRIEND_SCALE * CRITTER_H;
    for (const plan of [...SIZE_PLANS, TWO_IN_A_LINE, MIDDLE_ONE, BIG_LITTLE]) {
      for (let seed = 1; seed <= 60; seed++) {
        const rng = new Rng(seed);
        for (let row = 0; row < 4; row++) {
          const steps = dealSteps(rng, plan, row);
          expect(steps, plan.name).toHaveLength(plan.count);
          // Littlest first, every step distinct and on the five-step scale, so rank still means size and neighbours differ by at least 18 units.
          for (let r = 1; r < plan.count; r++) {
            expect(steps[r], plan.name).toBeGreaterThan(steps[r - 1]);
            expect(gameH(steps[r]) - gameH(steps[r - 1])).toBeGreaterThanOrEqual(18);
          }
          for (const st of steps) (expect(st).toBeGreaterThanOrEqual(0), expect(st).toBeLessThan(STEPS));
          if (plan.mode === 'line' || row === 0 || plan.bigLittle) {
            expect(steps[0]).toBe(0);
            expect(steps[plan.count - 1]).toBe(STEPS - 1);
          }
          // Two friends stay at least two steps apart, a ratio of at least 1.4; the first row's 2.4 needs no adult.
          if (plan.count === 2) expect(stepScale(steps[1]) / stepScale(steps[0])).toBeGreaterThanOrEqual(1.4);
          // In a varied pick row the asked friend is never a near call against its neighbours.
          if (plan.mode === 'pick' && row > 0) {
            const asked = plan.order === 'small' ? 0 : plan.count - 1,
              ratio = (a: number, b: number) =>
                Math.max(stepScale(a), stepScale(b)) / Math.min(stepScale(a), stepScale(b));
            for (const n of [asked - 1, asked + 1])
              if (steps[n] !== undefined)
                expect(ratio(steps[n], steps[asked]), plan.name).toBeGreaterThanOrEqual(MIN_RATIO);
          }
          if (plan.count === 2 && row === 0)
            expect(stepScale(steps[1]) / stepScale(steps[0])).toBeCloseTo(2.38, 1);
        }
      }
    }
    // Later rows do vary at the pick levels, and the middle one of level 10 keeps both neighbours a fair step away.
    for (const plan of [SIZE_PLANS[0], SIZE_PLANS[2], SIZE_PLANS[3]]) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 30; seed++) seen.add(dealSteps(new Rng(seed), plan, 1).join(','));
      expect(seen.size, plan.name).toBeGreaterThan(1);
    }
    for (let seed = 1; seed <= 40; seed++) {
      const steps = dealSteps(new Rng(seed), MIDDLE_ONE, 1, 1);
      expect(steps).toHaveLength(3);
      for (const n of [0, 2])
        expect(
          Math.max(stepScale(steps[n]), stepScale(steps[1])) /
            Math.min(stepScale(steps[n]), stepScale(steps[1])),
        ).toBeGreaterThanOrEqual(MIN_RATIO);
    }
    expect(FRIENDS).toHaveLength(8);
    expect(new Set(FRIENDS).size).toBe(8);
    expect(new Set(FLAG_COLORS).size).toBe(FLAG_COLORS.length);
    for (let st = 1; st < STEPS; st++) expect(stepBell(st)).toBeLessThan(stepBell(st - 1));
    expect(sizeBell(0, 5)).toBe(stepBell(0));
  });

  it('level 16 cycles one friend through three sizes and back, ending after a bounded number of taps, big enough to see and small enough to touch', () => {
    expect(sizePlan(16)).toBe(SIZE_CYCLE);
    expect(cycleAt(0)).toEqual({ step: 0, word: null });
    const steps = [0],
      words: string[] = [];
    for (let t = 1; t <= CYCLE.length; t++) {
      const c = cycleAt(t);
      steps.push(c.step);
      words.push(c.word!);
    }
    expect(steps).toEqual([0, 2, 4, 2, 0]);
    expect(words).toEqual(['bigger', 'biggest', 'smaller', 'littlest']);
    expect(new Set(steps).size).toBe(3);
    expect(CYCLE_TAPS).toBe(12);
    for (let t = 1; t <= CYCLE_TAPS; t++) expect(cycleAt(t)).toEqual(cycleAt(((t - 1) % CYCLE.length) + 1));
    const h = (step: number) => stepScale(step) * FRIEND_SCALE * CYCLE_SCALE * CRITTER_H;
    // The littlest keeps a full target; the biggest, standing 90 from the bottom, keeps its head below the cue strip in a sideways iPad view.
    expect(h(0)).toBeGreaterThanOrEqual(100);
    expect(TARGET.w).toBeGreaterThanOrEqual(100);
    for (const v of VIEWS) expect(v.h - 90 - h(4)).toBeGreaterThanOrEqual(150);
  });

  it('level 9 asks for the big one, then the little one, then the big one, at a 2.4 ratio, far apart, and the bot finds each', () => {
    expect(sizePlan(9)).toBe(BIG_LITTLE);
    expect(pickRounds(BIG_LITTLE)).toBe(3);
    expect(pickRounds(SIZE_PLANS[0])).toBe(4);
    expect(BIG_LITTLE_ASKS).toEqual(['big', 'small', 'big']);
    for (let i = 1; i < BIG_LITTLE_ASKS.length; i++)
      expect(BIG_LITTLE_ASKS[i]).not.toBe(BIG_LITTLE_ASKS[i - 1]);
    expect(askRank('big', 2)).toBe(1);
    expect(askRank('small', 2)).toBe(0);
    expect(askRank('big')).toBe(2);
    expect(sizeWord(BIG_LITTLE, 'big')).toBe('big');
    expect(sizeWord(BIG_LITTLE, 'small')).toBe('little');
    const steps = dealSteps(new Rng(3), BIG_LITTLE, 1);
    expect(stepScale(steps[1]) / stepScale(steps[0])).toBeGreaterThanOrEqual(2);
    for (const v of VIEWS) {
      const { friends, targetW } = paradeLayout(2, 0, v.w, 420);
      expect(friends[1] - friends[0]).toBeGreaterThanOrEqual(400);
      expect(targetW).toBeGreaterThanOrEqual(100);
      expect(friends[0] - targetW / 2).toBeGreaterThanOrEqual(165);
      expect(friends[1] + targetW / 2).toBeLessThanOrEqual(v.w);
    }
    for (const ask of BIG_LITTLE_ASKS) {
      const order = [askRank(ask, 2)],
        friends = [
          { rank: 1, placed: false },
          { rank: 0, placed: false },
        ];
      expect(friends[sizeTouch(order, 0, friends)!].rank).toBe(ask === 'big' ? 1 : 0);
    }
  });

  it('level 11 asks four props in a fixed order, each sized as a fixed multiple of the friend who fits it, scaling with that friend', () => {
    expect(sizePlan(11)).toBe(WHO_FITS);
    expect(WHO_FITS.mode).toBe('fit');
    expect(WHO_FITS.count).toBe(3);
    expect(pickRounds(WHO_FITS)).toBe(4);
    expect(FIT_PROPS.map((p) => p.kind)).toEqual(['bed', 'chair', 'bowl', 'door']);
    const h = (step: number) => stepScale(step) * FRIEND_SCALE * CRITTER_H;
    for (const { kind, ratio } of FIT_PROPS) {
      for (let step = 0; step < STEPS; step++)
        expect(propSize(kind, h(step)) / h(step)).toBeCloseTo(ratio, 6);
      for (let step = 1; step < STEPS; step++)
        expect(propSize(kind, h(step))).toBeGreaterThan(propSize(kind, h(step - 1)));
      // The biggest friend's prop still stands above the row and below the progress dots in a landscape view.
      expect(propSize(kind, h(4)) * (kind === 'bed' ? 0.62 : kind === 'door' ? 1.04 : 1)).toBeLessThan(
        768 - 330 - 140,
      );
    }
  });

  it('level 11: exactly one of three friends fits each prop, the fitting rank is never the same twice running, and every rank fits once', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const asks = fitAsks(new Rng(seed));
      expect(asks).toHaveLength(4);
      const ranks = asks.map((a) => askRank(a, 3));
      for (let i = 1; i < ranks.length; i++) expect(ranks[i]).not.toBe(ranks[i - 1]);
      expect(new Set(ranks)).toEqual(new Set([0, 1, 2]));
      for (const fitting of ranks) {
        expect([0, 1, 2].filter((rank) => fitTry(rank, fitting) === 'fits')).toEqual([fitting]);
        for (const rank of [0, 1, 2])
          if (rank !== fitting) expect(fitTry(rank, fitting)).toBe(rank > fitting ? 'big' : 'little');
      }
    }
    // Over many rounds no rank fits more often than chance would make "always the biggest" a strategy.
    const count = [0, 0, 0];
    for (let seed = 1; seed <= 300; seed++) for (const a of fitAsks(new Rng(seed))) count[askRank(a, 3)]++;
    for (const c of count) expect(c / 1200).toBeGreaterThan(0.25);
  });

  it('level 11 deals the even spread first, then varied sizes that keep the fitting friend clearly apart from each neighbour, and the bot taps it', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rng = new Rng(seed),
        asks = fitAsks(rng);
      asks.forEach((ask, row) => {
        const fitting = askRank(ask, 3),
          steps = dealSteps(rng, WHO_FITS, row, fitting);
        if (row === 0) expect(steps).toEqual([0, 2, 4]);
        expect(new Set(steps).size).toBe(3);
        for (const n of [fitting - 1, fitting + 1])
          if (steps[n] !== undefined) {
            const a = stepScale(steps[n]),
              b = stepScale(steps[fitting]);
            expect(Math.max(a, b) / Math.min(a, b)).toBeGreaterThanOrEqual(MIN_RATIO);
          }
        const friends = rng.shuffle([0, 1, 2]).map((rank) => ({ rank, placed: false }));
        expect(friends[sizeTouch([fitting], 0, friends)!].rank).toBe(fitting);
      });
    }
  });

  it('level 11: the fitting friend lies within the bed while one rank bigger hangs its feet over the end', () => {
    const h = (step: number) => stepScale(step) * FRIEND_SCALE * CRITTER_H;
    // A dealt neighbour is at least `MIN_RATIO` bigger than the fitting friend (`dealSteps`), and such a friend hangs over the end.
    for (let fit = 0; fit < STEPS; fit++) {
      const size = propSize('bed', h(fit));
      expect(fitPose('bed', size, h(fit)).x).toBeLessThanOrEqual(size / 2);
      for (let big = fit + 1; big < STEPS; big++)
        if (h(big) / h(fit) >= MIN_RATIO) expect(fitPose('bed', size, h(big)).x).toBeGreaterThan(size / 2);
      expect(fitPose('bed', size, h(fit) * MIN_RATIO).x).toBeGreaterThan(size / 2);
    }
    // In the other props the friend stands or sits at the prop, and the biggest friend's try stays inside the landscape sky.
    for (const kind of ['chair', 'bowl', 'door'] as const) {
      const pose = fitPose(kind, propSize(kind, h(2)), h(4));
      expect(Math.abs(pose.x)).toBeLessThan(40);
      expect(pose.rotation).toBe(0);
    }
  });

  it('level 11 sits at the top of the preschool order and after 6 in pre-K, and is described', () => {
    expect(sizeParade.levels('preschool')).toEqual({ min: 3, max: 17, order: [3, 4, 17, 10, 5, 6, 11] });
    expect(sizeParade.levels('prek')).toEqual({ min: 5, max: 15, order: [5, 6, 11, 7, 8, 12, 15] });
    expect(sizeParade.levels('school')).toEqual({
      min: 7,
      max: 21,
      order: [7, 8, 12, 13, 14, 15, 18, 19, 20, 21],
    });
    expect(sizeParade.describeLevel(11)).toMatch(/bed, chair, bowl and door/);
  });

  it('levels 12 and 15 are planned and sit in the pre-K and school ladders', () => {
    expect(sizePlan(12).mode).toBe('insert');
    expect(sizePlan(12)).toBe(WHERE_DOES_IT_GO);
    expect(sizePlan(15)).toBe(DARKEST_FIRST);
    expect(sizePlan(15).shade).toBe(true);
    expect(sizePlan(15).mode).toBe('line');
    expect(sizePlan(15).count).toBe(5);
    for (const band of ['prek', 'school'] as const) {
      const r = sizeParade.levels(band);
      expect(r.order).toContain(12);
      expect(r.order).toContain(15);
      expect(r.max).toBeGreaterThanOrEqual(15);
    }
  });

  it('level 12 asks four questions, two each way, with the newcomer inside the line in at least two', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const asks = insertAsks(new Rng(seed));
      expect(asks).toHaveLength(4);
      expect(asks.filter((a) => a.order === 'small')).toHaveLength(2);
      expect(asks.filter((a) => a.order === 'big')).toHaveLength(2);
      for (const a of asks) (expect(a.rank).toBeGreaterThanOrEqual(0), expect(a.rank).toBeLessThanOrEqual(4));
      const inner = asks.filter((a) => {
        const g = insertGapFor(a);
        return g !== 0 && g !== 4;
      });
      expect(inner.length, `seed ${seed}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('level 12 is deterministic by seed', () => {
    expect(insertAsks(new Rng(7))).toEqual(insertAsks(new Rng(7)));
  });

  it('level 12 has a line of four in strict order and exactly one right gap', () => {
    for (let seed = 1; seed <= 300; seed++)
      for (const ask of insertAsks(new Rng(seed))) {
        const line = insertLine(ask);
        expect(line).toHaveLength(4);
        expect(new Set(line).size).toBe(4);
        expect(line).not.toContain(ask.rank);
        line.forEach((r, i) => {
          if (i)
            ask.order === 'small'
              ? expect(r).toBeGreaterThan(line[i - 1])
              : expect(r).toBeLessThan(line[i - 1]);
        });
        const right = insertGapFor(ask);
        expect(right).toBeGreaterThanOrEqual(0);
        expect(right).toBeLessThanOrEqual(4);
        // Inserting at the right gap gives a full line in order; any other gap breaks it.
        for (let g = 0; g <= 4; g++) {
          const full = [...line.slice(0, g), ask.rank, ...line.slice(g)];
          const ordered = full.every(
            (r, i) => !i || (ask.order === 'small' ? r > full[i - 1] : r < full[i - 1]),
          );
          expect(ordered, `gap ${g}`).toBe(g === right);
          expect(insertWhy(ask, g) === null).toBe(g === right);
        }
      }
  });

  it('level 12 reads a drop at each gap as that gap, and a drop far from the line as none', () => {
    for (const view of VIEWS) {
      const lineY = view.h - 90,
        { rest } = insertLayout(view.w, null),
        mids = gapMids(rest);
      expect(mids).toHaveLength(5);
      mids.forEach((x, g) => {
        for (const up of [0, 50, 100, 150])
          expect(insertGap(x, lineY - up, rest, lineY), `gap ${g} up ${up}`).toBe(g);
        expect(insertGap(x, view.h - 400, rest, lineY)).toBeNull();
      });
    }
  });

  it('level 12 opens a wide gap and never overlaps two friends', () => {
    for (const view of VIEWS) {
      const none = insertLayout(view.w, null);
      expect(none.rest).toHaveLength(4);
      none.rest.forEach((x, i) => {
        if (i) expect(x - none.rest[i - 1]).toBeGreaterThanOrEqual(TARGET.w);
      });
      for (let g = 0; g <= 4; g++) {
        const l = insertLayout(view.w, g);
        expect(l.xs).toHaveLength(4);
        expect(l.openW).toBeGreaterThanOrEqual(100);
        l.xs.forEach((x, i) => {
          if (i) expect(x - l.xs[i - 1], `gap ${g}`).toBeGreaterThanOrEqual(TARGET.w);
        });
        if (g > 0 && g < 4) expect(l.xs[g] - l.xs[g - 1]).toBeCloseTo(2 * l.openW, 5);
        else expect(l.xs[1] - l.xs[0]).toBeCloseTo(l.openW, 5);
      }
    }
  });

  it('level 12 explains a wrong gap truthfully, pointing toward the right one', () => {
    for (let seed = 1; seed <= 300; seed++)
      for (const ask of insertAsks(new Rng(seed))) {
        const line = insertLine(ask),
          right = insertGapFor(ask);
        for (let g = 0; g <= 4; g++) {
          const why = insertWhy(ask, g);
          if (g === right) {
            expect(why).toBeNull();
            continue;
          }
          expect(why).not.toBeNull();
          expect(why!.side).toBe(g < right ? 'after' : 'before');
          expect([g, g - 1]).toContain(why!.friend);
          expect(why!.friend).toBeGreaterThanOrEqual(0);
          expect(why!.friend).toBeLessThan(4);
          expect(why!.cmp).toBe(ask.rank > line[why!.friend] ? 'bigger' : 'smaller');
          // The friend named really is on the wrong side of the newcomer in the line's order.
          const comesFirst =
            ask.order === 'small' ? line[why!.friend] < ask.rank : line[why!.friend] > ask.rank;
          expect(comesFirst).toBe(why!.side === 'before' ? false : true);
        }
      }
  });

  it('level 15 shades are five distinct, evenly stepped, readable steps from darkest to lightest', () => {
    expect(SHADE_STEP).toBeGreaterThanOrEqual(0);
    for (let i = 1; i < SHADE_LIGHTNESS.length; i++)
      expect(SHADE_LIGHTNESS[i] - SHADE_LIGHTNESS[i - 1]).toBeCloseTo(
        SHADE_LIGHTNESS[1] - SHADE_LIGHTNESS[0],
        9,
      );
    for (const color of SHADE_COLORS) {
      const five = shades(color);
      expect(five).toHaveLength(5);
      expect(new Set(five.map((s) => s.fill)).size).toBe(5);
      five.forEach((s, i) => {
        expect(luminance(s.line), `${color} ${i} line darker`).toBeLessThan(luminance(s.fill));
        if (!i) return;
        const lo = luminance(five[i - 1].fill),
          hi = luminance(s.fill);
        expect(hi, `${color} ${i}`).toBeGreaterThan(lo);
        expect((hi + 0.05) / (lo + 0.05), `${color} ${i} contrast`).toBeGreaterThanOrEqual(CONTRAST_FLOOR);
      });
    }
  });

  it('fromHsl round-trips the primaries', () => {
    expect(fromHsl(0, 1, 0.5)).toBe(0xff0000);
    expect(fromHsl(120, 1, 0.5)).toBe(0x00ff00);
    expect(fromHsl(240, 1, 0.5)).toBe(0x0000ff);
    expect(fromHsl(0, 0, 1)).toBe(0xffffff);
  });
  describe('level 13 Hidden heights', () => {
    const perms = (n: number): number[][] =>
      n === 0
        ? [[]]
        : perms(n - 1).flatMap((p) =>
            Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]),
          );
    const ALL = [...perms(4), ...perms(5)];

    it('is planned as a hidden littlest-first level in the school ladder', () => {
      expect(sizePlan(13)).toBe(HIDDEN_HEIGHTS);
      expect(HIDDEN_HEIGHTS.mode).toBe('hidden');
      expect(HIDDEN_HEIGHTS.order).toBe('small');
      expect(sizeParade.describeLevel(13).length).toBeGreaterThan(0);
      expect(sizeParade.levels('school')).toEqual({
        min: 7,
        max: 21,
        order: [7, 8, 12, 13, 14, 15, 18, 19, 20, 21],
      });
      expect(new Set(HIDDEN_LINES)).toEqual(new Set([4, 5]));
      expect(new Set(BOOT_COLORS).size).toBeGreaterThanOrEqual(Math.max(...HIDDEN_LINES));
    });

    it('seeded starts are permutations that are never sorted and repeat per seed', () => {
      for (const n of HIDDEN_LINES)
        for (let seed = 1; seed <= 300; seed++) {
          const line = hiddenStart(new Rng(seed), n);
          expect([...line].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i));
          expect(isSorted(line)).toBe(false);
          expect(inversions(line)).toBeGreaterThanOrEqual(2);
          expect(hiddenStart(new Rng(seed), n)).toEqual(line);
        }
    });

    it('a pair test swaps only when the left friend is bigger, and only ever helps', () => {
      for (const line of ALL)
        for (let a = 0; a < line.length; a++)
          for (let b = 0; b < line.length; b++) {
            if (a === b) continue;
            const copy = [...line],
              { line: out, swapped } = pairTest(line, a, b);
            expect(line).toEqual(copy);
            const [l, r] = a < b ? [a, b] : [b, a];
            expect(swapped).toBe(line[l] > line[r]);
            if (swapped) {
              expect(out[l]).toBe(line[r]);
              expect(out[r]).toBe(line[l]);
              expect(inversions(out)).toBeLessThan(inversions(line));
            } else expect(out).toEqual(line);
            expect(inversions(out)).toBeLessThanOrEqual(inversions(line));
          }
    });

    it('isSorted matches zero inversions, and mixedPair points at a swap that mends exactly one', () => {
      for (const line of ALL) {
        expect(isSorted(line)).toBe(inversions(line) === 0);
        const i = mixedPair(line);
        if (isSorted(line)) {
          expect(i).toBeNull();
          continue;
        }
        expect(i).not.toBeNull();
        expect(line[i!]).toBeGreaterThan(line[i! + 1]);
        const t = pairTest(line, i!, i! + 1);
        expect(t.swapped).toBe(true);
        expect(inversions(t.line)).toBe(inversions(line) - 1);
      }
    });

    it('the ghost sweep always sorts within n(n-1)/2 tests, even after interference', () => {
      const run = (start: number[], s0: Sweep) => {
        let line = start,
          s = s0,
          tests = 0;
        for (;;) {
          const step = sweepNext(s);
          if (step === 'gate') return { line, tests };
          const t = pairTest(line, step[0], step[1]);
          line = t.line;
          tests++;
          s = sweepAfter(s, line.length, t.swapped);
          expect(tests).toBeLessThanOrEqual(50);
        }
      };
      for (const line of ALL) {
        const r = run(line, SWEEP_START);
        expect(isSorted(r.line)).toBe(true);
        expect(r.tests).toBeLessThanOrEqual((line.length * (line.length - 1)) / 2);
      }
      for (const n of HIDDEN_LINES)
        for (let seed = 1; seed <= 200; seed++) {
          const rng = new Rng(seed);
          let line = hiddenStart(rng, n);
          for (let k = rng.int(0, 6); k > 0; k--)
            line = pairTest(line, rng.int(0, n - 1), rng.int(0, n - 1)).line;
          expect(isSorted(run(line, SWEEP_START).line)).toBe(true);
        }
    });

    it("following the hint pair repeatedly sorts in exactly the line's inversions", () => {
      for (const start of ALL) {
        let line = start,
          tests = 0;
        for (let i = mixedPair(line); i !== null; i = mixedPair(line)) {
          line = pairTest(line, i, i + 1).line;
          tests++;
        }
        expect(isSorted(line)).toBe(true);
        expect(tests).toBe(inversions(start));
      }
    });
  });
  describe('level 14, the measuring ribbon', () => {
    const SEEDS = Array.from({ length: 300 }, (_, i) => i + 1);
    it('is planned as a ribbon level in the school ladder, between 13 and 15', () => {
      expect(sizePlan(14)).toBe(MEASURING_RIBBON);
      expect(sizeParade.levels('school').order).toEqual([7, 8, 12, 13, 14, 15, 18, 19, 20, 21]);
      expect(sizeParade.describeLevel(14)).toMatch(/ribbon/);
    });
    it('deals four pairs of two different friends whose true heights differ by at least 10 units, more than the snap', () => {
      for (const seed of SEEDS) {
        const pairs = ribbonPairs(new Rng(seed));
        expect(pairs).toHaveLength(RIBBON_PAIRS);
        for (const {
          friends: [a, b],
        } of pairs) {
          expect(a.animal).not.toBe(b.animal);
          expect(RIBBON_FRIENDS).toContain(a.animal);
          expect(Math.abs(a.height - b.height)).toBeGreaterThanOrEqual(10);
          expect(Math.abs(a.height - b.height)).toBeGreaterThan(RIBBON_SNAP);
          expect(a.foot).not.toBe(b.foot);
          expect(Math.min(a.foot, b.foot)).toBe(FOOT_BASE);
          // The ribbon reaches every head with room to spare, and starts below it.
          for (const f of [a, b]) {
            expect(f.height).toBeLessThan(RIBBON_MAX - RIBBON_SNAP);
            expect(f.height).toBeGreaterThan(RIBBON_MIN + RIBBON_SNAP);
          }
        }
      }
    });
    it('in exactly two pairs the friend standing higher is the shorter, and its head shows higher: the eye lies', () => {
      for (const seed of SEEDS) {
        const pairs = ribbonPairs(new Rng(seed));
        expect(pairs.filter((p) => p.tricky)).toHaveLength(2);
        for (const p of pairs) {
          const t = ribbonTaller(p),
            s = (1 - t) as 0 | 1,
            tall = p.friends[t],
            short = p.friends[s];
          expect(tall.height).toBeGreaterThan(short.height);
          if (p.tricky) {
            expect(short.foot).toBeGreaterThan(tall.foot);
            // The answer is by true height, not by the head that shows higher: here they disagree, clearly.
            expect(headTop(short) - headTop(tall)).toBeGreaterThanOrEqual(20);
          } else {
            expect(tall.foot).toBeGreaterThan(short.foot);
            expect(headTop(tall)).toBeGreaterThan(headTop(short));
          }
        }
      }
    });
    it('puts the taller friend on the bank and on the stump across seeds, so a side rule fails', () => {
      const sides = new Set<number>(),
        tricksBySide = new Set<string>();
      for (const seed of SEEDS)
        for (const p of ribbonPairs(new Rng(seed))) {
          sides.add(ribbonTaller(p));
          tricksBySide.add(`${ribbonTaller(p)}${p.tricky}`);
        }
      expect(sides.size).toBe(2);
      expect(tricksBySide.size).toBe(4);
      // Neither "always the higher head" nor "always the lower head" wins a round.
      for (const seed of SEEDS) {
        const pairs = ribbonPairs(new Rng(seed));
        const byTop = pairs.filter(
          (p) => (headTop(p.friends[0]) > headTop(p.friends[1]) ? 0 : 1) === ribbonTaller(p),
        ).length;
        expect(byTop).toBe(2);
      }
    });
    it('is deterministic by seed', () => {
      expect(ribbonPairs(new Rng(7))).toEqual(ribbonPairs(new Rng(7)));
    });
    it('snaps a ribbon within 12 units of the head and not beyond, and keeps a loose ribbon within its limits', () => {
      expect(ribbonPull(130 + RIBBON_SNAP, 130)).toEqual({ length: 130, snapped: true });
      expect(ribbonPull(130 - RIBBON_SNAP, 130)).toEqual({ length: 130, snapped: true });
      expect(ribbonPull(130 + RIBBON_SNAP + 1, 130)).toEqual({ length: 143, snapped: false });
      expect(ribbonPull(5, 130)).toEqual({ length: RIBBON_MIN, snapped: false });
      expect(ribbonPull(900, 130)).toEqual({ length: RIBBON_MAX, snapped: false });
    });
    it('keeps the friends, the lanes and the ribbon handle on screen and clear of each other and the pet', () => {
      for (const v of VIEWS) {
        const { xs, lanes } = ribbonLayout(v.w);
        expect(xs[0] - TARGET.w / 2).toBeGreaterThanOrEqual(150);
        expect(lanes[1] + 55).toBeLessThanOrEqual(v.w - 20);
        // A friend's tap target (130 wide here) never reaches its ribbon handle (110 wide), nor the other friend's.
        for (let i = 0; i < 2; i++) expect(lanes[i] - 55).toBeGreaterThan(xs[i] + 65);
        expect(xs[1] - 65).toBeGreaterThan(lanes[0] + 55);
        // A carried ribbon dropped at either lane is read as that lane; far from both, as neither.
        expect(ribbonLaneAt(lanes[0], lanes)).toBe(0);
        expect(ribbonLaneAt(lanes[1] - 100, lanes)).toBe(1);
        expect(ribbonLaneAt(xs[0] - 200, lanes)).toBeNull();
        // The tallest ribbon stands below the progress circles.
        expect(v.h - 90 - (FOOT_BASE + 76) - RIBBON_MAX - 60).toBeGreaterThan(160);
      }
    });
  });
});

describe('Size Parade level 18, Nose to tail', () => {
  const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7919 + 3);
  const VIEWS18 = [
    { w: 768, h: 1024, upright: true as const },
    { w: 1024, h: 768 },
    { w: 768, h: 1500, upright: true as const },
  ];

  it('keeps the margin between neighbouring lengths', () => {
    for (let i = 0; i + 1 < DINOS.length; i++)
      expect(DINOS[i].high * DINO_MARGIN).toBeLessThan(DINOS[i + 1].low);
  });

  it('is plan 18 with three cutouts a line', () => {
    expect(sizePlan(18)).toBe(NOSE_TO_TAIL);
    expect(NOSE_TO_TAIL.mode).toBe('dino');
    expect(NOSE_TO_TAIL.count).toBe(3);
  });

  it('deals two lines of three distinct cutouts covering all four, ordered by length', () => {
    for (const seed of SEEDS) {
      const [a, b] = dinoLines(new Rng(seed));
      for (const l of [a, b]) {
        expect(l).toHaveLength(3);
        expect(new Set(l).size).toBe(3);
        for (const d of l) expect(DINOS[d]).toBeDefined();
      }
      expect(new Set([...a, ...b]).size).toBe(4);
      const up = dinoOrder(a, 0).map((d) => DINOS[d].m);
      const down = dinoOrder(b, 1).map((d) => DINOS[d].m);
      expect(up).toEqual([...up].sort((x, y) => x - y));
      expect(down).toEqual([...down].sort((x, y) => y - x));
      expect([...dinoOrder(a, 0)].sort()).toEqual([...a].sort());
      expect([...dinoOrder(b, 1)].sort()).toEqual([...b].sort());
    }
  });

  it('is deterministic per seed', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      expect(dinoLines(new Rng(seed))).toEqual(dinoLines(new Rng(seed)));
      const lay = dinoLayout(VIEWS18[0]);
      const line = dinoLines(new Rng(seed))[0];
      expect(waitingNoses(new Rng(seed), line, lay)).toEqual(waitingNoses(new Rng(seed), line, lay));
    }
  });

  it('scatters waiting noses apart with misleading tails, and every cutout fits', () => {
    for (const view of VIEWS18) {
      const lay = dinoLayout(view);
      for (const seed of SEEDS) {
        const rng = new Rng(seed);
        const lines = dinoLines(rng);
        for (const line of lines) {
          const noses = waitingNoses(rng, line, lay);
          expect(noses).toHaveLength(3);
          expect(nosesApart(noses)).toBe(true);
          expect(tailsMisleading(line, noses, lay)).toBe(true);
          line.forEach((d, i) => {
            expect(noses[i]).toBeGreaterThanOrEqual(lay.post - 1e-9);
            expect(noses[i] + dinoLen(d, lay)).toBeLessThanOrEqual(lay.right + 1e-9);
          });
        }
      }
    }
  });

  it('draws to scale, and gives every cutout a big enough hit area', () => {
    for (const view of VIEWS18) {
      const lay = dinoLayout(view);
      expect(dinoLen(3, lay)).toBe(lay.span);
      expect(lay.post + lay.span).toBeLessThanOrEqual(lay.right);
      for (let d = 0; d < DINOS.length; d++) {
        expect(dinoLen(d, lay)).toBeCloseTo((DINOS[d].m / 26) * lay.span, 9);
        const h = dinoHit(dinoLen(d, lay), lay.band);
        expect(h.w).toBeGreaterThanOrEqual(140);
        expect(h.h).toBeGreaterThanOrEqual(100);
      }
      // Rows and lanes run down the view in order.
      expect([...lay.rows, ...lay.lanes]).toEqual([...lay.rows, ...lay.lanes].sort((x, y) => x - y));
    }
    // A tall phone keeps the definition's numbers (Pachycephalosaurus about 69 units).
    expect(dinoLen(0, dinoLayout({ w: 768, h: 1500, upright: true }))).toBeCloseTo(69.2, 0);
  });

  it("keeps the posts and noses out of the pet's bottom-left corner", () => {
    for (const v of VIEWS18) {
      const lay = dinoLayout(v),
        bottom = lay.lanes[2] + lay.band * 0.18;
      if (bottom > v.h - DINO_PET_CORNER.h) expect(lay.post).toBeGreaterThan(DINO_PET_CORNER.w);
      expect(lay.post + lay.span).toBeLessThanOrEqual(lay.right);
    }
  });

  it('drops into the glowing lane, else the nearest lane, else nowhere', () => {
    for (const view of VIEWS18) {
      const lay = dinoLayout(view);
      const x = lay.post + 100;
      for (let g = 0; g < 3; g++) {
        expect(laneDrop(x, lay.lanes[g], lay, g)).toBe(g);
        expect(laneDrop(x, lay.lanes[g] + lay.band / 2, lay, g)).toBe(g);
        for (let o = 0; o < 3; o++) {
          if (o === g) continue;
          expect(laneDrop(x, lay.lanes[o], lay, g)).toBe(o);
        }
      }
      // Away from the yard: left of the post band, past the right side, in the header or between waiting rows.
      expect(laneDrop(lay.post - lay.band - 1, lay.lanes[0], lay, 0)).toBeNull();
      expect(laneDrop(lay.right + 1, lay.lanes[0], lay, 0)).toBeNull();
      expect(laneDrop(x, lay.header - 20, lay, 0)).toBeNull();
      expect(laneDrop(x, (lay.rows[0] + lay.rows[1]) / 2, lay, 0)).toBeNull();
      expect(laneDrop(x, lay.lanes[2] + lay.band, lay, 0)).toBeNull();
    }
  });

  it('names longer for the shortest-first line and shorter for the other', () => {
    expect(dinoWrongWord(0)).toBe('longer');
    expect(dinoWrongWord(1)).toBe('shorter');
  });

  it('is in the school range only', () => {
    for (const band of ['lap', 'toddler', 'preschool', 'prek', 'school'] as const) {
      const r = rangeFor(LEVELS, band);
      const has = levelsInOrder(r).includes(18) && r.min <= 18 && 18 <= r.max;
      expect(has).toBe(band === 'school');
    }
  });

  it('lets a ghost finger line both lines up by always taking the next in order', () => {
    for (const seed of SEEDS) {
      const rng = new Rng(seed);
      const lines = dinoLines(rng);
      lines.forEach((line, lineNo) => {
        const waiting = [...line];
        const lane: number[] = [];
        for (let step = 0; step < line.length; step++) {
          const want = dinoOrder(line, lineNo)[step];
          expect(waiting).toContain(want);
          // The wanted cutout is shorter (line one) or longer (line two) than every other still waiting.
          for (const o of waiting)
            if (o !== want)
              expect(lineNo === 0 ? DINOS[want].m < DINOS[o].m : DINOS[want].m > DINOS[o].m).toBe(true);
          waiting.splice(waiting.indexOf(want), 1);
          lane.push(want);
        }
        expect(waiting).toHaveLength(0);
        const ms = lane.map((d) => DINOS[d].m);
        expect(ms).toEqual([...ms].sort((x, y) => (lineNo === 0 ? x - y : y - x)));
      });
    }
  });
});

describe('Size Parade level 19, Little claws to long necks', () => {
  const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7919 + 3);
  const VIEWS19 = [
    { w: 768, h: 1024, upright: true as const },
    { w: 1024, h: 768 },
    { w: 768, h: 1500, upright: true as const },
  ];
  const P2 = DINOS_2;

  it('keeps the margin between neighbouring lengths in pack two', () => {
    for (let i = 0; i + 1 < P2.length; i++) expect(P2[i].high * DINO_MARGIN).toBeLessThan(P2[i + 1].low);
  });

  it('uses pack two at 19 and pack one at 18', () => {
    expect(sizePlan(19)).toBe(LITTLE_TO_LONG);
    expect(LITTLE_TO_LONG.mode).toBe('dino');
    expect(dinoPackOf(sizePlan(19))).toBe(DINOS_2);
    expect(dinoPackOf(sizePlan(18))).toBe(DINOS);
  });

  it('scatters waiting noses at least 60 apart with misleading tails, and every cutout fits', () => {
    for (const view of VIEWS19) {
      const lay = dinoLayout(view);
      for (const seed of SEEDS) {
        const rng = new Rng(seed);
        for (const line of dinoLines(rng)) {
          const noses = waitingNoses(rng, line, lay, P2);
          expect(noses).toHaveLength(3);
          const sorted = [...noses].sort((a, b) => a - b);
          for (let i = 1; i < 3; i++) expect(sorted[i] - sorted[i - 1]).toBeGreaterThanOrEqual(60 - 1e-9);
          expect(tailsMisleading(line, noses, lay, P2)).toBe(true);
          // Tail tips are not in length order.
          const tips = line.map((d, i) => noses[i] + dinoLen(d, lay, P2));
          const byLen = line.map((_, i) => i).sort((a, b) => P2[line[a]].m - P2[line[b]].m);
          const byTip = line.map((_, i) => i).sort((a, b) => tips[a] - tips[b]);
          expect(byTip).not.toEqual(byLen);
          line.forEach((d, i) => {
            expect(noses[i]).toBeGreaterThanOrEqual(lay.post - 1e-9);
            expect(noses[i] + dinoLen(d, lay, P2)).toBeLessThanOrEqual(lay.right + 1e-9);
          });
        }
      }
    }
  });

  it('is deterministic per seed', () => {
    const lay = dinoLayout(VIEWS19[0]);
    for (const seed of SEEDS.slice(0, 20)) {
      const line = dinoLines(new Rng(seed))[0];
      expect(waitingNoses(new Rng(seed), line, lay, P2)).toEqual(waitingNoses(new Rng(seed), line, lay, P2));
    }
  });

  it('draws pack two to scale: Brachiosaurus fills the span, all fit, hit areas are big enough', () => {
    for (const view of VIEWS19) {
      const lay = dinoLayout(view);
      expect(dinoLen(3, lay, P2)).toBeCloseTo(lay.span, 9);
      for (let d = 0; d < P2.length; d++) {
        const len = dinoLen(d, lay, P2);
        expect(len).toBeCloseTo((P2[d].m / 22) * lay.span, 9);
        expect(lay.post + len).toBeLessThanOrEqual(lay.right + 1e-9);
        expect(lay.post + len).toBeLessThanOrEqual(view.w);
        const h = dinoHit(len, lay.band);
        expect(h.w).toBeGreaterThanOrEqual(140);
        expect(h.h).toBeGreaterThanOrEqual(100);
      }
    }
  });

  it('is in the school range only', () => {
    for (const band of ['lap', 'toddler', 'preschool', 'prek', 'school'] as const) {
      const r = rangeFor(LEVELS, band);
      const has = levelsInOrder(r).includes(19) && r.min <= 19 && 19 <= r.max;
      expect(has).toBe(band === 'school');
    }
  });

  it('lets a ghost finger line both lines up without touching a wrong cutout', () => {
    for (const seed of SEEDS) {
      const lines = dinoLines(new Rng(seed));
      lines.forEach((line, lineNo) => {
        const waiting = [...line];
        const lane: number[] = [];
        for (let step = 0; step < line.length; step++) {
          const want = dinoOrder(line, lineNo)[step];
          expect(waiting).toContain(want);
          for (const o of waiting)
            if (o !== want) expect(lineNo === 0 ? P2[want].m < P2[o].m : P2[want].m > P2[o].m).toBe(true);
          waiting.splice(waiting.indexOf(want), 1);
          lane.push(want);
        }
        const ms = lane.map((d) => P2[d].m);
        expect(ms).toEqual([...ms].sort((x, y) => (lineNo === 0 ? x - y : y - x)));
      });
    }
  });
});

describe('Size Parade level 20, A swan in the parade', () => {
  const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7919 + 3);
  const VIEWS20 = [
    { w: 768, h: 1024, upright: true as const },
    { w: 1024, h: 768 },
    { w: 768, h: 1500, upright: true as const },
  ];
  const P3 = DINOS_3;

  it('keeps the margin between neighbouring lengths in pack three', () => {
    for (let i = 0; i + 1 < P3.length; i++) expect(P3[i].high * DINO_MARGIN).toBeLessThan(P3[i + 1].low);
    for (const d of P3) expect(d.low <= d.m && d.m <= d.high).toBe(true);
  });

  it('uses pack three at 20 and keeps packs one and two at 18 and 19', () => {
    expect(sizePlan(20)).toBe(SWAN_PARADE);
    expect(SWAN_PARADE.mode).toBe('dino');
    expect(dinoPackOf(sizePlan(20))).toBe(DINOS_3);
    expect(dinoPackOf(sizePlan(19))).toBe(DINOS_2);
    expect(dinoPackOf(sizePlan(18))).toBe(DINOS);
    expect(P3.map((d) => d.id)).toEqual(['archaeopteryx', 'swan', 'deinonychus', 'iguanodon']);
  });

  it('ends with the swan line at 20 only', () => {
    expect(DINO_PACK_ENDS).toHaveLength(DINO_PACKS.length);
    expect(dinoEndLine(sizePlan(20))).toBe('sizedino.birdsSwan');
    expect(dinoEndLine(sizePlan(19))).toBe('sizedino.birds');
    expect(dinoEndLine(sizePlan(18))).toBe('sizedino.birds');
  });

  it('scatters waiting noses at least 60 apart with misleading tails, and every cutout fits', () => {
    for (const view of VIEWS20) {
      const lay = dinoLayout(view);
      for (const seed of SEEDS) {
        const rng = new Rng(seed);
        for (const line of dinoLines(rng)) {
          const noses = waitingNoses(rng, line, lay, P3);
          const sorted = [...noses].sort((a, b) => a - b);
          for (let i = 1; i < 3; i++) expect(sorted[i] - sorted[i - 1]).toBeGreaterThanOrEqual(60 - 1e-9);
          expect(tailsMisleading(line, noses, lay, P3)).toBe(true);
          const tips = line.map((d, i) => noses[i] + dinoLen(d, lay, P3));
          const byLen = line.map((_, i) => i).sort((a, b) => P3[line[a]].m - P3[line[b]].m);
          const byTip = line.map((_, i) => i).sort((a, b) => tips[a] - tips[b]);
          expect(byTip).not.toEqual(byLen);
          line.forEach((d, i) => {
            expect(noses[i]).toBeGreaterThanOrEqual(lay.post - 1e-9);
            expect(noses[i] + dinoLen(d, lay, P3)).toBeLessThanOrEqual(lay.right + 1e-9);
          });
        }
      }
    }
  });

  it('draws pack three to scale: Iguanodon fills the span, all fit, hit areas are big enough', () => {
    for (const view of VIEWS20) {
      const lay = dinoLayout(view);
      expect(dinoLen(3, lay, P3)).toBeCloseTo(lay.span, 9);
      for (let d = 0; d < P3.length; d++) {
        const len = dinoLen(d, lay, P3);
        expect(len).toBeCloseTo((P3[d].m / 10) * lay.span, 9);
        expect(lay.post + len).toBeLessThanOrEqual(view.w);
        const h = dinoHit(len, lay.band);
        expect(h.w).toBeGreaterThanOrEqual(140);
        expect(h.h).toBeGreaterThanOrEqual(100);
      }
    }
  });

  it('is in the school range only', () => {
    for (const band of ['lap', 'toddler', 'preschool', 'prek', 'school'] as const) {
      const r = rangeFor(LEVELS, band);
      const has = levelsInOrder(r).includes(20) && r.min <= 20 && 20 <= r.max;
      expect(has).toBe(band === 'school');
    }
  });

  it('lets a ghost finger line both lines up without touching a wrong cutout', () => {
    for (const seed of SEEDS) {
      dinoLines(new Rng(seed)).forEach((line, lineNo) => {
        const waiting = [...line];
        const lane: number[] = [];
        for (let step = 0; step < line.length; step++) {
          const want = dinoOrder(line, lineNo)[step];
          for (const o of waiting)
            if (o !== want) expect(lineNo === 0 ? P3[want].m < P3[o].m : P3[want].m > P3[o].m).toBe(true);
          waiting.splice(waiting.indexOf(want), 1);
          lane.push(want);
        }
        const ms = lane.map((d) => P3[d].m);
        expect(ms).toEqual([...ms].sort((x, y) => (lineNo === 0 ? x - y : y - x)));
      });
    }
  });
});

describe('Size Parade level 21, All in one yard', () => {
  const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7919 + 3);
  const VIEWS21 = [
    { w: 768, h: 1024, upright: true as const },
    { w: 1024, h: 768 },
    { w: 768, h: 1500, upright: true as const },
    // A 390×844 phone, as the shell scales it.
    { w: 768, h: Math.round((844 / 390) * 768), upright: true as const },
  ];
  const sameSet = (a: readonly unknown[], b: readonly unknown[]) =>
    a.length === b.length && a.every((x) => b.includes(x as never));

  it('is planned at 21 as a mixed dinosaur level, described, after 20 in school only', () => {
    expect(sizePlan(21)).toBe(ALL_IN_ONE_YARD);
    expect(ALL_IN_ONE_YARD.mode).toBe('dino');
    expect(ALL_IN_ONE_YARD.dinoMix).toBe(true);
    expect(sizeParade.describeLevel(21)).toMatch(/both sets/);
    expect(dinoEndLine(sizePlan(21))).toBe('sizedino.birds');
    for (const band of ['lap', 'toddler', 'preschool', 'prek', 'school'] as const) {
      const r = rangeFor(LEVELS, band);
      const has = levelsInOrder(r).includes(21) && r.min <= 21 && 21 <= r.max;
      expect(has).toBe(band === 'school');
    }
    const order = levelsInOrder(rangeFor(LEVELS, 'school'));
    expect(order.indexOf(21)).toBe(order.indexOf(20) + 1);
  });

  it('mixes the same entries as packs one and two, every figure inside its sources, and keeps their margins', () => {
    expect(MIX_DINOS).toHaveLength(8);
    for (const d of [...DINOS, ...DINOS_2]) expect(MIX_DINOS).toContain(d);
    for (const d of MIX_DINOS) expect(d.low <= d.m && d.m <= d.high).toBe(true);
    for (const p of [DINOS, DINOS_2])
      for (let i = 0; i + 1 < p.length; i++) expect(p[i].high * DINO_MARGIN).toBeLessThan(p[i + 1].low);
    expect(MIX_SPAN_M).toBe(26);
  });

  it('deals only fours where every pair fits, from both packs, never a whole pack', () => {
    for (const deal of MIX_DEALS) {
      expect(deal).toHaveLength(4);
      for (let i = 0; i < 4; i++)
        for (let j = i + 1; j < 4; j++) expect(dinoPairFits(deal[i], deal[j])).toBe(true);
      expect(deal.some((d) => DINOS.includes(d))).toBe(true);
      expect(deal.some((d) => DINOS_2.includes(d))).toBe(true);
      expect(sameSet(deal, DINOS)).toBe(false);
      expect(sameSet(deal, DINOS_2)).toBe(false);
      // Shortest first, and strictly, so index order is length order.
      for (let i = 0; i + 1 < 4; i++) expect(deal[i].m).toBeLessThan(deal[i + 1].m);
    }
    // The pairs the definition names never meet.
    const never = [
      ['stegosaurus', 'triceratops'],
      ['tyrannosaurus', 'edmontosaurus'],
      ['brachiosaurus', 'diplodocus'],
    ];
    for (const [a, b] of never)
      expect(MIX_DEALS.some((d) => d.some((x) => x.id === a) && d.some((x) => x.id === b))).toBe(false);
  });

  it('keeps the pool above its floor: at least 12 deals, every animal in at least 3', () => {
    expect(MIX_DEALS.length).toBeGreaterThanOrEqual(12);
    for (const d of MIX_DINOS)
      expect(MIX_DEALS.filter((deal) => deal.includes(d)).length).toBeGreaterThanOrEqual(3);
  });

  it('draws every animal the same length in every deal, Diplodocus filling the span', () => {
    const plan = ALL_IN_ONE_YARD;
    for (const view of VIEWS21) {
      const lay = dinoLayout(view);
      const lenOf = new Map<string, number>();
      for (const deal of MIX_DEALS) {
        expect(dinoSpanM(plan, deal)).toBe(26);
        deal.forEach((d, i) => {
          const len = dinoLen(i, lay, deal, dinoSpanM(plan, deal));
          if (lenOf.has(d.id)) expect(len).toBeCloseTo(lenOf.get(d.id)!, 9);
          else lenOf.set(d.id, len);
          expect(lay.post + len).toBeLessThanOrEqual(lay.right + 1e-9);
          expect(lay.post + len).toBeLessThanOrEqual(view.w);
          const h = dinoHit(len, lay.band);
          expect(h.w).toBeGreaterThanOrEqual(140);
          expect(h.h).toBeGreaterThanOrEqual(100);
        });
      }
      expect(lenOf.get('diplodocus')).toBeCloseTo(lay.span, 9);
    }
    // Levels 18–20 keep their own pack's span.
    expect(dinoSpanM(NOSE_TO_TAIL, DINOS)).toBe(26);
    expect(dinoSpanM(LITTLE_TO_LONG, DINOS_2)).toBe(22);
    expect(dinoSpanM(SWAN_PARADE, DINOS_3)).toBe(10);
  });

  it('scatters every dealt line with noses 60 apart and misleading tails, inside the yard', () => {
    for (const view of VIEWS21) {
      const lay = dinoLayout(view);
      for (const seed of SEEDS) {
        const rng = new Rng(seed);
        const deal = rng.pick(MIX_DEALS);
        for (const line of dinoLines(rng)) {
          const noses = waitingNoses(rng, line, lay, deal, MIX_SPAN_M);
          expect(nosesApart(noses)).toBe(true);
          expect(tailsMisleading(line, noses, lay, deal, MIX_SPAN_M)).toBe(true);
          const tips = line.map((d, i) => noses[i] + dinoLen(d, lay, deal, MIX_SPAN_M));
          const byLen = line.map((_, i) => i).sort((a, b) => deal[line[a]].m - deal[line[b]].m);
          const byTip = line.map((_, i) => i).sort((a, b) => tips[a] - tips[b]);
          expect(byTip).not.toEqual(byLen);
          line.forEach((d, i) => {
            expect(noses[i]).toBeGreaterThanOrEqual(lay.post - 1e-9);
            expect(noses[i] + dinoLen(d, lay, deal, MIX_SPAN_M)).toBeLessThanOrEqual(lay.right + 1e-9);
          });
        }
      }
    }
  });

  it('lets a ghost finger line both lines up without touching a wrong cutout, for every deal', () => {
    for (const deal of MIX_DEALS)
      for (const seed of SEEDS.slice(0, 8))
        dinoLines(new Rng(seed)).forEach((line, lineNo) => {
          const waiting = [...line];
          for (let step = 0; step < line.length; step++) {
            const want = dinoOrder(line, lineNo)[step];
            for (const o of waiting)
              if (o !== want)
                expect(lineNo === 0 ? deal[want].m < deal[o].m : deal[want].m > deal[o].m).toBe(true);
            waiting.splice(waiting.indexOf(want), 1);
          }
        });
  });
});
