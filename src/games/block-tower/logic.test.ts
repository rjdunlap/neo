import { blockTower } from './index';
import type { Container, Graphics } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import {
  makeReachRounds,
  reachX,
  reachDrop,
  STAND_PAIRS,
  standVariant,
  makeStandRounds,
  StandObservation,
  compare,
  finish,
  makeRounds,
  makeStand,
  middleFrom,
  nextReach,
  PLANS,
  planFor,
  LEVELS,
  MEND_TASKS,
  mendTask,
  mendBase,
  mendStart,
  mendDomain,
  mendSlot,
  mendRepairs,
  mendHint,
  makeMendRounds,
  MendTrial,
  nextMend,
  WEIGHT_TASKS,
  weightTask,
  weightDomain,
  weightSlot,
  weightFinal,
  weightStands,
  weightSlots,
  weightHint,
  bestReach,
  makeWeightRounds,
  WeightTrial,
  nextWeight,
  SPARE_TASKS,
  spareTask,
  makeSpareRounds,
  spareFinal,
  spareOutcome,
  spareStands,
  spareChoices,
  spareHint,
  SpareTrial,
  REACH,
  reached,
  reachSlot,
  SLOTS,
  stackMove,
  standingTower,
  targetFor,
  topples,
  W,
} from './logic';

