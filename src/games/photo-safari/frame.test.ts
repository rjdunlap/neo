import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { levelsInOrder } from '../../progress/difficulty';
import {
  actionsAt,
  FRAME_BODY_HALF,
  FRAME_CROP_WIDTH,
  FRAME_HEIGHT,
  FRAME_LEVEL,
  FRAME_SLOT_X,
  FRAME_WIDTH,
  frameClaim,
  frameRounds,
  frameShows,
  LEVELS,
  PLACE_WORDS,
  planFor,
} from './logic';

const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7919 + 1);

describe('Outside the frame rounds', () => {
  it('plays each claim kind twice, with one true and one false claim of each kind', () => {
    const orders = new Set<string>();
    for (const seed of SEEDS) {
      const rounds = frameRounds(new Rng(seed));
      expect(rounds).toHaveLength(4);
      expect(rounds.map((r) => r.kind)).toEqual([
        rounds[0].kind,
        rounds[0].kind,
        rounds[2].kind,
        rounds[2].kind,
      ]);
      expect(rounds[0].kind).not.toBe(rounds[2].kind);
      for (const pair of [rounds.slice(0, 2), rounds.slice(2)]) {
        expect(pair.map((r) => r.truth).sort()).toEqual([false, true]);
      }
      orders.add(rounds.map((r) => `${r.kind}/${r.truth}`).join(','));
    }
    // Two choices of which kind goes first, and two truth orders in each pair.
    expect(orders.size).toBe(8);
  });

  it('shows three distinct friends in possible poses and uses the cropped friend for the claim', () => {
    for (const seed of SEEDS) {
      for (const round of frameRounds(new Rng(seed))) {
        expect(round.sightings).toHaveLength(3);
        expect(new Set(round.sightings.map((s) => s.animal)).size).toBe(3);
        const target = round.sightings[round.target];
        expect(target).toBeDefined();
        for (const sighting of round.sightings) expect(actionsAt(sighting.spot)).toContain(sighting.action);
        const shown = round.kind === 'alone' ? PLACE_WORDS[target.spot] : target.action;
        const qualifier = round.kind === 'alone' ? 'all alone' : 'the only one';
        expect(frameClaim(round)).toBe(`the ${target.animal} is ${qualifier} ${shown}`);
      }
    }
  });

  it('settles every place claim with either one adjacent peer doing something else or three distinct places', () => {
    for (const seed of SEEDS) {
      for (const round of frameRounds(new Rng(seed)).filter((r) => r.kind === 'alone')) {
        const target = round.sightings[round.target];
        const peers = round.sightings.flatMap((s, i) =>
          i !== round.target && s.spot === target.spot ? [i] : [],
        );
        expect(peers).toHaveLength(round.truth ? 0 : 1);
        expect(round.peer).toBe(peers[0] ?? null);
        expect(new Set(round.sightings.map((s) => s.spot)).size).toBe(round.truth ? 3 : 2);
        const other = round.sightings[peers[0]];
        if (other) {
          expect(Math.abs(peers[0] - round.target)).toBe(1);
          expect(other.action).not.toBe(target.action);
        }
        const place = PLACE_WORDS[target.spot];
        expect(frameShows(round)).toBe(
          other ? `the ${other.animal} is ${place} too` : `nobody else is ${place}`,
        );
      }
    }
  });

  it('settles every action claim in three distinct places with at most one other friend doing that action', () => {
    for (const seed of SEEDS) {
      for (const round of frameRounds(new Rng(seed)).filter((r) => r.kind === 'only')) {
        const target = round.sightings[round.target];
        const peers = round.sightings.flatMap((s, i) =>
          i !== round.target && s.action === target.action ? [i] : [],
        );
        expect(peers).toHaveLength(round.truth ? 0 : 1);
        expect(round.peer).toBe(peers[0] ?? null);
        expect(new Set(round.sightings.map((s) => s.spot)).size).toBe(3);
        expect(new Set(round.sightings.map((s) => s.action)).size).toBe(round.truth ? 3 : 2);
        expect(target.action).not.toBe('swimming');
        const other = round.sightings[peers[0]];
        if (other) expect(other.spot).not.toBe(target.spot);
        expect(frameShows(round)).toBe(
          other ? `the ${other.animal} is ${target.action} too` : `nobody else is ${target.action}`,
        );
      }
    }
  });

  it('keeps the target body inside the crop and every other body outside it', () => {
    expect([FRAME_WIDTH, FRAME_HEIGHT]).toEqual([640, 400]);
    expect(FRAME_SLOT_X).toEqual([109, 320, 531]);
    expect(FRAME_CROP_WIDTH).toBe(190);
    const halfCrop = FRAME_CROP_WIDTH / 2;
    expect(FRAME_BODY_HALF).toBeLessThanOrEqual(halfCrop);
    for (const x of FRAME_SLOT_X) {
      expect(x - halfCrop).toBeGreaterThanOrEqual(0);
      expect(x + halfCrop).toBeLessThanOrEqual(FRAME_WIDTH);
      for (const otherX of FRAME_SLOT_X.filter((slot) => slot !== x)) {
        expect(Math.abs(otherX - x)).toBeGreaterThanOrEqual(halfCrop + FRAME_BODY_HALF);
      }
    }
  });

  it('repeats the same photos for the same seed and varies the animal and slot that get cropped', () => {
    const targets = SEEDS.flatMap((seed) => {
      const rounds = frameRounds(new Rng(seed));
      expect(frameRounds(new Rng(seed))).toEqual(rounds);
      return rounds.map((r) => ({ animal: r.sightings[r.target].animal, slot: r.target }));
    });
    expect(new Set(targets.map((t) => t.animal)).size).toBe(6);
    expect(new Set(targets.map((t) => t.slot)).size).toBe(3);
  });
});

describe('Outside the frame level', () => {
  it('is an appended school level after Field notes, with Night Safari still reserved for younger bands', () => {
    expect(FRAME_LEVEL).toBe(19);
    expect(planFor(FRAME_LEVEL)).toMatchObject({ mode: 'frame', photos: 4, animals: 3 });
    expect(LEVELS.school).toMatchObject({ min: 4, max: 20 });
    expect(levelsInOrder(LEVELS.school!)).toEqual([
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      11,
      14,
      15,
      16,
      17,
      FRAME_LEVEL,
      20,
    ]);
    for (const band of ['lap', 'toddler', 'preschool', 'prek'] as const) {
      expect(levelsInOrder(LEVELS[band]!)).not.toContain(FRAME_LEVEL);
      expect(levelsInOrder(LEVELS[band]!)).toContain(18);
    }
  });
});
