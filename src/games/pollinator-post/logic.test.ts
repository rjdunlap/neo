import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { levelsInOrder, rangeFor } from '../../progress/difficulty';
import { ALL_KINDS, LEVELS, PollinatorRound, describeLevel, visit, type Flower, type Trip } from './logic';
import { VOICE } from './voice';

/** A 32-bit FNV-1a fingerprint, to pin a long deal list without storing it. */
const fingerprint = (text: string) =>
  [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261).toString(16);
/** Levels 1–3 over seeds 0–199, recorded on main before the level 4 change (2026-12-08). */
const BEFORE_LEVEL_4 = 'db8bd1d8';

const SEEDS = Array.from({ length: 200 }, (_, seed) => seed);
const deal = (level: number, seed = 42) => new PollinatorRound(level, new Rng(seed));
const empty = (): Trip => ({ load: [], helped: [] });

function orders<T>(items: readonly T[]): T[][] {
  if (!items.length) return [[]];
  return items.flatMap((item, i) => orders(items.filter((_, j) => j !== i)).map((rest) => [item, ...rest]));
}

function travel(round: PollinatorRound, index: number) {
  expect(round.startPlan(index)).toBe(true);
  for (const id of round.plans[index]) expect(round.visit(id)?.flower.id).toBe(id);
  expect(round.finishPlan()).toBe(true);
  return round.planHelped[index];
}

describe('the patch model', () => {
  const flowers: Flower[] = [
    { id: 0, kind: 'star' },
    { id: 1, kind: 'bell' },
    { id: 2, kind: 'star' },
  ];

  it('collects pollen at a sip and helps when another flower supplied compatible pollen', () => {
    const first = visit(empty(), flowers, flowers[0]);
    expect(first).toEqual({ load: [0], helped: [] });
    const own = visit(first, flowers, flowers[0]);
    expect(own).toEqual(first);
    const mixed = visit(own, flowers, flowers[1]);
    expect(mixed).toEqual({ load: [0, 1], helped: [] });
    const matching = visit(mixed, flowers, flowers[2]);
    expect(matching).toEqual({ load: [0, 1, 2], helped: [2] });
    const returned = visit(matching, flowers, flowers[0]);
    expect(returned).toEqual({ load: [0, 1, 2], helped: [2, 0] });
    expect(visit(returned, flowers, flowers[2])).toEqual(returned);
  });

  it('helps one flower for every stop after the first of its kind on a distinct-stop trip', () => {
    const patches = new Map<string, readonly Flower[]>();
    for (const level of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const { flowers } = deal(level, seed);
        patches.set(flowers.map(({ kind }) => kind).join('-'), flowers);
      }
    }

    const failed: string[] = [];
    for (const [pattern, patch] of patches) {
      for (const stops of orders(patch)) {
        let trip = empty();
        const kinds = new Set<Flower['kind']>();
        for (const [index, flower] of stops.entries()) {
          kinds.add(flower.kind);
          trip = visit(trip, patch, flower);
          if (trip.helped.length !== index + 1 - kinds.size) {
            failed.push(`${pattern}: ${stops.map(({ id }) => id).join(',')} at ${index}`);
          }
        }
      }
    }
    expect(failed).toEqual([]);
  });

  it('deals the same flowers and plans from the same seed, with varied positions and winner sides', () => {
    const levels = Object.keys(LEVELS).flatMap((band) =>
      levelsInOrder(rangeFor(LEVELS, band as keyof typeof LEVELS)),
    );
    expect(levels).toEqual([1, 1, 2, 2, 3, 4, 5]);
    for (const level of new Set(levels)) {
      expect(describeLevel(level)).toBeTruthy();
      for (const seed of SEEDS) {
        const round = deal(level, seed);
        expect(round).toEqual(deal(level, seed));
        expect(round.flowers.map(({ id }) => id)).toEqual(round.flowers.map((_, index) => index));
      }
    }
    expect(new Set(SEEDS.map((seed) => deal(2, seed).source)).size).toBe(4);
    expect(new Set(SEEDS.map((seed) => deal(2, seed).partner)).size).toBe(4);
    expect(new Set(SEEDS.map((seed) => deal(3, seed).winningPlan)).size).toBe(2);
  });
});