describe('Block Tower', () => {
  it('preserves saved sticker drawings for seeds 0–99 before puzzle RNG changes', () => {
    const fingerprint = (node: Container): unknown => ({
      x: node.x,
      y: node.y,
      scale: [node.scale.x, node.scale.y],
      drawing:
        'context' in node
          ? (node as Graphics).context.instructions.map((i) => {
              if (i.action === 'texture') throw new Error('Tower stickers stay code-drawn');
              return {
                action: i.action,
                path: i.data.path.instructions,
                style: {
                  color: i.data.style.color,
                  width: 'width' in i.data.style ? i.data.style.width : undefined,
                },
              };
            })
          : [],
      children: node.children.map(fingerprint),
    });
    expect(
      Array.from({ length: 100 }, (_, seed) => {
        const art = blockTower.sticker(seed);
        const result = JSON.stringify(fingerprint(art));
        art.destroy({ children: true });
        return [...result].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
      }),
    ).toMatchSnapshot();
  });

  it('keeps a block up only while the middle of it and everything above is over the block below', () => {
    expect(topples([0, 0, 0], null)).toBe(-1);
    // The top block hangs half off: its middle is on the edge, so it falls.
    expect(topples([0, W / 2], null)).toBe(1);
    expect(topples([0, W / 2 - 1], null)).toBe(-1);
    // The top two together reach too far past the bottom block, though each sits on the one below.
    expect(topples([0, 3, 6], null)).toBe(1);
    expect(middleFrom([0, 3, 6], 1)).toBe(4.5);
    // On a table: the whole stack's middle must be on the table side of its edge.
    expect(topples([-1], 0)).toBe(-1);
    expect(topples([0], 0)).toBe(0);
    expect(topples([-3, 0], 0)).toBe(-1);
    expect(topples([-1, 2], 0)).toBe(0);
  });

  it('asks for heights that are fair to build and compare', () => {
    for (const plan of PLANS)
      for (let seed = 1; seed <= 200; seed++) {
        const rounds = makeRounds(plan, new Rng(seed));
        expect(rounds).toHaveLength(plan.rounds);
        for (const r of rounds) {
          if (plan.mode === 'flag') expect(r.target >= 3 && r.target <= 6).toBe(true);
          if (plan.mode === 'friend') expect(r.friend).toBeDefined();
          if (plan.mode === 'match') {
            expect(r.target).toBe(targetFor(r.bear!, r.ask!));
            expect(r.target).toBeGreaterThanOrEqual(2);
            expect(r.target).toBeLessThanOrEqual(7);
          }
        }
        if (plan.mode === 'match') expect(new Set(rounds.map((r) => r.ask)).size).toBe(3);
        if (plan.mode === 'flag' || plan.mode === 'match')
          rounds
            .slice(1)
            .forEach((r, i) => expect(r.bear ?? r.target).not.toBe(rounds[i].bear ?? rounds[i].target));
      }
    expect([compare(3, 4), compare(4, 4), compare(5, 4)]).toEqual(['short', 'right', 'tall']);
  });

  it('uses a bounded height deck even when random draws always pick the same card', () => {
    const rng = new Rng(1);
    let draws = 0;
    rng.next = () => {
      draws++;
      return 0;
    };
    for (const mode of ['flag', 'match'] as const) {
      draws = 0;
      const rounds = makeRounds({ mode, name: '', rounds: 12 }, rng);
      const heights = rounds.map((r) => r.bear ?? r.target);
      for (let i = 0; i < heights.length; i += 4) expect(new Set(heights.slice(i, i + 4)).size).toBe(4);
      heights.slice(1).forEach((h, i) => expect(h).not.toBe(heights[i]));
      expect(draws).toBe(14); // friends (3), relations (2), three four-card decks (9)
    }
  });

  it('covers every reference height with distinct three-task decks and all comparison relations', () => {
    for (const level of [3, 4]) {
      const seen = new Set<number>();
      for (let seed = 0; seed < 200; seed++) {
        const rounds = makeRounds(PLANS[level - 1], new Rng(seed));
        expect(rounds).toEqual(makeRounds(PLANS[level - 1], new Rng(seed)));
        const heights = rounds.map((r) => r.bear ?? r.target);
        expect(new Set(heights).size).toBe(3);
        heights.forEach((h) => {
          expect([3, 4, 5, 6]).toContain(h);
          seen.add(h);
        });
        if (level === 4) expect(rounds.map((r) => r.ask).sort()).toEqual(['same', 'shorter', 'taller']);
      }
      expect([...seen].sort()).toEqual([3, 4, 5, 6]);
    }
  });

  it('shows two leaning towers where exactly one stands', () => {
    for (const subtle of [false, true])
      for (let seed = 1; seed <= 300; seed++) {
        const r = makeStand(new Rng(seed), subtle);
        expect(r.towers).toHaveLength(2);
        r.towers.forEach((t, i) => {
          expect(t).toHaveLength(3);
          expect(topples(t, null) === -1).toBe(i === r.stands);
          // Both lean the same way, so straightness doesn't give it away.
          expect(Math.sign(t[2])).toBe(Math.sign(r.towers[0][2]));
          expect(t[2]).not.toBe(0);
          if (subtle) expect(Math.abs(Math.abs(t[2]) - Math.abs(r.towers[1 - i][2]))).toBeLessThanOrEqual(1);
        });
      }
  });

  it('proves every authored variant and its unsupported group witness', () => {
    let sides = 0,
      left = 0;
    for (const pair of STAND_PAIRS)
      for (const direction of [-1, 1])
        for (const side of [0, 1]) {
          const r = standVariant(pair, direction, side);
          sides += side;
          left += direction === -1 ? 1 : 0;
          expect(standingTower(r)).toBe(side);
          const down = r.towers[1 - side];
          expect(topples(down, null)).toBe(pair.fall);
          expect(Math.abs(middleFrom(down, pair.fall) - down[pair.fall - 1])).toBeGreaterThanOrEqual(W / 2);
          expect(r.towers.every((t) => Math.sign(t[2]) === direction)).toBe(true);
          if (pair.id.startsWith('M')) expect(r.towers[0][2]).toBe(r.towers[1][2]);
        }
    expect([sides, left]).toEqual([14, 14]);
    expect(topples(STAND_PAIRS[5].down, null)).toBe(2);
    expect(middleFrom(STAND_PAIRS[6].down, 1)).toBe(W / 2);
  });

  it('deals bounded, reproducible band-appropriate pairs and independent balanced presentation', () => {
    for (const school of [false, true])
      for (let seed = 0; seed < 300; seed++) {
        const rounds = makeStandRounds(new Rng(seed), school);
        expect(rounds).toEqual(makeStandRounds(new Rng(seed), school));
        expect(new Set(rounds.map((r) => r.id)).size).toBe(3);
        expect(rounds.slice(0, 2).every((r) => r.id.startsWith('C'))).toBe(true);
        expect(rounds[2].id.startsWith(school ? 'M' : 'C')).toBe(true);
        for (const values of [rounds.map((r) => r.stands), rounds.map((r) => r.direction)])
          expect(new Set(values).size).toBe(2);
        expect(rounds.every((r) => r.color >= 0 && r.color <= 6)).toBe(true);
      }
    const rng = new Rng(1);
    let draws = 0;
    rng.next = () => {
      draws++;
      return 0;
    };
    expect(makeStandRounds(rng, true)).toHaveLength(3);
    expect(draws).toBe(12);
  });

  it('keeps replay frozen, records only completed observations and completes once', () => {
    const rng = new Rng(81),
      rounds = makeStandRounds(rng, true),
      after = rng.clone();
    const state = new StandObservation();
    expect(state.continue()).toBe(false);
    for (const pair of rounds) {
      const frozen = JSON.stringify(pair);
      expect(state.release(1 - pair.stands)).toBe(true);
      expect(state.release(pair.stands)).toBe(false);
      expect(state.continue()).toBe(false);
      state.settle();
      for (let repeat = 0; repeat < 5; repeat++) {
        const guess = state.guess;
        expect(state.replay()).toBe(true);
        expect(state.replay()).toBe(false);
        expect(state.continue()).toBe(false);
        state.settle();
        expect(state.guess).toBe(guess);
        expect(JSON.stringify(pair)).toBe(frozen);
      }
      expect(state.continue()).toBe(true);
      expect(state.continue()).toBe(false);
    }
    expect(state.observed).toBe(3);
    expect(state.phase).toBe('complete');
    expect(state.replay()).toBe(false);
    expect(state.release(0)).toBe(false);
    expect(rng.next()).toBe(after.next());
  });

  it('deals both frozen side orders with unchanged task budgets and targets', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 100; seed++) {
      const rounds = makeReachRounds(new Rng(seed));
      expect(rounds).toEqual(makeReachRounds(new Rng(seed)));
      expect(rounds.map(({ blocks, star }) => ({ blocks, star }))).toEqual(REACH);
      expect(rounds.map((r) => r.direction).sort()).toEqual([-1, 1]);
      expect(Object.isFrozen(rounds) && rounds.every(Object.isFrozen)).toBe(true);
      seen.add(rounds.map((r) => r.direction).join(','));
    }
    expect(seen.size).toBe(2);
  });

  it('reflects the entire offered drop domain before half-slot rounding and clamping', () => {
    for (const direction of [1, -1] as const) {
      for (let u = -16; u <= 12.875; u += 0.125) {
        const screen = reachX(u, 500, 104, direction);
        expect(reachDrop(screen, 500, 104, direction)).toBe(u > 12.8 ? null : reachSlot(u));
      }
      expect(reachDrop(reachX(-16.125, 500, 104, direction), 500, 104, direction)).toBeNull();
      expect(reachDrop(reachX(-2.5, 500, 104, direction), 500, 104, direction)).toBe(-2);
      expect(topples([0], 0, direction)).toBe(0);
      expect(topples([-direction], 0, direction)).toBe(-1);
      expect(topples([0, 4 * direction], null, direction)).toBe(1);
      expect(
        topples(
          [-2, 0, 1].map((x) => x * direction),
          0,
          direction,
        ),
      ).toBe(-1);
    }
  });

  it('preserves mirror failure indices, reach, solver and reachable help for every offered prefix', () => {
    for (const round of REACH) {
      const visit = (xs: number[]) => {
        const fall = topples(xs, 0);
        expect(
          topples(
            xs.map((x) => -x),
            0,
            -1,
          ),
        ).toBe(fall);
        const way = finish(xs, round);
        // The game stores canonical middles on either side, bottom first.
        const leftPhysical = xs.map((x) => -x);
        const leftCanonical = leftPhysical.map((x) => -x);
        expect(finish(leftCanonical, round)).toEqual(way);
        expect(nextReach(leftCanonical, round)).toBe(way?.[0]);
        if (fall !== -1) expect(way).toBeNull();
        else if (reached(xs, round.star)) expect(way).toEqual([]);
        if (way) {
          const prefix = [...xs];
          for (const x of way) {
            expect(SLOTS).toContain(x);
            prefix.push(x);
            expect(topples(prefix, 0)).toBe(-1);
            expect(
              topples(
                prefix.map((x) => -x),
                0,
                -1,
              ),
            ).toBe(-1);
            for (const direction of [1, -1] as const) {
              expect(reachDrop(reachX(x, 500, 104, direction), 500, 104, direction)).toBe(x);
            }
          }
          expect(reached(prefix, round.star)).toBe(true);
          expect(prefix.some((x) => -x - W / 2 <= -round.star)).toBe(true);
        } else if (fall === -1) {
          const recovery = [...xs];
          while (!finish(recovery, round) && recovery.length) recovery.pop();
          expect(finish(recovery, round)).not.toBeNull();
        }
        if (xs.length < round.blocks) for (const x of SLOTS) visit([...xs, x]);
      };
      visit([]);
    }
    expect(finish([-2, 1], REACH[1])).toEqual([]); // Early success remains accepted.
  });

  it('snaps every offered drop to the solver domain, including the formerly extra right slots', () => {
    expect(SLOTS).toEqual(Array.from({ length: 21 }, (_, i) => i - 12));
    for (const slot of SLOTS) expect(reachSlot(slot)).toBe(slot);
    for (let x = -16; x <= 12.8; x += 0.125) expect(SLOTS).toContain(reachSlot(x));
    expect(reachSlot(9)).toBe(8);
    expect(reachSlot(10)).toBe(8);
    expect(reachSlot(-16)).toBe(-12);
    expect(reachSlot(-2.2)).toBe(-2);
    for (const round of REACH)
      for (const x of SLOTS) {
        const way = finish([x], round);
        if (!way) continue;
        const prefix = [x];
        for (const next of way) {
          expect(reachSlot(next)).toBe(next);
          prefix.push(next);
          expect(topples(prefix, 0)).toBe(-1);
        }
        expect(reached(prefix, round.star)).toBe(true);
      }
  });

  it('can always reach the star, but not with fewer blocks than the round needs', () => {
    for (const round of REACH) {
      const way = finish([], round);
      expect(way).not.toBeNull();
      expect(topples(way!, 0)).toBe(-1);
      expect(reached(way!, round.star)).toBe(true);
      expect(way!.length).toBeLessThanOrEqual(round.blocks);
      // One block alone never touches the star, and a straight stack at the edge doesn't either.
      for (const x of SLOTS) if (topples([x], 0) === -1) expect(reached([x], round.star)).toBe(false);
    }
    // A hint can finish from a good start, and says when the top block has to come off.
    expect(finish([-3], REACH[0])).not.toBeNull();
    expect(finish([3], REACH[0])).toBeNull();
  });

  it('the ghost finger stacks to the target and rings once, on the flag and compare levels, without ever being short or tall', () => {
    for (const plan of PLANS.filter((p) => p.mode === 'flag' || p.mode === 'match')) {
      for (let seed = 1; seed <= 50; seed++) {
        for (const round of makeRounds(plan, new Rng(seed))) {
          let have = 0;
          let moves = 0;
          for (
            let move = stackMove(have, round.target);
            move !== 'ring';
            move = stackMove(have, round.target)
          ) {
            expect(move).toBe('add');
            have++;
            moves++;
          }
          expect(moves).toBe(round.target);
          expect(compare(have, round.target)).toBe('right');
          // A tower that is already tall gives a block back; it never rings.
          expect(stackMove(round.target + 1, round.target)).toBe('take');
        }
      }
    }
  });

  it('the ghost finger picks the one tower that stands, both in the plain and the subtle rounds', () => {
    for (const subtle of [false, true])
      for (let seed = 1; seed <= 300; seed++) {
        const r = makeStand(new Rng(seed), subtle);
        expect(standingTower(r)).toBe(r.stands);
      }
  });

  it('the ghost finger reaches the star one block at a time, standing at every step', () => {
    for (const round of REACH) {
      const placed: number[] = [];
      for (
        let next = nextReach(placed, round);
        next !== undefined && !reached(placed, round.star);
        next = nextReach(placed, round)
      ) {
        expect(SLOTS).toContain(next);
        placed.push(next);
        expect(topples(placed, 0)).toBe(-1);
        expect(placed.length).toBeLessThanOrEqual(round.blocks);
      }
      expect(reached(placed, round.star)).toBe(true);
    }
  });
});

