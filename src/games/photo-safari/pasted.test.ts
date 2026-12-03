import { describe, expect, it } from 'vitest';
import { Rng } from '../../engine/random';
import { computeView, NO_INSETS } from '../../engine/view';
import { levelsInOrder } from '../../progress/difficulty';
import { uprightProblems, UPRIGHT_VIEWS, type Target } from '../upright-check';
import { pastedLayout } from './layout';
import { actionsAt, FRAME_LEVEL, LEVELS, PASTED_LEVEL, PASTED_PLAN, planFor } from './logic';
import {
  pastedCentre,
  pastedRounds,
  pastedSlotIndex,
  pastedTapAt,
  pastedTargets,
  PASTED_KINDS,
} from './pasted';

const seeds = Array.from({ length: 50 }, (_, i) => i + 1);

describe('Photo Safari level 20, Pasted in: the rounds', () => {
  it.each(seeds)('seed %s: four rounds, each kind once, each photo twice', (seed) => {
    const rounds = pastedRounds(new Rng(seed));
    expect(rounds).toHaveLength(4);
    expect(rounds.filter((r) => r.pastedPhoto === 0)).toHaveLength(2);
    expect(rounds.map((r) => r.pasted.kind).sort()).toEqual([...PASTED_KINDS].sort());
  });

  it.each(seeds)('seed %s: every round is fair and every clue the pet names can be seen', (seed) => {
    for (const r of pastedRounds(new Rng(seed))) {
      // The fish's clue is its missing reflection; every other cutout stands on dry ground and misses a shadow.
      if (r.pasted.kind === 'fish') expect(r.pasted.spot).toBe('pond');
      else expect(r.pasted.spot).not.toBe('pond');
      const animals = [...r.photographers, ...r.sightings.map((s) => s.animal), r.pasted.animal].filter(
        Boolean,
      );
      expect(new Set(animals).size).toBe(animals.length);
      expect(animals).toHaveLength(r.pasted.kind === 'friend' ? 5 : 4);
      expect(new Set(r.spots).size).toBe(3);
      expect(r.spots).toContain(r.pasted.spot);
      for (const s of r.sightings) {
        expect(s.spot).not.toBe(r.pasted.spot);
        expect(r.spots).toContain(s.spot);
        expect(actionsAt(s.spot)).toContain(s.action);
      }
      if (r.pasted.kind === 'friend') expect(actionsAt(r.pasted.spot)).toContain(r.pasted.action);
      for (const s of r.spots) expect(pastedSlotIndex(r, 0, s) + pastedSlotIndex(r, 1, s)).toBe(2);
    }
  });

  it('is level 20, school only, after Outside the frame', () => {
    expect(PASTED_LEVEL).toBe(20);
    expect(planFor(PASTED_LEVEL)).toBe(PASTED_PLAN);
    expect(LEVELS.school).toMatchObject({ min: 4, max: PASTED_LEVEL });
    expect(levelsInOrder(LEVELS.school!).slice(-2)).toEqual([FRAME_LEVEL, PASTED_LEVEL]);
    for (const band of ['lap', 'toddler', 'preschool', 'prek'] as const)
      expect(levelsInOrder(LEVELS[band]!)).not.toContain(PASTED_LEVEL);
  });
});

const views = {
  ...UPRIGHT_VIEWS,
  short: computeView(375, 601, NO_INSETS, true),
  '1024 × 768': { w: 1024, h: 768 },
  '1366 × 768': { w: 1366, h: 768 },
  'a phone sideways': computeView(844, 390, NO_INSETS, true),
};

describe.each(Object.entries(views))('Pasted in on %s', (_, v) => {
  const at = pastedLayout(v);

  it('every place in both photos is a big, separate target clear of Home and the guide', () => {
    const t: Target[] = at.slots.flatMap((row, photo) =>
      row.map((p, i) => ({ what: `photo ${photo} place ${i}`, ...p, w: at.target, h: at.target })),
    );
    expect(uprightProblems(v, t)).toEqual([]);
    for (const c of at.cards) {
      expect(c.x - c.w / 2).toBeGreaterThanOrEqual(0);
      expect(c.x + c.w / 2).toBeLessThanOrEqual(v.w);
      expect(c.y - c.h / 2).toBeGreaterThan(80);
    }
  });

  it.each(seeds.slice(0, 12))('seed %s: a touch finds the subject under it, and paper is free', (seed) => {
    for (const r of pastedRounds(new Rng(seed))) {
      for (const t of pastedTargets(at, r))
        expect(pastedTapAt(at, r, t)).toEqual({ photo: t.photo, subject: t.subject, index: t.index });
      const centre = pastedCentre(at, r);
      expect(pastedTapAt(at, r, centre)?.subject).toBe('pasted');
      // The empty place in the photo without the cutout takes no touch.
      const other = (1 - r.pastedPhoto) as 0 | 1;
      expect(pastedTapAt(at, r, at.slots[other][pastedSlotIndex(r, other, r.pasted.spot)])).toBeNull();
      const card = at.cards[0];
      expect(pastedTapAt(at, r, { x: card.x, y: card.y + card.h / 2 - 5 })).toBeNull();
    }
  });
});