describe('level 1, two flowers', () => {
  it('allows either order, repeated sips and returning with new pollen, with no misses', () => {
    for (const seed of SEEDS) {
      for (const start of [0, 1]) {
        const round = deal(1, seed);
        expect(round.finish()).toBeUndefined();
        expect(round.visit(start)?.newlyHelped).toBe(false);
        expect(round.visit(start)?.newPollen).toBe(false);
        expect(round.visit(1 - start)?.newlyHelped).toBe(true);
        expect(round.trip.helped).toEqual([1 - start]);
        expect(round.visit(start)?.newlyHelped).toBe(true);
        expect(round.finish()).toEqual({ misses: 0, hints: 0 });
        expect(round.finish()).toBeUndefined();
        expect(round.visit(start)).toBeUndefined();
      }
    }
  });

  it('uses at most three hints to reveal the hive from anywhere in the round', () => {
    const round = deal(1);
    for (const hintNumber of [1, 2]) {
      const hint = round.hint();
      expect(round.counts.hints).toBe(hintNumber);
      expect(hint?.type).toBe('flower');
      if (hint?.type === 'flower') {
        expect(round.trip.load).not.toContain(hint.id);
        round.visit(hint.id);
      }
    }
    expect(round.hint()).toEqual({ type: 'hive' });
    expect(round.finish()).toEqual({ misses: 0, hints: 3 });
    expect(round.hint()).toBeUndefined();
  });
});

describe('level 2, match the pollen', () => {
  it('deals a unique partner that stays useful after visiting either decoy', () => {
    for (const seed of SEEDS) {
      const { flowers, source, partner } = deal(2, seed);
      expect(source).toBeDefined();
      expect(partner).toBeDefined();
      expect(partner).not.toBe(source);
      const startingFlower = flowers[source!];
      expect(
        flowers
          .filter(({ kind }) => kind === startingFlower.kind)
          .map(({ id }) => id)
          .sort(),
      ).toEqual([source, partner].sort());
      const decoys = flowers.filter(({ id }) => id !== source && id !== partner);
      expect(new Set(decoys.map(({ kind }) => kind)).size).toBe(2);

      for (const route of orders(decoys)) {
        const round = deal(2, seed);
        expect(round.trip.load).toEqual([source]);
        for (const [index, { id }] of route.entries()) {
          expect(round.visit(source!)?.missed).toBe(false);
          expect(round.visit(id)).toMatchObject({
            newlyHelped: false,
            newPollen: true,
            missed: true,
            showHint: index === 1,
          });
          expect(round.visit(id)).toMatchObject({
            newlyHelped: false,
            newPollen: false,
            missed: false,
            showHint: false,
          });
          expect(round.finish()).toBeUndefined();
        }
        expect(round.counts).toEqual({ misses: 2, hints: 1 });
        expect(round.hint()).toEqual({ type: 'key', kind: startingFlower.kind, id: partner });
        expect(round.visit(partner!)?.newlyHelped).toBe(true);
        expect(round.trip.helped).toEqual([partner]);
        expect(round.finish()).toEqual({ misses: 2, hints: 2 });
      }
    }
  });

  it('restarts the same patch, keeping existing accounting and the starting sip', () => {
    const round = deal(2);
    const wrong = round.flowers.find(({ id }) => id !== round.source && id !== round.partner)!;
    const hint = round.hint();
    round.visit(wrong.id);
    round.reset();
    expect(round.trip).toEqual({ load: [round.source], helped: [] });
    expect(round.counts).toEqual({ misses: 1, hints: 1 });
    expect(round.visit(wrong.id)?.missed).toBe(false);
    expect(round.hint()).toEqual(hint);
    expect(round.visit(round.partner!)?.newlyHelped).toBe(true);
    expect(round.finish()).toEqual({ misses: 1, hints: 2 });
    round.reset();
    expect(round.finish()).toBeUndefined();
  });
});