describe('Block Tower level 7, Mend the leaning tower', () => {
  const both = [1, -1] as const;

  it('is level 7, after prediction and before the open build in school play order', () => {
    expect(planFor(7).mode).toBe('mend');
    expect(planFor(7).rounds).toBe(2);
    expect(LEVELS.school!.order!.slice(0, 3)).toEqual([5, 7, 6]);
    for (const band of ['lap', 'toddler', 'preschool', 'prek'] as const)
      expect(LEVELS[band]!.max).toBeLessThan(7);
  });

  it.each(MEND_TASKS.map((t) => [t.id, t] as const))('task %s is a fair repair', (_, task) => {
    const t = mendTask(task, 1);
    const base = mendBase(t);
    const repairs = mendRepairs(t);
    const domain = mendDomain(t);
    expect(topples(t.tower, null), 'the dealt tower falls from block 1').toBe(1);
    expect(topples(base, null), 'the base alone stands').toBe(-1);
    expect(repairs.length).toBeGreaterThanOrEqual(2);
    expect(repairs).not.toContain(mendStart(t));
    // Failing slots on both sides: pushing all the way back is not a strategy.
    expect(domain.some((x) => x < repairs[0])).toBe(true);
    expect(domain.some((x) => x > repairs[repairs.length - 1])).toBe(true);
    // Too far back loses the top block, too far out loses the upper pair.
    expect(topples([...base, repairs[0] - 1], null)).toBe(base.length);
    expect(topples([...base, repairs[repairs.length - 1] + 1], null)).toBe(1);
    // The window is contiguous, and every domain slot rests on the block below.
    expect(repairs).toEqual(domain.filter((x) => x >= repairs[0] && x <= repairs[repairs.length - 1]));
    for (const x of domain) expect(Math.abs(x - base[base.length - 1])).toBeLessThan(W);
    expect(repairs).toContain(mendHint(t));
    expect(domain).toContain(mendHint(t));
  });

  it('matches the authored hint slots', () => {
    expect(MEND_TASKS.map((t) => mendHint(mendTask(t, 1)))).toEqual([2, 2, 2, 3, 3, 2]);
  });

  it('mirrors every slot and the hint', () => {
    for (const task of MEND_TASKS) {
      const right = mendTask(task, 1);
      const left = mendTask(task, -1);
      expect(mendHint(left)).toBe(-mendHint(right) || 0);
      expect(mendRepairs(left)).toEqual(
        mendRepairs(right)
          .map((x) => -x || 0)
          .reverse(),
      );
      for (const x of mendDomain(right))
        expect(topples([...mendBase(left), -x], null)).toBe(topples([...mendBase(right), x], null));
    }
  });

  it('snaps drops into the domain', () => {
    const t = mendTask(MEND_TASKS[0], 1);
    expect([-20, -4.4, 2.4, 2.6, 30].map((x) => mendSlot(t, x))).toEqual([-4, -4, 2, 3, 10]);
  });

  it('deals one three-block then one four-block task, one each way, over 200 seeds', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const rounds = makeMendRounds(new Rng(seed));
      expect(rounds).toEqual(makeMendRounds(new Rng(seed)));
      expect(rounds.map((r) => r.tower.length)).toEqual([3, 4]);
      expect(rounds.map((r) => r.direction).sort()).toEqual([-1, 1]);
      expect(Object.isFrozen(rounds) && Object.isFrozen(rounds[0])).toBe(true);
      for (const r of rounds) seen.add(r.id);
    }
    expect([...seen].sort()).toEqual(MEND_TASKS.map((t) => t.id).sort());
  });

  it('lets go only after a move, undoes move by move, and never counts a let go at the dealt slot', () => {
    const trial = new MendTrial(mendTask(MEND_TASKS[0], -1));
    expect(trial.letGo()).toBe(false);
    expect(trial.phase).toBe('held');
    expect(trial.failed).toBe(0);
    expect(trial.move(trial.start)).toBe(false);
    expect(trial.move(99)).toBe(false);
    expect(trial.moves).toEqual([]);
    expect(trial.move(-1)).toBe(true);
    expect(trial.move(-9)).toBe(true);
    expect(trial.canUndo).toBe(true);
    expect(trial.undo()).toBe(true);
    expect(trial.top).toBe(-1);
    expect(trial.undo()).toBe(true);
    expect(trial.top).toBe(trial.start);
    expect(trial.canUndo).toBe(false);
    // Away and back: still at the dealt slot, so nothing is released.
    trial.move(-2);
    trial.move(trial.start);
    expect(trial.canUndo).toBe(false);
    expect(trial.letGo()).toBe(false);
  });

  it('counts a tumble once, not on Watch again, keeps her slot on Try again, and is due a hint after two', () => {
    const t = mendTask(MEND_TASKS[3], 1);
    const trial = new MendTrial(t);
    trial.move(12);
    expect(trial.letGo()).toBe(true);
    expect(trial.move(3)).toBe(false);
    trial.settle();
    expect([trial.phase, trial.failed]).toEqual(['result', 1]);
    expect(trial.watchAgain()).toBe(true);
    trial.settle();
    expect([trial.phase, trial.failed, trial.top]).toEqual(['result', 1, 12]);
    expect(trial.hintDue).toBe(false);
    expect(trial.tryAgain()).toBe(true);
    expect([trial.phase, trial.top]).toEqual(['held', 12]);
    trial.move(-2);
    trial.letGo();
    trial.settle();
    expect(trial.failed).toBe(2);
    expect(trial.hintDue).toBe(true);
    trial.tryAgain();
    trial.move(mendHint(t));
    trial.letGo();
    trial.settle();
    expect([trial.phase, trial.failed]).toEqual(['stood', 2]);
  });

  it("the ghost finger's plan stands for every task both ways", () => {
    for (const task of MEND_TASKS)
      for (const d of both) {
        const trial = new MendTrial(mendTask(task, d));
        expect(trial.move(nextMend(trial.task))).toBe(true);
        expect(trial.letGo()).toBe(true);
        expect(trial.stands).toBe(true);
      }
  });
});

describe('Block Tower level 8, A block behind helps', () => {
  const both = [1, -1] as const;
  // The definition's table (canonical, reaching right): standing slots, the hint, and the block each failing slot falls from.
  const TABLE = {
    W4: {
      stand: [-4, -3, -2],
      hint: -3,
      falls: { '-8': 1, '-7': 1, '-6': 1, '-5': 1 } as Record<string, number>,
    },
    W3: {
      stand: [-3, -2],
      hint: -2,
      falls: { '-7': 1, '-6': 1, '-5': 2, '-4': 2 } as Record<string, number>,
    },
  };

  it('keeps level 8 at two rounds, after the open school build, with no other band listing it', () => {
    expect(planFor(8).mode).toBe('counterweight');
    expect(planFor(8).rounds).toBe(2);
    expect(LEVELS.school!.order!.slice(0, 4)).toEqual([5, 7, 6, 8]);
    for (const band of ['lap', 'toddler', 'preschool', 'prek'] as const)
      expect(LEVELS[band]!.max).toBeLessThan(8);
    expect(blockTower.describeLevel(8)).toMatch(/^A block behind helps/);
  });

  it('finds how far equal blocks reach by final-arrangement search: 3, 5, 6 and 7 eighths', () => {
    expect([1, 2, 3, 4].map((n) => bestReach(n))).toEqual([3, 5, 6, 7]);
    expect(bestReach(3, 1000)).toBeNull();
  });

  it.each(WEIGHT_TASKS.map((t) => [t.id, t] as const))(
    'task %s, both ways, matches the definition',
    (id, task) => {
      const want = TABLE[id as keyof typeof TABLE];
      for (const d of both) {
        const t = weightTask(task, d);
        // The held blocks fall alone, from the table, and already touch the star.
        expect(topples(t.held, 0, d)).toBe(0);
        expect(reached(task.held, task.star)).toBe(true);
        const stand = weightSlots(t);
        expect(stand).toEqual(want.stand.map((x) => x * d).sort((a, b) => a - b));
        expect(stand.length).toBeGreaterThanOrEqual(2);
        // Every standing slot is behind the edge; nothing at or past it stands, and that side tips off the table.
        for (const x of weightDomain(t)) {
          const u = x * d;
          if (u >= -1) {
            expect(weightStands(t, x)).toBe(false);
            expect(topples(weightFinal(t, x), 0, d), `${id} ${d} at ${x}`).toBe(0);
          }
          if (stand.includes(x)) expect(u).toBeLessThanOrEqual(-2);
          if (u < want.stand[0]) expect(topples(weightFinal(t, x), 0, d)).toBe(want.falls[String(u)]);
        }
        // Failing slots on both sides of the window.
        expect(weightDomain(t).some((x) => x * d < want.stand[0])).toBe(true);
        expect(weightDomain(t).some((x) => x * d > want.stand[want.stand.length - 1])).toBe(true);
        expect(weightHint(t)).toBe(want.hint * d);
        expect(weightStands(t, weightHint(t))).toBe(true);
        // Mirrored results equal the canonical ones slot for slot.
        const right = weightTask(task, 1);
        for (const x of weightDomain(right))
          expect(weightStands(weightTask(task, -1), -x || 0)).toBe(weightStands(right, x));
      }
    },
  );

  it("is beyond level 6's prefix search, which needs every stable prefix", () => {
    for (const task of WEIGHT_TASKS) {
      expect(finish(task.held, { blocks: task.held.length + 1, star: task.star })).toBeNull();
      expect(weightSlots(weightTask(task, 1))).not.toEqual([]);
    }
  });

  it('keeps the final-arrangement search inside its budget', () => {
    expect(() => weightSlots(weightTask(WEIGHT_TASKS[0], 1), 14)).toThrow(/budget/);
  });

  it('snaps drops into the domain', () => {
    const t = weightTask(WEIGHT_TASKS[0], 1);
    expect([-20, -3.4, -2.6, 30].map((x) => weightSlot(t, x))).toEqual([-8, -3, -3, 6]);
  });

  it('deals W4 then W3, one each way, frozen, over 200 seeds', () => {
    for (let seed = 0; seed < 200; seed++) {
      const rounds = makeWeightRounds(new Rng(seed));
      expect(rounds).toEqual(makeWeightRounds(new Rng(seed)));
      expect(rounds.map((r) => r.id)).toEqual(['W4', 'W3']);
      expect(rounds.map((r) => r.direction).sort()).toEqual([-1, 1]);
      expect(Object.isFrozen(rounds) && Object.isFrozen(rounds[0])).toBe(true);
    }
  });

  it('lets go only once the block is on, undoes back to the tray, and never counts a miss', () => {
    const t = weightTask(WEIGHT_TASKS[1], 1);
    const trial = new WeightTrial(t);
    expect(trial.top).toBeNull();
    expect(trial.tower).toEqual([1, 0]);
    expect(trial.letGo()).toBe(false);
    expect([trial.phase, trial.failed]).toEqual(['held', 0]);
    expect(trial.move(99)).toBe(false);
    expect(trial.move(2)).toBe(true);
    expect(trial.move(2)).toBe(false);
    expect(trial.move(-2)).toBe(true);
    expect(trial.moves).toEqual([null, 2]);
    expect(trial.undo()).toBe(true);
    expect(trial.undo()).toBe(true);
    expect(trial.top).toBeNull();
    expect(trial.canUndo).toBe(false);
    // Two tumbles (one replayed), Try again keeps her slot, then the hint is due once.
    trial.move(3);
    expect(trial.letGo()).toBe(true);
    trial.settle();
    expect([trial.phase, trial.failed]).toEqual(['result', 1]);
    trial.watchAgain();
    trial.settle();
    expect(trial.failed).toBe(1);
    trial.tryAgain();
    expect([trial.phase, trial.top]).toEqual(['held', 3]);
    trial.move(-6);
    trial.letGo();
    trial.settle();
    expect(trial.hintDue).toBe(true);
    trial.tryAgain();
    trial.move(weightHint(t));
    trial.letGo();
    trial.settle();
    expect([trial.phase, trial.failed]).toEqual(['stood', 2]);
  });

  it("the ghost finger's plan stands for both tasks both ways", () => {
    for (const task of WEIGHT_TASKS)
      for (const d of both) {
        const trial = new WeightTrial(weightTask(task, d));
        expect(trial.move(nextWeight(trial.task))).toBe(true);
        expect(trial.letGo()).toBe(true);
        expect(trial.stands).toBe(true);
      }
  });
});