describe('level 3, compare two routes', () => {
  it('always deals distinct, valid stops and repeatable counts of two and one in either card order', () => {
    for (const seed of SEEDS) {
      const round = deal(3, seed);
      const winner = round.winningPlan!;
      const other = 1 - winner;
      expect(round.plans).toHaveLength(2);
      for (const [index, stops] of round.plans.entries()) {
        expect(stops).toHaveLength(4);
        expect(new Set(stops).size).toBe(4);
        expect(stops.every((id) => round.flowers[id])).toBe(true);
        expect(new Set(stops.map((id) => round.flowers[id].kind)).size).toBe(index === winner ? 2 : 3);
      }

      expect(round.choose(winner)).toBeUndefined();
      const winningMarks = travel(round, winner);
      expect(winningMarks).toHaveLength(2);
      expect(round.readyToCompare).toBe(false);
      expect(round.choose(winner)).toBeUndefined();
      expect(travel(round, other)).toHaveLength(1);
      expect(round.readyToCompare).toBe(true);
      expect(travel(round, winner)).toEqual(winningMarks);
      expect(travel(round, other)).toHaveLength(1);
      expect(round.choose(winner)).toEqual({ correct: true, showHint: false });
      expect(round.trip.helped).toEqual(winningMarks);
      expect(round.finish()).toEqual({ misses: 0, hints: 0 });
      expect(round.finish()).toBeUndefined();
    }
  });

  it('supports a win from both unseen cards in three hint requests and counts wrong comparisons only', () => {
    const round = deal(3);
    const before = round.hint();
    expect(before).toEqual({ type: 'plan', index: 0 });
    travel(round, 0);
    expect(round.hint()).toEqual({ type: 'plan', index: 1 });
    travel(round, 1);
    expect(round.hint()).toEqual({ type: 'compare', index: round.winningPlan });
    expect(round.counts).toEqual({ misses: 0, hints: 3 });
    const wrong = 1 - round.winningPlan!;
    expect(round.choose(wrong)).toEqual({ correct: false, showHint: false });
    expect(round.choose(wrong)).toEqual({ correct: false, showHint: true });
    expect(round.choose(round.winningPlan!)).toEqual({ correct: true, showHint: false });
    expect(round.finish()).toEqual({ misses: 2, hints: 4 });
  });

  it('ignores out-of-order or incomplete playback and clears plan evidence on restart', () => {
    const round = deal(3);
    const [first, second] = round.plans[0];
    expect(round.visit(first)).toBeUndefined();
    expect(round.startPlan(-1)).toBe(false);
    expect(round.startPlan(0)).toBe(true);
    expect(round.startPlan(1)).toBe(false);
    expect(round.visit(second)).toBeUndefined();
    expect(round.visit(first)).toBeDefined();
    expect(round.finishPlan()).toBe(false);
    expect(round.finish()).toBeUndefined();
    round.reset();
    expect(round.activePlan).toBeUndefined();
    expect(round.trip).toEqual(empty());
    travel(round, 1);
    expect(round.hint()).toEqual({ type: 'plan', index: 0 });
    round.reset();
    expect(round.planHelped).toEqual([undefined, undefined]);
    expect(round.counts).toEqual({ misses: 0, hints: 1 });
  });
});