describe('Block Tower level 9, Take one away', () => {
  const both = [1, -1] as const;
  const table = {
    S3: { held: [1, 0, -2], star: 4, outcomes: ['stands', 'stands', 'table'], spares: [0, 1] },
    S4: { held: [0, -2, 0, 1], star: 5, outcomes: ['stands', 'table', 'stands', 'short'], spares: [0, 2] },
  };

  it('adds two school tasks after the counterweight level', () => {
    expect(planFor(9)).toMatchObject({ mode: 'spare', rounds: 2 });
    expect(PLANS).toHaveLength(9);
    expect(LEVELS.school).toEqual({ min: 5, max: 9, order: [5, 7, 6, 8, 9] });
    for (const band of ['lap', 'toddler', 'preschool', 'prek', 'grownup'] as const) {
      expect(LEVELS[band]?.max ?? 0).toBeLessThan(9);
    }
    expect(blockTower.describeLevel(9)).toMatch(/^Take one away/);
  });

  it.each(SPARE_TASKS.map((task) => [task.id, task] as const))(
    'task %s offers distinct, physically supported alternatives and clear failures either way',
    (id, task) => {
      const expected = table[id as keyof typeof table];
      for (const direction of both) {
        const dealt = spareTask(task, direction);
        const trial = new SpareTrial(dealt);
        expect(trial.tower).toEqual(expected.held.map((x) => x * direction || 0));
        expect(dealt.star).toBe(expected.star);
        expect(topples(trial.tower, 0, direction)).toBe(-1);
        expect(
          reached(
            trial.tower.map((x) => x * direction),
            dealt.star,
          ),
        ).toBe(true);
        expect(spareChoices(dealt)).toEqual(expected.spares);

        const spares: number[][] = [];
        for (const [index, outcome] of expected.outcomes.entries()) {
          const xs = spareFinal(dealt, index);
          const canonical = xs.map((x) => x * direction || 0);
          expect(canonical).toEqual(expected.held.filter((_, i) => i !== index));
          expect(canonical.slice(1).every((x, i) => Math.abs(x - canonical[i]) < W)).toBe(true);
          expect(spareOutcome(dealt, index)).toBe(outcome);
          expect(spareStands(dealt, index)).toBe(outcome === 'stands');
          expect(topples(xs, 0, direction)).toBe(outcome === 'table' ? 0 : -1);
          if (outcome === 'table') expect(middleFrom(canonical, 0)).toBeGreaterThanOrEqual(0.25);
          if (outcome === 'stands') spares.push(canonical);
          if (outcome !== 'table') expect(reached(canonical, dealt.star)).toBe(outcome === 'stands');

          const removal = new SpareTrial(dealt);
          expect(removal.move(index)).toBe(true);
          expect(removal.tower).toEqual(xs);
          expect(removal.letGo()).toBe(true);
          removal.settle();
          expect(removal.phase).toBe(outcome === 'stands' ? 'stood' : 'result');
        }
        expect(new Set(spares.map((xs) => xs.join(','))).size).toBeGreaterThanOrEqual(2);
        expect(spareChoices(dealt)).not.toContain(expected.held.length - 1);
        expect(spareHint(dealt)).toBe(expected.spares[0]);
      }
    },
  );

  it('can report lost support between blocks after closing the gap', () => {
    const task = { id: 'support', held: [-2, -3, -1, 1], star: 5 };
    for (const direction of both) {
      const dealt = spareTask(task, direction);
      const trial = new SpareTrial(dealt);
      expect(topples(trial.tower, 0, direction)).toBe(-1);
      expect(topples(spareFinal(dealt, 2), 0, direction)).toBe(2);
      expect(spareOutcome(dealt, 2)).toBe('block');
    }
  });

  it('deals S3 then S4 reproducibly, in both mirror orders, over 200 seeds', () => {
    const directions = new Set<number>();
    for (let seed = 0; seed < 200; seed++) {
      const rounds = makeSpareRounds(new Rng(seed));
      expect(rounds).toEqual(makeSpareRounds(new Rng(seed)));
      expect(rounds.map((r) => r.id)).toEqual(['S3', 'S4']);
      expect(rounds.map((r) => r.direction).sort()).toEqual([-1, 1]);
      expect(Object.isFrozen(rounds) && rounds.every(Object.isFrozen)).toBe(true);
      for (const round of rounds) {
        expect(round.color).toBeGreaterThanOrEqual(0);
        expect(round.color).toBeLessThanOrEqual(6);
        expect(spareStands(round, spareHint(round))).toBe(true);
      }
      directions.add(rounds[0].direction);
    }
    expect(directions.size).toBe(2);
  });

  it('locks empty releases and restores swaps one step at a time', () => {
    const trial = new SpareTrial(spareTask(SPARE_TASKS[1], 1));
    expect(trial.letGo()).toBe(false);
    expect([trial.phase, trial.failed, trial.top]).toEqual(['held', 0, null]);
    expect(trial.move(-1)).toBe(false);
    expect(trial.move(4)).toBe(false);
    expect(trial.move(0)).toBe(true);
    expect(trial.move(0)).toBe(false);
    expect(trial.move(2)).toBe(true);
    expect(trial.moves).toEqual([null, 0]);
    expect(trial.undo()).toBe(true);
    expect(trial.top).toBe(0);
    expect(trial.tower).toEqual([-2, 0, 1]);
    expect(trial.undo()).toBe(true);
    expect(trial.top).toBeNull();
    expect(trial.tower).toEqual([0, -2, 0, 1]);
    expect(trial.canUndo).toBe(false);
    expect(trial.letGo()).toBe(false);
  });

  it('counts falling short and tipping once each, preserves the choice on replay and try again, and then offers a useful hint', () => {
    const task = spareTask(SPARE_TASKS[1], 1);
    const trial = new SpareTrial(task);
    expect(trial.move(3)).toBe(true);
    expect(trial.letGo()).toBe(true);
    expect(trial.move(0)).toBe(false);
    expect(trial.undo()).toBe(false);
    trial.settle();
    expect([trial.phase, trial.failed, trial.top, trial.hintDue]).toEqual(['result', 1, 3, false]);
    expect(trial.watchAgain()).toBe(true);
    trial.settle();
    expect([trial.phase, trial.failed, trial.top, trial.hintDue]).toEqual(['result', 1, 3, false]);
    expect(trial.tryAgain()).toBe(true);
    expect(trial.top).toBe(3);
    expect(trial.move(1)).toBe(true);
    expect(trial.letGo()).toBe(true);
    trial.settle();
    expect([trial.phase, trial.failed, trial.top, trial.hintDue]).toEqual(['result', 2, 1, true]);
    expect(trial.tryAgain()).toBe(true);
    expect(trial.move(spareHint(task))).toBe(true);
    expect(trial.letGo()).toBe(true);
    trial.settle();
    expect([trial.phase, trial.failed]).toEqual(['stood', 2]);
    expect(trial.letGo()).toBe(false);
    expect(trial.tryAgain()).toBe(false);
    expect(trial.watchAgain()).toBe(false);
  });

  it("the ghost finger's plan stands and reaches on both tasks either way", () => {
    for (const task of SPARE_TASKS)
      for (const direction of both) {
        const dealt = spareTask(task, direction);
        const trial = new SpareTrial(dealt);
        expect(trial.move(spareHint(dealt))).toBe(true);
        expect(trial.letGo()).toBe(true);
        trial.settle();
        expect(trial.phase).toBe('stood');
      }
  });
});