describe('level 4, none here', () => {
  /** Every order of every subset of the patch's wrong flowers. */
  const wrongRuns = (ids: readonly number[]) =>
    ids
      .reduce<number[][]>((subsets, id) => [...subsets, ...subsets.map((s) => [...s, id])], [[]])
      .flatMap((subset) => orders(subset));

  it('deals three patches of three different kinds, one or two with none here, the bee kind changing each time', () => {
    const counts = new Set<number>();
    for (const seed of SEEDS) {
      const round = deal(4, seed);
      expect(round.patches).toHaveLength(3);
      const none = round.patches.filter(({ partner }) => partner === undefined).length;
      expect([1, 2]).toContain(none);
      counts.add(none);
      round.patches.forEach((patch, i) => {
        const kinds = patch.flowers.slice(1).map(({ kind }) => kind);
        expect(new Set(kinds).size).toBe(3);
        expect(patch.flowers[0]).toEqual({ id: 0, kind: patch.beeKind });
        expect(patch.flowers.map(({ id }) => id)).toEqual([0, 1, 2, 3]);
        expect(kinds.filter((kind) => kind === patch.beeKind).length).toBe(
          patch.partner === undefined ? 0 : 1,
        );
        if (i) expect(patch.beeKind).not.toBe(round.patches[i - 1].beeKind);
      });
    }
    expect(counts).toEqual(new Set([1, 2]));
    expect(new Set(SEEDS.flatMap((seed) => deal(4, seed).patches.map(({ beeKind }) => beeKind)))).toEqual(
      new Set(ALL_KINDS),
    );
  });

  it('after any order of wrong stops, only the partner (or nothing) can still be helped', () => {
    const failed: string[] = [];
    for (const seed of SEEDS.slice(0, 50)) {
      for (const patch of deal(4, seed).patches) {
        const wrong = patch.flowers.filter(({ id }) => id > 0 && id !== patch.partner).map(({ id }) => id);
        for (const run of wrongRuns(wrong)) {
          let trip = visit({ load: [], helped: [] }, patch.flowers, patch.flowers[0]);
          for (const id of run) trip = visit(trip, patch.flowers, patch.flowers[id]);
          if (trip.helped.length) failed.push(`${seed}: wrong stops ${run} helped ${trip.helped}`);
          const helpable = patch.flowers
            .slice(1)
            .filter((flower) => visit(trip, patch.flowers, flower).helped.length > 0)
            .map(({ id }) => id);
          if (helpable.join() !== (patch.partner === undefined ? '' : String(patch.partner)))
            failed.push(`${seed}: after ${run} could help ${helpable}`);
        }
      }
    }
    expect(failed).toEqual([]);
  });

  it('ends a patch on the partner or on fly on with none here, never on fly on beside a partner', () => {
    for (const seed of SEEDS) {
      const round = deal(4, seed);
      expect(round.visit(0)).toBeUndefined();
      for (let p = 0; p < 3; p++) {
        expect(round.patch).toBe(p);
        const { partner } = round.patches[p];
        if (partner === undefined) {
          expect(round.flyOn()).toEqual({ ended: true, missed: false, showHint: false });
        } else {
          expect(round.flyOn()?.ended).toBe(false);
          expect(round.patchEnded).toBe(false);
          expect(round.visit(partner)).toMatchObject({ newlyHelped: true, endsPatch: true, missed: false });
        }
        expect(round.patchEnded).toBe(true);
        expect(round.visit(1)).toBeUndefined();
        expect(round.flyOn()).toBeUndefined();
        expect(round.readyToFinish).toBe(false);
        expect(round.nextPatch()).toBe(true);
      }
      expect(round.readyToFinish).toBe(true);
      const helped = round.patches
        .filter(({ partner }) => partner !== undefined)
        .map(({ beeKind }) => beeKind);
      expect(round.flowers.slice(1).map(({ kind }) => kind)).toEqual(helped);
      expect(round.trip.helped).toEqual(round.flowers.slice(1).map(({ id }) => id));
      expect(round.finish()).toBeDefined();
      expect(round.finish()).toBeUndefined();
    }
  });

  it('counts a miss once per wrong flower per patch and once per partner patch for fly on, keeping them over Start again', () => {
    for (const seed of SEEDS) {
      const round = deal(4, seed);
      let misses = 0;
      for (let p = 0; p < 3; p++) {
        const { partner, flowers } = round.patches[p];
        const wrong = flowers.filter(({ id }) => id > 0 && id !== partner).map(({ id }) => id);
        for (const id of wrong) {
          expect(round.visit(id)).toMatchObject({ missed: true, newlyHelped: false });
          expect(round.visit(id)?.missed).toBe(false);
          misses++;
        }
        if (partner !== undefined) {
          expect(round.flyOn()?.missed).toBe(true);
          expect(round.flyOn()?.missed).toBe(false);
          misses++;
        }
        if (p === 0) {
          round.reset();
          expect(round.patch).toBe(0);
          for (const id of wrong) expect(round.visit(id)?.missed).toBe(false);
          if (partner !== undefined) expect(round.flyOn()?.missed).toBe(false);
        }
        if (partner !== undefined) round.visit(partner);
        else round.flyOn();
        round.nextPatch();
      }
      expect(round.counts.misses).toBe(misses);
    }
  });

  it('leads to the answer with one hint request a patch, counting each request', () => {
    for (const seed of SEEDS) {
      const round = deal(4, seed);
      for (let p = 0; p < 3; p++) {
        const hint = round.hint();
        const { partner, beeKind } = round.patches[p];
        if (partner === undefined) {
          expect(hint).toEqual({ type: 'flyon', kind: beeKind });
          expect(round.flyOn()?.ended).toBe(true);
        } else {
          expect(hint).toEqual({ type: 'key', kind: beeKind, id: partner });
          expect(round.visit(partner)?.endsPatch).toBe(true);
        }
        expect(round.hint()).toBeUndefined();
        round.nextPatch();
      }
      expect(round.counts.hints).toBe(3);
      expect(round.finish()).toMatchObject({ misses: 0, hints: 3 });
    }
  });

  it('keeps levels 1–3 dealing exactly as before level 4 existed (no heart)', () => {
    const out: unknown[] = [];
    for (const level of [1, 2, 3]) {
      for (const seed of SEEDS) {
        const r = deal(level, seed);
        expect(r.flowers.some(({ kind }) => kind === 'heart')).toBe(false);
        out.push([r.flowers, r.source, r.partner, r.plans, r.winningPlan]);
      }
    }
    expect(fingerprint(JSON.stringify(out))).toBe(BEFORE_LEVEL_4);
  });

  it('has every level 4 line in voice.ts', () => {
    for (const id of [
      'pollen.none.ask',
      'pollen.none.came',
      'pollen.none.flyon',
      'pollen.none.miss-flyon',
      'pollen.none.key',
      'pollen.none.done',
    ])
      expect(VOICE).toHaveProperty([id]);
  });
});

/** Level 4's patches over seeds 0–199, recorded on main before the level 5 change (2026-12-09). */
const BEFORE_LEVEL_5 = 'bcb15e46';

describe('level 5, guess first', () => {
  it('names the level and opens it to school only', () => {
    expect(describeLevel(5)).toBe('Guess first');
    expect(rangeFor(LEVELS, 'school')).toEqual({ min: 2, max: 5 });
    expect(rangeFor(LEVELS, 'prek').max).toBe(2);
    expect(rangeFor(LEVELS, 'preschool').max).toBe(1);
  });

  it('deals exactly as level 3 for every seed, with no heart', () => {
    for (const seed of SEEDS) {
      const five = deal(5, seed);
      const three = deal(3, seed);
      expect(five.level).toBe(5);
      expect(five.flowers).toEqual(three.flowers);
      expect(five.plans).toEqual(three.plans);
      expect(five.winningPlan).toBe(three.winningPlan);
      expect(five.flowers.some(({ kind }) => kind === 'heart')).toBe(false);
    }
  });

  it('waits for a guess before any plan runs or any bee is chosen', () => {
    const round = deal(5);
    expect(round.awaitingGuess).toBe(true);
    expect(round.startPlan(0)).toBe(false);
    expect(round.startPlan(1)).toBe(false);
    expect(round.choose(0)).toBeUndefined();
    expect(round.choose(1)).toBeUndefined();
    expect(round.guess(2)).toBe(false);
    expect(round.guess(1)).toBe(true);
    expect(round.awaitingGuess).toBe(false);
    expect(travel(round, 0)).toBeDefined();
    expect(travel(round, 1)).toBeDefined();
    expect(round.counts).toEqual({ misses: 0, hints: 0 });
  });

  it('lets the guess move until a plan starts, fixes it after, and clears it on Start again', () => {
    const round = deal(5);
    expect(round.guess(0)).toBe(true);
    expect(round.guess(1)).toBe(true);
    expect(round.guessed).toBe(1);
    expect(round.startPlan(0)).toBe(true);
    expect(round.guess(0)).toBe(false);
    expect(round.canGuess).toBe(false);
    for (const id of round.plans[0]) round.visit(id);
    round.finishPlan();
    expect(round.guess(0)).toBe(false);
    expect(round.guessed).toBe(1);
    round.reset();
    expect(round.guessed).toBeUndefined();
    expect(round.awaitingGuess).toBe(true);
    expect(round.planHelped).toEqual([undefined, undefined]);
  });

  it('never counts the guess, moving it or the guess-step hint; the only miss is the bee with fewer marks', () => {
    for (const seed of SEEDS.slice(0, 40)) {
      for (const guess of [0, 1]) {
        for (const order of [
          [0, 1],
          [1, 0],
        ]) {
          const round = deal(5, seed);
          expect(round.hint()).toEqual({ type: 'guess' });
          expect(round.hint()).toEqual({ type: 'guess' });
          expect(round.startPlan(0)).toBe(false);
          round.guess(1 - guess);
          round.guess(guess);
          expect(round.counts).toEqual({ misses: 0, hints: 0 });
          for (const index of order) travel(round, index);
          expect(round.counts).toEqual({ misses: 0, hints: 0 });
          const winner = round.winningPlan!;
          expect(round.choose(1 - winner)).toEqual({ correct: false, showHint: false });
          expect(round.counts).toEqual({ misses: 1, hints: 0 });
          expect(round.choose(winner)).toEqual({ correct: true, showHint: false });
          expect(round.guessAgreed).toBe(guess === winner);
          expect(round.finish()).toEqual({ misses: 1, hints: 0 });
        }
      }
    }
  });

  it('reaches a finishing tap within five hint requests from any start, and finishes once', () => {
    for (const seed of SEEDS) {
      const round = deal(5, seed);
      expect(round.hint()).toEqual({ type: 'guess' });
      round.guess(seed % 2);
      let requests = 1;
      for (;;) {
        const move = round.hint()!;
        requests++;
        if (move.type === 'plan') travel(round, move.index);
        else {
          expect(move).toEqual({ type: 'compare', index: round.winningPlan });
          break;
        }
      }
      expect(requests).toBeLessThanOrEqual(5);
      expect(round.choose(round.winningPlan!)).toEqual({ correct: true, showHint: false });
      expect(round.finish()).toEqual({ misses: 0, hints: requests - 1 });
      expect(round.finish()).toBeUndefined();
      expect(round.hint()).toBeUndefined();
    }
  });

  it('reads guessAgreed from the guess and the winning bee without touching the tally', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      for (const guess of [0, 1]) {
        const round = deal(5, seed);
        expect(round.guessAgreed).toBe(false);
        round.guess(guess);
        const before = { ...round.counts };
        expect(round.guessAgreed).toBe(guess === round.winningPlan);
        expect(round.counts).toEqual(before);
      }
    }
  });

  it('keeps level 4 dealing exactly as before level 5 existed', () => {
    const out = SEEDS.map((seed) => deal(4, seed).patches);
    expect(fingerprint(JSON.stringify(out))).toBe(BEFORE_LEVEL_5);
  });

  it('has every level 5 line in voice.ts', () => {
    for (const id of [
      'pollen.guess.ask',
      'pollen.guess.set',
      'pollen.guess.hint',
      'pollen.guess.same',
      'pollen.guess.other',
    ])
      expect(VOICE).toHaveProperty([id]);
  });
});
